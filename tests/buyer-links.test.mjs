import {seed} from './buyer-seed.mjs'
import {controls09,testStorage} from './buyer-visibility.mjs'
import {release} from '../scripts/buyer-release13.mjs'
import {newLine} from '../buyer/model.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
async function setup(t){
 const data=await controls09(await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:release}),false)
 const {user,portal,rpc}=data
 for(const n of [2,3,5]){await user(n);await portal({op:'apply',role:'collector',person:'Test '+n})}
 await user(1)
 const contacts=(await rpc({op:'contacts',scope:'buyers'})).rows
 function person(n,purpose='collector'){
  const c=contacts.find(c=>c.email==='user'+n+'@example.invalid')
  return {contact:c.id,email:c.email,purpose}
 }
 const approve=async(id,recipients,settings={})=>rpc({...await data.change(id,'approve'),recipients,settings})
 return {...data,person,approve}
}
test('Named approval is atomic, purpose scoped, version locked, and resolves to the same CRM contact',async t=>{
 const {db,q,user,rpc,change,decide,person,approve,offer,a,second}=await setup(t)
 const id='variation',cfg={maxCm:150,frames:['B']}
 const cmd=await change(id,'approve')
 await assert.rejects(rpc(cmd),/Choose verified/)
 await assert.rejects(decide(id,'open'),/approval required/)
 await assert.rejects(approve(id,[person(2),{...person(3),email:person(2).email}],cfg),/Choose verified/)
 await db.exec('reset role')
 assert.equal(await q('select count(*)::int v from registry.buyer_links'),0)
 await user(1)
 await assert.rejects(approve('original',[person(2)],cfg),/Invalid customization/)
 await assert.rejects(approve('print',[person(2)],{...cfg,maxCm:201}),/Invalid measurement/)
 await assert.rejects(approve(id,[person(2)],{...cfg,frames:['Z']}),/Invalid customization/)
 await approve(id,[person(2),person(3,'commercial')],cfg)
 await assert.rejects(rpc(cmd),/Stale version/)
 const catalog=()=>rpc({op:'catalog'})
 await user(2);assert.deepEqual(await catalog(),[])
 await user(1);await decide(id,'open')
 const project={kind:'collector',locale:'en',items:[{...newLine(second),frame:'B',size:150}]}
 const send={op:'submit',rev:0,project,key:crypto.randomUUID()}
 for(const n of [2,3,5,4]){
  await user(n)
  await assert.rejects(rpc({op:'sources'}))
  await assert.rejects(rpc(cmd))
  await assert.rejects(q('select * from registry.buyer_links'))
 }
 await user(5);assert.deepEqual(await catalog(),[])
 await assert.rejects(rpc(send),/Selection changed/)
 await user(3);assert.equal((await catalog())[0].audience,'commercial')
 await assert.rejects(rpc(send),/Check project type/)
 await rpc({op:'save',rev:0,project:{...project,kind:'commercial'}})
 await user(2)
 const [o]=await catalog()
 assert.deepEqual(o.frames,['B']);assert.equal(o.maxCm,150)
 assert.doesNotMatch(JSON.stringify(o),/contact|@example|recipients|applicant/)
 for(const bad of [{frame:'A'},{size:151},{size:60,unit:'in'}]){
  await assert.rejects(rpc({...send,project:{...project,items:[{...project.items[0],...bad}]}}),/Invalid/)
 }
 const receipt=await rpc(send)
 assert.equal((await rpc(send)).id,receipt.id)
 await user(3);await assert.rejects(rpc({op:'receipt',id:receipt.id}))
 await user(1)
 const [row]=await rpc({op:'queue',compact:true})
 assert.equal(row.contactId,person(2).contact)
 assert.equal(row.lines[0].archive.code,a.code)
 assert.equal(row.project.items[0].frame,'B')
 await rpc({op:'claim',id:row.id,rev:1})
 await rpc({op:'note',id:row.id,rev:2,line:1,text:'SECRET',status:'review'})
 await rpc({op:'publish',id:row.id,rev:3,line:1,text:'Confirm size?',status:'needs_info',confirmed:true})
 await user(2)
 const own=await rpc({op:'receipt',id:row.id})
 assert.match(JSON.stringify(own),/Confirm size/)
 assert.doesNotMatch(JSON.stringify(own),/SECRET|@example|contactId/)
 await rpc({op:'reply',id:row.id,rev:4,line:1,text:'150 cm'})
 await user(1)
 const hide=await change(id,'hide')
 await rpc({...offer(id,a.code,2),version:1})
 await assert.rejects(rpc(hide),/Stale version/)
 await assert.rejects(decide(id,'open'),/approval required/)
 await user(2);assert.deepEqual(await catalog(),[])
 assert.deepEqual((await rpc({op:'receipt',id:row.id})).inactive,[1])
 assert.equal((await rpc(send)).id,receipt.id)
})

