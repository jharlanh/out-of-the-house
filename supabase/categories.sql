-- WARNING (Dec 10, 2026): do NOT re-run this whole file. Its taste_progress() below is out of date: it lacks
-- the household filter, so re-running it shows every household's names on the Taste Profile meter.
-- The current version is in meter-uploads.sql. Only the taste_kind_check part here is still needed.
-- Out'n'about: new Taste Profile sections (Dec 4, 2026): Food & drink, Health & fitness, Beaches,
-- Day trips and Holidays. Dogs becomes Animals on screen but keeps its name ('dogs') underneath.
-- Paste into Supabase > SQL Editor as a new query and run it once, BEFORE merging the categories PR.
-- Safe to run more than once. It changes one rule on the taste table and one read-only function.

-- 1. Let the taste table hold rows for the five new sections. Without this, saving any of them is refused.
alter table public.taste drop constraint if exists taste_kind_check;
alter table public.taste add constraint taste_kind_check
  check (kind in ('music','movies','sports','stage','comedy','books','activities','dogs','sources',
                  'food','fitness','beaches','daytrips','holidays'));

-- 2. Teach the profile meter that the new sections are typed-only (nothing to upload), like Activities.
--    It still returns only section names, never what anyone typed.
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
            when 'food' then false
            when 'fitness' then false
            when 'beaches' then false
            when 'daytrips' then false
            when 'holidays' then false
            else public.jlen(t.profile -> 'top' -> 'items') > 0
          end), '[]'::json) as data
      from public.taste t
      where t.email = a.email and t.kind <> 'sources'
    ) p
    where a.email <> lower(coalesce(auth.jwt() ->> 'email', ''))
  ), '[]'::json) else '[]'::json end
$$;
revoke all on function public.taste_progress() from public, anon;
grant execute on function public.taste_progress() to authenticated;
