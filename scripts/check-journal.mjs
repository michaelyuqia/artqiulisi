import {stories} from '../src/journal.mjs'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const inventory=JSON.parse(read('docs/wechat-inventory.json'))
const ids=new Set(stories.map(s=>s.id))
assert.equal(ids.size,stories.length)
const seen=new Set()
for(const row of inventory.items){
 for(const key of [row.id,row.url,row.date&&row.title+row.date].filter(Boolean)){
  assert(!seen.has(key),key)
  seen.add(key)
 }
 if(row.candidate)assert(ids.has(row.candidate))
}
const local=new Set(),remote=new Set()
for(const s of stories){
 const figures=[s.hero,...s.sections.map(x=>x.image),...s.gallery||[]].filter(Boolean)
 for(const lang of ['en','zh']){
  const html=read('dist/'+(lang==='zh'?'zh/':'')+(s.place||'journal')+'/'+s.id+'/index.html','utf8')
  for(const [i,section] of s.sections.entries()){
   assert(section.title[lang]&&section.body[lang])
   assert(html.includes('id="story-section-'+(i+1)+'"'))
   assert(html.includes(section.body[lang].split(/[&'"<>]/)[0].slice(0,28)))
  }
  for(const f of figures){
   assert(f.caption[lang]&&html.includes(f.src.replaceAll('&','&amp;')),f.src)
   if(f.src.startsWith('/')){
    assert.equal(read('dist'+f.src).compare(read('public'+f.src)),0)
    local.add(f.src)
   }else remote.add(f.src)
  }
  for(const ref of s.sources)assert(html.includes(ref.url.replaceAll('&','&amp;')),ref.url)
 }
}
console.log({pages:2*stories.length,localMediaCompared:local.size,externalImagesMarkupOnly:remote.size,inventory:inventory.items.length})
for(const prefix of ['', 'zh/']){
 const series=read('dist/'+prefix+'series/roaring-waves/index.html','utf8')
 assert(series.includes('147 × 215')&&series.includes('240 × 120'))
 const exhibition=read('dist/'+prefix+'exhibitions/shanghai-tai-art-museum/index.html','utf8')
 assert(exhibition.includes(prefix?'开幕那一刻':'The moment the exhibition opened'))
 for(const page of [series,exhibition]) assert(!/sqlchn\.com|微信号|联系电话/i.test(page))
}
for(const prefix of ['', 'zh/']){
 for(const path of ['inquiries',...stories.map(s=>(s.place||'journal')+'/'+s.id)]){
  const html=read('dist/'+prefix+path+'/index.html','utf8')
  const block=html.match(/<section class="china-phones">([\s\S]*?)<\/section>/)?.[1]
  assert(block?.includes(prefix?'中国大陆电话（+86）':'Mainland China phone numbers (+86)'),path)
  assert(block.includes(prefix?'司佳倡':'Jiachang Si'))
  assert.deepEqual([...block.matchAll(/href="tel:(\+\d+)"/g)].map(x=>x[1]),['+8613683399319','+8618911468243'])
  assert(block.includes(prefix?'备用邮箱':'Backup email'))
  assert.deepEqual([...block.matchAll(/href="mailto:([^"]+)"/g)].map(x=>x[1]),['461697119@qq.com'])
  assert(!/<img|<svg|qr|微信|weiying/i.test(block))
  if(path==='inquiries'){
   for(const address of ['mailto:yuqia5888@gmail.com','mailto:qy266@cornell.edu','tel:+17133841169'])assert(html.includes(address))
   assert(html.includes('action="mailto:yuqia5888@gmail.com'))
  }
 }
}
console.log('20 bilingual China phone blocks checked')
