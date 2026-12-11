create table if not exists public.mc_admin_login_rate_limits (
    identifier_hash char(64) primary key
        check (identifier_hash ~ '^[0-9a-f]{64}$'),
    window_started_at timestamptz not null default now(),
    attempts integer not null default 1 check (attempts > 0)
);

create index if not exists mc_admin_login_rate_limits_window_idx
    on public.mc_admin_login_rate_limits(window_started_at);

alter table public.mc_admin_login_rate_limits enable row level security;
revoke all on public.mc_admin_login_rate_limits from public, anon, authenticated;
grant all on public.mc_admin_login_rate_limits to service_role;

create or replace function public.mc_consume_admin_login_rate_limit(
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
    from public.mc_admin_login_rate_limits
    where identifier_hash = p_identifier_hash
    for update;

    if not found then
        insert into public.mc_admin_login_rate_limits (identifier_hash)
        values (p_identifier_hash);
        return 0;
    end if;

    if bucket_started_at <= now() - make_interval(secs => p_window_seconds) then
        update public.mc_admin_login_rate_limits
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

    update public.mc_admin_login_rate_limits
    set attempts = attempt_count + 1
    where identifier_hash = p_identifier_hash;
    return 0;
end;
$$;
revoke all on function public.mc_consume_admin_login_rate_limit(text, integer, integer)
    from public, anon, authenticated;
grant execute on function public.mc_consume_admin_login_rate_limit(text, integer, integer)
    to service_role;

create or replace function public.mc_purge_old_admin_login_rate_limits()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    deleted_count integer;
begin
    delete from public.mc_admin_login_rate_limits
    where window_started_at <= now() - interval '24 hours';
    get diagnostics deleted_count = row_count;
    return deleted_count;
end;
$$;
revoke all on function public.mc_purge_old_admin_login_rate_limits()
    from public, anon, authenticated;
grant execute on function public.mc_purge_old_admin_login_rate_limits()
    to service_role;
