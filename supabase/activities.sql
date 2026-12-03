-- Out'n'about: the Activities section of the Taste Profile (added Dec 3, 2026).
-- Paste into Supabase > SQL Editor as a new query and run it once, BEFORE merging the Activities PR.
-- Safe to run more than once. It changes one rule on the taste table and one read-only function.

-- 1. Let the taste table hold a row for the new section, "activities". Today it only accepts the
--    other sections, so saving Activities would be refused (and take the rest of that save with it).
alter table public.taste drop constraint if exists taste_kind_check;
alter table public.taste add constraint taste_kind_check
  check (kind in ('music','movies','sports','stage','comedy','books','activities','dogs','sources'));

-- 2. Teach the "Emily 3 of 15" meter that Activities counts when either list ("Love doing" or
--    "Want to try") has something you typed yourself. It still returns only section names, never the lists.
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
  ), '[]'::json) else '[]'::json end
$$;
revoke all on function public.taste_progress() from public, anon;
grant execute on function public.taste_progress() to authenticated;
