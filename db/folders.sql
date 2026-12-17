-- Incremental, private only. A folder is a shoot reference, never a published work.
begin;
create table registry.folders(
 card text primary key check(length(card) between 1 and 80),
 info jsonb not null, rev int not null default 1,
 editor uuid not null, modified timestamptz not null default now()
);
create table registry.folder_comments(
 id bigint generated always as identity primary key,
 card text not null references registry.folders, actor uuid not null,
 body text not null check(length(body) between 1 and 2000), posted timestamptz not null default now()
);
create index folder_thread on registry.folder_comments(card,id desc);
alter table registry.folders enable row level security;
alter table registry.folder_comments enable row level security;
revoke all on registry.folders,registry.folder_comments from public,anon,authenticated;

create function public.qs_save_folder(p_card text,p_rev int,p_info jsonb) returns int
language plpgsql security definer set search_path='' as $$
declare v int; k text;
begin
 if not registry.has_role(array['admin','archivist']) then raise insufficient_privilege; end if;
 if length(trim(coalesce(p_info->>'title','')))=0 or length(p_info->>'title')>160
 or length(p_info::text)>16000 or jsonb_typeof(p_info)<>'object'
 or coalesce(p_info->>'unit','') not in ('cm','in','mm')
 or exists(select from jsonb_each(p_info) where jsonb_typeof(value)<>'string')
 then raise exception 'Invalid details'; end if;
 foreach k in array array['height','width','depth'] loop
 if coalesce(p_info->>k,'')<>'' then
 if p_info->>k !~ '^[0-9]{1,7}([.][0-9]{1,4})?$' or (p_info->>k)::numeric<=0 then raise exception 'Invalid dimension'; end if;
 end if;
 end loop;
 if p_rev=0 then
 insert into registry.folders(card,info,editor) values(trim(p_card),p_info,auth.uid()) returning rev into v;
 else
 update registry.folders set info=p_info,editor=auth.uid(),rev=rev+1,modified=now()
 where card=p_card and rev=p_rev returning rev into v;
 if not found then raise exception 'Stale folder'; end if;
 end if;
 insert into registry.audit(actor,action) values(auth.uid(),'folder.saved:'||p_card||':'||v);
 return v;
end $$;

create function public.qs_comment(p_card text,p_body text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not registry.has_role(array['admin','archivist']) then raise insufficient_privilege; end if;
 insert into registry.folder_comments(card,actor,body) values(p_card,auth.uid(),trim(p_body));
end $$;

create function public.qs_thread(p_card text,p_offset int) returns table(author text,posted timestamptz,body text)
language sql stable security definer set search_path='' as $$
 select u.email::text,c.posted,c.body from registry.folder_comments c left join auth.users u on u.id=c.actor
 where c.card=p_card and (select registry.has_role(array['admin','archivist']))
 order by c.id desc limit 21 offset greatest(0,p_offset);
$$;

alter table registry.photo_checks add column label text check(length(label)<=255),
 add column credit text check(length(credit)<=120),
 add column flag text check(flag in ('pick','reshoot','none'));
create function public.qs_edit_photo(p_path text,p_previous bigint,p_card text,p_shot text,p_status text,p_note text,p_label text,p_credit text,p_flag text)
returns bigint language plpgsql security definer set search_path='' as $$
declare v bigint;
begin
 if not registry.has_role(array['admin','archivist']) then raise insufficient_privilege; end if;
 if not exists(select from registry.folders where card=p_card) then raise exception 'Unknown folder'; end if;
 v:=public.qs_check_photo(p_path,p_previous,p_card,p_shot,p_status,p_note);
 update registry.photo_checks set label=nullif(trim(p_label),''),credit=nullif(trim(p_credit),''),flag=p_flag where id=v;
 return v;
end $$;

create view registry.intake_view as
 select o.name as path,o.user_metadata->>'original_name' as original_name,
 coalesce(c.credit,o.user_metadata->>'credit') as credit,coalesce(c.card,o.user_metadata->>'card','') as card,
 coalesce(c.shot,o.user_metadata->>'shot','other') as shot,coalesce(c.status,'pending') as status,
 c.note,coalesce(c.id,0) as revision,c.label,coalesce(c.flag,'none') as flag,o.created_at as uploaded,
 o.metadata->>'size' as bytes
 from storage.objects o left join lateral (select * from registry.photo_checks where path=o.name order by id desc limit 1) c on true
 where o.bucket_id='archive-private';
revoke all on registry.intake_view from public,anon,authenticated;

create function public.qs_folders(p_query text,p_offset int) returns table(card text,info jsonb,rev int,total bigint,accepted bigint)
language sql stable security definer set search_path='' as $$
 with page as (select * from registry.folders f where (select registry.has_role(array['admin','archivist']))
 and strpos(lower(concat_ws(' ',f.card,f.info->>'title',f.info->>'series',f.info->>'year')),lower(p_query))>0
 order by modified desc,card limit 25 offset greatest(p_offset,0))
 select p.card,p.info,p.rev,count(i.path),count(i.path) filter(where i.status='accepted')
 from page p left join registry.intake_view i on p.card=i.card group by p.card,p.info,p.rev,p.modified order by p.modified desc,p.card;
$$;

create function public.qs_folder_images(p_card text,p_query text,p_status text,p_offset int)
returns setof jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(i) from registry.intake_view i
 where (select registry.has_role(array['admin','archivist'])) and (p_card is null or i.card=p_card)
 and (p_status='' or i.status=p_status or i.flag=p_status)
 and strpos(lower(concat_ws(' ',i.label,i.original_name,i.credit,i.card,i.shot,i.path)),lower(p_query))>0
 order by i.uploaded desc,i.path limit 41 offset greatest(p_offset,0);
$$;

revoke all on function public.qs_save_folder(text,int,jsonb),public.qs_comment(text,text),public.qs_thread(text,int),public.qs_edit_photo(text,bigint,text,text,text,text,text,text,text),public.qs_folders(text,int),public.qs_folder_images(text,text,text,int) from public,anon;
grant execute on function public.qs_save_folder(text,int,jsonb),public.qs_comment(text,text),public.qs_thread(text,int),public.qs_edit_photo(text,bigint,text,text,text,text,text,text,text),public.qs_folders(text,int),public.qs_folder_images(text,text,text,int) to authenticated;
notify pgrst,'reload schema';
commit;
select (select count(*) from registry.assets) works,(select count(*) from registry.folders) folders,
 (select bool_and(relrowsecurity) from pg_class where oid in ('registry.folders'::regclass,'registry.folder_comments'::regclass)) protected,
 has_function_privilege('anon','public.qs_folders(text,int)','execute') anonymous_access;
