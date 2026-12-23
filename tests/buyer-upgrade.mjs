// Generate only. No remote targets. Always review both scripts before use.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const old=readFileSync(process.argv[2]||'../buyer-07/db/buyer.sql','utf8')
assert.equal(createHash('sha256').update(old).digest('hex'),'6e3210935b1c61fd2a096bb85cc2455a09f3fa18758acc97a3d45bb560412d64')
const current=readFileSync('db/buyer.sql','utf8')
const extract=text=>{
 const functions={}
 const rest=text.replace(/create function ((?:registry\.buyer_(?:receipt|publish|view)|public\.qs_buyer)\(.*?\)) returns jsonb\nlanguage plpgsql [^\n]+?as \$\$([\s\S]*?)\$\$;\n/g,(sql,sig,body)=>{
  const id=sig.replace(/\b(?:r|staff|mode|p) /g,'').replaceAll(', ',',')
  functions[id]={sql,body}
  return ''
 }).replace('revoke all on function registry.buyer_view(registry.buyer_receipts,boolean,text) from public,anon,authenticated;\n','').replace(/\n+/g,'\n')
 return {rest,functions}
}
const a=extract(old),b=extract(current)
assert.equal(a.rest,b.rest,'Unexpected non-function migration')
const helper='registry.buyer_view(registry.buyer_receipts,boolean,text)'
assert.equal(Object.keys(a.functions).length,3)
assert.ok(b.functions[helper]&&Object.keys(b.functions).length===4)
for(const [part,from,to] of [['upgrade',a,b],['rollback',b,a]]){
 let checks='',changes=''
 for(const [id,{body}] of Object.entries(from.functions)){
  assert.ok(!body.includes('$body$'))
  const access=id.startsWith('public.')?'':'not '
  checks+=` if not exists(select from pg_proc where oid='${id}'::regprocedure
    and prosrc=$body$${body}$body$ and ${access}prosecdef
    and proowner=current_user::regrole and proconfig=array['search_path=""']
    and ${access}has_function_privilege('anon',oid,'execute')
    and ${access}has_function_privilege('authenticated',oid,'execute'))
  then raise exception 'Unexpected buyer function baseline or privileges'; end if;\n`
 }
 for(const [id,{sql}] of Object.entries(to.functions)){
  changes+=id===helper?sql+'revoke all on function '+helper+' from public,anon,authenticated;\n':sql.replace('create function','create or replace function')
 }
 if(part==='rollback'){
  // The old handler only understands original claims. Never silently revert ownership.
  checks+=" if exists(select from registry.buyer_events where op in ('assign','follow') or status='management' or extra->>'scope'='management') then raise exception '08 workflow in use. Preserve backend and forward-fix'; end if;\n"
  changes+='drop function '+helper+';\n'
 }
 const sql=`-- Exact 07/08 transition. Quiesce writers and verify schema and backup first.
begin;
set local lock_timeout='3s';
set local statement_timeout='10s';
select pg_advisory_xact_lock(hashtextextended('buyer.rpc.transition',0));
lock table registry.buyer_events in share mode;
do $guard$
begin
${checks}end
$guard$;
${changes}commit;
`
 writeFileSync('../Buyer-08-'+part+'.sql',sql)
}
