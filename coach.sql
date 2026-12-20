-- Lift Log: coaching links. Run this ONCE in the Supabase SQL editor (after schema.sql).
-- It is additive: it does not change any existing table or policy.

create table if not exists public.coach_links (
  coach_id     uuid not null references auth.users(id) on delete cascade,
  lifter_id    uuid not null references auth.users(id) on delete cascade,
  coach_email  text,
  lifter_email text,
  created_at   timestamptz not null default now(),
  primary key (coach_id, lifter_id),
  check (coach_id <> lifter_id)
);
create table if not exists public.coach_invites (
  code       text primary key,
  coach_id   uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
alter table public.coach_links   enable row level security;
alter table public.coach_invites enable row level security;

create policy "links see own"    on public.coach_links for select using (auth.uid() in (coach_id, lifter_id));
create policy "links remove own" on public.coach_links for delete using (auth.uid() in (coach_id, lifter_id));
create policy "invites own"      on public.coach_invites for all using (auth.uid() = coach_id) with check (auth.uid() = coach_id);

-- Coach creates a one-time code.
create or replace function public.create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into coach_invites(code, coach_id) values (c, auth.uid());
  return c;
end $$;

-- Lifter enters the code; this creates the link and uses the code up.
create or replace function public.accept_invite(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare inv coach_invites; ce text; le text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into inv from coach_invites where code = upper(trim(p_code)) and expires_at > now();
  if not found then raise exception 'That code is not valid or has expired.'; end if;
  if inv.coach_id = auth.uid() then raise exception 'You cannot coach yourself.'; end if;
  select email into ce from auth.users where id = inv.coach_id;
  select email into le from auth.users where id = auth.uid();
  insert into coach_links(coach_id, lifter_id, coach_email, lifter_email) values (inv.coach_id, auth.uid(), ce, le) on conflict do nothing;
  delete from coach_invites where code = inv.code;
end $$;
grant execute on function public.create_invite() to authenticated;
grant execute on function public.accept_invite(text) to authenticated;

-- A linked coach can read the lifter's data, and write ONLY the lifter's programs.
create policy "docs coach select" on public.docs for select using (
  exists (select 1 from public.coach_links l where l.coach_id = auth.uid() and l.lifter_id = docs.user_id));
create policy "docs coach insert programs" on public.docs for insert with check (
  exists (select 1 from public.coach_links l where l.coach_id = auth.uid() and l.lifter_id = docs.user_id)
  and docs.path like 'data/users/' || docs.user_id::text || '/profile/programs/%');
create policy "docs coach update programs" on public.docs for update using (
  exists (select 1 from public.coach_links l where l.coach_id = auth.uid() and l.lifter_id = docs.user_id)
  and docs.path like 'data/users/' || docs.user_id::text || '/profile/programs/%')
  with check (docs.path like 'data/users/' || docs.user_id::text || '/profile/programs/%');
