# SCAMNET backend

FastAPI service for the SCAMNET investigation workflow. It stores cases, messages, indicators, evidence, exact-match relationships, OSINT results, and report snapshots. Synthetic records are clearly identified in API responses.

## Run locally

Python 3.11 or newer is recommended.

```sh
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

The default database is `backend/scamnet.db`, so the demo can start without a separate database service. The API creates its tables and seeds three synthetic cases on first start. Open `http://127.0.0.1:8000/docs` for the interactive API reference.

### PostgreSQL

The schema also supports PostgreSQL. Start the included local service with `docker compose up -d postgres` from this directory, then set this value in `backend/.env`:

```dotenv
DATABASE_URL=postgresql+psycopg://scamnet:scamnet@localhost:5432/scamnet
```

### Optional providers

Without provider keys, analysis uses a deterministic local classifier, engagement uses a scripted simulated actor and persona, and OSINT returns only clearly marked synthetic fixtures for the three `.test` demo domains. Set keys in `.env` to enable provider requests:

```dotenv
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4o-mini
EXA_API_KEY=...
```

OpenAI is used for message analysis and simulated persona replies. Exa is used for public search. Submitted URLs are not fetched or opened by SCAMNET; when Exa is enabled, extracted indicators are sent as search queries. Keys are read from the environment and are never returned by the settings API.

## Main API routes

All HTTP routes use the `/api` prefix and camelCase JSON fields.

| Route | Purpose |
| --- | --- |
| `GET /api/dashboard` | Dashboard totals, threat distribution, recent cases, and activity |
| `GET/POST /api/investigations` | Search/list cases or submit a message for analysis |
| `GET /api/investigations/{id}` | Case, transcript, evidence, events, indicators, and relationships |
| `POST /api/investigations/{id}/engagement/{next,pause,resume,end}` | Advance or control simulated engagement |
| `GET /api/network` | Stable graph entities and stored edges |
| `GET /api/indicators` and `GET /api/indicators/{id}` | Indicator list, source cases, evidence, and relationships |
| `GET/POST /api/osint/queries` and `POST /api/osint/search` | Research history and new Exa or fixture searches |
| `POST /api/osint/attach` | Attach a result to an investigation |
| `POST /api/investigations/{id}/report` | Create a report snapshot from stored case data |
| `GET/PUT /api/settings` | Workspace settings and provider key configuration status |
| `POST /api/demo/reset` | Rebuild synthetic demo cases while retaining non-synthetic cases |
| `WS /api/ws/events` | Stream newly created investigation events |

### Submit an investigation

```json
{
  "originalMessage": "Your parcel is on hold. Pay a fee to release it.",
  "channel": "sms",
  "sender": null,
  "notes": null,
  "mode": "simulated_engagement",
  "simulationConsent": true,
  "synthetic": false
}
```

Engagement always runs in a simulation. No message is sent to a messaging platform or external account. A repeated normalized indicator creates stored evidence links and a `shares_indicator` relationship that remains marked for analyst review.

## Prototype limitations

- The API is intended for a local hackathon prototype and does not include user authentication or production deployment controls.
- SQLAlchemy creates the initial schema on startup; this prototype does not include an Alembic migration history.
- OpenAI and Exa calls need valid API keys and may incur provider usage charges.
- The local classifier is a deterministic demonstration fallback, not a calibrated fraud detector.
