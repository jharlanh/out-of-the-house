-- Out'n'about: households (Dec 3, 2026). Checked against the live rules Dec 3 (they match the repo).
-- Paste in Supabase > SQL Editor as a new query. Safe to run before the site changes:
-- the current site keeps working exactly as today. Safe to run more than once.
--
-- Why: until now everyone on the guest list (allowed_users) was treated as one couple. A household
-- is the group that sees each other's hearts, bookings, plan notes and trips. Harlan and Emily become
-- household 'home' first, so nothing changes for them. Taste and hides stay per person, as today.

-- 1. Households. The feed key encrypts that household's private feed file in the public repo.
create table if not exists public.households (
  id         text primary key check (id ~ '^[a-z0-9-]{2,30}$'),
  name       text not null check (char_length(name) between 1 and 60),
  city       text not null default 'la' check (city ~ '^[a-z0-9-]{2,20}$'),
  feed_key   text not null default encode(extensions.gen_random_bytes(32), 'base64'),
  created_at timestamptz not null default now()
);
alter table public.households enable row level security;
revoke all on public.households from anon, authenticated;

-- 2. Each person belongs to one household; is_admin marks who can see the pilot panel (counts only).
alter table public.allowed_users add column if not exists household_id text references public.households(id);
alter table public.allowed_users add column if not exists is_admin boolean not null default false;

-- 3. Harlan and Emily: household 'home' in LA. It reuses the existing trip key, so trip feeds
--    already published keep opening. Everyone already on the list joins it.
insert into public.households (id, name, city, feed_key)
  select 'home', 'Home', 'la', k from public.trip_key where id = 1
  on conflict (id) do nothing;
insert into public.households (id, name, city) values ('home', 'Home', 'la') on conflict (id) do nothing;
update public.allowed_users set household_id = 'home' where household_id is null;

-- 4. Helpers. my_household(): the signed-in person's household, or null if they're not on the list.
create or replace function public.my_household()
returns text language sql stable security definer set search_path = '' as $$
  select household_id from public.allowed_users
  where email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;
revoke all on function public.my_household() from public, anon;
grant execute on function public.my_household() to authenticated;

-- True when that email is in the same household as me.
create or replace function public.in_my_household(e text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.allowed_users
                 where email = lower(e) and household_id is not null
                   and household_id = public.my_household())
$$;
revoke all on function public.in_my_household(text) from public, anon;
grant execute on function public.in_my_household(text) to authenticated;

-- 5. My household's name, city and feed key (only mine; nobody can list the others).
create or replace function public.my_household_info()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('id', h.id, 'name', h.name, 'city', h.city, 'key', h.feed_key,
           'admin', coalesce((select is_admin from public.allowed_users
                              where email = lower(coalesce(auth.jwt() ->> 'email', ''))), false))
  from public.households h where h.id = public.my_household()
$$;
revoke all on function public.my_household_info() from public, anon;
grant execute on function public.my_household_info() to authenticated;

-- 6. Hearts: you still add and remove only your own, but you only SEE your household's.
drop policy if exists "allowlist reads hearts" on public.hearts;
drop policy if exists "household reads hearts" on public.hearts;
create policy "household reads hearts" on public.hearts for select to authenticated
  using (public.is_allowed() and public.in_my_household(email));

-- 7. Booked, plan notes and trips belong to a household. Existing rows go to 'home'.
alter table public.booked       add column if not exists household_id text references public.households(id);
alter table public.plan_details add column if not exists household_id text references public.households(id);
alter table public.trips        add column if not exists household_id text references public.households(id);
update public.booked       set household_id = 'home' where household_id is null;
update public.plan_details set household_id = 'home' where household_id is null;
update public.trips        set household_id = 'home' where household_id is null;
alter table public.booked       alter column household_id set default public.my_household();
alter table public.plan_details alter column household_id set default public.my_household();
alter table public.trips        alter column household_id set default public.my_household();
alter table public.booked       alter column household_id set not null;
alter table public.plan_details alter column household_id set not null;
alter table public.trips        alter column household_id set not null;

-- Two households can book the same event, so the key becomes (household, event).
alter table public.booked drop constraint if exists booked_pkey;
alter table public.booked add primary key (household_id, event_id);
alter table public.plan_details drop constraint if exists plan_details_pkey;
alter table public.plan_details add primary key (household_id, event_id);

