-- Private studio intake. Run after claims.sql.
begin;
create table registry.studio_access (
 email text primary key, assigned text not null check(assigned in ('admin','photographer','collector','disabled')),
 member uuid, actor uuid not null, changed timestamptz not null default now()
);
create table registry.submissions (
 id uuid primary key default gen_random_uuid(), author uuid not null, details jsonb not null,
 rev int not null default 1, card text unique references registry.folders,
 changed timestamptz not null default now()
);
create index studio_by_author on registry.submissions(author, changed desc);
alter table registry.submissions enable row level security;
alter table registry.studio_access enable row level security;
revoke all on registry.submissions,registry.studio_access from public,anon,authenticated;
-- A verified email can claim one pending grant. Bind it permanently to the account UUID.
create function public.qs_access(p_email text default null,p_role text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); mail text; target uuid; action text; pending registry.studio_access; old_id uuid;
begin
 select lower(u.email) into strict mail from auth.users u join auth.sessions z on z.user_id=u.id
 where u.id=me and u.deleted_at is null and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<now())
 and z.id::text=auth.jwt()->>'session_id' and (z.not_after is null or z.not_after>now());
 if p_email is not null then
  perform pg_advisory_xact_lock(hashtext('studio.access'));
  if not registry.has_role(array['admin']) then raise insufficient_privilege; end if;
  mail:=lower(trim(p_email));
  if mail !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or length(mail)>254 or p_role is null or p_role not in ('admin','photographer','collector','disabled') then raise exception 'Invalid grant'; end if;
  select member into old_id from registry.studio_access where email=mail for update;
  select id into target from auth.users where lower(email)=mail and deleted_at is null and email_confirmed_at is not null;
  if target=me or old_id=me or (old_id is not null and old_id is distinct from target) then raise exception 'Account mismatch or self edit'; end if;
  if target is not null then
    update registry.staff set active=false where user_id=target and active;
    update registry.studio_access set assigned='disabled' where member=target and email<>mail;
  end if;
  insert into registry.studio_access values(mail,p_role,target,me,now()) on conflict(email) do update set assigned=p_role,member=target,actor=me,changed=now();
  action:=p_role;
  insert into registry.audit(actor,action) values(me,'access:'||mail||':'||action);
 else
  select * into pending from registry.studio_access where email=mail for update;
  if pending.member is null and pending.assigned in ('admin','photographer','collector') then
   target:=me;action:=pending.assigned;
   if exists(select 1 from registry.staff where user_id=me and active) then raise exception 'Existing account needs review';end if;
   update registry.studio_access set member=me where email=mail;
   insert into registry.audit(actor,action) values(me,'access.claim:'||action);
  end if;
 end if;
 if target is not null and action in ('admin','photographer') then
   insert into registry.staff(user_id,role,active) values(target,action,true) on conflict(user_id,role) do update set active=true;
 end if;
 if registry.has_role(array['admin']) then
  return jsonb_build_object('access',(select coalesce(jsonb_agg(jsonb_build_object('email',email,'role',assigned,'pending',member is null) order by changed desc),'[]') from registry.studio_access));
 end if;
 return jsonb_build_object('collector',exists(select from registry.studio_access where member=me and assigned='collector'));
end $$;
revoke all on function public.qs_access(text,text) from public,anon;
grant execute on function public.qs_access(text,text) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit) values('studio-docs','studio-docs',false,50000000);
create function registry.intake_path(p text) returns boolean language sql stable security definer set search_path='' as $$
 select registry.has_role(array['admin','photographer','archivist']) and
 split_part(p,'/',2)=auth.uid()::text and exists(select from registry.submissions where author=auth.uid() and id::text=split_part(p,'/',3) and card is null);
$$;
revoke all on function registry.intake_path(text) from public,anon;
grant execute on function registry.intake_path(text) to authenticated;
create policy qs_intake_add on storage.objects for insert to authenticated with check (
 registry.intake_path(name) and (
 (bucket_id='archive-private' and name ~ '^intake/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}[.](jpg|jpeg|webp|png|tif|tiff|mp4|mov|webm)$')
 or (bucket_id='studio-docs' and name ~ '^intake/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}[.](heic|heif|pdf|glb|mp3|m4a|wav|ogg|opus|weba)$')));
