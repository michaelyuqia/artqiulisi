begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('work-proof','work-proof',false,50000000,array['application/pdf','video/mp4','video/quicktime','video/webm','image/jpeg','image/png','image/webp']);
create function registry.proof_access(p text) returns boolean language sql stable security definer set search_path='' as $$
 select registry.has_role(array['admin','archivist']) and split_part(p,'/',1)=auth.uid()::text
 and p ~ '^[0-9a-f-]{36}/[0-9]+/[0-9a-f]{64}[.](pdf|mp4|mov|webm|jpg|jpeg|png|webp)$'
 and exists(select from registry.folder_numbers where serial::text=split_part(p,'/',2))
$$;
revoke all on function registry.proof_access(text) from public,anon;
grant execute on function registry.proof_access(text) to authenticated;
create policy proof_add on storage.objects for insert to authenticated with check(bucket_id='work-proof' and registry.proof_access(name));
create policy proof_read on storage.objects for select to authenticated using(bucket_id='work-proof' and registry.has_role(array['admin','archivist']));
create table registry.proof_events(
 id bigint generated always as identity primary key,card text not null references registry.folders(card),
 path text not null, actor uuid not null, entered timestamptz not null default now(),
 state text not null, note text not null
);
create index proof_lookup on registry.proof_events(card,path,id desc);
alter table registry.proof_events enable row level security;
revoke all on registry.proof_events from public,anon,authenticated;
create trigger immutable before update or delete on registry.proof_events for each row execute function registry.lock_identity();
create view registry.work_proofs as
select f.card,o.name as path,o.bucket_id as bucket,o.user_metadata as info,o.created_at as added
from storage.objects o join registry.folder_numbers f on f.serial::text=split_part(o.name,'/',2)
where o.bucket_id='work-proof'
union all
select s.card,o.name,o.bucket_id,o.user_metadata,o.created_at from registry.submissions s join storage.objects o
on starts_with(o.name,'intake/'||s.author||'/'||s.id||'/') where s.card is not null
and ((o.bucket_id='studio-docs' and o.name like '%.pdf') or (o.bucket_id='archive-private' and o.name ~ '[.](mov|mp4|webm)$'));
revoke all on registry.work_proofs from public,anon,authenticated;
create function public.qs_work_proofs(p_card text,p_review jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p text:=p_review->>'path'; decision text:=p_review->>'state'; reason text:=trim(p_review->>'note'); num bigint;
begin
 if not coalesce(registry.has_role(array['admin','archivist']),false) then raise insufficient_privilege;end if;
 select serial into strict num from registry.folder_numbers where card=p_card;
 if p_review is not null then
  if not coalesce(registry.has_role(array['admin']),false) then raise insufficient_privilege;end if;
  perform pg_advisory_xact_lock(hashtext(p_card||p));
  if decision is null or decision not in ('checked','returned') or coalesce(length(reason),0) not between 1 and 500
  or not exists(select from registry.work_proofs w where w.card=p_card and w.path=p)
  or (p_review->>'previous')::bigint is distinct from (select coalesce(max(id),0) from registry.proof_events where card=p_card and path=p)
  then raise exception 'Review invalid or stale'; end if;
  insert into registry.proof_events(card,path,actor,state,note) values(p_card,p,auth.uid(),decision,reason);
 end if;
 return jsonb_build_object('serial',num,'items',(select coalesce(jsonb_agg(to_jsonb(w)||jsonb_build_object('history',
 (select coalesce(jsonb_agg(jsonb_build_object('id',h.id,'state',h.state,'note',h.note,'entered',h.entered,'actor',h.actor) order by h.id desc),'[]')
 from registry.proof_events h where h.path=w.path and h.card=w.card)) order by w.added desc),'[]') from registry.work_proofs w where w.card=p_card));
end$$;
revoke all on function public.qs_work_proofs(text,jsonb) from public,anon;
grant execute on function public.qs_work_proofs(text,jsonb) to authenticated;
commit;
