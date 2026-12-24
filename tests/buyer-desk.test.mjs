import test from 'node:test'
import assert from 'node:assert/strict'
import {publication,queueRows,staffCall} from '../staff/buyer-desk.mjs'
function request(id,contactId){
 const snapshot={id:'collector-study',source:'mountains',tier:2,en:'Mountains',zh:'群山'}
 const lines=['submitted','review','withdrawn','closed','declined'].map((status,i)=>({
  line:i+1,status,snapshot,review:i===1?[{text:'internal'}]:[],notes:['private']
 }))
 const items=lines.map(l=>({id:snapshot.id,placement:'Wall '+l.line}))
 return {id,contactId,person:'Test',email:'client@example.invalid',rev:8,canRespond:true,coordinator:'owner@example.invalid',project:{items},lines}
}
test('CRM association uses exact contact record, not a duplicate name or address',()=>{
 const r=[request('first','abc'),request('second','def'),request('third',null)]
 assert.deepEqual(queueRows(r,{contact:'abc',query:' wall 2 '}).map(({r,l})=>[r.id,l.line]),[['first',2]])
 assert.deepEqual(queueRows(r,{contact:'abc',filter:'unlinked'}),[])
 assert.deepEqual([...new Set(queueRows(r,{filter:'unlinked'}).map(x=>x.r.id))],['third'])
 assert.equal(queueRows(r,{query:'群山'}).length,15)
 assert.equal(queueRows(r,{query:'MOUNTAINS'}).length,15)
})
test('mixed project filters per line and excludes terminal items from assignment',()=>{
 const rows=[request('test',null)]
 const nums=filter=>queueRows(rows,{filter}).map(x=>x.l.line)
 assert.deepEqual(nums('submitted'),[1])
 assert.deepEqual(nums('assigned'),[1,2])
 assert.deepEqual(nums('ready'),[2])
 assert.deepEqual(nums('closed'),[3,4,5])
 assert.deepEqual(queueRows([]),[])
})
test('publish is a minimal private reply for one exact revision',()=>{
 const r=request('test','abc')
 assert.deepEqual(publication(r,r.lines[1],'replied','  Please confirm dimensions.  '),
  {op:'publish',id:r.id,rev:8,line:2,status:'replied',text:'Please confirm dimensions.',confirmed:true})
 for(const invalid of ['   ','x'.repeat(2001)])assert.throws(()=>publication(r,r.lines[1],'replied',invalid))
 assert.throws(()=>publication(r,r.lines[0],'artist','text'))
 for(const line of r.lines.slice(2))assert.throws(()=>publication(r,line,'closed','ok'))
 assert.throws(()=>publication({...r,canRespond:false},r.lines[0],'replied','ok'))
 assert.throws(()=>publication({...r,coordinator:null},r.lines[0],'replied','ok'))
})
test('RPC matches the existing client envelope and does not report an empty or rejected write as success',async()=>{
 const p={op:'queue'}
 const envelope=[]
 const client={rpc:async(...args)=>{envelope.push(args);return {data:[]}}}
 assert.deepEqual(await staffCall(client,p),[])
 assert.deepEqual(envelope,[['qs_buyer',{p}]])
 for(const result of [{error:{code:'42501'}},{error:{message:'Stale version'}},{data:null}]){
  await assert.rejects(staffCall({rpc:async()=>result},{op:'claim'}))
 }
})
