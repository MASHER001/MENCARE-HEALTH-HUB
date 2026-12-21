# API Documentation

MenCare Health Hub uses a FastAPI backend in `backend/`. The interactive API docs are at
`http://localhost:8000/docs` (Swagger UI) and `http://localhost:8000/redoc` when the server
runs.

## Base URL

- Local development: `http://localhost:8000`
- All feature routes use the prefix `/api/v1`.
- Service routes without the prefix: `GET /` and `GET /health`.

## Access model

- **Public reads:** no token is needed.
- **Admin writes:** send a Supabase admin access token in the header:
  `Authorization: Bearer <token>`.
- The backend checks `app_metadata.role = "admin"` in the token, or the email listed in
  `ADMIN_EMAILS`.
- All writes use the Supabase service role key on the server. Never put that key in the
  frontend.

## Error format

Errors return JSON:

```json
{ "detail": "Message for the user." }
```

| Status | Meaning |
| --- | --- |
| 401 | Missing, invalid, or expired admin token. |
| 403 | Signed in, but the account is not an admin. |
| 404 | The item does not exist. |
| 422 | The request body or query failed validation. |
| 503 | The database is not configured or could not be reached. |

Validation errors return `detail` as a list of objects with a `msg` field.

## Auth

### `POST /api/v1/admin/login`

Sign in with a Supabase admin account.

Request body:

```json
{ "email": "admin@example.com", "password": "your-password" }
```

Response:

```json
{
  "access_token": "<supabase jwt>",
  "token_type": "bearer",
  "user": { "id": "<uuid>", "email": "admin@example.com" }
}
```

Errors: `401` for bad credentials, `403` when the account is not an admin, `503` when
Supabase is not configured.

## Content resources

Each resource below has the same route pattern. Public users can call the `GET` routes.
Admin writes need the bearer token.

| Resource | Route prefix |
| --- | --- |
| Categories | `/api/v1/categories` |
| Conditions | `/api/v1/conditions` |
| Symptoms | `/api/v1/symptoms` |
| Facilities | `/api/v1/facilities` |
| Health facts | `/api/v1/health-facts` |
| Myth vs fact | `/api/v1/myth-facts` |

### Routes for each resource

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| GET | `/{resource}` | Public | List all items. |
| GET | `/{resource}/{id}` | Public | Get one item, or `404`. |
| POST | `/{resource}` | Admin | Create an item, returns `201`. |
| PUT | `/{resource}/{id}` | Admin | Update sent fields only. |
| DELETE | `/{resource}/{id}` | Admin | Delete an item, returns `204`. |

`id` is a UUID. `PUT` with an empty body returns `422`.

### Categories

Request fields:

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | 2 to 120 characters. Required. |
| `slug` | string | Lowercase letters, numbers, and hyphens. Required. Must be unique. |
| `description` | string or null | Up to 2000 characters. |

Read fields add `id`, `created_at`, and `updated_at`.

### Conditions

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | Required. |
| `slug` | string | Required. Unique. |
| `category_id` | UUID or null | Links to a category. |
| `definition` | string | Required. |
| `quick_fact` | string or null | Short fact for lists. |
| `overview` | string or null | Long text. |
| `sections` | array of `{ "title", "items" }` | Detail page sections. |
| `when_to_seek_help` | array of strings | Help guidance. |
| `urgent_signs` | array of strings | Warning signs. |
| `myths` | array of `{ "myth", "fact" }` | Related myths. |
| `key_facts` | array of strings | Short facts. |
| `source` | string | Required. |
| `source_url` | URL or null | Empty string becomes `null`. |
| `review_date` | date (`YYYY-MM-DD`) | Required. |

Read fields also include `category_slug`, `category_name`, `symptom_slugs`, `id`,
`created_at`, and `updated_at`.

### Symptoms

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | Required. |
| `slug` | string | Required. Unique. |
| `description` | string | Required. |
| `possible_causes` | array of strings | Not a diagnosis. |
| `when_to_seek_help` | array of strings | Help guidance. |
| `source` | string | Required. |
| `source_url` | URL or null | Optional. |
| `review_date` | date | Required. |

Read fields also include `condition_slugs` (from `condition_symptoms`), `id`,
`created_at`, and `updated_at`.

### Facilities

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | Required. |
| `type` | string or null | For example `Urology clinic`. |
| `location` | string or null | Area or town. |
| `address` | string or null | Full address. |
| `phone` | string or null | Up to 40 characters. |
| `email` | string or null | Up to 320 characters. |
| `services` | array of strings | Services offered. |
| `opening_hours` | string or null | Free text. |
| `emergency` | boolean | Default `false`. |
| `latitude` | number or null | -90 to 90. |
| `longitude` | number or null | -180 to 180. |
| `description` | string or null | Free text. |

Read fields add `id`, `created_at`, and `updated_at`.

### Health facts

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | 2 to 200 characters. Required. |
| `description` | string | 2 to 5000 characters. Required. |
| `category` | string | Category name. Required. |
| `source` | string | Required. |
| `source_url` | URL or null | Optional. |
| `review_date` | date | Required. |

Read fields add `id`, `created_at`, and `updated_at`.

### Myth vs fact

| Field | Type | Notes |
| --- | --- | --- |
| `myth` | string | Required. |
| `fact` | string | Required. |
| `explanation` | string or null | Optional. |
| `category` | string | Category name. Default `General`. |
| `source` | string | Required. |
| `source_url` | URL or null | Optional. |
| `review_date` | date | Default is today when the field is not sent. |

Read fields add `id`, `created_at`, and `updated_at`.

## Search

### `GET /api/v1/search`

Query parameters:

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `q` | string | none | Required. 1 to 200 characters. |
| `limit` | integer | 10 | 1 to 50. Limit per content type. |

The search is case-insensitive (SQL `ilike`). It searches these fields:

| Group | Fields |
| --- | --- |
| `conditions` | `name`, `definition`, `quick_fact` |
| `symptoms` | `name`, `description` |
| `health_facts` | `title`, `description` |
| `myth_facts` | `myth`, `fact`, `explanation` |
| `facilities` | `name`, `location`, `description` |

Response:

```json
{
  "conditions": [],
  "symptoms": [],
  "health_facts": [],
  "myth_facts": [],
  "facilities": []
}
```

Each group has up to `limit` rows.

## Example requests

List public content:

```bash
curl http://localhost:8000/api/v1/health-facts
```

Sign in as admin:

```bash
curl -X POST http://localhost:8000/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"your-password"}'
```

Create a health fact as admin:

```bash
curl -X POST http://localhost:8000/api/v1/health-facts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Hydration matters for urinary health",
    "description": "Drinking enough water can support normal urinary function.",
    "category": "Urinary Health",
    "source": "NHS",
    "source_url": "https://www.nhs.uk/conditions/urinary-tract-infections-utis/",
    "review_date": "2026-09-15"
  }'
```

Search:

```bash
curl "http://localhost:8000/api/v1/search?q=urinary&limit=5"
```
