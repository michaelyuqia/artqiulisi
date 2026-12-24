-- Additive, once after archive-actions.sql, curation.sql and portal.sql.
-- No seed offerings, role mutations, storage policies, delivery jobs or payment actions.
begin;

-- A public selection must point to the actual live item, not the latest editable draft.
-- A new publication, revision, photo review or archive event requires fresh approval.
create view registry.buyer_sources as
select a.id asset_id, a.code, a.kind,
 concat_ws(':',v.id,a.version,coalesce(e.id,0),m.revision,coalesce((select max(id) from registry.decisions where revision_id=r.id),0),
   f.rev) token,
 jsonb_build_object(
  'image',i->>'key','role',i->>'role','en',i->>'en','zh',i->>'zh','year',i->>'year',
  'medium',r.medium,'series',a.series,'width',r.width_mm/10,'height',r.height_mm/10,'unit','cm'
 ) fields
from registry.current_shows s join registry.show_versions v on v.id=s.live_id
cross join lateral jsonb_array_elements(v.draft->'items') i
join registry.work_folders w on w.card=i->>'card'
join registry.folders f on f.card=w.card
join registry.archive_catalog a on a.id=w.asset_id
join registry.revisions r on r.asset_id=a.id and r.version=a.version
left join registry.archive_state e on e.asset_id=a.id
join registry.intake_view m on m.path=i->>'source' and m.card=w.card
where v.slot<>'dallas' and v.action='publish' and a.kind in ('O','D')
 and a.visibility='active' and a.state in ('draft','confirm','publish')
 and f.info->>'dashboardTrash' is distinct from '1'
 and m.status='accepted' and m.flag<>'reshoot' and m.revision::text=i->>'revision'
 and i->>'key' ~ '^site/[0-9a-f]{64}[.]webp$'
 and exists(select from storage.objects where bucket_id='show-images' and name=i->>'key')
 and exists(select from jsonb_array_elements(v.display->'items') j
   where j->>'key'=i->>'key' and j->>'en'=i->>'en' and j->>'zh'=i->>'zh')
 and exists(select from registry.work_history h,jsonb_array_elements(h.evidence) ev
   where h.card=w.card and h.asset_id=a.id and h.version=a.version
   and ev->>'path'=m.path and ev->>'revision'=m.revision::text);

create table registry.buyer_offers(
 id text not null, version int not null, primary key(id,version),
 asset_id uuid not null references registry.assets, token text not null, fields jsonb not null,
 retired boolean not null, actor uuid not null, created timestamptz not null default now()
);
create index buyer_reference on registry.buyer_offers(asset_id);
create view registry.buyer_latest as
select distinct on(id) * from registry.buyer_offers order by id,version desc;
create view registry.buyer_catalog as
select o.* from registry.buyer_latest o
where not o.retired and exists(select from registry.buyer_sources s
 where s.asset_id=o.asset_id and s.token=o.token and s.fields->>'image'=o.fields->>'image');

create table registry.buyer_drafts(
 buyer uuid primary key, rev integer not null default 0, project jsonb
);
create table registry.buyer_receipts(
 id uuid primary key default gen_random_uuid(), buyer uuid not null,
 contact uuid references registry.access_requests, retry_key uuid not null, unique(buyer,retry_key),
 project jsonb not null, snapshots jsonb not null, created timestamptz not null default now()
);
create index buyer_history on registry.buyer_receipts(buyer,created desc,id desc);
create index buyer_queue on registry.buyer_receipts(created desc,id desc);
create table registry.buyer_events(
 receipt uuid not null references registry.buyer_receipts, rev int not null, primary key(receipt,rev),
 actor uuid not null, at timestamptz not null default clock_timestamp(),
 op text not null, line int, status text, body text, extra jsonb not null default '{}'
);
create index buyer_line_history on registry.buyer_events(receipt,line,rev desc);
do $$
declare t text;
begin
 foreach t in array array['buyer_drafts','buyer_offers','buyer_receipts','buyer_events'] loop
  execute format('alter table registry.%I enable row level security',t);
  if t<>'buyer_drafts' then
   execute format('create trigger immutable before update or delete on registry.%I for each row execute function registry.lock_identity()',t);
  end if;
 end loop;
end$$;
revoke all on registry.buyer_drafts,registry.buyer_offers,registry.buyer_receipts,registry.buyer_events,
 registry.buyer_sources,registry.buyer_latest,registry.buyer_catalog from public,anon,authenticated;

-- A short share lock closes the check/write race, including curation withdrawal,
-- which does not acquire the archive publication advisory lock. Fail fast on contention.
create function registry.buyer_freeze() returns void language plpgsql set search_path='' as $$
begin
 lock table registry.show_versions, registry.photo_checks, registry.revisions,
 registry.archive_events, registry.decisions, registry.folders, registry.sources in share mode nowait;
exception when lock_not_available then raise exception 'Selection changing, retry';
end$$;

