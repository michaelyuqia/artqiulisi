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
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1,s.id)
  assert(html.includes('class="wrap journal-opening"'),s.id)
  for(const [i,section] of s.sections.entries()){
   assert(section.title[lang]&&section.body[lang])
   assert(html.includes('id="story-section-'+(i+1)+'"'))
   assert(html.includes(section.body[lang].split(/[&'"<>]/)[0].slice(0,28)))
  }
  if(s.galleryReport){
   const {source,caption,label}=s.galleryReport
   assert(!s.gallery?.length && s.sources.some(ref=>ref.url===source.url))
   const section=html.split('id="story-images"')[1]?.split('</section>')[0]
   assert(section?.includes('href="'+source.url+'"') && section.includes(caption[lang]) && section.includes(label[lang]))
   assert(!section.includes('<img') && html.includes('href="#story-images"'))
  }
  for(const f of figures){
   assert(f.caption[lang]&&html.includes(f.src.replaceAll('&','&amp;')),f.src)
   if(f.src.startsWith('/')){
    assert.equal(read('dist'+f.src).compare(read('public'+f.src)),0)
    local.add(f.src)
   }else remote.add(f.src)
  }
  for(const ref of s.sources){
   if(ref.url) assert(html.includes(ref.url.replaceAll('&','&amp;')),ref.url)
   else {
    assert(ref.headline && ref.note?.[lang] && html.includes(ref.headline))
    assert(html.includes('href="#story-sources"') && !html.includes('href="null"'))
   }
  }
 }
}
console.log({pages:2*stories.length,localMediaCompared:local.size,externalImagesMarkupOnly:remote.size,inventory:inventory.items.length})
for(const item of inventory.pressBatch) assert(ids.has(item.entry))
for(const prefix of ['dist/','dist/zh/']){
 const portrait='/press/Qiuli-Si-official-portrait-2018.jpeg'
 assert(read(prefix+'about/index.html','utf8').includes(portrait))
 assert.deepEqual(read('dist'+portrait),read('public'+portrait))
 const expo=read(prefix+'journal/jingdezhen-ceramics-expo-2018/index.html','utf8')
 for(const label of ['240 × 120','圣宴2018','扑花蝴蝶若知人'])assert(expo.includes(label))
 assert(read(prefix+'journal/guangzhou-art-fair-2018/index.html','utf8').includes('/about/'))
}
for (const root of ['/','/zh/']) {
 const index=read('dist'+root+'journal/index.html','utf8')
 const ranks=Array.from(index.matchAll(/data-archive-item data-slot="[^"]*" data-rank="(\d+)"/g),m=>m[1])
 assert.equal(ranks.length,stories.length+1)
 assert.equal(new Set(ranks).size,ranks.length)
 assert.equal((index.match(/data-slot="lead"/g)||[]).length,1)
 assert.equal((index.match(/data-slot="news"/g)||[]).length,3)
 assert(index.includes('name="view"') && index.includes('id="browse"'))
 for(const story of stories){
  const url=root+(story.place||'journal')+'/'+story.id+'/'
  assert.equal(index.split('href="'+url+'"').length,2,url)
 }
}