drop policy if exists "allowlist reads booked" on public.booked;
drop policy if exists "allowlist books" on public.booked;
drop policy if exists "allowlist unbooks" on public.booked;
drop policy if exists "allowlist fills booking snapshot" on public.booked;
drop policy if exists "household reads booked" on public.booked;
drop policy if exists "household books" on public.booked;
drop policy if exists "household unbooks" on public.booked;
drop policy if exists "household fills booking snapshot" on public.booked;
create policy "household reads booked" on public.booked for select to authenticated
  using (public.is_allowed() and household_id = public.my_household());
create policy "household books" on public.booked for insert to authenticated
  with check (public.is_allowed() and household_id = public.my_household());
create policy "household unbooks" on public.booked for delete to authenticated
  using (public.is_allowed() and household_id = public.my_household());
create policy "household fills booking snapshot" on public.booked for update to authenticated
  using (public.is_allowed() and household_id = public.my_household())
  with check (public.is_allowed() and household_id = public.my_household());

drop policy if exists "allowlist reads details" on public.plan_details;
drop policy if exists "allowlist adds details" on public.plan_details;
drop policy if exists "allowlist changes details" on public.plan_details;
drop policy if exists "allowlist clears details" on public.plan_details;
drop policy if exists "household reads details" on public.plan_details;
drop policy if exists "household adds details" on public.plan_details;
drop policy if exists "household changes details" on public.plan_details;
drop policy if exists "household clears details" on public.plan_details;
create policy "household reads details" on public.plan_details for select to authenticated
  using (public.is_allowed() and household_id = public.my_household());
create policy "household adds details" on public.plan_details for insert to authenticated
  with check (public.is_allowed() and household_id = public.my_household());
create policy "household changes details" on public.plan_details for update to authenticated
  using (public.is_allowed() and household_id = public.my_household())
  with check (public.is_allowed() and household_id = public.my_household());
create policy "household clears details" on public.plan_details for delete to authenticated
  using (public.is_allowed() and household_id = public.my_household());

drop policy if exists "read trips" on public.trips;
drop policy if exists "household reads trips" on public.trips;
create policy "household reads trips" on public.trips for select to authenticated
  using (public.is_allowed() and household_id = public.my_household());

-- 8. The old single trip key: only household 'home' can read it now (its feeds use the same key).
drop policy if exists "read trip key" on public.trip_key;
create policy "read trip key" on public.trip_key for select to authenticated
  using (public.is_allowed() and public.my_household() = 'home');

-- 8b. The old shared `shortlist` table (from before per-person hearts) can still be read by anyone on
--     the list, and it copies into hearts. Only household 'home' may use it now.
drop policy if exists "allowlist reads"   on public.shortlist;
drop policy if exists "allowlist adds"    on public.shortlist;
drop policy if exists "allowlist removes" on public.shortlist;
create policy "allowlist reads"   on public.shortlist for select to authenticated
  using (public.is_allowed() and public.my_household() = 'home');
create policy "allowlist adds"    on public.shortlist for insert to authenticated
  with check (public.is_allowed() and public.my_household() = 'home');
create policy "allowlist removes" on public.shortlist for delete to authenticated
  using (public.is_allowed() and public.my_household() = 'home');

-- 9. The page's one-call summary, now limited to my household (first names only, never emails).
create or replace function public.get_plans()
returns json language sql stable security definer set search_path = '' as $$
  with me as (select public.my_household() as hh)
  select case when public.is_allowed() then json_build_object(
    'me', (select coalesce(name, 'You') from public.allowed_users
           where email = lower(coalesce(auth.jwt() ->> 'email', ''))),
    'people', coalesce((select json_agg(a.name) from public.allowed_users a, me
                        where a.name is not null and a.household_id = me.hh), '[]'::json),
    'hearts', coalesce((select json_agg(json_build_object(
                 'id', h.event_id, 'who', coalesce(a.name, '?'),
                 'mine', h.email = lower(coalesce(auth.jwt() ->> 'email', ''))))
               from public.hearts h join public.allowed_users a on a.email = h.email, me
               where a.household_id = me.hh), '[]'::json),
    'booked', coalesce((select json_agg(b.event_id) from public.booked b, me where b.household_id = me.hh), '[]'::json),
    'booked_by', coalesce((select json_object_agg(b.event_id, coalesce(a.name, '?'))
               from public.booked b left join public.allowed_users a on a.email = b.booked_by, me
               where b.household_id = me.hh), '{}'::json)
  ) else null end;
