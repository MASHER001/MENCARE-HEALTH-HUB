# Database overview

The schema is defined in `database/schema.sql` and targets Supabase/PostgreSQL. Apply the schema once, then run `database/seed/seed.sql` to create starter categories, symptom descriptions, and general educational entries.

## Tables

- `categories`: content categories.
- `conditions`: condition summaries and educational information, keyed by a stable slug.
- `symptoms`: public symptom descriptions.
- `condition_symptoms`: optional many-to-many links between conditions and symptoms.
- `facilities`: provider details and service tags. Do not seed invented facilities.
- `facility_services`: normalized facility services with individual verification state.
- `articles`: sourced education content, categories, author/reviewer references, and review/publication state.
- `knowledge_documents`: versioned health-source metadata and text, review status, reviewer, and provenance.
- `knowledge_chunks`: indexed source excerpts used for retrieval; chunks cascade-delete with their document.
- `chat_feedback`: explicitly consented, minimal assistant feedback with a scheduled retention function.
- `campaigns`: awareness and event records with publication state.
- `contact_messages`: minimal general enquiry data, status, and administrative notes.
- `admin_roles` and `admin_accounts`: role permissions and active Supabase Auth administrator links. Password hashes remain in Supabase Auth.
- `admin_login_rate_limits`: short-lived, HMAC-keyed login throttling buckets, updated through a service-role-only PostgreSQL function. Schedule `purge_old_admin_login_rate_limits()` with Supabase Cron to remove buckets older than 24 hours.
- `system_settings`: operator-managed JSON settings.
- `audit_logs`: administrator action history; entries intentionally avoid request bodies and enquiry content.
- `revoked_tokens`: access-token digests and expiry timestamps for backend logout invalidation.
- `health_facts`: short educational facts.
- `myth_facts`: educational myth/fact entries.

Tables use UUID identifiers, foreign keys, checks, timestamps, and indexes. Row-level security allows public reads only for approved published articles, published campaigns, verified published facilities, and verified facility services. Knowledge documents, chunks, feedback, contact messages, administrator data, settings, audit entries, revoked tokens, and login rate limits have no public RLS policies; the backend uses the service-role key only after authentication and role checks. `search_approved_knowledge`, `consume_admin_login_rate_limit`, and `purge_old_admin_login_rate_limits` are service-role-only functions; retrieval independently limits results to approved knowledge documents and published, clinically approved articles.

The symptom check-in and AI conversation are intentionally stateless and do not create assessment or transcript tables. The SQL schema supplies retention functions for expired access-token digests, old contact messages, and consented assistant feedback; operators must schedule those functions and verify retention periods with a Kenyan data-protection professional.