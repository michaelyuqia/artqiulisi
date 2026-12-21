begin;
insert into storage.buckets(id,name,public,file_size_limit)
values ('shoot-parts','shoot-parts',false,25000000);
create policy qs_shoot_parts_write on storage.objects for insert to authenticated
with check (bucket_id='shoot-parts'
 and name ~ '^intake/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{64}[.](jpg|jpeg|webp|png|tif|tiff|mp4|mov|webm)/[0-7][.]bin$'
 and registry.intake_path(name));
create policy qs_shoot_parts_read on storage.objects for select to authenticated
using (bucket_id='shoot-parts' and
 (registry.has_role(array['admin','archivist']) or
 (registry.has_role(array['photographer']) and split_part(name,'/',2)=auth.uid()::text)));
create function public.qs_member_desk(p_email text,p_id uuid default null,p_rev int default null,p_edit jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare target uuid; rec registry.submissions; target_mail text:=lower(trim(p_email));
begin
 if not registry.has_role(array['admin']) then raise insufficient_privilege;end if;
 select id into target from auth.users where lower(email)=target_mail and deleted_at is null and email_confirmed_at is not null;
 if target is null or not (exists(select from registry.studio_access where member=target and email=target_mail)
 or exists(select from registry.staff where user_id=target)
 or exists(select from registry.access_requests where applicant=target and email=target_mail)) then raise insufficient_privilege;end if;
 if p_edit is not null then
  if jsonb_typeof(p_edit) is distinct from 'object' or not (p_edit ? 'title') or length(trim(p_edit->>'title')) not between 1 and 160
   or trim(p_edit->>'title') like '🗑 QS1:%' or trim(p_edit->>'title') like '🎙 %'
   or exists(select from jsonb_each(p_edit) where key not in ('title','reference','credit','context') or jsonb_typeof(value)<>'string'
   or length(value#>>'{}')>case when key='context' then 1800 when key='title' then 160 else 120 end) then raise exception 'Invalid fields';end if;
  update registry.submissions set details=details||p_edit,rev=rev+1,changed=now()
   where id=p_id and rev=p_rev and author=target and card is null and details->>'title' not like '🗑 QS1:%'
   and details->>'title' not like '🎙 %' and length((details||p_edit)::text)<=20000 returning * into strict rec;
  insert into registry.audit(actor,action) values(auth.uid(),'admin.draft.edit:'||p_id||':'||rec.rev);
 end if;
 return jsonb_build_object('self',target=auth.uid(),'roles',(select coalesce(jsonb_agg(role),'[]') from registry.staff where user_id=target and active),
 'access',(select assigned from registry.studio_access where member=target and email=target_mail),
 'items',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',details->>'title','card',card,'changed',changed,'rev',rev) order by changed desc),'[]')
 from registry.submissions where author=target and details->>'title' not like '🗑 QS1:%' and details->>'title' not like '🎙 %'));
end $$;
revoke all on function public.qs_member_desk(text,uuid,int,jsonb) from public,anon;
grant execute on function public.qs_member_desk(text,uuid,int,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
select id,public,file_size_limit from storage.buckets where id='shoot-parts';
