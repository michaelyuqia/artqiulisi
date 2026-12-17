-- Private, append-only assertions. Neither an expert verdict nor a rights grant.
begin;
create table registry.statements(
 id bigint generated always as identity primary key,
 card text not null references registry.folders, field text not null,
 value text not null, source text not null, path text, review_id bigint references registry.photo_checks,
 actor uuid not null, entered timestamptz not null default now(), folder_rev int not null
);
create index statements_card on registry.statements(card,field,id desc);
alter table registry.statements enable row level security;
revoke all on registry.statements from public,anon,authenticated;
create trigger immutable before update or delete on registry.statements for each row execute function registry.lock_identity();

create function public.qs_evidence(p_card text,p_entry jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f registry.folders; k text:=p_entry->>'field'; photo text:=nullif(p_entry->>'path',''); rid bigint; last_id bigint;
begin
 if not registry.has_role(array['admin','archivist']) then raise insufficient_privilege;end if;
 if p_entry is not null then
  select * into strict f from registry.folders where card=p_card for update;
  if k is null or k not in ('maker','workshop','place','date','inscriptions','medium','dimensions','history','cultural_significance','credit_line','ownership_history','ownership','permissions')
   or coalesce(length(trim(p_entry->>'value')),0) not between 1 and 2000 or coalesce(length(trim(p_entry->>'source')),0) not between 1 and 600 then raise exception 'Missing statement or reference';end if;
  select coalesce(max(id),0) into last_id from registry.statements where card=p_card and field=k;
  if (p_entry->>'previous')::bigint is distinct from last_id or (p_entry->>'rev')::int is distinct from f.rev then raise exception 'Stale evidence';end if;
  if photo is not null then
   select revision into strict rid from registry.intake_view where path=photo and card=p_card and status='accepted' and flag<>'reshoot' and revision>0;
  end if;
  insert into registry.statements(card,field,value,source,path,review_id,actor,folder_rev) values(p_card,k,trim(p_entry->>'value'),trim(p_entry->>'source'),photo,rid,auth.uid(),f.rev);
  insert into registry.audit(actor,action) values(auth.uid(),'claim.added:'||p_card||':'||k);
 end if;
 return jsonb_build_object('statements',coalesce((select jsonb_agg(to_jsonb(s) order by id desc) from registry.statements s where card=p_card),'[]'),
 'files',coalesce((select jsonb_agg(jsonb_build_object('path',path,'bytes',bytes,'label',label,'status',status,'flag',flag,'credit',credit,'revision',revision) order by path) from registry.intake_view where card=p_card),'[]'),
 'code',(select a.code from registry.work_folders w join registry.assets a on a.id=w.asset_id where w.card=p_card));
end $$;
revoke all on function public.qs_evidence(text,jsonb) from public,anon;
grant execute on function public.qs_evidence(text,jsonb) to authenticated;
create or replace function public.qs_registration(p_card text,p_action text,p_input jsonb)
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
 d:=(f.info-'coverPath'-'coverTurns') || jsonb_build_object('statements',
  coalesce((select jsonb_agg(st.id order by st.id) from registry.statements st where st.card=p_card),'[]'));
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
  if previous.folder_rev=f.rev and previous.evidence=files and previous.snapshot=d then raise exception 'Unchanged';end if;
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
commit;
