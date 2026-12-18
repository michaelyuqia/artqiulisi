begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('show-images','show-images',false,8000000,array['image/webp']);
create table registry.show_versions(
 id bigint generated always as identity primary key, slot text not null,
 actor uuid not null, created timestamptz default now(), action text not null,
 draft jsonb not null, display jsonb, live_id bigint
);
create index shows_slot on registry.show_versions(slot,id desc);
alter table registry.show_versions enable row level security;
revoke all on registry.show_versions from public,anon,authenticated;
create trigger immutable before update or delete on registry.show_versions for each row execute function registry.lock_identity();
create view registry.current_shows as
select v.slot,v.id,v.draft,v.action,coalesce(v.display,l.display) display,case when v.action='publish' then v.id else v.live_id end live_id from
(select distinct on(slot) * from registry.show_versions order by slot,id desc) v
left join registry.show_versions l on l.id=v.live_id;
revoke all on registry.current_shows from public,anon,authenticated;
create function public.qs_show(p_room boolean default false) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if p_room then
  if auth.uid() is null or (public.qs_room()->'live'->>'digest') is null then return '[]'; end if;
 end if;
 return (select coalesce(jsonb_agg(s.display order by s.slot),'[]') from registry.current_shows s
 where s.display is not null and (s.slot='dallas')=p_room);
end$$;
revoke all on function public.qs_show(boolean) from public;
grant execute on function public.qs_show(boolean) to anon,authenticated;
create function public.qs_visible_image(k text) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 if k !~ '^(site|dallas)/[0-9a-f]{64}[.]webp$' then return false;end if;
 return exists(select from jsonb_array_elements(public.qs_show(k like 'dallas/%')) s,
 jsonb_array_elements(s->'items') i where i->>'key'=k);
end$$;
revoke all on function public.qs_visible_image(text) from public;
grant execute on function public.qs_visible_image(text) to anon,authenticated;
create policy show_upload on storage.objects for insert to authenticated with check(bucket_id='show-images' and registry.has_role(array['admin']) and name ~ '^(site|dallas)/[0-9a-f]{64}[.]webp$');
create policy show_admin on storage.objects for select to authenticated using(bucket_id='show-images' and registry.has_role(array['admin']));
create policy show_display on storage.objects for select to anon,authenticated using(case when bucket_id='show-images' then public.qs_visible_image(name) else false end);
create function public.qs_curate(p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare op text:=coalesce(p->>'op','list'); k text:=p->>'slot'; d jsonb:=p->'draft'; i jsonb; pub jsonb; items jsonb:='[]'; n bigint; live bigint; last_id bigint; token text; seen text[]:='{}';
begin
 if not coalesce(registry.has_role(array['admin']),false) then raise insufficient_privilege;end if;
 if op='list' then return (select coalesce(jsonb_agg(to_jsonb(v)-'display'),'[]') from registry.current_shows v); end if;
 if op='history' then return (select coalesce(jsonb_agg(to_jsonb(h) order by h.id desc),'[]') from (select id,action,created,actor,draft from registry.show_versions where slot=k order by id desc limit 40) h); end if;
 if k is null or k !~ '^(hero|featured|recent|dallas|series-[0-9a-f-]{36}|exhibition-[0-9a-f-]{36}|roles)$' or op not in ('save','publish','withdraw') then raise exception 'Invalid action';end if;
 perform pg_advisory_xact_lock(hashtext('curation:'||k));
 select id,live_id into last_id,live from registry.current_shows where slot=k;
 if coalesce(last_id,0) is distinct from (p->>'previous')::bigint then raise exception 'Stale';end if;
 if op='withdraw' then
  if live is null then raise exception 'Not live';end if;
  live:=null;select draft into d from registry.show_versions where id=last_id;
 elsif d is null or jsonb_typeof(d)<>'object' or length(d::text)>250000 then raise exception 'Invalid draft';
 elsif op='publish' then
  if k='roles' or p->>'confirmed' is distinct from 'true' or jsonb_typeof(d->'items') is distinct from 'array'
   or coalesce(length(trim(d->>'zh')),0) not between 1 and 100 or coalesce(length(trim(d->>'en')),0) not between 1 and 100 then raise exception 'Check titles';end if;
  if jsonb_array_length(d->'items') not between 1 and 60 or (k='hero' and jsonb_array_length(d->'items')<>1) then raise exception 'Check count';end if;
  for i in select value from jsonb_array_elements(d->'items') loop
   select a.code into token from registry.work_folders w join registry.assets a on a.id=w.asset_id
   join registry.intake_view m on m.card=w.card join storage.objects o on o.bucket_id='show-images' and o.name=i->>'key'
   where w.card=i->>'card' and m.path=i->>'source' and m.status='accepted' and m.flag<>'reshoot' and m.revision::text=i->>'revision'
   and m.path ~* '[.](jpe?g|webp|png)$' and m.shot not in ('signature','back','evidence','certificate')
   and exists(select from registry.work_history h,jsonb_array_elements(h.evidence) ev where h.card=w.card and h.asset_id=w.asset_id and ev->>'path'=m.path and ev->>'revision'=m.revision::text);
   if token is null or token=any(seen) or coalesce(i->>'key','') !~ (case when k='dallas' then '^dallas/' else '^site/' end||'[0-9a-f]{64}[.]webp$')
    or coalesce(i->>'role','') not in ('cover','hero','detail','installation','simulation')
    or coalesce(length(trim(i->>'zh')),0) not between 1 and 150 or coalesce(length(trim(i->>'en')),0) not between 1 and 150
    or coalesce(i->>'year','') !~ (case when k='recent' then '^[0-9]{4}$' else '^([0-9]{4})?$' end)
    then raise exception 'Check registration, approved image and bilingual details';end if;
   seen:=array_append(seen,token);
   items:=items||jsonb_build_array(jsonb_build_object('zh',i->>'zh','en',i->>'en','year',i->>'year','key',i->>'key','credit',left(i->>'credit',120)));
  end loop;
  pub:=jsonb_build_object('slot',k,'zh',d->>'zh','en',d->>'en','items',items);
 end if;
 insert into registry.show_versions(slot,actor,action,draft,display,live_id) values(k,auth.uid(),op,d,pub,live) returning id into n;
 return jsonb_build_object('id',n);
end$$;
revoke all on function public.qs_curate(jsonb) from public,anon;
grant execute on function public.qs_curate(jsonb) to authenticated;
commit;
