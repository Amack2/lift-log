-- Lift Log: one table holds every person's data. Each row belongs to one user.
create table if not exists public.docs (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  path       text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);

alter table public.docs enable row level security;

-- Each person can only see and change their own rows.
create policy "docs select own" on public.docs for select using (auth.uid() = user_id);
create policy "docs insert own" on public.docs for insert with check (auth.uid() = user_id);
create policy "docs update own" on public.docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "docs delete own" on public.docs for delete using (auth.uid() = user_id);

-- Lets a second device see changes made on the first one.
alter publication supabase_realtime add table public.docs;
