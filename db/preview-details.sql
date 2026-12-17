begin;
create table if not exists registry.preview_details(
 path text primary key, source_note text not null, turns integer not null default 0 check(turns between 0 and 3)
);
alter table registry.preview_details enable row level security;
revoke all on registry.preview_details from public,anon,authenticated;
create or replace view registry.intake_view as
 select o.name as path,o.user_metadata->>'original_name' as original_name,
 coalesce(c.credit,o.user_metadata->>'credit') as credit,coalesce(c.card,case when split_part(o.name,'/',3)<>'' then 'My uploads' else o.user_metadata->>'card' end,'') as card,
 coalesce(c.shot,o.user_metadata->>'shot','other') as shot,coalesce(c.status,'pending') as status,
 c.note,coalesce(c.id,0) as revision,c.label,coalesce(c.flag,'none') as flag,o.created_at as uploaded,
 o.metadata->>'size' as bytes, d.source_note, coalesce(d.turns,0) as turns,
 f.info->>'description' as description, f.info->>'title' as work_title, f.info->>'specs' as specs
 from storage.objects o left join lateral (select * from registry.photo_checks where path=o.name order by id desc limit 1) c on true
 left join registry.preview_details d on d.path=o.name
 left join registry.folders f on f.card=coalesce(c.card,o.user_metadata->>'card')
 where o.bucket_id='archive-private';
-- Follow media.sql. Resolve private preview covers from current assignments.
create or replace function public.qs_folders(p_query text,p_offset int) returns table(card text,info jsonb,rev int,total bigint,accepted bigint)
language sql stable security definer set search_path='' as $$
 with page as (select * from registry.folders f where (select registry.has_role(array['admin','archivist']))
 and strpos(lower(concat_ws(' ',f.card,f.info->>'title',f.info->>'series',f.info->>'year')),lower(p_query))>0
 order by modified desc,card limit 25 offset greatest(p_offset,0))
 select p.card,(p.info-'coverPath'-'coverTurns') || jsonb_strip_nulls(jsonb_build_object('coverPath',
   (array_agg(i.path order by (i.flag='pick') desc,(i.status='accepted') desc,(i.path=p.info->>'coverPath') desc nulls last,i.path)
   filter(where i.path ~ '^[a-f0-9]{64}[.]webp$' and i.status <> 'returned' and i.flag <> 'reshoot'))[1], 'coverTurns',(array_agg(i.turns order by (i.flag='pick') desc,(i.status='accepted') desc,(i.path=p.info->>'coverPath') desc nulls last,i.path)
   filter(where i.path ~ '^[a-f0-9]{64}[.]webp$' and i.status <> 'returned' and i.flag <> 'reshoot'))[1])),p.rev,count(i.path),count(i.path) filter(where i.status='accepted')
 from page p left join registry.intake_view i on p.card=i.card group by p.card,p.info,p.rev,p.modified order by p.modified desc,p.card;
$$;
commit;
