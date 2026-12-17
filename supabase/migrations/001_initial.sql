create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
set search_path = public, extensions;

create table restaurant_categories(id text primary key, name text not null);
create table incident_types(id text primary key, name text not null, icon text not null default '', color text);
insert into restaurant_categories select id,id from unnest(string_to_array('sushi,ramen,noodles,curry,bento,rice,grill,skewers,fried,hotpot,street,fish,pub,burger,pizza,dumpling,salad,cafe,cake,bread,ice,store,market,hotel,other',',')) id;
insert into incident_types select id,id,id from unnest(string_to_array('roach,fly,pest,rodent,parasite,poisoning,foreign,staff,cleanliness,expiration,spoilage,temperature,violation,suspension,other',',')) id;
create table restaurants(
 id uuid primary key default gen_random_uuid(), name_ja text not null, name_ko text, name_en text, brand text, branch_name text,
 category_id text not null references restaurant_categories, address text not null, prefecture text not null, city text,
 latitude double precision check(latitude between -90 and 90), longitude double precision check(longitude between -180 and 180),
 location geometry(Point,4326) generated always as (st_setsrid(st_makepoint(longitude,latitude),4326)) stored,
 location_verified boolean not null default false, hidden boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(name_ja,address), check(not location_verified or (latitude is not null and longitude is not null))
);
create index restaurants_location_idx on restaurants using gist(location);
create table incidents(
 id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references restaurants,
 title text not null, title_ko text, title_en text, description_ja text not null, description_ko text, description_en text,
 incident_date date, published_date date,
 verification_status text not null default 'pending' check(verification_status in ('government','company','media','pending','insufficient','withdrawn')),
 administrative_action text not null default 'none' check(administrative_action in ('active','ended','none')),
 action_details text, action_start_date date, action_end_date date,
 improvement_status text not null default 'unknown' check(improvement_status in ('verified','unknown')),
 improvement_details text, historic boolean not null default false,
 visibility text not null default 'private' check(visibility in ('private','public')),
 is_demo boolean not null default false check(not is_demo), last_verified_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(action_end_date is null or action_start_date is null or action_end_date>=action_start_date),
 check(improvement_status!='verified' or nullif(trim(improvement_details),'') is not null),
 check(visibility!='public' or (verification_status in ('government','company','media') and last_verified_at is not null))
);
create unique index deduplicate_incidents on incidents(restaurant_id,lower(title),coalesce(incident_date,'0001-01-01'::date));
create index incidents_vis_latest on incidents(visibility,incident_date desc,created_at desc);
create table incident_type_links(incident_id uuid references incidents on delete cascade,incident_type_id text references incident_types,primary key(incident_id,incident_type_id));
create table sources(
 id uuid primary key default gen_random_uuid(), incident_id uuid not null references incidents on delete cascade,
 source_name text not null, source_url text not null check(source_url ~ '^https://[^[:space:]]+$'),
 source_type text not null check(source_type in ('government','company','media')), published_at timestamptz, retrieved_at timestamptz not null default now(),
 unique(incident_id,source_url)
);
create table users(id uuid primary key references auth.users on delete cascade, preferences jsonb not null default '{}');
create table bookmarks(user_id uuid references auth.users on delete cascade,restaurant_id uuid references restaurants on delete cascade,primary key(user_id,restaurant_id));
create table notifications(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, payload jsonb not null, read_at timestamptz);
create table reports(
 id uuid primary key default gen_random_uuid(), user_id uuid default auth.uid() references auth.users on delete set null,
 payload jsonb not null, fingerprint text not null unique, status text not null default 'received' check(status in ('received','review','more_info','approved','rejected')),
 created_at timestamptz not null default now()
);
create table report_attachments(id uuid primary key default gen_random_uuid(),report_id uuid not null references reports on delete cascade,storage_path text not null unique);
create table correction_requests(id uuid primary key default gen_random_uuid(), payload jsonb not null,fingerprint text not null unique,status text not null default 'received',created_at timestamptz not null default now());
create table collection_sources(id text primary key, name text not null, url text not null, adapter text not null, enabled boolean not null default false, state text not null default 'unconfigured', last_success timestamptz);
create table collection_logs(id bigint generated always as identity primary key,source_id text references collection_sources, status text not null, detail text, created_at timestamptz default now());
create table collection_candidates(id uuid primary key default gen_random_uuid(),source_id text not null references collection_sources, url text not null unique,title text not null,excerpt text,status text not null default 'pending', retrieved_at timestamptz not null default now());
create table audit_logs(id bigint generated always as identity primary key, actor uuid, table_name text not null, operation text not null, before_data jsonb,after_data jsonb, created_at timestamptz not null default now());
create table intake_limits(fingerprint text not null, bucket date not null, hits int not null, primary key(fingerprint,bucket));
insert into collection_sources(id,name,url,adapter) values
 ('mhlw','厚生労働省','https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/index.html','html'),
 ('caa','消費者庁','https://www.caa.go.jp/policies/policy/consumer_safety/food_safety/','html')
 on conflict do nothing;