import {key,digest} from './buyer-preview/catalogue09.mjs'
import {issue,studySizes,finishes,fitsPurpose} from '../buyer/model.mjs'
test('Real Storage policy in isolated fixture checks the named reader, hide and rejection of current evidence',async t=>{
 const {q,user,rpc,db,approve,person,decide,change}=await setup(t)
 const card='LINK-13',source='intake/'+digest+'.webp'
 await q('select public.qs_save_folder($1,0,$2)',[card,{title:'天坑',titleEn:'Stone from Space',unit:'cm',width:'240',height:'120',description:'STAFF ONLY',medium:'Ceramic'}])
 await db.exec('reset role')
 await db.query("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2),('show-images',$3,'{}')",[source,{card},key])
 await user(1)
 const revision=await q("select public.qs_check_photo($1,0,$2,'front','accepted','') v",[source,card])
 const inspected=await q("select public.qs_registration($1,'inspect','{}') v",[card])
 const {code}=await q("select public.qs_registration($1,'create',$2) v",[card,{token:inspected.token,confirmed:true,kind:'O',series:'QS-TEST',reason:'Synthetic only'}])
 const s=(await rpc({op:'sources'})).sources.find(o=>o.code===code)
 const id='private-art'
 await rpc({op:'offer',code,id,source:'private-study',image:key,token:s.token,version:0,usage:false,confirmed:true,tier:1,termsEn:'Test',termsZh:'示例'})
 await approve(id,[person(2,'both'),person(5)])
 async function check(n,expected){
  await user(n)
  await db.exec("set test.operation='storage.object.get_authenticated'")
  assert.equal(await q("select exists(select from storage.objects where bucket_id='show-images' and name=$1) v",[key]),expected)
  assert.equal((await rpc({op:'catalog',reference:id})).length,Number(expected))
  await db.exec("set test.operation='storage.object.list'")
  assert.equal(await q("select exists(select from storage.objects where bucket_id='show-images' and name=$1) v",[key]),false)
 }
 await check(2,false)
 await user(1);await decide(id,'open')
 await check(2,true);await check(3,false);await check(5,true)
 await user(1)
 for(const role of ['disabled','collector'])await q('select public.qs_access($1,$2) v',[person(5).email,role])
 await check(5,false);await check(2,true)
 await user(1);const hide=await change(id,'hide');await rpc(hide)
 await check(2,false)
 await user(1);await assert.rejects(decide(id,'open'),/Choose verified contacts/)
 await rpc({op:'offer',code,id,source:'private-study',image:key,token:s.token,version:1,usage:false,confirmed:true,tier:1,termsEn:'Test',termsZh:'示例'})
 await approve(id,[person(2,'both')]);await decide(id,'open');await assert.rejects(rpc(hide),/Stale version/)
 await check(2,true)
 await user(1);await q("select public.qs_check_photo($1,$2,$3,'front','pending','') v",[source,revision,card])
 await check(2,false)
 await user(1);assert.equal((await rpc({op:'sources'})).offers.find(o=>o.id===id).eligible,false)
})
test('Configuration and SQL both enforce the unframed 200 cm limit and narrower per-version limits',async t=>{
 const {user,rpc,person,approve,decide}=await setup(t)
 await approve('print',[person(2,'both')],{frames:['C'],maxCm:200})
 await decide('print','open');await user(2)
 const [o]=await rpc({op:'catalog'})
 assert.deepEqual(finishes(o),['C']);assert.equal(fitsPurpose(o,'commercial'),true)
 assert.deepEqual(studySizes({...o,maxCm:100}),[80])
 for(const [size,unit,frame,result] of [[200,'cm','C',''],[78.74,'in','off',''],[78.75,'in','C','cap'],[200.01,'cm','off','cap'],[110,'cm','B','changed']]){
  const x={...newLine(o),size,unit,frame}
  assert.equal(issue(o,x),result)
  const send=rpc({op:'save',rev:(await rpc({op:'draft'})).rev,project:{kind:'collector',locale:'zh',items:[x]}})
  if(result)await assert.rejects(send,/Invalid/);else await send
 }
})
test('Injected first-install failure rolls back all additions and preserves the existing CRM',async t=>{
 await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:release,beforeBuyer:async db=>{
  const sql="select to_regclass('registry.buyer_links') links,to_regprocedure('public.qs_buyer(jsonb)') buyer,(select count(*) from registry.access_requests) crm"
  const before=await db.query(sql)
  await assert.rejects(db.exec(release.replace(/commit;\s*$/,'select 1/0; commit;')),/division by zero/)
  await db.exec('rollback')
  assert.deepEqual((await db.query(sql)).rows,before.rows)
 }})
})
test('Restoring the same CRM account never reopens a previous invitation or breaks another contact',async t=>{
 const {q,user,rpc,approve,person,decide,first,offer,a,change}=await setup(t)
 const id=first.id,recipient=person(2)
 const role=name=>q('select public.qs_access($1,$2) v',[recipient.email,name])
 const catalog=async n=>{await user(n);return rpc({op:'catalog'})}
 await approve(id,[recipient,person(3)])
 const opening=await change(id,'open')
 await role('disabled')
 await assert.rejects(rpc(opening),/Choose verified contacts/)
 await role('collector')
 await assert.rejects(rpc(opening),/Choose verified contacts/)
 assert.deepEqual(await catalog(2),[])
 await user(1)
 const v2=await rpc({...offer(id,a.code,1),version:1})
 await approve(id,[recipient,person(3)])
 await decide(id,'open')
 assert.equal((await catalog(2))[0].version,2)
 const send={op:'submit',key:crypto.randomUUID(),rev:0,project:{kind:'collector',locale:'en',items:[newLine(v2)]}}
 await user(1);await role('disabled');await user(2)
 await assert.rejects(rpc(send),e=>e.code==='42501')
 await user(1);await role('collector')
 const links=(await rpc({op:'sources'})).links.filter(l=>l.id===id)
 assert.equal(links.find(l=>l.contact===recipient.contact).valid,false)
 assert.equal(links.find(l=>l.contact===person(3).contact).valid,true)
 assert.deepEqual(await catalog(2),[])
 await assert.rejects(rpc(send),/Selection changed/)
 assert.equal((await catalog(3))[0].version,2)
 await user(1);assert.equal((await rpc({op:'queue',compact:true})).length,0)
 await decide(id,'hide')
 await assert.rejects(decide(id,'open'),/Choose verified contacts/)
 assert.deepEqual(await catalog(3),[])
})
