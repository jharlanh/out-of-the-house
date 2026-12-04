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
