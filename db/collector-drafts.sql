-- Inserted inside the guarded public RPC. The old installation rejects
-- each named write instead of silently writing to the default draft.
if op in ('project_create','project_draft','project_save','project_submit','draft','lookup','submit','receipt','case') then
 declare
  v_caller uuid:=auth.uid();
  pid uuid;
  label text;
  named registry.buyer_projects;
  submitted registry.buyer_receipts;
  draft_data jsonb:=p->'project';
  retry uuid;
  address text;
  contact_id uuid;
  selection jsonb;
  linked jsonb;
 begin
  if op in ('receipt','case') then
   data:=registry.buyer_previous(p);
   select jsonb_build_object('projectId',pr.project_id,'projectName',bp.name,'projectRev',pr.revision)
    into linked from registry.buyer_project_receipts pr join registry.buyer_projects bp
    on bp.id=pr.project_id and bp.buyer=pr.buyer
    where pr.receipt=(data->>'id')::uuid and (pr.buyer=v_caller or audience='owner');
   return data||coalesce(linked,'{}');
  end if;
  if op in ('project_create','project_save','project_submit') then
   perform pg_advisory_xact_lock_shared(hashtext('studio.access'));
   audience:=registry.buyer_audience();
  end if;
  if audience is distinct from 'collector' then raise insufficient_privilege;end if;
  select lower(u.email) into address from auth.users u join registry.studio_access a
    on a.member=u.id and a.email=lower(u.email) and a.assigned='collector'
    where u.id=v_caller for share of a;
  if not found then raise insufficient_privilege;end if;
  -- Serialize retries across projects, including a lost response to a
  -- default submission. Do not let an identical payload cross projects.
  if op in ('submit','project_submit','lookup','project_create') then
   retry:=(p->>'key')::uuid;
   if retry is null then raise exception 'Invalid retry key';end if;
   perform pg_advisory_xact_lock(hashtextextended('buyer.retry:'||v_caller::text,0));
  end if;
  if op in ('submit','lookup') then
   select pr.project_id into pid from registry.buyer_receipts rr
    join registry.buyer_project_receipts pr on pr.receipt=rr.id and pr.buyer=rr.buyer
    where rr.buyer=v_caller and rr.retry_key=retry;
   if op='submit' and (pid is not null or p->>'projectId' is not null)
     then raise exception 'Retry conflict';end if;
   data:=registry.buyer_previous(p);
   if pid is not null then data:=data||jsonb_build_object('projectId',pid);end if;
   return data;
  end if;
  if op='draft' then
   data:=registry.buyer_previous(p);
  else
   if op='project_create' then
    label:=trim(p->>'name');
    if jsonb_typeof(p->'name') is distinct from 'string' or length(label) not between 1 and 80
      or label !~ '[^[:space:]]' or label ~ '[[:cntrl:]]' or coalesce(p->>'locale','') not in ('en','zh')
      then raise exception 'Invalid project name or language';end if;
    select * into named from registry.buyer_projects where buyer=v_caller and create_key=retry;
    if found then
     if named.name is distinct from label then raise exception 'Retry conflict';end if;
    else
     if lower(label) in ('default draft','默认草稿') or exists(
       select from registry.buyer_projects bp where bp.buyer=v_caller and lower(bp.name)=lower(label))
       then raise exception 'Duplicate project name';end if;
     insert into registry.buyer_projects(buyer,create_key,name,draft)
      values(v_caller,retry,label,jsonb_build_object('locale',p->>'locale','kind','commercial',
       'items','[]'::jsonb,'saved','[]'::jsonb,'org','','city','')) returning * into named;
    end if;
   else
    pid:=(p->>'projectId')::uuid;
    select * into named from registry.buyer_projects bp where bp.buyer=v_caller and bp.id=pid for update;
    if not found then raise insufficient_privilege;end if;
    if op='project_submit' then
     select * into submitted from registry.buyer_receipts where buyer=v_caller and retry_key=retry;
     if found then
      if submitted.project is distinct from draft_data or not exists(select from registry.buyer_project_receipts pr
         where pr.receipt=submitted.id and pr.buyer=v_caller and pr.project_id=pid)
       then raise exception 'Retry conflict';end if;
      return registry.buyer_receipt(submitted,false)||jsonb_build_object('projectId',pid,'projectName',named.name);
     end if;
    end if;
    if op in ('project_save','project_submit') then
     if named.rev::text is distinct from p->>'rev' then raise exception 'Stale version';end if;
     perform pg_advisory_xact_lock_shared(hashtextextended('buyer.publish',0));
     perform registry.buyer_freeze();
     selection:=registry.buyer_selection(draft_data,op='project_submit');
     if op='project_submit' then
      select case when count(*)=1 then min(id::text)::uuid end into contact_id from registry.access_requests
       where applicant=v_caller and email=address and state in ('registered','approved');
      insert into registry.buyer_receipts(buyer,contact,retry_key,project,snapshots)
        values(v_caller,contact_id,retry,draft_data,selection) returning * into submitted;
      insert into registry.buyer_project_receipts(receipt,buyer,project_id,revision)
        values(submitted.id,v_caller,pid,named.rev+1);
      insert into registry.buyer_events(receipt,rev,actor,op) values(submitted.id,1,v_caller,'submit');
      draft_data:=jsonb_build_object('kind',draft_data->'kind','locale',draft_data->'locale',
       'city','','org','','items','[]'::jsonb,'saved',coalesce(draft_data->'saved','[]'));
     end if;
     update registry.buyer_projects bp set rev=bp.rev+1,draft=draft_data
      where bp.id=pid and bp.buyer=v_caller returning * into named;
     if op='project_submit' then
      return registry.buyer_receipt(submitted,false)||jsonb_build_object('projectId',pid,'projectName',named.name);
     end if;
    end if;
   end if;
   data:=jsonb_build_object('projectId',named.id,'name',named.name,'rev',named.rev,'project',named.draft);
  end if;
  return data||jsonb_build_object('projects',(select coalesce(jsonb_agg(jsonb_build_object(
    'id',bp.id,'name',bp.name,'rev',bp.rev) order by lower(bp.name),bp.id),'[]')
    from registry.buyer_projects bp where bp.buyer=v_caller));
 end;
end if;
