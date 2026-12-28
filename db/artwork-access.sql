-- Local first-install extension. Keep buyer rendition access independent of publication.
begin;
create table registry.artwork_access (
 seq bigint generated always as identity primary key,
 asset uuid not null references registry.assets,
 member uuid, action text not null check(action in ('grant','revoke','share')),
 actor uuid not null, decided timestamptz not null default clock_timestamp(), expires timestamptz,
 check ((action='share')=(member is null)),
 check (expires is null or action='grant')
);
create index artwork_access_current on registry.artwork_access(asset,member,seq desc);
alter table registry.artwork_access enable row level security;
revoke all on registry.artwork_access from public,anon,authenticated;
create trigger immutable before update or delete on registry.artwork_access
 for each row execute function registry.lock_identity();

create function public.qs_artwork_access(p_code text,p_action text,p_member uuid,p_until timestamptz default null)
returns bigint language plpgsql security definer set search_path='' as $$
declare a uuid; event_id bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended('buyer.publish',0));
 if registry.buyer_audience() is distinct from 'owner' then raise insufficient_privilege; end if;
 if p_action is null or p_action not in ('grant','revoke','share')
   or (p_action='share')<>(p_member is null)
   or (p_until is not null and (p_action<>'grant' or not isfinite(p_until) or p_until<=clock_timestamp()))
 then raise exception 'Invalid access decision'; end if;
 select id into strict a from registry.assets where code=p_code;
 if p_action<>'revoke' and not exists(select from registry.buyer_control c where c.asset_id=a
  and c.eligible and c.fields->>'image' like 'buyer/%') then raise exception 'Private rendition required'; end if;
 -- A private work with any individual decision cannot later be widened by this endpoint.
 if p_action='share' then
  if exists(select from registry.artwork_access where asset=a) or
    exists(select from registry.buyer_control where asset_id=a and decision='open')
  then raise exception 'Audience already set'; end if;
 elsif exists(select from registry.artwork_access where asset=a and action='share') then
  raise exception 'Already shared';
 end if;
 if p_action='grant' and not exists(
   select from registry.studio_access s join auth.users u on s.member=u.id and s.email=lower(u.email)
   where s.member=p_member and s.assigned='collector' and u.email_confirmed_at is not null
   and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
   and not exists(select from registry.staff where user_id=p_member and active))
 then raise exception 'Active collector required'; end if;
 insert into registry.artwork_access(asset,member,action,actor,expires)
 values(a,p_member,p_action,auth.uid(),p_until) returning seq into event_id;
 return event_id;
end$$;
revoke all on function public.qs_artwork_access(text,text,uuid,timestamptz) from public,anon;
grant execute on function public.qs_artwork_access(text,text,uuid,timestamptz) to authenticated;

-- Both qs_buyer (including reference, draft validation and submit) and
-- buyer_download read this same view. No direct user access to registry.
create or replace view registry.buyer_catalog as
 select c.id,c.version,c.asset_id,c.token,c.fields,c.retired,c.actor,c.created
 from registry.buyer_control c
 where c.eligible and c.decision='open' and (
  registry.buyer_audience()='owner' or
  (registry.buyer_audience()='collector' and (
    c.fields->>'image' ~ '^(site|dallas)/[0-9a-f]{64}[.]webp$'
    or (c.fields->>'image' ~ '^buyer/[0-9a-f]{64}[.]webp$' and (
      exists(select from registry.artwork_access g where g.asset=c.asset_id and g.action='share')
      or (select g.action='grant' and (g.expires is null or g.expires>statement_timestamp())
          from registry.artwork_access g where g.asset=c.asset_id and g.member=auth.uid()
          order by g.seq desc limit 1)
    ))
  ))
 );
commit;
