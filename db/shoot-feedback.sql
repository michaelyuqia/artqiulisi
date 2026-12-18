begin;
create table registry.shoot_feedback (
 review_id bigint primary key references registry.photo_checks(id),
 instruction text not null check(length(trim(instruction)) between 1 and 500)
);
alter table registry.shoot_feedback enable row level security;
revoke all on registry.shoot_feedback from public,anon,authenticated;

create function public.qs_review_shoot(p_card text,p_files jsonb,p_action text,p_feedback text default '')
returns integer language plpgsql security definer set search_path='' as $$
declare f jsonb; cur registry.intake_view; r bigint; n int:=0;
begin
 if not registry.has_role(array['admin']) then raise insufficient_privilege; end if;
 if p_action is null or p_action not in ('approve','reshoot') or p_files is null or jsonb_typeof(p_files)<>'array'
 or jsonb_array_length(p_files) not between 1 and 200 or
 (p_action='reshoot' and length(trim(coalesce(p_feedback,''))) not between 1 and 500) then raise exception 'Invalid review'; end if;
 for f in select value from jsonb_array_elements(p_files) order by value->>'path' loop
  select * into strict cur from registry.intake_view where path=f->>'path' and card=p_card;
  if cur.status<>'pending' or cur.flag='reshoot' or cur.revision is distinct from (f->>'revision')::bigint then raise exception 'Refresh required';end if;
  r:=public.qs_edit_photo(cur.path,cur.revision,p_card,coalesce(nullif(cur.shot,''),'other'),
   case when p_action='approve' then 'accepted' else 'returned' end,
   case when p_action='approve' then coalesce(cur.note,'') else trim(p_feedback) end,
   coalesce(cur.label,''),coalesce(cur.credit,''),case when p_action='approve' then cur.flag else 'reshoot' end);
  if p_action='reshoot' then insert into registry.shoot_feedback values(r,trim(p_feedback));end if;
  n:=n+1;
 end loop;
 return n;
end$$;

create function public.qs_shoot_results(p_offset int default 0)
returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('submission',s.id,'path',o.name,'name',o.user_metadata->>'original_name',
 'shot',o.user_metadata->>'shot','status',case when c.flag='reshoot' then 'returned' else coalesce(c.status,'pending') end,
 'instruction',f.instruction)
 from registry.submissions s join storage.objects o on o.bucket_id='archive-private' and
 starts_with(o.name,'intake/'||s.author::text||'/'||s.id::text||'/')
 left join lateral (select id,status,flag from registry.photo_checks where path=o.name order by id desc limit 1)c on true
 left join registry.shoot_feedback f on f.review_id=c.id
 where s.author=(select auth.uid()) and s.card is not null and (select registry.has_role(array['photographer']))
 order by s.id,o.name limit 101 offset greatest(0,p_offset)
$$;
revoke all on function public.qs_review_shoot(text,jsonb,text,text),public.qs_shoot_results(int) from public,anon;
grant execute on function public.qs_review_shoot(text,jsonb,text,text),public.qs_shoot_results(int) to authenticated;
notify pgrst,'reload schema';
commit;
