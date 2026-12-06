import re
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.events import event_hub
from app.models import (
    Evidence as EvidenceRow,
    Indicator as IndicatorRow,
    IndicatorSource as IndicatorSourceRow,
    Investigation as InvestigationRow,
    InvestigationEvent as EventRow,
    Message as MessageRow,
    OsintAttachment as OsintAttachmentRow,
    OsintQuery as OsintQueryRow,
    OsintResult as OsintResultRow,
    Relationship as RelationshipRow,
    Report as ReportRow,
    WorkspaceSettings,
    new_id,
)
from app.schemas import (
    AttachResult,
    Dashboard,
    GraphData,
    GraphEntity,
    Investigation,
    InvestigationCreate,
    InvestigationDetail,
    InvestigationEvent,
    InvestigationList,
    Message,
    Objective,
    OsintQuery,
    OsintResult,
    ReportOut,
    SearchRequest,
    SettingsOut,
    SettingsUpdate,
)
from app.services.analysis import analyse_message, extract_indicators
from app.services.engagement import generate_persona_reply, next_simulated_actor
from app.services.intelligence import add_event, normalize, store_indicators
from app.services.osint import attach_result, create_query, run_query

router = APIRouter(prefix="/api")


def _wire(model: Any) -> dict:
    return model.model_dump(by_alias=True, mode="json")


def _case(db: Session, case_id: str) -> InvestigationRow:
    case = db.get(InvestigationRow, case_id)
    if case is None:
        case = db.scalar(select(InvestigationRow).where(InvestigationRow.case_number == case_id))
    if case is None:
        raise HTTPException(status_code=404, detail="Investigation not found")
    return case


