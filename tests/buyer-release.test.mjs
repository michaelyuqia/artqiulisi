import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
const load=file=>readFile(new URL('../'+file,import.meta.url),'utf8')
test('Live and fixture builds are separate, buyer eligibility cannot activate a Studio invitation',async()=>{
 const bundle=async entry=>(await build({entryPoints:[entry],write:false,bundle:true,platform:'browser',metafile:true})).metafile.inputs
 const live=Object.keys(await bundle('buyer/live.mjs'))
 assert.equal(live.some(k=>k.startsWith('tests/')||k.startsWith('staff/')),false)
 assert.ok(live.some(k=>k.includes('@supabase/supabase-js')))
 for(const mode of ['study','journey','integrated','rehearsal','crm']){
  const test=Object.keys(await bundle('tests/buyer-preview/'+mode+'.mjs'))
  assert.equal(test.some(k=>k.includes('node_modules')||k==='buyer/live.mjs'||k==='staff/app.js'),false)
 }
 assert.doesNotMatch(await load('buyer/app.mjs'),/qs_access|qs_staff_workspace|innerHTML|localStorage/)
 assert.match(await load('buyer/live.mjs'),/qs-buyer-session/)
 const cfg=JSON.parse(await load('vercel.json'))
 for(const path of ['/collect/','/collect/:path*']){
  const headers=cfg.headers.find(x=>x.source===path).headers
  assert.ok(headers.some(x=>x.key==='Cache-Control'&&x.value.includes('no-store')))
  assert.ok(headers.some(x=>x.key==='Content-Security-Policy'&&x.value.includes("frame-ancestors 'none'")))
 }
})

test('Hosted profile fails closed, restricts mail to test accounts and checks reviewer with the CRM',async()=>{
 const {qaOrigin,requestLink,identifyQA,previewOrigin}=await import('./buyer-preview/qa-profile.mjs')
 assert.throws(qaOrigin,/No approved isolated project/)
 const origin='https://artqiulisi-123456789-yuqia5888-7029.vercel.app'
 for(const unsafe of ['https://qiulisistudio.vercel.app',origin+'.example.invalid',origin+'/redirect','http://localhost'])
  assert.throws(()=>previewOrigin(unsafe))
 let calls=0
 const actor={id:'synthetic',email:'user1@example.invalid',email_confirmed_at:'2026-01-01'}
 const client={auth:{getUser:async()=>({data:{user:actor}}),signInWithOtp:async params=>{
  calls++;assert.equal(params.options.shouldCreateUser,false)
  assert.equal(params.options.emailRedirectTo,origin+'/')
  return {error:null}
 }},rpc:async()=>({error:{code:'42501'}})}
 await assert.rejects(requestLink(client,'other@example.invalid',origin))
 await requestLink(client,'user2@example.invalid',origin)
 assert.equal(calls,1)
 await assert.rejects(identifyQA(client),/owner/)
 client.rpc=async(name,{p})=>{assert.equal(name,'qs_buyer');assert.deepEqual(p,{op:'contacts',scope:'buyers'});return {data:{rows:[]}}}
 assert.equal((await identifyQA(client)).desk,true)
 actor.email='user2@example.invalid'
 assert.equal((await identifyQA(client)).desk,false)
 actor.email_confirmed_at=null
 await assert.rejects(identifyQA(client))
 const bundle=await build({entryPoints:['tests/buyer-preview/hosted.mjs'],write:false,bundle:true,platform:'browser',metafile:true})
 assert.ok(!Object.keys(bundle.metafile.inputs).some(k=>/fixture|simulation|lab\.mjs|live\.mjs|staff\/app\.js/.test(k)))
})

