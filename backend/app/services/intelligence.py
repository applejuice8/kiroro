import re
from datetime import datetime, timezone
from urllib.parse import urlsplit, urlunsplit

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    Evidence,
    Indicator,
    IndicatorSource,
    Investigation,
    InvestigationEvent,
    Message,
    Relationship,
)


def normalize(value: str, kind: str | None = None) -> str:
    value = value.strip().casefold()
    if kind == "phone":
        digits = re.sub(r"\D", "", value)
        if value.startswith("+"):
            return digits
        if digits.startswith("00"):
            return digits[2:]
        if digits.startswith("0"):
            return f"60{digits[1:]}"
        return digits
    if kind == "payment_account":
        return re.sub(r"[^a-z0-9]", "", value)
    if kind == "url":
        parsed = urlsplit(value if "://" in value else f"https://{value}")
        return urlunsplit(("", parsed.netloc.removeprefix("www."), parsed.path.rstrip("/"), parsed.query, ""))
    if kind == "domain":
        value = value.removeprefix("www.").rstrip(".")
    if value.startswith("www."):
        value = value[4:]
    if value.startswith("http://") or value.startswith("https://"):
        value = re.sub(r"^https?://", "", value)
        value = value.rstrip("/")
    return value


def add_event(db: Session, investigation_id: str, event_type: str, message: str, *, indicator_id: str | None = None, relationship_id: str | None = None) -> InvestigationEvent:
    event = InvestigationEvent(
        investigation_id=investigation_id,
        type=event_type,
        message=message,
        indicator_id=indicator_id,
        relationship_id=relationship_id,
    )
    db.add(event)
    return event


def store_indicators(
    db: Session,
    investigation: Investigation,
    message: Message,
    indicators: list[dict[str, str]],
    *,
    synthetic: bool = False,
) -> tuple[list[Indicator], list[Relationship]]:
    stored: list[Indicator] = []
    relationships: list[Relationship] = []
    for item in indicators:
        kind = item["type"]
        if kind not in {"domain", "url", "phone", "payment_account", "payment_method", "organisation"}:
            continue
        value = item["value"].strip()
        key = normalize(value, kind)
        if not key:
            continue
        indicator = db.scalar(select(Indicator).where(Indicator.type == kind, Indicator.normalised == key))
        if indicator is None:
            indicator = Indicator(
                type=kind,
                value=value,
                normalised=key,
                evidence_status="unverified",
                correlatable=kind not in {"organisation", "payment_method"},
            )
            db.add(indicator)
            db.flush()
        existing_source = db.scalar(
            select(IndicatorSource).where(
                IndicatorSource.indicator_id == indicator.id,
                IndicatorSource.investigation_id == investigation.id,
                IndicatorSource.message_id == message.id,
            )
        )
        if existing_source is None:
            source = IndicatorSource(
                indicator_id=indicator.id,
                investigation_id=investigation.id,
                message_id=message.id,
                message_index=message.message_index,
            )
            db.add(source)
            db.flush()
            excerpt = message.text
            position = message.text.casefold().find(value.casefold())
            if position >= 0:
                excerpt = message.text[max(0, position - 90): min(len(message.text), position + len(value) + 110)]
            db.add(Evidence(
                kind="conversation_excerpt",
                investigation_id=investigation.id,
                message_id=message.id,
                message_index=message.message_index,
                indicator_id=indicator.id,
                excerpt=excerpt,
            ))
            add_event(db, investigation.id, "indicator_extracted", f"{kind.replace('_', ' ').title()} extracted: {value}", indicator_id=indicator.id)
            evidence_id = db.scalar(select(Evidence.id).where(
                Evidence.indicator_id == indicator.id,
                Evidence.investigation_id == investigation.id,
                Evidence.message_id == message.id,
            ))
            mentioned = db.scalar(select(Relationship).where(
                Relationship.source_entity_id == investigation.id,
                Relationship.target_entity_id == indicator.id,
                Relationship.type == "mentioned_in",
            ))
            if mentioned is None:
                mentioned = Relationship(
                    type="mentioned_in",
                    source_entity_id=investigation.id,
                    target_entity_id=indicator.id,
                    indicator_id=indicator.id,
                    confidence=None,
                    evidence_ids=[evidence_id] if evidence_id else [],
                    review_status="unreviewed",
                )
                db.add(mentioned)
            elif evidence_id and evidence_id not in mentioned.evidence_ids:
                mentioned.evidence_ids = [*mentioned.evidence_ids, evidence_id]
        indicator.last_seen_at = datetime.now(timezone.utc)
        stored.append(indicator)
        if not indicator.correlatable:
            continue
        sources = list(db.scalars(select(IndicatorSource).where(IndicatorSource.indicator_id == indicator.id)))
        case_ids = sorted({source.investigation_id for source in sources})
        if len(case_ids) < 2:
            continue
        evidence_ids = list(db.scalars(select(Evidence.id).where(Evidence.indicator_id == indicator.id)))
        for case_id in case_ids:
            if case_id == investigation.id:
                continue
            left_id, right_id = sorted((case_id, investigation.id))
            rel = db.scalar(select(Relationship).where(
                Relationship.source_entity_id == left_id,
                Relationship.target_entity_id == right_id,
                Relationship.type == "shares_indicator",
                Relationship.indicator_id == indicator.id,
            ))
            if rel is None:
                rel = Relationship(
                    type="shares_indicator",
                    source_entity_id=left_id,
                    target_entity_id=right_id,
                    indicator_id=indicator.id,
                    confidence=1.0,
                    evidence_ids=evidence_ids,
                    review_status="needs_review",
                )
                db.add(rel)
                db.flush()
                relationships.append(rel)
                for linked_case_id in (left_id, right_id):
                    add_event(db, linked_case_id, "relationship_discovered", f"Shared {kind.replace('_', ' ')} found across investigations; analyst review required.", indicator_id=indicator.id, relationship_id=rel.id)
            else:
                rel.evidence_ids = sorted(set(rel.evidence_ids or []) | set(evidence_ids))
                if case_id == investigation.id:
                    relationships.append(rel)
    investigation.updated_at = datetime.now(timezone.utc)
    return stored, relationships


