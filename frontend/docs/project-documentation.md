# Project Documentation

## Overview

MenCare Health Hub is a web platform for men's urological and reproductive health
education. It helps users learn about conditions, understand symptoms, check common myths,
and find healthcare services. It is for education only. It is not a diagnosis or treatment
service.

## Architecture

```
Browser (React + Vite)
        |
        |  fetch /api/v1/*
        v
FastAPI backend (backend/app)
        |
        |  supabase-py (anon key for reads, service role key for admin writes)
        v
Supabase PostgreSQL (database/schema.sql, database/seed/seed.sql)
```

- The frontend never talks to Supabase directly. It calls the FastAPI backend.
- Public reads use the Supabase anon key with SELECT-only row level security.
- Admin writes need a Supabase admin token. The backend checks the token, then uses the
  service role key.

## Project structure

```
.
├── backend/                 FastAPI app, tests, Dockerfile
│   └── app/
│       ├── core/            Settings and admin token security
│       ├── database/        Supabase client helpers
│       ├── models/          Pydantic request and response models
│       ├── repositories/    Supabase data access
│       ├── routes/          API endpoints (CRUD helper in _crud.py)
│       └── services/        Search and symptom helpers
├── database/
│   ├── schema.sql           Tables, triggers, and RLS policies
│   └── seed/seed.sql        Sample content
├── docs/                    Documentation
├── scripts/
│   └── generate-seed.mjs    Builds the seed from frontend content
├── src/                     React frontend
│   ├── components/          Shared UI components
│   ├── data/                Bundled preview content
│   ├── pages/               Public and admin pages
│   └── services/            API client and content loader
├── .env.example             Environment variable template
├── package.json             Frontend scripts and dependencies
└── vite.config.js           Vite config and /api dev proxy
```

Old duplicate files inside this app folder were removed. The parent folder
(`MENCARE-HEALTH-HUB/`) still holds an older tracked copy of the project. It is not used
by the build. See the "Cleanup needed" section below.

## Frontend routes

| Route | Page | Data source |
| --- | --- | --- |
| `/` | Home | Static sections. |
| `/health-topics` | HealthTopics | `GET /api/v1/categories`, `/conditions` with local fallback. |
| `/health-topics/:slug` | ConditionDetail | Conditions list, filtered by slug. |
| `/symptoms` | Symptoms | `GET /api/v1/symptoms`, `/conditions` with local fallback. |
| `/services` | HealthcareServices | `GET /api/v1/facilities` with local fallback. |
| `/health-facts` | HealthFacts | `GET /api/v1/health-facts`. |
| `/myth-facts` | MythFacts | `GET /api/v1/myth-facts` with sample fallback. |
| `/search` | SearchPage | `GET /api/v1/search` with local fallback. |
| `/privacy` | PrivacyPolicy | Static page. |
| `/terms` | Terms | Static page. |
| `/contact` | Contact | Static page. |
| `/admin/login` | AdminLogin | `POST /api/v1/admin/login`. |
| `/admin/health-facts` | AdminHealthFacts | Health facts API. Admin only. |
| `/admin/myth-facts` | AdminMythFacts | Myth facts API. Admin only. |

Admin pages are protected by a token check on `localStorage` (`mencare_token`). The
backend also checks every write request, so the token check is not the only guard.

## Frontend services

- `src/services/api.js`: one fetch wrapper. Adds the JSON header, adds the bearer token for
  admin calls, and turns error responses into readable messages. Maps myth-fact API fields
  (`source_url` to `sourceUrl`).
- `src/services/content.js`: loads content from the API and maps database rows to the field
  names the pages use (for example `quick_fact` to `quickFact`). If the API is down or a
  table is empty, it uses the bundled content in `src/data/healthContent.js` so the site
  still works for preview.

## Backend details

- `app/main.py` mounts all routers under `/api/v1`.
- Each content resource uses `app/routes/_crud.py`: public list and get, admin create,
  update, and delete.
- Condition reads include `category_slug`, `category_name`, and `symptom_slugs`.
- Symptom reads include `condition_slugs`.
- Repository errors become `503` responses with the error message.
- `/api/v1/search` searches conditions, symptoms, health facts, myth facts, and facilities.
- See `docs/api-documentation.md` for full endpoint details.

## Environment variables

Copy `.env.example` to `.env` in the repo root. The backend also reads `backend/.env`.

| Variable | Used by | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Frontend | Empty uses the Vite dev proxy. Set the HTTPS API URL in production. |
| `SUPABASE_URL` | Backend | Supabase project URL. |
| `SUPABASE_ANON_KEY` | Backend | Public read key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend | Admin writes only. Keep secret. |
| `SUPABASE_JWT_SECRET` | Backend | Verifies admin tokens. |
| `CORS_ORIGINS` | Backend | Comma-separated allowed origins. |
| `ADMIN_EMAILS` | Backend | Comma-separated admin emails. |

## Run locally

Backend:

```bash
cd backend
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt -r requirements-dev.txt
.venv/Scripts/python.exe -m uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server sends `/api` to `http://localhost:8000`.

## Tests

```bash
# Backend
cd backend
.venv/Scripts/python.exe -m pytest -q

# Frontend
npm test
npm run build
```

## Deployment notes

- See `docs/deployment.md` for the full Netlify frontend and Render backend setup.
- Build the frontend with `npm run build`. The output is in `dist/`.
- Set `VITE_API_BASE_URL` to the public backend URL.
- Set `CORS_ORIGINS` on the backend to the frontend URL.
- `netlify.toml` sets the build, publish folder, Node version, and SPA redirect.
- A backend `Dockerfile` exists in `backend/`.

## Cleanup notes

The old duplicate files in this app folder were removed: root `App.jsx`, `main.jsx`,
`config.js`, `pages/`, `components/`, `assets/`, `css/`, `js/`, and the nested `frontend/`
copy.

Still present and needing your review:

- An older copy of the project in the parent folder (`MENCARE-HEALTH-HUB/`): `src/`,
  `backend/`, `database/`, `docs/`, `pages/`, `components/`, `assets/`, `css/`, `js/`,
  `index.html`, `package.json`, `vite.config.js`, and the stray file
  `tore .git restore .`. The git repo root is this parent folder, so delete these only if
  you do not need the old copy.
- Large `.docx` and `.pdf` assignment files, if you do not need them in the repo.
