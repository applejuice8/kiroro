from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Investigation, Message


def _local_persona_reply(investigation: Investigation) -> str:
    objective = (investigation.objective or {}).get("targets")
    asks = {
        "domain": "Could you share the official website so I can check that I have the right details?",
        "payment_account": "What payment method should I use, and where would the payment go?",
        "phone": "Is there an official contact number I can use if I have questions?",
        "organisation": "Which organisation is running this offer?",
        "url": "Could you send the website address so I can read the details first?",
    }
    return asks.get(objective, "Could you explain the next step and where I can read more about it?")


async def generate_persona_reply(db: Session, investigation: Investigation, actor_message: str) -> tuple[str, str]:
    if not settings.openai_api_key:
        return _local_persona_reply(investigation), "local"
    history = list(db.scalars(select(Message).where(Message.investigation_id == investigation.id).order_by(Message.message_index)))
    transcript = "\n".join(f"{item.role}: {item.text}" for item in history[-10:])
    objective = (investigation.objective or {}).get("title", "Collect useful evidence")
    prompt = (
        "Write one short, cautious reply for SCAMNET's fictional simulated persona. This is a local simulation, "
        "not a message to a real person. Ask a natural question that advances the stated intelligence objective. "
        "Do not claim to have paid, disclose personal information, threaten anyone, or invent URLs, account numbers, "
        "phone numbers, organisations, or other evidence. Return only the reply text.\n\n"
        f"Objective: {objective}\nRecent transcript:\n{transcript}\nSimulated actor turn: {actor_message}"
    )
    try:
        async with httpx.AsyncClient(timeout=18) as client:
            response = await client.post(
                "https://api.openai.com/v1/responses",
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                json={"model": settings.openai_model, "input": prompt, "max_output_tokens": 120},
            )
            response.raise_for_status()
            body = response.json()
        text = body.get("output_text")
        if not text:
            text = " ".join(
                block.get("text", "")
                for item in body.get("output", [])
                for block in item.get("content", [])
                if block.get("type") == "output_text"
            )
        text = " ".join(str(text or "").split())
        if not text or len(text) > 600:
            raise ValueError("Empty or overlong model output")
        return text, "openai"
    except (httpx.HTTPError, KeyError, TypeError, ValueError):
        return _local_persona_reply(investigation), "local_fallback"


def next_simulated_actor(investigation: Investigation) -> dict[str, Any]:
    remaining = investigation.simulation_steps[investigation.simulation_cursor:]
    if remaining:
        return remaining[0]
    return {
        "actor": "The simulated actor asks you to continue with the request from the original message.",
        "reveals": [],
        "nextObjective": investigation.objective,
        "endsEngagement": False,
    }

