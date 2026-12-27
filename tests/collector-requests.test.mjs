import test from 'node:test'
import assert from 'node:assert/strict'
import {matchingItems} from '../buyer/requests.mjs'
import {readCase,publication,queueRows} from '../staff/buyer-desk.mjs'
import {fixture} from './buyer-preview/fixture.mjs'
import {newLine} from '../buyer/model.mjs'

test('The collector can filter bilingual titles and status on the same item, without indexing private text',()=>{
 const receipt={id:'f43c-2de9',lines:[
  {snapshot:{en:'Blue mountain',zh:'蓝山'},status:'review',notes:[{text:'internal'}]},
  {snapshot:{en:'Mountain',zh:'山'},status:'needs_info'},
  {snapshot:{en:'Light',zh:'光'},status:'replied'},
  ...['closed','withdrawn','declined'].map(status=>({snapshot:{en:'Other',zh:'其他'},status}))
 ]}
 const find=(query,filter)=>matchingItems(receipt,{query,filter})
 assert.deepEqual(find('山'),[1,2])
 assert.deepEqual(find('mountAIN','needs_info'),[2])
 assert.deepEqual(find(' Blue ','needs_info'),[])
 assert.deepEqual(find(' 2DE9 ','closed'),[4,5,6])
 assert.deepEqual(find('internal'),[])
 assert.deepEqual(find('光','replied'),[3])
})

test('Reopen a two-line CRM project after the collector answers the second line',async()=>{
 const client=fixture()
 client.signIn()
 const buyer=async p=>{
  const {data,error}=await client.rpc('qs_buyer',{p})
  assert.equal(error,null)
  return data
 }
 const staff={rpc:async(name,{p})=>{
  assert.equal(name,'qs_buyer')
  return {data:client.staffAction(p)}
 }}
 const [first,second]=await buyer({op:'catalog'})
 const project={kind:'collector',locale:'zh',items:[newLine(first),newLine(second)]}
 const {id}=await buyer({op:'submit',key:crypto.randomUUID(),rev:0,project})
 const claimed=client.staffAction({op:'claim',id,rev:1})
 const saved=client.staffAction({op:'note',id,rev:claimed.rev,line:2,status:'review',text:'INTERNAL'})
 const posted=client.staffAction(publication(saved,saved.lines[1],'needs_info','Which room?'))
 const pending=(await buyer({op:'history'})).rows[0]
 assert.deepEqual(matchingItems(pending,{filter:'needs_info'}),[2])
 assert.doesNotMatch(JSON.stringify(pending),/INTERNAL|Which room/)
 const detail=await buyer({op:'receipt',id,recent:true})
 assert.equal(detail.lines[1].messages.at(-1).text,'Which room?')
 assert.doesNotMatch(JSON.stringify(detail),/INTERNAL/)
 await buyer({op:'reply',line:2,id,rev:detail.rev,text:'Library'})
 const updated=await readCase(staff,posted,2,posted.contactId)
 assert.equal(updated.rev,posted.rev+1)
 assert.deepEqual(queueRows([updated],{filter:'waiting'}).map(x=>x.l.line),[2])
 assert.equal(updated.lines[1].messages.at(-1).text,'Library')
 assert.deepEqual(matchingItems((await buyer({op:'history'})).rows[0],{filter:'needs_info'}),[])
})

test('CRM rejects stale, wrong-case, wrong-contact, incomplete and revoked responses',async()=>{
 const row={id:'receipt',rev:7,contactId:'a',lines:[{line:1}]}
 for(const patch of [{rev:6},{id:'other'},{contactId:null},{summary:true},{lines:[]}]){
  await assert.rejects(readCase({rpc:async()=>({data:{...row,...patch}})},row,1,'a'),/Stale version/)
 }
 await assert.rejects(readCase({rpc:async()=>({error:{code:'42501'}})},row,1),e=>e.code==='42501')
})
