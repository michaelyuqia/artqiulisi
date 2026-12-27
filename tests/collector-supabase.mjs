// Disposable GitHub-hosted VM only. Ignore ambient database settings. Never
// print status JSON, tokens, mail or client errors containing response data.
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
import {createClient} from '@supabase/supabase-js'
import pg from 'pg'
import {migration as studio} from '../scripts/assemble-studio.mjs'
import {release} from '../scripts/buyer-release13.mjs'
import {migration as admin} from '../scripts/salon-admin.mjs'
import {migration} from '../scripts/collector-service.mjs'
import {displayFile} from '../buyer/media.mjs'
import {newLine} from '../buyer/model.mjs'
import {publication} from '../staff/buyer-desk.mjs'

const env=process.env
const api='http://127.0.0.1:54321'
let phase='preflight'
const check=name=>{phase=name;console.log('Checking '+name)}
const sql=name=>readFileSync(new URL('../db/'+name+'.sql',import.meta.url),'utf8')
async function main(){
 assert.ok(env.GITHUB_ACTIONS==='true'&&env.RUNNER_ENVIRONMENT==='github-hosted'&&
   env.GITHUB_REPOSITORY==='michaelyuqia/artqiulisi'&&env.GITHUB_WORKFLOW==='Collector rehearsal'&&
   env.GITHUB_REF==='refs/heads/review/collector-service-20261226'&&
   process.cwd()===env.RUNNER_TEMP+'/collector-lab'&&/^[a-f0-9]{40}$/.test(env.GITHUB_SHA))
 for(const name of ['DATABASE_URL','SUPABASE_URL','SUPABASE_ACCESS_TOKEN','PGHOST','PGPASSWORD','PGSERVICE','PGOPTIONS','SUPABASE_SERVICE_ROLE_KEY'])assert.ok(!env[name])
 const local=JSON.parse(readFileSync(0,'utf8'))
 assert.equal(local.API_URL,api)
 const uri=new URL(local.DB_URL)
 assert.ok(uri.hostname==='127.0.0.1'&&uri.port==='54322'&&uri.pathname==='/postgres'&&uri.username==='postgres')
 const db=new pg.Client({host:'127.0.0.1',port:54322,user:'postgres',database:'postgres',
  password:uri.password,ssl:false,connectionTimeoutMillis:4000,statement_timeout:30000})
 const client=key=>createClient(api,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},
  global:{fetch:(url,options)=>{
   if(new URL(typeof url==='string'?url:url.url||url).origin!==api)throw Error('Off-host request')
   return fetch(url,{...options,redirect:'error'})
  }}})
 const root=client(local.SERVICE_ROLE_KEY||local.SECRET_KEY)
 const pub=local.ANON_KEY||local.PUBLISHABLE_KEY
 const account=async()=>{
  const email=randomUUID()+'@example.invalid',password=randomUUID()+'Aa1!'
  const {data,error}=await root.auth.admin.createUser({email,password,email_confirm:true})
  if(error)throw error
  async function login(){
   const c=client(pub)
   const {data:r,error:e}=await c.auth.signInWithPassword({email,password})
   if(e)throw e
   assert.equal(r.user.id,data.user.id)
   return c
  }
  return {email,login,id:data.user.id,client:await login()}
 }
 const call=async(c,name,args)=>{
  const {data,error}=await c.rpc(name,args)
  if(error)throw error
  return data
 }
 const rpc=(c,p)=>call(c,'qs_buyer',{p})
 const denied=async promise=>assert.rejects(promise,e=>e.code==='42501')
 const upload=async(bucket,key,file,metadata)=>{
  const {error}=await root.storage.from(bucket).upload(key,file,{contentType:'image/webp',metadata,upsert:false})
  if(error)throw error
 }
 await db.connect()
 try{
  assert.equal((await db.query(`select to_regnamespace('registry') is null and
   not exists(select from auth.users) and not exists(select from storage.buckets)
   and to_regprocedure('public.qs_buyer(jsonb)') is null as empty`)).rows[0].empty,true)
  check('four independent local Auth sessions')
  const [owner,A,B,backup]=await Promise.all(Array.from({length:4},account))
  const staff=owner.client,b=B.client
  let a=A.client
  check('install on fresh registry')
  const bucket=await root.storage.createBucket('archive-private',{public:false})
  if(bucket.error)throw bucket.error
  await db.query(studio)
  for(const f of ['studio-intake','shoot-feedback','admin-photographer','work-proof'])await db.query(sql(f))
  await db.query("insert into registry.staff(user_id,role,active) values($1,'admin',true)",[owner.id])
  for(const f of ['portal','portal-project','member-media','viewing','room-review','curation','archive-actions'])await db.query(sql(f))
  await db.query(release)
  await db.query(admin())
  await db.query(migration())
  // Only the synthetic second owner is needed for the claim race.
  await db.query("insert into registry.staff(user_id,role,active) values($1,'admin',true)",[backup.id])
  await db.query("insert into registry.portal_owner(uid) values($1)",[backup.id])
  await db.query("notify pgrst,'reload schema'")
  for(let i=0;i<25;i++){
   try{await rpc(staff,{op:'sources'});break}catch(e){if(i===24||e.code!=='PGRST202')throw e;await pause(400)}
  }
  for(const buyer of [a,b])await call(buyer,'qs_portal',{p:{op:'apply',role:'collector',person:'Simulated collector'}})
  check('private Storage and registered evidence')
  const photo=readFileSync(new URL('../public/artworks/tiankeng-panel.webp',import.meta.url))
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
  const key='buyer/'+sha(photo)+'.webp'
  async function register(parent){
   const file=parent?photo:readFileSync(new URL('../public/artworks/tiankeng-panel-480.webp',import.meta.url))
   const card=parent?'QA-DESIGN':'QA-ORIGINAL'
   const source='intake/'+sha(file)+'.webp'
   await call(staff,'qs_save_folder',{p_card:card,p_rev:0,p_info:{title:'测试',titleEn:'Fixture',width:'240',height:'120',unit:'cm',medium:'Ceramic',year:'2018'}})
   await upload('archive-private',source,file,{card})
   await call(staff,'qs_check_photo',{p_path:source,p_previous:0,p_card:card,p_shot:'front',p_status:'accepted',p_note:''})
   const {token}=await call(staff,'qs_registration',{p_card:card,p_action:'inspect',p_input:{}})
   return (await call(staff,'qs_registration',{p_card:card,p_action:'create',p_input:{token,confirmed:true,kind:parent?'D':'O',target:parent,series:'QS-TEST',reason:'Synthetic rehearsal'}})).code
  }
  const code=await register(await register())
  await upload('show-images',key,photo,{})
  const source=(await rpc(staff,{op:'sources'})).sources.find(o=>o.code===code)
  const entry=await rpc(staff,{op:'offer',id:'lab-panel',code,image:key,token:source.token,version:0,tier:3,
   overlay:true,source:'qa-panel',termsEn:'Test only',termsZh:'仅供测试',usage:false,confirmed:true})
  const person=(await rpc(staff,{op:'contacts',scope:'buyers'})).rows.find(row=>row.email===A.email)
  const decide=async(decision,extra={})=>{
   const {stamp,id,version}=(await rpc(staff,{op:'sources'})).offers.find(o=>o.id===entry.id)
   return rpc(staff,{op:'visibility',id,version,stamp,decision,confirmed:true,paths:{[id]:[version,stamp]},...extra})
  }
  await decide('approve',{settings:{maxCm:200,frames:['A']},recipients:[{contact:person.id,email:person.email,purpose:'both'}]})
  const invisible=async c=>{
   assert.deepEqual(await rpc(c,{op:'catalog'}),[])
   assert.deepEqual(await rpc(c,{op:'catalog',reference:entry.id}),[])
   await assert.rejects(displayFile(c,key),/Image unavailable/)
  }
  check('approval alone, open and restricted media')
  await invisible(a)
  await decide('open')
  await invisible(b)
  assert.equal((await rpc(a,{op:'catalog'}))[0].id,entry.id)
  const downloaded=await displayFile(a,key)
  assert.equal(sha(new Uint8Array(await downloaded.arrayBuffer())),sha(photo))
  check('sizing, one receipt on retry and buyer session restart')
  const draft=await rpc(a,{op:'project_create',name:'Hotel A',key:randomUUID(),locale:'en'})
  const project={...draft.project,items:[{...newLine(entry),size:200,placement:'Lobby',frame:'A'}]}
  const send={op:'project_submit',key:randomUUID(),project,projectId:draft.projectId,rev:0}
  await assert.rejects(rpc(a,{...send,project:{...project,items:[{...project.items[0],size:200.01}]}}),e=>e.message.includes('Invalid measurement'))
  const receipt=await rpc(a,send)
  a=await A.login()
  assert.equal((await rpc(a,send)).id,receipt.id)
  assert.equal((await rpc(a,{op:'history',index:true})).rows.length,1)
  await denied(rpc(b,{op:'receipt',id:receipt.id}))
  await denied(rpc(b,{op:'project_draft',projectId:draft.projectId}))
  await denied(rpc(b,{op:'queue',index:true}))
  check('two competing CRM coordinators, one successful claim')
  const row=(await rpc(staff,{op:'queue',index:true})).rows[0]
  assert.equal(row.id,receipt.id)
  assert.equal(row.contactId,person.id)
  const claim={op:'claim',id:row.id,rev:row.rev}
  const choices=[staff,backup.client]
  const claims=await Promise.allSettled(choices.map(c=>rpc(c,claim)))
  assert.equal(claims.filter(r=>r.status==='fulfilled').length,1)
  assert.match(claims.find(r=>r.status==='rejected').reason.message,/Stale version|Already assigned/)
  const lead=choices[claims.findIndex(r=>r.status==='fulfilled')]
  const note=await rpc(lead,{op:'note',id:row.id,rev:2,line:1,status:'review',text:'PRIVATE-TEST'})
  const response=publication(note,note.lines[0],'needs_info','Please confirm the wall.')
  await rpc(lead,response)
  await assert.rejects(rpc(lead,response),e=>e.message.includes('Stale version'))
  const own=await rpc(a,{op:'receipt',id:row.id})
  assert.equal(own.lines[0].messages.length,1)
  assert.equal(own.lines[0].messages[0].text,response.text)
  assert.doesNotMatch(JSON.stringify(own),/PRIVATE-TEST|contactId|coordinator/)
  await rpc(a,{op:'reply',id:row.id,line:1,rev:own.rev,text:'Lobby wall'})
  const updated=await rpc(lead,{op:'case',id:row.id})
  assert.equal(updated.lines[0].messages.at(-1).text,'Lobby wall')
  check('find the oldest of 51 receipts from page one after a buyer reply')
  await db.query(`with recent as (
   insert into registry.buyer_receipts(buyer,contact,retry_key,project,snapshots,created)
   select buyer,contact,gen_random_uuid(),project,snapshots,now() from registry.buyer_receipts,
    generate_series(1,50) where id=$1 returning id,buyer)
   insert into registry.buyer_events(receipt,rev,actor,op) select id,1,buyer,'submit' from recent`,[row.id])
  const params={op:'queue',index:true,compact:true,desk:true,day:'2026-12-26',limit:20}
  const first=await rpc(lead,params)
  assert.equal(first.total,51)
  assert.equal(first.rows.length,20)
  assert.equal(first.counts.waiting,1)
  assert.equal(first.matches[0].id,row.id)
  assert.equal(first.counts.unassigned,50)
  assert.doesNotMatch(JSON.stringify(first),/PRIVATE-TEST|Lobby wall/)
  assert.deepEqual((await rpc(lead,{...params,filter:'waiting'})).matches,[{id:row.id,line:1}])
  const find={op:'history',index:true,search:true,query:row.id.toUpperCase(),filter:'all'}
  assert.deepEqual((await rpc(a,find)).rows.map(r=>r.id),[row.id])
  assert.deepEqual((await rpc(b,find)).rows,[])
  await denied(rpc(b,params))
  check('withdrawn access and preserved history')
  await decide('hide')
  await invisible(a)
  await assert.rejects(rpc(a,{...send,rev:1,key:randomUUID()}),e=>e.message.includes('Selection changed'))
  assert.deepEqual((await rpc(a,{op:'receipt',id:row.id})).inactive,[1])
  assert.deepEqual((await rpc(b,{op:'history',index:true})).rows,[])
  console.log('PASS isolated Auth + PostgreSQL + Storage + CRM for '+env.GITHUB_SHA)
 }finally{await db.end()}
}
main().catch(error=>{
 // Keep all generated credentials, response bodies and connection strings out of CI.
 const code=/^[A-Z0-9_]{3,30}$/.test(error?.code)?error.code:'check-failed'
 console.error('FAIL',phase,code,String(error?.stack||'').match(/collector-supabase.mjs:\d+:\d+/)?.[0]||'')
 process.exitCode=1
})
