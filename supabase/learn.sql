-- Out'n'about: hearts and bookings teach your taste (added Nov 30, 2026).
-- Run once in Supabase > SQL Editor after plans.sql and details.sql. Safe to run more than once. Additive only:
-- no rows are deleted and nothing existing changes shape.
--
-- Why: hearts and bookings used to save only the event's id. Once an event passed and left the list,
-- nobody could tell what it was, so it stopped counting. Each row now keeps a small snapshot:
-- the title, kind of outing, the people in it (artist, comic, author, director), genre and day.

-- 1. Snapshot columns on hearts and on booked.
alter table public.hearts add column if not exists title     text check (title is null or char_length(title) <= 200);
alter table public.hearts add column if not exists cat       text check (cat is null or char_length(cat) <= 30);
alter table public.hearts add column if not exists names     text[] check (names is null or cardinality(names) <= 8);
alter table public.hearts add column if not exists genre     text check (genre is null or char_length(genre) <= 40);
alter table public.hearts add column if not exists event_day date;
alter table public.booked add column if not exists title     text check (title is null or char_length(title) <= 200);
alter table public.booked add column if not exists cat       text check (cat is null or char_length(cat) <= 30);
alter table public.booked add column if not exists names     text[] check (names is null or cardinality(names) <= 8);
alter table public.booked add column if not exists genre     text check (genre is null or char_length(genre) <= 40);
alter table public.booked add column if not exists event_day date;

-- 2. The page fills in the snapshot for rows saved before today. You can only fill your own hearts;
--    bookings are shared, so either of you can fill those (same rule as adding one).
grant update (title, cat, names, genre, event_day) on public.hearts to authenticated;
grant update (title, cat, names, genre, event_day) on public.booked to authenticated;
drop policy if exists "fill own heart snapshot" on public.hearts;
create policy "fill own heart snapshot" on public.hearts for update to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
drop policy if exists "allowlist fills booking snapshot" on public.booked;
create policy "allowlist fills booking snapshot" on public.booked for update to authenticated
  using (public.is_allowed()) with check (public.is_allowed());

-- 3. Every heart and booking with its snapshot, past ones included (first names only, never emails).
--    Anyone not on the allowlist gets null.
create or replace function public.get_signals()
returns json language sql stable security definer set search_path = '' as $$
  select case when public.is_allowed() then json_build_object(
    'hearts', coalesce((select json_agg(json_build_object(
                 'id', h.event_id, 'who', coalesce(a.name, '?'),
                 'mine', h.email = lower(coalesce(auth.jwt() ->> 'email', '')),
                 'title', h.title, 'cat', h.cat, 'names', h.names, 'genre', h.genre,
                 'day', h.event_day, 'at', h.created_at) order by h.created_at desc)
               from public.hearts h left join public.allowed_users a on a.email = h.email), '[]'::json),
    'booked', coalesce((select json_agg(json_build_object(
                 'id', b.event_id, 'by', coalesce(a.name, '?'),
                 'title', b.title, 'cat', b.cat, 'names', b.names, 'genre', b.genre,
                 'day', b.event_day, 'at', b.created_at) order by b.created_at desc)
               from public.booked b left join public.allowed_users a on a.email = b.booked_by), '[]'::json)
  ) else null end;
$$;
revoke all on function public.get_signals() from public, anon;
grant execute on function public.get_signals() to authenticated;
