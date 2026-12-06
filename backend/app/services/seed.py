from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Investigation, Message, WorkspaceSettings
from app.services.analysis import extract_indicators
from app.services.intelligence import add_event, store_indicators


def _add_message(db: Session, investigation: Investigation, role: str, text: str, index: int) -> Message:
    message = Message(investigation_id=investigation.id, role=role, message_index=index, text=text)
    db.add(message)
    db.flush()
    return message


def seed_demo_data(db: Session) -> None:
    if db.scalar(select(Investigation.id).where(Investigation.synthetic.is_(True)).limit(1)):
        return
    if db.get(WorkspaceSettings, 1) is None:
        db.add(WorkspaceSettings(id=1))

    now = datetime.now(timezone.utc)
    cases = [
        {
            "case_number": "INV-024",
            "classification": "Investment scam",
            "scam_type": "investment",
            "risk_score": 92,
            "risk_level": "critical",
            "confidence": "high",
            "tactics": ["urgency", "financial_request"],
            "risk_signals": ["Promised investment returns", "Requested an upfront deposit"],
            "channel": "whatsapp",
            "original_message": "Congratulations! You have been selected for our exclusive investment programme. Deposit RM500 to get started.",
            "sender": "DEMO-CONTACT-0101",
            "created_at": now - timedelta(hours=3),
            "indicators": [
                {"type": "domain", "value": "invest-example.test"},
                {"type": "payment_account", "value": "DEMO-ACCOUNT-4821"},
                {"type": "phone", "value": "DEMO-CONTACT-0101"},
            ],
            "turns": [
                ("actor", "Register at https://invest-example.test/start to join the investment programme."),
                ("persona", "Could you explain how the programme works before I register?"),
                ("actor", "Send the deposit to DEMO-ACCOUNT-4821 to activate your account."),
                ("persona", "What organisation manages this programme? I want to keep the details together."),
                ("actor", "You can ask for help at DEMO-CONTACT-0101."),
            ],
            "objective": {"title": "Collect key indicators", "reason": "The demo case contains the initial scripted evidence.", "state": "completed", "targets": None},
        },
        {
            "case_number": "INV-023",
            "classification": "Bank impersonation / phishing",
            "scam_type": "bank_impersonation",
            "risk_score": 88,
            "risk_level": "critical",
            "confidence": "high",
            "tactics": ["authority_impersonation", "urgency", "credential_request"],
            "risk_signals": ["Claimed account suspension", "Requested immediate identity verification"],
            "channel": "sms",
            "original_message": "Your bank account has been suspended. Verify your identity immediately to restore access.",
            "sender": "DEMO-CONTACT-0202",
            "created_at": now - timedelta(hours=2),
            "indicators": [
                {"type": "domain", "value": "bank-verify-example.test"},
                {"type": "payment_account", "value": "DEMO-ACCOUNT-7390"},
                {"type": "phone", "value": "DEMO-CONTACT-0202"},
            ],
            "turns": [
                ("actor", "Verify your details at https://bank-verify-example.test/secure immediately."),
                ("persona", "Could you confirm the official organisation name before I continue?"),
                ("actor", "Use DEMO-ACCOUNT-7390 for the verification payment."),
                ("persona", "Is there a contact number for the support team?"),
                ("actor", "Call DEMO-CONTACT-0202 if you have questions."),
            ],
            "objective": {"title": "Verify the claimed organisation", "reason": "The demo case includes a website and payment lead.", "state": "completed", "targets": None},
        },
        {
            "case_number": "INV-022",
            "classification": "Parcel delivery phishing",
            "scam_type": "parcel",
            "risk_score": 74,
            "risk_level": "high",
            "confidence": "high",
            "tactics": ["urgency", "financial_request"],
            "risk_signals": ["Unexpected delivery fee", "Payment requested to release parcel"],
            "channel": "sms",
            "original_message": "Your parcel is on hold. Pay a small redelivery fee to release it.",
            "sender": "DEMO-CONTACT-0303",
            "created_at": now - timedelta(minutes=45),
            "indicators": [
                {"type": "domain", "value": "parcel-example.test"},
                {"type": "phone", "value": "DEMO-CONTACT-0303"},
            ],
            "turns": [
                ("actor", "Track the parcel at https://parcel-example.test/redelivery."),
                ("persona", "What payment method should I use for the redelivery fee?"),
                ("actor", "For delivery support, contact DEMO-CONTACT-0303."),
            ],
            "objective": {"title": "Discover the payment destination", "reason": "A payment account would help compare this case with other investigations.", "state": "in_progress", "targets": "payment_account"},
            "steps": [{
                "actor": "Use DEMO-ACCOUNT-4821 to pay the parcel redelivery fee.",
                "reveals": [{"type": "payment_account", "value": "DEMO-ACCOUNT-4821"}],
                "nextObjective": None,
                "endsEngagement": True,
            }],
        },
    ]

    for data in cases:
        investigation = Investigation(
            case_number=data["case_number"],
            classification=data["classification"],
            scam_type=data["scam_type"],
            status="engaging" if data["case_number"] == "INV-022" else "completed",
            risk_score=data["risk_score"],
            risk_level=data["risk_level"],
            confidence=data["confidence"],
            tactics=data["tactics"],
            risk_signals=data["risk_signals"],
            channel=data["channel"],
            sender=data["sender"],
            original_message=data["original_message"],
            mode="simulated_engagement",
            engagement="running" if data["case_number"] == "INV-022" else "ended",
            persona_name="Maya",
            persona_description="A careful, curious shopper who asks for details before proceeding.",
            objective=data["objective"],
            checklist=["domain", "payment_account", "phone"],
            synthetic=True,
            simulation_steps=data.get("steps", []),
            created_at=data["created_at"],
            updated_at=now,
        )
        db.add(investigation)
        db.flush()
        add_event(db, investigation.id, "case_created", "Synthetic demo investigation created.")
        add_event(db, investigation.id, "detection_completed", "Synthetic threat assessment is ready for review.")
        add_event(db, investigation.id, "engagement_started", "Controlled simulated engagement started.")
        message_index = 0
        for role, text in data["turns"]:
            message_index += 1
            message = _add_message(db, investigation, role, text, message_index)
            if role == "actor":
                extracted = extract_indicators(text)
                for item in data["indicators"]:
                    if item["value"] in text and item not in extracted:
                        extracted.append(item)
                store_indicators(db, investigation, message, extracted, synthetic=True)
        db.flush()

    db.commit()