create function registry.buyer_selection(project jsonb,sending boolean) returns jsonb
language plpgsql set search_path='' as $$
declare item jsonb; offer jsonb; snapshots jsonb:='[]'; t int; n numeric; k text;
begin
 if jsonb_typeof(project) is distinct from 'object'
  or (project-array['kind','locale','org','city','items','saved'])<>'{}'
  or coalesce(project->>'kind','') not in ('collector','commercial')
  or coalesce(project->>'locale','') not in ('en','zh')
  or jsonb_typeof(project->'items') is distinct from 'array'
  or jsonb_typeof(coalesce(project->'saved','[]'))<>'array'
  or exists(select from jsonb_each(project) p where p.key in ('city','org') and
      (jsonb_typeof(p.value)<>'string' or length(project->>p.key)>300))
 then raise exception 'Invalid project'; end if;
 if jsonb_array_length(project->'items')>40 or jsonb_array_length(project->'saved')>200
   or (sending and jsonb_array_length(project->'items')=0) then raise exception 'Invalid item count'; end if;
 if exists(select from jsonb_array_elements(project->'saved') x where jsonb_typeof(x)<>'string')
    or exists(select from jsonb_array_elements_text(project->'saved') x
   where not exists(select from registry.buyer_catalog c where c.id=x))
 then raise exception 'Selection changed'; end if;
 for item in select value from jsonb_array_elements(project->'items') loop
  if jsonb_typeof(item)<>'object' or
    (item-array['id','version','intent','quantity','placement','notes','unit','size','wallWidth','wallHeight',
     'frame','media','territory','duration','exclusive'])<>'{}'
    or jsonb_typeof(item->'id') is distinct from 'string'
    or jsonb_typeof(item->'version') is distinct from 'number'
    or jsonb_typeof(item->'quantity') is distinct from 'number'
    or coalesce(item->>'quantity','') !~ '^[1-9][0-9]{0,8}$'
    or coalesce(item->>'intent','') not in ('physical','usage')
    or coalesce(item->>'unit','') not in ('cm','in')
    or coalesce(item->>'frame','') not in ('off','A','B','C','consult')
    or coalesce(item->>'exclusive','unsure') not in ('yes','no','unsure')
    or exists(select from jsonb_each(item) p where p.key in ('notes','media','duration','territory','placement','exclusive')
       and (jsonb_typeof(p.value)<>'string' or length(item->>p.key)>2000))
  then raise exception 'Invalid request line'; end if;
  select fields into offer from registry.buyer_catalog where id=item->>'id' and version::text=item->>'version';
  if offer is null then raise exception 'Selection changed'; end if;
  t:=(offer->>'tier')::int;
  if item->>'intent'='usage' then
   if item->>'quantity'<>'1' or offer->>'usage' is distinct from 'true' or coalesce(item->>'media','') !~ '[^[:space:]]' then raise exception 'Invalid image use'; end if;
  elsif t=1 and item->>'quantity'<>'1' then raise exception 'Invalid original quantity'; end if;
  if (t=1 or item->>'intent'='usage') and (item->>'size' is not null or item->>'frame'<>'off')
   then raise exception 'Invalid customization'; end if;
  foreach k in array array['size','wallWidth','wallHeight'] loop
   if item->>k is not null then
    if jsonb_typeof(item->k)<>'number' then raise exception 'Invalid measurement'; end if;
    n:=(item->>k)::numeric * case item->>'unit' when 'in' then 2.54 else 1 end;
    if n<=0 or (k='size' and t=3 and n>200) then raise exception 'Invalid measurement'; end if;
   end if;
  end loop;
  -- Keep the approved text and demo legend, never a historical private image URL.
  snapshots:=snapshots||jsonb_build_array((offer-'image')||jsonb_build_object('demoVersion',1,'demoFinish',
   case item->>'frame' when 'A' then 'Dark' when 'B' then 'Light wood' when 'C' then 'Warm metallic' end));
 end loop;
 return snapshots;
end$$;

-- Separate projections. Staff text is never concatenated into a buyer message.
create function registry.buyer_view(r registry.buyer_receipts, staff boolean, mode text) returns jsonb
language plpgsql stable set search_path='' as $$
declare response jsonb; rows jsonb:='[]'; s jsonb; pos int:=0; details jsonb;
 contact_id uuid; name text; addr text; coordinator text; responsible uuid;
