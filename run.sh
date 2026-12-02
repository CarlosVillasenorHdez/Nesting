#!/usr/bin/env bash
# Start NestBox on http://localhost:8000
cd "$(dirname "$0")"
python3 -m venv .venv 2>/dev/null; source .venv/bin/activate
pip install -q -r requirements.txt
exec python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
