// Upgrade only an exact v1 installation. Reverse restores both previous bodies.
import {release} from './buyer-release13.mjs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
function body(name){
 const pos=release.lastIndexOf((name.startsWith('public.')?'create or replace function ':'create function ')+name+'(')
 const start=release.indexOf('as $$',pos)+5
 const end=release.indexOf('$$;',start)
 if(pos<0||start<5||end<start)throw Error(name)
 return release.slice(start,end)
}
const bind=body('registry.buyer_bind'),rpc=body('public.qs_buyer')
const admin="(current_setting('role')='authenticated' and registry.has_role(array['admin']))"
function change(source,before,after,count=1){
 if(source.split(before).length!==count+1)throw Error('Unexpected migration input '+before)
 return source.replaceAll(before,()=>after)
}
const updatedBind=change(bind,"registry.buyer_audience() is distinct from 'owner'",admin+" is not true")
let next=change(rpc," if op='catalog' then",` if op in ('salon','salon_contacts','offer','sources','visibility') then
  if op='offer' then perform pg_advisory_xact_lock_shared(hashtext('studio.access')); end if;
  if ${admin} is not true then raise insufficient_privilege;end if;
  if op in ('offer','visibility') then
   perform 1 from registry.staff where user_id=auth.uid() and active and role='admin' for share;
   if not found then raise insufficient_privilege;end if;
  end if;
  if op='salon' then return '{"customize":true}'; end if;
  if op='offer' then return registry.buyer_publish(p); end if;
  if op='salon_contacts' then
   if length(trim(coalesce(p->>'search',''))) not between 1 and 160 then raise exception 'Enter a contact';end if;
   return (with matches as (
    select id,email,person,org from registry.buyer_contacts_ready
     where strpos(lower(concat_ws(' ',person,email,org)),lower(trim(p->>'search')))>0
     order by email,id limit 26)
    select jsonb_build_object('more',(select count(*)>25 from matches),
     'rows',coalesce(jsonb_agg(to_jsonb(m)||'{"current":"collector","state":"registered"}'::jsonb order by email,id),'[]'))
    from (select * from matches order by email,id limit 25) m);
  end if;
 end if;
 if op='catalog' then`)
next=change(next,"if audience is distinct from 'owner' then","if "+admin+" is not true then",2)
next=change(next,"if registry.buyer_audience() is distinct from 'owner' then","if "+admin+" is not true then")
next=change(next,"  data:=registry.buyer_previous(p);",`  data:=jsonb_build_object('sources',(select coalesce(jsonb_agg(s.fields||jsonb_build_object('code',s.code,'kind',s.kind,'token',s.token) order by s.code),'[]') from registry.buyer_sources s));`)
next=change(next,"if cmd='open' and exists(select from registry.buyer_catalog","if cmd='open' and exists(select from registry.buyer_control where eligible and decision='open' and")
next=change(next,"and\n      where fields->>'image'","and\n      fields->>'image'")
const hash=s=>createHash('md5').update(s).digest('hex')
export function migration(reverse=false){
 const [a,b,c,d]=reverse?[updatedBind,next,bind,rpc]:[bind,rpc,updatedBind,next]
 return `begin;
set local lock_timeout='3s';
do $check$ begin
 if (select md5(prosrc) from pg_proc where oid='public.qs_buyer(jsonb)'::regprocedure) is distinct from '${hash(b)}'
 or (select md5(prosrc) from pg_proc where oid='registry.buyer_bind(registry.buyer_control,jsonb)'::regprocedure) is distinct from '${hash(a)}'
 then raise exception 'Unexpected Salon baseline';end if;
end $check$;
create or replace function registry.buyer_bind(x registry.buyer_control,p jsonb) returns void
language plpgsql set search_path='' as $$${c}$$;
create or replace function public.qs_buyer(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$${d}$$;
do $guard$ begin
 if has_function_privilege('anon','public.qs_buyer(jsonb)','execute')
 or not has_function_privilege('authenticated','public.qs_buyer(jsonb)','execute')
 or exists(select from pg_roles r where rolname in ('anon','authenticated') and
   (has_schema_privilege(r.oid,'registry','usage') or has_function_privilege(r.oid,'registry.buyer_bind(registry.buyer_control,jsonb)','execute')))
 then raise exception 'Unexpected Salon privileges';end if;
end $guard$;
commit;`
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)process.stdout.write(migration(process.argv[2]==='reverse'))
