-- Add scoped upload space. Contributors never get the staff catalogue.
begin;
create policy qs_staff_video on storage.objects for insert to authenticated with check (
 bucket_id='archive-private' and (select registry.has_role(array['admin','archivist']))
 and name ~ '^intake/[0-9a-f]{64}\.(mp4|mov|webm)$'
);
create policy qs_contributor_insert on storage.objects for insert to authenticated with check (
 bucket_id='archive-private' and (select registry.has_role(array['photographer']))
 and name ~ ('^intake/'||(select auth.uid())::text||'/[0-9a-f]{64}\.(jpg|jpeg|png|webp|tif|tiff|mp4|mov|webm)$')
);
create policy qs_contributor_read on storage.objects for select to authenticated using (
 bucket_id='archive-private' and (select registry.has_role(array['photographer']))
 and starts_with(name,'intake/'||(select auth.uid())::text||'/')
);
create or replace view registry.intake_view as
 select o.name as path,o.user_metadata->>'original_name' as original_name,
 coalesce(c.credit,o.user_metadata->>'credit') as credit,coalesce(c.card,case when split_part(o.name,'/',3)<>'' then 'My uploads' else o.user_metadata->>'card' end,'') as card,
 coalesce(c.shot,o.user_metadata->>'shot','other') as shot,coalesce(c.status,'pending') as status,
 c.note,coalesce(c.id,0) as revision,c.label,coalesce(c.flag,'none') as flag,o.created_at as uploaded,
 o.metadata->>'size' as bytes
 from storage.objects o left join lateral (select * from registry.photo_checks where path=o.name order by id desc limit 1) c on true
 where o.bucket_id='archive-private';
create function public.qs_my_uploads(p_query text,p_status text,p_offset int)
returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('path',o.name,'original_name',o.user_metadata->>'original_name',
 'credit',o.user_metadata->>'credit','card',o.user_metadata->>'card','shot',o.user_metadata->>'shot',
 'bytes',o.metadata->>'size','status',coalesce(c.status,'pending'),'flag','none')
 from storage.objects o left join lateral (
 select status from registry.photo_checks where path=o.name order by id desc limit 1
 ) c on true
 where o.bucket_id='archive-private' and (select registry.has_role(array['photographer']))
 and starts_with(o.name,'intake/'||(select auth.uid())::text||'/')
 and (p_status='' or coalesce(c.status,'pending')=p_status)
 and strpos(lower(concat_ws(' ',o.user_metadata->>'original_name',o.user_metadata->>'credit',o.user_metadata->>'card',o.user_metadata->>'shot')),lower(p_query))>0
 order by o.created_at desc,o.name limit 41 offset greatest(p_offset,0);
$$;
revoke all on function public.qs_my_uploads(text,text,int) from public,anon;
grant execute on function public.qs_my_uploads(text,text,int) to authenticated;
notify pgrst,'reload schema';
commit;
select (select count(*) from registry.assets) works, (select count(*) from registry.staff where role='photographer' and active) contributors,
 (select count(*) from pg_policies where schemaname='storage' and policyname in ('qs_staff_video','qs_contributor_insert','qs_contributor_read')) policies,
 has_function_privilege('anon','public.qs_my_uploads(text,text,int)','execute') anonymous_access,
 (select count(*) from registry.folders) folders;