do $$ declare t text; begin
 foreach t in array array['restaurant_categories','incident_types','restaurants','incidents','sources','incident_type_links','users','bookmarks','notifications','reports','report_attachments','correction_requests','collection_sources','collection_logs','collection_candidates','audit_logs','intake_limits'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
grant select,insert,update on users to authenticated;
grant select on notifications,reports to authenticated;
create policy self_profile on users for all to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy self_reports on reports for select to authenticated using(user_id=auth.uid());
create policy self_notifications on notifications for select to authenticated using(user_id=auth.uid());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('report-evidence','report-evidence',false,3000000,array['image/jpeg']) on conflict(id) do nothing;
create function touch_updated() returns trigger language plpgsql as $$begin new.updated_at=now();return new;end$$;
create trigger restaurant_updated before update on restaurants for each row execute function touch_updated();
create trigger incident_updated before update on incidents for each row execute function touch_updated();

create function audit_change() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into audit_logs(actor,table_name,operation,before_data,after_data)
 values(auth.uid(),tg_table_name,tg_op,case when tg_op!='INSERT' then to_jsonb(old) end,case when tg_op!='DELETE' then to_jsonb(new) end);
 return coalesce(new,old);
end $$;
create trigger audit_incidents after insert or update or delete on incidents for each row execute function audit_change();
create trigger audit_restaurants after insert or update or delete on restaurants for each row execute function audit_change();
create trigger audit_sources after insert or update or delete on sources for each row execute function audit_change();

create function public_incidents(w float default null,s float default null,e float default null,n float default null,q text default '', places uuid[] default '{}')
returns setof jsonb language sql stable security definer set search_path=public,extensions as $$
 select jsonb_build_object(
  'id',i.id,'title',jsonb_build_array(coalesce(i.title_ko,i.title),i.title,coalesce(i.title_en,i.title)),
  'summary',jsonb_build_array(coalesce(i.description_ko,i.description_ja),i.description_ja,coalesce(i.description_en,i.description_ja)),
  'place',jsonb_build_object('id',r.id,'name',jsonb_build_array(coalesce(r.name_ko,r.name_ja),r.name_ja,coalesce(r.name_en,r.name_ja)),
    'category',r.category_id,'address',r.address,'prefecture',r.prefecture,'brand',r.brand,'branch',r.branch_name,'lat',r.latitude,'lng',r.longitude),
  'types',coalesce((select jsonb_agg(l.incident_type_id order by l.incident_type_id) from incident_type_links l where l.incident_id=i.id),'["other"]'::jsonb),
  'date',i.incident_date,'published',i.published_date,'created',i.created_at,'verified',i.last_verified_at::date,'verification',i.verification_status,
  'action',i.administrative_action,'actionDetails',i.action_details,'actionStart',i.action_start_date,'actionEnd',i.action_end_date,
  'improvement',i.improvement_status,'improvementDetails',i.improvement_details,'historic',i.historic,
  'sources',(select jsonb_agg(jsonb_build_object('name',src.source_name,'url',src.source_url) order by src.id) from sources src where src.incident_id=i.id and src.source_type=i.verification_status)
 )
 from incidents i join restaurants r on r.id=i.restaurant_id
 where i.visibility='public' and not i.is_demo and i.verification_status in ('government','company','media')
 and not r.hidden and r.location_verified and r.location is not null
 and exists(select 1 from sources src where src.incident_id=i.id and src.source_type=i.verification_status)
 and (r.id=any(places) or ((w is null or r.location && st_makeenvelope(w,s,e,n,4326))
 and (coalesce(q,'')='' or strpos(lower(concat_ws(' ',r.name_ja,r.name_ko,r.name_en,r.brand,r.branch_name,r.address,r.prefecture,r.city,i.title,i.title_ko,i.title_en)),lower(q))>0)))
 order by (r.id=any(places)) desc,i.incident_date desc nulls last,i.created_at desc,i.id
 limit 1000
$$;
revoke all on function public_incidents(float,float,float,float,text,uuid[]) from public;
grant execute on function public_incidents(float,float,float,float,text,uuid[]) to anon,authenticated,service_role;

create function reserve_intake(token text) returns boolean language plpgsql security definer set search_path=public as $$
declare total int;
begin
 insert into intake_limits values(token,current_date,1)
 on conflict(fingerprint,bucket) do update set hits=intake_limits.hits+1 returning hits into total;
 return total<=5;
end $$;
revoke all on function reserve_intake(text) from public;
grant execute on function reserve_intake(text) to service_role;

create function merge_incidents(keep_id uuid, discard_id uuid) returns void language plpgsql security invoker set search_path=public as $$
begin
 if keep_id=discard_id or not exists(select 1 from incidents a join incidents b on a.restaurant_id=b.restaurant_id where a.id=keep_id and b.id=discard_id) then raise exception 'Incident restaurant mismatch'; end if;
 perform 1 from incidents where id in (keep_id,discard_id) order by id for update;
 insert into sources(incident_id,source_name,source_url,source_type,published_at,retrieved_at)
 select keep_id,source_name,source_url,source_type,published_at,retrieved_at from sources where incident_id=discard_id on conflict do nothing;
 insert into incident_type_links select keep_id,incident_type_id from incident_type_links where incident_id=discard_id on conflict do nothing;
 update incidents set visibility='private',verification_status='withdrawn' where id=discard_id;
end $$;
revoke all on function merge_incidents(uuid,uuid) from public;
grant execute on function merge_incidents(uuid,uuid) to service_role;