def _investigation(row: InvestigationRow) -> Investigation:
    return Investigation(
        id=row.id,
        case_number=row.case_number,
        classification=row.classification,
        scam_type=row.scam_type,
        status=row.status,
        risk_score=row.risk_score,
        risk_level=row.risk_level,
        confidence=row.confidence,
        tactics=row.tactics or [],
        risk_signals=row.risk_signals or [],
        channel=row.channel,
        sender=row.sender,
        spawned_from=row.spawned_from,
        notes=row.notes,
        original_message=row.original_message,
        mode=row.mode,
        engagement=row.engagement,
        persona={"name": row.persona_name, "description": row.persona_description} if row.persona_name else None,
        objective=row.objective,
        checklist=row.checklist or [],
        synthetic=row.synthetic,
        failure_reason=row.failure_reason,
        analysis_provider=row.analysis_provider,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _message(row: MessageRow) -> Message:
    return Message(
        id=row.id,
        investigation_id=row.investigation_id,
        role=row.role,
        index=row.message_index,
        text=row.text,
        stage=row.stage,
        pattern=row.pattern,
        requests=row.requests or [],
        created_at=row.created_at,
    )


def _indicator(db: Session, row: IndicatorRow):
    sources = list(db.scalars(select(IndicatorSourceRow).where(IndicatorSourceRow.indicator_id == row.id).order_by(IndicatorSourceRow.extracted_at)))
    from app.schemas import Indicator, IndicatorSource
    return Indicator(
        id=row.id,
        type=row.type,
        value=row.value,
        normalised=row.normalised,
        extraction_status=row.extraction_status,
        evidence_status=row.evidence_status,
        first_seen_at=row.first_seen_at,
        last_seen_at=row.last_seen_at,
        correlatable=row.correlatable,
        sources=[IndicatorSource(
            investigation_id=source.investigation_id,
            message_id=source.message_id,
            message_index=source.message_index,
            is_target=source.is_target,
            extracted_at=source.extracted_at,
        ) for source in sources],
    )


def _relationship(row: RelationshipRow):
    from app.schemas import Relationship
    return Relationship(
        id=row.id,
        type=row.type,
        source_entity_id=row.source_entity_id,
        target_entity_id=row.target_entity_id,
        indicator_id=row.indicator_id,
        confidence=row.confidence,
        evidence_ids=row.evidence_ids or [],
        review_status=row.review_status,
        first_observed_at=row.first_observed_at,
    )


def _event(row: EventRow) -> InvestigationEvent:
    return InvestigationEvent(
        id=row.id,
        investigation_id=row.investigation_id,
        type=row.type,
        message=row.message,
        created_at=row.created_at,
        indicator_id=row.indicator_id,
        relationship_id=row.relationship_id,
    )


def _evidence(row: EvidenceRow):
    from app.schemas import Evidence
    return Evidence(
        id=row.id,
        kind=row.kind,
        investigation_id=row.investigation_id,
        message_id=row.message_id,
        message_index=row.message_index,
        indicator_id=row.indicator_id,
        excerpt=row.excerpt,
        captured_at=row.captured_at,
    )


def _detail(db: Session, case: InvestigationRow) -> InvestigationDetail:
    messages = list(db.scalars(select(MessageRow).where(MessageRow.investigation_id == case.id).order_by(MessageRow.created_at, MessageRow.message_index)))
    sources = list(db.scalars(select(IndicatorSourceRow).where(IndicatorSourceRow.investigation_id == case.id)))
    indicator_ids = {source.indicator_id for source in sources}
    indicators = [db.get(IndicatorRow, indicator_id) for indicator_id in indicator_ids]
    indicators = [indicator for indicator in indicators if indicator is not None]
    evidence = list(db.scalars(select(EvidenceRow).where(EvidenceRow.investigation_id == case.id).order_by(EvidenceRow.captured_at)))
    events = list(db.scalars(select(EventRow).where(EventRow.investigation_id == case.id).order_by(EventRow.created_at)))
    relationships = list(db.scalars(select(RelationshipRow).where(or_(
        RelationshipRow.source_entity_id == case.id,
        RelationshipRow.target_entity_id == case.id,
        RelationshipRow.source_entity_id.in_(indicator_ids) if indicator_ids else False,
        RelationshipRow.target_entity_id.in_(indicator_ids) if indicator_ids else False,
    )).order_by(RelationshipRow.first_observed_at)))
    return InvestigationDetail(
        **_investigation(case).model_dump(),
        messages=[_message(row) for row in messages],
        indicators=[_indicator(db, row) for row in indicators],
        evidence=[_evidence(row) for row in evidence],
        events=[_event(row) for row in events],
        relationships=[_relationship(row) for row in relationships],
    )


def _osint_result(row: OsintResultRow) -> OsintResult:
    return OsintResult(
        id=row.id,
        title=row.title,
        source_domain=row.source_domain,
        url=row.url,
        published_at=row.published_at,
        excerpt=row.excerpt,
        retrieved_at=row.retrieved_at,
        classification=row.classification,
        synthetic=row.synthetic,
    )


def _osint_query(db: Session, row: OsintQueryRow) -> OsintQuery:
    results = list(db.scalars(select(OsintResultRow).where(OsintResultRow.query_id == row.id).order_by(OsintResultRow.retrieved_at)))
    attachments = list(db.scalars(select(OsintAttachmentRow).where(OsintAttachmentRow.result_id.in_([item.id for item in results]))) if results else [])
    from app.schemas import OsintAttachment
    return OsintQuery(
        id=row.id,
        query=row.query,
        indicator_id=row.indicator_id,
        status=row.status,
        results=[_osint_result(result) for result in results],
        error=row.error,
        created_at=row.created_at,
        attached_to=[OsintAttachment(investigation_id=item.investigation_id, result_id=item.result_id) for item in attachments],
        synthetic=row.synthetic,
    )


def _all_event_ids(db: Session) -> set[str]:
    return set(db.scalars(select(EventRow.id)))


def _publish_new_events(db: Session, existing_ids: set[str]) -> None:
    db.flush()
    for row in db.scalars(select(EventRow).where(EventRow.id.not_in(existing_ids)).order_by(EventRow.created_at)):
        event_hub.publish(_wire(_event(row)))


def _next_case_number(db: Session) -> str:
    numbers = [int(match.group(1)) for value in db.scalars(select(InvestigationRow.case_number)) if (match := re.fullmatch(r"INV-(\d+)", value))]
    return f"INV-{(max(numbers, default=0) + 1):03d}"


def _objective(extracted: list[dict[str, str]]) -> dict:
    collected = {item["type"] for item in extracted}
    targets = [
        ("domain", "Discover the suspicious website", "A domain or URL helps investigators review the infrastructure."),
        ("payment_account", "Discover the payment destination", "A repeated payment identifier can connect separate investigations."),
        ("phone", "Collect a contact number", "A contact number can be compared with other reports."),
    ]
    for kind, title, reason in targets:
        if kind not in collected:
            return {"title": title, "reason": reason, "state": "in_progress", "targets": kind}
    return {"title": "Review collected intelligence", "reason": "Initial indicators have been collected.", "state": "completed", "targets": None}


def _queue_osint(db: Session, indicators: list[IndicatorRow], tasks: BackgroundTasks) -> None:
    for indicator in indicators:
        if indicator.type not in {"domain", "url", "phone", "payment_account", "organisation"}:
            continue
        active = db.scalar(select(OsintQueryRow.id).where(
            OsintQueryRow.indicator_id == indicator.id,
            OsintQueryRow.status.in_(["queued", "searching", "completed"]),
        ).limit(1))
        if active:
            continue
        query = create_query(db, f"Public reports and context related to {indicator.value}", indicator)
        from app.models import IndicatorSource as SourceRow
        source_case_ids = set(db.scalars(select(SourceRow.investigation_id).where(SourceRow.indicator_id == indicator.id)))
        for case_id in source_case_ids:
            add_event(db, case_id, "osint_started", f"OSINT research queued for {indicator.value}.", indicator_id=indicator.id)
        tasks.add_task(run_query, query.id)


@router.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "scamnet-api", "time": datetime.now(timezone.utc).isoformat()}


