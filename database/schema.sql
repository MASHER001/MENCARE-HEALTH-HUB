create extension if not exists pgcrypto;

create table if not exists public.categories (
    id uuid primary key default gen_random_uuid(),
    name text not null unique check (char_length(trim(name)) >= 2),
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.conditions (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(trim(name)) >= 2),
    slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    definition text not null,
    quick_fact text,
    causes text,
    symptoms text[] not null default '{}',
    risk_factors text,
    diagnosis text,
    treatment text,
    prevention text,
    when_to_seek_help text,
    category_id uuid references public.categories(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.symptoms (
    id uuid primary key default gen_random_uuid(),
    name text not null unique check (char_length(trim(name)) >= 2),
    description text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.condition_symptoms (
    condition_id uuid not null references public.conditions(id) on delete cascade,
    symptom_id uuid not null references public.symptoms(id) on delete cascade,
    primary key (condition_id, symptom_id)
);

create table if not exists public.facilities (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(trim(name)) >= 2),
    location text,
    address text,
    phone text,
    email text,
    services text[] not null default '{}',
    services_text text generated always as (array_to_string(services, ' ')) stored,
    opening_hours text,
    latitude double precision check (latitude between -90 and 90),
    longitude double precision check (longitude between -180 and 180),
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.health_facts (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(trim(title)) >= 2),
    content text not null,
    category_id uuid references public.categories(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.myth_facts (
    id uuid primary key default gen_random_uuid(),
    myth text not null check (char_length(trim(myth)) >= 2),
    fact text not null check (char_length(trim(fact)) >= 2),
    explanation text,
    category_id uuid references public.categories(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists categories_updated_at on public.categories;
create trigger categories_updated_at before update on public.categories
for each row execute function public.set_updated_at();
drop trigger if exists conditions_updated_at on public.conditions;
create trigger conditions_updated_at before update on public.conditions
for each row execute function public.set_updated_at();
drop trigger if exists symptoms_updated_at on public.symptoms;
create trigger symptoms_updated_at before update on public.symptoms
for each row execute function public.set_updated_at();
drop trigger if exists facilities_updated_at on public.facilities;
create trigger facilities_updated_at before update on public.facilities
for each row execute function public.set_updated_at();
drop trigger if exists health_facts_updated_at on public.health_facts;
create trigger health_facts_updated_at before update on public.health_facts
for each row execute function public.set_updated_at();
drop trigger if exists myth_facts_updated_at on public.myth_facts;
create trigger myth_facts_updated_at before update on public.myth_facts
for each row execute function public.set_updated_at();

create index if not exists conditions_category_id_idx on public.conditions(category_id);
create index if not exists health_facts_category_id_idx on public.health_facts(category_id);
create index if not exists myth_facts_category_id_idx on public.myth_facts(category_id);
create index if not exists facilities_services_idx on public.facilities using gin(services);

alter table public.categories enable row level security;
alter table public.conditions enable row level security;
alter table public.symptoms enable row level security;
alter table public.condition_symptoms enable row level security;
alter table public.facilities enable row level security;
alter table public.health_facts enable row level security;
alter table public.myth_facts enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories" on public.categories for select to anon, authenticated using (true);
drop policy if exists "Public can read conditions" on public.conditions;
create policy "Public can read conditions" on public.conditions for select to anon, authenticated using (true);
drop policy if exists "Public can read symptoms" on public.symptoms;
create policy "Public can read symptoms" on public.symptoms for select to anon, authenticated using (true);
drop policy if exists "Public can read condition symptom links" on public.condition_symptoms;
create policy "Public can read condition symptom links" on public.condition_symptoms for select to anon, authenticated using (true);
drop policy if exists "Public can read facilities" on public.facilities;
create policy "Public can read facilities" on public.facilities for select to anon, authenticated using (true);
drop policy if exists "Public can read health facts" on public.health_facts;
create policy "Public can read health facts" on public.health_facts for select to anon, authenticated using (true);
drop policy if exists "Public can read myth facts" on public.myth_facts;
create policy "Public can read myth facts" on public.myth_facts for select to anon, authenticated using (true);

grant select on public.categories, public.conditions, public.symptoms,
    public.condition_symptoms, public.facilities, public.health_facts,
    public.myth_facts to anon, authenticated;

insert into public.categories (name, description)
values
    ('Urological Health', 'Education about the urinary tract and male urological health.'),
    ('Reproductive Health', 'Education about male reproductive health.'),
    ('Fertility', 'Education about male fertility and reproductive planning.'),
    ('Preventive Care', 'Education about preventive health and routine care.'),
    ('STI Awareness', 'Education about sexually transmitted infections and testing.')
on conflict (name) do nothing;

alter table public.facilities
    add column if not exists facility_type text,
    add column if not exists image_url text,
    add column if not exists logo_url text,
    add column if not exists is_verified boolean not null default false,
    add column if not exists is_published boolean,
    add column if not exists is_archived boolean not null default false;

update public.facilities set is_published = false where is_published is null;
alter table public.facilities alter column is_published set default false;
alter table public.facilities alter column is_published set not null;

create table if not exists public.facility_services (
    id uuid primary key default gen_random_uuid(),
    facility_id uuid not null references public.facilities(id) on delete cascade,
    name text not null check (char_length(trim(name)) between 2 and 160),
    description text,
    is_verified boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (facility_id, name)
);

insert into public.facility_services (facility_id, name)
select f.id, trim(service_row.name)
from public.facilities f
cross join lateral unnest(f.services) as service_row(name)
where trim(service_row.name) <> ''
on conflict (facility_id, name) do nothing;

create table if not exists public.articles (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(trim(title)) between 3 and 250),
    slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    summary text not null check (char_length(trim(summary)) between 10 and 1200),
    content text not null check (char_length(trim(content)) between 20 and 50000),
    category_id uuid not null references public.categories(id) on delete restrict,
    featured_image_url text,
    sources text[] not null default '{}',
    is_featured boolean not null default false,
    author_id uuid references auth.users(id) on delete set null,
    reviewed_by uuid references auth.users(id) on delete set null,
    review_status text not null default 'pending_review'
        check (review_status in ('pending_review', 'approved', 'rejected')),
    reviewed_at timestamptz,
    status text not null default 'draft'
        check (status in ('draft', 'published', 'archived')),
    published_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (status <> 'published' or (review_status = 'approved' and reviewed_at is not null and cardinality(sources) > 0))
);

create table if not exists public.knowledge_documents (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(trim(title)) between 3 and 250),
    source_url text not null check (source_url ~ '^https://'),
    publisher text not null check (char_length(trim(publisher)) between 2 and 200),
    publication_date date,
    topic text not null check (char_length(trim(topic)) between 2 and 120),
    version text not null check (char_length(trim(version)) between 1 and 60),
    content text not null check (char_length(trim(content)) between 50 and 100000),
    status text not null default 'draft'
        check (status in ('draft', 'in_review', 'approved', 'rejected', 'archived')),
    reviewed_at timestamptz,
    reviewed_by uuid references auth.users(id) on delete set null,
    created_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (status <> 'approved' or (reviewed_at is not null and reviewed_by is not null))
);

create table if not exists public.knowledge_chunks (
    id uuid primary key default gen_random_uuid(),
    document_id uuid not null references public.knowledge_documents(id) on delete cascade,
    ordinal integer not null check (ordinal >= 0),
    content text not null check (char_length(trim(content)) > 0),
    search_vector tsvector generated always as (to_tsvector('simple', content)) stored,
    created_at timestamptz not null default now(),
    unique (document_id, ordinal)
);

create table if not exists public.chat_feedback (
    id uuid primary key default gen_random_uuid(),
    helpful boolean not null,
    reason text check (reason is null or reason in ('clear', 'useful', 'not_relevant', 'incorrect', 'other')),
    created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(trim(title)) between 3 and 250),
    summary text not null check (char_length(trim(summary)) between 10 and 2000),
    organizer text,
    location text,
    image_url text,
    starts_at timestamptz,
    ends_at timestamptz,
    created_by uuid references auth.users(id) on delete set null,
    status text not null default 'draft'
        check (status in ('draft', 'published', 'archived')),
    published_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (starts_at is null or ends_at is null or ends_at >= starts_at)
);

create table if not exists public.contact_messages (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(trim(name)) between 2 and 120),
    email text not null check (char_length(email) <= 254),
    subject text not null check (char_length(trim(subject)) between 3 and 200),
    message text not null check (char_length(trim(message)) between 10 and 5000),
    status text not null default 'new'
        check (status in ('new', 'in_review', 'resolved')),
    admin_note text,
    submitted_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.admin_roles (
    id uuid primary key default gen_random_uuid(),
    name text not null unique,
    description text not null,
    permissions text[] not null default '{}',
    created_at timestamptz not null default now()
);

create table if not exists public.admin_accounts (
    user_id uuid primary key references auth.users(id) on delete cascade,
    role_id uuid not null references public.admin_roles(id) on delete restrict,
    is_active boolean not null default true,
    created_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.system_settings (
    key text primary key check (key ~ '^[a-zA-Z0-9_]{1,80}$'),
    value jsonb not null,
    updated_by uuid references auth.users(id) on delete set null,
    updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
    id uuid primary key default gen_random_uuid(),
    actor_id uuid references auth.users(id) on delete set null,
    action text not null check (char_length(action) <= 120),
    entity_type text not null check (char_length(entity_type) <= 80),
    entity_id text,
    metadata jsonb not null default '{}',
    created_at timestamptz not null default now()
);

create table if not exists public.revoked_tokens (
    token_hash char(64) primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
);

create table if not exists public.admin_login_rate_limits (
    identifier_hash char(64) primary key check (identifier_hash ~ '^[0-9a-f]{64}$'),
    window_started_at timestamptz not null default now(),
    attempts integer not null default 1 check (attempts > 0)
);

insert into public.admin_roles (name, description, permissions)
values
    ('administrator', 'Full administrative access.', array['*']),
    ('editor', 'Manage drafts, campaigns, facilities, knowledge documents, and enquiries.', array['content:read', 'content:write', 'campaigns:read', 'campaigns:write', 'facilities:read', 'facilities:write', 'enquiries:read', 'knowledge:read', 'knowledge:write']),
    ('reviewer', 'Review and approve health education and knowledge sources.', array['content:read', 'content:review', 'campaigns:read', 'knowledge:read', 'knowledge:review'])
on conflict (name) do update
set description = excluded.description,
    permissions = excluded.permissions;

create index if not exists articles_category_status_idx on public.articles(category_id, status);
create index if not exists articles_published_at_idx on public.articles(published_at desc);
create index if not exists articles_featured_idx on public.articles(is_featured) where status = 'published';
create index if not exists knowledge_documents_status_updated_idx on public.knowledge_documents(status, updated_at desc);
create index if not exists knowledge_chunks_search_vector_idx on public.knowledge_chunks using gin(search_vector);
create index if not exists chat_feedback_created_at_idx on public.chat_feedback(created_at);
create index if not exists campaigns_status_start_idx on public.campaigns(status, starts_at);
create index if not exists contact_messages_status_submitted_idx on public.contact_messages(status, submitted_at desc);
create index if not exists facility_services_facility_idx on public.facility_services(facility_id, is_verified);
create index if not exists audit_logs_created_at_idx on public.audit_logs(created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_id, created_at desc);
create index if not exists revoked_tokens_expiry_idx on public.revoked_tokens(expires_at);
create index if not exists admin_login_rate_limits_window_idx
    on public.admin_login_rate_limits(window_started_at);

drop trigger if exists facility_services_updated_at on public.facility_services;
create trigger facility_services_updated_at before update on public.facility_services
for each row execute function public.set_updated_at();
drop trigger if exists articles_updated_at on public.articles;
create trigger articles_updated_at before update on public.articles
for each row execute function public.set_updated_at();
drop trigger if exists campaigns_updated_at on public.campaigns;
create trigger campaigns_updated_at before update on public.campaigns
for each row execute function public.set_updated_at();
drop trigger if exists contact_messages_updated_at on public.contact_messages;
create trigger contact_messages_updated_at before update on public.contact_messages
for each row execute function public.set_updated_at();
drop trigger if exists admin_accounts_updated_at on public.admin_accounts;
create trigger admin_accounts_updated_at before update on public.admin_accounts
for each row execute function public.set_updated_at();
create or replace function public.prevent_last_active_admin_loss()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    old_role text;
    new_role text;
    loses_admin_access boolean := false;
    remaining_admins integer;
begin
    perform pg_advisory_xact_lock(73465211);
    select name into old_role from public.admin_roles where id = old.role_id;
    if old.is_active and old_role in ('administrator', 'super_admin', 'admin') then
        if tg_op = 'DELETE' then
            loses_admin_access := true;
        else
            select name into new_role from public.admin_roles where id = new.role_id;
            loses_admin_access :=
                not new.is_active
                or new_role not in ('administrator', 'super_admin', 'admin');
        end if;
    end if;

    if loses_admin_access then
        select count(*) into remaining_admins
        from public.admin_accounts a
        join public.admin_roles r on r.id = a.role_id
        where a.is_active
          and a.user_id <> old.user_id
          and r.name in ('administrator', 'super_admin', 'admin');
        if remaining_admins < 1 then
            raise exception 'The last active administrator cannot be removed'
                using errcode = '23514';
        end if;
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$;
drop trigger if exists prevent_last_active_admin_loss on public.admin_accounts;
create trigger prevent_last_active_admin_loss
before update or delete on public.admin_accounts
for each row execute function public.prevent_last_active_admin_loss();
drop trigger if exists system_settings_updated_at on public.system_settings;
create trigger system_settings_updated_at before update on public.system_settings
for each row execute function public.set_updated_at();
drop trigger if exists knowledge_documents_updated_at on public.knowledge_documents;
create trigger knowledge_documents_updated_at before update on public.knowledge_documents
for each row execute function public.set_updated_at();

alter table public.facility_services enable row level security;
alter table public.articles enable row level security;
alter table public.campaigns enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admin_roles enable row level security;
alter table public.admin_accounts enable row level security;
alter table public.system_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.revoked_tokens enable row level security;
alter table public.admin_login_rate_limits enable row level security;
alter table public.knowledge_documents enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.chat_feedback enable row level security;

drop policy if exists "Public can read facilities" on public.facilities;
create policy "Public can read published facilities" on public.facilities
    for select to anon, authenticated
    using (is_published = true and is_verified = true and is_archived = false);
drop policy if exists "Public can read verified facility services" on public.facility_services;
create policy "Public can read verified facility services" on public.facility_services
    for select to anon, authenticated
    using (
        is_verified = true
        and exists (
            select 1 from public.facilities f
            where f.id = facility_id
              and f.is_published = true
              and f.is_verified = true
              and f.is_archived = false
        )
    );
drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles" on public.articles
    for select to anon, authenticated
    using (status = 'published' and review_status = 'approved');
drop policy if exists "Public can read published campaigns" on public.campaigns;
create policy "Public can read published campaigns" on public.campaigns
    for select to anon, authenticated
    using (status = 'published');

grant select on public.facility_services, public.articles, public.campaigns to anon, authenticated;
revoke select on public.facilities from anon, authenticated;
grant select (
    id, name, facility_type, image_url, logo_url, location, address, phone, email,
    opening_hours, latitude, longitude, description, is_verified, is_published,
    is_archived, created_at, updated_at
) on public.facilities to anon, authenticated;
revoke all on public.contact_messages, public.admin_roles, public.admin_accounts,
    public.system_settings, public.audit_logs, public.revoked_tokens,
    public.admin_login_rate_limits, public.knowledge_documents, public.knowledge_chunks,
    public.chat_feedback from anon, authenticated;
grant all on public.facility_services, public.articles, public.campaigns,
    public.contact_messages, public.admin_roles, public.admin_accounts,
    public.system_settings, public.audit_logs, public.revoked_tokens,
    public.admin_login_rate_limits, public.knowledge_documents, public.knowledge_chunks,
    public.chat_feedback to service_role;

create or replace function public.consume_admin_login_rate_limit(
    p_identifier_hash text,
    p_limit integer,
    p_window_seconds integer
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    bucket_started_at timestamptz;
    attempt_count integer;
    retry_after integer;
begin
    if p_identifier_hash !~ '^[0-9a-f]{64}$' or p_limit < 1 or p_window_seconds < 1 then
        raise exception 'Invalid login rate-limit parameters' using errcode = '22023';
    end if;

    perform pg_advisory_xact_lock(hashtextextended(p_identifier_hash, 0));

    select window_started_at, attempts
    into bucket_started_at, attempt_count
    from public.admin_login_rate_limits
    where identifier_hash = p_identifier_hash
    for update;

    if not found then
        insert into public.admin_login_rate_limits (identifier_hash)
        values (p_identifier_hash);
        return 0;
    end if;

    if bucket_started_at <= now() - make_interval(secs => p_window_seconds) then
        update public.admin_login_rate_limits
        set window_started_at = now(), attempts = 1
        where identifier_hash = p_identifier_hash;
        return 0;
    end if;

    if attempt_count >= p_limit then
        retry_after := greatest(
            1,
            ceil(extract(epoch from (
                bucket_started_at + make_interval(secs => p_window_seconds) - now()
            )))::integer
        );
        return retry_after;
    end if;

    update public.admin_login_rate_limits
    set attempts = attempt_count + 1
    where identifier_hash = p_identifier_hash;
    return 0;
end;
$$;
revoke all on function public.consume_admin_login_rate_limit(text, integer, integer)
    from public, anon, authenticated;
grant execute on function public.consume_admin_login_rate_limit(text, integer, integer)
    to service_role;

create or replace function public.purge_old_admin_login_rate_limits()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    deleted_count integer;
begin
    delete from public.admin_login_rate_limits
    where window_started_at <= now() - interval '24 hours';
    get diagnostics deleted_count = row_count;
    return deleted_count;
end;
$$;
revoke all on function public.purge_old_admin_login_rate_limits()
    from public, anon, authenticated;
grant execute on function public.purge_old_admin_login_rate_limits()
    to service_role;

create or replace function public.search_approved_knowledge(query_text text, result_limit integer default 6)
returns table (
    source_id text,
    title text,
    source_url text,
    publisher text,
    publication_date date,
    reviewed_at timestamptz,
    topic text,
    version text,
    content text,
    relevance real
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
    with search_query as (
        select to_tsquery('simple', coalesce(query_text, '')) as terms
    ),
    matches as (
        select
            'knowledge-' || d.id::text as source_id,
            d.title,
            d.source_url,
            d.publisher,
            d.publication_date,
            d.reviewed_at,
            d.topic,
            d.version,
            c.content,
            ts_rank(c.search_vector, q.terms) as relevance
        from public.knowledge_chunks c
        join public.knowledge_documents d on d.id = c.document_id
        cross join search_query q
        where d.status = 'approved'
          and q.terms <> ''::tsquery
          and c.search_vector @@ q.terms

        union all

        select
            'article-' || a.id::text as source_id,
            a.title,
            a.sources[1] as source_url,
            'MenCare Health Hub'::text as publisher,
            a.published_at::date as publication_date,
            a.reviewed_at,
            coalesce(cat.name, 'MenCare health education') as topic,
            'published article'::text as version,
            left(a.summary || E'\n\n' || a.content, 5000) as content,
            ts_rank(
                to_tsvector('simple', coalesce(a.title, '') || ' ' || a.summary || ' ' || a.content),
                q.terms
            ) as relevance
        from public.articles a
        left join public.categories cat on cat.id = a.category_id
        cross join search_query q
        where a.status = 'published'
          and a.review_status = 'approved'
          and q.terms <> ''::tsquery
          and to_tsvector('simple', coalesce(a.title, '') || ' ' || a.summary || ' ' || a.content) @@ q.terms
    ),
    best_match_per_source as (
        select
            matches.*,
            row_number() over (
                partition by matches.source_id
                order by matches.relevance desc
            ) as source_rank
        from matches
    )
    select
        best_match_per_source.source_id,
        best_match_per_source.title,
        best_match_per_source.source_url,
        best_match_per_source.publisher,
        best_match_per_source.publication_date,
        best_match_per_source.reviewed_at,
        best_match_per_source.topic,
        best_match_per_source.version,
        best_match_per_source.content,
        best_match_per_source.relevance
    from best_match_per_source
    where best_match_per_source.source_rank = 1
    order by best_match_per_source.relevance desc
    limit least(greatest(coalesce(result_limit, 6), 1), 12);
$$;
revoke all on function public.search_approved_knowledge(text, integer) from public, anon, authenticated;
grant execute on function public.search_approved_knowledge(text, integer) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'mencare-public-media',
    'mencare-public-media',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public may view MenCare public media" on storage.objects;
create policy "Public may view MenCare public media" on storage.objects
    for select to anon, authenticated
    using (bucket_id = 'mencare-public-media');

create or replace function public.purge_expired_revoked_tokens()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    deleted_count integer;
begin
    delete from public.revoked_tokens where expires_at <= now();
    get diagnostics deleted_count = row_count;
    return deleted_count;
end;
$$;

create or replace function public.purge_old_contact_messages(retention_days integer default 365)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    deleted_count integer;
begin
    if retention_days < 30 then
        raise exception 'Retention period must be at least 30 days';
    end if;
    delete from public.contact_messages
    where submitted_at < now() - make_interval(days => retention_days);
    get diagnostics deleted_count = row_count;
    return deleted_count;
end;
$$;

revoke all on function public.purge_expired_revoked_tokens() from public, anon, authenticated;
grant execute on function public.purge_expired_revoked_tokens() to service_role;
revoke all on function public.purge_old_contact_messages(integer) from public, anon, authenticated;
grant execute on function public.purge_old_contact_messages(integer) to service_role;

create or replace function public.purge_old_chat_feedback(retention_days integer default 90)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    deleted_count integer;
begin
    delete from public.chat_feedback
    where created_at < now() - make_interval(days => greatest(retention_days, 1));
    get diagnostics deleted_count = row_count;
    return deleted_count;
end;
$$;
revoke all on function public.purge_old_chat_feedback(integer) from public, anon, authenticated;
grant execute on function public.purge_old_chat_feedback(integer) to service_role;