-- MenCare Health Hub - Supabase (PostgreSQL) schema
-- Run this file in the Supabase SQL Editor or with `psql` before seeding.
--
-- Access model:
--   * Public visitors read published content through the FastAPI backend using
--     the anon key and the SELECT-only row level security (RLS) policies below.
--   * All writes go through the FastAPI backend. The backend checks a
--     Supabase-issued admin token, then uses the service role key, which
--     bypasses RLS. No write policies are granted to anon or authenticated.
--   * Keep the service role key on the backend only. Never expose it to Vite.

create extension if not exists "pgcrypto";

-- Keep updated_at current on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Conditions (educational topic pages)
-- ---------------------------------------------------------------------------
create table if not exists public.conditions (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  definition text not null,
  quick_fact text,
  overview text,
  sections jsonb not null default '[]'::jsonb,
  when_to_seek_help text[] not null default '{}',
  urgent_signs text[] not null default '{}',
  myths jsonb not null default '[]'::jsonb,
  key_facts text[] not null default '{}',
  source text not null,
  source_url text,
  review_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conditions_category_id_idx on public.conditions(category_id);

-- ---------------------------------------------------------------------------
-- Symptoms (educational awareness only, not a diagnostic tool)
-- ---------------------------------------------------------------------------
create table if not exists public.symptoms (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null,
  possible_causes text[] not null default '{}',
  when_to_seek_help text[] not null default '{}',
  source text not null,
  source_url text,
  review_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Many-to-many link between conditions and symptoms.
create table if not exists public.condition_symptoms (
  condition_id uuid not null references public.conditions(id) on delete cascade,
  symptom_id uuid not null references public.symptoms(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (condition_id, symptom_id)
);

create index if not exists condition_symptoms_symptom_id_idx on public.condition_symptoms(symptom_id);

-- ---------------------------------------------------------------------------
-- Healthcare facilities
-- ---------------------------------------------------------------------------
create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text,
  location text,
  address text,
  phone text,
  email text,
  services text[] not null default '{}',
  opening_hours text,
  emergency boolean not null default false,
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Health facts (first complete feature)
-- ---------------------------------------------------------------------------
create table if not exists public.health_facts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null default 'General',
  source text not null,
  source_url text,
  review_date date not null,
  condition_id uuid references public.conditions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists health_facts_category_idx on public.health_facts(category);
create index if not exists health_facts_condition_id_idx on public.health_facts(condition_id);

-- ---------------------------------------------------------------------------
-- Myth vs fact
-- ---------------------------------------------------------------------------
create table if not exists public.myth_facts (
  id uuid primary key default gen_random_uuid(),
  myth text not null,
  fact text not null,
  explanation text,
  category text not null default 'General',
  source text not null,
  source_url text,
  review_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Upgrade existing projects: add columns introduced after the first schema.
-- ---------------------------------------------------------------------------
alter table public.conditions add column if not exists sections jsonb not null default '[]'::jsonb;
alter table public.conditions add column if not exists when_to_seek_help text[] not null default '{}';
alter table public.conditions add column if not exists urgent_signs text[] not null default '{}';
alter table public.conditions add column if not exists myths jsonb not null default '[]'::jsonb;
alter table public.conditions add column if not exists key_facts text[] not null default '{}';

alter table public.symptoms add column if not exists slug text;
alter table public.symptoms add column if not exists possible_causes text[] not null default '{}';
alter table public.symptoms add column if not exists when_to_seek_help text[] not null default '{}';

create unique index if not exists symptoms_slug_key on public.symptoms(slug);

alter table public.facilities add column if not exists type text;
alter table public.facilities add column if not exists emergency boolean not null default false;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists set_categories_updated_at on public.categories;
create trigger set_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists set_conditions_updated_at on public.conditions;
create trigger set_conditions_updated_at
  before update on public.conditions
  for each row execute function public.set_updated_at();

drop trigger if exists set_symptoms_updated_at on public.symptoms;
create trigger set_symptoms_updated_at
  before update on public.symptoms
  for each row execute function public.set_updated_at();

drop trigger if exists set_facilities_updated_at on public.facilities;
create trigger set_facilities_updated_at
  before update on public.facilities
  for each row execute function public.set_updated_at();

drop trigger if exists set_health_facts_updated_at on public.health_facts;
create trigger set_health_facts_updated_at
  before update on public.health_facts
  for each row execute function public.set_updated_at();

drop trigger if exists set_myth_facts_updated_at on public.myth_facts;
create trigger set_myth_facts_updated_at
  before update on public.myth_facts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security: public SELECT only, no public writes
-- ---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.conditions enable row level security;
alter table public.symptoms enable row level security;
alter table public.condition_symptoms enable row level security;
alter table public.facilities enable row level security;
alter table public.health_facts enable row level security;
alter table public.myth_facts enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read conditions" on public.conditions;
create policy "Public can read conditions"
  on public.conditions for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read symptoms" on public.symptoms;
create policy "Public can read symptoms"
  on public.symptoms for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read condition symptoms" on public.condition_symptoms;
create policy "Public can read condition symptoms"
  on public.condition_symptoms for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read facilities" on public.facilities;
create policy "Public can read facilities"
  on public.facilities for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read health facts" on public.health_facts;
create policy "Public can read health facts"
  on public.health_facts for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read myth facts" on public.myth_facts;
create policy "Public can read myth facts"
  on public.myth_facts for select
  to anon, authenticated
  using (true);

-- No insert, update, or delete policies are created on purpose.
-- Only the service role (used by the backend after token checks) can write.
