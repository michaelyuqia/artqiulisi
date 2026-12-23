// Offline query-shape smoke, never a concurrency or capacity benchmark.
import {seed} from './buyer-seed.mjs'
import {newLine} from '../buyer/model.mjs'
import assert from 'node:assert/strict'
const {db,user,portal,rpc,third}=await seed()
try{
 await user(2)
 await portal({op:'apply',role:'collector',person:'Sample buyer'})
 const project={kind:'collector',locale:'en',items:[{...newLine(third),size:120,frame:'B'}]}
 await rpc({op:'submit',project,key:crypto.randomUUID(),rev:0})
 // Duplicate the synthetic shape in a new, disposable in-memory database only.
 // No hosted connection, no DDL change and no identity outside the fixture.
 await db.exec('reset role')
 await db.exec(`with sample as (select * from registry.buyer_receipts limit 1),
 copies as (insert into registry.buyer_receipts(buyer,contact,retry_key,project,snapshots,created)
 select buyer,contact,gen_random_uuid(),project,snapshots,created
 from sample cross join generate_series(1,999)
 returning id,buyer)
 insert into registry.buyer_events(receipt,rev,actor,op) select id,1,buyer,'submit' from copies`)
 const measure=async p=>{
  const start=performance.now()
  const value=await rpc(p)
  const ms=Math.round(performance.now()-start)
  return {value,ms,bytes:Buffer.byteLength(JSON.stringify(value))}
 }
 await user(1)
 let before,pages=0
 const unique=new Set()
 for(;;){
  const {value,bytes,ms}=await measure({op:'queue',before})
  if(!pages)console.log('First owner response',JSON.stringify({rows:value.length,bytes,ms}))
  assert.ok(value.length<=21)
  for(const row of value.slice(0,20))unique.add(row.id)
  pages++
  if(value.length<=20)break
  assert.ok(pages<51)
  before=value[19].id
 }
 assert.equal(pages,50)
 assert.equal(unique.size,1000)
 console.log('Identical timestamps, cursor traversal',JSON.stringify({pages,unique:unique.size}))
 await user(2)
 const {value,ms,bytes}=await measure({op:'mine'})
 assert.equal(value.requests.length,1000)
 console.log('Buyer history worst-case concentration',JSON.stringify({rows:value.requests.length,bytes,ms}))
}finally{await db.close()}
