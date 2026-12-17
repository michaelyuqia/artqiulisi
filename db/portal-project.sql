begin;
alter table registry.access_requests add column project_name text;
create function public.qs_apply(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare label text:=trim(p->>'project'); result jsonb;
begin
 if p->>'op' is distinct from 'apply' or length(coalesce(label,'')) not between 2 and 80 then raise insufficient_privilege;end if;
 result:=public.qs_portal(p||jsonb_build_object('project',case lower(label) when 'dallas' then 'Dallas' when 'studio' then 'Studio' when 'baker house' then 'Baker House' else 'Other' end));
 update registry.access_requests set project_name=label where applicant=auth.uid() and state='pending';
 return result;
end$$;
revoke all on function public.qs_apply(jsonb) from public,anon;
grant execute on function public.qs_apply(jsonb) to authenticated;
create function registry.owner_grants() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or exists(select from registry.portal_owner where uid=auth.uid()) then return new;end if;
 if tg_op='INSERT' and new.member=auth.uid() and new.assigned='collector' and new.actor=auth.uid() then return new;end if;
 if tg_op='UPDATE' and old.member is null and new.member=auth.uid() and new.assigned=old.assigned and new.actor=old.actor then return new;end if;
 raise insufficient_privilege;
end$$;
revoke all on function registry.owner_grants() from public,anon,authenticated;
create trigger owner_grants before insert or update on registry.studio_access for each row execute function registry.owner_grants();
commit;
