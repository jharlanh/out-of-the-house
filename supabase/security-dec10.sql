-- Out'n'about: security fixes from the Dec 8, 2026 review. Run by Harlan Dec 10, 2026 (10:39 PM PT).
-- Safe to run more than once. The Taste Profile meter fix from the same review lives in meter-uploads.sql,
-- which re-creates taste_progress() WITH the household line (categories.sql had dropped it).
-- RULE: any SQL that re-creates taste_progress(), get_plans(), get_signals() or pilot_usage() must keep
-- its household filter. tests/db/run.sh fails if one goes missing.

-- 1. Saving a trip: it must belong to your own household.
drop policy if exists "add own trip" on public.trips;
create policy "add own trip" on public.trips for insert to authenticated
  with check (public.is_allowed()
              and email = lower(coalesce(auth.jwt() ->> 'email', ''))
              and household_id = public.my_household());

-- 2. Retire the old shared "shortlist" (from before per-person hearts; the site no longer uses it).
--    The copy-into-hearts hook could forge who saved a heart and delete every household's hearts on an event.
--    The empty table stays because the keep-awake workflow still pings it.
drop trigger if exists mirror_shortlist on public.shortlist;
drop function if exists public.mirror_shortlist();
revoke insert, delete on public.shortlist from authenticated;