@router.get("/dashboard", response_model=Dashboard, response_model_by_alias=True)
def dashboard(db: Session = Depends(get_db)) -> Dashboard:
    cases = list(db.scalars(select(InvestigationRow).order_by(InvestigationRow.created_at.desc())))
    indicator_count = db.scalar(select(func.count(IndicatorRow.id))) or 0
    linked_ids = set()
    for row in db.scalars(select(RelationshipRow).where(RelationshipRow.type == "shares_indicator")):
        if db.get(InvestigationRow, row.source_entity_id):
            linked_ids.add(row.source_entity_id)
        if db.get(InvestigationRow, row.target_entity_id):
            linked_ids.add(row.target_entity_id)
    distribution: dict[str, int] = {}
    for case in cases:
        distribution[case.scam_type] = distribution.get(case.scam_type, 0) + 1
    events = list(db.scalars(select(EventRow).order_by(EventRow.created_at.desc()).limit(16)))
    return Dashboard(
        investigations=len(cases),
        indicators=indicator_count,
        linked_investigations=len(linked_ids),
        active_engagements=sum(1 for case in cases if case.engagement == "running"),
        threat_distribution=distribution,
        recent_investigations=[_investigation(case) for case in cases[:8]],
        events=[_event(row) for row in events],
    )


@router.get("/investigations", response_model=InvestigationList, response_model_by_alias=True)
def list_investigations(
    q: str | None = None,
    status: str | None = None,
    scam_type: str | None = Query(None, alias="scamType"),
    risk_level: str | None = Query(None, alias="riskLevel"),
    channel: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100, alias="pageSize"),
    db: Session = Depends(get_db),
) -> InvestigationList:
    query = select(InvestigationRow)
    if q:
        pattern = f"%{q.strip()}%"
        query = query.where(or_(InvestigationRow.case_number.ilike(pattern), InvestigationRow.classification.ilike(pattern), InvestigationRow.original_message.ilike(pattern), InvestigationRow.sender.ilike(pattern)))
    if status:
        query = query.where(InvestigationRow.status == status)
    if scam_type:
        query = query.where(InvestigationRow.scam_type == scam_type)
    if risk_level:
        query = query.where(InvestigationRow.risk_level == risk_level)
    if channel:
        query = query.where(InvestigationRow.channel == channel)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = list(db.scalars(query.order_by(InvestigationRow.created_at.desc()).offset((page - 1) * page_size).limit(page_size)))
    return InvestigationList(items=[_investigation(row) for row in rows], total=total, page=page, page_size=page_size)


