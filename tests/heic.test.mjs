import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {accepts,formats,uploadShoot,readShoot} from '../staff/shoot-media.mjs'
import {saveGroup,groupUploads} from '../staff/batch-intake.mjs'
import {createHash} from 'node:crypto'
const bytes=process.env.HEIC_SAMPLE?readFileSync(process.env.HEIC_SAMPLE):Buffer.from('000000146674797068656963000000006d696631','hex')
const digest=createHash('sha256').update(bytes).digest('hex')
for(const ext of ['HEIC','HeIf'])test('private original '+ext,async()=>{
 const f=new File([bytes],'A.'+ext),lower=ext.toLowerCase()
 assert.ok(accepts(f)&&formats.includes('.'+lower))
 const files=[],path='intake/me/1/'+digest+'.'+lower
 const client={storage:{from:b=>{
 assert.equal(b,'archive-private')
 return {upload:async(key,file,opts)=>{
 assert.equal(opts.upsert,false);assert.equal(opts.contentType,'image/'+lower)
 assert.equal(key,path);assert.deepEqual(Buffer.from(await file.arrayBuffer()),bytes)
 files.push({path:key,file});return {}
 },download:async key=>({data:files.find(x=>x.path===key).file})}
 }}}
 await uploadShoot(client,path,f,{})
 assert.deepEqual(Buffer.from(await (await readShoot(client,path)).data.arrayBuffer()),bytes)
 files.length=0
 const item=groupUploads([f]).items[0]
 await saveGroup(item,{user:'me',active:()=>true,rpc:async()=>({id:'1',author:'me',files}),hash:async()=>digest,client})
 assert.equal(files.length,1)
})
test('reject invalid and oversized originals',async()=>{
 for(const data of ['fake','\x00\x00\x00\x10ftypavif0000'])await assert.rejects(uploadShoot({},'bad.heic',new File([data],'bad.heic'),{}),/header/)
 assert.ok(!accepts({name:'a.HEIC',size:200000001}))
})
test('Artwork media picker, draft and photographer inputs offer HEIC and HEIF',()=>{
 const html=readFileSync(new URL('../staff/index.html',import.meta.url),'utf8')
 const media=html.match(/<form id="upload">[\s\S]*?<input[^>]+type="file"[^>]*accept="([^"]+)"/)?.[1]
 const draft=html.match(/<input[^>]+id="materials"[^>]*accept="([^"]+)"/)?.[1]
 for(const accept of [media,draft,formats]){
  for(const token of ['.jpg','.mov','.heic','.heif','image/heic','image/heif'])assert.ok(accept?.split(',').includes(token),token)
 }
})
