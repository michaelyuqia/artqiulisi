import test from 'node:test'
import assert from 'node:assert/strict'
import {queueView,readQueue,readDeskPage} from '../staff/buyer-desk.mjs'

const day='2026-12-26'
const created='2026-11-01T12:45:00Z'
const answered='2026-12-26T11:20:00Z'
const item={intent:'physical',placement:'Lobby',notes:'Private notes'}
const snapshot={id:'mountain',source:'landscape',en:'Landscape',zh:'山景',tier:3}
function receipts(n){
 return Array.from({length:n},(_,index)=>({
  created,id:String(n-index).padStart(5,'0'),rev:1,contactId:'a',coordinator:'team@example.invalid',canRespond:true,
  project:{org:'Studio',city:'City',items:[item]},lines:[
   {line:1,status:'review',messages:[],notes:[{text:'Staff only'}],snapshot}
  ]
 }))
}
function incoming(r){
 r.rev++
 Object.assign(r.lines[0],{followUp:'2026-12-24',messages:[{at:answered,by:'buyer',text:'Private reply'}],
  snapshot:{...snapshot,en:'Old landscape',zh:'旧山景'}})
}
function client(rows,{legacy=false,change=()=>{}}={}){
 const calls=[]
 return {calls,rpc:async(name,{p})=>{
  assert.equal(name,'qs_buyer')
  assert.equal(p.op,'queue')
  assert.equal(p.compact,true)
  assert.equal(p.index,true)
  calls.push(p)
  const start=p.before?rows.findIndex(r=>r.id===p.before)+1:0
  const data=legacy?rows.slice(start,start+21):{rows:rows.slice(start,start+100),more:start+100<rows.length,stamp:'snapshot'}
  const result={data:structuredClone(data)}
  change(result,calls.length)
  return result
 }}
}

test('Legacy queue checks every page before first paint and finds a buyer reply on receipt 51',async()=>{
 const source=receipts(51)
 incoming(source.at(-1))
 const rpc=client(source,{legacy:true})
 const rows=await readQueue(rpc)
 assert.deepEqual(rpc.calls.map(p=>p.before),[null,'00032','00012',null,'00032','00012'])
 assert.equal(rows.length,51)
 assert.doesNotMatch(JSON.stringify(rows),/Private notes|Private reply|Staff only/)
 const {rows:ranked,counts}=queueView(rows,{day})
 assert.equal(ranked[0].r.id,'00001')
 assert.deepEqual(counts,{actions:1,waiting:1,due:1,unassigned:0,mine:51})
 for(const filter of ['actions','waiting','due']){
  const {rows:matching}=queueView(rows,{day,filter,query:'旧山景'})
  assert.deepEqual(matching.map(x=>x.r.id),['00001'])
 }
 assert.equal(queueView(rows,{day,query:'Private reply'}).rows.length,0)
})

test('Daily actions count artwork lines once, including mixed and closed requests and exact contacts',async()=>{
 const [a,b]=receipts(2)
 a.coordinator=null;a.canRespond=false
 a.project.items=[item,item,item]
 incoming(a)
 a.lines.push({...a.lines[0],line:2,status:'closed'},{...a.lines[0],line:3,status:'needs_info',followUp:'2026-12-27',messages:[]})
 b.contactId='b'
 incoming(b)
 const rpc=client([a,b])
 const selected=await readQueue(rpc,{contact:'a'})
 assert.equal(rpc.calls[0].contact,'a')
 assert.deepEqual(selected.map(x=>x.id),[a.id])
 const {rows,counts}=queueView(selected,{day,filter:'actions',query:'lobby'})
 assert.deepEqual(rows.map(x=>x.l.line),[1,3])
 assert.deepEqual(counts,{actions:2,waiting:1,due:1,unassigned:2,mine:0})
 assert.equal(queueView(selected,{filter:'closed'}).rows[0].l.line,2)
 assert.equal(queueView(selected,{filter:'actions',query:'other',day}).counts.actions,0)
})

