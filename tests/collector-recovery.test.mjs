// Offline rehearsal only. SQL runs inside PostgreSQL WASM with fake sessions,
// RLS-protected Storage metadata and an independent, in-memory object archive.
// No URLs, user files or credentials are accepted by this test.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {PGlite} from '@electric-sql/pglite'
import {rehearsalSnapshot,photo} from './buyer-preview/linked-db.mjs'
import {delivery} from './buyer-preview/linked-scope.mjs'
import {digest,key} from './buyer-preview/catalogue09.mjs'
import {migration as admin} from '../scripts/salon-admin.mjs'
import {migration} from '../scripts/collector-service.mjs'
import {newLine} from '../buyer/model.mjs'
import {displayFile} from '../buyer/media.mjs'
import {projectCommand,projectIndex,briefItems} from '../buyer/projects.mjs'
import {matchingItems} from '../buyer/requests.mjs'
import {queueRows} from '../staff/buyer-desk.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const forbidden={code:'42501'}
function sessions(db){
 // Resolve identity per transaction, including the test session check in
 // registry.buyer_audience. Never change connection-wide session state.
 const actor=n=>p=>db.transaction(async tx=>{
  await tx.exec("set local role authenticated")
  await tx.query("select set_config('test.uid',$1,true),set_config('test.sid',$2,true)",[
   '00000000-0000-4000-8000-00000000000'+n,'00000000-0000-4000-8100-00000000000'+n
  ])
  return (await tx.query('select public.qs_buyer($1::jsonb) as result',[p])).rows[0].result
 })
 return {a:actor(2),b:actor(3),staff:actor(1),media:delivery(db).media}
}

async function counts(db){
 return (await db.query(`select
 (select count(*)::int from registry.buyer_receipts) receipts,
 (select count(*)::int from registry.buyer_events) events,
 (select count(*)::int from registry.buyer_project_receipts) links,
 (select count(*)::int from registry.buyer_projects) projects`)).rows[0]
}

function projectRpc(fn,id){
 return (action,params)=>{
  const [op,body]=projectCommand(action,id,params)
  return fn({op,...body})
 }
}