begin
 if not staff and r.buyer is distinct from auth.uid() then raise insufficient_privilege; end if;
 for s in select value from jsonb_array_elements(r.snapshots) loop
  pos:=pos+1;
  select jsonb_build_object('line',pos,'snapshot',s,
   'status',coalesce((select case when not staff and op='note' then 'review' else status end
     from registry.buyer_events where receipt=r.id and line=pos and status is not null order by rev desc limit 1),'submitted'),
   'messages',coalesce(jsonb_agg(jsonb_build_object('by',case when op='reply' then 'buyer' else 'studio' end,
     'at',at,'text',case when mode<>'summary' then body end,'rev',rev) order by rev) filter(where op in ('reply','publish')),'[]')
  ) into details from (
   select * from registry.buyer_events where receipt=r.id and line=pos and op in ('reply','publish')
   order by rev desc limit case mode when 'summary' then 1 when 'recent' then 13 end
  ) visible;
  if mode='recent' and jsonb_array_length(details->'messages')>12 then
   details:=details||jsonb_build_object('messages',(details->'messages')-0,'older',true);
  end if;
  if staff then
   -- Resolve the exact submitted offer version, even after later retirement.
   -- Only staff receive a registry code. No title or filename matching.
   details:=details||jsonb_build_object('archive',(
    select jsonb_build_object('code',a.code,'kind',a.kind,'version',a.version,'visibility',a.visibility,
     'submittedVersion',split_part(o.token,':',2),'series',a.series)
    from registry.buyer_offers o join registry.archive_catalog a on a.id=o.asset_id
    where o.id=s->>'id' and o.version=(s->>'version')::int),'followUp',(select e.extra->>'due' from registry.buyer_events e
     where e.receipt=r.id and e.line=pos and e.op='follow' order by e.rev desc limit 1));
   if mode='summary' then
    details:=details||jsonb_build_object('review',case when exists(select from registry.buyer_events e
      where e.receipt=r.id and e.line=pos and e.op='review') then '[true]'::jsonb else '[]'::jsonb end,
     'changed',not exists(select from registry.buyer_catalog where id=s->>'id' and version::text=s->>'version'));
   else
   select details||jsonb_build_object(
    'changed',not exists(select from registry.buyer_catalog where id=s->>'id' and version::text=s->>'version'),
    'reminders',coalesce(jsonb_agg(jsonb_build_object('at',e.at,'by',a.email,'due',e.extra->>'due','text',e.body)
       order by e.rev) filter(where e.op='follow'),'[]'),
    'notes',coalesce(jsonb_agg(jsonb_build_object('at',e.at,'by',a.email,'text',e.body,'status',e.status) order by e.rev)
       filter(where e.op='note'),'[]'),
    'review',coalesce(jsonb_agg(e.extra||jsonb_build_object('at',e.at,'by',a.email,'text',e.body,'rev',e.rev) order by e.rev)
       filter(where e.op='review'),'[]')
   ) into details from registry.buyer_events e left join auth.users a on a.id=e.actor where e.receipt=r.id and e.line=pos;
   end if;
  end if;
  rows:=rows||jsonb_build_array(details);
 end loop;
 response:=jsonb_build_object('id',r.id,'created',r.created,'project',case when staff then r.project-'saved' else r.project end,'lines',rows,
  'rev',(select max(rev) from registry.buyer_events where receipt=r.id));
 if staff then
  select lower(email) into addr from auth.users where id=r.buyer and deleted_at is null and email_confirmed_at is not null;
  select coalesce((select (extra->>'contactId')::uuid from registry.buyer_events where receipt=r.id and op='link'
   order by rev desc limit 1),r.contact) into contact_id;
  select id,person into contact_id,name from registry.access_requests where id=contact_id and applicant=r.buyer
    and email=addr and state in ('approved','registered');
  -- Candidates are constrained by the verified buyer, independent of the visible contact page.
  if mode<>'summary' and contact_id is null and addr is not null then
   response:=response||jsonb_build_object('candidates',(select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb)
    from (select a.id,a.email,a.person,a.org,a.state from registry.access_requests a
     where a.applicant=r.buyer and a.email=addr and a.state in ('registered','approved')
     order by a.created desc,a.id desc limit 25) c));
  end if;
  select coalesce((e.extra->>'to')::uuid,e.actor) into responsible from registry.buyer_events e
   where e.receipt=r.id and e.op in ('claim','assign') order by e.rev desc limit 1;
  select email into coordinator from auth.users where id=responsible;
  response:=response||jsonb_build_object('contactId',contact_id,'person',name,'email',addr,'coordinator',coordinator,
    'canRespond',coalesce(responsible=auth.uid(),false));
  if mode='summary' then
   response:=response||jsonb_build_object('summary',true);
  else
   response:=response||jsonb_build_object('assignees',(
    select coalesce(jsonb_agg(jsonb_build_object('uid',o.uid,'email',u.email) order by u.email),'[]')
    from registry.portal_owner o join registry.staff a on a.user_id=o.uid join auth.users u on u.id=o.uid
    where a.active and a.role='admin' and u.deleted_at is null and u.email_confirmed_at is not null
    and (u.banned_until is null or u.banned_until<now()) and o.uid is distinct from responsible),
    'assignments',(select coalesce(jsonb_agg(jsonb_build_object('by',a.email,'to',u.email,'at',e.at,'reason',e.body) order by e.rev),'[]')
      from registry.buyer_events e left join auth.users a on a.id=e.actor
      left join auth.users u on u.id=coalesce((e.extra->>'to')::uuid,e.actor)
      where e.receipt=r.id and e.op in ('claim','assign')));
  end if;
 end if;
 return response;
