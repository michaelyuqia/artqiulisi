// Build offline. One first-install transaction. Do not run the fragment on its own.
import {release as baseline} from './buyer-release11.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
if(createHash('sha256').update(baseline).digest('hex')!=='3e8f34910304f7d80daf78e036fce2ead0fcd3d754a2a33b62ddc4e83ba39dc6')throw Error('Unexpected base migration')
let sql=baseline
function before(anchor,body){
 if(sql.split(anchor).length!==2)throw Error('Check migration anchor '+anchor)
 sql=sql.replace(anchor,()=>body+'\n'+anchor)
}
before('create function registry.buyer_download(',`do $access_stamp$
begin
 if not exists(select from pg_attribute where attrelid='registry.studio_access'::regclass
   and attname='changed' and atttypid='timestamptz'::regtype and attnotnull and not attisdropped)
 then raise exception 'Studio access timestamp prerequisite missing';end if;
end $access_stamp$;`)
before('create function registry.buyer_download(',readFileSync(new URL('../db/buyer-links.sql',import.meta.url),'utf8'))
// Serialize approvals and submissions against existing Studio contact changes.
// Shared locks allow buyers to submit in parallel and precede the publish lock.
before(" if op='catalog' then\n  if audience",` if op in ('submit','visibility','save') then
  perform pg_advisory_xact_lock_shared(hashtext('studio.access'));
  audience:=registry.buyer_audience();
 end if;`)
before("  select * into x from registry.buyer_control where id=p->>'id';",`  if registry.buyer_audience() is distinct from 'owner' then raise insufficient_privilege;end if;`)
before("  t:=(offer->>'tier')::int;",`  if offer->>'audience' is null or offer->>'audience' not in ('both',project->>'kind')
   then raise exception 'Check project type';end if;
  if item->>'frame' in ('A','B','C') and not coalesce((offer->'frames')?(item->>'frame'),false)
   then raise exception 'Invalid customization';end if;
  if (item->>'size')::numeric * (case item->>'unit' when 'in' then 2.54 else 1 end) > (offer->>'maxCm')::numeric
   then raise exception 'Invalid measurement';end if;`)
before("  return data||jsonb_build_object('controls'",`  data:=data||jsonb_build_object('namedAccess',true,'links',(
   select coalesce(jsonb_agg(jsonb_build_object('id',l.offer,'version',l.version,'contact',l.contact,
    'email',c.email,'person',c.person,'purpose',l.purpose,'settings',l.settings,'valid',c.id is not null)
    order by l.offer,l.contact),'[]') from registry.buyer_links l
    join registry.buyer_latest a on a.id=l.offer and a.version=l.version
    left join registry.buyer_contacts_ready c on c.id=l.contact and c.applicant=l.buyer and c.access_changed=l.access_changed
    where not a.retired));`)
before("   if cmd='open' and exists(select from registry.buyer_catalog",`   if cmd='approve' then perform registry.buyer_bind(x,p);end if;
   if cmd='open' and (not exists(select from registry.buyer_links l where l.offer=x.id and l.version=x.version)
    or exists(select from registry.buyer_links l where l.offer=x.id and l.version=x.version
     and not exists(select from registry.buyer_contacts_ready c where c.id=l.contact and c.applicant=l.buyer and c.access_changed=l.access_changed)))
   then raise exception 'Choose verified contacts';end if;`)
before('-- Abort rather',`do $links$
begin
 if exists(select from registry.buyer_links) or exists(select from pg_roles r where r.rolname in ('anon','authenticated')
 and (has_table_privilege(r.oid,'registry.buyer_links','select,insert,update,delete,truncate')
  or has_table_privilege(r.oid,'registry.buyer_contacts_ready','select')
  or has_function_privilege(r.oid,'registry.buyer_bind(registry.buyer_control,jsonb)','execute')))
 then raise exception 'Unexpected buyer link privileges';end if;
end $links$;`)
export const release=sql
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)process.stdout.write(release)
