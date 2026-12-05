# MenCare Health Hub API

FastAPI REST service backed by Supabase Auth, PostgreSQL, and Storage. Public education and directory reads do not require accounts. Administrator endpoints require a valid Supabase access token and an active `admin_accounts` record.

## Local setup

1. Use Python 3.11 or later.
2. From this directory, create an environment file: `Copy-Item .env.example .env`.
3. Configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env`. Keep this file private and never put the service-role key in the frontend.
4. Apply `../database/schema.sql` in the Supabase SQL editor, then apply `../database/seed/seed.sql`.
5. Create a verified Supabase Auth user for the initial administrator, replace the example address in `../database/bootstrap-admin.sql.example`, and run it once in the SQL editor.
6. Install and start the API:

   ```powershell
   py -m pip install -r requirements.txt
   py -m uvicorn app.main:app --reload
   ```

Interactive API reference: `http://127.0.0.1:8000/docs`; liveness: `/health`; dependency readiness: `/ready`.

## Layout

- `app/core`: settings, authorization, security dependencies.
- `app/database`: Supabase clients and reusable queries.
- `app/models` and `app/schemas`: validated request and response models.
- `app/routes`: versioned REST endpoints.
- `app/services`: content rules, search, assessment guidance.
- `app/middleware`: request throttling.
- `tests`: API and privacy/security behavior tests.
- `../database/schema.sql`: idempotent PostgreSQL setup, RLS, indexes, roles, storage bucket, and retention functions.

## API summary

All API routes are under `/api/v1`.

| Area | Routes |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `POST /auth/password`, `GET /admin/me` |
| Articles | `GET /articles`, `GET /articles/featured`, `GET /articles/{id-or-slug}`, `GET /articles/{id-or-slug}/related`; admin create/update/archive |
| Categories | `GET /categories`; administrator create/update and safe delete |
| Facilities | `GET /facilities`, `GET /facilities/{id}`, search/filter by `q`, `location`, `facility_type`, `service`; admin verification, publication, archive, and service management |
| Campaigns | Public published list/detail; administrator create/update/publish/archive |
| Check-in | `POST /assessments/guidance`; non-diagnostic, no response persistence |
| AI health assistant | `GET /chat/suggestions`, consent-gated `POST /chat/message`, `GET /chat/sources/{id}`, optional `POST /chat/feedback`, stateless `DELETE /chat/session` |
| Knowledge review | Admin-only `/admin/knowledge` create/list/update, text upload, submit-for-review, approve/reject, and remove |
| Contact | `POST /contact`; admin `GET/PUT/DELETE /contact/submissions` |
| Admin | `GET /admin/dashboard`, administrator accounts at `/admin/users`, settings at `/admin/settings` |
| Media | `POST /admin/media`; validated public image upload only |
| Existing education | Conditions, symptoms, health facts, myth facts, and `GET /search?q=...` |

Collection endpoints accept bounded `limit` and `offset` (where applicable) and return arrays to remain compatible with the HTML frontend. Errors use standard HTTP status codes and a safe `detail` message; validation responses include field-level error descriptions.

## Administrator security

Supabase Auth verifies password credentials and issues signed JWT access tokens. The API validates each bearer token through Supabase Auth, checks the token-revocation table, and then checks `admin_accounts` and its role permissions. The role must be in trusted Supabase `app_metadata`; `user_metadata` is intentionally ignored because users can edit it. Password hashes are handled by Supabase Auth and are never stored in this application schema.

Seeded roles are `administrator`, `editor`, and `reviewer`. Administrators can manage roles and permissions; editors can maintain drafts and operational content; reviewers can approve reviewed health articles. Publishing a health article requires an approved review state, a review date, and at least one source. Facility publication requires verification. The API and database RLS both restrict public reads to published content and verified facility services.

Logout revokes the presented access token in `revoked_tokens`; only its SHA-256 digest is stored. The cleanup function `public.purge_expired_revoked_tokens()` may be scheduled by the operator. Contact messages are general enquiries, not a channel for symptoms or urgent care; `public.purge_old_contact_messages(days)` is available for the configured retention process. Schedule retention tasks with Supabase Cron or an external scheduler according to the operator's data-retention policy.

Admin login throttling uses a Supabase PostgreSQL function and hashed client identifiers, so limits are shared across API workers. Schedule `public.purge_old_admin_login_rate_limits()` with Supabase Cron to remove buckets older than 24 hours. Contact throttling remains process-local; production deployments with multiple workers must also apply shared contact rate limiting at the API gateway or a Redis-backed edge service.

## Media and privacy

The schema creates a public-read `mencare-public-media` bucket limited to JPEG, PNG, WebP, and AVIF images of at most 10 MiB. Uploads require an administrator token, verify the file signature, and use server-generated object names. Do not upload private administrative documents. Never expose the Supabase service-role key, JWT signing secrets, or database credentials to browser code.

