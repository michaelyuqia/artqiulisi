-- Follow media.sql. Resolve private preview covers from current assignments.
create or replace function public.qs_folders(p_query text,p_offset int) returns table(card text,info jsonb,rev int,total bigint,accepted bigint)
language sql stable security definer set search_path='' as $$
 with page as (select * from registry.folders f where (select registry.has_role(array['admin','archivist']))
 and strpos(lower(concat_ws(' ',f.card,f.info->>'title',f.info->>'series',f.info->>'year')),lower(p_query))>0
 order by modified desc,card limit 25 offset greatest(p_offset,0))
 select p.card,(p.info-'coverPath') || jsonb_strip_nulls(jsonb_build_object('coverPath',
   (array_agg(i.path order by (i.flag='pick') desc,(i.status='accepted') desc,(i.path=p.info->>'coverPath') desc nulls last,i.path)
   filter(where i.path ~ '^[a-f0-9]{64}[.]webp$' and i.status <> 'returned' and i.flag <> 'reshoot'))[1])),p.rev,count(i.path),count(i.path) filter(where i.status='accepted')
 from page p left join registry.intake_view i on p.card=i.card group by p.card,p.info,p.rev,p.modified order by p.modified desc,p.card;
$$;