$$;

create or replace function public.get_signals()
returns json language sql stable security definer set search_path = '' as $$
  with me as (select public.my_household() as hh)
  select case when public.is_allowed() then json_build_object(
    'hearts', coalesce((select json_agg(json_build_object(
                 'id', h.event_id, 'who', coalesce(a.name, '?'),
                 'mine', h.email = lower(coalesce(auth.jwt() ->> 'email', '')),
                 'title', h.title, 'cat', h.cat, 'names', h.names, 'genre', h.genre,
                 'day', h.event_day, 'at', h.created_at) order by h.created_at desc)
               from public.hearts h join public.allowed_users a on a.email = h.email, me
               where a.household_id = me.hh), '[]'::json),
    'booked', coalesce((select json_agg(json_build_object(
                 'id', b.event_id, 'by', coalesce(a.name, '?'),
                 'title', b.title, 'cat', b.cat, 'names', b.names, 'genre', b.genre,
                 'day', b.event_day, 'at', b.created_at) order by b.created_at desc)
               from public.booked b left join public.allowed_users a on a.email = b.booked_by, me
               where b.household_id = me.hh), '[]'::json)
  ) else null end;
$$;

-- 10. taste_progress (the "Emily 3 of 15" meter): only people in my household.
--     Same body as activities.sql, plus the household filter on the last line.
create or replace function public.taste_progress()
returns json language sql stable security definer set search_path = '' as $$
  select case when public.is_allowed() then coalesce((
    select json_agg(json_build_object('name', a.name, 'typed', p.typed, 'data', p.data))
    from public.allowed_users a
    cross join lateral (
      select
        coalesce(json_agg(t.kind) filter (where
          case when t.kind = 'sports' then public.jlen(t.profile -> 'teams') > 0
               else exists (select 1 from jsonb_array_elements_text(
                        case when jsonb_typeof(t.profile -> 'likes') = 'array' then t.profile -> 'likes' else '[]'::jsonb end) e
                      where coalesce(t.profile -> 'from' ->> lower(e), '') <> 'guess')
                    or (t.kind = 'activities' and exists (select 1 from jsonb_array_elements_text(
                        case when jsonb_typeof(t.profile -> 'tries') = 'array' then t.profile -> 'tries' else '[]'::jsonb end) e
                      where coalesce(t.profile -> 'from' ->> lower(e), '') <> 'guess'))
                    or (t.kind = 'movies' and coalesce(btrim(t.profile -> 'typed' ->> 'favorites'), '') <> '')
          end), '[]'::json) as typed,
        coalesce(json_agg(t.kind) filter (where
          case t.kind
            when 'music'  then public.jlen(t.profile -> 'spotify' -> 'top') > 0
                            or public.jlen(t.profile -> 'spotify' -> 'liked') > 0
                            or jsonb_typeof(t.profile -> 'spotify' -> 'live') = 'object'
            when 'movies' then public.jlen(t.profile -> 'directors') > 0
            when 'activities' then false
            else public.jlen(t.profile -> 'top' -> 'items') > 0
          end), '[]'::json) as data
      from public.taste t
      where t.email = a.email and t.kind <> 'sources'
    ) p
    where a.email <> lower(coalesce(auth.jwt() ->> 'email', ''))
      and a.household_id = public.my_household()
  ), '[]'::json) else '[]'::json end
$$;

-- 11. Pilot usage: which days each person opened the site (one row per person per day, nothing else).
create table if not exists public.visits (
  email text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  day   date not null default ((now() at time zone 'America/Los_Angeles')::date),
  primary key (email, day)
);
alter table public.visits enable row level security;
revoke all on public.visits from anon;
grant insert on public.visits to authenticated;
drop policy if exists "log own visit" on public.visits;
create policy "log own visit" on public.visits for insert to authenticated
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Which source a hearted or booked pick came from, so the pilot panel can count hearts per source.
alter table public.hearts add column if not exists src text check (src is null or char_length(src) <= 60);
alter table public.booked add column if not exists src text check (src is null or char_length(src) <= 60);
-- And whether a hearted pick was one of the top picks at the time (do the top picks really win?).
alter table public.hearts add column if not exists top boolean;
grant update (src, top) on public.hearts to authenticated;
grant update (src) on public.booked to authenticated;