create policy qs_intake_docs on storage.objects for select to authenticated using (bucket_id='studio-docs' and
 (registry.has_role(array['admin','archivist']) or (registry.has_role(array['photographer']) and split_part(name,'/',2)=auth.uid()::text)));

create function public.qs_inbox(p_action text default 'list',p_id uuid default null,p_rev int default 0,p_data jsonb default null,p_offset int default 0)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); manager boolean:=registry.has_role(array['admin','archivist']); rec registry.submissions; ref text; prefix text;
begin
 if not manager and not registry.has_role(array['photographer']) then raise insufficient_privilege; end if;
 if p_action='list' then
  return (select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (select s.id,s.author,s.details->>'title' title,s.card,s.rev,s.changed,u.email
   from registry.submissions s join auth.users u on s.author=u.id where manager or s.author=me order by s.changed desc,s.id limit 30 offset greatest(p_offset,0)) t);
 end if;
 if p_action='save' then
  if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>20000 or length(trim(coalesce(p_data->>'title',''))) not between 1 and 160 or
   exists(select from jsonb_each(p_data) where jsonb_typeof(value)<>'string' or key not in ('title','titleEn','series','year','medium','specs','description','credit','rights','maker','signature','reference','context')) then raise exception 'Invalid details'; end if;
  if p_id is null then
    insert into registry.submissions(author,details) values(me,p_data) returning * into rec;
  else
    update registry.submissions set details=p_data,changed=now(),rev=rev+1 where id=p_id and author=me and rev=p_rev and card is null returning * into strict rec;
  end if;
 elsif p_action in ('get','submit') then
  select * into strict rec from registry.submissions where id=p_id and (manager or author=me) for update;
 else raise exception 'Invalid action';end if;
 prefix:='intake/'||rec.author||'/'||rec.id||'/';
 if p_action='submit' then
  if rec.author<>me or rec.rev is distinct from p_rev or rec.card is not null then raise exception 'Refresh required'; end if;
  if length(trim(coalesce(rec.details->>'credit',''))) not between 1 and 120 or
   (trim(coalesce(rec.details->>'description',''))='' and not exists(select from storage.objects where bucket_id in ('archive-private','studio-docs') and starts_with(name,prefix))) then raise exception 'Credit and material required';end if;
  ref:='IN-'||rec.id;
  insert into registry.folders(card,info,editor) values(ref,jsonb_build_object('unit','cm')||(rec.details-'rights'-'credit'-'signature'-'maker'-'reference'-'context'),me);
  insert into registry.photo_checks(path,card,shot,status,note,actor,credit)
   select name,ref,case when user_metadata->>'shot' in ('front','back','side','detail','signature','condition','scale','installation') then user_metadata->>'shot' else 'other' end,
   'pending','',me,rec.details->>'credit' from storage.objects o where bucket_id='archive-private' and starts_with(name,prefix)
   and not exists(select from registry.photo_checks c where c.path=o.name);
  insert into registry.statements(card,field,value,source,actor,folder_rev)
   select ref,k,left(rec.details->>v,2000),'Submission · '||ref,me,1
   from (values ('maker','maker'),('inscriptions','signature'),('cultural_significance','context'),('permissions','rights'),('date','year'),('dimensions','specs'),('medium','medium')) as fields(k,v)
   where trim(coalesce(rec.details->>v,''))<>'';
  update registry.submissions set card=ref,rev=rev+1,changed=now() where id=rec.id returning * into rec;
  insert into registry.audit(actor,action) values(me,'intake.submitted:'||ref);
 end if;
 return to_jsonb(rec)||jsonb_build_object('files',(select coalesce(jsonb_agg(jsonb_build_object('path',o.name,'bucket',o.bucket_id,'label',left(o.user_metadata->>'original_name',255),'size',o.metadata->>'size','shot',o.user_metadata->>'shot') order by o.created_at),'[]')
 from storage.objects o where o.bucket_id in ('archive-private','studio-docs') and starts_with(o.name,prefix)));
end $$;
revoke all on function public.qs_inbox(text,uuid,int,jsonb,int) from public,anon;
grant execute on function public.qs_inbox(text,uuid,int,jsonb,int) to authenticated;
notify pgrst,'reload schema';
commit;
select to_regprocedure('public.qs_inbox(text,uuid,integer,jsonb,integer)') is not null as intake_ready,has_function_privilege('anon','public.qs_access(text,text)','execute') as anonymous_grants, (select public from storage.buckets where id='studio-docs') as public_documents;
