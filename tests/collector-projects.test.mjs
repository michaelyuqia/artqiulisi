import test from 'node:test'
import assert from 'node:assert/strict'
import {newLine,issue,wallStudy,wallAdvice} from '../buyer/model.mjs'
import {matchingItems,publicSummary,scanRequests} from '../buyer/requests.mjs'
import {projectCommand,projectIndex,briefItems} from '../buyer/projects.mjs'

const offer={id:'blue',version:4,tier:3,width:240,height:120,en:'Blue',zh:'蓝',audience:'commercial',frames:['A','B']}
const item={...newLine(offer),size:180,frame:'A',wallWidth:120,wallHeight:250,placement:'Lobby',quantity:2}
const project={kind:'commercial',items:[item],saved:[]}
const rows=Array.from({length:51},(_,i)=>({id:'test-'+i,created:'2026-06-03T09:00:00Z',lines:[
 {snapshot:i===50?offer:{en:'Other',zh:'其他'},status:i===50?'needs_info':'review',messages:['unindexed']}
]}))

test('Full collector search finds the oldest bilingual title, reference and status across tied pages',async()=>{
 for(const size of [12,100]){
  let reads=0
  const history=await scanRequests(async({index,before})=>{
   assert.equal(index,true)
   reads++
   const start=before?rows.findIndex(r=>r.id===before)+1:0
   return {rows:rows.slice(start,start+size),more:start+size<rows.length,...(size===100?{stamp:'s'}:{})}
  })
  assert.equal(history.rows.length,51)
  assert.equal(history.more,false)
  assert.equal(reads,size===100?1:6)
  assert.doesNotMatch(JSON.stringify(history),/unindexed|frames|messages|audience/)
  for(const query of ['BLUE','蓝','test-50']){
   const found=history.rows.filter(r=>matchingItems(r,{query,filter:'needs_info'}).length)
   assert.deepEqual(found.map(r=>r.id),['test-50'])
  }
 }
})

test('Stop stale, incomplete or out-of-session searches without claiming there are no matches',async()=>{
 const first={rows:rows.slice(0,12),more:true}
 const second={rows:rows.slice(12,24),more:false}
 assert.throws(()=>publicSummary({rows:[],more:true}),/Invalid/)
 await assert.rejects(scanRequests(async()=>first),/changed/)
 await assert.rejects(scanRequests(async({before,stamp})=>{
  if(!before)return {...first,stamp:'first'}
  assert.equal(stamp,'first')
  return {...second,stamp:'moved'}
 }),/changed/)
 let n=0
 await assert.rejects(scanRequests(async()=>[first,second,second][n++]),/changed/)
 await assert.rejects(scanRequests(async({before})=>{
  if(before)throw Error('Offline')
  return first
 }),/Offline/)
 let active=true
 assert.equal(await scanRequests(async()=>{active=false;return first},null,()=>active),null)
 const paged=async({before})=>{
  const start=before?rows.findIndex(r=>r.id===before)+1:0
  return {rows:[rows[start]],more:start<50,stamp:'one-session'}
 }
 const page=await scanRequests(paged)
 assert.equal(page.more,true);assert.equal(page.rows.length,20)
 const final=await scanRequests(paged,await scanRequests(paged,page))
 assert.equal(final.more,false);assert.equal(final.rows.length,51)
})

test('Named draft operations never fall back to default and reject another project revision',()=>{
 assert.equal(projectIndex({project:null,rev:0}),null)
 for(const op of ['draft','save','submit']){
  assert.deepEqual(projectCommand(op,null,{rev:4}),[op,{rev:4}])
  assert.deepEqual(projectCommand(op,'one',{rev:4}),['project_'+op,{rev:4,projectId:'one'}])
 }
 const projects=[{id:'one',name:'One',rev:4},{id:'two',name:'Two',rev:5}]
 const draft={projectId:'one',name:'One',rev:4,project,projects}
 assert.deepEqual(projectIndex(draft,'one'),projects)
 for(const id of [null,'two'])assert.throws(()=>projectIndex(draft,id))
 for(const bad of [{rev:5},{name:'Two'},{projects:[...projects,projects[0]]},{projects:undefined}])
  assert.throws(()=>projectIndex({...draft,...bad},'one'))
 assert.throws(()=>projectIndex({rev:4,project},'one'))
})

