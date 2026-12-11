# TTMM 2026 | E-Cell IIT Bombay

This bundle contains the Angular frontend and a runnable Django project wrapper around the supplied `ttmm_26` application. The unrelated `hospiportal` application has been excluded.

## Requirements
- Node.js 20.19+ (or a version supported by Angular 20)
- Python 3.10+

## Start the backend (PowerShell)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py check
python manage.py migrate
python manage.py create_ttmm_demo_investors
python manage.py runserver
```

Backend API base: `http://localhost:8000/ttmm26/`

Demo investor accounts (local testing only):
- `ttmm_demo_1` / `TTMMdemo#2026A`
- `ttmm_demo_2` / `TTMMdemo#2026B`

In local development, the frontend login offers these demo investors in a dropdown and does not ask for a password. This shortcut only works while Django `DEBUG=True`, and only for the two demo accounts above; normal password authentication remains enabled for other environments.

The demo command refuses to run when `DEBUG=False`. Remove these accounts before deployment. Demo accounts are not production credentials.

## Start the frontend (second terminal)
```powershell
cd frontend
npm ci
npm start
```
Open `http://localhost:4200`.

The frontend API URL is configured in `frontend/src/environments/environment.ts` and currently points to `http://localhost:8000/ttmm26/`.

## Important setup for bidding
Creating investor users does not automatically create a bidding session. For bids to be accepted, create at least one Startup and a `PortalControl` row with `control_name=ttmm`, `current_scene=1`, `allow_bids=True`, and `current_startup` set to that Startup. You can do this in Django admin at `http://localhost:8000/admin/` after creating a superuser:
```powershell
python manage.py createsuperuser
```

## Notes
- This scaffold makes the supplied Django app runnable locally. It uses SQLite for a fresh local database; it does not contain or migrate your senior's production database.
- Existing TTMM models, serializers, views, URL patterns and migrations are preserved from the supplied backend repository.
- The frontend's original Angular entrypoint is used. No Node.js runtime imports, `process`, `Buffer`, remote blockchain calls, or dynamically executed downloaded code are present in `src/main.ts`.
- Review API compatibility and test the full bidding workflow locally before deploying or connecting to any live E-Cell service.
