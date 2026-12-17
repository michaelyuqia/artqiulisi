begin;
insert into storage.buckets(id,name,public,file_size_limit) values('viewing','viewing',false,50000000);
create table registry.room_editions(digest text primary key check(digest ~ '^[0-9a-f]{64}$'),parts int not null check(parts between 1 and 60),created timestamptz default now(),live boolean default false);
create unique index one_live_edition on registry.room_editions(live) where live;
create table registry.room_keys(request uuid primary key references registry.access_requests,expires timestamptz not null);
alter table registry.room_editions enable row level security;
alter table registry.room_keys enable row level security;
revoke all on registry.room_editions,registry.room_keys from public,anon,authenticated;
create function public.qs_room(p jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare own boolean:=exists(select from registry.portal_owner where uid=auth.uid()) and registry.has_role(array['admin']);
 op text:=coalesce(p->>'op','read'); d text:=p->>'digest'; n int; k uuid;
begin
 perform 1 from auth.users u join auth.sessions s on s.user_id=u.id where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
 and (s.not_after is null or s.not_after>now()) and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<now());
 if not found then raise insufficient_privilege;end if;
 if not own then
 if op<>'read' then raise insufficient_privilege;end if;
 if not exists(select from registry.room_keys g join registry.access_requests a on a.id=g.request
 join registry.studio_access x on x.member=a.applicant and x.email=a.email and x.assigned='collector'
 join auth.users u on u.id=x.member and lower(u.email)=x.email
 where a.applicant=auth.uid() and a.project='Dallas' and a.requested='partner' and a.state='approved' and g.expires>now() and a.reviewed>=x.changed)
 then return '{}';end if;
 elsif op in ('allow','revoke') then
 select id into strict k from registry.access_requests where id=(p->>'id')::uuid and project='Dallas' and requested='partner' and state='approved';
 insert into registry.room_keys values(k,case when op='allow' then now()+interval '30 days' else now() end) on conflict(request) do update set expires=excluded.expires;
 elsif op='release' then
 n:=(p->>'parts')::int;
 if n is null or n not between 1 and 60 or exists(select from generate_series(0,n-1) i where not exists(select from storage.objects where bucket_id='viewing' and name=d||'/'||i||'.bin')) then raise exception 'incomplete';end if;
 update registry.room_editions set live=false where live;
 insert into registry.room_editions(digest,parts,live) values(d,n,true) on conflict(digest) do update set live=true;
 elsif op='pause' then update registry.room_editions set live=false where live;
 elsif op<>'read' then raise insufficient_privilege;end if;
 if op<>'read' then insert into registry.audit(actor,action) values(auth.uid(),'viewing:'||op||':'||coalesce(k::text,d,''));end if;
 return jsonb_build_object('owner',own,'live',(select to_jsonb(e) from registry.room_editions e where live),
 'history',case when own then (select jsonb_agg(e order by created desc) from registry.room_editions e) end,
 'keys',case when own then (select jsonb_object_agg(request,expires) from registry.room_keys) end);
end$$;
revoke all on function public.qs_room(jsonb) from public,anon;
grant execute on function public.qs_room(jsonb) to authenticated;
create policy viewing_add on storage.objects for insert to authenticated with check(bucket_id='viewing' and name ~ '^[0-9a-f]{64}/[0-9]{1,2}[.]bin$' and (select public.qs_room()->>'owner')='true');
create policy viewing_get on storage.objects for select to authenticated using(bucket_id='viewing' and ((select public.qs_room()->>'owner')='true' or (split_part(name,'/',1)=(select public.qs_room()->'live'->>'digest') and split_part(name,'/',2) ~ '^[0-9]{1,2}[.]bin$' and substring(name from '/([0-9]{1,2})[.]bin$')::int<(select (public.qs_room()->'live'->>'parts')::int))));
commit;
