import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from './buyer-seed.mjs'
import {newLine} from '../buyer/model.mjs'
import {fixture} from './buyer-preview/fixture.mjs'

test('Buyer history scopes cursors, exact receipts, hidden notes and changed visibility across approval boundaries',async t=>{
 const {db,q,user,rpc,portal,third}=await seed(t)
 for(const n of [3,2]){
  await user(n)
  await portal({op:'apply',role:'collector',person:'Test '+n})
  assert.deepEqual(await rpc({op:'history'}),{rows:[],more:false})
 }
 const project={kind:'collector',locale:'en',items:[{...newLine(third),size:200,frame:'B',notes:'Project private'}]}
 const send={op:'submit',key:crypto.randomUUID(),rev:0,project}
 const r=await rpc(send),id=r.id
 assert.equal((await rpc(send)).id,id)
 assert.equal((await rpc({op:'draft'})).rev,1)
 await assert.rejects(rpc({...send,key:crypto.randomUUID()}),/Stale version/)
 await assert.rejects(rpc({...send,project:{...project,city:'Elsewhere'}}),/Retry conflict/)
 await user(1)
 await rpc({op:'claim',id,rev:1})
 await rpc({op:'note',id,rev:2,line:1,status:'review',text:'Hidden staff memo'})
 const staff=await rpc({op:'case',id})
 assert.match(JSON.stringify(staff),/Hidden staff memo/)
 await assert.rejects(rpc({op:'history'}),/insufficient_privilege/)
 await user(2)
 assert.deepEqual((await rpc({op:'catalog',reference:third.id})).map(o=>o.id),[third.id])
 const detail=await rpc({op:'receipt',id})
 assert.deepEqual(detail.inactive,[])
 assert.doesNotMatch(JSON.stringify(detail),/Hidden staff|coordinator|contactId|user1@/)
 const summary=await rpc({op:'history'})
 assert.equal(summary.rows[0].lines[0].status,'review')
 assert.doesNotMatch(JSON.stringify(summary),/Hidden staff|Project private|contactId|image|messages|user1@|termsEn|coordinator/)
 await assert.rejects(rpc({op:'case',id}),/insufficient_privilege/)
 await user(3)
 for(const p of [{op:'receipt',id},{op:'case',id},{op:'history',before:id},{op:'receipt',id:crypto.randomUUID()}])
  await assert.rejects(rpc(p),e=>e.code==='42501')
 assert.equal((await rpc({op:'history',buyer:'00000000-0000-4000-8000-000000000002'})).rows.length,0)
 assert.equal((await rpc({op:'lookup',key:send.key})).id,null)
 await user(4)
 await assert.rejects(rpc({op:'receipt',id}),e=>e.code==='42501')
 await db.exec('set role anon')
 await assert.rejects(rpc({op:'receipt',id}),e=>e.code==='42501')
 await user(2)
 // Add ties after the original receipt. Recover the oldest by key even when off page one.
 await db.exec('reset role')
 await db.exec(`with sample as (select * from registry.buyer_receipts limit 1),
 copies as (insert into registry.buyer_receipts(buyer,contact,retry_key,project,snapshots,created)
 select buyer,contact,gen_random_uuid(),project,snapshots,created+interval '1 minute'
 from sample cross join generate_series(1,24) returning id,buyer)
 insert into registry.buyer_events(receipt,rev,actor,op) select id,1,buyer,'submit' from copies`)
 await user(2)
 const a=await rpc({op:'history'})
 assert.equal(a.rows.length,12);assert.ok(a.more)
 assert.equal(a.rows.some(x=>x.id===id),false)
 assert.equal((await rpc({op:'lookup',key:send.key})).id,id)
 assert.equal((await rpc({op:'receipt',id})).id,id)
 await db.exec("reset role;begin")
 try{
  await db.exec(`insert into registry.buyer_receipts(buyer,contact,retry_key,project,snapshots,created)
   select buyer,contact,gen_random_uuid(),project,snapshots,now()+interval '1 day' from registry.buyer_receipts limit 1`)
  await user(2)
  const b=await rpc({op:'history',before:a.rows.at(-1).id})
  assert.equal(b.rows.length,12);assert.ok(b.more)
  const c=await rpc({op:'history',before:b.rows.at(-1).id})
  assert.deepEqual(c.rows.map(x=>x.id),[id]);assert.equal(c.more,false)
  assert.equal(new Set([...a.rows,...b.rows,...c.rows].map(x=>x.id)).size,25)
 }finally{await db.exec('rollback')}
 await user(1)
 assert.ok(!(await rpc({op:'queue'})).some(x=>x.id===id))
 assert.equal((await rpc({op:'case',id})).rev,3)
 await rpc({op:'retire',id:third.id,version:1,confirmed:true})
 assert.ok((await rpc({op:'case',id})).lines[0].changed)
 await user(2)
 assert.ok(!(await rpc({op:'catalog'})).some(o=>o.id===third.id))
 assert.deepEqual(await rpc({op:'catalog',reference:third.id}),[])
 assert.deepEqual((await rpc({op:'receipt',id})).inactive,[1])
 await assert.rejects(rpc({...send,key:crypto.randomUUID(),rev:1}),/Selection changed/)
 assert.equal((await rpc(send)).id,id)
 assert.equal((await rpc({op:'draft'})).rev,1)
 await user(1)
 await q("select public.qs_access('user2@example.invalid','disabled')")
 await user(2)
 for(const op of ['history','draft','receipt','lookup'])
  await assert.rejects(rpc({op,id,key:send.key}),e=>e.code==='42501')
})

test('Preview recovers an older interrupted submission without copying staff data or sending twice',async()=>{
 const client=fixture()
 client.signIn()
 const rpc=async p=>{const {data,error}=await client.rpc('qs_buyer',{p});if(error)throw Error(error.message);return data}
 const first=(await rpc({op:'catalog'}))[0]
 const project={kind:'collector',locale:'en',items:[newLine(first)]}
 const send={op:'submit',key:crypto.randomUUID(),rev:0,project}
 client.loseReceipt()
 await assert.rejects(rpc(send),/Network/)
 const {id}=await rpc({op:'lookup',key:send.key})
 for(let rev=1;rev<=12;rev++)await rpc({...send,key:crypto.randomUUID(),rev})
 const page=await rpc({op:'history'})
 assert.equal(page.rows.length,12);assert.equal(page.more,true)
 assert.equal((await rpc({op:'history',before:page.rows[11].id})).rows[0].id,id)
 assert.equal((await rpc(send)).id,id)
 assert.equal((await rpc({op:'draft'})).rev,13)
 client.retire(first.id)
 assert.deepEqual((await rpc({op:'receipt',id})).inactive,[1])
 assert.doesNotMatch(JSON.stringify(page),/data:image/)
})
