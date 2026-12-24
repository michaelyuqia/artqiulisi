import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from './buyer-seed.mjs'
import {newLine} from '../buyer/model.mjs'
import {queueRows} from '../staff/buyer-desk.mjs'
import {fixture} from './buyer-preview/fixture.mjs'
const denied=e=>e.code==='42501'
const uid=n=>'00000000-0000-4000-8000-00000000000'+n
test('CRM handoff requires current coordinator and eligible CRM owner. Follow-ups stay internal through rollback, paging and replay',async t=>{
 const {db,user,portal,rpc,third,offer,a:source,c:design,q}=await seed(t)
 await user(1)
 const entry={...offer('original',source.code,1),version:1,storyEn:'Synthetic story'}
 await assert.rejects(rpc(entry),/Invalid story/)
 await rpc({...entry,storyZh:'示例故事'})
 const [one]=await rpc({op:'catalog',reference:'original'})
 assert.equal(one.storyZh,'示例故事')
 assert.doesNotMatch(JSON.stringify(one),/internal studio text/)
 for(const n of [3,2]){
  await user(n);await portal({op:'apply',role:'collector',person:'QA '+n})
 }
 const send={op:'submit',rev:0,key:crypto.randomUUID(),project:{kind:'collector',locale:'en',items:[{...newLine(third),size:200,frame:'C'}]}}
 const {id}=await rpc(send)
 const assign={op:'assign',id,rev:2,to:uid(5),confirmed:true,text:'PRIVATE TRANSFER'}
 const follow={op:'follow',line:1,id,rev:2,due:'2026-01-01',text:'PRIVATE NEXT'}
 for(const n of [2,3,4]){
  await user(n)
  for(const p of [assign,follow,{op:'queue',compact:true}])await assert.rejects(rpc(p),denied)
 }
 await user(1);assert.deepEqual((await rpc({op:'claim',id,rev:1})).assignees,[])
 for(const n of [1,2,3,4,5])await assert.rejects(rpc({...assign,to:uid(n)}),denied)
 await db.exec("reset role; insert into registry.staff values('"+uid(5)+"','admin',true)")
 await user(1);await assert.rejects(rpc(assign),denied)
 await db.exec("reset role;insert into registry.portal_owner values('"+uid(5)+"')")
 await user(1)
 await assert.rejects(rpc({...assign,confirmed:false}),denied)
 await assert.rejects(rpc({...follow,due:'garbage'}),/Invalid follow-up/)
 const scheduled=await rpc(follow)
 assert.equal(scheduled.lines[0].status,'submitted')
 assert.equal(queueRows([scheduled],{filter:'due'}).length,1)
 assert.equal(scheduled.assignees[0].uid,uid(5))
 await assert.rejects(rpc(assign),/Stale version/)
 await db.exec('begin')
 const transfer={...assign,rev:3}
 assert.equal((await rpc(transfer)).canRespond,false)
 await db.exec('rollback')
 assert.equal((await rpc({op:'case',id})).canRespond,true)
 assert.equal((await rpc(transfer)).canRespond,false)
 const publish={op:'publish',id,line:1,rev:4,text:'One question',confirmed:true,status:'needs_info'}
 await assert.rejects(rpc(publish),/Claim first/)
 await assert.rejects(rpc({...follow,rev:4}),/Claim first/)
 await assert.rejects(rpc({...transfer,rev:4,to:uid(1)}),denied)
 await user(5)
 const sent=await rpc(publish)
 assert.equal(sent.assignments.length,2)
 assert.equal(sent.assignments[1].by,'user1@example.invalid')
 assert.equal(sent.assignments[1].to,'user5@example.invalid')
 const done=await rpc({...follow,rev:5,done:true})
 assert.equal(done.lines[0].followUp,null)
 assert.equal(done.lines[0].reminders.length,2)
 await assert.rejects(rpc({...follow,rev:6,done:true}),/No open follow-up/)
 await user(2)
 let rev=6
 for(let i=1;i<=25;i++)await rpc({op:'reply',line:1,id,rev:rev++,text:'Buyer '+i,recent:true})
 const {lines:[last]}=await rpc({op:'receipt',id,recent:true})
 assert.equal(last.messages.length,12);assert.equal(last.older,true)
 const a={op:'earlier',id,line:1,before:last.messages[0].rev}
 const prev=await rpc(a)
 const first=await rpc({...a,before:prev.messages[0].rev})
 assert.equal(first.older,false)
 assert.deepEqual([...first.messages,...prev.messages,...last.messages].map(m=>m.text),['One question',...Array.from({length:25},(_,i)=>'Buyer '+(i+1))])
 await assert.rejects(rpc({...a,before:3}),denied)
 await assert.rejects(rpc({...a,line:2}),denied)
 for(const p of [send,{op:'mine'},{op:'receipt',id,recent:true},a,{op:'history'}]){
  assert.doesNotMatch(JSON.stringify(await rpc(p)),/PRIVATE|user[15]@|assignees|followUp|reminders|assignments/)
 }
 await user(3);await assert.rejects(rpc(a),denied)
 await user(5)
 const [row]=await rpc({op:'queue',compact:true})
 assert.equal(row.summary,true)
 assert.equal(row.lines[0].archive.code,design.code)
 assert.equal(queueRows([row],{query:design.code}).length,1)
 assert.equal(row.lines[0].archive.submittedVersion,'1')
 const folders=await q('select jsonb_agg(x) v from public.qs_work_sources($1) x',[design.code])
 assert.deepEqual(folders,[design.item.card])
 assert.equal(queueRows([row],{filter:'waiting'}).length,1)
 assert.doesNotMatch(JSON.stringify(row),/Buyer 25|One question|PRIVATE/)
 assert.equal((await rpc({op:'case',id})).lines[0].messages.length,26)
 await rpc({op:'note',id,rev,line:1,status:'management',text:'DO NOT SHOW'})
 await user(2)
 const hidden=await rpc({op:'receipt',id})
 assert.equal(hidden.lines[0].status,'review')
 assert.doesNotMatch(JSON.stringify(hidden),/management|DO NOT SHOW/)
 await user(5)
 await rpc({op:'retire',id:third.id,version:third.version,confirmed:true})
 const after=(await rpc({op:'case',id})).lines[0]
 assert.equal(after.archive.code,design.code);assert.equal(after.changed,true)
 await user(2)
 assert.deepEqual(await rpc({op:'catalog',reference:third.id}),[])
 assert.doesNotMatch(JSON.stringify(await rpc({op:'receipt',id})),/submittedVersion|archive|QS-TEST-D-001|PRIVATE|visibility/)
 assert.equal(await q('select count(*)::int v from public.qs_work_sources($1)',[design.code]),0)
 await db.exec('reset role;set role anon')
 await assert.rejects(rpc(a),denied)
})
test('Tab sample supports handoff, restricted replies, visibility changes and reset',async()=>{
 const c=fixture({getItem:()=>null,setItem:()=>{}})
 c.signIn()
 const call=async p=>(await c.rpc('qs_buyer',{p})).data
 const [o]=await call({op:'catalog'})
 const {id}=await call({op:'submit',rev:0,key:crypto.randomUUID(),project:{kind:'collector',locale:'en',items:[newLine(o)]}})
 c.staffAction({op:'claim',id,rev:1})
 c.staffAction({op:'follow',id,rev:2,line:1,due:'2026-01-01',text:'INTERNAL'})
 c.staffAction({op:'assign',id,rev:3,to:c.team[1],text:'INTERNAL',confirmed:true})
 const reply={op:'publish',id,line:1,rev:4,text:'Question',confirmed:true,status:'needs_info'}
 assert.throws(()=>c.staffAction(reply))
 c.switchOwner(c.team[1]);c.staffAction(reply)
 c.staffAction({op:'retire',id:o.id,version:1,confirmed:true})
 const receipt=await call({op:'receipt',id})
 assert.deepEqual(receipt.inactive,[1])
 assert.doesNotMatch(JSON.stringify(receipt),/INTERNAL|sample-reviewer/)
 await c.auth.signOut()
 assert.equal((await call({op:'catalog'})).length,3)
})
test('Two registered works remain distinct across multiple tiers, retirement and missing photo evidence',async t=>{
 const {readFileSync}=await import('node:fs')
 const sql=readFileSync(new URL('./buyer-preview/artwork-check.sql',import.meta.url),'utf8')
 const {a,b,c,db,rpc,third,user}=await seed(t)
 const check=async (x,y)=>{
  await db.exec('reset role;begin read only')
  try{return (await db.query(sql,[x,y])).rows}
  finally{await db.exec('rollback')}
 }
 const pair=await check(a.code,c.code)
 assert.deepEqual(pair.map(x=>x.result),['buyer visible','buyer visible'])
 assert.deepEqual(pair.map(x=>x.offers.length),[2,1])
 assert.deepEqual((await check(a.code,a.code)).map(x=>x.result),['duplicate code','duplicate code'])
 assert.deepEqual((await check(null,'NO-SUCH-WORK')).map(x=>x.result),['missing code','unknown registration'])
 assert.equal((await check(b.code,c.code))[0].result,'no current buyer offer')
 await user(1)
 await rpc({op:'retire',id:third.id,version:third.version,confirmed:true})
 await db.exec('reset role')
 await db.query("delete from storage.objects where bucket_id='show-images' and name=$1",[a.item.key])
 assert.deepEqual((await check(a.code,c.code)).map(x=>x.result),['check current curation, photo and evidence','no current buyer offer'])
 await user(2)
 await assert.rejects(db.query(sql,[a.code,c.code]),denied)
})
