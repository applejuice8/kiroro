from datetime import datetime
from urllib.parse import urlparse

import httpx
from sqlalchemy import select
from app.config import settings
from app.events import event_hub
from app.models import Indicator, IndicatorSource, InvestigationEvent, OsintAttachment, OsintQuery, OsintResult


def _fixture_for(query_text: str) -> list[dict]:
    q = query_text.casefold()
    if "invest-example.test" in q:
        return [{
            "title": "Synthetic demo record: investment platform indicator",
            "url": "https://intel.example.test/demo/investment-domain",
            "publishedDate": None,
            "text": "Synthetic fixture only. This example domain is reserved for documentation and is not a real threat report.",
        }]
    if "bank-verify-example.test" in q:
        return [{
            "title": "Synthetic demo record: bank verification indicator",
            "url": "https://intel.example.test/demo/bank-domain",
            "publishedDate": None,
            "text": "Synthetic fixture only. This example domain is reserved for documentation and is not a real threat report.",
        }]
    if "parcel-example.test" in q:
        return [{
            "title": "Synthetic demo record: parcel delivery indicator",
            "url": "https://intel.example.test/demo/parcel-domain",
            "publishedDate": None,
            "text": "Synthetic fixture only. This example domain is reserved for documentation and is not a real threat report.",
        }]
    return []


def run_query(query_id: str) -> None:
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        query = db.get(OsintQuery, query_id)
        if query is None:
            return
        query.status = "searching"
        db.commit()
        try:
            created_events = []
            if settings.exa_api_key:
                with httpx.Client(timeout=28) as client:
                    response = client.post(
                        "https://api.exa.ai/search",
                        headers={"x-api-key": settings.exa_api_key},
                        json={
                            "query": query.query,
                            "type": "auto",
                            "numResults": 5,
                            "contents": {"highlights": True},
                        },
                    )
                    response.raise_for_status()
                    hits = response.json().get("results", [])
                query.synthetic = False
            else:
                hits = _fixture_for(query.query)
                query.synthetic = True
            for hit in hits:
                url = str(hit.get("url", ""))
                domain = urlparse(url).netloc.lower() or "unknown source"
                published = hit.get("publishedDate") or hit.get("published_date")
                parsed_date = None
                if published:
                    try:
                        parsed_date = datetime.fromisoformat(str(published).replace("Z", "+00:00"))
                    except ValueError:
                        parsed_date = None
                text = hit.get("text") or hit.get("highlights") or hit.get("summary") or "No source excerpt was returned."
                if isinstance(text, list):
                    text = " ".join(str(part) for part in text)
                db.add(OsintResult(
                    query_id=query.id,
                    title=str(hit.get("title") or "Untitled source")[:500],
                    source_domain=domain[:255],
                    url=url,
                    published_at=parsed_date,
                    excerpt=str(text)[:2400],
                    classification="unverified" if query.synthetic else "reported",
                    synthetic=query.synthetic,
                ))
            query.status = "completed" if hits else "no_results"
            query.error = None
            if query.indicator_id:
                indicator = db.get(Indicator, query.indicator_id)
                if indicator:
                    case_ids = set(db.scalars(select(IndicatorSource.investigation_id).where(IndicatorSource.indicator_id == indicator.id)))
                    for case_id in case_ids:
                        event = InvestigationEvent(
                            investigation_id=case_id,
                            type="osint_completed",
                            message=f"OSINT search completed for {indicator.value}; {len(hits)} result(s).",
                            indicator_id=indicator.id,
                        )
                        db.add(event)
                        created_events.append(event)
            db.commit()
            for event in created_events:
                event_hub.publish({
                    "id": event.id,
                    "investigationId": event.investigation_id,
                    "type": event.type,
                    "message": event.message,
                    "createdAt": event.created_at.isoformat(),
                    "indicatorId": event.indicator_id,
                    "relationshipId": event.relationship_id,
                })
        except (httpx.HTTPError, ValueError, TypeError) as exc:
            query.status = "failed"
            query.error = f"OSINT search failed ({type(exc).__name__}). Check the Exa key and try again."
            db.commit()
    finally:
        db.close()


def create_query(db: Session, query_text: str, indicator: Indicator | None = None) -> OsintQuery:
    query = OsintQuery(
        query=query_text,
        indicator_id=indicator.id if indicator else None,
        status="queued",
        synthetic=not bool(settings.exa_api_key),
    )
    db.add(query)
    db.flush()
    return query


def attach_result(db: Session, investigation_id: str, result_id: str) -> OsintAttachment:
    attachment = db.scalar(select(OsintAttachment).where(
        OsintAttachment.investigation_id == investigation_id,
        OsintAttachment.result_id == result_id,
    ))
    if attachment is None:
        attachment = OsintAttachment(investigation_id=investigation_id, result_id=result_id)
        db.add(attachment)
    return attachment

