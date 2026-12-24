// Opt-in manual CI job on its OWN fresh, throwaway Postgres service, never hosted data.
// Keep separate from tests/concurrency.mjs, which initializes its own registry.
// No connection is attempted unless all explicit gates pass.
import pg from 'pg'
import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
import {populateDisposableFixture} from './buyer-seed.mjs'
import {controls09,testStorage} from './buyer-visibility.mjs'
import {release} from '../scripts/buyer-release13.mjs'
import {prepareRace} from './buyer-preview/race-access.mjs'
import {newLine} from '../buyer/model.mjs'
import {publication} from '../staff/buyer-desk.mjs'

const env=process.env
if(env.CI!=='true'||env.GITHUB_ACTIONS!=='true'||env.GITHUB_REPOSITORY!=='michaelyuqia/artqiulisi'||
   env.GITHUB_EVENT_NAME!=='workflow_dispatch'||env.QS_DISPOSABLE_BUYER_DB!=='fresh-postgres-17'||
   !env.PGPASSWORD||env.DATABASE_URL||env.SUPABASE_URL||env.PGHOST||env.PGSERVICE||env.PGOPTIONS){
 console.error('BLOCKED: requires an explicitly provisioned disposable CI job')
 process.exitCode=2
}else{
 const sessions=[]
 try{
  for(let i=0;i<3;i++){
   const client=new pg.Client({host:'127.0.0.1',port:5432,database:'buyer_ci_disposable',
    user:'postgres',ssl:false,connectionTimeoutMillis:3000,statement_timeout:10000,application_name:'buyer-ci-'+i})
   await client.connect()
   sessions.push(client)
  }
  const [one,two,observer]=sessions
  const execute=async(client,sql,params)=>(await client.query(sql,params)).rows[0]
  const check=await execute(observer,`select current_database()='buyer_ci_disposable'
   and current_setting('server_version_num')::int between 170000 and 179999
   and not exists(select from pg_namespace where nspname in ('registry','storage','auth'))
   and not exists(select from pg_roles where rolname in ('anon','authenticated'))
   and not exists(select from pg_class where relnamespace='public'::regnamespace)
   and not exists(select from pg_proc where pronamespace='public'::regnamespace) as ok`)
  assert.equal(check.ok,true,'Expected an empty, independent service')
  const db={exec:s=>one.query(s),query:(s,p)=>one.query(s,p)}
  const fixture=await controls09(await populateDisposableFixture(
   db, x=>x.exec(testStorage), release, async x=>{
    await assert.rejects(x.exec(release.replace(/commit;\s*$/,'select 1/0; commit;')), e=>e.code==='22012')
    await x.exec('rollback')
    const state=await execute(observer,`select to_regprocedure('public.qs_buyer(jsonb)') is null
      and to_regclass('registry.buyer_receipts') is null
      and to_regprocedure('public.qs_portal(jsonb)') is not null as restored`)
    assert.equal(state.restored,true)
   }),false)
  const {user,first,change,decide}=fixture
  await prepareRace(fixture)
  await two.query("set test.uid='00000000-0000-4000-8000-000000000002';set test.sid='00000000-0000-4000-8100-000000000002';set role authenticated")
  const rpc=async(client,p)=>(await execute(client,'select public.qs_buyer($1::jsonb) as result',[p])).result
  const race=async(label,lead,follow,expected,abort=false)=>{
   await one.query('begin isolation level read committed')
   const winner=await rpc(one,lead)
   const waiting=rpc(two,follow).then(data=>({data}),err=>({error:err.message}))
   let seen
   try{
    const deadline=Date.now()+4500
    do{
     seen=await execute(observer,`select $1::int=any(pg_blocking_pids($2::int)) blocked,
      (select locktype from pg_locks where pid=$2 and not granted limit 1) as locktype`,
      [one.processID,two.processID])
     if(seen.blocked&&seen.locktype)break
     await pause(20)
    }while(Date.now()<deadline)
    assert.ok(seen.blocked&&seen.locktype,'No observed lock wait')
    await one.query(abort?'rollback':'commit')
   }catch(e){await one.query('rollback');await waiting;throw e}
   const result=await waiting
   if(expected)assert.equal(result.error,expected)
   else if(abort){
    assert.ok(result.data?.id&&result.data.id!==winner.id)
    assert.equal((await rpc(two,{op:'lookup',key:follow.key})).id,result.data.id)
    assert.equal((await execute(observer,'select count(*)::int n from registry.buyer_receipts where id=$1',[winner.id])).n,0)
   }else assert.equal(result.data?.id,winner.id)
   console.log(JSON.stringify({label,order:'A writes, B waits, observer sees blocker, A '+(abort?'rolls back':'commits')+', B completes',
    blocker:one.processID,waiter:two.processID,lock:seen.locktype,outcome:expected||(abort?'B creates sole receipt':'same receipt')}))
   return abort?result.data:winner
  }
  const project={kind:'collector',locale:'en',items:[newLine(first)]}
  const save={op:'save',rev:0,project}
  await race('competing edits',save,{...save,project:{...project,city:'Second'}},'Stale version')
  const send={op:'submit',rev:1,project,key:crypto.randomUUID()}
  const receipt=await race('same retry key',send,send)
  const next={...send,key:crypto.randomUUID(),rev:2}
  await race('different keys same revision',next,{...next,key:crypto.randomUUID()},'Stale version')
  const rollback={...send,key:crypto.randomUUID(),rev:3}
  await race('first submit aborted, waiting retry wins',rollback,rollback,null,true)
  await user(1)
  const claimed=await rpc(one,{op:'claim',id:receipt.id,rev:1})
  await race('reviewer reply versus withdrawal',publication(claimed,claimed.lines[0],'needs_info','Which wall?'),
   {op:'withdraw',id:receipt.id,line:1,rev:2},'Stale version')
  assert.ok((await rpc(two,{op:'catalog'})).some(x=>x.id===first.id))
  const hide=await change(first.id,'hide')
  await race('hide after buyer preflight',hide,{...send,key:crypto.randomUUID(),rev:4},'Selection changed')
  assert.ok(!(await rpc(two,{op:'catalog'})).some(x=>x.id===first.id))
  await decide(first.id,'open')
  await race('retirement after buyer preflight',{op:'retire',id:first.id,version:first.version,confirmed:true},
   {...send,key:crypto.randomUUID(),rev:4},'Selection changed')
  const mine=await rpc(two,{op:'mine'})
  assert.equal(mine.draft.rev,4)
  assert.equal(mine.requests.length,3)
  assert.equal(mine.requests.find(r=>r.id===receipt.id).lines[0].messages.length,1)
  assert.doesNotMatch(JSON.stringify(mine),/contactId|coordinator|candidates/)
  console.log('PASS: 3 connections, 7 observed waits, 3 receipts, one response, no stale submission')
 }finally{await Promise.allSettled(sessions.map(s=>s.end()))}
}
