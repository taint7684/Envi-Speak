-- EnVi Speak | Schema khởi tạo cho Supabase Postgres.
-- Dashboard → chọn project phát triển → SQL Editor → New query.
-- Dán toàn bộ file và bấm Run. Sau COMMIT, truy vấn cuối trả 5 hàng, RLS đều true.
-- Script chạy lại được trên chính schema này. Schema cũ khác cấu trúc cần migration bổ sung.
-- Nếu chạy lỗi, transaction tự hủy. Sau COMMIT, rollback vận hành bằng cách
-- dừng luồng sync của bản phát hành và giữ dữ liệu để áp dụng migration sửa tiếp.
-- Tham chiếu: https://supabase.com/docs/guides/database/postgres/row-level-security

begin;

create sequence if not exists public.envi_events_sync_seq as bigint cache 1;

create table if not exists public.events (
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    id uuid not null,
    device_id uuid not null,
    ts timestamptz not null,
    type text not null check (length(trim(type)) > 0),
    payload jsonb not null check (jsonb_typeof(payload) = 'object'),
    sync_seq bigint not null unique,
    primary key (user_id, id)
);

create index if not exists envi_events_pull_idx on public.events (user_id, sync_seq);

-- Khóa theo tài khoản tới lúc commit, rồi mới cấp số. Pull không thể thấy
-- event đã commit có số lớn hơn trong khi event số nhỏ hơn cùng chủ còn treo.
create or replace function public.envi_assign_event_sync_seq()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended('envi.events:' || new.user_id::text, 0)
    );
    new.sync_seq := pg_catalog.nextval('public.envi_events_sync_seq'::regclass);
    return new;
end;
$$;

create or replace trigger envi_assign_event_sync_seq
before insert on public.events
for each row execute function public.envi_assign_event_sync_seq();

create table if not exists public.sentences (
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    id text not null,
    pack text not null,
    topic smallint not null check (topic between 1 and 13),
    round smallint not null check (round in (1, 2)),
    layer text not null check (layer in ('L1', 'L2', 'L3')),
    cefr text not null,
    en text not null,
    cue_en text not null,
    cue_image text,
    slots text[] not null default '{}',
    variants text[] not null default '{}',
    chunks text[] not null default '{}',
    def_en text,
    vi_hint text,
    register text,
    audio jsonb not null default '{}' check (jsonb_typeof(audio) = 'object'),
    review_status text not null default 'draft',
    primary key (user_id, id)
);

create table if not exists public.cards (
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    id uuid not null,
    sentence_id text not null,
    due_at timestamptz not null,
    fsrs_state jsonb not null check (jsonb_typeof(fsrs_state) = 'object'),
    primary key (user_id, id),
    unique (user_id, sentence_id),
    foreign key (user_id, sentence_id) references public.sentences (user_id, id)
);

create index if not exists envi_cards_due_idx on public.cards (user_id, due_at);

create table if not exists public.review_logs (
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    event_id uuid not null,
    card_id uuid not null,
    reviewed_at timestamptz not null,
    rating smallint not null check (rating between 1 and 4),
    primary key (user_id, event_id),
    foreign key (user_id, event_id) references public.events (user_id, id),
    foreign key (user_id, card_id) references public.cards (user_id, id)
);

create index if not exists envi_review_logs_card_idx
    on public.review_logs (user_id, card_id, reviewed_at);

create table if not exists public.settings (
    user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
    feature_flags jsonb not null default '{}' check (jsonb_typeof(feature_flags) = 'object'),
    daily_minutes smallint not null default 30 check (daily_minutes in (10, 15, 30, 60, 90, 120, 180)),
    reminder_time time,
    ai_mode boolean not null default false,
    interests text[] not null default '{}' check (cardinality(interests) <= 3),
    role text
);

revoke all on function public.envi_assign_event_sync_seq() from public, anon, authenticated;
revoke all on sequence public.envi_events_sync_seq from public, anon, authenticated;
grant usage on sequence public.envi_events_sync_seq to authenticated;
grant usage on schema public to authenticated;

do $$
declare
    table_name text;
begin
    foreach table_name in array array['events', 'sentences', 'cards', 'review_logs', 'settings']
    loop
        execute format('alter table public.%I enable row level security', table_name);
        execute format('revoke all on table public.%I from public, anon, authenticated', table_name);

        if table_name = 'events' then
            grant select on public.events to authenticated;
            grant insert (id, device_id, ts, type, payload) on public.events to authenticated;
        else
            execute format('grant select, insert, update, delete on table public.%I to authenticated', table_name);
        end if;

        if not exists (
            select 1 from pg_policies
            where schemaname = 'public' and tablename = table_name and policyname = 'envi_owner_only'
        ) then
            execute format(
                'create policy envi_owner_only on public.%I for all to authenticated
                 using ((select auth.uid()) = user_id)
                 with check ((select auth.uid()) = user_id)',
                table_name
            );
        end if;
    end loop;
end;
$$;

commit;

select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('events', 'sentences', 'cards', 'review_logs', 'settings')
order by tablename;