test('Snapshot index uses bounded pages and stable ordering when timestamps and statuses tie',async()=>{
 const source=receipts(211)
 incoming(source[190]);incoming(source[210])
 const rpc=client(source)
 const rows=await readQueue(rpc)
 assert.deepEqual(rpc.calls.map(p=>[p.before,p.stamp]),[[null,undefined],['00112','snapshot'],['00012','snapshot']])
 const ids=items=>queueView(items,{day}).rows.map(x=>x.r.id)
 assert.deepEqual(ids(rows),ids([...rows].reverse()))
 assert.deepEqual(ids(rows).slice(0,2),['00001','00021'])
})

test('A reply during a multi-page read refreshes the entire queue and never appends duplicate rows',async()=>{
 for(const legacy of [true,false]){
  const source=receipts(105)
  let restarted=false
  const rpc=client(source,{legacy,change:({data},i)=>{
   if(i!==2)return
   incoming(source[0])
   if(!legacy)data.stamp='changed'
  }})
  const rows=await readQueue(rpc,{progress:(n,i,changed)=>{if(changed)restarted=true}})
  assert.ok(restarted)
  assert.equal(rows.length,105)
  assert.equal(new Set(rows.map(x=>x.id)).size,105)
  assert.equal(queueView(rows,{day}).counts.actions,1)
 }
})

test('An interrupted, invalid or unauthorized cursor never shows a partial count',async()=>{
 const source=receipts(110)
 for(const change of [
  (r,i)=>{if(i===2)r.error={code:'42501'}},
  (r,i)=>{if(i===2)throw Error('disconnected')},
  r=>{r.data.stamp=''},
  r=>{r.data.rows[1]=r.data.rows[0]},
  r=>{r.data.rows=[];r.data.more=true},
  r=>{r.data.rows[0].lines[0].line=3}
 ]){
  const rpc=client(source,{change})
  await assert.rejects(readQueue(rpc))
  assert.ok(rpc.calls.length<=3)
 }
 let live=true
 const rpc=client(source,{change:()=>{live=false}})
 assert.equal(await readQueue(rpc,{alive:()=>live}),null)
 assert.equal(rpc.calls.length,1)
})

test('Isolated Studio SQL finds an old follow-up and buyer reply even after an internal note',async t=>{
 const {seed}=await import('./buyer-seed.mjs')
 const {newLine}=await import('../buyer/model.mjs')
 const {user,portal,rpc,client,third}=await seed(t)
 await user(2)
 await portal({op:'apply',role:'collector',person:'Desk test'})
 const project={kind:'collector',locale:'en',items:[{...newLine(third),size:200,frame:'A'}]}
 const keys=[]
 for(let rev=0;rev<51;rev++){
  const {id}=await rpc({op:'submit',key:crypto.randomUUID(),project,rev})
  keys.push(id)
 }
 const id=keys[0]
 await assert.rejects(readQueue(client),e=>e.code==='42501')
 await user(1)
 await rpc({op:'claim',id,rev:1})
 await rpc({op:'follow',id,line:1,rev:2,due:'2026-12-01',text:'Private next step'})
 await rpc({op:'publish',id,line:1,rev:3,status:'needs_info',text:'Which room?',confirmed:true})
 await user(2)
 await rpc({op:'reply',id,line:1,rev:4,text:'Main lobby'})
 await user(1)
 await rpc({op:'note',id,line:1,rev:5,text:'Private studio note',status:'technical'})
 const result=await readQueue(client)
 assert.equal(result.length,51)
 assert.doesNotMatch(JSON.stringify(result),/Private next step|Private studio note|Main lobby|Which room/)
 const {counts,rows}=queueView(result,{day})
 assert.deepEqual(counts,{actions:51,mine:1,unassigned:50,waiting:1,due:1})
 assert.equal(rows[0].r.id,id)
 assert.equal(rows[0].l.status,'technical')
 assert.equal(queueView(result,{day,query:id}).counts.actions,1)
})