test('Studio bundles the existing CRM and the buyer queue in one staff app, with a dedicated Salon tab',async()=>{
 const inputs=Object.keys((await build({entryPoints:['staff/app.js'],write:false,bundle:true,platform:'browser',metafile:true})).metafile.inputs)
 for(const mod of ['staff/portal.mjs','staff/buyer-desk.mjs'])assert.ok(inputs.includes(mod),mod)
 assert.ok(!inputs.some(x=>x.startsWith('tests/')||x==='buyer/live.mjs'))
 const html=await load('staff/index.html')
 assert.doesNotMatch(html,/href="\/collect\/"/)
 assert.match(html,/data-mode="collector">Collector’s Salon/)
 assert.match(html,/name="password"/)
 assert.match(await load('buyer/live.mjs'),/target.searchParams.set\('entry','collector'\)/)
 assert.match(html,/<section id="team" hidden>\s*<section id="crm">/)
 const app=await load('staff/app.js')
 assert.match(app,/if\(id==='team'&&admin\)contacts\(client,/)
 assert.doesNotMatch(app,/qs-buyer-session/)
 assert.match(await load('buyer/live.mjs'),/fetch\('\/studio\/config.json'/)
})

test('Hosted QA rejects alternate login, unexpected writes, other storage paths and late responses after account changes',async()=>{
 const {scopedQA}=await import('./buyer-preview/qa-profile.mjs')
 let active=true
 const user={email:'user2@example.invalid',id:'synthetic-a',email_confirmed_at:'today'}
 const calls=[]
 const client={
  auth:{getUser:async()=>({data:{user}}),getSession:async()=>({data:{session:{user}}})},
  rpc:async(name,{p})=>{calls.push(p);return {data:'ok'}},
  storage:{from:bucket=>({download:async key=>({data:key})})}
 }
 const buyer=scopedQA(client,{...user,desk:false},()=>active)
 const reviewer=scopedQA(client,{...user,desk:true},()=>active)
 const denied=async x=>assert.equal((await x).error.code,'42501')
 await denied(buyer.auth.signInWithOtp({email:'outside@example.invalid'}))
 await denied(buyer.auth.signInWithPassword({}))
 await denied(buyer.rpc('qs_buyer',{p:{op:'contacts'}}))
 await denied(reviewer.rpc('qs_buyer',{p:{op:'offer'}}))
 await denied(buyer.rpc('qs_portal',{p:{op:'apply',role:'admin'}}))
 assert.equal(calls.length,0)
 await reviewer.rpc('qs_buyer',{p:{op:'contacts',scope:'studio'}})
 assert.equal(calls[0].scope,'buyers')
 const key='site/'+'d'.repeat(64)+'.webp'
 assert.equal((await buyer.storage.from('show-images').download(key)).data,key)
 await denied(buyer.storage.from('archive-private').download(key))
 await denied(buyer.storage.from('show-images').download(key.replace('site','dallas')))
 user.id='synthetic-b'
 await denied(buyer.auth.getUser())
 await denied(buyer.auth.getSession())
 const pending=buyer.rpc('qs_buyer',{p:{op:'history'}})
 active=false
 await denied(pending)
})

test('Studio embeds the collector workspace with the existing client and keeps rehearsal code separate',async()=>{
 const bundle=async entry=>Object.keys((await build({entryPoints:[entry],write:false,bundle:true,platform:'browser',metafile:true})).metafile.inputs)
 const staff=await bundle('staff/app.js'),sample=await bundle('tests/buyer-preview/studio.mjs')
 for(const name of ['buyer/app.mjs','buyer/study.mjs','staff/collector.mjs','staff/buyer-desk.mjs','staff/portal.mjs']){
  assert.ok(staff.includes(name),name)
  assert.ok(sample.includes(name),name)
 }
 assert.equal(staff.some(k=>k.startsWith('tests/')||k==='buyer/live.mjs'),false)
 assert.equal(sample.some(k=>k.includes('node_modules')||k.includes('sql-adapter')||k==='staff/app.js'),false)
 assert.match(await load('staff/workflow.js'),/collectorDesk\(root,client,user\)/)
 assert.match(await load('buyer/app.mjs'),/check.data.user.id!==studio.uid/)
})
