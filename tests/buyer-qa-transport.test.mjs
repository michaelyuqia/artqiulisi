// Run the installed Supabase SDK against a local fetch adapter. No network or credentials.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
import {seed} from './buyer-seed.mjs'
import {controls09,testStorage} from './buyer-visibility.mjs'
import {release} from '../scripts/buyer-release13.mjs'
import {identifyQA,reviewerQA,scopedQA} from './buyer-preview/qa-profile.mjs'
import {newLine} from '../buyer/model.mjs'
import {displayFile} from '../buyer/media.mjs'
import {key,digest} from './buyer-preview/catalogue09.mjs'
import {readFileSync} from 'node:fs'

test('QA client through SDK and local SQL checks named approvals, media, CRM responses and withdrawal',async t=>{
 const {db,q,rpc,portal,user,change}=await controls09(await seed(t,{beforeInstall:d=>d.exec(testStorage),buyerInstall:release}),false)
 const file=readFileSync(new URL('../public/artworks/tiankeng-panel.webp',import.meta.url))
 const card='QA-SDK',source='intake/'+digest+'.webp',id='qa-study'
 await q('select public.qs_save_folder($1,0,$2)',[card,{title:'天坑',titleEn:'Stone from Space',width:'240',height:'120',unit:'cm',medium:'Ceramic',description:'Never send'}])
 await db.exec('reset role')
 await db.query("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2),('show-images',$3,'{}')",[source,{card},key])
 await user(1)
 await q("select public.qs_check_photo($1,0,$2,'front','accepted','') v",[source,card])
 const inspected=await q("select public.qs_registration($1,'inspect','{}') v",[card])
 const {code}=await q("select public.qs_registration($1,'create',$2) v",[card,{token:inspected.token,confirmed:true,kind:'O',series:'QS-TEST',reason:'Synthetic only'}])
 const s=(await rpc({op:'sources'})).sources.find(x=>x.code===code)
 const work=await rpc({op:'offer',id,code,image:key,token:s.token,version:0,tier:2,overlay:true,usage:false,source:'private-study',termsEn:'QA only',termsZh:'仅限测试',confirmed:true})
 // Test identity and operation names are simulated. Requests are sequential on one PGlite connection.
 const wire=[]
 async function login(n){
  const identity={id:String(n),email:'user'+n+'@example.invalid',email_confirmed_at:'today'}
  const sdk=createClient('https://qa.invalid','fixture-only',{accessToken:async()=>null,global:{fetch:async(input,init)=>{
   const url=new URL(input)
   assert.equal(url.origin,'https://qa.invalid')
   await user(n)
   wire.push([n,url.pathname])
   if(url.pathname==='/storage/v1/object/'+ 'show-images/'+key||url.pathname==='/storage/v1/object/authenticated/show-images/'+key){
    assert.equal(init.cache,'no-store')
    await db.exec("set test.operation='storage.object.get_authenticated'")
    const ok=await q("select exists(select from storage.objects where bucket_id='show-images' and name=$1) v",[key])
    return ok?new Response(file,{headers:{'content-type':'image/webp'}}):Response.json({message:'denied'},{status:403})
   }
   assert.equal(init.method,'POST')
   assert.match(url.pathname,/^\/rest\/v1\/rpc\/qs_(buyer|portal)$/)
   const {p}=JSON.parse(init.body)
   try{return Response.json(await (url.pathname.endsWith('portal')?portal:rpc)(p))}
   catch(e){return Response.json({message:e.message,code:e.code},{status:400})}
  }}})
  const adapter={auth:{getUser:async()=>({data:{user:identity}})},rpc:sdk.rpc.bind(sdk),storage:sdk.storage}
  const account=await identifyQA(adapter)
  const client=account.desk?await reviewerQA(adapter,account,()=>true):scopedQA(adapter,account,()=>true)
  const call=async(p,name='qs_buyer')=>{
   const res=await client.rpc(name,{p})
   if(res.error)throw Error(res.error.message)
   return res.data
  }
  return {client,call,identity}
 }
 const a=await login(2),b=await login(3)
 for(const actor of [a,b])await actor.call({op:'apply',role:'collector',person:'QA '+actor.identity.id},'qs_portal')
 const staff=await login(1)
 const cmd=async decision=>{await user(1);return change(id,decision)}
 const contact=(await staff.call({op:'contacts'})).rows.find(x=>x.email===a.identity.email)
 const approve={...await cmd('approve'),settings:{maxCm:150,frames:['B']},recipients:[{contact:contact.id,email:contact.email,purpose:'both'}]}
 const before=wire.length
 for(const p of [approve,{op:'sources'},{op:'note'}])await assert.rejects(b.call(p),/Access denied/)
 for(const p of [{op:'offer'},{op:'retire'},{...approve,confirmed:false},{...approve,recipients:[{email:'outside@example.invalid'}]}])await assert.rejects(staff.call(p),/Access denied/)
 assert.equal(wire.length,before)
 await staff.call(approve)
 const catalog=actor=>actor.call({op:'catalog',reference:id})
 assert.deepEqual(await catalog(a),[])
 await assert.rejects(displayFile(a.client,key))
 const open=await cmd('open')
 await staff.call(open)
 await assert.rejects(staff.call(open),/Stale version/)
 assert.equal((await catalog(a))[0].maxCm,150)
 assert.equal((await displayFile(a.client,key)).size,file.length)
 await assert.rejects(displayFile(b.client,key))
 assert.deepEqual(await catalog(b),[])
 const project={kind:'collector',locale:'en',items:[{...newLine(work),frame:'B',size:150}]}
 const send={op:'submit',project,key:crypto.randomUUID(),rev:0}
 const receipt=await a.call(send)
 assert.equal((await a.call(send)).id,receipt.id)
 const rows=await staff.call({op:'queue',compact:true})
 assert.equal(rows.length,1)
 assert.equal(rows[0].contactId,contact.id)
 const rid=receipt.id
 await staff.call({op:'claim',id:rid,rev:1})
 await staff.call({op:'note',id:rid,rev:2,line:1,text:'STAFF ONLY',status:'review'})
 await staff.call({op:'publish',id:rid,rev:3,line:1,text:'Verify size?',status:'needs_info',confirmed:true})
 const read={op:'receipt',id:rid}
 await assert.rejects(b.call(read))
 const own=JSON.stringify(await a.call(read))
 assert.match(own,/Verify size/)
 assert.doesNotMatch(own,/STAFF ONLY|Never send/)
 await a.call({op:'reply',id:rid,rev:4,line:1,text:'150 cm agreed'})
 assert.match(JSON.stringify(await staff.call({op:'case',id:rid})),/150 cm agreed/)
 const hide=await cmd('hide')
 staff.identity.id='different'
 await assert.rejects(staff.call(hide),/Access denied/)
 staff.identity.id='1'
 await staff.call(hide)
 assert.deepEqual(await catalog(a),[])
 await assert.rejects(displayFile(a.client,key))
 assert.deepEqual((await a.call(read)).inactive,[1])
})
