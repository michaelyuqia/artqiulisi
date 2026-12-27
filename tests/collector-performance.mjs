// Manual offline benchmark. Uses a fresh PostgreSQL WASM database, synthetic
// identities and one catalogue illustration. No external URL or credentials.
// node --liftoff-only --no-wasm-async-compilation tests/collector-performance.mjs
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
import {rehearsalSnapshot} from './buyer-preview/linked-db.mjs'
import {migration as admin} from '../scripts/salon-admin.mjs'
import {migration} from '../scripts/collector-service.mjs'
import {newLine} from '../buyer/model.mjs'
import {readQueue,queueView,readDeskPage} from '../staff/buyer-desk.mjs'
import {scanRequests,matchingItems} from '../buyer/requests.mjs'

const db=new PGlite({loadDataDir:await rehearsalSnapshot(false)})
const owner='00000000-0000-4000-8000-000000000001'
const total=10000
const rpc=async p=>(await db.query('select public.qs_buyer($1::jsonb) as result',[p])).rows[0].result
const user=n=>db.exec(`reset role;
 set test.uid='00000000-0000-4000-8000-00000000000${n}';
 set test.sid='00000000-0000-4000-8100-00000000000${n}';
 set role authenticated`)
// Clock the RPC inside PostgreSQL as well as across the client bridge.
// The CTE dependencies keep the clocks on opposite sides of the function.
async function firstPage(axis,request,id,verify){
 const timings=[],sql=[]
 for(let i=0;i<=20;i++){
  const start=performance.now()
  const {rows:[{result,ms}]}=await db.query(`with timed as materialized (
    select clock_timestamp() started
   ), response as materialized (
    select started,public.qs_buyer($1::jsonb) as result from timed
   ) select result,extract(epoch from clock_timestamp()-started)::float8 * 1000 as ms from response`,[request])
  timings.push(performance.now()-start)
  sql.push(ms)
  assert.ok(Number.isFinite(ms)&&ms>=0)
  assert.ok(result.stamp)
  assert.equal(result.more,false)
  assert.deepEqual(result.rows.map(row=>row.id),[id])
  assert.doesNotMatch(JSON.stringify(result),/Private reminder|Confirmed at|Please confirm width/)
  await verify(result)
 }
 // First call is reported separately from the 20 repeated calls.
 const p95=values=>Math.round(values.slice(1).sort((a,b)=>a-b)[18])
 console.log(JSON.stringify({scope:axis,receipts:total,matched:1,repeats:20,
  sqlFirstMs:Math.round(sql[0]),sqlP95Ms:p95(sql),
  rpcFirstMs:Math.round(timings[0]),rpcP95Ms:p95(timings)}))
}
async function measure(axis,action){
 const timings=[]
 const call=async p=>{
  const start=performance.now()
  const result=await rpc(p)
  timings.push(performance.now()-start)
  if(timings.length%20===0)console.log(axis,'checked',timings.length,'pages')
  return result
 }
 const started=performance.now()
 await action(call)
 timings.sort((a,b)=>a-b)
 console.log(JSON.stringify({
  environment:'in-memory PGlite, one reader, no concurrent writes',
  scope:axis,receipts:total,pages:timings.length,
  pageP95Ms:Math.round(timings[Math.ceil(timings.length*.95)-1]),
  allPagesAndChecksMs:Math.round(performance.now()-started)
 }))
}
try{
 await db.exec('reset role')
 await db.exec(admin())
 await db.exec(migration())
 await user(2)
 const [work]=await rpc({op:'catalog'})
 const project={kind:'collector',locale:'en',items:[{...newLine(work),size:150,frame:'B'}]}
 const {id}=await rpc({op:'submit',rev:0,key:randomUUID(),project})
 await user(1)
 await rpc({op:'claim',id,rev:1})
 await rpc({op:'follow',id,rev:2,line:1,due:'2020-01-01',text:'Private reminder'})
 await rpc({op:'publish',id,rev:3,line:1,confirmed:true,status:'needs_info',text:'Please confirm width.'})
 // Equal timestamps deliberately exercise the secondary sort key. Ordinary
 // newer receipts are already assigned and do not require a follow-up.
 await db.exec('reset role')
 await db.query(`with generated as (
   insert into registry.buyer_receipts (buyer,contact,retry_key,project,snapshots,created)
   select buyer,contact,gen_random_uuid(),project,snapshots,now()
    from registry.buyer_receipts,generate_series(1,$2::int) where id=$1 returning id,buyer)
  insert into registry.buyer_events(receipt,rev,actor,op)
   select id,1,buyer,'submit' from generated union all
   select id,2,$3::uuid,'claim' from generated`,[id,total-1,owner])
 await db.exec('analyze registry.buyer_receipts;analyze registry.buyer_events')
 await user(2)
 await rpc({op:'reply',id,line:1,rev:4,text:'Confirmed at 150 cm.'})
 await user(1)
 const desk={op:'queue',index:true,desk:true,compact:true,filter:'actions',query:'',day:'2026-12-26',limit:20}
 await firstPage('staff actions',desk,id,async result=>{
  assert.equal(result.desk,true)
  assert.equal(result.total,1)
  assert.deepEqual(result.matches,[{id,line:1}])
  assert.deepEqual(result.counts,{actions:1,waiting:1,due:1,unassigned:0,mine:total})
  const page=await readDeskPage({rpc:async(name,{p})=>{
   assert.equal(name,'qs_buyer')
   assert.deepEqual(p,{...desk,contact:null})
   return {data:result}
  }},desk)
  assert.equal(page.rows[0].r.id,id)
 })
 await measure('staff',async call=>{
  const rows=await readQueue({rpc:async(name,{p})=>{
   assert.equal(name,'qs_buyer')
   return {data:await call(p)}
  }})
  assert.equal(rows.length,total)
  assert.equal(new Set(rows.map(r=>r.id)).size,total)
  assert.equal(rows.at(-1).id,id)
  const priority=queueView(rows,{filter:'actions'})
  assert.equal(priority.rows.length,1)
  assert.equal(priority.rows[0].r.id,id)
  assert.equal(priority.counts.waiting,1)
  assert.equal(priority.counts.due,1)
  assert.doesNotMatch(JSON.stringify(priority),/Private reminder|Confirmed at/)
 })
 await user(2)
 const lookup={op:'history',index:true,search:true,query:id,filter:'all'}
 await firstPage('collector receipt ID',lookup,id,async result=>{
  assert.equal(result.search,true)
  const page=await scanRequests(async p=>{
   assert.deepEqual({op:'history',...p},{...lookup,before:null})
   return result
  },null,()=>true,lookup)
  assert.equal(page.assisted,true)
  assert.equal(page.rows[0].id,id)
 })
 await measure('collector',async call=>{
  const page=p=>call({op:'history',...p})
  let result=null
  do{result=await scanRequests(page,result)}while(result.more)
  assert.equal(result.rows.length,total)
  assert.equal(new Set(result.rows.map(r=>r.id)).size,total)
  assert.equal(result.rows.at(-1).id,id)
  const found=result.rows.filter(r=>matchingItems(r,{query:id}).length)
  assert.equal(found.length,1)
 })
}finally{await db.close()}
