# MenCare Health Hub API

The versioned API is implemented in `backend/app` and served under `/api/v1`. OpenAPI documentation is available at `/docs` and `/redoc`.

## Public endpoints

- `GET /categories?limit=50&offset=0`
- `GET /conditions?limit=50&offset=0`
- `GET /conditions/{id-or-slug}`
- `GET /symptoms`, `GET /health-facts`, `GET /myth-facts`
- `GET /facilities?q=&location=&facility_type=&service=&limit=&offset=`
- `GET /facilities/{id}` and `GET /facilities/{id}/services`
- `GET /articles?q=&category=&featured=&limit=&offset=`
- `GET /articles/featured`, `GET /articles/{id-or-slug}`, `GET /articles/{id-or-slug}/related`
- `GET /campaigns` and `GET /campaigns/{id}`
- `GET /search?q={term}`
- `POST /assessments/guidance`
- `POST /contact`
- `GET /chat/suggestions`
- `GET /chat/sources/{source_id}`

Public article reads return only `published` articles with approved clinical review. Public campaigns must be published; facilities must be verified and published; public facility services must be individually verified. Public pages require no account.

The private check-in accepts a short list of selected symptoms and optional duration, returns predefined, non-diagnostic educational guidance, and does not persist the selections. Severe symptoms or inability to urinate receive urgent-care guidance. It does not diagnose, score risk, recommend medication, or replace a clinician.

Contact submissions require a name, email, subject, and general enquiry message. A honeypot and request throttling reduce spam. The endpoint returns the same accepted response for bot-trap submissions and stores no health-check-in data.

## AI health-education assistant

- `POST /chat/message`
- `POST /chat/feedback`
- `DELETE /chat/session`

These routes are available both under the versioned `/api/v1/chat/...` namespace and the requested compatibility paths `/api/chat/...`.

`GET /chat/suggestions` returns suggested questions, the configured external-provider privacy notice, and the assistant disclaimer. A message request must include `consent_to_external_processing: true`; otherwise the API returns `428` with the disclosure. The response includes the answer, cited source metadata, matching published MenCare articles, verified facility recommendations, and a medical-information disclaimer. Follow-up context is supplied by the browser and is not retained by the API. `DELETE /chat/session` clears no server-side data because the API is stateless.

The assistant uses approved-source full-text retrieval before provider generation. It searches only approved knowledge documents and published, clinically approved MenCare articles. If retrieval returns no evidence, it does not call the language model. Common explicit patterns for names, contact details, addresses, and dates of birth are redacted before retrieval/provider requests, but these heuristics cannot reliably detect every identifier; users are instructed not to submit identifying information. Feedback is not retained unless `consent_to_store_feedback` is true, and then only the helpful indicator and optional reason are stored.

Knowledge administration is protected by `knowledge:read`, `knowledge:write`, `knowledge:review`, and `knowledge:manage` permissions:

- `GET/POST /admin/knowledge`
- `POST /admin/knowledge/upload` (UTF-8 `.txt`/`.md`, bounded by `MAX_KNOWLEDGE_UPLOAD_BYTES`)
- `PUT/DELETE /admin/knowledge/{document_id}`
- `POST /admin/knowledge/{document_id}/submit-review`
- `POST /admin/knowledge/{document_id}/approve`
- `POST /admin/knowledge/{document_id}/reject`

Only reviewed documents from the configured official-source host allowlist can be approved. Content changes reset the document to draft. The SQL retrieval function is service-role-only and filters its own results to approved knowledge and published, clinically approved articles.

## Administrator endpoints

Send `Authorization: Bearer <Supabase access token>`. A valid token alone is insufficient: the user must have trusted `app_metadata.role` and an active row in `admin_accounts`.

- `POST /auth/login`, `POST /auth/logout`, `POST /auth/password`
- `GET /admin/me`, `GET /admin/dashboard`
- `GET/POST /admin/users`, `PUT/DELETE /admin/users/{user_id}`
- `GET /admin/settings`, `PUT /admin/settings/{key}`
- `POST /admin/media`
- Knowledge-document lifecycle routes listed above
- Article `POST /articles`, `PUT/DELETE /articles/{article_id}`
- Campaign `POST /campaigns`, `PUT/DELETE /campaigns/{campaign_id}`
- Contact management `GET /contact/submissions`, `PUT/DELETE /contact/submissions/{message_id}`
- Category, condition, symptom, health fact, and myth-vs-fact mutations require an administrator permission.
- Facility updates can set verification and publication states; service records are managed under `/facilities/{facility_id}/services`.

Article publication requires `review_status=approved`, a clinical review date, and at least one source reference. Review-only roles can approve content but cannot edit article text. Facility publication requires prior verification. Deletes of articles, campaigns, and facilities archive records; category deletion returns `409` if content still references the category.

## Response and error behavior

List routes return arrays for compatibility with the frontend and accept bounded pagination parameters. Search and filters use query parameters. Validation errors return `422`, missing resources `404`, conflicting references or duplicate values `409`, unauthenticated requests `401`, and insufficient permissions `403`. Responses avoid returning database error details.

## Setup and safety

Apply `database/schema.sql`, seed sample public education with `database/seed/seed.sql`, and bootstrap the first verified administrator using `database/bootstrap-admin.sql.example`. Copy `backend/.env.example` to a private `.env`; configure Supabase URL, anon key, service-role key, CORS allowlist, and media bucket on the server only. Never expose the service-role key or JWT signing key to browser code.

See [backend/README.md](../backend/README.md) for local setup, tests, deployment, rate-limit and retention operations. The in-memory login/contact throttle must be supplemented by a shared gateway limiter in multi-worker production. Legal compliance and clinical content/service verification require review by qualified Kenyan professionals before public launch.

The AI integration requires an operator-configured OpenAI-compatible provider, its server-only API key, and a verified provider privacy notice. Provider retention/training practices, source rights, clinical safety, Kiswahili quality, emergency rules, and the administrative review workflow require assessment and clinician-led testing before enabling it publicly.
