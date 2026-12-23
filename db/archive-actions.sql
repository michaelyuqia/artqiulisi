-- Apply once after archive-numbers, claims, preview-details and curation.
begin;
create table registry.archive_events(
 id bigint generated always as identity primary key,
 asset_id uuid references registry.assets, card text not null references registry.folders,
 path text, operation text not null, series text, state text not null,
 actor uuid not null, entered timestamptz not null default now()
);
alter table registry.archive_events enable row level security;
create index archive_by_work on registry.archive_events(asset_id,id desc) where path is null;
create index archive_by_path on registry.archive_events(path,id desc) where path is not null;
create trigger immutable before update or delete on registry.archive_events for each row execute function registry.lock_identity();
create view registry.archive_state as
 select distinct on(asset_id) asset_id,series,state,id from registry.archive_events where path is null and asset_id is not null order by asset_id,id desc;
create view registry.removed_media as
 select * from (select distinct on(path) path,card,state,id from registry.archive_events where path is not null order by path,id desc) x where state='trash';
revoke all on registry.archive_events,registry.archive_state,registry.removed_media from public,anon,authenticated;

-- Keep the original view's row type for existing functions.
create or replace view registry.intake_view as
 select o.name as path,o.user_metadata->>'original_name' as original_name,
 coalesce(c.credit,o.user_metadata->>'credit') as credit,coalesce(c.card,case when split_part(o.name,'/',3)<>'' then 'My uploads' else o.user_metadata->>'card' end,'') as card,
 coalesce(c.shot,o.user_metadata->>'shot','other') as shot,coalesce(c.status,'pending') as status,
 c.note,coalesce(c.id,0) as revision,c.label,coalesce(c.flag,'none') as flag,o.created_at as uploaded,
 o.metadata->>'size' as bytes, d.source_note, coalesce(d.turns,0) as turns,
 f.info->>'description' as description, f.info->>'title' as work_title, f.info->>'specs' as specs
 from storage.objects o left join lateral (select * from registry.photo_checks where path=o.name order by id desc limit 1) c on true
 left join registry.preview_details d on d.path=o.name
 left join registry.folders f on f.card=coalesce(c.card,o.user_metadata->>'card')
 where o.bucket_id='archive-private'
 and not exists(select from registry.removed_media t where t.path=o.name);

create view registry.archive_catalog as
 select a.id,a.code,a.kind,coalesce(x.series,s.code) series,r.title_en,r.title_zh,r.version,
 coalesce(d.action,'draft') state,coalesce(x.state,'active') visibility
 from registry.assets a join registry.series s on s.id=a.series_id
 left join registry.archive_state x on x.asset_id=a.id
 left join lateral (select id,title_en,title_zh,version from registry.revisions where asset_id=a.id order by version desc limit 1) r on true
 left join lateral (select action from registry.decisions where revision_id=r.id order by id desc limit 1) d on true;
revoke all on registry.archive_catalog from public,anon,authenticated;
create or replace function public.qs_works(p_query text,p_kind text,p_offset int)
returns table(code text,kind text,series text,title_en text,title_zh text,version int,state text)
language sql stable security definer set search_path='' as $$
 select a.code,a.kind,a.series,a.title_en,a.title_zh,a.version,a.state from registry.archive_catalog a
 where (select registry.has_role(array['admin','archivist'])) and a.visibility='active' and (p_kind='' or a.kind=p_kind)
 and strpos(lower(concat_ws(' ',a.code,a.series,a.title_en,a.title_zh)),lower(p_query))>0
 order by a.code limit 41 offset greatest(p_offset,0);
$$;
create function public.qs_archive_rows(p_query text,p_kind text,p_offset int,p_state text)
returns setof jsonb language sql stable security definer set search_path='' as $$
 select (to_jsonb(a)-'id')||jsonb_build_object('card',src.card,'cover',cover.pic,'rev',src.rev)
 from registry.archive_catalog a
 left join lateral (select w.card,f.rev from registry.work_folders w join registry.folders f using(card)
 where w.asset_id=a.id order by w.primary_source desc,w.card limit 1) src on true
 left join lateral (select jsonb_build_object('path',i.path,'bytes',i.bytes,'turns',i.turns) pic
 from registry.work_folders w join registry.intake_view i using(card)
 where w.asset_id=a.id and i.status='accepted' and i.flag<>'reshoot' and i.path ~* '[.](jpe?g|webp|png)$'
 order by (i.shot='front') desc,(i.flag='pick') desc,w.primary_source desc,i.path limit 1) cover on true
 where (select registry.has_role(array['admin','archivist'])) and a.visibility=p_state
 and (p_state='active' or (select registry.has_role(array['admin'])))
 and (p_kind='' or a.kind=p_kind) and strpos(lower(concat_ws(' ',a.code,a.series,a.title_en,a.title_zh)),lower(p_query))>0
 order by a.code limit 41 offset greatest(p_offset,0);
