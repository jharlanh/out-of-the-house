-- Out'n'about: how filled in the other person's Taste Profile is (added Nov 30, 2026).
-- Run once in Supabase > SQL Editor, after taste.sql. Safe to run more than once. It adds one read-only
-- function and changes no table or policy.
--
-- The Taste Profile meter shows "Emily 3 of 15" with a nudge to text her. Each of you can still only read
-- your own taste rows: this function hands back the section names that are filled in, never the names,
-- lists or files inside them.

-- Small helper: the length of a JSON array, or 0 for anything else (missing, null, an object).
create or replace function public.jlen(j jsonb)
returns int language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'array' then jsonb_array_length(j) else 0 end
$$;

-- For everyone on the allowlist except you: their first name, the sections where they typed names
-- (or ticked teams), and the sections where they uploaded data. Mirrors hasTyped/hasData in app.js.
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
