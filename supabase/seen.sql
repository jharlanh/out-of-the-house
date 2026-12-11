-- Out'n'about: "last looked at Saved" (added Dec 11, 2026), for the household heart cue.
-- Run this once in Supabase > SQL Editor. Safe to run more than once. Purely additive.
--
-- One row per person: the newest household heart you had already seen the last time you opened Saved.
-- It lets the "Emily hearted 2 new things" banner and the "2 new" count clear on every device at once.
-- Without this table the site still works: it remembers on each device instead.

-- 1. The table: one row per person, keyed by your sign-in email.
create table if not exists public.hearts_seen (
  email   text primary key default lower(coalesce(auth.jwt() ->> 'email', '')),
  seen_at timestamptz not null default now()
);

-- 2. Lock it down: nobody signed out can touch it, and signed-in people only their own row.
alter table public.hearts_seen enable row level security;
revoke all on public.hearts_seen from anon;
grant select, insert, update on public.hearts_seen to authenticated;
drop policy if exists "read own seen" on public.hearts_seen;
drop policy if exists "add own seen" on public.hearts_seen;
drop policy if exists "change own seen" on public.hearts_seen;
create policy "read own seen" on public.hearts_seen for select to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "add own seen" on public.hearts_seen for insert to authenticated
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "change own seen" on public.hearts_seen for update to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
