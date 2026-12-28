# prelegal
A platform for drafting common legal agreements

## Status
🚧 This project is in progress. Expected completion: December 31, 2026.

The Mutual NDA creator is the only document available so far. The login screen is a placeholder: it
accepts anything and there is no authentication yet.

## Run
Requires Docker with Compose 2.24 or later. Run the scripts for your system, then open
http://localhost:8000.

| | Start | Stop |
|---|---|---|
| Mac | `scripts/start-mac.sh` | `scripts/stop-mac.sh` |
| Linux | `scripts/start-linux.sh` | `scripts/stop-linux.sh` |
| Windows | `scripts\start-windows.ps1` | `scripts\stop-windows.ps1` |

The database is temporary: every start creates a new, empty one.

## Structure
- `backend/`: FastAPI app serving the API under `/api` and the built frontend. Test with `uv run pytest`.
- `frontend/`: Next.js app, exported as a static site. See its [README](frontend/README.md).
- `templates/`: the legal agreement templates, listed in `catalog.json`.
