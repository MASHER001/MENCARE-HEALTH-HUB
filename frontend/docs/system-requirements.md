# System Requirements

## Purpose

MenCare Health Hub gives simple, private health education for men. It covers urological
and reproductive health topics, symptom awareness, health facts, myth versus fact content,
search, and healthcare service listings. It is not a medical diagnosis tool.

## Functional requirements

### Public user

| ID | Requirement |
| --- | --- |
| FR-1 | A visitor can browse health topic categories and condition pages without an account. |
| FR-2 | A condition page shows definition, overview, sections, help guidance, warning signs, related myths, key facts, related symptoms, and source details. |
| FR-3 | A visitor can read symptom information with possible causes and when to seek help. The page must state that it is not a diagnosis. |
| FR-4 | A visitor can filter and search the healthcare facilities list by name, location, service, and type. |
| FR-5 | A visitor can read health facts and filter them by category. |
| FR-6 | A visitor can read myth and fact entries. The fact is hidden until the user reveals it. |
| FR-7 | A visitor can search all content types from one search page. |
| FR-8 | Public pages show loading, empty, and error states. |
| FR-9 | A visitor can switch between light and dark mode. The choice is saved in the browser. |
| FR-10 | Footer links open the Privacy Policy, Terms and Conditions, and Contact Us pages. |

### Admin user

| ID | Requirement |
| --- | --- |
| FR-11 | An admin can sign in with a Supabase email and password. |
| FR-12 | Non-admin accounts are refused admin access. |
| FR-13 | An admin can create, edit, and delete health facts. |
| FR-14 | An admin can create, edit, and delete myth and fact entries. |
| FR-15 | Admin pages show clear success and error messages. Delete actions ask for confirmation. |
| FR-16 | The API can create, read, update, and delete categories, conditions, symptoms, facilities, health facts, and myth facts. |

### Data and fallback

| ID | Requirement |
| --- | --- |
| FR-17 | The database stores all content in Supabase PostgreSQL with row level security. |
| FR-18 | Public users can read only. All writes go through the backend after an admin check. |
| FR-19 | Seed data can be loaded more than once without errors. |
| FR-20 | If the API is unavailable, content pages show bundled preview content. |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Public health pages must work on desktop and mobile screen sizes. |
| NFR-2 | Health content must show its source and review date where provided. |
| NFR-3 | Secret keys (service role key, JWT secret) must stay on the backend. They must not be exposed to the browser. |
| NFR-4 | Admin tokens must expire. Expired or invalid tokens must return `401`. |
| NFR-5 | The frontend must build with `npm run build` without errors. |
| NFR-6 | Backend and frontend tests must pass before release. |
| NFR-7 | Every public page must show a clear education notice: the site does not replace a healthcare professional. |
| NFR-8 | API errors must return a readable `detail` message. |

## Technical environment

| Item | Requirement |
| --- | --- |
| Operating system | Windows, macOS, or Linux for development. |
| Node.js | Version 18 or newer, with npm. |
| Python | Version 3.10 or newer. |
| Database | A Supabase project (PostgreSQL). |
| Browser | A current version of Chrome, Edge, Firefox, or Safari. |
| Backend packages | Versions in `backend/requirements.txt` (FastAPI 0.115, Uvicorn 0.34, Pydantic 2.10, supabase 2.11). |
| Frontend packages | Versions in `package.json` (React 18.3, React Router 6.26, Vite 5.4, Vitest 2.1). |
| Tests | pytest 8.3 for backend, Vitest 2.1 with Testing Library for frontend. |

## Configuration required

| Setting | Where | Who sets it |
| --- | --- | --- |
| Supabase project URL and API keys | `.env` | Project owner (manual). |
| Supabase JWT secret | `.env` | Project owner (manual). |
| Admin email allowlist | `.env` `ADMIN_EMAILS` | Project owner (manual). |
| Admin user account and admin role | Supabase dashboard | Project owner (manual). |
| `VITE_API_BASE_URL` | Hosting environment | Project owner for production (manual). |
| `CORS_ORIGINS` | Backend environment | Project owner for production (manual). |

## Manual setup checklist

1. Create the Supabase project.
2. Run `database/schema.sql` in the Supabase SQL Editor.
3. Run `database/seed/seed.sql` in the Supabase SQL Editor.
4. Copy `.env.example` to `.env` and fill in the Supabase values.
5. Create an admin user in Supabase Authentication.
6. Set `app_metadata.role = "admin"` for the user, or add the email to `ADMIN_EMAILS`.
7. Install backend and frontend packages.
8. Start the backend and the frontend.
9. Open the site in a browser and test the pages and admin sign-in.
10. For production, deploy the backend and the built frontend, and set the public URLs and
    CORS origins.