$$;
create or replace function public.qs_archive_index() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not coalesce(registry.has_role(array['admin','archivist']),false) then raise insufficient_privilege; end if;
 return (select coalesce(jsonb_object_agg(n.card,jsonb_build_object('number',lpad(n.serial::text,greatest(6,length(n.serial::text)),'0'),
 'code',case when x.state is null or x.state='active' then a.code end,'reserved',a.code,'primary',w.primary_source)),'{}'::jsonb)
 from registry.folder_numbers n left join registry.work_folders w using(card) left join registry.assets a on a.id=w.asset_id
 left join registry.archive_state x on x.asset_id=a.id);
end$$;

-- Keep all existing verification, evidence, duplicate and version checks.
alter function public.qs_registration(text,text,jsonb) set schema registry;
revoke all on function registry.qs_registration(text,text,jsonb) from public,anon,authenticated;
create function public.qs_registration(p_card text,p_action text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r jsonb; a registry.archive_catalog;
begin
 if not coalesce(registry.has_role(array['admin','archivist']),false) then raise insufficient_privilege; end if;
 if p_action<>'inspect' then
  if not coalesce(registry.has_role(array['admin']),false) then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended('studio.registration',0));
  if exists(select from registry.archive_catalog c where c.visibility<>'active' and
    (c.id=(select asset_id from registry.work_folders where card=p_card)
    or (p_action in ('link','create') and c.code=upper(trim(p_input->>'target'))))) then raise exception 'Inactive registration'; end if;
 end if;
 r:=registry.qs_registration(p_card,p_action,p_input);
 if p_action<>'inspect' then return r; end if;
 select * into a from registry.archive_catalog where code=r->>'code';
 return r||jsonb_build_object('officialSeries',a.series,'visibility',a.visibility,'removed',
 case when registry.has_role(array['admin']) then coalesce((select jsonb_agg(t.path order by t.id desc) from registry.removed_media t where t.card=p_card),'[]') end);
end$$;

create function public.qs_archive_action(p jsonb) returns text language plpgsql security definer set search_path='' as $$
declare k text:=p->>'card'; op text:=p->>'op'; file_path text:=p->>'path'; r jsonb;
 a registry.archive_catalog; next_state text; prefix text; m registry.intake_view;
begin
 if not coalesce(registry.has_role(array['admin']),false) then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtextextended('studio.registration',0));
 if op in ('remove_media','restore_media') then
  perform pg_advisory_xact_lock(hashtextextended(file_path,0));
 end if;
 r:=registry.qs_registration(k,'inspect','{}');
 if r->>'token' is distinct from p->>'token' or p->>'confirmed' is distinct from 'true' then raise exception 'Stale review'; end if;
 select * into a from registry.archive_catalog where code=r->>'code';
 if op in ('undo','delete','remove_media') and exists(
  select from registry.current_shows c join registry.show_versions v on v.id=c.live_id
  cross join lateral jsonb_array_elements(v.draft->'items') i join registry.work_folders w on w.card=i->>'card'
  where (op='remove_media' and i->>'source'=file_path) or (op<>'remove_media' and w.asset_id=a.id)
 ) then raise exception 'Live display'; end if;
 if op in ('remove_media','restore_media') then
  if op='remove_media' then
   select * into strict m from registry.intake_view where path=file_path and card=k;
   if m.revision::text is distinct from p->>'revision' then raise exception 'Stale review'; end if;
   if a.visibility='active' and exists(select from registry.work_history h,jsonb_array_elements(h.evidence) e
    where h.asset_id=a.id and e->>'path'=file_path) then raise exception 'Undo registration first'; end if;
   next_state:='trash';
  else
   if not exists(select from registry.removed_media where card=k and path=file_path) then raise exception 'Stale review'; end if;
   next_state:='visible';
  end if;
  update registry.folders set rev=rev+1,modified=now(),editor=auth.uid() where card=k;
 else
  if a.id is null or file_path is not null then raise exception 'Unknown work'; end if;
  prefix:=a.series;
  if op='series' and a.visibility<>'trash' then
   prefix:=upper(trim(p->>'series'));
   if prefix is null or prefix !~ '^QS-[A-Z]{2,16}$' or prefix=a.series then raise exception 'Invalid series'; end if;
   next_state:=a.visibility;
  elsif op='undo' and a.visibility='active' then next_state:='withdrawn';
  elsif op='delete' and a.visibility<>'trash' then next_state:='trash';
  elsif op='restore' and a.visibility='trash' then next_state:='withdrawn';
  elsif op='verify' and a.visibility='withdrawn' then
   if jsonb_array_length(r->'files')=0 then raise exception 'Restore evidence first'; end if;
   -- Capture replacement evidence and metadata using the original verification checks.
   perform registry.qs_registration(k,'revise',jsonb_build_object('token',r->>'token',
    'confirmed',true,'reason','Reverified after withdrawal'));
   next_state:='active';
  else raise exception 'Invalid transition'; end if;
  update registry.folders set rev=rev+1,modified=now(),editor=auth.uid()
    where card in (select card from registry.work_folders where asset_id=a.id);
 end if;
 insert into registry.archive_events(asset_id,card,path,operation,series,state,actor) values(a.id,k,file_path,op,prefix,next_state,auth.uid());
 insert into registry.audit(actor,action) values(auth.uid(),'archive.'||op||':'||k);
 return next_state;
