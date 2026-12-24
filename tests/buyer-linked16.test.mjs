import test from 'node:test'
import assert from 'node:assert/strict'
import {openDatabase} from './buyer-preview/linked-db.mjs'
import {newLine} from '../buyer/model.mjs'
test('Shared Studio database — receipt deduplication, competing drafts, account isolation, notes and media withdrawal',async t=>{
 const db=await openDatabase()
 t.after(()=>db.close())
 const a=p=>db.call('collector','qs_buyer',p),b=p=>db.call('other','qs_buyer',p),staff=p=>db.call('crm','qs_buyer',p)
 const catalog={op:'catalog'}
 const [work]=await a(catalog)
 assert.equal(work.id,'tiankeng-t2')
 assert.deepEqual(await b(catalog),[])
 await assert.rejects(b({op:'queue'}))
 assert.deepEqual(await Promise.all(Array.from({length:12},(_,i)=>db.media(i%2?'collector':'other'))),Array.from({length:12},(_,i)=>!!(i%2)))
 const project={kind:'collector',locale:'en',items:[{...newLine(work),frame:'B',size:150}]}
 const save={op:'save',rev:0,project}
 const writes=await Promise.allSettled([a(save),a({...save,project:{...project,city:'Test City'}})])
 assert.equal(writes.filter(w=>w.status==='fulfilled').length,1)
 const rev=(await a({op:'draft'})).rev
 const send={op:'submit',rev,project,key:crypto.randomUUID()}
 const receipts=await Promise.all(Array.from({length:5},()=>a(send)))
 const {id}=receipts[0]
 assert.ok(id&&receipts.every(r=>r.id===id))
 const rows=await staff({op:'queue',compact:true})
 assert.equal(rows.length,1)
 const contacts=(await staff({op:'contacts'})).rows
 const find=n=>contacts.find(r=>r.email==='user'+n+'@example.invalid')
 assert.equal(rows[0].contactId,find(2).id)
 await staff({op:'claim',id,rev:1})
 await staff({op:'note',id,rev:2,line:1,text:'STAFF-ONLY-16',status:'review'})
 await staff({op:'publish',id,rev:3,line:1,text:'Is it 150 cm?',status:'needs_info',confirmed:true})
 const receipt={op:'receipt',id}
 await assert.rejects(b(receipt))
 const own=JSON.stringify(await a(receipt))
 assert.match(own,/Is it 150 cm/)
 assert.doesNotMatch(own,/STAFF-ONLY-16|Private fixture description|contactId/)
 await a({op:'reply',id,rev:4,line:1,text:'Yes, excluding the frame.'})
 assert.match(JSON.stringify(await staff({op:'case',id})),/excluding the frame/)
 async function prepare(id,decision){
  const {offers}=await staff({op:'sources'})
  const o=offers.find(o=>o.id===id)
  const paths=Object.fromEntries(offers.filter(x=>x.code===o.code&&x.decision==='open').map(x=>[x.id,[x.version,x.stamp]]))
  return {op:'visibility',id,decision,confirmed:true,version:o.version,stamp:o.stamp,paths}
 }
 const stale=await prepare(work.id,'hide')
 const invite=await prepare('tiankeng-t1','approve')
 const recipient={contact:find(3).id,email:find(3).email,purpose:'collector'}
 await assert.rejects(staff({...invite,settings:{},recipients:[recipient,{...recipient,email:find(2).email}]}))
 await staff({...invite,settings:{},recipients:[recipient]})
 assert.equal(await db.media('other'),false)
 assert.deepEqual(await b(catalog),[])
 await staff(await prepare('tiankeng-t1','open'))
 assert.equal((await b(catalog))[0].id,'tiankeng-t1')
 assert.equal(await db.media('other'),true)
 await assert.rejects(b(receipt))
 await assert.rejects(staff(stale),/Stale version/)
 await staff(await prepare(work.id,'hide'))
 for(const actor of ['other','collector']){
  assert.equal(await db.media(actor),false)
  assert.deepEqual(await db.call(actor,'qs_buyer',catalog),[])
 }
 assert.deepEqual((await a(receipt)).inactive,[1])
})
test('Separate Tier 3 study — commercial inquiry at 200 cm accepted, oversize rejected',async t=>{
 const db=await openDatabase({edition:true})
 t.after(()=>db.close())
 const a=p=>db.call('collector','qs_buyer',p)
 const [work]=await a({op:'catalog'})
 assert.equal(work.maxCm,200)
 const submit=size=>a({op:'submit',rev:0,key:crypto.randomUUID(),project:{kind:'commercial',org:'QA',locale:'en',items:[{...newLine(work),size,frame:'A'}]}})
 await assert.rejects(submit(201),/Invalid/)
 assert.ok((await submit(200)).id)
})
