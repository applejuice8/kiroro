# Scamilton

Scamilton is a scam investigation demo. It lets analysts review suspicious conversations, collect indicators such as phone numbers and payment accounts, and spot when the same details appear in other cases.

The project includes a React frontend and a FastAPI backend. Demo data is synthetic. AI replies and external search are optional integrations; without credentials, the app can run as a local demo.

## Run the frontend

```sh
cd frontend
pnpm install
pnpm dev
```

## Run the backend

```sh
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API docs are available at `http://127.0.0.1:8000/docs`.
