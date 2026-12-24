import test from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {rehearsalSnapshot} from './buyer-preview/linked-db.mjs'
import {delivery} from './buyer-preview/linked-scope.mjs'
import {verifyInquiry} from './buyer-preview/verify-inquiry.mjs'
test('Clean SQL snapshot → buyer → CRM → buyer → hide → restart, no inherited identity',async()=>{
 const fresh=await rehearsalSnapshot(false)
 const db=new PGlite({loadDataDir:fresh})
 let id,snapshot
 try{
  const scope=delivery(db)
  await assert.rejects(scope.media('unknown'))
  id=await verifyInquiry(scope)
  snapshot=await db.dumpDataDir('gzip')
 }finally{await db.close()}
 const resumed=new PGlite({loadDataDir:snapshot})
 try{
  const scope=delivery(resumed)
  const request=p=>scope.call('collector','qs_buyer',p)
  const receipt=await request({op:'receipt',id})
  assert.deepEqual(receipt.inactive,[1])
  assert.match(JSON.stringify(receipt),/Yes, before framing/)
  assert.doesNotMatch(JSON.stringify(receipt),/INTERNAL-QA17/)
  await assert.rejects(scope.call('other','qs_buyer',{op:'receipt',id}))
  assert.equal(await scope.media('collector'),false)
  assert.equal((await scope.call('crm','qs_buyer',{op:'case',id})).rev,5)
 }finally{await resumed.close()}
})
import {localFetch,localService} from './buyer-preview/local-service.mjs'
test('Local Supabase adapter refuses non-loopback and unrelated endpoints, redirects and invalid setup',async()=>{
 const calls=[]
 const transport=(url,o)=>calls.push([url,o])
 const fetchLocal=localFetch(transport,56321)
 const path='/rest/v1/rpc/qs_buyer'
 for(const port of [undefined,null,'56321',54321,54321.1,1023,65536,'https://example.invalid'])
  assert.throws(()=>localFetch(transport,port))
 for(const url of ['http://127.0.0.1:54321'+path,'http://127.0.0.1:56322'+path,
  'http://abc@127.0.0.1:56321'+path,'https://example.invalid'+path,'http://127.0.0.1:56321.example.invalid'+path,
  'http://localhost:56321'+path,'http://127.0.0.1:56321/auth/v1/admin/users','http://127.0.0.1:56321/rest/v1/private'])
  assert.throws(()=>fetchLocal(url))
 await assert.rejects(localService({port:56321,publishable:'sb_secret_test'},transport))
 assert.equal(calls.length,0)
 fetchLocal('http://127.0.0.1:56321'+path,{redirect:'follow'})
 assert.equal(calls[0][1].redirect,'error')
 assert.equal(calls[0][1].cache,'no-store')
})
import {openDatabase,photo} from './buyer-preview/linked-db.mjs'
test('Real SDK with simulated local HTTP and embedded SQL runs the same buyer/CRM contract',async t=>{
 const db=await openDatabase()
 t.after(()=>db.close())
 const actorByEmail={'user1@example.invalid':'crm','user2@example.invalid':'collector','user3@example.invalid':'other'}
 const ids=new Map()
 const json=(v,status=200)=>Response.json(v,{status})
 const transport=async(input,init)=>{
  const req=new Request(input,init),path=new URL(req.url).pathname
  assert.equal(req.redirect,'error')
  if(path==='/auth/v1/settings')return json({external:{email:true},mailer_autoconfirm:false})
  if(path==='/auth/v1/token'){
   const {email}=await req.json()
   const actor=actorByEmail[email]
   assert.ok(actor)
   const user={id:crypto.randomUUID(),email,email_confirmed_at:new Date().toISOString()}
   ids.set('Bearer test-'+actor,{user,actor})
   return json({access_token:'test-'+actor,refresh_token:'unused',token_type:'bearer',expires_in:3600,user})
  }
  const session=ids.get(req.headers.get('authorization'))
  if(!session)return json({code:'42501',message:'Denied'},403)
  if(path==='/auth/v1/user')return json(session.user)
  if(path.startsWith('/storage/')){
   return await db.media(session.actor)?new Response(photo,{headers:{'content-type':'image/webp'}}):
    json({statusCode:404,message:'Not found',error:'Not found'},404)
  }
  const {p}=await req.json()
  try{return json(await db.call(session.actor,'qs_buyer',p))}
  catch(e){return json({code:e.code,message:e.message},403)}
 }
 const credentials={port:56321,publishable:'sb_publishable_fixture',passwords:{crm:'synthetic-only',collector:'synthetic-only',other:'synthetic-only'}}
 const client=await localService(credentials,transport)
 await verifyInquiry(client)
})
import {controls09,testStorage} from './buyer-visibility.mjs'
import {seed} from './buyer-seed.mjs'
import {prepareRace} from './buyer-preview/race-access.mjs'
import {release} from '../scripts/buyer-release13.mjs'
import {newLine} from '../buyer/model.mjs'
test('Native race fixture setup only — current named-access release and post-preflight revocation',async t=>{
 const fixture=await controls09(await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:release}),false)
 await prepareRace(fixture)
 const {user,rpc,first,decide}=fixture
 const project={kind:'collector',locale:'en',items:[newLine(first)]}
 await rpc({op:'save',rev:0,project})
 await user(1)
 await decide(first.id,'hide')
 await user(2)
 await assert.rejects(rpc({op:'submit',rev:1,project,key:crypto.randomUUID()}),/Selection changed/)
 assert.equal((await rpc({op:'draft'})).rev,1)
 await user(1)
 await decide(first.id,'open')
 await user(2)
 assert.ok((await rpc({op:'submit',rev:1,project,key:crypto.randomUUID()})).id)
})

