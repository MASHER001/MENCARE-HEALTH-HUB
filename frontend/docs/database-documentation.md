# Database Documentation

MenCare Health Hub uses Supabase (PostgreSQL). The schema file is `database/schema.sql`.
The seed file is `database/seed/seed.sql`.

## Setup steps

1. Create a Supabase project.
2. Open **SQL Editor** and run the full text of `database/schema.sql`.
3. Run the full text of `database/seed/seed.sql`.
4. Copy the project URL and keys into your `.env` file. See `.env.example`.
5. Create an admin user in **Authentication > Users**.
6. Give the admin user admin rights in one of two ways:
   - Add `"role": "admin"` under `app_metadata`, or
   - Add the user's email to `ADMIN_EMAILS` in `.env`.

The seed can be run again safely. It uses `on conflict ... do update`.

## Access model and row level security

- Row level security (RLS) is on for all tables.
- The `anon` and `authenticated` roles can run `SELECT` only.
- There are no public insert, update, or delete policies.
- The backend checks the admin token, then writes with the service role key. The service
  role bypasses RLS.
- Keep `SUPABASE_SERVICE_ROLE_KEY` on the backend only. Never prefix it with `VITE_`.

## Tables

### `categories`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key, default `gen_random_uuid()`. |
| `name` | text | Not null, unique. |
| `slug` | text | Not null, unique. |
| `description` | text | Optional. |
| `created_at` | timestamptz | Default `now()`. |
| `updated_at` | timestamptz | Default `now()`, kept current by trigger. |

### `conditions`

Educational topic pages.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key. |
| `category_id` | uuid | References `categories(id)`; `on delete set null`. Indexed. |
| `name` | text | Not null. |
| `slug` | text | Not null, unique. |
| `definition` | text | Not null. |
| `quick_fact` | text | Optional. |
| `overview` | text | Optional. |
| `sections` | jsonb | Array of `{ "title", "items" }`. Default `[]`. |
| `when_to_seek_help` | text[] | Default `{}`. |
| `urgent_signs` | text[] | Default `{}`. |
| `myths` | jsonb | Array of `{ "myth", "fact" }`. Default `[]`. |
| `key_facts` | text[] | Default `{}`. |
| `source` | text | Not null. |
| `source_url` | text | Optional. |
| `review_date` | date | Not null. |
| `created_at` | timestamptz | Default `now()`. |
| `updated_at` | timestamptz | Default `now()`. |

### `symptoms`

Educational symptom awareness. This table is not a diagnostic tool.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key. |
| `name` | text | Not null, unique. |
| `slug` | text | Unique. Added for `?focus=<slug>` links. |
| `description` | text | Not null. |
| `possible_causes` | text[] | Default `{}`. |
| `when_to_seek_help` | text[] | Default `{}`. |
| `source` | text | Not null. |
| `source_url` | text | Optional. |
| `review_date` | date | Not null. |
| `created_at` | timestamptz | Default `now()`. |
| `updated_at` | timestamptz | Default `now()`. |

### `condition_symptoms`

Many-to-many link between conditions and symptoms.

| Column | Type | Notes |
| --- | --- | --- |
| `condition_id` | uuid | References `conditions(id)`, `on delete cascade`. |
| `symptom_id` | uuid | References `symptoms(id)`, `on delete cascade`. Indexed. |
| `created_at` | timestamptz | Default `now()`. |

The primary key is `(condition_id, symptom_id)`.

### `facilities`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key. |
| `name` | text | Not null. |
| `type` | text | Optional. For example `Urology clinic`. |
| `location` | text | Optional. |
| `address` | text | Optional. |
| `phone` | text | Optional. |
| `email` | text | Optional. |
| `services` | text[] | Not null, default `{}`. |
| `opening_hours` | text | Optional. |
| `emergency` | boolean | Not null, default `false`. |
| `latitude` | double precision | Optional. Check: -90 to 90. |
| `longitude` | double precision | Optional. Check: -180 to 180. |
| `description` | text | Optional. |
| `created_at` | timestamptz | Default `now()`. |
| `updated_at` | timestamptz | Default `now()`. |

### `health_facts`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key. |
| `title` | text | Not null. |
| `description` | text | Not null. |
| `category` | text | Not null, default `General`. Indexed. |
| `source` | text | Not null. |
| `source_url` | text | Optional. |
| `review_date` | date | Not null. |
| `condition_id` | uuid | References `conditions(id)`, `on delete set null`. Indexed. |
| `created_at` | timestamptz | Default `now()`. |
| `updated_at` | timestamptz | Default `now()`. |

### `myth_facts`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key. |
| `myth` | text | Not null. |
| `fact` | text | Not null. |
| `explanation` | text | Optional. |
| `category` | text | Not null, default `General`. |
| `source` | text | Not null. |
| `source_url` | text | Optional. |
| `review_date` | date | Not null. |
| `created_at` | timestamptz | Default `now()`. |
| `updated_at` | timestamptz | Default `now()`. |

## Triggers and helpers

- `public.set_updated_at()` is a trigger function that sets `updated_at = now()`.
- Each content table has a `before update` trigger that calls this function.
- The `pgcrypto` extension is enabled for `gen_random_uuid()`.

## Upgrade an existing database

`schema.sql` includes `create table if not exists` and `alter table ... add column if not
exists` statements. Run `schema.sql` again after pulling new changes to add new columns.

## Seed data

`database/seed/seed.sql` seeds:

- 4 categories
- 4 health facts
- 8 conditions (full topic content)
- 11 symptoms
- 30 condition-symptom links
- 8 facilities
- 4 myth/fact entries

The generated section of the seed comes from the frontend content files. To rebuild it:

```bash
node scripts/generate-seed.mjs
```
