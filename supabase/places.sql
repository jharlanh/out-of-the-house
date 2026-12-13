-- Out'n'about: Places (Dec 13, 2026). Places to go someday: restaurants, bars, bookstores and so on, no dates.
-- Paste in Supabase > SQL Editor as a new query. Safe to run before the site changes (the current site
-- ignores all of it), and safe to run more than once. Purely additive: no existing table's rows change,
-- except that household 'home' gets the 'places' switch.
--
-- What Google lets us keep: only a place's ID. Its name, photo and rating are fetched fresh when shown.
-- So these tables hold the ID plus what is yours: the type you chose, your note, your order, your stars.

-- 1. The household switch. A feature is on for a household when its name is in this list.
--    Places is switched on for Harlan and Emily's household only.
alter table public.households add column if not exists features text[] not null default '{}';
update public.households set features = array_append(features, 'places')
  where id = 'home' and not ('places' = any(features));

-- True when the signed-in person's household has that feature switched on.
create or replace function public.has_feature(f text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select f = any(h.features) from public.households h
                   where h.id = public.my_household()), false)
$$;
revoke all on function public.has_feature(text) from public, anon;
grant execute on function public.has_feature(text) to authenticated;

-- 2. The site's "which household am I in" call now also says which features are on.
--    Same body as households.sql, plus the 'features' line.
create or replace function public.my_household_info()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('id', h.id, 'name', h.name, 'city', h.city, 'key', h.feed_key,
           'features', to_json(h.features),
           'admin', coalesce((select is_admin from public.allowed_users
                              where email = lower(coalesce(auth.jwt() ->> 'email', ''))), false))
  from public.households h where h.id = public.my_household()
$$;
revoke all on function public.my_household_info() from public, anon;
grant execute on function public.my_household_info() to authenticated;

-- 3. Saved places: one row per place per household. `rank` is your drag order (lower shows first).
--    `visited_on` is set by "Been there" and cleared by "Go again".
create table if not exists public.saved_places (
  household_id text not null default public.my_household() references public.households(id),
  place_id     text not null check (char_length(place_id) between 1 and 300),
  kind         text not null default 'other'
               check (kind in ('restaurant','bar','museum','bookstore','outdoors','other')),
  note         text check (note is null or char_length(note) <= 200),
  rank         double precision not null default extract(epoch from now()),
  added_by     text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  added_at     timestamptz not null default now(),
  visited_on   date,
  primary key (household_id, place_id)
);
alter table public.saved_places enable row level security;
revoke all on public.saved_places from anon;
grant select, insert, update, delete on public.saved_places to authenticated;
drop policy if exists "household reads places"   on public.saved_places;
drop policy if exists "household adds places"    on public.saved_places;
drop policy if exists "household changes places" on public.saved_places;
drop policy if exists "household removes places" on public.saved_places;
create policy "household reads places" on public.saved_places for select to authenticated
  using (public.is_allowed() and public.has_feature('places') and household_id = public.my_household());
