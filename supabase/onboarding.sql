-- Onboarding redesign (Dec 4, 2026): the pilot dashboard also counts whether the "ideal day off" box was
-- filled in during the walkthrough. Yes or no only, never the text. Safe to run more than once.
-- It replaces public.pilot_usage() with the same function plus one 'dayoff' field (households.sql has the same copy).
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
