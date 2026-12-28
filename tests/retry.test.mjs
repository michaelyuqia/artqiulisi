import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {groupUploads,saveGroup} from '../staff/batch-intake.mjs'
const hash=async blob=>createHash('sha256').update(new Uint8Array(await blob.arrayBuffer())).digest('hex')
const image=new File([Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64')],'000001-front.webp')
const damaged=new Blob([new Uint8Array(image.size)])
for(const mode of ['ack lost','bad new','bad existing','bad conflict','good conflict','read failed','session closed']){
 test('Batch integrity: '+mode,async()=>{
  const item=groupUploads([image]).items[0],objects=new Map()
  const path='intake/me/1/'+await hash(image)+'.webp'
  if(mode==='bad existing')objects.set(path,damaged)
  let drafts=0,writes=0,active=true
  const rpc=async p=>{
   if(p.p_action==='save')drafts++
   return {id:'1',author:'me',files:[...objects.keys()].map(path=>({path}))}
  }
  const bucket={
   async upload(key,file,opt){
    assert.equal(key,path);assert.equal(opt.upsert,false)
    writes++
    objects.set(key,mode.startsWith('bad')?damaged:file)
    if(mode==='ack lost')throw Error('interrupted')
    return mode.endsWith('conflict')?{error:{statusCode:409}}:{}
   },
   async download(key,opts,fetch){
    assert.equal(fetch.cache,'no-store')
    if(mode==='session closed')active=false
    return mode==='read failed'?{error:true}:{data:objects.get(key)}
   }
  }
  const save=()=>saveGroup(item,{rpc,hash,user:'me',active:()=>active,client:{storage:{from:b=>{assert.equal(b,'archive-private');return bucket}}}})
  if(mode==='ack lost')await assert.rejects(save(),/interrupted/)
  if(mode.startsWith('bad'))await assert.rejects(save(),/checksum/)
  else if(mode==='read failed')await assert.rejects(save(),/verify/)
  else if(mode==='session closed')await assert.rejects(save(),/closed/)
  else assert.equal((await save()).files.length,1)
  assert.equal(drafts,1);assert.equal(objects.size,1);assert.equal(writes,mode==='bad existing'?0:1)
 })
}
