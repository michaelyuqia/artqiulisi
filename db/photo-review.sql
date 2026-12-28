-- Incremental migration after access.sql. No catalogue or publication writes.
begin;
create table registry.photo_checks (
  id bigint generated always as identity primary key,
  path text not null,
  card text not null check(length(card) between 1 and 80),
  shot text not null check(shot in ('front','back','side','detail','signature','condition','scale','installation','other')),
  status text not null check(status in ('pending','accepted','returned')),
  note text not null check(length(note)<=500 and (status<>'returned' or trim(note)<>'')),
  actor uuid not null, recorded_at timestamptz not null default now()
);
alter table registry.photo_checks enable row level security;
revoke all on registry.photo_checks from public,anon,authenticated;
create index photo_history on registry.photo_checks(path,id desc);
create index latest_decision on registry.decisions(revision_id,id desc);

create function public.qs_check_photo(p_path text,p_previous bigint,p_card text,p_shot text,p_status text,p_note text)
returns bigint language plpgsql security definer set search_path='' as $$
declare last_id bigint; last_status text;
begin
 if not registry.has_role(array['admin','archivist']) or
   (p_status <> 'pending' and not registry.has_role(array['admin'])) then
   raise insufficient_privilege;
 end if;
 if not exists(select from storage.objects where bucket_id='archive-private' and name=p_path)
   then raise exception 'Unknown private file'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_path,0));
 select id,status into last_id,last_status from registry.photo_checks where path=p_path order by id desc limit 1;
 if last_status='accepted' and not registry.has_role(array['admin']) then raise insufficient_privilege; end if;
 if coalesce(last_id,0) is distinct from p_previous then raise exception 'Refresh required'; end if;
 insert into registry.photo_checks(path,card,shot,status,note,actor)
 values(p_path,trim(p_card),p_shot,p_status,trim(p_note),auth.uid()) returning id into last_id;
 return last_id;
end $$;

create function public.qs_photos(p_query text,p_status text,p_offset int)
returns table(path text, original_name text, credit text, card text, shot text, status text, note text, revision bigint)
language sql stable security definer set search_path='' as $$
 select o.name,o.user_metadata->>'original_name',o.user_metadata->>'credit',
 coalesce(c.card,o.user_metadata->>'card',''),coalesce(c.shot,o.user_metadata->>'shot','other'),
 coalesce(c.status,'pending'),c.note,coalesce(c.id,0)
 from storage.objects o left join lateral (
 select * from registry.photo_checks where path=o.name order by id desc limit 1
 ) c on true
 where o.bucket_id='archive-private' and (select registry.has_role(array['admin','archivist']))
 and (p_status='' or coalesce(c.status,'pending')=p_status)
 and strpos(lower(concat_ws(' ',o.user_metadata->>'original_name',o.user_metadata->>'credit',
 coalesce(c.card,o.user_metadata->>'card'),coalesce(c.shot,o.user_metadata->>'shot'),o.name)),lower(p_query))>0
 order by o.created_at desc,o.name limit 41 offset greatest(p_offset,0);
$$;

create function public.qs_works(p_query text,p_kind text,p_offset int)
returns table(code text,kind text,series text,title_en text,title_zh text,version int,state text)
language sql stable security definer set search_path='' as $$
 select a.code,a.kind,s.code,r.title_en,r.title_zh,r.version,coalesce(d.action,'draft')
 from registry.assets a join registry.series s on s.id=a.series_id
 left join lateral (select id,title_en,title_zh,version from registry.revisions where asset_id=a.id order by version desc limit 1) r on true
 left join lateral (select action from registry.decisions where revision_id=r.id order by id desc limit 1) d on true
 where (select registry.has_role(array['admin','archivist'])) and (p_kind='' or a.kind=p_kind)
 and strpos(lower(concat_ws(' ',a.code,s.code,r.title_en,r.title_zh)),lower(p_query))>0
 order by a.code limit 41 offset greatest(p_offset,0);
$$;

revoke all on function public.qs_works(text,text,int),public.qs_photos(text,text,int),public.qs_check_photo(text,bigint,text,text,text,text) from public,anon;
grant execute on function public.qs_works(text,text,int),public.qs_photos(text,text,int),public.qs_check_photo(text,bigint,text,text,text,text) to authenticated;
create or replace function public.qs_staff_workspace() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare my_roles text[];
begin
 select array_agg(role order by role) into my_roles from registry.staff
 where user_id=auth.uid() and active;
 if not registry.has_role(my_roles) then raise insufficient_privilege; end if;
 return jsonb_build_object('roles',my_roles,
 'archive',case when my_roles && array['admin','archivist'] then
  '[]'::jsonb end,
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

notify pgrst,'reload schema';
commit;
select (select count(*) from registry.assets) works,(select count(*) from registry.photo_checks) reviews,
 (select relrowsecurity from pg_class where oid='registry.photo_checks'::regclass) protected,
 has_function_privilege('anon','public.qs_photos(text,text,int)','execute') anonymous_access;
