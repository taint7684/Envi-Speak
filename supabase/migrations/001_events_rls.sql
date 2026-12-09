-- Supabase migration for EnVi Speak account sync
-- Chạy lần đầu: tạo bảng events, bật RLS, các index cần thiết.
-- Có thể chạy lại an toàn (IF NOT EXISTS).

-- 1. Bảng sự kiện đóng góp (append-only)
create table if not exists public.events (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  ts timestamptz not null,
  type text not null,
  payload jsonb not null,
  sync_seq bigint generated always as identity,
  primary key (user_id, id)
);

-- 2. Index để pull tăng dần theo cursor
create index if not exists events_user_sync_seq_idx
  on public.events (user_id, sync_seq);

-- 3. Index để tra cứu sự kiện theo id
create index if not exists events_user_id_idx
  on public.events (user_id, id);

-- 4. Bật RLS: mỗi người chỉ đọc/ghi sự kiện của mình
alter table public.events enable row level security;

create policy if not exists events_select_own
  on public.events for select
  to authenticated
  using (auth.uid() = user_id);

create policy if not exists events_insert_own
  on public.events for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy if not exists events_upsert_own
  on public.events for upsert
  to authenticated
  with check (auth.uid() = user_id);

-- Không cho update/delete sự kiện (append-only, immutable)
create policy if not exists events_no_update
  on public.events for update
  to authenticated
  using (false);

create policy if not exists events_no_delete
  on public.events for delete
  to authenticated
  using (false);

-- 5. Ghi chú cho quản trị viên
comment on table public.events is 'Sự kiện học tập append-only, đồng bộ theo tài khoản Google.';
comment on column public.events.sync_seq is 'Cursor tăng dần, dùng để pull trang';
