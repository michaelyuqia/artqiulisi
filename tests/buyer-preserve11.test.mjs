// Synthetic, in-memory database only. Never connects to an external project.
import {readFileSync} from 'node:fs'
import {scopedQA} from './buyer-preview/qa-profile.mjs'
import {displayFile} from '../buyer/media.mjs'
import {newLine} from '../buyer/model.mjs'
import {key,digest as imageDigest} from './buyer-preview/catalogue09.mjs'
const load=name=>readFileSync(new URL(name,import.meta.url))
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {seed} from './buyer-seed.mjs'
import {controls09,testStorage} from './buyer-visibility.mjs'
import {release as namedRelease} from '../scripts/buyer-release13.mjs'
import {precheck,release as originalRelease,contain} from '../scripts/buyer-release11.mjs'
const digest=x=>createHash('sha256').update(x).digest('hex')
const all=async(db,s)=> (await db.query(s)).rows
const names=async db=>(await all(db,`select schemaname||'.'||tablename as name from pg_tables
 where schemaname in ('auth','registry','public','storage') order by 1`)).map(r=>r.name)
async function snapshot(db,tables){
 const out={}
 for(const name of tables){
  assert.match(name,/^[a-z0-9_]+\.[a-z0-9_]+$/)
  const [{n,data}]=await all(db,`select count(*)::int n,coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]')::text as data from ${name} t`)
  out[name]={n,hash:digest(data)}
 }
 return out
}
const metadata=async db=>all(db,`select n.nspname||'.'||p.oid::regprocedure::text id,
 md5(pg_get_functiondef(p.oid)||coalesce(p.proacl::text,'')) signature
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('registry','public','storage','auth')
 and p.prokind='f' and p.proname not like 'buyer%' and p.proname<>'qs_buyer'
 union all select schemaname||'.'||tablename||'.'||policyname,md5(to_jsonb(p)::text) from pg_policies p
 where policyname<>'buyer_display_read' order by 1,2`)
async function existing(db){
 const user=i=>db.exec(`reset role;set test.uid='00000000-0000-4000-8000-00000000000${i}';
  set test.sid='00000000-0000-4000-8100-00000000000${i}';set role authenticated`)
 const q=async(sql,...args)=>(await db.query(sql,args)).rows[0]?.v
 await user(2)
 await q('select public.qs_portal($1)',{op:'apply',role:'collector',person:'Prior member'})
 await user(3)
 await q('select public.qs_apply($1)',{op:'apply',role:'partner',project:'Studio',person:'Prior pending',phone:'+12025550111',org:'Sandbox',
  purpose:'Synthetic project',proof:'https://example.invalid'})
 await user(1)
 const card='QA-KEEP',source='intake/'+'f'.repeat(64)+'.jpg'
 await q('select public.qs_save_folder($1,0,$2)',card,{title:card,titleEn:card,unit:'cm',width:'140',height:'80',medium:'Ceramic',description:'Legacy internal'})
 await db.exec('reset role')
 await q("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2)",source,{card})
 await user(1)
 await q("select public.qs_check_photo($1,0,$2,'front','accepted','')",source,card)
 const {token}=await q("select public.qs_registration($1,'inspect','{}') v",card)
 await q("select public.qs_registration($1,'create',$2) v",card,{token,confirmed:true,kind:'O',series:'QS-KEEP',reason:'Existing fixture'})
 await db.exec('reset role')
}
for(const [version,release] of [[11,originalRelease],[14,namedRelease]])test('Release '+version+' preserves populated Studio through failure, retry, first install, and refused second install',async t=>{
 assert.doesNotMatch(release,/\b(delete\s+from|truncate\s+(?:table|registry)|drop\s+(?:table|function|view|schema)|grant execute [^\n]* to anon)\b/i)
 assert.equal(release.match(/^commit;$/gm).length,1)
 const {portal,user,rpc}=await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:'select 1;',beforeBuyer:async db=>{
  await existing(db)
  const tables=await names(db),before=await snapshot(db,tables),defs=await metadata(db)
  for(const r of ['registry.assets','registry.folders','registry.staff','registry.studio_access','registry.work_history','storage.objects'])assert.ok(before[r].n>0,r)
  assert.equal(before['registry.access_requests'].n,2)
  const flags=(await db.exec(precheck)).find(r=>r.rows.length)?.rows[0]
  for(const [k,v] of Object.entries(flags))assert.equal(v,true,k)
  const unchanged=async()=>{assert.deepEqual(await snapshot(db,tables),before);assert.deepEqual(await metadata(db),defs)}
  async function abort(sql,pattern){
   await assert.rejects(db.exec(sql),pattern)
   await db.exec('rollback')
   await unchanged()
  }
  await abort(release.replace(/commit;\s*$/,'select 1/0; commit;'),/division by zero/)
  assert.deepEqual(await names(db),tables)
  const checkAgain=(await db.exec(precheck)).find(r=>r.rows.length)?.rows[0]
  assert.deepEqual(checkAgain,flags)
  await abort(release.replace('do $gate$',"update storage.buckets set public=true where id='show-images';do $gate$"),/private_display/)
  await abort(release.replace('-- Abort rather', "update registry.access_requests set person='Injected write';\n-- Abort rather"),/Unexpected row writes/)
  await db.exec(release)
  await unchanged()
  const added=(await names(db)).filter(n=>!tables.includes(n))
  assert.deepEqual(added,['registry.buyer_drafts','registry.buyer_events',...(version===14?['registry.buyer_links']:[]),'registry.buyer_offers','registry.buyer_receipts','registry.buyer_visibility'])
  assert.ok(Object.values(await snapshot(db,added)).every(x=>x.n===0))
  await abort(release,/preconditions failed/)
  t.diagnostic(JSON.stringify({tables:tables.length,rows:Object.values(before).reduce((s,r)=>s+r.n,0),originalFunctionsAndPolicies:defs.length,precheckFlags:Object.keys(flags).length,newEmptyTables:added.length,crmRows:before['registry.access_requests'].n}))
 }})
 await user(2)
 assert.equal((await portal({op:'mine'})).state,'registered')
 assert.deepEqual(await rpc({op:'catalog'}),[])
 await user(3)
 assert.equal((await portal({op:'mine'})).state,'pending')
 await user(1)
 assert.equal((await portal({op:'list'})).length,2)
})

