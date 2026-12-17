-- Run against a disposable migrated test database. Fixtures are rolled back.
begin;
insert into restaurants(id,name_ja,category_id,address,prefecture,latitude,longitude,location_verified)
values ('10000000-0000-4000-8000-000000000001','Test venue','ramen','Test-only address','東京都',35.7,139.7,true),
       ('10000000-0000-4000-8000-000000000002','Unverified location','cafe','Fixture only','東京都',35.6,139.6,false);
insert into incidents(id,restaurant_id,title,description_ja,visibility,verification_status,last_verified_at)
values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Approved test fixture','Fixture','public','government',now()),
       ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Private fixture','Fixture','private','pending',null),
       ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','Unverified location fixture','Fixture','public','government',now()),
       ('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','Unsourced fixture','Fixture','public','government',now()),
       ('20000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','Duplicate private fixture','Fixture','private','pending',null);
insert into sources(incident_id,source_name,source_url,source_type)
values ('20000000-0000-4000-8000-000000000001','Approved fixture','https://example.invalid/verified','government'),
       ('20000000-0000-4000-8000-000000000003','Unlocated fixture','https://example.invalid/location','government'),
       ('20000000-0000-4000-8000-000000000005','Duplicate fixture','https://example.invalid/duplicate','government');
insert into incident_type_links values('20000000-0000-4000-8000-000000000005','foreign');
set local role anon;
do $$
begin
 if (select count(*) from public_incidents(139,35,140,36))<>1 then raise exception 'Public eligibility check failed'; end if;
 if (select count(*) from public_incidents(130,31,132,32))<>0 then raise exception 'Spatial filter failed'; end if;
 if (select count(*) from public_incidents(q:='not present'))<>0 then raise exception 'Search constraint failed'; end if;
 if (select count(*) from public_incidents(130,31,132,32,'',array['10000000-0000-4000-8000-000000000001'::uuid]))<>1 then raise exception 'Direct detail lookup failed'; end if;
 if has_table_privilege('anon','reports','SELECT') or has_table_privilege('authenticated','sources','INSERT') then raise exception 'Private table privilege missing'; end if;
end $$;
reset role;
select merge_incidents('20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000005');
do $$
begin
 if (select count(*) from sources where incident_id='20000000-0000-4000-8000-000000000001')<>2 then raise exception 'Merge failed'; end if;
 if (select count(*) from incident_type_links where incident_id='20000000-0000-4000-8000-000000000001')<>1 then raise exception 'Merge lost issue type'; end if;
 for retry in 1..5 loop
  if not reserve_intake('fixture') then raise exception 'Limit activated too early'; end if;
 end loop;
 if reserve_intake('fixture') then raise exception 'Intake limit was not applied'; end if;
end $$;
rollback;
