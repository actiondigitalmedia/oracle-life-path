# AGENTS.md

## Cursor Cloud specific instructions

Oracle Life Path is a spiritual-profile web app made of two dev services plus a Python calc engine. Dependencies are installed by the startup update script (backend/frontend `npm install`, and `pip3 install -r files/oracle_engine/requirements.txt`); the notes below cover the non-obvious runtime details.

### Services
- **Backend API** — `cd backend && npm run dev` (nodemon) or `npm start`. Express on port `3000` (see `backend/README.md` for endpoints).
- **Frontend** — `cd frontend && npm run dev`. Vite/React on port `5173`, proxies `/api` → `http://localhost:3000` (see `frontend/vite.config.js`). Run the backend too or all `/api` calls fail.

### Non-obvious gotchas
- **Database is SQLite, not Postgres.** `backend/README.md` describes Postgres, but the running code (`backend/db.js`) uses Node's built-in `node:sqlite` and applies `backend/schema.sqlite.sql`. No external DB service is needed. The DB file (`backend/oracle_life_path.db`, gitignored) is auto-created on first backend start. The `SQLite is an experimental feature` warning from Node is expected. Requires Node 18+ with `node:sqlite` (Node 22 present); `node --version` should be ≥ 20.
- **Python engine runs via the system `python3`.** `backend/index.js` shells out to `python3 backend/oracle_cli.py`, so `skyfield`/`skyfield-data` must be importable by the same `python3` on PATH — do NOT rely on a project virtualenv unless you also make that interpreter the one on PATH. The update script installs these globally for that reason.
- **Outbound internet is used at runtime.** `/api/geocode` calls OpenStreetMap Nominatim and `/api/timezone` uses `geo-tz`. The profile form has a "Enter coordinates manually" / "Enter UTC offset manually" fallback if geocoding is unavailable.
- **`ANTHROPIC_API_KEY` is optional** (only the AI written-reading synthesis layer needs it). Core numerology/astrology/jyotish calculations work with no API keys.
- **Human Design shows "Calculating..." in the UI** — this is a known scaffold limitation of the engine (see `files/README.md`), not an environment problem.

### Quick verification
- Engine directly: `echo '{"command":"build_profile","birth_data":{"full_name":"Test","local_birth":"1990-05-15T10:30:00","utc_offset_hours":-5.0}}' | python3 backend/oracle_cli.py`
- API end-to-end: `POST /api/register` then `POST /api/profile/complete` (payload example in `backend/README.md`).