test('Tier 3 project, two-way replies, separate object and database recovery, revocation after restart',async t=>{
 let db=new PGlite({loadDataDir:await rehearsalSnapshot(true)})
 t.after(async()=>{if(!db.closed)await db.close()})
 await db.exec('reset role')
 await db.exec(admin())
 await db.exec(migration())
 const {a,b,staff,media}=sessions(db)
 const [offer]=await a({op:'catalog'})
 assert.equal(offer.tier,3)
 assert.equal(offer.maxCm,200)
 assert.deepEqual(await b({op:'catalog'}),[])
 assert.equal(await media('collector'),true)
 assert.equal(await media('other'),false)
 const fresh=await a({op:'project_create',locale:'zh',key:randomUUID(),name:'示例酒店'})
 const projectId=fresh.projectId
 const run=projectRpc(a,projectId)
 assert.equal(projectIndex(fresh,projectId)[0].id,projectId)
 const line={...newLine(offer),size:200,frame:'B',placement:'大堂',wallWidth:220,wallHeight:140}
 const project={...fresh.project,items:[line]}
 assert.match(briefItems(project,[offer])[0].details,/78\.74 in/)
 for(const [size,unit] of [[200.01,'cm'],[78.75,'in']]){
  await assert.rejects(run('save',{rev:0,project:{...project,items:[{...line,size,unit}]}}),/Invalid measurement/)
 }
 assert.equal((await run('save',{rev:0,project:{...project,items:[{...line,size:78.74,unit:'in'}]}})).rev,1)
 assert.equal((await run('save',{rev:1,project})).rev,2)
 assert.deepEqual((await run('draft')).project,project)
 const submit={rev:2,key:randomUUID(),project}
 // First submission succeeds but its result is lost. Look up then retry it.
 await run('submit',submit)
 const {id}=await a({op:'lookup',key:submit.key})
 assert.ok(id)
 assert.equal((await run('submit',submit)).id,id)
 await assert.rejects(projectRpc(b,projectId)('draft'),forbidden)
 await assert.rejects(b({op:'receipt',id}),forbidden)
 assert.equal((await staff({op:'queue',index:true})).rows[0].id,id)
 await staff({op:'claim',id,rev:1})
 await staff({op:'note',line:1,id,rev:2,status:'review',text:'PRIVATE-REVIEW'})
 await staff({op:'follow',line:1,id,rev:3,due:'2020-01-01',text:'PRIVATE-REMINDER'})
 const publication={op:'publish',id,line:1,rev:4,status:'needs_info',confirmed:true,text:'请确认墙宽。'}
 await staff(publication)
 await assert.rejects(staff(publication),/Stale version/)
 const receipt={op:'receipt',id}
 const view=JSON.stringify(await a(receipt))
 assert.match(view,/请确认墙宽/)
 assert.doesNotMatch(view,/PRIVATE-|@example|contactId/)
 await a({op:'reply',id,line:1,rev:5,text:'Usable width is 220 cm.'})
 const seen=await staff({op:'case',id})
 assert.equal(seen.projectName,'示例酒店')
 assert.match(JSON.stringify(seen),/Usable width is 220 cm/)
 const totals=await counts(db)
 assert.deepEqual(totals,{receipts:1,events:6,links:1,projects:1})

 // The image bytes live outside the database. Model a separate recovery:
 // reject absent or mismatched bytes even when the metadata is intact.
 const archive=gzipSync(photo)
 const snapshot=await db.dumpDataDir('gzip')
 await db.close()
 db=new PGlite({loadDataDir:snapshot})
 const restored=sessions(db)
 const objects=new Map()
 const fetchPhoto=who=>displayFile({storage:{from:bucket=>({
  async download(path){
   assert.equal(bucket,'show-images')
   const bytes=objects.get(path)
   return bytes&&await restored.media(who)
    ?{data:new Blob([bytes],{type:'image/webp'})}
    :{error:Error('Unavailable')}
  }
 })}},key)
 assert.deepEqual(await counts(db),totals)
 assert.equal(await restored.media('collector'),true)
 await assert.rejects(fetchPhoto('collector'),/Image unavailable/)
 objects.set(key,Buffer.from('unrelated test bytes'))
 await assert.rejects(fetchPhoto('collector'),/Image mismatch/)
 objects.set(key,gunzipSync(archive))
 assert.equal(sha(new Uint8Array(await (await fetchPhoto('collector')).arrayBuffer())),digest)
 await assert.rejects(fetchPhoto('other'),/Image unavailable/)
 const history=await restored.a({op:'history',index:true})
 assert.equal(history.rows.length,1)
 assert.deepEqual(matchingItems(history.rows[0],{query:'天坑',filter:'all'}),[1])
 assert.deepEqual((await restored.b({op:'history',index:true})).rows,[])
 const queue=await restored.staff({op:'queue',index:true})
 assert.equal(queueRows(queue.rows,{filter:'waiting'}).length,1)
 assert.equal(queueRows(queue.rows,{filter:'due'}).length,1)
 assert.doesNotMatch(JSON.stringify(queue),/PRIVATE-|Usable width/)
 assert.deepEqual(await restored.staff({op:'case',id}),seen)
 const beforeHide=await restored.a(receipt)
 assert.doesNotMatch(JSON.stringify(beforeHide),/PRIVATE-|@example|contactId/)
 await assert.rejects(restored.b(receipt),forbidden)
 const {offers}=await restored.staff({op:'sources'})
 const o=offers.find(row=>row.id===offer.id)
 await restored.staff({op:'visibility',id:o.id,decision:'hide',stamp:o.stamp,version:o.version,
  confirmed:true,paths:{[o.id]:[o.version,o.stamp]}})
 const afterHide=await db.dumpDataDir('gzip')
 await db.close()
 db=new PGlite({loadDataDir:afterHide})
 const resumed=sessions(db)
 assert.equal(await resumed.media('collector'),false)
 assert.equal(await resumed.media('other'),false)
 assert.deepEqual(await resumed.a({op:'catalog'}),[])
 assert.deepEqual((await resumed.a(receipt)).inactive,[1])
 assert.equal((await resumed.a(receipt)).projectName,seen.projectName)
 assert.equal((await projectRpc(resumed.a,projectId)('submit',submit)).id,id)
 await assert.rejects(projectRpc(resumed.a,projectId)('submit',{...submit,rev:3,key:randomUUID()}),/Selection changed/)
 await assert.rejects(resumed.b(receipt),forbidden)
 assert.deepEqual(await counts(db),totals)
})
