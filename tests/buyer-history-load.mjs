// No network. Closed-loop clients share one serialized PGlite session and identity.
// Latency includes queuing and result decoding. Never infer database capacity from this.
import assert from 'node:assert/strict'
import {seed} from './buyer-seed.mjs'
import {newLine} from '../buyer/model.mjs'
const {db,user,rpc,portal,third}=await seed()
const bytes=x=>Buffer.byteLength(JSON.stringify(x))
const round=x=>Math.round(x*100)/100
try{
 await user(2)
 await portal({op:'apply',role:'collector',person:'Load fixture'})
 const project={kind:'collector',locale:'en',items:[{...newLine(third),size:200,frame:'B'}]}
 const send={op:'submit',project,key:crypto.randomUUID(),rev:0}
 const {id}=await rpc(send)
 await db.exec(`reset role;
 with sample as (select * from registry.buyer_receipts limit 1),
 copies as (insert into registry.buyer_receipts(buyer,contact,retry_key,project,snapshots,created)
 select buyer,contact,gen_random_uuid(),project,snapshots,created
 from sample cross join generate_series(1,999) returning id,buyer)
 insert into registry.buyer_events(receipt,rev,actor,op) select id,1,buyer,'submit' from copies;
 analyze registry.buyer_receipts; analyze registry.buyer_events`)
 await user(2)
 const mine=await rpc({op:'mine'}),draft=await rpc({op:'draft'}),history=await rpc({op:'history'})
 assert.equal(mine.requests.length,1000)
 const seen=new Set()
 let before,pages=0
 do{
  const data=await rpc({op:'history',before})
  for(const row of data.rows){assert.ok(!seen.has(row.id));seen.add(row.id)}
  before=data.more?data.rows.at(-1).id:null
  pages++
 }while(before)
 assert.equal(seen.size,1000)
 console.log(JSON.stringify({engine:'PGlite, serialized',node:process.version,pages,unique:seen.size,
  bytes:{legacy:bytes(mine),draft:bytes(draft),history:bytes(history),receipt:bytes(await rpc({op:'receipt',id}))}}))
 const mix=[{op:'history'},{op:'history',before:history.rows.at(-1).id},{op:'draft'},{op:'receipt',id},send]
 for(const call of mix)await rpc(call)
 async function run(label,clients,total,actions){
  const times=[],errors=[]
  let i=0
  async function worker(){
   while(i<total){
    const p=actions[i++%actions.length]
    const t=performance.now()
    try{
     const x=await rpc(p)
     if(p.op==='history')assert.equal(x.rows.length,12)
     if(p.op==='draft')assert.equal(x.rev,1)
     if(p.op==='submit'||p.op==='receipt')assert.equal(x.id,id)
    }catch(e){errors.push(e.code||e.name)}
    times.push(performance.now()-t)
   }
  }
  const start=performance.now()
  await Promise.all(Array.from({length:clients},worker))
  const elapsed=performance.now()-start
  times.sort((a,b)=>a-b)
  const pct=p=>round(times[Math.ceil(times.length*p/100)-1])
  console.log(JSON.stringify({label,clients,total,ms:round(elapsed),callsPerSecond:round(total*1000/elapsed),
   p50ms:pct(50),p95ms:pct(95),p99ms:pct(99),errors:errors.length}))
  assert.deepEqual(errors,[])
 }
 await run('legacy mine',1,20,[{op:'mine'}])
 await run('first history page',1,100,[mix[0]])
 for(const clients of [1,5,20])await run('equal mix first, next, draft, exact receipt, submit replay',clients,300,mix)
 assert.equal((await rpc({op:'mine'})).requests.length,1000)
 assert.equal((await rpc({op:'draft'})).rev,1)
 await db.exec(`reset role;
 insert into registry.buyer_events(receipt,rev,actor,line,op,status,body)
 select id,n,buyer,1,'reply','review',repeat('x',500)
 from registry.buyer_receipts cross join generate_series(2,501) n where retry_key='${send.key}';
 analyze registry.buyer_events`)
 await user(2)
 const full={op:'receipt',id},recent={...full,recent:true}
 const size=async op=>bytes(await rpc(op))
 assert.equal((await rpc(recent)).lines[0].messages.length,12)
 console.log({messages:500,characters:500,fullBytes:await size(full),recentBytes:await size(recent)})
 await run('500 messages',1,30,[full])
 await run('12 recent',1,100,[recent])
 await run('12 recent',10,100,[recent])
 await user(1)
 const queue={op:'queue',contact:(await rpc({op:'case',id})).contactId}
 // Exact queue comparison under 500 messages on the first row.
 await db.exec(`reset role;
 insert into registry.buyer_events(receipt,rev,actor,line,op,status,body)
 select id,n,buyer,1,'reply','review',repeat('x',500) from
 (select * from registry.buyer_receipts order by created desc,id desc limit 1) r
 cross join generate_series(2,501) n on conflict do nothing`)
 await user(1)
 const compact={...queue,compact:true}
 console.log({queueFull:await size(queue),queueSummary:await size(compact)})
 await run('CRM queue full',1,20,[queue])
 await run('CRM queue summary',1,20,[compact])
 console.log('PASS 180 replay calls in timed mix, one original receipt for the key. No new receipt or draft revision.')
}finally{await db.close()}
