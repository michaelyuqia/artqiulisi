import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from './buyer-preview/lab.mjs'
import {newLine} from '../buyer/model.mjs'
import {publication} from '../staff/buyer-desk.mjs'

test('SDK contract with synthetic inboxes, SQL, image bytes, two buyers and competing reviewer requests',async t=>{
 const {device,bytes}=await lab(t)
 const ok=async request=>{const {data,error}=await request;assert.equal(error,null,error?.message);return data}
 const denied=async request=>assert.equal((await request).error?.code,'42501')
 const a=device(),tab=device(),b=device(),owner=device(),reviewer=device()
 const key='241aa310-0000-4444-8888-601190100000'
 await denied(a.call({op:'lookup',key}))
 await denied(a.call({op:'queue'}))
 assert.ok((await a.request('unexpected@example.invalid')).error)
 for(const [d,n] of [[a,2],[b,3],[owner,1],[tab,2],[reviewer,1]]){
  const email='user'+n+'@example.invalid'
  await ok(d.request(email))
  await denied(d.call({op:'mine'}))
  assert.equal(d.openSample(email).to,email)
  assert.throws(()=>d.openSample(email),/No captured/)
 }
 for(const [d,person] of [[a,'Buyer A'],[b,'Buyer B']]){
  await ok(d.call({op:'apply',role:'collector',person},'qs_portal'))
  await denied(d.call({op:'queue'}))
 }
 const catalog=await ok(a.call({op:'catalog'}))
 assert.equal(catalog.length,3)
 const t3=catalog.find(x=>x.tier===3)
 const img=await ok(a.client.storage.from('show-images').download(t3.image))
 assert.deepEqual(Buffer.from(await img.arrayBuffer()),bytes)
 assert.ok((await a.client.storage.from('archive-private').download('intake/'+'a'.repeat(64)+'.jpg')).error)
 assert.ok((await a.client.storage.from('show-images').download('site/'+'f'.repeat(64)+'.webp')).error)
 const project={kind:'commercial',locale:'en',city:'Test',org:'Sample',items:[
  {...newLine(t3),frame:'B',size:200},{...newLine(catalog.find(x=>x.tier===2)),frame:'C',size:240}]}
 const save={op:'save',project,rev:0}
 await ok(a.call(save))
 const edits=await Promise.all([a,tab].map((d,i)=>d.call({...save,rev:1,project:{...project,city:'Site '+i}})))
 assert.equal(edits.filter(x=>!x.error).length,1)
 assert.equal(edits.filter(x=>x.error?.message==='Stale version').length,1)
 const draft=await ok(tab.call({op:'draft'}))
 assert.equal(draft.rev,2)
 assert.deepEqual(draft.project,edits.find(x=>x.data).data.project)
 const send={op:'submit',key,...draft}
 const [receipt,retry]=await Promise.all([a,tab].map(d=>ok(d.call(send))))
 assert.deepEqual(receipt,retry)
 const {id}=receipt
 const lookup={op:'lookup',key}
 assert.deepEqual(await ok(tab.call(lookup)),{id})
 assert.deepEqual(await ok(b.call(lookup)),{id:null})
 assert.equal((await b.call({op:'mine'})).data.requests.length,0)
 await denied(b.call({op:'receipt',id}))
 await denied(b.call({op:'history',before:id}))
 await denied(a.call({op:'case',id}))
 await denied(b.call({op:'reply',id,rev:1,line:1,text:'Wrong account'}))
 const [queued]=await ok(owner.call({op:'queue'}))
 const people=(await ok(owner.call({op:'contacts',scope:'buyers',contact:queued.contactId,receipt:id}))).rows
 assert.equal(people.length,1)
 assert.equal(queued.contactId,people.find(x=>x.person==='Buyer A').id)
 assert.equal(queued.project.city,draft.project.city)
 assert.equal((await ok(owner.call({op:'queue'}))).length,1)
 await ok(owner.call({op:'claim',id,rev:1}))
 const noted=await ok(owner.call({op:'note',id,rev:2,line:2,status:'artist',text:'CONFIDENTIAL'}))
 const pub=publication(noted,noted.lines[1],'needs_info','Which wall?')
 const writes=await Promise.all([owner,reviewer].map(d=>d.call(pub)))
 assert.equal(writes.filter(x=>x.error?.message==='Stale version').length,1)
 const page=await ok(a.call({op:'history'}))
 assert.equal(page.rows.length,1)
 assert.equal(page.rows[0].id,id)
 assert.equal(page.rows[0].lines[1].status,'needs_info')
 assert.doesNotMatch(JSON.stringify(page),/CONFIDENTIAL|Which wall|contactId|messages/)
 const detail=await ok(a.call({op:'receipt',id}))
 assert.doesNotMatch(JSON.stringify(detail),/CONFIDENTIAL|artist|contactId|user1@/)
 const mine=await ok(a.call({op:'mine'}))
 assert.deepEqual(detail.lines,mine.requests[0].lines)
 assert.doesNotMatch(JSON.stringify(mine),/CONFIDENTIAL|artist|contactId|user1@/)
 assert.equal(mine.requests[0].lines[1].messages.length,1)
 assert.equal(mine.requests[0].lines[1].messages[0].text,'Which wall?')
 await ok(a.call({op:'reply',rev:4,line:2,id,text:'The lobby'}))
 assert.equal((await ok(owner.call({op:'queue'})))[0].lines[1].messages.at(-1).text,'The lobby')
 const refreshed=await ok(reviewer.call({op:'case',id}))
 assert.equal(refreshed.rev,5)
 assert.equal(refreshed.lines[1].messages.at(-1).text,'The lobby')
 assert.match(JSON.stringify(refreshed),/CONFIDENTIAL/)
 await ok(owner.call({op:'retire',id:t3.id,version:t3.version,confirmed:true}))
 assert.deepEqual(await ok(a.call({op:'catalog',reference:t3.id})),[])
 assert.deepEqual((await ok(a.call({op:'receipt',id}))).inactive,[1])
 assert.equal((await a.call({...send,key:crypto.randomUUID(),rev:3})).error?.message,'Selection changed')
 assert.equal((await ok(tab.call(send))).id,id)
 assert.equal((await ok(a.call({op:'draft'}))).rev,3)
 a.endSample()
 await denied(a.call({op:'history'}))
 await denied(a.call({op:'receipt',id}))
 await denied(a.call(lookup))
 t.diagnostic(process.env.BUYER_LOCAL_SMTP==='1'?'Loopback SMTP capture enabled':'In-memory mail simulation')
 t.diagnostic('Three synthetic inboxes, five SDK clients. SQL serialized. WebP comparison '+bytes.length+' bytes. One receipt and one published response.')
})

