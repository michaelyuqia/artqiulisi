import test from 'node:test'
import assert from 'node:assert/strict'
import {organizeNotes,corrections,reviewText,parseReview} from '../staff/organize-notes.mjs'
import {groupUploads,saveGroup} from '../staff/batch-intake.mjs'

const fields=s=>Object.fromEntries(organizeNotes(s).map(x=>[x.key,x.value]))
test('Separate notes, probable names, Chinese descriptions and English titles',()=>{
 const s='这个作品是斯秋莉的作品然后年是2019年我创造这部作品因为我喜欢它这是我的艺术家'
 const result=fields(s)
 assert.equal(result.year,'2019')
 assert.equal(result.maker,undefined)
 assert.equal(result.title,undefined)
 assert.equal(result.titleEn,undefined)
 assert.equal(result.description,'这件作品创作于2019年。我创作这件作品，是因为我喜欢它。')
 assert.deepEqual(corrections(s),[{from:'斯秋莉',to:'司秋利'}])
 assert.equal(fields(s.replace('斯秋莉','司秋利')).maker,'司秋利')
 assert.equal(reviewText('我希望大家看到這幅畫裡的藍色。'),'我希望大家看到这幅画里的蓝色。')
 assert.equal(fields('作品名是力量\n英文名是Power\n签名在背面').titleEn,'Power')
 assert.equal(fields('这件作品是我在2019年创作的，灵感来自海浪。').series,undefined)
 assert.match(fields('创作于二零一九年，黑色像一条河，白色像天上的云。').description,/黑色像一条河，白色像天上的云/)
 assert.equal(fields('这件作品创作于2018年，创作于2019年。').year,undefined)
 assert.equal(fields('2019年展览，大概是2017年创作。').year,undefined)
 assert.equal(fields('2019年。').year,undefined)
 assert.equal(fields('拍卖成交价100万，我希望大家注意蓝色。证书已寄出。').description,'我希望大家注意蓝色。')
 assert.equal(fields('这幅画叫星空，艺术家是张明，材质是陶磁。').medium,undefined)
})
test('AI suggestions need evidence. Do not infer rights, year or an unrelated title',()=>{
 const source='这件作品叫星空，我希望观众看到蓝色。'
 const output=parseReview({title:'星空',titleEn:'The sky',maker:'司秋利',rights:'yes',year:'2019',context:'我希望观众看到蓝色',description:'这件作品于2019年在北京展出。',corrections:[{from:'错误',to:'正确'}]},source)
 assert.deepEqual(output.extra.map(x=>x.key),['title','context'])
 assert.equal(output.description,'')
 assert.deepEqual(output.edits,[])
})
test('100 independently dictated works, alternating formats, no shared information',()=>{
 for(let i=1;i<=100;i++){
  const year=1900+i, name='山水'+i
  const text=['这件作品叫'+name+'，艺术家是李明，创作于'+year+'年，尺寸'+i+'乘100厘米。','作品名是'+name+'\n作者是李明\n年份是'+year+'年\n尺寸是'+i+'厘米乘以100厘米。','《'+name+'》，作者是李明，完成于'+year+'年，尺寸为'+i+'×100厘米。','这幅画叫'+name+'作者是李明创作于'+year+'年尺寸是'+i+'乘100厘米。'][i%4]
  const r=fields(text+'我想表达自由。')
  assert.equal(r.title,name);assert.equal(r.year,String(year));assert.equal(r.maker,'李明')
  assert.equal(r.specs,i+' × 100 厘米');assert.ok(r.description.includes(name)&&r.description.includes('自由'))
 }
})
const file=(name,folder='')=>({name,size:123,webkitRelativePath:folder?'parent/'+folder+'/'+name:'',text:async()=>name.split('.')[0]})
test('No guessing from size, title, folder or unsupported files',()=>{
 const r=groupUploads([file('240×120.jpg'),file('240×120.png'),file('a.jpg','山'),file('b.jpg','山'),file('a.jpg','海'),file('BH-01-front.jpg'),file('bh-01背面.png'),file('x.exe'),{name:'too.pdf',size:50000001}])
 assert.deepEqual(r.items.map(x=>x.files.length),[1,1,2,1,2]);assert.equal(r.invalid.length,2)
})
test('100 private drafts, 400 files and one failed transfer retried without duplicating drafts or files',async()=>{
 const files=Array.from({length:100},(_,i)=>String(i+1).padStart(6,'0')).flatMap(id=>['-front.jpg','-back.jpg','.weba','.txt'].map(ext=>file(id+ext)))
 const {items,invalid}=groupUploads(files)
 assert.equal(items.length,100);assert.equal(invalid.length,0)
 const drafts=new Map(),objects=new Map()
 let interrupted=false
 const deps={user:'me',hash:async f=>f.name,active:()=>true,
  rpc:async ({p_action,p_id,p_data})=>{
   if(p_action==='get')return structuredClone(drafts.get(p_id))
   assert.equal(p_action,'save')
   const id='item-'+drafts.size
   drafts.set(id,{id,author:'me',details:p_data,files:[]})
   return {id}
  },
  client:{storage:{from:bucket=>({download:async path=>({data:objects.get(path)}),upload:async(path,f,options)=>{
   if(f.name==='000012-back.jpg'&&!interrupted){interrupted=true;return {error:{statusCode:'500'}}}
   assert.equal(options.upsert,false)
   assert.equal(objects.has(path),false)
   assert.equal(bucket,f.name.endsWith('.weba')?'studio-docs':'archive-private')
   const item=drafts.get(path.split('/')[2])
   assert.ok(f.name.startsWith(item.details.reference))
   objects.set(path,f);item.files.push({path})
   return {}
  }})}}
 }
 for(const item of items){
  if(item.label==='000012')await assert.rejects(saveGroup(item,deps),/upload/)
  else await saveGroup(item,deps)
 }
 await saveGroup(items[11],deps)
 assert.equal(drafts.size,100);assert.equal(objects.size,300)
 for(const d of drafts.values()){
  assert.equal(d.details.description,d.details.reference);assert.equal(d.files.length,3)
 }
 await assert.rejects(saveGroup(items[1],{...deps,user:'stranger'}),/locked/)
 await assert.rejects(saveGroup(items[2],{...deps,active:()=>false}),/closed/)
})
test('A descriptive clause stays with its surrounding thought, despite absent field labels',()=>{
 const a=fields('这是我在景德镇烧制的一幅瓷板画，取名叫《涌动》，当时海风很大，我想把风吹过水面的感觉留在这件作品里。')
 assert.equal(a.title,'涌动')
 assert.ok(a.description.includes('当时海风很大'))
 const b=fields('作品名是云，创作于2021年。我用釉料反复叠加，烧了好几次，才有了现在这种层次。那天刚下过雨。')
 assert.equal(b.description,'《云》创作于2021年。我用釉料反复叠加，烧了好几次，才有了现在这种层次。那天刚下过雨。')
 assert.equal(fields('这个是2019年我做的，叫山河，主要用蓝色的釉料，想表达一种平静。').year,'2019')
 assert.equal(fields('000080').description,undefined)
})