test('Unexpected local service, redirects and automatic confirmation stop before login',async()=>{
 const cfg={port:56321,publishable:'sb_publishable_fixture',passwords:{collector:'fixture-only',other:'fixture-only',crm:'fixture-only'}}
 for(const res of [new Response('Not Supabase'),Response.redirect('https://example.invalid'),
   Response.json({external:{email:true},mailer_autoconfirm:true}),Response.json({}),Response.json({}, {status:403})]){
  const calls=[]
  await assert.rejects(localService(cfg,async(url,init)=>{calls.push([url,init]);return res}),/Local/)
  assert.equal(calls.length,1)
  const [[url,init]]=calls
  assert.equal(url,'http://127.0.0.1:56321/auth/v1/settings')
  assert.equal(init.method,'GET')
  assert.equal(init.redirect,'error')
  assert.equal(init.credentials,'omit')
  assert.equal(init.body,undefined)
  assert.deepEqual(init.headers,{apikey:cfg.publishable})
 }
})

import {readFileSync} from 'node:fs'
test('Private media diagnostic requires read-only and separates registration from a staged source', async t=>{
 const db=new PGlite({loadDataDir:await rehearsalSnapshot(false)})
 t.after(()=>db.close())
 const sql=readFileSync(new URL('./buyer-preview/preflight09.sql',import.meta.url),'utf8')
 await db.exec('reset role')
 const {code}= (await db.query('select code from registry.buyer_private_sources limit 1')).rows[0]
 const check=async c=>(await db.query(sql,[c])).rows
 assert.deepEqual(await check(code),[])
 await db.exec('begin read only')
 try{
  assert.deepEqual(await check('UNKNOWN-QA'),[])
  const [row]=await check(code)
  assert.equal(row.title_en_present,true)
  assert.equal(row.title_zh_present,true)
  assert.equal(row.dimensions_present,true)
  for(const name of ['accepted_fronts','matching_webp_fronts','private_copies'])assert.equal(Number(row[name]),1)
  assert.doesNotMatch(JSON.stringify(row),/webp["/]|@|buyer\/|intake\//)
 }finally{await db.exec('rollback')}
})
