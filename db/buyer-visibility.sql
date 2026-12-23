-- 09. Review-only migration after 08. Never expose intermediate 08 grants on first install.
-- No backfill, uploads, automatic approvals, customer writes, changes to roles or public curation.
begin;
set local lock_timeout='3s';
do $$begin
 if to_regprocedure('storage.allow_only_operation(text)') is null
  or not exists(select from storage.buckets where id='show-images' and not public)
  or not (select relrowsecurity from pg_class where oid='storage.objects'::regclass)
 then raise exception 'Private storage prerequisites missing'; end if;
end$$;

-- A private display object can exist without a public exhibition. Only a separately staged,
-- unmodified WebP matching registered front evidence is eligible. The original stays private.
-- Existing public display choices retain their independent website audience.
create view registry.buyer_private_sources as
select a.id asset_id,a.code,a.kind,
 concat_ws(':','private',a.version,coalesce(e.id,0),m.revision,
   coalesce((select max(id) from registry.decisions where revision_id=r.id),0),f.rev,h.event_id,
   o.id,o.version) token,
 jsonb_build_object('image',o.name,'role','cover','en',r.title_en,'zh',r.title_zh,
  'year',coalesce(r.year_from::text,''),'medium',r.medium,'series',a.series,
  'width',r.width_mm/10,'height',r.height_mm/10,'unit','cm') fields
from registry.archive_catalog a
join registry.revisions r on r.asset_id=a.id and r.version=a.version
join registry.work_history h on h.asset_id=a.id and h.version=a.version
join registry.folders f on f.card=h.card
join registry.intake_view m on m.card=h.card
join storage.objects o on o.bucket_id='show-images'
 and o.name='buyer/'||substring(m.path from '[0-9a-f]{64}[.]webp$')
left join registry.archive_state e on e.asset_id=a.id
where a.visibility='active' and a.kind in ('O','D') and a.state in ('draft','confirm','publish')
 and f.info->>'dashboardTrash' is distinct from '1' and m.status='accepted'
 and m.flag<>'reshoot' and m.shot='front' and m.path ~ '/[0-9a-f]{64}[.]webp$'
 and nullif(btrim(r.title_en),'') is not null and nullif(btrim(r.title_zh),'') is not null
 and o.version is not null and o.id is not null
 and exists(select from jsonb_array_elements(h.evidence) ev
    where ev->>'path'=m.path and ev->>'revision'=m.revision::text)
 and exists(select from storage.buckets where id=o.bucket_id and not public);
revoke all on registry.buyer_private_sources from public,anon,authenticated;

-- Keep the 08 public-source logic intact. Existing dependencies stay on that view.
alter view registry.buyer_sources rename to buyer_site_sources;
create view registry.buyer_sources as
 select * from registry.buyer_site_sources
 union all select * from registry.buyer_private_sources;
revoke all on registry.buyer_sources from public,anon,authenticated;

create table registry.buyer_visibility(
 seq bigint generated always as identity primary key,
 offer text not null, version integer not null, decision text not null
 check(decision in ('approve','open','hide')), actor uuid not null,
 decided timestamptz not null default clock_timestamp(),
 foreign key(offer,version) references registry.buyer_offers(id,version)
);
create index buyer_visibility_path on registry.buyer_visibility(offer,version,seq desc);
alter table registry.buyer_visibility enable row level security;
create trigger immutable before update or delete on registry.buyer_visibility
 for each row execute function registry.lock_identity();
create view registry.buyer_control as
 select o.*,coalesce(v.seq,0)::text stamp,coalesce(v.decision,'pending') decision,
  (not o.retired and exists(select from registry.buyer_sources s
    where s.asset_id=o.asset_id and s.token=o.token and s.fields->>'image'=o.fields->>'image')) eligible
 from registry.buyer_latest o left join lateral
 (select seq,decision from registry.buyer_visibility where offer=o.id and version=o.version
  order by seq desc limit 1) v on true;
revoke all on registry.buyer_visibility,registry.buyer_control from public,anon,authenticated;
create or replace view registry.buyer_catalog as
 select id,version,asset_id,token,fields,retired,actor,created from registry.buyer_control
 where eligible and decision='open';

create function registry.buyer_audience() returns text
language sql stable security definer set search_path='' as $$
 select case
  when exists(select from registry.portal_owner where uid=u.id) and registry.has_role(array['admin']) then 'owner'
  when not exists(select from registry.staff where user_id=u.id and active)
    and exists(select from registry.studio_access where member=u.id and email=lower(u.email) and assigned='collector')
   then 'collector' end
 from auth.users u join auth.sessions z on z.user_id=u.id
 where current_setting('role')='authenticated' and u.id=auth.uid()
  and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
  and z.id::text=auth.jwt()->>'session_id' and (z.not_after is null or z.not_after>now())
