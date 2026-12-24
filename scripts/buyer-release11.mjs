// Offline assembly only. No environment variables, credentials or network.
import {firstInstall} from './assemble-buyer.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const hash=s=>createHash('sha256').update(s).digest('hex')
if(hash(firstInstall+'\n')!=='8391bf6451cc4623c8ad92fe3cf39acba614b1177906e1f75e9b936465c77c42')
 throw Error('Buyer SQL changed. Re-review before preparing this release.')
const checks=readFileSync(new URL('../tests/buyer-preview/preinstall10.sql',import.meta.url),'utf8').trim().replace(/;$/,'')
const probe=`select x.*,
  (select count(*)=1 from registry.portal_owner) as one_owner,
  not has_function_privilege('anon','public.qs_portal(jsonb)','execute') and
  has_function_privilege('authenticated','public.qs_portal(jsonb)','execute') as original_portal_acl,
  to_regprocedure('registry.lock_identity()') is not null as immutable_trigger,
  (select count(*)=3 from pg_policies where schemaname='storage' and tablename='objects'
    and policyname in ('show_upload','show_admin','show_display')) as display_policies
from (
${checks}
) x`
export const precheck=`-- Read-only. Review every false or null result. Also inspect Storage policy definitions.
begin read only;
set local statement_timeout='15s';
${probe};
rollback;
`
const counts=`select jsonb_build_array(coalesce(sum(n_tup_ins),0),coalesce(sum(n_tup_upd),0),coalesce(sum(n_tup_del),0))::text
 from pg_stat_xact_user_tables where schemaname in ('registry','storage','auth','public')`
const before=`-- REVIEW ONLY. Studio collector first install. Never run individual sections.
-- Requires verified target, recovery, policy review and explicit owner approval.
-- The combined transaction includes one NEW authenticated Storage read policy.
begin;
set local lock_timeout='3s';
set local statement_timeout='30s';
do $gate$
declare bad text;
begin
 perform set_config('studio.before_counts',(${counts}),true);
 select string_agg(k,', ' order by k) into bad from (
${probe.replace('-- Caller must open a READ ONLY transaction. A pass still requires manual policy review.','-- Recheck in this migration. The read_only sentinel is only for the standalone probe.')}
 ) p cross join lateral jsonb_each(to_jsonb(p)) as flags(k,v)
 where k<>'read_only' and v is distinct from 'true'::jsonb;
 if bad is not null then raise exception 'Studio preconditions failed: %',bad; end if;
end $gate$;`
const after=`-- Abort rather than commit an unexpected privilege, visibility or data change.
do $gate$
begin
 if current_setting('studio.before_counts') is distinct from (${counts})
 then raise exception 'Unexpected row writes during installation'; end if;
 if has_function_privilege('anon','public.qs_buyer(jsonb)','execute')
 or not has_function_privilege('authenticated','public.qs_buyer(jsonb)','execute')
 or exists(select from pg_roles r where rolname in ('anon','authenticated') and
  (has_schema_privilege(r.oid,'registry','usage') or
   has_function_privilege(r.oid,'registry.buyer_previous(jsonb)','execute')))
 or (select count(*) from pg_class c where c.relnamespace='registry'::regnamespace and c.relkind='r'
  and c.relname in ('buyer_offers','buyer_drafts','buyer_receipts','buyer_events','buyer_visibility')
  and c.relrowsecurity and not exists(select from pg_roles r where rolname in ('anon','authenticated')
   and has_table_privilege(r.oid,c.oid,'select,insert,update,delete,truncate')))<>5
 or exists(select from registry.buyer_offers) or exists(select from registry.buyer_visibility)
 or exists(select from registry.buyer_events) or exists(select from registry.buyer_receipts)
 or exists(select from registry.buyer_drafts)
 then raise exception 'Buyer access or empty state check failed'; end if;
end $gate$;
commit;
`
export const release=firstInstall.replace(/^begin;\nset local lock_timeout='3s';/,()=>before)
 .replace('-- No seed offerings, role mutations, storage policies, delivery jobs or payment actions.','-- Phase A creates no Storage policies. Phase B adds a scoped read policy.')
 .replace('grant execute on function public.qs_buyer(jsonb) to anon,authenticated;', '-- Keep the new RPC closed until the final visibility wrapper is installed.')
 .replace(/commit;\s*$/,()=>after)
export const contain=`-- EMERGENCY ONLY. Separate approval required. Retain every table, file and receipt.
-- Stop buyer RPC access and disable just the added private download policy.
begin;
set local lock_timeout='3s';
set local statement_timeout='15s';
revoke execute on function public.qs_buyer(jsonb) from public,anon,authenticated;
alter policy buyer_display_read on storage.objects using (false);
do $check$
begin
 if has_function_privilege('anon','public.qs_buyer(jsonb)','execute')
 or has_function_privilege('authenticated','public.qs_buyer(jsonb)','execute')
 then raise exception 'Inherited buyer access remains'; end if;
end $check$;
commit;
`
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const out={precheck,release,contain}[process.argv[2]]
 if(typeof out!=='string')throw Error('Specify precheck, release or contain')
 process.stdout.write(out)
}
