-- Out'n'about: your own date, time and note for something saved or booked (added Nov 29, 2026).
-- Run once in Supabase > SQL Editor after plans.sql. Safe to run more than once. Additive only.
-- Shared between the two of you, like Booked: either of you can set, change or clear it.
-- The listing in events.json never changes; this is the showing you actually picked.
create table if not exists public.plan_details (
  event_id   text primary key check (char_length(event_id) between 1 and 120),
  day        date,
  time       time,
  note       text check (note is null or char_length(note) <= 140),
  updated_by text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  updated_at timestamptz not null default now()
);
alter table public.plan_details enable row level security;
revoke all on public.plan_details from anon;
grant select, insert, update, delete on public.plan_details to authenticated;
drop policy if exists "allowlist reads details" on public.plan_details;
drop policy if exists "allowlist adds details" on public.plan_details;
drop policy if exists "allowlist changes details" on public.plan_details;
drop policy if exists "allowlist clears details" on public.plan_details;
create policy "allowlist reads details" on public.plan_details for select to authenticated using (public.is_allowed());
create policy "allowlist adds details" on public.plan_details for insert to authenticated with check (public.is_allowed());
create policy "allowlist changes details" on public.plan_details for update to authenticated using (public.is_allowed()) with check (public.is_allowed());
create policy "allowlist clears details" on public.plan_details for delete to authenticated using (public.is_allowed());

-- Keep updated_by / updated_at honest on every change.
create or replace function public.touch_plan_details()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := lower(coalesce(auth.jwt() ->> 'email', ''));
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists touch_plan_details on public.plan_details;
create trigger touch_plan_details before insert or update on public.plan_details
  for each row execute function public.touch_plan_details();

-- get_plans() also says who booked each thing (first names only, never emails) and both your first
-- names, so the other person sees the booking celebration once and the text button knows who to name.
create or replace function public.get_plans()
returns json language sql stable security definer set search_path = '' as $$
  select case when public.is_allowed() then json_build_object(
    'me', (select coalesce(name, 'You') from public.allowed_users
           where email = lower(coalesce(auth.jwt() ->> 'email', ''))),
    'people', coalesce((select json_agg(a.name) from public.allowed_users a where a.name is not null), '[]'::json),
    'hearts', coalesce((select json_agg(json_build_object(
                 'id', h.event_id, 'who', coalesce(a.name, '?'),
                 'mine', h.email = lower(coalesce(auth.jwt() ->> 'email', ''))))
               from public.hearts h left join public.allowed_users a on a.email = h.email), '[]'::json),
    'booked', coalesce((select json_agg(b.event_id) from public.booked b), '[]'::json),
    'booked_by', coalesce((select json_object_agg(b.event_id, coalesce(a.name, '?'))
               from public.booked b left join public.allowed_users a on a.email = b.booked_by), '{}'::json)
  ) else null end;
$$;
revoke all on function public.get_plans() from public, anon;
grant execute on function public.get_plans() to authenticated;
