-- Out'n'about: start the trip search the moment a trip is saved (Dec 2026). Run after trips.sql.
-- Safe to run more than once. Step 2 needs the token from the trip-search task's API trigger
-- (claude.ai/code/routines → "Trip requests: answer ⌖ searches" → Edit → Trigger + → API → Generate token).
-- The token can only start that one task. It's kept in Supabase Vault, never in the site or the repo.

-- 1. Let the database make web requests.
create extension if not exists pg_net with schema extensions;

-- 2. Store the token in the Vault (replace PASTE_TOKEN_HERE, keep the quotes).
do $$
begin
  if exists (select 1 from vault.secrets where name = 'trip_fire_token') then
    perform vault.update_secret((select id from vault.secrets where name = 'trip_fire_token'), 'PASTE_TOKEN_HERE');
  else
    perform vault.create_secret('PASTE_TOKEN_HERE', 'trip_fire_token', 'Starts the Out''n''about trip search task');
  end if;
end $$;

-- 3. A guard: at most 5 new trips per person per hour, so a stuck button can't start a pile of searches.
create or replace function public.trips_rate_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.trips where email = new.email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many trip searches this hour. Try again later.';
  end if;
  return new;
end $$;
revoke all on function public.trips_rate_guard() from public, anon, authenticated;
drop trigger if exists trips_rate_guard on public.trips;
create trigger trips_rate_guard before insert on public.trips for each row execute function public.trips_rate_guard();

-- 4. When a trip is saved, start the search task right away and hand it the trip's id.
create or replace function public.fire_trip_search() returns trigger
language plpgsql security definer set search_path = '' as $$
declare tok text;
begin
  select decrypted_secret into tok from vault.decrypted_secrets where name = 'trip_fire_token' limit 1;
  if tok is null or tok = 'PASTE_TOKEN_HERE' then return new; end if;
  perform net.http_post(
    url     := 'https://api.anthropic.com/v1/claude_code/routines/trig_01CHEZAq1ssUA3WXYAUozNeK/fire',
    body    := jsonb_build_object('text', 'Trip request ' || new.id::text),
    headers := jsonb_build_object('Authorization', 'Bearer ' || tok, 'anthropic-version', '2023-06-01',
                 'anthropic-beta', 'experimental-cc-routine-2026-04-01', 'Content-Type', 'application/json'));
  return new;
end $$;
revoke all on function public.fire_trip_search() from public, anon, authenticated;
drop trigger if exists trips_fire_search on public.trips;
create trigger trips_fire_search after insert on public.trips for each row execute function public.fire_trip_search();