for(const [version,release] of [[11,originalRelease],[14,namedRelease]])test('Release '+version+' guarded install, TianKeng private read, receipt, replies, emergency containment and legacy access',async t=>{
 const data=await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:release})
 const {db,user,rpc,q,portal,decide,change:dataChange,curate,live,show}=await controls09(data,false)
 await curate({...show,op:'withdraw',previous:live.id})
 const card='QA-ONLY-008',source='intake/'+imageDigest+'.webp'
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
 await user(1)
 if(version===11)await decide(offer.id,'approve')
 else{
  const {id:contact,email}=(await rpc({op:'contacts',scope:'buyers'})).rows.find(c=>c.email==='user2@example.invalid')
  await rpc({...await dataChange(offer.id,'approve'),settings:{},recipients:[{contact,email,purpose:'collector'}]})
 }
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
 // Keep the route OPEN so that a denied fetch must be caused by containment.
 await user(2);await displayFile(client,key)
 await db.exec('reset role')
 const tables=await names(db), before=await snapshot(db,tables)
 if(version===14)assert.equal(before['registry.buyer_links'].n,1)
 assert.equal(before['registry.buyer_receipts'].n,1)
 assert.equal(before['registry.buyer_events'].n,5)
 await db.exec(contain)
 assert.deepEqual(await snapshot(db,tables),before)
 await user(2)
 await assert.rejects(displayFile(client,key),/unavailable/)
 await assert.rejects(rpc({op:'receipt',id}),e=>e.code==='42501')
 assert.equal((await portal({op:'mine'})).state,'registered')
 await user(1)
 assert.equal((await portal({op:'list'})).length,2)
 await assert.rejects(rpc({op:'queue'}),e=>e.code==='42501')
 await db.exec('reset role')
 assert.deepEqual(await snapshot(db,tables),before)
 t.diagnostic('Containment preserved all '+tables.length+' tables including 1 receipt and 5 events. Open buyer media denied. Legacy portal and owner list accessible.')
})
