begin;
create table registry.portal_owner (uid uuid primary key);
insert into registry.portal_owner select min(user_id::text)::uuid from registry.staff where active and role='admin' having count(*)=1;
do $$begin if not exists(select from registry.portal_owner) then raise exception 'Identify the existing owner before installation';end if;end$$;
create table registry.access_requests(
 id uuid primary key default gen_random_uuid(), applicant uuid not null, email text not null,
 person text not null, org text, project text, requested text not null check(requested in ('collector','partner','photographer','media','admin')),
 purpose text, proof text, state text not null default 'pending', created timestamptz default now(),
 decision text, reviewer uuid, reviewed timestamptz, mail text, delivery bigint, attempted timestamptz);
create unique index one_open_request on registry.access_requests(applicant) where state='pending';
alter table registry.access_requests enable row level security;
alter table registry.portal_owner enable row level security;
revoke all on registry.access_requests,registry.portal_owner from public,anon,authenticated;
create function public.qs_portal(p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); addr text; op text:=coalesce(p->>'op','mine'); r registry.access_requests;
 owner_ok boolean; role_name text:=p->>'role'; person_name text:=trim(p->>'person'); grant_name text;
begin
 select lower(u.email) into strict addr from auth.users u join auth.sessions z on z.user_id=u.id
 where u.id=who and u.deleted_at is null and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<now())
 and z.id::text=auth.jwt()->>'session_id' and (z.not_after is null or z.not_after>now());
 owner_ok:=exists(select from registry.portal_owner where uid=who) and registry.has_role(array['admin']);
 if op='list' and owner_ok then
 return coalesce((select jsonb_agg(to_jsonb(a)||jsonb_build_object('current',s.assigned) order by a.created desc)
 from registry.access_requests a left join registry.studio_access s on s.member=a.applicant and s.email=a.email),'[]');end if;
 if op='mine' then
 return coalesce((select jsonb_build_object('state',state,'role',requested,'project',project,'decision',decision)
 from registry.access_requests where applicant=who and email=addr order by created desc limit 1),'{}');end if;
 perform pg_advisory_xact_lock(hashtext('studio.access'));
 if op='apply' then
 if exists(select from registry.staff where user_id=who and active) or
 exists(select from registry.studio_access where (email=addr or member=who) and
 (assigned<>'collector' or member is distinct from who or email<>addr or role_name='collector'))
 or exists(select from registry.access_requests where applicant=who and state='pending') then raise insufficient_privilege;end if;
 if length(coalesce(person_name,'')) not between 2 and 100 then raise exception 'name';end if;
 if role_name='collector' then
 insert into registry.studio_access values(addr,'collector',who,who,now());
 insert into registry.access_requests(applicant,email,person,requested,state) values(who,addr,person_name,role_name,'registered');
 else
 if length(trim(coalesce(p->>'org',''))) not between 2 and 150 or length(trim(coalesce(p->>'purpose',''))) not between 10 and 800
 or coalesce(p->>'project','') not in ('Dallas','Studio','Baker House','Other')
 or length(coalesce(p->>'proof',''))>500 or coalesce(p->>'proof','') !~* '^https://[a-z0-9.-]+[.][a-z]{2,}(/[^[:space:]]*)?$'
 then raise exception 'evidence';end if;
 insert into registry.access_requests(applicant,email,person,org,project,requested,purpose,proof,mail)
 values(who,addr,person_name,trim(p->>'org'),p->>'project',role_name,p->>'purpose',p->>'proof','queued');
 end if;
 elsif op in ('approved','rejected') and owner_ok then
 select * into strict r from registry.access_requests where id=(p->>'id')::uuid and state='pending' for update;
 if r.applicant=who or length(trim(coalesce(p->>'decision',''))) not between 2 and 500 then raise insufficient_privilege;end if;
 if op='approved' then
 perform 1 from auth.users where id=r.applicant and lower(email)=r.email and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<now()) for update;
 if not found or p->>'verified' is distinct from 'true' or exists(select from registry.staff where user_id=r.applicant and active)
 or exists(select from registry.studio_access where (member=r.applicant or email=r.email) and (assigned<>'collector' or member is distinct from r.applicant or email<>r.email)) then raise insufficient_privilege;end if;
 grant_name:=case r.requested when 'partner' then 'collector' when 'media' then 'photographer' else r.requested end;
 perform public.qs_access(r.email,grant_name);
 if not exists(select from registry.studio_access where email=r.email and member=r.applicant and assigned=grant_name) then raise insufficient_privilege;end if;
 end if;
 update registry.access_requests set state=op,decision=p->>'decision',reviewer=who,reviewed=now() where id=r.id;
 else raise insufficient_privilege;end if;
 return jsonb_build_object('ok',true);
end$$;
revoke all on function public.qs_portal(jsonb) from public,anon;
grant execute on function public.qs_portal(jsonb) to authenticated;
commit;
