create schema if not exists gs;
revoke all on schema gs from public,anon,authenticated;
create table gs.groups(id uuid primary key default gen_random_uuid(),owner uuid not null references auth.users on delete cascade,title text not null check(length(title) between 1 and 70),kind text not null check(kind in ('local','invite')),token uuid unique default gen_random_uuid(),created timestamptz default now(),until_at timestamptz);
create table gs.members(gid uuid references gs.groups on delete cascade,uid uuid references auth.users on delete cascade,label text not null check(length(label) between 1 and 70),phone text not null check(phone ~ '^[+][1-9][0-9]{7,14}$'),consented timestamptz default now(),primary key(gid,uid),unique(gid,phone));
create table gs.exports(id uuid primary key,uid uuid references auth.users on delete cascade,gid uuid references gs.groups on delete cascade,ts timestamptz default now(),paid boolean not null,keys text[] not null);
create index exports_usage on gs.exports(uid,ts);
create table gs.payments(ref text primary key,gid uuid references gs.groups,uid uuid references auth.users,ts timestamptz default now());
create table gs.admins(uid uuid primary key references auth.users on delete cascade);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')) on conflict do nothing;
insert into public.user_roles(user_id,role) values(new.id,'member');
return new;
end $$;
create function public.gs_api(op text,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=gs,pg_catalog as $$
declare u uuid:=auth.uid(); g groups%rowtype; k text[]; n int; d timestamptz:=date_trunc('day',now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos'; paid_now boolean; rid uuid; result jsonb;
begin
if u is null then raise exception 'Please sign in';end if;
perform pg_advisory_xact_lock(hashtextextended(u::text,0));
select coalesce(sum(cardinality(keys)),0) into n from exports where uid=u and ts>=d and not paid;
if op='home' then
return jsonb_build_object('left',greatest(10-n,0),'reset',d+interval '24 hours',
'groups',coalesce((select jsonb_agg(to_jsonb(a) order by a.created desc) from (select b.id,b.title,b.token,b.created,b.kind,b.until_at,(select count(*) from members where gid=b.id) as size from groups b where owner=u)a),'[]'::jsonb),
'history',coalesce((select jsonb_agg(a) from (select title,ts,paid,cardinality(keys) as size from exports join groups on gid=groups.id where uid=u order by ts desc limit 60)a),'[]'::jsonb),
'previous',coalesce((select jsonb_agg(distinct v) from exports cross join lateral unnest(keys) as v where uid=u),'[]'::jsonb),
'admin',case when exists(select from admins where uid=u) then jsonb_build_object('groups',(select count(*) from groups),'exports',(select count(*) from exports),'revenue',900*(select count(*) from payments)) end);
elsif op='create' then
if (select count(*) from groups where owner=u)>=100 then raise exception 'Group limit reached';end if;
insert into groups(owner,title,kind) values(u,btrim(p->>'title'),p->>'kind') returning * into g;return to_jsonb(g.id);
elsif op in ('invite','join','leave') then
select * into strict g from groups where token=(p->>'token')::uuid and kind='invite';
if op='join' then
if (p->>'consent') is distinct from 'true' then raise exception 'Consent required';end if;
insert into members(gid,uid,label,phone) values(g.id,u,btrim(p->>'label'),p->>'phone') on conflict(gid,uid) do update set label=excluded.label,phone=excluded.phone,consented=now();
elsif op='leave' then delete from members where gid=g.id and uid=u;end if;
return jsonb_build_object('title',g.title,'joined',exists(select from members where gid=g.id and uid=u));
end if;
select * into strict g from groups where id=(p->>'gid')::uuid and owner=u for update;
if op='list' and g.kind='invite' then
return coalesce((select jsonb_agg(jsonb_build_object('name',label,'id',uid,'last',right(phone,4),'hash',encode(extensions.digest(u::text||phone,'sha256'),'hex')) order by label) from members where gid=g.id),'[]'::jsonb);
elsif op='export' then
rid:=(p->>'request')::uuid;
if g.kind='invite' then
select array_agg(encode(extensions.digest(u::text||phone,'sha256'),'hex')),jsonb_agg(jsonb_build_object('id',uid,'phone',phone,'name',label)) into k,result from members where gid=g.id and uid::text in(select jsonb_array_elements_text(p->'ids'));
else
select array_agg(distinct x) into k from jsonb_array_elements_text(p->'ids') x where x ~ '^[0-9a-f]{64}$';result:='[]';
end if;
if k is null or cardinality(k)<>jsonb_array_length(p->'ids') or cardinality(k)>5000 then raise exception 'Refresh the group and check your selection';end if;
paid_now:=coalesce(g.until_at>now(),false);
if not exists(select from exports where id=rid and uid=u and gid=g.id and keys @> k and k @> keys) then
if not paid_now and n+cardinality(k)>10 then raise exception 'Daily allowance exceeded. Refresh your group.';end if;
insert into exports(id,uid,gid,paid,keys) values(rid,u,g.id,paid_now,k);
end if;return result;
end if;raise exception 'Unsupported operation';
end $$;
revoke all on function public.gs_api(text,jsonb) from public,anon;
grant execute on function public.gs_api(text,jsonb) to authenticated;
create function public.gs_payment(g uuid,buyer uuid,reference text) returns void language plpgsql security definer set search_path=gs,pg_catalog as $$
begin
perform from groups where id=g and owner=buyer for update;
if not found then raise exception 'Invalid group';end if;
insert into payments(ref,gid,uid) values(reference,g,buyer) on conflict do nothing;
if found then update groups set until_at=greatest(now(),until_at)+interval '168 hours' where id=g;end if;
end $$;
revoke all on function public.gs_payment(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.gs_payment(uuid,uuid,text) to service_role;
