begin;
create table registry.baker_stories(
 id uuid primary key default gen_random_uuid(),
 card text not null references registry.folders(card) check(card ~ '^BH-0[1-5]$'),
 author uuid not null, created timestamptz default now() not null,
 recording text, raw_text text not null, zh text not null, en text not null,
 state text not null default 'pending' check(state in ('pending','published','withdrawn')),
 reviewer uuid, reviewed timestamptz, live_zh text, live_en text, live_title text
);
create unique index baker_live on registry.baker_stories(card) where state='published';
alter table registry.baker_stories enable row level security;
revoke all on registry.baker_stories from public,anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit) values('baker-voice','baker-voice',false,25000000);
create policy baker_upload on storage.objects for insert to authenticated with check(
 bucket_id='baker-voice' and registry.has_role(array['admin','archivist','photographer'])
 and split_part(name,'/',1)=auth.uid()::text and name ~ '^[a-f0-9-]{36}/BH-0[1-5]/[a-f0-9-]{36}[.](wav|mp3|ogg|m4a|webm|aac|opus|flac)$');
create policy baker_listen on storage.objects for select to authenticated using(
 bucket_id='baker-voice' and (registry.has_role(array['admin','archivist']) or
 (registry.has_role(array['photographer']) and split_part(name,'/',1)=auth.uid()::text)));
create function public.qs_baker_story(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); k text:=p->>'card'; op text:=p->>'op'; t text; audio text:=nullif(p->>'audio','');
 is_owner boolean; item registry.baker_stories; z text:=trim(coalesce(p->>'zh','')); e text:=trim(coalesce(p->>'en',''));
begin
 if k is null or k !~ '^BH-0[1-5]$' then raise exception 'Unknown card';end if;
 if op='read' then
  return (select jsonb_build_object('title',live_title,'zh',live_zh,'en',live_en) from registry.baker_stories where card=k and state='published');
 end if;
 if me is null or not registry.has_role(array['admin','archivist','photographer']) then raise insufficient_privilege;end if;
 is_owner:=registry.has_role(array['admin']) and exists(select from registry.portal_owner where uid=me);
 select info->>'title' into strict t from registry.folders where card=k;
 if op='list' then
  return jsonb_build_object('owner',is_owner,'title',t,'items',coalesce((select jsonb_agg(to_jsonb(x) order by x.created desc) from
   (select * from registry.baker_stories where card=k and (author=me or registry.has_role(array['admin','archivist'])) order by (state='published') desc,created desc limit 40)x),'[]'::jsonb));
 elsif op='submit' then
  if length(z)+length(e)>24000 or length(coalesce(p->>'raw',''))>16000 or (audio is null and z='' and e='' and coalesce(p->>'raw','')='') then raise exception 'Check text';end if;
  if audio is not null and (not starts_with(audio,me::text||'/'||k||'/') or not exists(select from storage.objects where bucket_id='baker-voice' and name=audio)) then raise exception 'Invalid source';end if;
  insert into registry.baker_stories(card,author,recording,raw_text,zh,en) values(k,me,audio,coalesce(p->>'raw',''),z,e) returning * into item;
  return to_jsonb(item);
 end if;
 if not is_owner then raise insufficient_privilege;end if;
 perform pg_advisory_xact_lock(hashtext('baker-story-'||k));
 select * into strict item from registry.baker_stories where id=(p->>'id')::uuid and card=k for update;
 if op='publish' and item.state='pending' and p->>'confirmed'='true' and z<>'' and e<>'' and length(z)+length(e)<=24000 then
  if (select id from registry.baker_stories where card=k and state='published') is distinct from (p->>'previous')::uuid then raise exception 'Refresh first';end if;
  update registry.baker_stories set state='withdrawn' where card=k and state='published';
  update registry.baker_stories set live_zh=z,live_en=e,live_title=t,state='published',reviewer=me,reviewed=now() where id=item.id;
 elsif op='withdraw' and item.state='published' then
  update registry.baker_stories set state='withdrawn',reviewer=me,reviewed=now() where id=item.id;
 else raise exception 'Review required';end if;
 return 'true'::jsonb;
end$$;
revoke all on function public.qs_baker_story(jsonb) from public;
grant execute on function public.qs_baker_story(jsonb) to anon,authenticated;
notify pgrst,'reload schema';
commit;
