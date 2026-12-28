-- Supabase adapter. The registry remains outside the exposed API schemas.
revoke all on schema registry from anon,authenticated;
revoke all on all tables in schema registry from anon,authenticated;
revoke all on all functions in schema registry from anon,authenticated;

create function registry.has_role(allowed text[]) returns boolean
language sql stable security definer set search_path='' as $$
 select exists (
   select 1 from registry.staff s join auth.users u on u.id=s.user_id
   join auth.sessions z on z.user_id=u.id
   where s.user_id=auth.uid() and s.active and s.role=any(allowed)
   and u.email_confirmed_at is not null and u.deleted_at is null
   and (u.banned_until is null or u.banned_until<now())
   and z.id::text=auth.jwt()->>'session_id'
   and (z.not_after is null or z.not_after>now())
 );
$$;
revoke all on function registry.has_role(text[]) from public,anon;
grant execute on function registry.has_role(text[]) to authenticated;

create function public.qs_staff_workspace() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare my_roles text[];
begin
 select array_agg(role order by role) into my_roles from registry.staff
 where user_id=auth.uid() and active;
 if not registry.has_role(my_roles) then raise insufficient_privilege; end if;
 return jsonb_build_object('roles',my_roles,
 'archive',case when my_roles && array['admin','archivist'] then
  (select coalesce(jsonb_agg(jsonb_build_object('code',a.code,'kind',a.kind,'version',r.version,'state',coalesce(d.action,'draft')) order by a.code),'[]'::jsonb)
   from registry.assets a
   left join lateral (select id,version from registry.revisions where asset_id=a.id order by version desc limit 1) r on true
   left join lateral (select action from registry.decisions where revision_id=r.id order by id desc limit 1) d on true) end,
 'staff',case when 'admin'=any(my_roles) then
 (select jsonb_agg(jsonb_build_object('email',u.email,'role',s.role,'active',s.active))
  from registry.staff s join auth.users u on u.id=s.user_id) end,
 'jobs',case when my_roles && array['admin','reviewer'] then
 (select coalesce(jsonb_agg(jsonb_build_object('id',j.release_id,'state',j.state,'deployment',j.deployment_id)),'[]'::jsonb)
 from registry.jobs j join registry.releases rel on rel.id=j.release_id
 where 'admin'=any(my_roles) or exists(
   select from registry.review_assignments ra where ra.user_id=auth.uid() and ra.asset_id=rel.asset_id
 )) end);
end $$;
revoke all on function public.qs_staff_workspace() from public,anon;
grant execute on function public.qs_staff_workspace() to authenticated;

-- Archive intake stays private. No UPDATE, DELETE, or client-bucket policy.
create policy qs_archive_read on storage.objects for select to authenticated using (
 bucket_id='archive-private' and (select registry.has_role(array['admin','archivist']))
);
create policy qs_archive_create on storage.objects for insert to authenticated with check (
 bucket_id='archive-private' and (select registry.has_role(array['admin','archivist']))
 and name ~ '^intake/[0-9a-f]{64}\.(jpg|jpeg|webp|tiff|tif|png)$'
);
create function public.qs_archive_files() returns table(path text, uploaded timestamptz, bytes bigint, original_name text,credit text)
language sql stable security definer set search_path='' as $$
 select o.name,o.created_at,(o.metadata->>'size')::bigint,o.user_metadata->>'original_name',o.user_metadata->>'credit'
 from storage.objects o where o.bucket_id='archive-private'
 and registry.has_role(array['admin','archivist'])
 order by o.created_at desc limit 200;
$$;
revoke all on function public.qs_archive_files() from public,anon;
grant execute on function public.qs_archive_files() to authenticated;
