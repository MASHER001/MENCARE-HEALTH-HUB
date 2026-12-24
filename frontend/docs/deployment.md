# Deployment Guide

This guide deploys the MenCare Health Hub to production:

- **Frontend:** Netlify (static React + Vite build).
- **Backend:** Render (Docker web service).
- **Database:** Supabase (already used for the app).

The repo is `github.com/MASHER001/MENCARE-HEALTH-HUB`, and the app code is in the
`frontend/` folder. The steps below need your hosting accounts. I cannot create or log in
to those accounts for you.

## 1. Prepare Supabase

Do this first so the live API has data.

1. Create or open the Supabase project.
2. In **SQL Editor**, run `database/schema.sql`, then `database/seed/seed.sql` (from the
   `frontend/database/` folder).
3. Create an admin user in **Authentication > Users**.
4. Give the user admin rights: set `app_metadata` to `{"role": "admin"}`, or add the email
   to `ADMIN_EMAILS` on Render later.
5. Copy the project URL and keys from **Project Settings > API**.

## 2. Deploy the backend on Render

1. Create a Render account at https://render.com and connect your GitHub account.
2. Select **New > Web Service** and choose the `MENCARE-HEALTH-HUB` repo.
3. Set these fields:
   - **Branch:** `sharnie` (or `main` after you merge).
   - **Root Directory:** `frontend/backend`
   - **Runtime:** Docker
   - **Dockerfile Path:** `./Dockerfile`
   - **Instance Type:** Free (or paid to avoid sleep).
   - **Health Check Path:** `/health`
4. Add these environment variables:

   | Key | Value |
   | --- | --- |
   | `SUPABASE_URL` | Your Supabase project URL. |
   | `SUPABASE_ANON_KEY` | Supabase anon key. |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key. Keep it secret. |
   | `SUPABASE_JWT_SECRET` | Supabase JWT secret. |
   | `CORS_ORIGINS` | Your Netlify site URL, for example `https://mencare-health-hub.netlify.app`. You can add more origins with commas. |
   | `ADMIN_EMAILS` | Admin email addresses, comma-separated. Optional if you set the admin role in Supabase. |

5. Deploy. When it is live, open `https://<your-render-service>.onrender.com/health`.
   It must return `{"status":"ok"}`.
6. Run the free service once every 15 minutes if you want to avoid cold starts, or use a
   paid instance.

Do not set `VITE_` variables on Render. Those are frontend variables.

## 3. Deploy the frontend on Netlify

`netlify.toml` in the app folder already sets the build command, publish folder, Node
version, and the single-page redirect.

1. Create a Netlify account at https://netlify.com and connect GitHub.
2. Select **Add new site > Import an existing project**, then choose the repo.
3. Set:
   - **Branch to deploy:** `sharnie` (or `main` after you merge).
   - **Base directory:** `frontend`
   - **Build command:** `npm run build` (comes from `netlify.toml`).
   - **Publish directory:** `dist` (comes from `netlify.toml`).
4. Add this environment variable:

   | Key | Value |
   | --- | --- |
   | `VITE_API_BASE_URL` | Your Render backend URL, for example `https://mencare-api.onrender.com` (no trailing slash, no `/api`). |

5. Deploy. Netlify gives you a public URL, for example
   `https://mencare-health-hub.netlify.app`.

## 4. Connect CORS

1. Copy the Netlify URL.
2. In Render, edit `CORS_ORIGINS` to that URL. Use the full origin with `https://` and no
   trailing slash.
3. If you use a custom domain, add it too: `https://site.example.com,https://www.site.example.com`.
4. Save. Render restarts the service.

The backend also accepts `http://localhost:5173` for local work. Add it to
`CORS_ORIGINS` if you want local development against the live API:
`https://mencare-health-hub.netlify.app,http://localhost:5173`.

## 5. Check the live site

1. Open the Netlify URL.
2. Open every page and refresh the browser on a detail page. The refresh must not give
   a 404 (the Netlify redirect handles this).
3. Check that content loads from the API. If you see fallback content, check the browser
   console for the API URL and CORS errors.
4. Open https://<your-render-service>.onrender.com/docs and check the API docs.
5. Sign in at `/admin/login` with your admin account and try to add a health fact.

## Alternative hosts

- **Frontend:** Vercel works too. Set Root Directory to `frontend`, build command
  `npm run build`, output `dist`, and add a rewrite of all paths to `/index.html`. Set
  `VITE_API_BASE_URL` in Vercel project settings.
- **Backend:** Any Docker host works (Railway, Fly.io, Azure, AWS). Use the same
  `backend/Dockerfile`, port `8000`, and the same environment variables. Bind the host to
  the `PORT` variable only if your host needs it; the current Dockerfile uses port 8000.

## Local production check

```bash
npm run build
npm run preview
```

The built `dist/` folder is served locally. The API URL still comes from build-time
`VITE_API_BASE_URL`, so copy it from `.env` before you build.
