-- Fragment for scripts/buyer-release13.mjs only. No backfill or automatic grants.
create table registry.buyer_links(
 offer text not null, version integer not null,
 contact uuid not null, buyer uuid not null, access_changed timestamptz not null,
 purpose text not null check(purpose in ('collector','commercial','both')),
 settings jsonb not null, approved_by uuid not null, approved_at timestamptz not null default clock_timestamp(),
 primary key (offer,version,buyer),
 foreign key(offer,version) references registry.buyer_offers(id,version)
);
create index buyer_links_by_contact on registry.buyer_links(contact,offer,version);
alter table registry.buyer_links enable row level security;
create trigger immutable before update or delete on registry.buyer_links
 for each row execute function registry.lock_identity();
-- One verified account must resolve to exactly one approved CRM identity.
-- Preserve the existing receipt linker's matching rule. No access based on a form answer.
create view registry.buyer_contacts_ready as
 -- Studio qs_access stamps each role assignment. A later grant must not revive an earlier invitation.
 select a.id,a.applicant,a.email,a.person,a.org,s.changed as access_changed
 from registry.access_requests a join auth.users u on a.applicant=u.id and a.email=lower(u.email)
 join registry.studio_access s on s.member=u.id and s.email=a.email and s.assigned='collector'
 where a.state in ('approved','registered') and u.email_confirmed_at is not null and u.deleted_at is null
 and (u.banned_until is null or u.banned_until<now())
 and not exists(select from registry.staff f where f.user_id=u.id and f.active)
 and not exists(select from registry.access_requests b where b.applicant=u.id and b.email=a.email
  and b.id<>a.id and b.state in ('approved','registered'));
revoke all on registry.buyer_links,registry.buyer_contacts_ready from public,anon,authenticated;

-- Owner views need all open versions to check image reuse. Only the current buyer's
-- purpose and options appear in buyer records. Neither the list nor staff IDs are projected.
create or replace view registry.buyer_catalog as
 select o.id,o.version,o.asset_id,o.token,
  o.fields||coalesce(l.settings||jsonb_build_object('audience',l.purpose),'{}'::jsonb) fields,
  o.retired,o.actor,o.created
 from registry.buyer_control o
 left join registry.buyer_links l on l.offer=o.id and l.version=o.version and l.buyer=auth.uid()
 where o.eligible and o.decision='open' and
 (registry.buyer_audience()='owner' or (registry.buyer_audience()='collector' and
 exists(select from registry.buyer_contacts_ready c where c.id=l.contact and c.applicant=l.buyer and c.access_changed=l.access_changed)));

create function registry.buyer_bind(x registry.buyer_control,p jsonb) returns void
language plpgsql set search_path='' as $$
declare cfg jsonb:=p->'settings'; v jsonb; who uuid; granted_at timestamptz; maximum numeric;
begin
 if registry.buyer_audience() is distinct from 'owner' then raise insufficient_privilege;end if;
 if jsonb_typeof(p->'recipients') is distinct from 'array'
  or jsonb_array_length(p->'recipients') not between 1 and 50 then raise exception 'Choose verified contacts';end if;
 if x.fields->>'tier'='1' then
  if cfg is distinct from '{}'::jsonb then raise exception 'Invalid customization';end if;
 else
  if jsonb_typeof(cfg) is distinct from 'object' or (cfg-array['frames','maxCm'])<>'{}'
   or jsonb_typeof(cfg->'frames') is distinct from 'array'
   or jsonb_array_length(cfg->'frames')>3 or not (cfg->'frames'<@'["A","B","C"]'::jsonb)
   or (select count(distinct f) from jsonb_array_elements(cfg->'frames') f)<>jsonb_array_length(cfg->'frames')
   then raise exception 'Invalid customization';end if;
  maximum:=(cfg->>'maxCm')::numeric;
  if (cfg?'maxCm' and (jsonb_typeof(cfg->'maxCm')<>'number' or maximum<=0))
   or (x.fields->>'tier'='3' and (maximum is null or maximum>200)) then raise exception 'Invalid measurement';end if;
 end if;
 for v in select value from jsonb_array_elements(p->'recipients') loop
  select c.applicant,c.access_changed into who,granted_at from registry.buyer_contacts_ready c
    where c.id=(v->>'contact')::uuid and c.email=v->>'email';
  if who is null or coalesce(v->>'purpose','') not in ('collector','commercial','both')
    then raise exception 'Choose verified contacts';end if;
  insert into registry.buyer_links(offer,version,contact,buyer,access_changed,purpose,settings,approved_by)
   values(x.id,x.version,(v->>'contact')::uuid,who,granted_at,v->>'purpose',cfg,auth.uid());
 end loop;
end$$;
revoke all on function registry.buyer_bind(registry.buyer_control,jsonb) from public,anon,authenticated;
