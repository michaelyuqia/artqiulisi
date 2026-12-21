import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {accepts,readShoot,uploadShoot,video} from '../staff/shoot-media.mjs'
test('200 MB clip retries missing parts and reconstructs the original',async()=>{
 const digest=async blob=>{const h=createHash('sha256');for await(const chunk of blob.stream())h.update(chunk);return h.digest('hex')}
 const file=new File(Array.from({length:8},(_,i)=>new Uint8Array(25000000).fill(i)),'clip.MOV')
 assert.equal(accepts(file),true)
 assert.equal(accepts({name:'clip.mp4',size:file.size+1}),false)
 assert.equal(accepts({name:'clip.html',size:5}),false)
 assert.equal(video('sample.WEBM'),true)
 const path='intake/user/draft/'+await digest(file)+'.mov'
 const db=new Map();let stop=true
 const client={storage:{from:bucket=>({
  upload:async(key,data)=>{
   assert.ok(data.size<=50000000)
   if(stop&&key.endsWith('2.bin'))return {error:{statusCode:503}}
   if(db.has(key))return {error:{statusCode:409}}
   db.set(key,data);return {}
  },
  download:async key=>({data:db.get(key)})
 })}}
 const send=()=>uploadShoot(client,path,file,{},()=>{})
 assert.ok((await send()).error);assert.ok(!db.has(path))
 stop=false;assert.ok(!(await send()).error)
 const result=await readShoot(client,path)
 assert.equal(result.data.type,'video/quicktime')
 assert.equal(await digest(result.data),await digest(file))
 db.delete(path+'/0.bin');assert.ok((await readShoot(client,path)).error)
})
