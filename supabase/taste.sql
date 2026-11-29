-- Out'n'about: "Your movie taste" (added Nov 2026).
-- Run once in Supabase > SQL Editor, after plans.sql. Safe to run more than once. Purely additive.
--
-- Each person's taste profile, built in their own browser from an IMDb or Letterboxd export,
-- a profile link, or favorites they type. The raw export never leaves their device: only this
-- compact summary is saved. Each of you can only see and change your own.
create table if not exists public.taste (
  email      text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  kind       text not null default 'movies' check (kind in ('movies')),
  profile    jsonb not null default '{}'::jsonb check (pg_column_size(profile) < 300000),
  updated_at timestamptz not null default now(),
  primary key (email, kind)
);
alter table public.taste enable row level security;
revoke all on public.taste from anon;
grant select, insert, update, delete on public.taste to authenticated;
drop policy if exists "read own taste" on public.taste;
drop policy if exists "add own taste" on public.taste;
drop policy if exists "change own taste" on public.taste;
drop policy if exists "remove own taste" on public.taste;
create policy "read own taste" on public.taste for select to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "add own taste" on public.taste for insert to authenticated
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "change own taste" on public.taste for update to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "remove own taste" on public.taste for delete to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
