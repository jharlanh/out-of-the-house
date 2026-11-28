-- Out'n'about: "Not for me" hides (added Nov 2026).
-- Run this once in Supabase > SQL Editor, after plans.sql. Safe to run more than once. Purely additive.
--
-- Hides are per person: each of you only ever sees (and can only add or remove) your own.
-- The title is stored too, so an event that moves from "Further out" into the next 2 weeks
-- (and gets a new id) stays hidden, and so the twice-weekly refresh can learn from it.

create table if not exists public.hidden (
  event_id   text not null check (char_length(event_id) between 1 and 120),
  email      text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  title      text not null default '' check (char_length(title) <= 200),
  created_at timestamptz not null default now(),
  primary key (event_id, email)
);
alter table public.hidden enable row level security;
revoke all on public.hidden from anon;
grant select, insert, delete on public.hidden to authenticated;
drop policy if exists "read own hides" on public.hidden;
drop policy if exists "add own hide" on public.hidden;
drop policy if exists "remove own hide" on public.hidden;
create policy "read own hides" on public.hidden for select to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "add own hide" on public.hidden for insert to authenticated
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "remove own hide" on public.hidden for delete to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