@router.post("/investigations", status_code=201, response_model=InvestigationDetail, response_model_by_alias=True)
async def create_investigation(payload: InvestigationCreate, tasks: BackgroundTasks, db: Session = Depends(get_db)) -> InvestigationDetail:
    before = _all_event_ids(db)
    assessment = await analyse_message(payload.original_message)
    case = InvestigationRow(
        case_number=_next_case_number(db),
        classification=assessment["classification"],
        scam_type=assessment["scamType"],
        status="engaging" if payload.mode == "simulated_engagement" else "needs_review",
        risk_score=assessment["riskScore"],
        risk_level=assessment["riskLevel"],
        confidence=assessment["confidence"],
        tactics=assessment["tactics"],
        risk_signals=assessment["riskSignals"],
        channel=payload.channel,
        sender=payload.sender,
        notes=payload.notes,
        original_message=payload.original_message,
        mode=payload.mode,
        engagement="running" if payload.mode == "simulated_engagement" else "not_started",
        persona_name="Maya" if payload.mode == "simulated_engagement" else None,
        persona_description="A careful, curious person who asks for details before proceeding." if payload.mode == "simulated_engagement" else None,
        synthetic=payload.synthetic,
        analysis_provider=assessment["provider"],
        checklist=["domain", "url", "payment_account", "phone", "organisation"],
        simulation_steps=[],
    )
    db.add(case)
    db.flush()
    add_event(db, case.id, "case_created", "Investigation created from a submitted message.")
    add_event(db, case.id, "detection_completed", f"Threat analysis completed using {assessment['provider']} assessment.")
    original = MessageRow(investigation_id=case.id, role="actor", message_index=1, text=payload.original_message)
    db.add(original)
    db.flush()
    indicators = extract_indicators(payload.original_message)
    stored, _ = store_indicators(db, case, original, indicators, synthetic=payload.synthetic)
    case.objective = _objective(indicators)
    if payload.mode == "simulated_engagement":
        add_event(db, case.id, "engagement_started", "Controlled simulated engagement started; no external account is contacted.")
        reply, provider = await generate_persona_reply(db, case, payload.original_message)
        persona_message = MessageRow(investigation_id=case.id, role="persona", message_index=2, text=reply)
        db.add(persona_message)
        if provider == "local_fallback":
            add_event(db, case.id, "review_required", "OpenAI was unavailable; a local simulated persona reply was used.")
    _queue_osint(db, stored, tasks)
    db.commit()
    _publish_new_events(db, before)
    db.refresh(case)
    return _detail(db, case)


@router.get("/investigations/{investigation_id}", response_model=InvestigationDetail, response_model_by_alias=True)
def get_investigation(investigation_id: str, db: Session = Depends(get_db)) -> InvestigationDetail:
    return _detail(db, _case(db, investigation_id))


@router.post("/investigations/{investigation_id}/engagement/next", response_model=InvestigationDetail, response_model_by_alias=True)
async def engagement_next(investigation_id: str, tasks: BackgroundTasks, db: Session = Depends(get_db)) -> InvestigationDetail:
    case = _case(db, investigation_id)
    if case.mode != "simulated_engagement":
        raise HTTPException(status_code=409, detail="This investigation is in analyse-only mode")
    if case.engagement != "running":
        raise HTTPException(status_code=409, detail=f"Simulated engagement is {case.engagement}")
    before = _all_event_ids(db)
    step = next_simulated_actor(case)
    messages = list(db.scalars(select(MessageRow).where(MessageRow.investigation_id == case.id)))
    next_index = max((row.message_index or 0 for row in messages), default=0) + 1
    actor_text = str(step.get("actor", "The simulated actor asks to continue."))[:4000]
    actor_message = MessageRow(
        investigation_id=case.id,
        role="actor",
        message_index=next_index,
        text=actor_text,
        stage=step.get("stage"),
        pattern=step.get("pattern"),
        requests=step.get("requests", []),
    )
    db.add(actor_message)
    db.flush()
    reveals = []
    for item in step.get("reveals", []) or []:
        value = str(item.get("value", ""))
        if value and value.casefold() in actor_text.casefold():
            reveals.append({"type": item.get("type", ""), "value": value})
    if not reveals:
        reveals = extract_indicators(actor_text)
    stored, _ = store_indicators(db, case, actor_message, reveals, synthetic=case.synthetic)
    reply = step.get("persona")
    if reply:
        provider = "scripted simulation"
    else:
        reply, provider = await generate_persona_reply(db, case, actor_text)
    db.add(MessageRow(investigation_id=case.id, role="persona", message_index=next_index + 1, text=reply))
    case.simulation_cursor += 1
    case.objective = step.get("nextObjective", case.objective)
    if step.get("endsEngagement"):
        case.engagement = "ended"
        case.status = "completed"
    else:
        case.status = "engaging"
    case.updated_at = datetime.now(timezone.utc)
    add_event(db, case.id, "agent_replied", f"{case.persona_name or 'SCAMNET persona'} replied using {provider} generation.")
    if provider == "local_fallback":
        add_event(db, case.id, "review_required", "OpenAI was unavailable; a local simulated persona reply was used.")
    _queue_osint(db, stored, tasks)
    db.commit()
    _publish_new_events(db, before)
    return _detail(db, case)


