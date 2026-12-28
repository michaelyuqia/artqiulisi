import test from 'node:test'
import assert from 'node:assert/strict'
import {isolated} from './buyer-visibility.mjs'
import {newLine} from '../buyer/model.mjs'
const denied=e=>e.code==='42501'
test('09 • inherited offers hidden, approval separate from opening, shared work hide and stale controls',async t=>{
 const {db,user,rpc,portal,decide,change,entries,a,offer}=await isolated(t)
 const read=()=>rpc({op:'catalog'})
 assert.deepEqual(await read(),[])
 assert.equal((await entries()).length,3)
 await assert.rejects(decide('original','open'),/approval required/)
 const approve=await change('original','approve')
 for(const n of [4,5,2]){
  await user(n)
  await assert.rejects(read(),denied)
  await assert.rejects(rpc(approve),denied)
 }
 await db.exec('set role anon')
 await assert.rejects(read(),denied)
 await user(2);await portal({op:'apply',role:'collector',person:'Test collector'})
 await assert.rejects(rpc(approve),denied)
 await db.exec("set role authenticated")
 await assert.rejects(db.query('select registry.buyer_previous($1)',[{op:'catalog'}]),denied)
 await user(1);await rpc(approve);await assert.rejects(rpc(approve),/Stale/)
 await user(2);assert.deepEqual(await read(),[])
 await user(1);await decide('original','open')
 const stale=await change('original','hide')
 await decide('variation','approve');await decide('variation','open')
 await assert.rejects(rpc(stale),/Stale/)
 await user(2);assert.equal((await read()).length,2)
 await user(1);await decide('original','hide')
 await user(2);assert.deepEqual(await read(),[])
 await user(1);await decide('original','open')
 await rpc({...offer('original',a.code,1),version:1})
 assert.deepEqual(await read(),[])
 assert.equal((await entries()).find(o=>o.id==='original').decision,'pending')
})
test('09 • private WebP is independent of the website, scoped by session, evidence, operation and revocation',async t=>{
 const {db,user,portal,rpc,q,decide,entries,curate,live,show,change}=await isolated(t)
 const digest='9'.repeat(64),source='intake/'+digest+'.webp',key='buyer/'+digest+'.webp',card='SYNTHETIC-PRIVATE'
 await curate({...show,op:'withdraw',previous:live.id})
 await q('select public.qs_save_folder($1,0,$2)',[card,{title:'测试',titleEn:'Test private',unit:'cm',width:'120',height:'240',description:'STAFF ONLY',medium:'Ceramic'}])
 await db.exec('reset role')
 await db.query("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2),('show-images',$3,'{}')",[source,{card},key])
 await user(1)
 const revision=await q("select public.qs_check_photo($1,0,$2,'front','accepted','') v",[source,card])
 const inspect=await q("select public.qs_registration($1,'inspect','{}') v",[card])
 const {code}=await q("select public.qs_registration($1,'create',$2) v",[card,{token:inspect.token,confirmed:true,kind:'O',series:'QS-TEST',reason:'sample only'}])
 const candidate=(await rpc({op:'sources'})).sources.find(s=>s.code===code)
 assert.equal(candidate.image,key)
 const offer={op:'offer',code,image:key,token:candidate.token,id:'private-study',source:'test-private',tier:1,termsEn:'Study',termsZh:'测试',usage:false,version:0,confirmed:true}
 const work=await rpc(offer)
 await q("select public.qs_artwork_access($1,'share',null) v",[code])
 assert.equal(work.image,key)
 const canRead=async(k=key,op='storage.object.get_authenticated')=>{
  await db.query("select set_config('test.operation',$1,false)",[op])
  return q("select exists(select from storage.objects where name=$1) v",[k])
 }
 const catalog=()=>rpc({op:'catalog'})
 for(const n of [2,3]){
  await user(n);await portal({op:'apply',role:'collector',person:'Test '+n})
  assert.deepEqual(await catalog(),[]);assert.equal(await canRead(),false)
 }
 await user(1);await decide(work.id,'approve')
 await user(2);assert.deepEqual(await catalog(),[]);assert.equal(await canRead(),false)
 await user(1);await decide(work.id,'open')
 await db.exec("set role anon")
 assert.equal(await canRead(),false)
 assert.deepEqual(await q('select public.qs_show(false) v'),[])
 assert.equal(await q('select public.qs_visible_image($1) v',[key]),false)
 await user(5);assert.equal(await canRead(),false)
 await user(2)
 const visible=await catalog()
 assert.equal(visible.length,1)
 assert.doesNotMatch(JSON.stringify(visible),/STAFF ONLY|intake|token|SYNTHETIC-PRIVATE/)
 assert.equal(await canRead(),true)
 assert.equal(await canRead(source),false)
 for(const op of ['','object.list','object.sign','object.get_authenticated_info'])assert.equal(await canRead(key,op),false)
 const send={op:'submit',rev:0,key:crypto.randomUUID(),project:{kind:'collector',locale:'en',items:[newLine(work)]}}
 const result=await rpc(send)
 assert.equal((await rpc(send)).id,result.id)
 await user(3);assert.equal((await catalog()).length,1);assert.equal(await canRead(),true)
 await assert.rejects(rpc({op:'receipt',id:result.id}),denied)
 await user(1);const hide=await change(work.id,'hide')
 await db.exec('begin');await rpc(hide);assert.deepEqual(await catalog(),[]);await db.exec('rollback')
 await user(2);assert.equal(await canRead(),true)
 await user(1);await rpc(hide)
 await user(2);assert.deepEqual(await catalog(),[]);assert.equal(await canRead(),false)
 const receipt=await rpc({op:'receipt',id:result.id})
 assert.deepEqual(receipt.inactive,[1]);assert.ok(!JSON.stringify(receipt).includes(key))
 await assert.rejects(rpc({...send,rev:1,key:crypto.randomUUID()}),/Selection changed/)
 await user(1)
 const again=await change(work.id,'open')
 await q("select public.qs_check_photo($1,$2,$3,'front','pending','') v",[source,revision,card])
 await assert.rejects(rpc(again),/Selection changed/)
 assert.equal((await entries()).find(o=>o.id===work.id).eligible,false)
 await user(2);assert.equal(await canRead(),false)
})