-- 12. The pilot panel, for admins only: per household and per week, COUNTS only. Never titles,
--     event ids, names of what was hearted, or taste contents.
create or replace function public.pilot_usage()
returns json language sql stable security definer set search_path = '' as $$
  select case when coalesce((select is_admin from public.allowed_users
                             where email = lower(coalesce(auth.jwt() ->> 'email', ''))), false)
  then coalesce((select json_agg(json_build_object(
      'id', hh.id, 'household', hh.name, 'city', hh.city,
      'people', (select count(*) from public.allowed_users a where a.household_id = hh.id),
      'weeks', (select coalesce(json_agg(w order by w->>'week' desc), '[]'::json) from (
          select json_build_object(
            'week', wk,
            'days_opened', (select count(distinct v.day) from public.visits v join public.allowed_users a on a.email = v.email
                            where a.household_id = hh.id and date_trunc('week', v.day) = wk),
            'hearts', (select count(*) from public.hearts h join public.allowed_users a on a.email = h.email
                       where a.household_id = hh.id and date_trunc('week', h.created_at) = wk),
            'booked', (select count(*) from public.booked b where b.household_id = hh.id and date_trunc('week', b.created_at) = wk),
            'hides',  (select count(*) from public.hidden x join public.allowed_users a on a.email = x.email
                       where a.household_id = hh.id and date_trunc('week', x.created_at) = wk)) as w
          from generate_series(date_trunc('week', now()) - interval '5 weeks', date_trunc('week', now()), interval '1 week') wk) s),
      'taste_sections', (select count(*) from public.taste t join public.allowed_users a on a.email = t.email
                         where a.household_id = hh.id and t.kind <> 'sources'),
      -- Walkthrough: finished, or how far they got (step numbers only, never what they typed).
      'onboard', (select json_build_object('done', coalesce(bool_or(t.profile ? 'onboarded'), false),
                         'step',  max(case when t.profile ->> 'wz_step'  ~ '^[0-9]{1,2}$' then (t.profile ->> 'wz_step')::int end),
                         'steps', max(case when t.profile ->> 'wz_steps' ~ '^[0-9]{1,2}$' then (t.profile ->> 'wz_steps')::int end),
                         -- Whether the ideal-day-off box was filled in: yes or no, never the text (Dec 4, 2026).
                         'dayoff', coalesce(bool_or(char_length(btrim(coalesce(t.profile ->> 'dayoff', ''))) > 0), false))
                  from public.taste t join public.allowed_users a on a.email = t.email
                  where a.household_id = hh.id and t.kind = 'activities'),
      -- Time to first heart: their first day on the site, and the day of their first heart.
      'first_visit', (select min(v.day) from public.visits v join public.allowed_users a on a.email = v.email where a.household_id = hh.id),
      'first_heart', (select min((h.created_at at time zone 'America/Los_Angeles')::date) from public.hearts h
                      join public.allowed_users a on a.email = h.email where a.household_id = hh.id),
      -- Do the top picks win? Hearts in the last 2 weeks, and how many of those were top picks.
      'hearts_2w', (select count(*) from public.hearts h join public.allowed_users a on a.email = h.email
                    where a.household_id = hh.id and h.created_at > now() - interval '14 days'),
      'hearts_top_2w', (select count(*) from public.hearts h join public.allowed_users a on a.email = h.email
                        where a.household_id = hh.id and h.created_at > now() - interval '14 days' and h.top),
      'hearts_by_source', (select coalesce(json_object_agg(src, n), '{}'::json) from (
          select coalesce(h.src, 'unknown') as src, count(*) as n
          from public.hearts h join public.allowed_users a on a.email = h.email
          where a.household_id = hh.id group by 1) s)
    )) from public.households hh), '[]'::json)
  else null end
$$;
revoke all on function public.pilot_usage() from public, anon;
grant execute on function public.pilot_usage() to authenticated;

-- 13. Make Harlan the pilot admin (the only one who can open the pilot dashboard). Matched by first name,
--     so no email has to be typed here.
update public.allowed_users set is_admin = true where name = 'Harlan';