test('Studio queue uses a stable cursor, scopes contact before limiting, and excludes later inserts from older pages',async t=>{
 const {device}=await lab(t)
 const call=async(d,p,name)=>{const {error,data}=await d.call(p,name);assert.equal(error,null,error?.message);return data}
 const [staff,a,b]=[device(),device(),device()]
 for(const [i,d] of [staff,a,b].entries()){
  const email='user'+(i+1)+'@example.invalid'
  await d.request(email)
  d.openSample(email)
  if(i)await call(d,{op:'apply',role:'collector',person:'Shared name'},'qs_portal')
 }
 const work=(await call(a,{op:'catalog'}))[0]
 const project={kind:'collector',locale:'en',items:[newLine(work)]}
 const send=(d,rev)=>call(d,{op:'submit',key:crypto.randomUUID(),rev,project})
 const {id}=await send(b,0)
 for(let n=0;n<22;n++)await send(a,n)
 const first=await call(staff,{op:'queue'})
 assert.equal(first.length,21)
 const rows=(await call(staff,{op:'list'},'qs_portal')).filter(x=>x.person==='Shared name')
 assert.equal(new Set(rows.map(c=>c.id)).size,2)
 const contact=rows.find(c=>c.email==='user3@example.invalid').id
 assert.equal((await a.call({op:'list'},'qs_portal')).error.code,'42501')
 const other=rows.find(c=>c.id!==contact)
 const page=await call(staff,{op:'queue',contact:other.id})
 assert.ok(page.length===21&&page.every(r=>r.contactId===other.id&&r.email===other.email&&r.id!==id))
 assert.deepEqual((await call(staff,{op:'queue',contact})).map(x=>x.id),[id])
 const later=await send(a,22)
 const second=await call(staff,{op:'queue',before:first[19].id})
 assert.equal(second[0].id,first[20].id)
 assert.equal(second.at(-1).id,id)
 const keys=[...first.slice(0,20),...second].map(x=>x.id)
 assert.equal(keys.length,23)
 assert.equal(new Set(keys).size,23)
 assert.ok(!keys.includes(later.id))
 assert.equal((await b.call({op:'queue',before:first[19].id,contact})).error.code,'42501')
})
