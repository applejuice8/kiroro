import re
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api import _all_event_ids, _case, _publish_new_events, _queue_osint, _set_engagement, engagement_next
from app.database import get_db
from app.models import Indicator, IndicatorSource, Investigation, InvestigationEvent, Message, WorkspaceSettings
from app.schemas import AgentSpawn
from app.services.analysis import analyse_message
from app.services.intelligence import add_event, normalize, store_target_phone

router = APIRouter(prefix="/api")

SCAM_TYPE_LABELS = {
    "investment": "Investment scam",
    "bank_impersonation": "Bank impersonation",
    "parcel": "Parcel delivery phishing",
}
PERSONA_IDS = {"investment": "investor", "bank_impersonation": "bank_customer", "parcel": "shopper"}


def _case_number(db: Session) -> str:
    current = [
        int(match.group(1))
        for value in db.scalars(select(Investigation.case_number))
        if (match := re.fullmatch(r"INV-(\d+)", value))
    ]
    return f"INV-{max(current, default=0) + 1:03d}"


def _iso(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


def _phone_key(value: str) -> str:
    digits = re.sub(r"\D", "", value)
    if value.strip().startswith("+"):
        return digits
    if digits.startswith("00"):
        return digits[2:]
    if digits.startswith("0"):
        return f"60{digits[1:]}"
    return digits


def _agent(row: Investigation) -> dict:
    if row.status == "failed":
        status = "failed"
    elif row.status == "stopped":
        status = "stopped"
    elif row.engagement == "paused":
        status = "paused"
    elif row.engagement == "running":
        status = "engaging"
    elif row.engagement == "ended":
        status = "completed"
    else:
        status = "completed" if row.status == "completed" else "engaging"
    return {
        "id": row.case_number,
        "phone": row.sender or "",
        "phoneKey": _phone_key(row.sender or ""),
        "status": status,
        "scamType": row.scam_type if row.scam_type in {"investment", "bank_impersonation", "parcel"} else "unclassified",
        "persona": {
            "id": PERSONA_IDS.get(row.scam_type, "shopper"),
            "name": row.persona_name or "Scamilton persona",
            "description": row.persona_description or "A cautious, curious simulated participant.",
        },
        "botHandle": "simulated",
        "note": row.notes,
        "spawnedFrom": row.spawned_from,
        "failureReason": row.failure_reason,
        "synthetic": row.synthetic,
        "createdAt": _iso(row.created_at),
        "updatedAt": _iso(row.updated_at),
    }


def _step_for_ui(step: dict) -> dict:
    return {
        "scammer": step.get("actor", ""),
        "agent": step.get("persona", ""),
        "stage": step.get("stage", "followup"),
        "pattern": step.get("pattern", "Simulated conversation"),
        "requests": step.get("requests", []),
        "reveals": step.get("reveals", []),
    }


@router.get("/agent-store")
def read_agent_store(db: Session = Depends(get_db)) -> dict:
    cases = list(db.scalars(select(Investigation).where(
        Investigation.mode == "simulated_engagement",
        Investigation.sender.is_not(None),
    ).order_by(Investigation.created_at)))
    case_ids = {case.id for case in cases}
    public_ids = {case.id: case.case_number for case in cases}
    messages = list(db.scalars(select(Message).where(Message.investigation_id.in_(case_ids)).order_by(Message.created_at, Message.message_index))) if case_ids else []
    source_rows = list(db.scalars(select(IndicatorSource).where(IndicatorSource.investigation_id.in_(case_ids)))) if case_ids else []
    indicator_ids = {source.indicator_id for source in source_rows}
    indicators = list(db.scalars(select(Indicator).where(Indicator.id.in_(indicator_ids)))) if indicator_ids else []

    mapped_messages = []
    role_map = {"actor": "scammer", "persona": "agent", "system": "system"}
    for row in messages:
        mapped_messages.append({
            "id": row.id,
            "agentId": public_ids[row.investigation_id],
            "role": role_map.get(row.role, "system"),
            "index": row.message_index,
            "text": row.text,
            "createdAt": _iso(row.created_at),
            "stage": row.stage,
            "pattern": row.pattern,
            "requests": row.requests or [],
        })

    mapped_indicators = []
    for indicator in indicators:
        sources = [source for source in source_rows if source.indicator_id == indicator.id]
        # The backend retains fictional fixture placeholders; they are not phone numbers a user can spawn.
        if indicator.type == "phone" and indicator.value.startswith("DEMO-CONTACT-"):
            continue
        mapped_indicators.append({
            "id": indicator.id,
            "type": indicator.type,
            "value": indicator.value,
            "normalised": indicator.normalised,
            "firstSeenAt": _iso(indicator.first_seen_at),
            "sources": [{
                "agentId": public_ids[source.investigation_id],
                "messageIndex": source.message_index,
                "at": _iso(source.extracted_at),
                "isTarget": source.is_target,
            } for source in sources],
        })

    scripts = {
        case.case_number: [_step_for_ui(step) for step in case.simulation_steps[case.simulation_cursor:]]
        for case in cases
    }
    return {
        "version": 2,
        "agents": [_agent(case) for case in cases],
        "messages": mapped_messages,
        "indicators": mapped_indicators,
        "scripts": scripts,
    }


@router.post("/agents", status_code=201)
async def spawn_agent(payload: AgentSpawn, tasks: BackgroundTasks, db: Session = Depends(get_db)) -> dict:
    before = _all_event_ids(db)
    phone_key = normalize(payload.phone, "phone")
    duplicate = db.scalar(select(IndicatorSource.id).join(Indicator, Indicator.id == IndicatorSource.indicator_id).where(
        Indicator.type == "phone",
        Indicator.normalised == phone_key,
        IndicatorSource.is_target.is_(True),
    ).limit(1))
    if duplicate:
        raise HTTPException(status_code=409, detail="An agent is already assigned to this number.")

    scenario_text = "\n".join([payload.opening, *(step.scammer for step in payload.steps)])
    assessment = await analyse_message(scenario_text)
    now = datetime.now(timezone.utc)
    scenario_steps = [
        {
            "actor": step.scammer,
            "persona": step.agent,
            "stage": step.stage,
            "pattern": step.pattern,
            "requests": step.requests,
            "reveals": step.reveals,
            "nextObjective": None,
            "endsEngagement": index == len(payload.steps) - 1,
        }
        for index, step in enumerate(payload.steps)
    ]
    first_target = next((reveal["type"] for step in scenario_steps for reveal in step["reveals"]), "payment_account")
    case = Investigation(
        case_number=_case_number(db),
        classification=SCAM_TYPE_LABELS[payload.scam_type],
        scam_type=payload.scam_type,
        status="engaging",
        risk_score=assessment["riskScore"],
        risk_level=assessment["riskLevel"],
        confidence=assessment["confidence"],
        tactics=assessment["tactics"],
        risk_signals=assessment["riskSignals"],
        channel="other",
        sender=payload.phone,
        spawned_from=payload.spawned_from,
        notes=payload.note,
        original_message=f"Reported suspicious phone number: {payload.phone}",
        mode="simulated_engagement",
        engagement="running",
        persona_name=payload.persona_name,
        persona_description=payload.persona_description,
        objective={
            "title": f"Collect {first_target.replace('_', ' ')}",
            "reason": "The simulated conversation follows its evidence-gathering checklist.",
            "state": "in_progress",
            "targets": first_target,
        },
        checklist=["organisation", "domain", "payment_account", "payment_method", "phone"],
        synthetic=True,
        analysis_provider=assessment["provider"],
        simulation_steps=scenario_steps,
        created_at=now,
        updated_at=now,
    )
    db.add(case)
    db.flush()
    add_event(db, case.id, "case_created", "Synthetic simulated agent created for a reported phone number.")
    add_event(db, case.id, "detection_completed", f"Scenario assessment completed using {assessment['provider']} analysis.")
    add_event(db, case.id, "engagement_started", "Controlled simulated engagement started; no Telegram message was sent.")
    opening = Message(investigation_id=case.id, role="persona", message_index=1, text=payload.opening)
    db.add(opening)
    db.flush()
    target = store_target_phone(db, case, payload.phone)
    _queue_osint(db, [target], tasks)
    db.commit()
    _publish_new_events(db, before)
    db.refresh(case)
    return _agent(case)


@router.post("/agents/{agent_id}/pause")
def pause_agent(agent_id: str, db: Session = Depends(get_db)) -> dict:
    case = _case(db, agent_id)
    if case.engagement != "running":
        raise HTTPException(status_code=409, detail="Only a running simulated agent can be paused")
    _set_engagement(agent_id, "paused", db)
    return {"status": "paused"}


@router.post("/agents/{agent_id}/resume")
def resume_agent(agent_id: str, db: Session = Depends(get_db)) -> dict:
    case = _case(db, agent_id)
    if case.engagement != "paused":
        raise HTTPException(status_code=409, detail="Only a paused simulated agent can resume")
    _set_engagement(agent_id, "running", db)
    return {"status": "engaging"}


@router.post("/agents/{agent_id}/stop")
def stop_agent(agent_id: str, db: Session = Depends(get_db)) -> dict:
    before = _all_event_ids(db)
    case = _case(db, agent_id)
    case.engagement = "ended"
    case.status = "stopped"
    case.updated_at = datetime.now(timezone.utc)
    add_event(db, case.id, "engagement_ended", "Simulated agent stopped by analyst.")
    db.commit()
    _publish_new_events(db, before)
    return {"status": "stopped"}


@router.post("/agents/{agent_id}/retry")
def retry_agent(agent_id: str, db: Session = Depends(get_db)) -> dict:
    before = _all_event_ids(db)
    case = _case(db, agent_id)
    if case.status != "failed":
        raise HTTPException(status_code=409, detail="Only a failed simulated agent can be retried")
    case.status = "engaging"
    case.engagement = "running"
    case.simulation_cursor = 0
    case.failure_reason = None
    case.updated_at = datetime.now(timezone.utc)
    add_event(db, case.id, "engagement_started", "Simulated agent retry started.")
    db.commit()
    _publish_new_events(db, before)
    return {"status": "engaging"}


@router.post("/agents/{agent_id}/next")
async def simulate_agent_next(agent_id: str, tasks: BackgroundTasks, db: Session = Depends(get_db)) -> dict:
    result = await engagement_next(agent_id, tasks, db)
    return {"finished": result.engagement == "ended"}

