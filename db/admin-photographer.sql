begin;
create or replace function public.qs_shoot_results(p_offset int default 0)
returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('submission',s.id,'path',o.name,'name',o.user_metadata->>'original_name',
 'shot',o.user_metadata->>'shot','status',case when c.flag='reshoot' then 'returned' else coalesce(c.status,'pending') end,
 'instruction',f.instruction)
 from registry.submissions s join storage.objects o on o.bucket_id='archive-private' and
 starts_with(o.name,'intake/'||s.author::text||'/'||s.id::text||'/')
 left join lateral (select id,status,flag from registry.photo_checks where path=o.name order by id desc limit 1)c on true
 left join registry.shoot_feedback f on f.review_id=c.id
 where s.author=(select auth.uid()) and s.card is not null and (select registry.has_role(array['photographer','admin']))
 order by s.id,o.name limit 101 offset greatest(0,p_offset)
$$;
commit;