end$$;
revoke all on function registry.buyer_view(registry.buyer_receipts,boolean,text) from public,anon,authenticated;

create function registry.buyer_receipt(r registry.buyer_receipts, staff boolean) returns jsonb
language plpgsql stable set search_path='' as $$
begin
 return registry.buyer_view(r,staff,'full');
end$$;

create function registry.buyer_publish(p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare old registry.buyer_offers; src registry.buyer_sources; entry jsonb;
 slug text:=p->>'id'; t int; next_version int;
begin
 perform pg_advisory_xact_lock(hashtextextended('buyer.publish',0));
 if p->'confirmed' is distinct from 'true'::jsonb or coalesce(slug,'') !~ '^[a-z0-9][a-z0-9-]{0,63}$' then raise exception 'Invalid approval'; end if;
 select * into old from registry.buyer_latest where id=slug;
 if coalesce(old.version,0)::text is distinct from p->>'version' then raise exception 'Stale version'; end if;
 next_version:=coalesce(old.version,0)+1;
 if p->>'op'='retire' then
  if old.id is null or old.retired then raise exception 'Stale version'; end if;
  insert into registry.buyer_offers(id,version,asset_id,token,fields,retired,actor)
   values(slug,next_version,old.asset_id,old.token,old.fields||jsonb_build_object('version',next_version),true,auth.uid());
  return '{"ok":true}';
 end if;
 perform registry.buyer_freeze();
 select * into src from registry.buyer_sources where code=p->>'code' and token=p->>'token' and fields->>'image'=p->>'image';
 if src.asset_id is null then raise exception 'Selection changed'; end if;
 if coalesce(p->>'source','') !~ '^[a-z0-9][a-z0-9-]{0,63}$'
  or coalesce(p->>'tier','') not in ('1','2','3') or jsonb_typeof(p->'usage') is distinct from 'boolean'
  or (p->>'termsEn') !~ '[^[:space:]]' or (p->>'termsZh') !~ '[^[:space:]]'
  or coalesce(length(trim(p->>'termsEn')),0) not between 1 and 2000
  or coalesce(length(trim(p->>'termsZh')),0) not between 1 and 2000
  or jsonb_typeof(p->'termsEn')<>'string' or jsonb_typeof(p->'termsZh')<>'string'
 then raise exception 'Invalid offering'; end if;
 t:=(p->>'tier')::int;
 if (t=3)<>(src.kind='D') or old.id is not null and
  (old.asset_id<>src.asset_id or old.fields->>'tier'<>t::text or old.fields->>'source'<>p->>'source')
  or exists(select from registry.buyer_latest o where
     (o.asset_id=src.asset_id and o.fields->>'source'<>p->>'source')
     or (o.asset_id<>src.asset_id and (o.fields->>'source'=p->>'source' or o.fields->>'source'=slug or o.id=p->>'source')))
 then raise exception 'Invalid mapping'; end if;
 -- Do not reset a composition reservation on retirement. Manual reconciliation is required.
 if t in (2,3) and exists(
   select from registry.sources x join registry.buyer_latest o on
    (t=3 and x.design_id=src.asset_id and o.asset_id=x.original_id and o.fields->>'tier'='2')
    or (t=2 and x.original_id=src.asset_id and o.asset_id=x.design_id and o.fields->>'tier'='3')
 ) then raise exception 'Composition conflict'; end if;
 if p ? 'storyEn' or p ? 'storyZh' then
  if jsonb_typeof(p->'storyEn') is distinct from 'string' or jsonb_typeof(p->'storyZh') is distinct from 'string'
   or length(p->>'storyEn')>1500 or length(p->>'storyZh')>1500
   or (p->>'storyEn') !~ '[^[:space:]]' or (p->>'storyZh') !~ '[^[:space:]]'
   then raise exception 'Invalid story'; end if;
  src.fields:=src.fields||jsonb_build_object('storyEn',trim(p->>'storyEn'),'storyZh',trim(p->>'storyZh'));
 end if;
 entry:=src.fields||jsonb_build_object('id',slug,'version',next_version,'source',p->>'source','tier',t,
   'overlay',t>1 and coalesce(p->'overlay'='true'::jsonb,false),
   'usage',p->'usage','termsEn',trim(p->>'termsEn'),'termsZh',trim(p->>'termsZh'),
   'mode',case t when 1 then 'inquiry' else 'interest' end);
 insert into registry.buyer_offers(id,version,asset_id,token,fields,retired,actor)
  values(slug,next_version,src.asset_id,src.token,entry,false,auth.uid());
 return entry;
end$$;

-- The existing qs_portal API remains available to old clients. Bound the Studio
-- contact browser independently. Only qs_buyer's authenticated owner path calls this.
create index buyer_crm_recent on registry.access_requests(created desc,id desc);
create index buyer_crm_state on registry.access_requests(state,created desc,id desc);
create index buyer_crm_actor on registry.access_requests(applicant,email,created desc,id desc)
 where state in ('approved','registered');

create function registry.buyer_contacts(p jsonb) returns jsonb
language plpgsql stable set search_path='' as $$
declare
 cursor_row registry.access_requests;
 choice text:=coalesce(p->>'state','auto');
 term text:=lower(trim(coalesce(p->>'search','')));
 brief boolean:=coalesce(p->>'scope','')='buyers';
 focus_id uuid:=(p->>'contact')::uuid;
 inquiry_id uuid:=(p->>'receipt')::uuid;
 pending_count bigint:=0; unsent bigint:=0; rooms bigint:=0;
 items jsonb;
begin
 if choice not in ('auto','all','registered','approved','pending','rejected') or length(term)>160
  or (focus_id is null)<>(inquiry_id is null) then raise exception 'Invalid contact query'; end if;
 if focus_id is not null then
  -- Recheck current link and verified account even when the local card is already open.
  if not exists(select from registry.buyer_receipts r join auth.users u on u.id=r.buyer
    join registry.access_requests a on a.applicant=r.buyer and a.email=lower(u.email)
    where r.id=inquiry_id and a.id=focus_id and a.state in ('registered','approved')
     and u.deleted_at is null and u.email_confirmed_at is not null
     and coalesce((select (e.extra->>'contactId')::uuid from registry.buyer_events e
       where e.receipt=r.id and e.op='link' order by e.rev desc limit 1),r.contact)=a.id)
  then return jsonb_build_object('rows','[]'::jsonb); end if;
  choice:='all'; term:='';
 elsif not brief then
  select count(*),count(*) filter(where a.mail is distinct from 'accepted'),
    count(*) filter(where a.project='Dallas' and a.requested='partner' and to_jsonb(a)->>'sms_state' is distinct from 'accepted')
    into pending_count,unsent,rooms from registry.access_requests a where a.state='pending' and a.requested<>'collector';
 end if;
 if choice='auto' then choice:=case when pending_count>0 then 'pending' else 'all' end; end if;
 if p->>'before' is not null then
  select * into strict cursor_row from registry.access_requests where id=(p->>'before')::uuid;
 end if;
 select coalesce(jsonb_agg(x.payload order by x.created desc,x.id desc),'[]'::jsonb) into items from (
  select a.created,a.id,
   jsonb_build_object('id',a.id,'created',a.created,'state',a.state,'email',a.email,'person',a.person,
    'requested',a.requested,'org',a.org,'project',a.project,'project_name',a.project_name,'current',s.assigned)
    || case when brief then '{}'::jsonb else jsonb_build_object('purpose',a.purpose,'proof',a.proof,
    'decision',a.decision,'phone',a.phone,'mail',a.mail,'sms_state',to_jsonb(a)->>'sms_state') end as payload
   from registry.access_requests a left join registry.studio_access s on s.member=a.applicant and s.email=a.email
   where (focus_id is null or a.id=focus_id)
    and (not brief or a.state in ('registered','approved'))
    and (choice='all' or a.state=choice)
    and (cursor_row.id is null or (a.created,a.id)<(cursor_row.created,cursor_row.id))
    and (term='' or strpos(lower(concat_ws(' ',a.person,a.email,a.org,a.project_name,a.project,a.requested,
       case when not brief then a.phone end)),term)>0)
   order by a.created desc,a.id desc limit 26
 ) x;
 return jsonb_build_object('rows',items-25,'more',jsonb_array_length(items)>25,'state',choice,
   'pending',pending_count,'unsent',unsent,'rooms',rooms);
end$$;
revoke all on function registry.buyer_contacts(jsonb) from public,anon,authenticated;

create function public.qs_buyer(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 who uuid:=auth.uid(); addr text; op text:=p->>'op'; staff boolean;
 d registry.buyer_drafts; r registry.buyer_receipts; snapshots jsonb; project jsonb:=p->'project';
 pos int; v int; contact_id uuid; retry uuid; previous text; result text; body text;
 extra jsonb:='{}'; scope text; target jsonb; current_owner uuid;
begin
 if jsonb_typeof(p) is distinct from 'object' or length(p::text)>150000 or op is null then raise exception 'Invalid input'; end if;
 if op='catalog' then
  return (select coalesce(jsonb_agg(fields order by id),'[]') from registry.buyer_catalog c
    where p->>'reference' is null or c.id=p->>'reference');
 end if;
 select lower(u.email) into addr from auth.users u join auth.sessions z on z.user_id=u.id
 where u.id=who and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
 and z.id::text=auth.jwt()->>'session_id' and (z.not_after is null or z.not_after>now());
 if addr is null or current_setting('role')='anon' then raise insufficient_privilege; end if;
 -- Studio's qs_access can activate an invitation and returns admin lists.
 -- A buyer session only needs a read-only eligibility check.
 if op='account' then
  if exists(select from registry.staff where user_id=who and active) then raise insufficient_privilege; end if;
  if exists(select from registry.studio_access where member=who and email=addr and assigned='collector')
   then return '{"collector":true}'; end if;
  if exists(select from registry.studio_access where member=who or email=addr)
    or exists(select from registry.access_requests where applicant=who and state='pending')
   then raise insufficient_privilege; end if;
  return '{"collector":false}';
 end if;
 staff:=exists(select from registry.portal_owner where uid=who) and registry.has_role(array['admin']);
 if staff then
  -- Refresh a single open case even if newer inquiries have pushed it off page one.
  if op='case' then
   select * into r from registry.buyer_receipts where id=(p->>'id')::uuid;
   if not found then raise insufficient_privilege; end if;
   return registry.buyer_receipt(r,true);
  end if;
  if op='contacts' then return registry.buyer_contacts(p); end if;
  if op='sources' then
   return jsonb_build_object('sources',(select coalesce(jsonb_agg(s.fields||jsonb_build_object('code',s.code,'kind',s.kind,'token',s.token) order by s.code),'[]') from registry.buyer_sources s),
    'offers',(select coalesce(jsonb_agg(o.fields||jsonb_build_object('code',a.code,'active',c.id is not null) order by o.id),'[]')
    from registry.buyer_latest o join registry.assets a on a.id=o.asset_id left join registry.buyer_catalog c on c.id=o.id));
  end if;
  if op in ('offer','retire') then return registry.buyer_publish(p); end if;
  if op='queue' then
   -- The extra receipt signals another page. Resolve the cursor in SQL so
   -- timestamp precision is never lost in a browser round trip.
   if p->>'before' is not null then
    select * into strict r from registry.buyer_receipts where id=(p->>'before')::uuid;
   end if;
   contact_id:=(p->>'contact')::uuid;
   return (select coalesce(jsonb_agg(registry.buyer_view(x,true,case when p->'compact'='true'::jsonb then 'summary' else 'full' end) order by (x).created desc,(x).id desc),'[]')
    from (select z as x from registry.buyer_receipts z
     where (r.id is null or (z.created,z.id)<(r.created,r.id))
     and (contact_id is null or (
      z.buyer=(select a.applicant from registry.access_requests a join auth.users u on u.id=a.applicant
       where a.id=contact_id and a.email=lower(u.email) and u.email_confirmed_at is not null
       and u.deleted_at is null and a.state in ('registered','approved'))
      and coalesce((select (e.extra->>'contactId')::uuid from registry.buyer_events e
       where e.receipt=z.id and e.op='link' order by e.rev desc limit 1),z.contact)=contact_id))
     order by z.created desc,z.id desc limit 21) page);
  end if;
  if op not in ('claim','assign','follow','link','note','review','publish') then raise insufficient_privilege; end if;
 else
  if op not in ('history','receipt','earlier','draft','mine','lookup','save','submit','reply','withdraw') or
    exists(select from registry.staff where user_id=who and active)
  then raise insufficient_privilege; end if;
  perform 1 from registry.studio_access where member=who and email=addr and assigned='collector' for share;
  if not found then raise insufficient_privilege; end if;
  if op='lookup' then
   -- Wait behind any in-flight submit on this buyer's existing draft.
   perform 1 from registry.buyer_drafts where buyer=who for share;
   return jsonb_build_object('id',(select id from registry.buyer_receipts
     where buyer=who and retry_key=(p->>'key')::uuid));
  end if;
  if op='earlier' then
   select * into r from registry.buyer_receipts where buyer=who and id=(p->>'id')::uuid;
   if not found then raise insufficient_privilege; end if;
   pos:=(p->>'line')::int;
   v:=(p->>'before')::int;
   if not exists(select from registry.buyer_events e where e.receipt=r.id and e.line=pos and e.rev=v and e.op in ('reply','publish'))
    then raise insufficient_privilege; end if;
   select coalesce(jsonb_agg(jsonb_build_object('by',case when x.op='reply' then 'buyer' else 'studio' end,
    'text',x.body,'at',x.at,'rev',x.rev) order by x.rev),'[]') into extra
    from (select * from registry.buyer_events e where e.receipt=r.id and e.line=pos and e.rev<v
     and e.op in ('reply','publish') order by e.rev desc limit 13) x;
   return jsonb_build_object('messages',case when jsonb_array_length(extra)>12 then extra-0 else extra end,
    'older',jsonb_array_length(extra)>12);
  end if;
  if op='receipt' then
   select * into r from registry.buyer_receipts where buyer=who and id=(p->>'id')::uuid;
   if not found then raise insufficient_privilege; end if;
   -- Match snapshot versions without resending a whole catalogue to refresh a message.
   return registry.buyer_view(r,false,case when p->'recent'='true'::jsonb then 'recent' else 'full' end)||jsonb_build_object('inactive',
    (select coalesce(jsonb_agg(i.num),'[]') from jsonb_array_elements(r.snapshots) with ordinality i(item,num)
     where not exists(select from registry.buyer_catalog c
      where c.id=i.item->>'id' and c.version::text=i.item->>'version')));
  end if;
  if op='draft' then
   select * into d from registry.buyer_drafts where buyer=who;
   return jsonb_build_object('rev',coalesce(d.rev,0),'project',d.project);
  end if;
  if op='history' then
   if p->>'before' is not null then
    select * into r from registry.buyer_receipts where buyer=who and id=(p->>'before')::uuid;
    if not found then raise insufficient_privilege; end if;
   end if;
   -- Limit first. A summary never loads conversations, notes or contact data.
   with page as materialized (
    select x.id,x.created,x.snapshots from registry.buyer_receipts x
    where x.buyer=who and (x.created,x.id)<(coalesce(r.created,'infinity'::timestamptz),r.id)
    order by x.created desc,x.id desc limit 13
   ), visible as (
    select * from page order by created desc,id desc limit 12
   )
   select jsonb_build_object('more',(select count(*)>12 from page),
    'rows',coalesce(jsonb_agg(jsonb_build_object('id',x.id,'created',x.created,
     'lines',(select jsonb_agg(jsonb_build_object(
      'snapshot',jsonb_build_object('en',i.item->>'en','zh',i.item->>'zh'),
      'status',coalesce((select case when e.op='note' then 'review' else e.status end
        from registry.buyer_events e where e.receipt=x.id and e.line=i.num::integer
        and e.status is not null order by e.rev desc limit 1),'submitted'))
      order by i.num) from jsonb_array_elements(x.snapshots) with ordinality i(item,num))
     ) order by x.created desc,x.id desc),'[]'::jsonb)) into extra from visible x;
   return extra;
  end if;
  -- Compatibility only for pre-07 clients. New clients never request the entire archive.
  if op='mine' then
   select * into d from registry.buyer_drafts where buyer=who;
   return jsonb_build_object('draft',jsonb_build_object('rev',coalesce(d.rev,0),'project',d.project),
    'requests',(select coalesce(jsonb_agg(registry.buyer_receipt(x,false) order by x.created desc),'[]') from registry.buyer_receipts x where x.buyer=who));
  end if;
  if op in ('save','submit') then
   insert into registry.buyer_drafts(buyer) values(who) on conflict do nothing;
   select * into strict d from registry.buyer_drafts where buyer=who for update;
   if op='submit' then
    retry:=(p->>'key')::uuid;
    if retry is null then raise exception 'Invalid retry key'; end if;
    select * into r from registry.buyer_receipts where buyer=who and retry_key=retry;
    if found then
     if r.project is distinct from project then raise exception 'Retry conflict'; end if;
     return registry.buyer_receipt(r,false);
    end if;
   end if;
   if d.rev::text is distinct from p->>'rev' then raise exception 'Stale version'; end if;
   perform pg_advisory_xact_lock_shared(hashtextextended('buyer.publish',0));
   perform registry.buyer_freeze();
   snapshots:=registry.buyer_selection(project,op='submit');
   if op='save' then
    update registry.buyer_drafts set rev=rev+1,project=p->'project' where buyer=who;
    return jsonb_build_object('rev',d.rev+1,'project',project);
   end if;
   -- Match only a single confirmed account + address pair. No implicit contact update.
   select case when count(*)=1 then min(id::text)::uuid end into contact_id from registry.access_requests
    where applicant=who and email=addr and state in ('registered','approved');
   insert into registry.buyer_receipts(buyer,contact,retry_key,project,snapshots)
     values(who,contact_id,retry,project,snapshots) returning * into r;
   insert into registry.buyer_events(receipt,rev,actor,op) values(r.id,1,who,'submit');
   update registry.buyer_drafts set rev=rev+1,project=case when jsonb_array_length(p->'project'->'saved')>0 then
     jsonb_build_object('kind',p->'project'->'kind','locale',p->'project'->'locale','city','','org','','items','[]'::jsonb,'saved',p->'project'->'saved')
    else null end where buyer=who;
   return registry.buyer_receipt(r,false);
  end if;
 end if;
 select * into r from registry.buyer_receipts x where x.id=(p->>'id')::uuid and (staff or x.buyer=who) for update;
 if not found then raise insufficient_privilege; end if;
 select max(rev) into v from registry.buyer_events where receipt=r.id;
 if v::text is distinct from p->>'rev' then raise exception 'Stale version'; end if;
 select coalesce((e.extra->>'to')::uuid,e.actor) into current_owner from registry.buyer_events e
  where e.receipt=r.id and e.op in ('claim','assign') order by e.rev desc limit 1;
 if op='claim' then
  if current_owner is not null then raise exception 'Already assigned'; end if;
 elsif op='assign' then
  -- This transfers responsibility only between existing CRM owners. No grants.
  if current_owner is distinct from who or p->'confirmed' is distinct from 'true'::jsonb then raise insufficient_privilege; end if;
  body:=trim(p->>'text');
  if jsonb_typeof(p->'text') is distinct from 'string' or body !~ '[^[:space:]]' or length(body)>500
    then raise exception 'Invalid handoff'; end if;
  perform 1 from registry.portal_owner o join registry.staff a on a.user_id=o.uid join auth.users u on u.id=o.uid
   where o.uid=(p->>'to')::uuid and o.uid<>who and a.active and a.role='admin' and u.deleted_at is null
    and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<now()) for share of o,a,u;
  if not found then raise insufficient_privilege; end if;
  extra:=jsonb_build_object('to',(p->>'to')::uuid);
 elsif op='link' then
  if not exists(select from registry.access_requests a join auth.users u on u.id=a.applicant
   where a.id=(p->>'contactId')::uuid and a.applicant=r.buyer and lower(u.email)=a.email and a.state in ('registered','approved')
     and u.deleted_at is null and u.email_confirmed_at is not null) then raise exception 'Invalid contact'; end if;
  extra:=jsonb_build_object('contactId',p->>'contactId');
 else
  pos:=(p->>'line')::int;
  if pos is null or pos<1 or pos>jsonb_array_length(r.snapshots) then raise exception 'Invalid line'; end if;
  select status into previous from registry.buyer_events where receipt=r.id and line=pos and status is not null order by rev desc limit 1;
  if previous in ('withdrawn','closed','declined') then raise exception 'Closed line'; end if;
  if op<>'withdraw' then
   body:=trim(p->>'text');
   if jsonb_typeof(p->'text') is distinct from 'string' or body !~ '[^[:space:]]' or length(body) not between 1 and 2000 then raise exception 'Invalid message'; end if;
  end if;
  if staff then
   if current_owner is distinct from who then raise exception 'Claim first'; end if;
   target:=r.project->'items'->(pos-1);
   if op='review' or (op='note' and p->>'status' is distinct from 'review') then
    perform pg_advisory_xact_lock_shared(hashtextextended('buyer.publish',0));
    perform registry.buyer_freeze();
    if not exists(select from registry.buyer_catalog c
      where c.id=target->>'id' and c.version::text=target->>'version') then raise exception 'Selection changed'; end if;
   end if;
   if op='follow' then
    if p->'done'='true'::jsonb then
     if (select e.extra->>'due' from registry.buyer_events e where e.receipt=r.id and e.line=pos and e.op='follow'
      order by e.rev desc limit 1) is null then raise exception 'No open follow-up'; end if;
    else
     if coalesce(p->>'due','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid follow-up'; end if;
     extra:=jsonb_build_object('due',(p->>'due')::date);
    end if;
   elsif op='note' then
    result:=p->>'status';
    if result is null or result not in ('review','artist','management','technical','rights')
     or (result='artist' and (r.snapshots->(pos-1)->>'tier'<>'2' or target->>'intent'='usage'))
     or (result='technical' and target->>'intent'='usage')
     or (result='rights' and target->>'intent'<>'usage') then raise exception 'Invalid routing'; end if;
   elsif op='review' then
    scope:=p->>'scope';
    if scope is null or scope not in ('artist','management','technical','rights') or previous is distinct from scope
     or coalesce(p->>'decision','') not in ('proceed','changes','decline')
     or jsonb_typeof(p->'evidence') is distinct from 'string' or (p->>'evidence') !~ '[^[:space:]]' or length(trim(p->>'evidence')) not between 1 and 500
     or coalesce(p->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or (p->>'date')::date>current_date
    then raise exception 'Invalid review'; end if;
    extra:=jsonb_build_object('scope',scope,'decision',p->>'decision','evidence',p->>'evidence','date',p->>'date');
    result:='review';
   elsif op='publish' then
    result:=p->>'status';
    if p->'confirmed' is distinct from 'true'::jsonb or result is null or result not in ('needs_info','replied','closed','declined')
      then raise exception 'Invalid response'; end if;
   end if;
  else
   result:=case op when 'withdraw' then 'withdrawn' else 'review' end;
  end if;
 end if;
 insert into registry.buyer_events(receipt,rev,actor,op,line,status,body,extra) values(r.id,v+1,who,op,pos,result,body,extra);
 return registry.buyer_view(r,staff,case when not staff and p->'recent'='true'::jsonb then 'recent' else 'full' end);
end$$;
revoke all on function registry.buyer_freeze(), registry.buyer_selection(jsonb,boolean),
 registry.buyer_receipt(registry.buyer_receipts,boolean), registry.buyer_publish(jsonb),
 public.qs_buyer(jsonb) from public,anon,authenticated;
grant execute on function public.qs_buyer(jsonb) to anon,authenticated;
commit;