create policy "household adds places" on public.saved_places for insert to authenticated
  with check (public.is_allowed() and public.has_feature('places') and household_id = public.my_household()
              and added_by = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "household changes places" on public.saved_places for update to authenticated
  using (public.is_allowed() and public.has_feature('places') and household_id = public.my_household())
  with check (public.is_allowed() and public.has_feature('places') and household_id = public.my_household());
create policy "household removes places" on public.saved_places for delete to authenticated
  using (public.is_allowed() and public.has_feature('places') and household_id = public.my_household());

-- 4. Each person's own marks on a place: their heart ("I'm in") and their 1-5 stars.
--    You change only your own row; your household can see everyone's.
create table if not exists public.place_marks (
  household_id text not null default public.my_household(),
  place_id     text not null,
  email        text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  hearted      boolean not null default true,
  stars        smallint check (stars is null or stars between 1 and 5),
  updated_at   timestamptz not null default now(),
  primary key (household_id, place_id, email),
  foreign key (household_id, place_id) references public.saved_places(household_id, place_id) on delete cascade
);
alter table public.place_marks enable row level security;
revoke all on public.place_marks from anon;
grant select, insert, update, delete on public.place_marks to authenticated;
drop policy if exists "household reads marks" on public.place_marks;
drop policy if exists "add own mark"          on public.place_marks;
drop policy if exists "change own mark"       on public.place_marks;
drop policy if exists "remove own mark"       on public.place_marks;
create policy "household reads marks" on public.place_marks for select to authenticated
  using (public.is_allowed() and public.has_feature('places') and household_id = public.my_household());
create policy "add own mark" on public.place_marks for insert to authenticated
  with check (public.is_allowed() and public.has_feature('places') and household_id = public.my_household()
              and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "change own mark" on public.place_marks for update to authenticated
  using (public.is_allowed() and household_id = public.my_household()
         and email = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.is_allowed() and household_id = public.my_household()
              and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "remove own mark" on public.place_marks for delete to authenticated
  using (public.is_allowed() and household_id = public.my_household()
         and email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 5. The Places tab's one-call list: my household's places with first names only, never emails.
--    Returns null when the switch is off, so other households get nothing.
create or replace function public.get_places()
returns json language sql stable security definer set search_path = '' as $$
  select case when public.is_allowed() and public.has_feature('places') then coalesce((
    select json_agg(json_build_object(
      'id', p.place_id, 'kind', p.kind, 'note', p.note, 'rank', p.rank,
      'visited', p.visited_on, 'at', p.added_at,
      'by', coalesce((select a.name from public.allowed_users a where a.email = p.added_by), '?'),
      'mine', coalesce((select m.hearted from public.place_marks m
                        where m.household_id = p.household_id and m.place_id = p.place_id
                          and m.email = lower(coalesce(auth.jwt() ->> 'email', ''))), false),
      'stars', (select m.stars from public.place_marks m
                where m.household_id = p.household_id and m.place_id = p.place_id
                  and m.email = lower(coalesce(auth.jwt() ->> 'email', ''))),
      'who', coalesce((select json_agg(coalesce(a.name, '?'))
                       from public.place_marks m join public.allowed_users a on a.email = m.email
                       where m.household_id = p.household_id and m.place_id = p.place_id and m.hearted
                         and m.email <> lower(coalesce(auth.jwt() ->> 'email', ''))), '[]'::json),
      'their', coalesce((select json_object_agg(coalesce(a.name, '?'), m.stars)
                         from public.place_marks m join public.allowed_users a on a.email = m.email
                         where m.household_id = p.household_id and m.place_id = p.place_id
                           and m.stars is not null
                           and m.email <> lower(coalesce(auth.jwt() ->> 'email', ''))), '{}'::json)
    ) order by p.rank)
    from public.saved_places p where p.household_id = public.my_household()), '[]'::json)
  else null end
$$;
revoke all on function public.get_places() from public, anon;
grant execute on function public.get_places() to authenticated;

-- 6. The monthly counter that keeps Google at $0. One row per month per kind of request
--    ('search', 'details', 'photo'). Nobody signed in can read or change it: only the server code
--    that holds the Google key (the `places` edge function) can, through places_use() below.
create table if not exists public.places_usage (
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  kind  text not null check (kind in ('search','details','photo')),
  n     integer not null default 0,
  primary key (month, kind)
);
alter table public.places_usage enable row level security;
revoke all on public.places_usage from anon, authenticated;

-- Adds `add` requests to this month's count for that kind, but only if the total stays at or under
-- `cap`. Returns the new total, or -1 when it would go over (and then nothing is added).
-- Done in one statement, so two people searching at the same moment can't both slip past the cap.
create or replace function public.places_use(k text, add integer, cap integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  m text := to_char(now() at time zone 'America/Los_Angeles', 'YYYY-MM');
  total integer;
begin
  if add < 1 or add > 100 then return -1; end if;
  insert into public.places_usage (month, kind, n) values (m, k, 0) on conflict do nothing;
  update public.places_usage set n = n + add
    where month = m and kind = k and n + add <= cap
    returning n into total;
  return coalesce(total, -1);
end $$;
revoke all on function public.places_use(text, integer, integer) from public, anon, authenticated;
grant execute on function public.places_use(text, integer, integer) to service_role;

-- This month's counts, for the small "used this month" line (household with the switch on only).
create or replace function public.places_usage_now()
returns json language sql stable security definer set search_path = '' as $$
  select case when public.is_allowed() and public.has_feature('places') then
    coalesce((select json_object_agg(u.kind, u.n) from public.places_usage u
              where u.month = to_char(now() at time zone 'America/Los_Angeles', 'YYYY-MM')), '{}'::json)
  else null end
$$;
revoke all on function public.places_usage_now() from public, anon;
grant execute on function public.places_usage_now() to authenticated;

-- 7. Check: should return one row, home | {places}.
select id, features from public.households where 'places' = any(features);
