import test from 'node:test'
import assert from 'node:assert/strict'
import {queueView,readQueue} from '../staff/buyer-desk.mjs'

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