function deskIndex(source,adjust=()=>{}){
 const calls=[]
 const rpc=async(name,{p})=>{
  calls.push(p)
  assert.equal(name,'qs_buyer')
  assert.equal(p.desk,true)
  assert.equal(p.limit,20)
  const {rows,counts}=queueView(source,p)
  const start=p.before?rows.findIndex(({r,l})=>r.id===p.before.id&&l.line===p.before.line)+1:0
  const page=rows.slice(start,start+20)
  const response={data:{desk:true,stamp:'one',counts,total:rows.length,more:start+page.length<rows.length,
   rows:structuredClone([...new Set(page.map(x=>x.r))]),matches:page.map(({r,l})=>({id:r.id,line:l.line}))}}
  adjust(response,p,calls.length)
  return response
 }
 return {calls,rpc}
}

test('Desk uses a single ranked page with global counts and supports a receipt spanning pages',async()=>{
 const rows=receipts(51)
 incoming(rows.at(-1))
 // Device created timestamps are identical. The twentieth ranked row has two lines.
 const split=rows.find(r=>r.id==='00020')
 split.lines.push({...split.lines[0],line:2});split.project.items.push(item)
 const rpc=deskIndex(rows)
 const first=await readDeskPage(rpc,{day})
 assert.equal(rpc.calls.length,1)
 assert.equal(first.total,52)
 assert.equal(first.counts.mine,52)
 assert.equal(first.rows.length,20)
 assert.equal(first.rows[0].r.id,'00001')
 assert.deepEqual(first.cursor,{id:split.id,line:1})
 const next=await readDeskPage(rpc,{day,prior:first})
 assert.equal(rpc.calls.length,2)
 assert.equal(rpc.calls[1].stamp,'one')
 assert.deepEqual(rpc.calls[1].before,first.cursor)
 assert.equal(next.rows.length,40)
 assert.equal(next.receipts.length,39)
 assert.equal(next.rows[20].l.line,2)
 assert.equal(next.rows[20].r.id,split.id)
 const last=await readDeskPage(rpc,{day,prior:next})
 assert.equal(last.rows.length,52)
 assert.equal(last.more,false)
 const narrow=await readDeskPage(rpc,{day,filter:'waiting',query:' 旧山景 ',prior:first})
 assert.equal(narrow.rows.length,1)
 assert.equal(rpc.calls.at(-1).before,undefined)
 assert.equal(rpc.calls.at(-1).query,'旧山景')
 assert.equal(narrow.counts.actions,1)
 assert.doesNotMatch(JSON.stringify(next),/Private reply|Staff only|Private notes/)
})

test('Desk replaces a changed snapshot with page one and never mixes rows or accepts wrong contacts',async()=>{
 for(const adjust of [
  r=>{r.data.stamp='new'},
  r=>{r.error={message:'Queue changed'}},
  r=>{r.data.matches[1]=r.data.matches[0]},
  r=>{r.data.counts.due=1}
 ]){
  const rpc=deskIndex(receipts(51),(result,p,i)=>{if(i===2)adjust(result)})
  const first=await readDeskPage(rpc,{day})
  const next=await readDeskPage(rpc,{day,prior:first})
  assert.equal(rpc.calls.length,3)
  assert.equal(next.refreshed,true)
  assert.equal(next.rows.length,20)
  assert.equal(rpc.calls[2].before,undefined)
  assert.equal(rpc.calls[2].stamp,undefined)
 }
 const invalid=deskIndex(receipts(3),r=>{r.data.rows[0].contactId='b'})
 await assert.rejects(readDeskPage(invalid,{contact:'a'}),/Invalid queue/)
 const revoked=deskIndex(receipts(1),r=>{r.error={code:'42501'}})
 await assert.rejects(readDeskPage(revoked),e=>e.code==='42501')
 assert.equal(revoked.calls.length,1)
 let active=true
 const stale=deskIndex(receipts(7),()=>{active=false})
 assert.equal(await readDeskPage(stale,{alive:()=>active}),null)
})

test('Desk reuses the first authorized response when the server still has an earlier queue contract',async()=>{
 for(const legacy of [false,true]){
  const source=receipts(7)
  const rpc=client(source,{legacy})
  const first=await readDeskPage(rpc,{day})
  assert.equal(rpc.calls.length,1)
  assert.equal(first.receipts.length,7)
  assert.equal(first.desk,undefined)
 }
})