def _set_engagement(investigation_id: str, state: str, db: Session) -> InvestigationDetail:
    case = _case(db, investigation_id)
    if case.mode != "simulated_engagement":
        raise HTTPException(status_code=409, detail="This investigation is in analyse-only mode")
    before = _all_event_ids(db)
    case.engagement = state
    case.status = "completed" if state == "ended" else "engaging"
    case.updated_at = datetime.now(timezone.utc)
    event_type = {"paused": "engagement_paused", "ended": "engagement_ended", "running": "engagement_started"}[state]
    add_event(db, case.id, event_type, f"Simulated engagement {state} by analyst.")
    db.commit()
    _publish_new_events(db, before)
    return _detail(db, case)


@router.post("/investigations/{investigation_id}/engagement/pause", response_model=InvestigationDetail, response_model_by_alias=True)
def engagement_pause(investigation_id: str, db: Session = Depends(get_db)) -> InvestigationDetail:
    return _set_engagement(investigation_id, "paused", db)


@router.post("/investigations/{investigation_id}/engagement/resume", response_model=InvestigationDetail, response_model_by_alias=True)
def engagement_resume(investigation_id: str, db: Session = Depends(get_db)) -> InvestigationDetail:
    return _set_engagement(investigation_id, "running", db)


@router.post("/investigations/{investigation_id}/engagement/end", response_model=InvestigationDetail, response_model_by_alias=True)
def engagement_end(investigation_id: str, db: Session = Depends(get_db)) -> InvestigationDetail:
    return _set_engagement(investigation_id, "ended", db)


@router.get("/network", response_model=GraphData, response_model_by_alias=True)
def network(db: Session = Depends(get_db)) -> GraphData:
    cases_with_sources = set(db.scalars(select(IndicatorSourceRow.investigation_id).distinct()))
    indicators_with_sources = set(db.scalars(select(IndicatorSourceRow.indicator_id).distinct()))
    case_rows = [db.get(InvestigationRow, item) for item in cases_with_sources]
    indicator_rows = [db.get(IndicatorRow, item) for item in indicators_with_sources]
    entities = [GraphEntity(id=row.id, kind="investigation", label=row.case_number, synthetic=row.synthetic) for row in case_rows if row]
    entities.extend(GraphEntity(id=row.id, kind=row.type, label=row.value, evidence_status=row.evidence_status, synthetic=any(source.investigation_id and db.get(InvestigationRow, source.investigation_id).synthetic for source in db.scalars(select(IndicatorSourceRow).where(IndicatorSourceRow.indicator_id == row.id)))) for row in indicator_rows if row)
    relationships = list(db.scalars(select(RelationshipRow).where(or_(
        RelationshipRow.source_entity_id.in_(cases_with_sources | indicators_with_sources),
        RelationshipRow.target_entity_id.in_(cases_with_sources | indicators_with_sources),
    )))) if cases_with_sources or indicators_with_sources else []
    return GraphData(entities=entities, relationships=[_relationship(row) for row in relationships])


@router.get("/indicators")
def list_indicators(q: str | None = None, indicator_type: str | None = Query(None, alias="indicatorType"), db: Session = Depends(get_db)) -> dict:
    query = select(IndicatorRow)
    if q:
        query = query.where(IndicatorRow.value.ilike(f"%{q.strip()}%"))
    if indicator_type:
        query = query.where(IndicatorRow.type == indicator_type)
    rows = list(db.scalars(query.order_by(IndicatorRow.last_seen_at.desc()).limit(200)))
    return {"items": [_wire(_indicator(db, row)) for row in rows], "total": len(rows)}