Health-check-in inputs are validated and converted to predefined educational guidance in memory only. Do not add analytics or persistence for check-in answers without a separate privacy review and explicit user consent.

## AI assistant and approved-source knowledge

The assistant sends no message to an AI provider until the request includes `consent_to_external_processing: true`. `GET /chat/suggestions` returns the provider name and configured privacy-policy URL, disclosure, sample questions, and disclaimer. The provider receives only a message and limited conversation history after common explicit patterns for names, contact details, addresses, and dates of birth are redacted. These heuristics cannot reliably detect every identifier; do not include names, precise locations, or other identifying details. MenCare does not persist conversation transcripts; `DELETE /chat/session` is an explicit client-side clear acknowledgement because the API keeps no session state.

Set `AI_PROVIDER_NAME`, `AI_PRIVACY_URL`, `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` on the server. Provider calls require HTTPS, and secrets must remain in the hosting secret manager. The implementation uses an OpenAI-compatible chat-completions API, but the selected provider's data-retention and training practices must be reviewed by the operator before deployment. `AI_API_KEY` and `AI_MODEL` are intentionally unset by default.

The retrieval function searches only `approved` knowledge documents and MenCare articles that are both published and clinically approved. It returns source metadata and evidence chunks before any model request. No retrieved evidence means no model request; the assistant returns a conservative no-evidence response. Emergency warning phrases are handled with fixed urgent-care guidance before provider generation. Generated answers are limited to retrieved evidence, must cite returned source markers, and are checked for a few unsafe diagnostic or medication-instruction patterns. This is a risk-reduction layer, not a clinical guarantee; clinician testing and review are mandatory before public deployment.

Administrators with knowledge permissions can create draft documents and upload UTF-8 `.txt`/`.md` files up to `MAX_KNOWLEDGE_UPLOAD_BYTES` (1 MiB by default). Content changes return a document to draft and require re-review. Reviewers can approve only HTTPS sources hosted on `health.go.ke`, `moh.go.ke`, `who.int`, `nhs.uk`, `cdc.gov`, or `medlineplus.gov` (including subdomains). Every source requires a human review date and reviewer. Only the approval workflow can make a source retrievable; remove/update routes and the retrieval SQL function are protected separately. Source-domain allowlisting does not establish that a specific document is clinically accurate or that MenCare has permission to reproduce it; operators must verify provenance, rights, relevance, and clinical currency.

Feedback is stored only when the user explicitly sets `consent_to_store_feedback: true`, and only the helpful flag and optional reason are retained. The schema provides `public.purge_old_chat_feedback(days)` (90-day default) for scheduled cleanup. Chat rate limiting is process-local; use shared gateway or Redis-backed limits in multi-worker production.

## Tests and deployment

Run tests from this directory:

```powershell
py -m pytest -q
```

`Dockerfile` runs the API on port `8000`. Set `ENVIRONMENT=production`, configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` through the hosting platform's secret manager, and set `CORS_ORIGINS` to the exact HTTPS frontend origin(s). Production startup rejects missing Supabase settings, wildcard/local CORS origins, and non-HTTPS Supabase URLs. Set `FORWARDED_ALLOW_IPS` to only the trusted proxy IPs/CIDRs (never `*`); the proxy must overwrite client-supplied forwarding headers. Terminate TLS at the hosting proxy and monitor `/ready` and application logs. Apply database schema changes before deploying code that uses the new tables. Supabase service credentials and the initial administrator bootstrap SQL must be handled only by trusted operators.

For a single-project Vercel deployment, import the repository root.
`vercel.json` declares the static `frontend/` directory as the frontend
service and `backend/app/main.py` as the FastAPI backend service; `/api/*`
requests are routed to the backend without changing their paths.
`backend/requirements.txt` supplies the backend service dependencies, and
`backend/.python-version` pins its Python runtime.

Set `ENVIRONMENT=production`, the three `SUPABASE_*` values, and
`CORS_ORIGINS` to the exact HTTPS Vercel production origin in Vercel's
Environment Variables settings; never put secrets in repository files. The
same-origin frontend uses `/api/v1`. Enter `CORS_ORIGINS` as a JSON list such
as `["https://your-project.vercel.app"]`. The Vercel domain must be known
before setting the exact CORS origin. Docker-only `FORWARDED_ALLOW_IPS` does
not apply to the Vercel runtime.

Contact and chat throttles remain process-local. Vercel can invoke multiple
function instances, so configure shared rate limiting at the edge or replace
those throttles with a shared store before opening those endpoints to public
traffic. The administrator login limiter already uses the shared Supabase
database function.

The schema and API are implementation scaffolding, not legal or clinical certification. A Kenyan data-protection professional must verify retention, lawful basis, notices, and processor agreements. Qualified local clinicians must verify article content, references, review decisions, facility listings, and emergency guidance before public release.
