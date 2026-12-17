-- Private folder registration. Run once after preview-details.sql.
begin;
create table registry.work_folders(
 card text primary key references registry.folders,
 asset_id uuid not null references registry.assets,
 actor uuid not null, linked_at timestamptz not null default now(),
 primary_source boolean not null, reason text not null
);
create unique index work_primary on registry.work_folders(asset_id) where primary_source;
create table registry.work_history(
 event_id bigint generated always as identity primary key,
 card text not null references registry.work_folders,
 asset_id uuid not null references registry.assets,
 actor uuid not null, created_at timestamptz not null default now(),
 operation text not null, reason text not null,
 folder_rev int not null, snapshot jsonb not null, evidence jsonb not null,
 version int not null, foreign key(asset_id,version) references registry.revisions(asset_id,version)
);
create index work_events on registry.work_history(asset_id,event_id desc);
alter table registry.work_history enable row level security;
alter table registry.work_folders enable row level security;
revoke all on registry.work_history,registry.work_folders from public,anon,authenticated;
create trigger immutable before update or delete on registry.work_history for each row execute function registry.lock_identity();
create trigger immutable before update or delete on registry.work_folders for each row execute function registry.lock_identity();

create function public.qs_registration(p_card text,p_action text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 f registry.folders; link registry.work_folders; a registry.assets;
 files jsonb; suspects jsonb; history jsonb; fingerprint text; s uuid; n int;
 reason text:=trim(p_input->>'reason'); k text:=p_input->>'kind';
 prefix text:=upper(trim(p_input->>'series')); d jsonb; factor numeric;
 normalized text; parent_id uuid; previous registry.work_history;
begin
 if not registry.has_role(array['admin','archivist']) then raise insufficient_privilege; end if;
 if p_action is null or p_action not in ('inspect','create','link','revise') then raise exception 'Invalid action';end if;
 if p_action<>'inspect' then
  if not registry.has_role(array['admin']) then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended('studio.registration',0));
 end if;
 select * into strict f from registry.folders where card=p_card for update;
 d:=f.info-'coverPath'-'coverTurns';
 normalized:=regexp_replace(lower(d->>'title'),'[[:space:]《》]+','','g');
 select * into link from registry.work_folders where card=p_card;
 select * into a from registry.assets where id=link.asset_id;
 select coalesce(max(version),0) into n from registry.revisions where asset_id=a.id;
 select coalesce(jsonb_agg(jsonb_build_object('path',path,'revision',revision,'shot',shot,'credit',credit,'turns',turns,'label',label,'source',source_note) order by path),'[]') into files
 from registry.intake_view where card=p_card and status='accepted' and flag<>'reshoot';
 select coalesce(jsonb_agg(x order by x.card),'[]') into suspects from (
  select o.card,o.info->>'title' as title,o.info->>'specs' as specs,aa.code
  from registry.folders o left join registry.work_folders w on w.card=o.card
  left join registry.assets aa on aa.id=w.asset_id
  where o.card<>p_card and normalized<>'' and regexp_replace(lower(o.info->>'title'),'[[:space:]《》]+','','g')=normalized
 ) x;
 select coalesce(jsonb_agg(h order by h.event_id desc),'[]') into history from
 (select event_id,card,version,operation,created_at,actor,work_history.reason,jsonb_array_length(evidence) as photos
 from registry.work_history where asset_id=a.id order by event_id desc limit 30) h;
 fingerprint:=md5(jsonb_build_array(f.rev,d,files,suspects,a.code,n,history->0)::text);
 if p_action='inspect' then
  return jsonb_build_object('card',p_card,'rev',f.rev,'data',d,'files',files,'matches',suspects,'token',fingerprint,
   'code',a.code,'version',n,'primary',link.primary_source,'events',history);
 end if;
 if (p_input->>'token') is distinct from fingerprint then raise exception 'Stale review'; end if;
 if coalesce(length(reason),0) not between 3 and 600 or p_input->>'confirmed' is distinct from 'true' then raise exception 'Confirmation required'; end if;
 if files='[]'::jsonb then raise exception 'No accepted files';end if;
 if exists(select from registry.work_history h,jsonb_array_elements(h.evidence) e
   where h.asset_id is distinct from coalesce(a.id,(select id from registry.assets where code=upper(trim(p_input->>'target')) and p_action='link'))
   and exists(select from jsonb_array_elements(files) y where split_part(reverse(y->>'path'),'/',1)=split_part(reverse(e->>'path'),'/',1))) then
  raise exception 'Evidence already registered'; end if;
 if p_action='link' then
  if link.card is not null then raise exception 'Already linked'; end if;
  select * into strict a from registry.assets where code=upper(trim(p_input->>'target')) and kind in ('O','D');
  select max(version) into n from registry.revisions where asset_id=a.id;
 elsif p_action='create' then
  if link.card is not null or k is null or k not in ('O','D') or prefix is null or prefix !~ '^QS-[A-Z]{2,16}$' then raise exception 'Invalid identity'; end if;
  if k='D' then select id into strict parent_id from registry.assets where code=upper(trim(p_input->>'target')) and kind='O'; end if;
  insert into registry.series(code) values(prefix) on conflict do nothing;
  select id into strict s from registry.series where code=prefix;
  select registry.register(s,k) into s;
  select * into strict a from registry.assets where id=s;
  if k='D' then insert into registry.sources(design_id,original_id) values(a.id,parent_id); end if;
 else
  if a.id is null then raise exception 'No identity';end if;
  select * into previous from registry.work_history where card=p_card order by event_id desc limit 1;
  if previous.folder_rev=f.rev and previous.evidence=files then raise exception 'Unchanged';end if;
 end if;
 if p_action<>'revise' then
  insert into registry.work_folders(card,asset_id,actor,primary_source,reason) values(p_card,a.id,auth.uid(),p_action='create',reason);
 end if;
 if p_action='create' or (p_action='revise' and link.primary_source) then
  n:=n+1;
  factor:=case d->>'unit' when 'cm' then 10 when 'in' then 25.4 when 'mm' then 1 end;
  insert into registry.revisions(asset_id,version,author,title_status,title_zh,title_en,body_zh,body_en,year_from,medium,technique,height_mm,width_mm,depth_mm)
  values(a.id,n,auth.uid(),case when nullif(trim(d->>'titleEn'),'') is not null and nullif(trim(d->>'title'),'') is not null then 'titled' else 'pending' end,
   d->>'title',d->>'titleEn',d->>'description',d->>'descriptionEn',
   case when d->>'year' ~ '^[1-9][0-9]{3}$' then (d->>'year')::int end,d->>'medium',d->>'technique',
   nullif(d->>'height','')::numeric*factor,nullif(d->>'width','')::numeric*factor,nullif(d->>'depth','')::numeric*factor);
 end if;
 insert into registry.work_history(card,asset_id,actor,operation,reason,folder_rev,snapshot,evidence,version)
 values(p_card,a.id,auth.uid(),p_action,reason,f.rev,d,files,n);
 insert into registry.audit(actor,asset_id,action) values(auth.uid(),a.id,'registration.'||p_action||':'||p_card);
 return jsonb_build_object('code',a.code,'version',n);
end $$;
create function public.qs_work_sources(p_code text) returns setof text language sql stable security definer set search_path='' as $$
 select w.card from registry.work_folders w join registry.assets a on a.id=w.asset_id
 where a.code=p_code and (select registry.has_role(array['admin','archivist'])) order by w.primary_source desc,w.card;
$$;
revoke all on function public.qs_registration(text,text,jsonb),public.qs_work_sources(text) from public,anon;
grant execute on function public.qs_registration(text,text,jsonb),public.qs_work_sources(text) to authenticated;
create function public.qs_change_marker() returns text language sql stable security definer set search_path='' as $$
 select case when registry.has_role(array['admin','archivist']) then
 concat_ws('/',(select max(id) from registry.audit),(select max(id) from registry.photo_checks),
 (select max(id) from registry.folder_comments),(select max(created_at) from storage.objects where bucket_id='archive-private')) end;
$$;
revoke all on function public.qs_change_marker() from public,anon;
grant execute on function public.qs_change_marker() to authenticated;
commit;
