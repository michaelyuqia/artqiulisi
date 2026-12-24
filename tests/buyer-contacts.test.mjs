import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from './buyer-seed.mjs'
import {newLine} from '../buyer/model.mjs'

test('Studio contact paging, application summaries, exact receipt lookup and re-authorization',async t=>{
 const {db,user,rpc,portal,q,first}=await seed(t)
 const page=(params={})=>rpc({op:'contacts',...params})
 const denied=f=>assert.rejects(f,e=>e.code==='42501')
 const [a,b]=[{n:2},{n:3}]
 for(const item of [a,b]){
  await user(item.n)
  await portal({op:'apply',role:'collector',person:'Shared name'})
  const project={kind:'collector',locale:'en',items:[newLine(first)]}
  item.receipt=await rpc({op:'submit',project,key:crypto.randomUUID(),rev:0})
  assert.doesNotMatch(JSON.stringify(item.receipt),/contactId|candidates|applicant|@example/)
  await denied(page())
 }
 await user(4);await denied(page())
 await db.exec('reset role;set role anon');await denied(page())
 await user(1)
 const all=await portal({op:'list'})
 for(const person of [a,b])person.id=all.find(x=>x.email==='user'+person.n+'@example.invalid').id
 await db.exec(`reset role;
 insert into registry.access_requests(applicant,email,person,org,requested,state,created,project,purpose,proof)
 select gen_random_uuid(),'qa-'||i||'@example.invalid','Contact '||i,'Group_%','collector','registered',
 '2030-01-01','Baker House','private','private' from generate_series(1,77) i;
 insert into registry.access_requests(applicant,email,person,requested,state,project,phone,mail) values
 (gen_random_uuid(),'guest@example.invalid','Dallas guest','partner','pending','Dallas','111111','accepted'),
 (gen_random_uuid(),'media@example.invalid','Media guest','media','pending','Other',null,'queued');
 set role authenticated`)
 const inbox=await page()
 assert.deepEqual([inbox.pending,inbox.unsent,inbox.rooms,inbox.rows.length,inbox.state],[2,1,1,2,'pending'])
 assert.equal((await page({search:'111111',state:'all'})).rows[0].requested,'partner')
 assert.equal((await page({scope:'buyers',search:'111111'})).rows.length,0)
 const brief=await page({scope:'buyers',search:'GROUP_%'})
 assert.equal(brief.rows.length,25)
 assert.doesNotMatch(JSON.stringify(brief),/purpose|proof|private|phone|decision|applicant/)
 assert.equal((await page({state:'all',search:'_%'})).rows.length,25)
 assert.equal((await page({state:'all',search:'no_%'})).rows.length,0)
 assert.equal((await page({state:'registered',search:'Shared NAME'})).rows.length,2)
 await assert.rejects(page({search:'a'.repeat(161)}),/Invalid contact query/)
 await assert.rejects(page({state:'other'}),/Invalid contact query/)
 const ids=new Set()
 let before
 do{
  const res=await page({state:'all',before})
  assert.ok(res.rows.length<=25)
  for(const row of res.rows){assert.ok(!ids.has(row.id));ids.add(row.id)}
  before=res.more?res.rows.at(-1).id:null
  if(ids.size===25)await db.exec(`reset role;insert into registry.access_requests(applicant,email,person,requested,state,created)
   values(gen_random_uuid(),'later@example.invalid','Later','collector','registered','2031-01-01');set role authenticated`)
 }while(before)
 assert.equal(ids.size,81)
 const focus={receipt:a.receipt.id,contact:a.id}
 assert.equal((await page(focus)).rows[0].id,a.id)
 assert.equal((await page({...focus,contact:b.id})).rows.length,0)
 assert.equal((await page({...focus,receipt:b.receipt.id})).rows.length,0)
 await assert.rejects(page({contact:a.id}),/Invalid contact query/)
 await denied(q("select registry.buyer_contacts('{}') v"))
 await db.exec("reset role;update auth.users set email='changed@example.invalid' where email='user2@example.invalid';set role authenticated")
 assert.equal((await page(focus)).rows.length,0)
 assert.equal((await rpc({op:'queue',contact:a.id})).length,0)
 await db.exec("reset role;update auth.sessions set not_after=now() where user_id=auth.uid();set role authenticated")
 await denied(page(focus))
})

test('An ambiguous match stays restricted until an owner resolves the association',async t=>{
 const {db,user,portal,first,rpc}=await seed(t)
 await user(2)
 await portal({op:'apply',role:'collector',person:'A buyer'})
 await db.exec(`reset role;
 insert into registry.access_requests(applicant,email,person,requested,state)
 values(auth.uid(),'user2@example.invalid','Same buyer second application','partner','approved'),
 (gen_random_uuid(),'user2@example.invalid','Unrelated account','collector','registered');set role authenticated`)
 const {id}=await rpc({op:'submit',rev:0,key:crypto.randomUUID(),project:{kind:'collector',locale:'en',items:[newLine(first)]}})
 await user(1)
 const [r]=await rpc({op:'queue'})
 assert.equal(r.contactId,null)
 assert.equal(r.candidates.length,2)
 assert.doesNotMatch(JSON.stringify(r.candidates),/Unrelated/)
 const chosen=r.candidates[0].id
 const linked=await rpc({op:'link',rev:1,id,contactId:chosen})
 assert.equal(linked.contactId,chosen)
 assert.equal((await rpc({op:'contacts',contact:chosen,receipt:id})).rows.length,1)
 await user(2)
 assert.doesNotMatch(JSON.stringify(await rpc({op:'mine'})),/candidates|contactId|Unrelated|application/)
})
