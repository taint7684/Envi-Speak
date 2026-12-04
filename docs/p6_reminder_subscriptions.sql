begin;

create table if not exists public.reminder_subscriptions (
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    endpoint text not null check (length(endpoint) between 1 and 2048),
    subscription jsonb not null check (jsonb_typeof(subscription) = 'object'),
    last_notified_on date,
    primary key (user_id, endpoint)
);

alter table public.reminder_subscriptions enable row level security;
revoke all on public.reminder_subscriptions from public, anon, authenticated;
grant select, delete on public.reminder_subscriptions to authenticated;
grant insert (user_id, endpoint, subscription), update (user_id, endpoint, subscription)
    on public.reminder_subscriptions to authenticated;
grant select, update, delete on public.reminder_subscriptions to service_role;

do $$
begin
    if not exists (
        select 1 from pg_policies where schemaname = 'public'
          and tablename = 'reminder_subscriptions' and policyname = 'envi_reminder_owner'
    ) then
        create policy envi_reminder_owner on public.reminder_subscriptions
        for all to authenticated
        using ((select auth.uid()) = user_id)
        with check ((select auth.uid()) = user_id);
    end if;
end;
$$;

commit;

select rowsecurity from pg_tables
where schemaname = 'public' and tablename = 'reminder_subscriptions';
