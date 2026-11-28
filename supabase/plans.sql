-- Out of the House: per-person hearts and a shared "Booked" flag (added Nov 2026).
-- Run this once in Supabase > SQL Editor after setup.sql. Safe to run more than once.
-- It is additive: the old shared `shortlist` table stays, and old hearts are copied
-- over to whoever saved them, so nothing is lost.

-- 1. First names, so the page can say "Emily is in" without ever seeing an email.
alter table public.allowed_users add column if not exists name text
  check (name is null or char_length(name) between 1 and 40);

-- 2. Hearts: one row per person per event. You can only add or remove your own.
create table if not exists public.hearts (
  event_id   text not null check (char_length(event_id) between 1 and 120),
  email      text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  created_at timestamptz not null default now(),
  primary key (event_id, email)
);
alter table public.hearts enable row level security;
revoke all on public.hearts from anon;
grant select, insert, delete on public.hearts to authenticated;
drop policy if exists "allowlist reads hearts" on public.hearts;
drop policy if exists "add own heart" on public.hearts;
drop policy if exists "remove own heart" on public.hearts;
create policy "allowlist reads hearts" on public.hearts for select to authenticated using (public.is_allowed());
create policy "add own heart" on public.hearts for insert to authenticated
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "remove own heart" on public.hearts for delete to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 3. Booked: shared, one row per event. Either of you can set or clear it. No heart needed.
create table if not exists public.booked (
  event_id   text primary key check (char_length(event_id) between 1 and 120),
  booked_by  text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  created_at timestamptz not null default now()
);
alter table public.booked enable row level security;
revoke all on public.booked from anon;
grant select, insert, delete on public.booked to authenticated;
drop policy if exists "allowlist reads booked" on public.booked;
drop policy if exists "allowlist books" on public.booked;
drop policy if exists "allowlist unbooks" on public.booked;
create policy "allowlist reads booked" on public.booked for select to authenticated using (public.is_allowed());
create policy "allowlist books" on public.booked for insert to authenticated with check (public.is_allowed());
create policy "allowlist unbooks" on public.booked for delete to authenticated using (public.is_allowed());

-- 4. Copy the old shared hearts to whoever saved them.
insert into public.hearts (event_id, email, created_at)
select event_id, saved_by, created_at from public.shortlist where saved_by <> ''
on conflict do nothing;

-- 5. While the old page is still cached somewhere, mirror its hearts into the new table.
create or replace function public.mirror_shortlist()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.saved_by <> '' then
      insert into public.hearts (event_id, email) values (new.event_id, new.saved_by) on conflict do nothing;
    end if;
    return new;
  else
    delete from public.hearts where event_id = old.event_id;
    return old;
  end if;
end $$;
revoke all on function public.mirror_shortlist() from public, anon, authenticated;
drop trigger if exists mirror_shortlist on public.shortlist;
create trigger mirror_shortlist after insert or delete on public.shortlist
  for each row execute function public.mirror_shortlist();

-- 6. One call for the page: who I am, every heart with a first name (never an email), and what's booked.
--    Anyone not on the allowlist gets null.
create or replace function public.get_plans()
returns json language sql stable security definer set search_path = '' as $$
  select case when public.is_allowed() then json_build_object(
    'me', (select coalesce(name, 'You') from public.allowed_users
           where email = lower(coalesce(auth.jwt() ->> 'email', ''))),
    'hearts', coalesce((select json_agg(json_build_object(
                 'id', h.event_id, 'who', coalesce(a.name, '?'),
                 'mine', h.email = lower(coalesce(auth.jwt() ->> 'email', ''))))
               from public.hearts h left join public.allowed_users a on a.email = h.email), '[]'::json),
    'booked', coalesce((select json_agg(b.event_id) from public.booked b), '[]'::json)
  ) else null end;
$$;
revoke all on function public.get_plans() from public, anon;
grant execute on function public.get_plans() to authenticated;

-- 7. EDIT THESE: your two emails (lowercase) and first names.
-- update public.allowed_users set name = 'You'     where email = 'you@example.com';
-- update public.allowed_users set name = 'Partner' where email = 'partner@example.com';
