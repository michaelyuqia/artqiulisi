import test from 'node:test'
import assert from 'node:assert/strict'
import {moveFolders} from '../staff/folder-bin.mjs'
const a={card:'A',rev:3,info:{title:'A',series:'X',unit:'cm',coverPath:'tmp',coverTurns:'90'}}
test('dashboard batch deduplicates, reports conflicts and preserves metadata',async()=>{
 const writes=[]
 const client={rpc:async(name,p)=>{writes.push([name,p]);return {data:p.p_card==='A'?4:0}}}
 assert.deepEqual(await moveFolders(client,[a,a,{...a,card:'B'}],false,()=>true,()=>{}),{saved:1,failed:['B']})
 assert.equal(writes.length,2)
 assert.deepEqual(writes[0],['qs_save_folder',{p_card:'A',p_rev:3,p_info:{title:'A',series:'X',unit:'cm',dashboardTrash:'1'}}])
 assert.equal(a.info.dashboardTrash,undefined)
})
test('session close stops batch and active record cannot be restored',async()=>{
 let calls=0
 const client={rpc:async()=>{calls++;throw Error()}}
 assert.deepEqual(await moveFolders(client,[a],true,()=>true,()=>{}),{saved:0,failed:['A']})
 await moveFolders(client,[a,{...a,card:'B'}],false,()=>!calls,()=>{})
 assert.equal(calls,1)
})
test('media folder deletion leaves artwork visibility intact and reports failed writes',async()=>{
 const info={...a.info,dashboardTrash:'1'}
 const calls=[]
 const rpc=async(name,p)=>{
  calls.push(p)
  if(p.p_card==='B')return {error:'stale'}
  if(p.p_card==='C')throw Error('offline')
  return {data:p.p_rev+1}
 }
 const move=(rows,restore=false)=>moveFolders({rpc},rows,restore,()=>true,()=>{},'media')
 const rows=['A','B','C','D'].map(card=>({...a,card,info}))
 assert.deepEqual(await move(rows),{saved:2,failed:['B','C']})
 assert.deepEqual(calls[0].p_info,{title:'A',series:'X',unit:'cm',dashboardTrash:'1',mediaFolderTrash:'1'})
 const hidden={...a,rev:4,info:calls[0].p_info}
 assert.deepEqual(await move([hidden]),{saved:0,failed:['A']})
 assert.equal(calls.length,4)
 assert.equal((await move([hidden],true)).saved,1)
 assert.deepEqual(calls[4].p_info,{title:'A',series:'X',unit:'cm',dashboardTrash:'1'})
})
