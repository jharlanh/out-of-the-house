\set ON_ERROR_STOP 1
insert into households(id,name,city) values('sb','Sister','sb') on conflict do nothing;
insert into allowed_users(email,name,household_id) values('s@x.com','Sis','sb') on conflict do nothing;
update allowed_users set is_admin=true where email='h@x.com';
insert into taste(email,kind,profile) values('h@x.com','music','{"likes":["Pinback"]}'),('e@x.com','music','{"likes":["Depeche Mode"]}') on conflict do nothing;
-- as sister
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"s@x.com"}',true);
insert into hearts(event_id) values('sb1'); insert into booked(event_id) values('a'); insert into plan_details(event_id,note) values('a','sis note'); insert into visits default values;
insert into taste(kind,profile) values('music','{"likes":["Khruangbin"]}');
select 'SIS sees hearts', count(*) from hearts; select 'SIS booked', string_agg(household_id||':'||event_id,',') from booked;
select 'SIS details', string_agg(note,',') from plan_details; select 'SIS trips', count(*) from trips; select 'SIS tripkey', count(*) from trip_key; select 'SIS shortlist', count(*) from shortlist;
select 'SIS taste', count(*) from taste; select 'SIS plans', get_plans(); select 'SIS signals', get_signals(); select 'SIS progress', taste_progress(); select 'SIS pilot', pilot_usage(); select 'SIS hh', my_household_info()->>'id';
select 'SIS hidden', count(*) from hidden;
commit;
-- as Emily
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"e@x.com"}',true);
select 'EM hearts', string_agg(event_id,',') from hearts; select 'EM booked', string_agg(household_id||':'||event_id,',') from booked; select 'EM details', string_agg(note,',') from plan_details;
select 'EM trips', count(*) from trips; select 'EM tripkey', count(*) from trip_key; select 'EM progress', taste_progress(); select 'EM plans', get_plans(); select 'EM pilot', pilot_usage();
commit;
-- as Harlan (admin)
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"h@x.com"}',true);
select 'H pilot', pilot_usage(); select 'H visits read?', has_table_privilege('visits','select');
commit;
-- stranger signed up
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"z@x.com"}',true);
select 'Z hearts', count(*) from hearts; select 'Z plans', get_plans(); select 'Z hh', my_household_info();
commit;

-- ===== Hard checks (Dec 10, 2026). Anything below that fails stops the run with an error. =====
-- Every function that lists people or plans must still filter by household (categories.sql once dropped it).
do $$ declare f text; begin
  foreach f in array array['taste_progress','get_plans','get_signals'] loop
    if pg_get_functiondef(('public.'||f)::regproc) not like '%my_household()%' then
      raise exception 'LEAK: % lost its household filter', f; end if;
  end loop; end $$;
-- As the sister: she sees only her own heart, no LA trips, no shortlist, and nobody else on her meter.
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"s@x.com"}',true);
do $$ begin
  if (select count(*) from public.hearts) <> 1 then raise exception 'LEAK: sister sees other hearts'; end if;
  if (select count(*) from public.trips) <> 0 then raise exception 'LEAK: sister sees LA trips'; end if;
  if (select count(*) from public.shortlist) <> 0 then raise exception 'LEAK: sister sees shortlist'; end if;
  if json_array_length(public.taste_progress()) <> 0 then raise exception 'LEAK: sister''s meter shows other households'; end if;
  if public.get_plans()::text ~ 'Harlan|Emily' then raise exception 'LEAK: sister''s plans name LA people'; end if;
end $$;
-- She can't file a trip under the LA household.
do $$ begin
  begin
    insert into public.trips(place,start_day,end_day,household_id) values('X',current_date,current_date,'home');
    raise exception 'LEAK: sister filed a trip in household home';
  exception when insufficient_privilege then null; end;
end $$;
commit;
-- As Emily: the sister is not on her meter.
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"e@x.com"}',true);
do $$ begin
  if public.taste_progress()::text like '%Sis%' then raise exception 'LEAK: Emily''s meter shows the sister'; end if;
end $$;
commit;
-- As Harlan: the retired shortlist can't be written any more.
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"h@x.com"}',true);
do $$ begin
  begin
    insert into public.shortlist(event_id) values('zz');
    raise exception 'shortlist is still writable';
  exception when insufficient_privilege then null; end;
end $$;
commit;

-- ===== Places (Dec 13, 2026): only a household with the 'places' switch, and the counter is server-only. =====
-- As Harlan: save a place, heart and rate it.
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"h@x.com"}',true);
insert into public.saved_places(place_id,kind,rank) values('gp1','restaurant',1);
insert into public.place_marks(place_id,hearted,stars) values('gp1',true,4);
do $$ begin
  if (public.my_household_info()->'features')::text not like '%places%' then raise exception 'PLACES: home household lost its switch'; end if;
  if json_array_length(public.get_places()) <> 1 then raise exception 'PLACES: Harlan cannot see his saved place'; end if;
  if (public.get_places()->0->>'stars')::int <> 4 or not (public.get_places()->0->>'mine')::boolean then raise exception 'PLACES: own heart or stars missing'; end if;
end $$;
commit;
-- As Emily (same household): she sees it with Harlan's heart, can add her own stars, can't change his.
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"e@x.com"}',true);
insert into public.place_marks(place_id,hearted,stars) values('gp1',true,5);
update public.place_marks set stars=1 where email='h@x.com';
do $$ begin
  if public.get_places()->0->'who'->>0 <> 'Harlan' then raise exception 'PLACES: Emily should see Harlan''s heart'; end if;
  if (public.get_places()->0->'their'->>'Harlan')::int <> 4 then raise exception 'LEAK: Emily changed Harlan''s stars'; end if;
  begin
    perform public.places_use('search',1,900);
    raise exception 'LEAK: a signed-in person can move the Google counter';
  exception when insufficient_privilege then null; end;
end $$;
commit;
-- As the sister (switch off): nothing to see, nothing to add, not even under her own household.
begin; set local role authenticated; select set_config('request.jwt.claims','{"email":"s@x.com"}',true);
do $$ begin
  if public.has_feature('places') then raise exception 'LEAK: sister has the places switch'; end if;
  if public.get_places() is not null then raise exception 'LEAK: sister gets a places list'; end if;
  if (select count(*) from public.saved_places) <> 0 or (select count(*) from public.place_marks) <> 0 then raise exception 'LEAK: sister sees LA places'; end if;
  begin
    insert into public.saved_places(place_id,kind) values('gp2','bar');
    raise exception 'LEAK: sister saved a place without the switch';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.saved_places(place_id,kind,household_id) values('gp3','bar','home');
    raise exception 'LEAK: sister saved a place into household home';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.places_usage;
    raise exception 'LEAK: sister can read the counter table';
  exception when insufficient_privilege then null; end;
end $$;
commit;
-- The server role counts, and stops at the cap.
begin; set local role service_role;
do $$ begin
  if public.places_use('search',1,2) <> 1 or public.places_use('search',1,2) <> 2 then raise exception 'PLACES: counter does not count'; end if;
  if public.places_use('search',1,2) <> -1 then raise exception 'PLACES: counter went past the cap'; end if;
end $$;
commit;