end$$;

create function registry.guard_archive() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='photo_checks' then
  perform pg_advisory_xact_lock(hashtextextended(new.path,0));
  if exists(select from registry.removed_media where path=new.path) then raise exception 'Removed media'; end if;
 elsif new.action='publish' then
  perform pg_advisory_xact_lock(hashtextextended('studio.registration',0));
  if exists(select from jsonb_array_elements(new.draft->'items') i
    join registry.work_folders w on w.card=i->>'card'
    left join registry.archive_state x on x.asset_id=w.asset_id
    left join registry.removed_media t on t.path=i->>'source'
    where x.state<>'active' or t.path is not null) then raise exception 'Inactive registration'; end if;
 end if;
 return new;
end$$;
create trigger guard_archive before insert on registry.photo_checks for each row execute function registry.guard_archive();
create trigger guard_archive before insert on registry.show_versions for each row execute function registry.guard_archive();
revoke all on function registry.guard_archive(),public.qs_registration(text,text,jsonb),public.qs_archive_rows(text,text,int,text),public.qs_archive_action(jsonb) from public,anon;
grant execute on function public.qs_registration(text,text,jsonb),public.qs_archive_rows(text,text,int,text),public.qs_archive_action(jsonb) to authenticated;
-- Submitted items leave only the admin submissions list. Retain the source
-- record, photographer history, photos, registration and publication state.
create function public.qs_submission_bin(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item registry.submissions; op text:=p->>'op'; last_event registry.archive_events;
begin
 if not coalesce(registry.has_role(array['admin']),false) then raise insufficient_privilege; end if;
 if op='list' then
  return (select coalesce(jsonb_object_agg(card,jsonb_build_object('event',id::text,'removed',operation='hide_submission')),'{}')
   from (select distinct on(card) card,id,operation from registry.archive_events
    where operation in ('hide_submission','restore_submission') order by card,id desc) x);
 end if;
 if op is null or op not in ('hide_submission','restore_submission') or p->>'confirmed' is distinct from 'true'
 then raise exception 'Invalid action'; end if;
 select * into strict item from registry.submissions where id=(p->>'id')::uuid and card=p->>'card' for update;
 select * into last_event from registry.archive_events where card=item.card
  and operation in ('hide_submission','restore_submission') order by id desc limit 1;
 if item.rev::text is distinct from p->>'rev' or coalesce(last_event.id,0)::text is distinct from p->>'previous'
  or (op='hide_submission')=coalesce(last_event.operation='hide_submission',false)
 then raise exception 'Stale submission'; end if;
 insert into registry.archive_events(card,operation,state,actor)
 values(item.card,op,case when op='hide_submission' then 'trash' else 'visible' end,auth.uid());
 insert into registry.audit(actor,action) values(auth.uid(),op||':'||item.card);
 return jsonb_build_object('removed',op='hide_submission');
end$$;
revoke all on function public.qs_submission_bin(jsonb) from public,anon;
grant execute on function public.qs_submission_bin(jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
