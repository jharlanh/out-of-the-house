-- Out of the House: shared shortlist with an allowlist.
-- Paste this whole file into Supabase > SQL Editor > New query, edit the two
-- emails at the bottom, then press Run. Safe to run more than once.

-- 1. Who may use the shortlist. Not readable or writable through the public API.
create table if not exists public.allowed_users (
  email text primary key check (email = lower(email))
);
alter table public.allowed_users enable row level security;
revoke all on public.allowed_users from anon, authenticated;

-- 2. The shared hearts: one row per saved event.
create table if not exists public.shortlist (
  event_id   text primary key check (char_length(event_id) between 1 and 120),
  saved_by   text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  created_at timestamptz not null default now()
);
alter table public.shortlist enable row level security;

-- 3. True only for a signed-in user whose email is on the allowlist.
create or replace function public.is_allowed()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.allowed_users
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_allowed() from public, anon;
grant execute on function public.is_allowed() to authenticated;

-- 4. Visitors who aren't signed in get nothing. Only the allowlist can read, add or remove hearts.
revoke all on public.shortlist from anon;
grant select, insert, delete on public.shortlist to authenticated;

drop policy if exists "allowlist reads"   on public.shortlist;
drop policy if exists "allowlist adds"    on public.shortlist;
drop policy if exists "allowlist removes" on public.shortlist;
create policy "allowlist reads"   on public.shortlist for select to authenticated using (public.is_allowed());
create policy "allowlist adds"    on public.shortlist for insert to authenticated with check (public.is_allowed());
create policy "allowlist removes" on public.shortlist for delete to authenticated using (public.is_allowed());

-- 5. EDIT THESE: your two email addresses, lowercase.
insert into public.allowed_users (email) values
  ('you@example.com'),
  ('partner@example.com')
on conflict do nothing;