test('Wall study respects both axes, recorded orientation, units, quantity and unknown proportions',()=>{
 const horizontal=wallStudy(offer,item)
 assert.deepEqual(horizontal,{panelWidth:180,panelHeight:90,flagged:['width'],orientation:'landscape',review:true})
 const vertical=wallStudy({...offer,width:120,height:240},{...item,wallHeight:160})
 assert.deepEqual(vertical.flagged,['height'])
 assert.deepEqual(wallStudy(offer,{...item,unit:'in',size:70,wallWidth:69,wallHeight:31}).flagged,['width','height'])
 assert.deepEqual(wallStudy(offer,{...item,wallHeight:null}).flagged,['width'])
 assert.equal(wallStudy({...offer,width:null},item).review,true)
 assert.equal(wallStudy({...offer,tier:1},{...item,size:null}).panelWidth,240)
 assert.match(wallAdvice(offer,item,en=>en),/usable wall width/)
 assert.match(wallAdvice(offer,item,(_,zh)=>zh),/可用宽度/)
 for(const frame of ['A','B','consult','off']){
  assert.equal(issue(offer,{...item,size:200,frame}),'')
  assert.equal(issue({...offer,maxCm:150},{...item,size:151,frame}),'limit')
  assert.equal(issue(offer,{...item,size:78.74,unit:'in',frame}),'')
  assert.equal(issue(offer,{...item,size:78.75,unit:'in',frame}),'cap')
 }
})

test('Client brief includes room, quantity and version, excluding contact, note and media data',()=>{
 const input={...project,items:[{...item,notes:'PRIVATE'},{...item,placement:'Suite',frame:'B'}]}
 const report=briefItems(input,[{...offer,image:'private-display',extra:'internal'}])
 assert.deepEqual(report.map(x=>x.room),['Lobby','Suite'])
 assert.match(report[0].ref,/v4/);assert.match(report[0].label,/Blue · 蓝/)
 assert.match(report[0].details,/2 × 180 cm/);assert.match(report[0].review,/width.*\n.*宽度/)
 assert.doesNotMatch(JSON.stringify(report),/PRIVATE|private-display|internal/)
 for(const changed of [[],[{...offer,version:5}],[{...offer,audience:'collector'}],[{...offer,maxCm:100}]])
  assert.throws(()=>briefItems(input,changed),/Selection changed/)
})

test('Server-assisted title search requests one matching page, passes the stamp and rejects a changed scope',async()=>{
 const criteria={query:' Other ',filter:'review'}
 const calls=[]
 const server=async params=>{
  calls.push(params)
  return {search:true,stamp:'stable',rows:params.before?rows.slice(49,50):rows.slice(0,49),more:!params.before}
 }
 const first=await scanRequests(server,null,undefined,criteria)
 assert.deepEqual(calls,[{index:true,before:null,search:true,query:'Other',filter:'review'}])
 assert.equal(first.more,true)
 const second=await scanRequests(server,first,undefined,criteria)
 assert.equal(second.more,false)
 assert.equal(second.rows.length,50)
 assert.equal(calls[1].before,rows[48].id);assert.equal(calls[1].stamp,'stable')
 await assert.rejects(scanRequests(server,first,undefined,{...criteria,filter:'management'}),/changed/)
 await assert.rejects(scanRequests(server,first,undefined,{...criteria,query:'蓝'}),/changed/)
 assert.equal(calls.length,2)
 await assert.rejects(scanRequests(async p=>({...await server(p),stamp:'different'}),first,undefined,criteria),/changed/)
 await assert.rejects(scanRequests(async p=>({...await server(p),search:false}),first,undefined,criteria),/changed/)
})

test('Search never transmits other state and legacy servers retain the same caller-scoped item filters',async()=>{
 const calls=[]
 const legacy=async args=>{
  calls.push(args)
  return {rows:rows.slice(50),more:false}
 }
 await scanRequests(legacy,null,undefined,{query:'  ',filter:'all',notes:'staff'})
 assert.deepEqual(calls.pop(),{index:true,before:null})
 await scanRequests(legacy,null,undefined,{query:'蓝'.repeat(210),filter:'management',messages:['buyer']})
 assert.deepEqual(calls.pop(),{index:true,before:null,search:true,filter:'management',query:'蓝'.repeat(200)})
 for(const status of ['management','artist','technical','rights','withdrawn','declined']){
  const receipt={id:'private',lines:[...rows[50].lines,{snapshot:{en:'Other',zh:'其他'},status}]}
  assert.deepEqual(matchingItems(receipt,{query:'蓝',filter:status}),[])
  assert.deepEqual(matchingItems(receipt,{query:'其他',filter:status}),[2])
 }
})
