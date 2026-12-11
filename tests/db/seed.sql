-- Two LA people (Harlan, Emily) with a heart, booking, plan note, trip and old shortlist row. Run before households.sql.
insert into allowed_users(email,name) values('h@x.com','Harlan'),('e@x.com','Emily') on conflict do nothing;
insert into hearts(event_id,email) values('a','h@x.com'),('b','e@x.com') on conflict do nothing;
insert into booked(event_id,booked_by) values('a','h@x.com') on conflict do nothing;
insert into plan_details(event_id,note) values('a','home note') on conflict do nothing;
insert into trips(email,place,start_day,end_day) values('h@x.com','Ojai',current_date,current_date+1);
insert into shortlist(event_id,saved_by) values('a','h@x.com') on conflict do nothing;
