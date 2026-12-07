-- Run once in Supabase SQL Editor before enabling server AI.
begin;
create table if not exists public.envi_ai_budget (
  bucket text primary key,
  window_start timestamptz not null,
  hits integer not null check (hits >= 1)
);
alter table public.envi_ai_budget enable row level security;
revoke all on public.envi_ai_budget from public, anon, authenticated;
grant select, insert, update, delete on public.envi_ai_budget to service_role;

create or replace function public.envi_reserve_ai(p_owner uuid, p_ip text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  day_start timestamptz := date_trunc('day', now(), 'UTC');
  minute_start timestamptz := date_trunc('minute', now(), 'UTC');
  user_bucket text := 'owner:' || p_owner::text;
  ip_bucket text := 'ip:' || p_ip;
begin
  if p_owner is null or p_ip is null or p_ip !~ '^[0-9a-f]{64}$' then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(user_bucket, 0));
  if exists (select 1 from public.envi_ai_budget where bucket = user_bucket and window_start = day_start and hits >= 100) then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(ip_bucket, 1));
  if exists (select 1 from public.envi_ai_budget where bucket = ip_bucket and window_start = minute_start and hits >= 15) then return false; end if;
  insert into public.envi_ai_budget as budget(bucket, window_start, hits)
  values (user_bucket, day_start, 1), (ip_bucket, minute_start, 1)
  on conflict (bucket) do update
    set hits = case when budget.window_start = excluded.window_start then budget.hits + 1 else 1 end,
        window_start = excluded.window_start;
  delete from public.envi_ai_budget where bucket like 'ip:%' and window_start < minute_start - interval '1 day';
  return true;
end;
$$;
revoke all on function public.envi_reserve_ai(uuid, text) from public, anon, authenticated;
grant execute on function public.envi_reserve_ai(uuid, text) to service_role;
commit;