import {seed} from './buyer-seed.mjs'
import {firstInstall} from '../scripts/assemble-buyer.mjs'
import {testStorage,controls09} from './buyer-visibility.mjs'
import {readFileSync} from 'node:fs'
import {displayFile} from '../buyer/media.mjs'
test('09 • atomic first installation, preflight, queued duplicate and conflicting manager requests on one connection',async t=>{
 const data=await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:firstInstall})
 const {db,user,portal,first,a,change,rpc}=await controls09(data,true)
 const preflight=readFileSync(new URL('./buyer-preview/preflight09.sql',import.meta.url),'utf8')
 await db.exec('reset role;begin read only')
 const info=(await db.query(preflight,[a.code])).rows[0]
 assert.equal(info.has_decision_log,true)
 assert.equal(info.matching_webp_fronts,0)
 await db.exec('rollback;set role anon')
 await assert.rejects(rpc({op:'catalog'}),denied)
 await user(2);await portal({op:'apply',role:'collector',person:'Test'})
 const send={op:'submit',key:crypto.randomUUID(),rev:0,project:{kind:'collector',locale:'en',items:[newLine(first)]}}
 const receipts=await Promise.all([rpc(send),rpc(send)])
 assert.equal(receipts[0].id,receipts[1].id)
 assert.equal((await rpc({op:'mine'})).requests.length,1)
 await user(1)
 const hide=await change(first.id,'hide')
 const attempts=await Promise.allSettled([rpc(hide),rpc(hide)])
 assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1)
 assert.match(attempts.find(x=>x.status==='rejected').reason.message,/Stale version/)
 await user(2)
 await assert.rejects(rpc({...send,key:crypto.randomUUID(),rev:1}),/Selection changed/)
 assert.equal((await rpc({op:'mine'})).requests.length,1)
})
test('09 • display downloads reject archive keys and incorrect bytes, request no browser caching',async()=>{
 const bytes=new Blob(['QA display'])
 const digest=Buffer.from(await crypto.subtle.digest('SHA-256',await bytes.arrayBuffer())).toString('hex')
 let calls=0
 const client={storage:{from(bucket){
  assert.equal(bucket,'show-images')
  return {download:async(k,options,fetch)=>{calls++;assert.equal(fetch.cache,'no-store');return {data:bytes}}}
 }}}
 assert.equal(await displayFile(client,'buyer/'+digest+'.webp'),bytes)
 await assert.rejects(displayFile(client,'buyer/'+'3'.repeat(64)+'.webp'),/mismatch/)
 await assert.rejects(displayFile(client,'intake/'+digest+'.webp'),/Invalid/)
 assert.equal(calls,2)
})
