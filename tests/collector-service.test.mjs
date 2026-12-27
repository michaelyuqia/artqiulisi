import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {seed} from './buyer-seed.mjs'
import {controls09,testStorage} from './buyer-visibility.mjs'
import {release} from '../scripts/buyer-release13.mjs'
import {migration as admin} from '../scripts/salon-admin.mjs'
import {migration} from '../scripts/collector-service.mjs'
import {newLine} from '../buyer/model.mjs'
import {queueRows} from '../staff/buyer-desk.mjs'

test('Studio service upgrade preserves existing data and access across two projects, indexed inbox and rollback',async t=>{
 const fixture=await controls09(await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:release}),false)
 const {db,user,portal,rpc,change,decide,first}=fixture
 for(const n of [2,3]){
  await user(n)
  await portal({op:'apply',role:'collector',person:'Test '+n})
 }
 await db.exec('reset role')
 await db.exec(admin())
 await user(1)
 const contact=(await rpc({op:'contacts',scope:'buyers'})).rows.find(c=>c.email==='user2@example.invalid')
 await rpc({...await change(first.id,'approve'),settings:{},recipients:[{contact:contact.id,email:contact.email,purpose:'both'}]})
 await user(2)
 assert.deepEqual(await rpc({op:'catalog'}),[])
 await user(1);await decide(first.id,'open')
 await user(2)
 const project={kind:'commercial',locale:'en',org:'A studio',city:'',saved:[],items:[{...newLine(first),placement:'Lobby',notes:'PROJECT INSTRUCTIONS'}]}
 const legacy=await rpc({op:'submit',rev:0,key:randomUUID(),project})
 const saved=await rpc({op:'save',rev:1,project})
 await db.exec('reset role')
 await db.exec('begin;create table registry.buyer_projects(other_id uuid)')
 await assert.rejects(db.exec(migration()),/Unexpected project baseline/)
 await db.exec('rollback')
 await db.exec(migration())
 await assert.rejects(db.exec(migration()),/Unexpected Studio baseline/)
 await db.exec('rollback')
 await user(2)
 assert.deepEqual(await rpc({op:'draft'}),{...saved,projects:[]})
 const create={op:'project_create',name:'Hotel A',locale:'zh',key:randomUUID()}
 const a=await rpc(create), b=await rpc({...create,key:randomUUID(),name:'Hotel B'})
 assert.equal((await rpc(create)).projectId,a.projectId)
 await assert.rejects(rpc({...create,name:'Hotel B'}),/Retry conflict/)
 await assert.rejects(rpc({...create,name:' hotel A ',key:randomUUID()}),/Duplicate project name/)
 assert.notEqual(a.projectId,b.projectId)
 assert.equal(b.projects.length,2)
 const draft={op:'project_draft',projectId:a.projectId}
 const store={...draft,op:'project_save',rev:0,project}
 const send={...store,op:'project_submit',rev:1,key:randomUUID()}
 assert.equal((await rpc(store)).rev,1)
 await assert.rejects(rpc(store),/Stale version/)
 await rpc({...store,projectId:b.projectId,project:{...project,city:'Dallas'}})
 assert.deepEqual((await rpc(draft)).project,project)
 assert.equal((await rpc({...draft,projectId:b.projectId})).project.city,'Dallas')
 const result=await rpc(send)
 assert.equal(result.projectName,create.name)
 assert.equal((await rpc(send)).id,result.id)
 assert.deepEqual(await rpc({op:'lookup',key:send.key}),{id:result.id,projectId:a.projectId})
 await assert.rejects(rpc({...send,projectId:b.projectId}),/Retry conflict/)
 await assert.rejects(rpc({...send,op:'submit',projectId:undefined}),/Retry conflict/)
 assert.equal((await rpc(draft)).project.items.length,0)
 assert.deepEqual((await rpc({op:'draft'})).project,saved.project)
 await user(3)
 for(const p of [draft,store,send,{op:'receipt',id:result.id},{op:'queue',index:true}]){
  await assert.rejects(rpc(p),e=>e.code==='42501')
 }
 assert.deepEqual((await rpc({op:'draft'})).projects,[])
 assert.deepEqual((await rpc({op:'history',index:true})).rows,[])
 await assert.rejects(db.query('select * from registry.buyer_projects'))
 await user(1)
 assert.equal((await rpc({op:'case',id:result.id})).projectName,create.name)
 await rpc({op:'claim',id:legacy.id,rev:1})
 await rpc({op:'note',id:legacy.id,rev:2,line:1,status:'review',text:'HIDDEN NOTE'})
 await rpc({op:'publish',id:legacy.id,rev:3,line:1,status:'needs_info',text:'Visible question',confirmed:true})
 await user(2)
 await rpc({op:'reply',id:legacy.id,rev:4,line:1,text:'Visible answer'})
 // Synthetic receipts with exactly equal timestamps exercise the SQL tie-breaker.
 await db.exec('reset role')
 await db.query(`with batch as (
  insert into registry.buyer_receipts (buyer,contact,retry_key,project,snapshots,created)
  select buyer,contact,gen_random_uuid(),project,snapshots,now() from registry.buyer_receipts,
   generate_series(1,99) where id=$1 returning id)
  insert into registry.buyer_events(receipt,rev,actor,op) select id,1,auth.uid(),'submit' from batch`,[result.id])
 const index=async(op,page,opts={})=>rpc({op,index:true,compact:true,...(page?{before:page.rows.at(-1).id,stamp:page.stamp}:{}),...opts})
 for(const [actor,op] of [[2,'history'],[1,'queue']]){
  await user(actor)
  const page=await index(op)
  assert.equal(page.more,true)
  assert.equal(page.rows.length,100)
  const last=await index(op,page)
  assert.equal(last.more,false)
  assert.equal(last.rows[0].id,legacy.id)
  assert.equal(last.stamp,page.stamp)
  const rows=[...page.rows,...last.rows]
  assert.equal(new Set(rows.map(r=>r.id)).size,101)
  assert.doesNotMatch(JSON.stringify(rows),/HIDDEN NOTE|Visible answer|PROJECT INSTRUCTIONS/)
  if(actor===2){
   assert.doesNotMatch(JSON.stringify(rows),/contactId|coordinator|@example|projectName/)
   const find=(query,filter='all')=>index(op,null,{search:true,query,filter})
   const targeted=await find(legacy.id.toUpperCase(),'review')
   assert.equal(targeted.search,true)
   assert.deepEqual(targeted.rows.map(r=>r.id),[legacy.id])
   assert.equal((await find('','submitted')).rows.length,100)
   assert.equal((await find('HIDDEN NOTE')).rows.length,0)
   assert.equal((await find('Visible answer')).rows.length,0)
   assert.equal((await find('作品','review')).rows.length,1)
  }else{
   assert.equal(queueRows(rows,{filter:'waiting'}).length,1)
   assert.equal((await index(op,null,{contact:randomUUID()})).rows.length,0)
   const desk=(opts={})=>index(op,null,{desk:true,day:'2026-12-26',filter:'all',limit:20,...opts})
   const firstPage=await desk()
   assert.equal(firstPage.total,101)
   assert.equal(firstPage.matches[0].id,legacy.id)
   assert.equal(firstPage.counts.waiting,1)
   assert.equal(firstPage.counts.unassigned,100)
   assert.equal(firstPage.rows.length,20)
   assert.doesNotMatch(JSON.stringify(firstPage),/PROJECT INSTRUCTIONS|HIDDEN NOTE|Visible answer/)
   const cursor={before:firstPage.matches.at(-1),stamp:firstPage.stamp}
   const secondPage=await desk(cursor)
   assert.equal(new Set([...firstPage.matches,...secondPage.matches].map(row=>row.id)).size,40)
   assert.deepEqual((await desk({filter:'waiting',query:'Lobby'})).matches,[{id:legacy.id,line:1}])
   assert.equal((await desk({query:'HIDDEN NOTE'})).total,0)
   assert.equal((await desk({filter:'scheduled'})).total,0)
   assert.equal((await desk({filter:'mine'})).total,1)
   assert.equal((await desk({contact:randomUUID()})).total,0)
   await assert.rejects(desk({...cursor,filter:'waiting'}),/Queue changed/)
   await rpc({op:'publish',id:legacy.id,rev:5,line:1,status:'replied',text:'Thank you',confirmed:true})
   await assert.rejects(index(op,page),/Queue changed/)
   await assert.rejects(desk(cursor),/Queue changed/)
  }
 }
 await decide(first.id,'hide')
 await user(2)
 await assert.rejects(rpc({...send,projectId:b.projectId,key:randomUUID()}),/Selection changed/)
 assert.equal((await rpc({op:'receipt',id:result.id})).projectName,'Hotel A')
 const old=await rpc({op:'receipt',id:legacy.id})
 assert.doesNotMatch(JSON.stringify(old),/HIDDEN NOTE/)
 assert.match(JSON.stringify(old),/Thank you/)
 assert.deepEqual(old.inactive,[1])
 await db.exec('reset role');await db.exec(migration(true))
 await user(2)
 assert.deepEqual(await rpc({op:'receipt',id:legacy.id}),old)
 assert.deepEqual(await rpc({op:'draft'}),saved)
 await assert.rejects(rpc(store))
 await db.exec('reset role');await db.exec(migration())
 await user(2)
 assert.equal((await rpc({...draft,projectId:b.projectId})).project.city,'Dallas')
})
