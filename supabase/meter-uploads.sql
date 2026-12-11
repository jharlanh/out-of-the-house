-- Out'n'about: the profile meter counts uploads in the six newer sections (Dec 10, 2026).
-- Food & drink, Activities, Health & fitness, Beaches, Day trips and Holidays now take a list upload,
-- so the meter should notice one there, the same as it does for Stage or Animals.
-- Paste into Supabase > SQL Editor as a new query and run it once. Safe to run more than once.
-- Run it AFTER the security fix from Dec 10 if that one is still waiting: this version keeps its household line.
-- RULE: any SQL that re-creates taste_progress() must keep "and a.household_id = public.my_household()".

-- 1. Rebuild the meter's read-only function. The only change: the six newer sections no longer say
--    "nothing to upload"; an uploaded list there now counts. It still returns only section names,
--    never what anyone typed, and only for people in your own household.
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
            else public.jlen(t.profile -> 'top' -> 'items') > 0
          end), '[]'::json) as data
      from public.taste t
      where t.email = a.email and t.kind <> 'sources'
    ) p
    where a.email <> lower(coalesce(auth.jwt() ->> 'email', ''))
      and a.household_id = public.my_household()
  ), '[]'::json) else '[]'::json end
$$;

-- 2. Keep the meter callable only by signed-in people (same permissions as before).
revoke all on function public.taste_progress() from public, anon;
grant execute on function public.taste_progress() to authenticated;

-- 3. Check: true means the meter still stays inside each household.
select pg_get_functiondef('public.taste_progress'::regproc) like '%my_household()%' as meter_filters_by_household;