@router.get("/indicators/{indicator_id}")
def get_indicator(indicator_id: str, db: Session = Depends(get_db)) -> dict:
    row = db.get(IndicatorRow, indicator_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Indicator not found")
    sources = list(db.scalars(select(IndicatorSourceRow).where(IndicatorSourceRow.indicator_id == row.id)))
    case_ids = {source.investigation_id for source in sources}
    evidence = list(db.scalars(select(EvidenceRow).where(EvidenceRow.indicator_id == row.id).order_by(EvidenceRow.captured_at)))
    relationships = list(db.scalars(select(RelationshipRow).where(or_(RelationshipRow.source_entity_id == row.id, RelationshipRow.target_entity_id == row.id))))
    return {
        "indicator": _wire(_indicator(db, row)),
        "investigations": [_wire(_investigation(case)) for case in (db.get(InvestigationRow, item) for item in case_ids) if case],
        "evidence": [_wire(_evidence(item)) for item in evidence],
        "relationships": [_wire(_relationship(item)) for item in relationships],
    }


@router.get("/osint/queries")
def list_osint_queries(db: Session = Depends(get_db)) -> dict:
    rows = list(db.scalars(select(OsintQueryRow).order_by(OsintQueryRow.created_at.desc()).limit(100)))
    return {"items": [_wire(_osint_query(db, row)) for row in rows]}


@router.post("/osint/search", status_code=202)
def search_osint(payload: SearchRequest, tasks: BackgroundTasks, db: Session = Depends(get_db)) -> dict:
    before = _all_event_ids(db)
    indicator = None
    for kind in ("url", "domain", "phone", "payment_account", "payment_method", "organisation"):
        normalized_query = normalize(payload.query, kind)
        if normalized_query:
            indicator = db.scalar(select(IndicatorRow).where(IndicatorRow.normalised == normalized_query, IndicatorRow.type == kind))
            if indicator:
                break
    if payload.indicator_id:
        indicator = db.get(IndicatorRow, payload.indicator_id)
        if indicator is None:
            raise HTTPException(status_code=404, detail="Indicator not found")
    query = create_query(db, payload.query, indicator)
    if indicator:
        cases = set(db.scalars(select(IndicatorSourceRow.investigation_id).where(IndicatorSourceRow.indicator_id == indicator.id)))
        for case_id in cases:
            add_event(db, case_id, "osint_started", f"OSINT research started for {indicator.value}.", indicator_id=indicator.id)
    tasks.add_task(run_query, query.id)
    db.commit()
    _publish_new_events(db, before)
    db.refresh(query)
    return _wire(_osint_query(db, query))


@router.post("/osint/attach", status_code=201)
def attach_osint_result(payload: AttachResult, db: Session = Depends(get_db)) -> dict:
    case = _case(db, payload.investigation_id)
    result = db.get(OsintResultRow, payload.result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="OSINT result not found")
    attachment = attach_result(db, case.id, result.id)
    if result.classification == "reported":
        result.classification = "reported"
    db.commit()
    return {"investigationId": attachment.investigation_id, "resultId": attachment.result_id, "status": "attached"}


@router.get("/events")
def list_events(limit: int = Query(100, ge=1, le=500), investigation_id: str | None = Query(None, alias="investigationId"), db: Session = Depends(get_db)) -> dict:
    query = select(EventRow)
    if investigation_id:
        case = _case(db, investigation_id)
        query = query.where(EventRow.investigation_id == case.id)
    rows = list(db.scalars(query.order_by(EventRow.created_at.desc()).limit(limit)))
    return {"items": [_wire(_event(row)) for row in rows]}


@router.websocket("/ws/events")
async def event_stream(websocket: WebSocket) -> None:
    await websocket.accept()
    subscriber = event_hub.subscribe()
    try:
        while True:
            event = await subscriber[1].get()
            await websocket.send_json(event)
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        event_hub.unsubscribe(subscriber)


@router.get("/settings", response_model=SettingsOut, response_model_by_alias=True)
def get_settings(db: Session = Depends(get_db)) -> SettingsOut:
    row = db.get(WorkspaceSettings, 1)
    if row is None:
        row = WorkspaceSettings(id=1)
        db.add(row)
        db.commit()
        db.refresh(row)
    return SettingsOut(
        workspace_name=row.workspace_name,
        analyst_name=row.analyst_name,
        simulation_mode=row.simulation_mode,
        reduced_motion=row.reduced_motion,
        providers={
            "openai": {"configured": bool(settings.openai_api_key), "status": "configured" if settings.openai_api_key else "not_configured", "model": settings.openai_model if settings.openai_api_key else None},
            "exa": {"configured": bool(settings.exa_api_key), "status": "configured" if settings.exa_api_key else "not_configured"},
        },
    )


@router.put("/settings", response_model=SettingsOut, response_model_by_alias=True)
def update_settings(payload: SettingsUpdate, db: Session = Depends(get_db)) -> SettingsOut:
    row = db.get(WorkspaceSettings, 1)
    if row is None:
        row = WorkspaceSettings(id=1)
        db.add(row)
    row.workspace_name = payload.workspace_name
    row.analyst_name = payload.analyst_name
    row.simulation_mode = payload.simulation_mode
    row.reduced_motion = payload.reduced_motion
    db.commit()
    return get_settings(db)


@router.post("/relationships/{relationship_id}/review")
def review_relationship(relationship_id: str, payload: dict, db: Session = Depends(get_db)) -> dict:
    row = db.get(RelationshipRow, relationship_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Relationship not found")
    status = payload.get("reviewStatus")
    if status not in {"unreviewed", "needs_review", "reviewed"}:
        raise HTTPException(status_code=422, detail="reviewStatus must be unreviewed, needs_review, or reviewed")
    row.review_status = status
    db.commit()
    return _wire(_relationship(row))


def _report_snapshot(db: Session, case: InvestigationRow) -> dict:
    detail = _detail(db, case)
    snapshot = _wire(detail)
    attachments = list(db.scalars(select(OsintAttachmentRow).where(OsintAttachmentRow.investigation_id == case.id)))
    results = [db.get(OsintResultRow, attachment.result_id) for attachment in attachments]
    snapshot["osintResults"] = [_wire(_osint_result(result)) for result in results if result]
    return snapshot


@router.post("/investigations/{investigation_id}/report", status_code=201, response_model=ReportOut, response_model_by_alias=True)
def generate_report(investigation_id: str, db: Session = Depends(get_db)) -> ReportOut:
    case = _case(db, investigation_id)
    before = _all_event_ids(db)
    add_event(db, case.id, "report_generated", f"Investigation report generated for {case.case_number}.")
    db.flush()
    snapshot = _report_snapshot(db, case)
    report = ReportRow(investigation_id=case.id, snapshot=snapshot)
    db.add(report)
    db.commit()
    _publish_new_events(db, before)
    db.refresh(report)
    return ReportOut(id=report.id, investigation_id=report.investigation_id, generated_at=report.generated_at, snapshot=report.snapshot)


@router.get("/reports")
def list_reports(db: Session = Depends(get_db)) -> dict:
    rows = list(db.scalars(select(ReportRow).order_by(ReportRow.generated_at.desc())))
    return {"items": [_wire(ReportOut(id=row.id, investigation_id=row.investigation_id, generated_at=row.generated_at, snapshot=row.snapshot)) for row in rows]}


@router.get("/reports/{report_id}")
def get_report(report_id: str, db: Session = Depends(get_db)) -> dict:
    row = db.get(ReportRow, report_id)
    if row is None:
        case = db.scalar(select(InvestigationRow).where(InvestigationRow.case_number == report_id))
        if case is None:
            case = db.get(InvestigationRow, report_id)
        if case:
            row = db.scalar(select(ReportRow).where(ReportRow.investigation_id == case.id).order_by(ReportRow.generated_at.desc()))
    if row is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return _wire(ReportOut(id=row.id, investigation_id=row.investigation_id, generated_at=row.generated_at, snapshot=row.snapshot))


@router.get("/agents")
def agents() -> dict:
    openai_status = "configured" if settings.openai_api_key else "local fallback"
    exa_status = "connected" if settings.exa_api_key else "synthetic fixtures"
    return {"items": [
        {"id": "detection", "name": "Threat Detection Agent", "description": "Classifies suspicious messages, tactics, risk signals, and initial indicators.", "status": "ready", "provider": openai_status},
        {"id": "engagement", "name": "Engagement Agent", "description": "Maintains the simulated persona and pursues the current collection objective.", "status": "ready", "provider": openai_status},
        {"id": "extraction", "name": "Intelligence Extraction Agent", "description": "Extracts indicators, records source evidence, and compares exact normalized values.", "status": "ready", "provider": "local"},
        {"id": "director", "name": "Investigation Director", "description": "Tracks collection progress, queues research, and records cross-case discoveries.", "status": "ready", "provider": exa_status},
    ]}


@router.get("/search")
def global_search(q: str = Query(min_length=1, max_length=250), db: Session = Depends(get_db)) -> dict:
    pattern = f"%{q.strip()}%"
    cases = list(db.scalars(select(InvestigationRow).where(or_(InvestigationRow.case_number.ilike(pattern), InvestigationRow.classification.ilike(pattern), InvestigationRow.original_message.ilike(pattern))).limit(10)))
    indicators = list(db.scalars(select(IndicatorRow).where(IndicatorRow.value.ilike(pattern)).limit(10)))
    reports = list(db.scalars(select(ReportRow).where(ReportRow.id.ilike(pattern)).limit(10)))
    return {
        "investigations": [_wire(_investigation(case)) for case in cases],
        "indicators": [_wire(_indicator(db, indicator)) for indicator in indicators],
        "reports": [_wire(ReportOut(id=row.id, investigation_id=row.investigation_id, generated_at=row.generated_at, snapshot=row.snapshot)) for row in reports],
    }


@router.post("/demo/reset")
def reset_demo(db: Session = Depends(get_db)) -> dict:
    from app.services.seed import seed_demo_data
    demo_cases = list(db.scalars(select(InvestigationRow).where(InvestigationRow.synthetic.is_(True))))
    case_ids = {case.id for case in demo_cases}
    source_rows = list(db.scalars(select(IndicatorSourceRow).where(IndicatorSourceRow.investigation_id.in_(case_ids)))) if case_ids else []
    indicator_ids = {item.indicator_id for item in source_rows}
    for row in (list(db.scalars(select(OsintAttachmentRow).where(OsintAttachmentRow.investigation_id.in_(case_ids)))) if case_ids else []):
        db.delete(row)
    for row in (list(db.scalars(select(ReportRow).where(ReportRow.investigation_id.in_(case_ids)))) if case_ids else []):
        db.delete(row)
    for row in (list(db.scalars(select(EventRow).where(EventRow.investigation_id.in_(case_ids)))) if case_ids else []):
        db.delete(row)
    for row in (list(db.scalars(select(EvidenceRow).where(EvidenceRow.investigation_id.in_(case_ids)))) if case_ids else []):
        db.delete(row)
    for row in source_rows:
        db.delete(row)
    if case_ids:
        for row in list(db.scalars(select(RelationshipRow).where(or_(RelationshipRow.source_entity_id.in_(case_ids), RelationshipRow.target_entity_id.in_(case_ids))))):
            db.delete(row)
    for case in demo_cases:
        db.delete(case)
    db.flush()
    orphan_indicator_ids = {
        indicator_id for indicator_id in indicator_ids
        if not db.scalar(select(IndicatorSourceRow.id).where(IndicatorSourceRow.indicator_id == indicator_id).limit(1))
    }
    if orphan_indicator_ids:
        for row in list(db.scalars(select(RelationshipRow).where(or_(RelationshipRow.source_entity_id.in_(orphan_indicator_ids), RelationshipRow.target_entity_id.in_(orphan_indicator_ids))))):
            db.delete(row)
    for indicator_id in indicator_ids:
        if indicator_id in orphan_indicator_ids:
            for query in list(db.scalars(select(OsintQueryRow).where(OsintQueryRow.indicator_id == indicator_id))):
                results = list(db.scalars(select(OsintResultRow).where(OsintResultRow.query_id == query.id)))
                result_ids = {result.id for result in results}
                retained_attachment = db.scalar(select(OsintAttachmentRow.id).where(OsintAttachmentRow.result_id.in_(result_ids)).limit(1)) if result_ids else None
                if retained_attachment:
                    query.indicator_id = None
                    continue
                for attachment in (list(db.scalars(select(OsintAttachmentRow).where(OsintAttachmentRow.result_id.in_(result_ids)))) if result_ids else []):
                    db.delete(attachment)
                for result in results:
                    db.delete(result)
                db.delete(query)
            indicator = db.get(IndicatorRow, indicator_id)
            if indicator:
                db.delete(indicator)
    db.commit()
    seed_demo_data(db)
    return {"status": "reset", "syntheticInvestigations": 3}

