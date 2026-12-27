// Offline generator only. Never use a first-install migration against an
// existing registry. Rollback restores the original RPC and keeps all rows.
import {migration as salon} from './salon-admin.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const fragment=name=>readFileSync(new URL('../db/collector-'+name+'.sql',import.meta.url),'utf8')
const body=salon().split('create or replace function public.qs_buyer(p jsonb) returns jsonb')[1].split('as $$')[1].split('$$;')[0]
const anchor=" if op='catalog' then"
if(body.split(anchor).length!==2)throw Error('Recheck Salon baseline')
const index=fragment('index').replace('/* STAFF PAGE */',()=>fragment('desk'))
 .replaceAll('/* COMPACT RECEIPT */',()=>fragment('summary'))
const next=body.replace(anchor,()=>index+'\n'+fragment('drafts')+'\n'+anchor)
const hash=sql=>createHash('sha256').update(sql).digest('hex')
export const fingerprints={before:hash(body),after:hash(next)}
export function migration(reverse=false){
 const from=reverse?next:body, to=reverse?body:next
 return `begin;
set local lock_timeout='3s';
set local statement_timeout='30s';
do $check$ begin
 if (select encode(sha256(convert_to(prosrc,'UTF8')),'hex') from pg_proc
  where oid='public.qs_buyer(jsonb)'::regprocedure) is distinct from '${hash(from)}'
 or has_function_privilege('anon','public.qs_buyer(jsonb)','execute')
 or not has_function_privilege('authenticated','public.qs_buyer(jsonb)','execute')
 or exists(select from pg_roles r where rolname in ('anon','authenticated') and
   (has_schema_privilege(r.oid,'registry','usage') or
    has_function_privilege(r.oid,'registry.buyer_previous(jsonb)','execute')))
 then raise exception 'Unexpected Studio baseline'; end if;
end $check$;
${reverse?'':fragment('projects')}
create or replace function public.qs_buyer(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$${to}$$;
do $guard$ begin
 if (select count(*) from pg_class c where c.relnamespace='registry'::regnamespace
     and c.relname in ('buyer_projects','buyer_project_receipts') and c.relkind='r' and c.relrowsecurity
     and not exists(select from pg_roles r where r.rolname in ('anon','authenticated')
       and has_table_privilege(r.oid,c.oid,'select,insert,update,delete,truncate')))<>2
 then raise exception 'Unexpected project privileges';end if;
end $guard$;
commit;`
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
 process.stdout.write(migration(process.argv[2]==='reverse')+'\n')
