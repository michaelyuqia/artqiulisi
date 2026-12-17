begin;
alter table registry.access_requests add column phone text;
alter function public.qs_portal(jsonb) set schema registry;
revoke all on function registry.qs_portal(jsonb) from public,anon,authenticated;
create function public.qs_portal(p jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare tel text:=regexp_replace(coalesce(p->>'phone',''),'[ ().-]','','g'); result jsonb;
begin
 if p->>'op'='apply' and p->>'role'='partner' and tel !~ '^[+][1-9][0-9]{7,14}$' then raise exception 'International phone required';end if;
 result:=registry.qs_portal(p);
 if p->>'op'='apply' and p->>'role'='partner' then
 update registry.access_requests set phone=tel where applicant=auth.uid() and state='pending';
 elsif p->>'op'='approved' and p->>'open_room'='true' then
 perform public.qs_room(jsonb_build_object('op','allow','id',p->>'id'));
 end if;
 return result;
end$$;
revoke all on function public.qs_portal(jsonb) from public,anon;
grant execute on function public.qs_portal(jsonb) to authenticated;
commit;
