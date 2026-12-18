import test from 'node:test'
import assert from 'node:assert/strict'
import {moveDraft,ownDraft,toggleDetails,displayTitle,hasContent,allSubmissions,trashed} from '../staff/draft-trash.mjs'
test('Trash preserves titles and metadata, including full-length Unicode and absent fields',()=>{
 for(const details of [{title:'Untitled · 待命名'},{title:'天坑',year:'2018',context:'记录'},{title:'山'.repeat(160)},{title:'山'.repeat(158)+'🌊',context:'文字 "test"\n'}]){
  const deleted=toggleDetails(details,false)
  assert.ok([...deleted.title].length<=160)
  assert.equal(trashed({details:deleted}),true)
  assert.deepEqual(toggleDetails(deleted,true),details)
 }
 assert.equal(hasContent({title:' ',credit:'',year:''}),false)
 assert.equal(hasContent({title:'',description:'蓝色'}),true)
})
test('Cancel and stale or protected drafts never write',async()=>{
 const item={author:'a',id:'1',rev:2,title:'天坑'}
 let writes=0
 const rpc=async a=>{if(a.p_action!=='get')writes++;return {...item,files:[],details:{title:item.title}}}
 assert.equal(await moveDraft(rpc,item,'a',()=>true,()=>false),false)
 for(const overrides of [{author:'b'},{card:'IN-1'},{title:'🎙 BH-01'},{rev:1}]){
  await assert.rejects(moveDraft(rpc,{...item,...overrides},'a',()=>true,()=>true))
 }
 assert.equal(writes,0)
 assert.equal(ownDraft(item,'b'),false)
})
test('Trash can be found after page one, without exposing the internal marker',async()=>{
 const items=Array.from({length:61},(_,id)=>({id,title:'山'}))
 items[60].title=toggleDetails({title:'天坑'},false).title
 const loaded=await allSubmissions(async({p_offset})=>items.slice(p_offset,p_offset+30),()=>true)
 assert.deepEqual(loaded.filter(trashed).map(displayTitle),['天坑'])
})
