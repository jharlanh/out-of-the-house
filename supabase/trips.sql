-- Out'n'about: trip mode (added Dec 2026).
-- Run this once in Supabase > SQL Editor, after setup.sql. Safe to run more than once. Purely additive.
--
-- trips: one row per "find things to do near here" request, made from the ⌖ pill on the site.
-- Both of you see every trip (like bookings); you can only add or remove your own.
-- Location is stored at city level only (two decimals, about a kilometer).
create table if not exists public.trips (
  id          uuid primary key default gen_random_uuid(),
  email       text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  place       text not null check (char_length(place) between 1 and 120),
  lat         numeric(5,2) check (lat between -90 and 90),
  lng         numeric(5,2) check (lng between -180 and 180),
  start_day   date not null,
  end_day     date not null,
  radius_min  int  not null default 30 check (radius_min in (15, 30, 60)),
  walk        boolean not null default false,
  created_at  timestamptz not null default now(),
  check (end_day >= start_day and end_day - start_day <= 14)
);
alter table public.trips enable row level security;
revoke all on public.trips from anon;
grant select, insert, delete on public.trips to authenticated;
drop policy if exists "read trips" on public.trips;
drop policy if exists "add own trip" on public.trips;
drop policy if exists "remove own trip" on public.trips;
create policy "read trips" on public.trips for select to authenticated
  using (public.is_allowed());
create policy "add own trip" on public.trips for insert to authenticated
  with check (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "remove own trip" on public.trips for delete to authenticated
  using (public.is_allowed() and email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- trip_key: one random key, made here inside Supabase, so it is never typed or pasted anywhere.
-- Trip feeds are published to the public repo encrypted with it; only signed-in members can read the key.
create table if not exists public.trip_key (
  id int primary key default 1 check (id = 1),
  k  text not null
);
insert into public.trip_key (id, k)
  values (1, encode(extensions.gen_random_bytes(32), 'base64'))
  on conflict (id) do nothing;
alter table public.trip_key enable row level security;
revoke all on public.trip_key from anon;
grant select on public.trip_key to authenticated;
drop policy if exists "read trip key" on public.trip_key;
create policy "read trip key" on public.trip_key for select to authenticated
  using (public.is_allowed());