$$;
revoke all on function registry.buyer_audience() from public,anon,authenticated;
create function registry.buyer_download(k text) returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce(registry.buyer_audience()='collector' and k ~ '^buyer/[0-9a-f]{64}[.]webp$'
 and exists(select from registry.buyer_catalog where fields->>'image'=k),false)
$$;
revoke all on function registry.buyer_download(text) from public,anon;
grant execute on function registry.buyer_download(text) to authenticated;
-- Only authenticated downloads, never list/sign/transform. Existing show_display
-- accepts site/ and dallas/ only. Admin reads continue under show_admin.
create policy buyer_display_read on storage.objects for select to authenticated
 using(case when bucket_id='show-images' and name like 'buyer/%' and
 storage.allow_only_operation('storage.object.get_authenticated')
 then registry.buyer_download(name) else false end);

-- Keep the public function OID. Copy its exact reviewed body to the private schema
-- before wrapping it. No legacy entry point remains callable by the browser.
do $$declare definition text;
begin
 definition:=pg_get_functiondef('public.qs_buyer(jsonb)'::regprocedure);
 if (select encode(sha256(convert_to(prosrc,'UTF8')),'hex') from pg_proc
      where oid='public.qs_buyer(jsonb)'::regprocedure) is distinct from '2f92d897dce85b0fa813cca9a04a43d6b9a4d1974a6984cd65ea4223b29ce294'
 or position('FUNCTION public.qs_buyer(' in definition)=0 or position('registry.buyer_publish(p)' in definition)=0
 then raise exception 'Expected reviewed 08 function'; end if;
 execute replace(definition,'FUNCTION public.qs_buyer(','FUNCTION registry.buyer_previous(');
end$$;
revoke all on function registry.buyer_previous(jsonb) from public,anon,authenticated;

create or replace function public.qs_buyer(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare op text:=p->>'op'; audience text:=registry.buyer_audience(); x registry.buyer_control;
 data jsonb; cmd text:=p->>'decision'; expected jsonb;
begin
 if jsonb_typeof(p) is distinct from 'object' or length(p::text)>150000 or op is null then raise exception 'Invalid input'; end if;
 if op='catalog' then
  if audience is null then raise insufficient_privilege; end if;
  return registry.buyer_previous(p);
 end if;
 if op='sources' then
  if audience is distinct from 'owner' then raise insufficient_privilege; end if;
  data:=registry.buyer_previous(p);
  return data||jsonb_build_object('controls',true,'offers',(
   select coalesce(jsonb_agg(o.fields||jsonb_build_object('code',a.code,'active',o.eligible and o.decision='open',
     'eligible',o.eligible,'stamp',o.stamp,'decision',o.decision,'retired',o.retired,
     'archiveVersion',split_part(o.token,':',2)) order by o.id),'[]')
   from registry.buyer_control o join registry.assets a on a.id=o.asset_id));
 end if;
 if op='visibility' then
  if audience is distinct from 'owner' then raise insufficient_privilege; end if;
  if p->'confirmed' is distinct from 'true'::jsonb or cmd is null or cmd not in ('approve','open','hide')
  then raise exception 'Confirm visibility'; end if;
  perform pg_advisory_xact_lock(hashtextextended('buyer.publish',0));
  perform registry.buyer_freeze();
  select * into x from registry.buyer_control where id=p->>'id';
  if not found or x.retired or x.version::text is distinct from p->>'version' or x.stamp is distinct from p->>'stamp'
    then raise exception 'Stale version'; end if;
  if cmd='hide' then
   -- A work may have separate T1/T2 routes. Hide every open route in one transaction.
   select jsonb_object_agg(id,jsonb_build_array(version,stamp)) into expected
    from registry.buyer_control where asset_id=x.asset_id and decision='open' and not retired;
   if x.decision<>'open' or expected is distinct from p->'paths' then raise exception 'Stale version';end if;
   insert into registry.buyer_visibility(offer,version,decision,actor)
    select id,version,'hide',auth.uid() from registry.buyer_control
     where asset_id=x.asset_id and decision='open' and not retired;
  else
   if not x.eligible or (cmd='approve' and x.decision<>'pending')
    or (cmd='open' and x.decision not in ('approve','hide'))
    then raise exception 'Selection changed or approval required';end if;
   if cmd='open' and exists(select from registry.buyer_catalog
      where fields->>'image'=x.fields->>'image' and asset_id<>x.asset_id)
    then raise exception 'Image already in another work';end if;
   insert into registry.buyer_visibility(offer,version,decision,actor) values(x.id,x.version,cmd,auth.uid());
  end if;
  return jsonb_build_object('ok',true,'decision',cmd);
 end if;
 return registry.buyer_previous(p);
end$$;
revoke all on function public.qs_buyer(jsonb) from public,anon;
grant execute on function public.qs_buyer(jsonb) to authenticated;
commit;