def store_target_phone(db: Session, investigation: Investigation, phone: str) -> Indicator:
    key = normalize(phone, "phone")
    indicator = db.scalar(select(Indicator).where(Indicator.type == "phone", Indicator.normalised == key))
    if indicator is None:
        indicator = Indicator(type="phone", value=phone, normalised=key, evidence_status="unverified", correlatable=True)
        db.add(indicator)
        db.flush()
    source = db.scalar(select(IndicatorSource).where(
        IndicatorSource.indicator_id == indicator.id,
        IndicatorSource.investigation_id == investigation.id,
        IndicatorSource.is_target.is_(True),
    ))
    if source:
        return indicator
    source = IndicatorSource(
        indicator_id=indicator.id,
        investigation_id=investigation.id,
        message_id=None,
        message_index=None,
        is_target=True,
    )
    db.add(source)
    db.flush()
    evidence = Evidence(
        kind="case_message",
        investigation_id=investigation.id,
        message_id=None,
        message_index=None,
        indicator_id=indicator.id,
        excerpt=f"Reported target number for this simulated investigation: {phone}",
    )
    db.add(evidence)
    db.flush()
    mentioned = db.scalar(select(Relationship).where(
        Relationship.source_entity_id == investigation.id,
        Relationship.target_entity_id == indicator.id,
        Relationship.type == "mentioned_in",
        Relationship.indicator_id == indicator.id,
    ))
    if mentioned is None:
        db.add(Relationship(
            type="mentioned_in",
            source_entity_id=investigation.id,
            target_entity_id=indicator.id,
            indicator_id=indicator.id,
            evidence_ids=[evidence.id],
            review_status="unreviewed",
        ))
    else:
        mentioned.evidence_ids = sorted(set(mentioned.evidence_ids or []) | {evidence.id})

    case_ids = sorted({item.investigation_id for item in db.scalars(select(IndicatorSource).where(IndicatorSource.indicator_id == indicator.id))})
    evidence_ids = list(db.scalars(select(Evidence.id).where(Evidence.indicator_id == indicator.id)))
    for case_id in case_ids:
        if case_id == investigation.id:
            continue
        left_id, right_id = sorted((case_id, investigation.id))
        relation = db.scalar(select(Relationship).where(
            Relationship.source_entity_id == left_id,
            Relationship.target_entity_id == right_id,
            Relationship.type == "shares_indicator",
            Relationship.indicator_id == indicator.id,
        ))
        if relation is None:
            relation = Relationship(
                type="shares_indicator",
                source_entity_id=left_id,
                target_entity_id=right_id,
                indicator_id=indicator.id,
                confidence=1.0,
                evidence_ids=evidence_ids,
                review_status="needs_review",
            )
            db.add(relation)
            db.flush()
            for linked_case_id in (left_id, right_id):
                add_event(db, linked_case_id, "relationship_discovered", "The same reported phone number appears across investigations; analyst review required.", indicator_id=indicator.id, relationship_id=relation.id)
        else:
            relation.evidence_ids = sorted(set(relation.evidence_ids or []) | set(evidence_ids))
    indicator.last_seen_at = datetime.now(timezone.utc)
    investigation.updated_at = datetime.now(timezone.utc)
    return indicator
