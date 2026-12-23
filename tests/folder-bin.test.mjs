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
