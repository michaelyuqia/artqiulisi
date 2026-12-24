// Offline only. Never reads hosted data or grants access in a real project.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seed} from './buyer-seed.mjs'
import {firstInstall} from '../scripts/assemble-buyer.mjs'
import {testStorage,controls09} from './buyer-visibility.mjs'
import {scopedQA} from './buyer-preview/qa-profile.mjs'
import {displayFile} from '../buyer/media.mjs'
import {newLine} from '../buyer/model.mjs'
import {key,digest} from './buyer-preview/catalogue09.mjs'

const load=name=>readFileSync(new URL(name,import.meta.url))
const audit=load('./buyer-preview/preinstall10.sql').toString()
async function inspect(db){
 await db.exec('begin read only')
 try{return (await db.query(audit)).rows[0]}finally{await db.exec('rollback')}
}

test('First-install metadata probe, aborted migration and clean retry on an isolated Studio schema',async t=>{
 const {db}=await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:firstInstall,beforeBuyer:async db=>{
  const before=await inspect(db)
  for(const [k,v] of Object.entries(before))assert.equal(v,true,k)
  await assert.rejects(db.exec(firstInstall.replace(/commit;\s*$/,'select 1/0; commit;')),e=>e.code==='22012')
  await db.exec('rollback')
  assert.deepEqual(await inspect(db),before)
  await db.exec("begin;update storage.buckets set public=true where id='show-images'")
  assert.equal((await db.query(audit)).rows[0].private_display,false)
  await db.exec('rollback')
 }})
 await db.exec('reset role')
 const after=await inspect(db)
 for(const field of ['functions_clear','relations_clear','policy_clear'])assert.equal(after[field],false)
})

test('Catalogue 008 bytes through SQL visibility, collector receipt, CRM link, private note, two-way reply and revocation',async t=>{
 const data=await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:firstInstall})
 const {db,user,rpc,q,portal,decide,curate,live,show}=await controls09(data,false)
 await curate({...show,op:'withdraw',previous:live.id})
 const card='QA-ONLY-008',source='intake/'+digest+'.webp'
 const bytes=load('../public/artworks/tiankeng-panel.webp')
 await q('select public.qs_save_folder($1,0,$2)',[card,{title:'天坑',titleEn:'Stone from Space',medium:'Ceramic',width:'240',height:'120',unit:'cm',description:'STAFF ONLY'}])
 await db.exec('reset role')
 await db.query("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2),('show-images',$3,'{}')",[source,{card},key])
 await user(1)
 await q("select public.qs_check_photo($1,0,$2,'front','accepted','') v",[source,card])
 const inspection=await q("select public.qs_registration($1,'inspect','{}') v",[card])
 const {code}=await q("select public.qs_registration($1,'create',$2) v",[card,{token:inspection.token,confirmed:true,kind:'O',series:'QS-TEST',reason:'synthetic only'}])
 const s=(await rpc({op:'sources'})).sources.find(x=>x.code===code)
 const offer={op:'offer',id:'qa-original',code,source:'qa-008',token:s.token,image:key,confirmed:true,version:0,usage:false,termsEn:'QA only',termsZh:'仅测试',tier:1}
 await assert.rejects(rpc({...offer,tier:3}),/Invalid mapping/)
 await rpc(offer)
 for(const n of [2,3]){await user(n);await portal({op:'apply',role:'collector',person:'Test '+n})}
 await user(1);await decide(offer.id,'approve')
 // Only the Storage transport and login are simulated. Access is evaluated in SQL.
 let active=true
 const client=scopedQA({storage:{from:bucket=>({download:async(name,options,init)=>{
  assert.equal(init.cache,'no-store');assert.equal(name,key)
  await db.query("select set_config('test.operation','storage.object.get_authenticated',false)")
  const allowed=await q('select exists(select from storage.objects where bucket_id=$1 and name=$2) v',[bucket,name])
  return allowed?{data:new Blob([bytes],{type:'image/webp'})}:{error:Error('hidden')}
 }})}}, {desk:false},()=>active)
 await user(2);await assert.rejects(displayFile(client,key),/unavailable/)
 await user(1);await decide(offer.id,'open')
 await user(2)
 const cat=await rpc({op:'catalog'})
 assert.equal(cat.length,1);assert.equal(cat[0].image,key)
 const blob=await displayFile(client,key)
 assert.deepEqual(Buffer.from(await blob.arrayBuffer()),bytes)
 const project={kind:'collector',locale:'zh',items:[newLine(cat[0])]}
 const draft=await rpc({op:'save',project,rev:0})
 const send={op:'submit',project,rev:draft.rev,key:crypto.randomUUID()}
 const {id}=await rpc(send)
 assert.equal((await rpc(send)).id,id)
 await user(3);await assert.rejects(rpc({op:'receipt',id}),e=>e.code==='42501')
 await user(1)
 const rows=await rpc({op:'queue'})
 assert.equal(rows.length,1)
 assert.equal(rows[0].contactId,(await portal({op:'list'})).find(r=>r.email==='user2@example.invalid').id)
 await rpc({op:'claim',id,rev:1})
 await rpc({op:'note',id,line:1,rev:2,status:'review',text:'PRIVATE TEST'})
 await rpc({op:'publish',id,line:1,rev:3,status:'needs_info',text:'Which room?',confirmed:true})
 await user(2)
 const receipt=await rpc({op:'receipt',id})
 assert.match(JSON.stringify(receipt),/Which room/)
 assert.doesNotMatch(JSON.stringify(receipt),/PRIVATE TEST|STAFF ONLY|@example|contactId/)
 await rpc({op:'reply',id,line:1,rev:4,text:'Library'})
 await user(1);assert.match(JSON.stringify(await rpc({op:'case',id})),/Library/)
 await decide(offer.id,'hide')
 await user(2);await assert.rejects(displayFile(client,key),/unavailable/)
 assert.deepEqual(await rpc({op:'catalog'}),[])
 assert.deepEqual((await rpc({op:'receipt',id})).inactive,[1])
 active=false
 await assert.rejects(displayFile(client,key),/unavailable/)
})
