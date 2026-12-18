import test from 'node:test'
import assert from 'node:assert/strict'
import {basics,coverage,photoFlags,proofFlags,scan,summarize} from '../staff/progress.mjs'
const info={title:'天坑',year:2018,medium:'陶瓷',series:'测试',width:240,height:120,unit:'cm',description:'说明'}
test('archive counts only recorded fields and valid oriented measurements',()=>{
 const f={info,total:1,accepted:0,archive:{number:'000001',code:'A'}}
 assert.equal(coverage(f,true).complete,true)
 assert.equal(coverage(f,true).approved,false)
 assert.equal(coverage(f,false).registered,null)
 assert.equal(coverage(f,true).registered,true)
 assert.equal(basics({...info,title:'待确认'}).title,false)
 assert.equal(basics({...info,year:''}).year,false)
 assert.equal(basics({specs:'700×260 cm'}).dimensions,false)
 assert.equal(basics({...info,width:0}).dimensions,false)
 assert.equal(basics({...info,unit:'pixels'}).dimensions,false)
 assert.equal(coverage({info:{}},true).complete,false)
 assert.equal(summarize([], 'title').yes.length,0)
 assert.equal(summarize([f,f].map(x=>({coverage:coverage(x,true)})),'registered').yes.length,2)
})
test('only eligible fronts and latest reviewed certificates count',()=>{
 const pic={shot:'front',path:'a.JPG',status:'accepted'}
 assert.equal(photoFlags([pic]).verifiedFront,true)
 assert.equal(photoFlags([{...pic,flag:'reshoot'},{...pic,path:'a.mov'}]).front,false)
 assert.equal(photoFlags([{...pic,status:'pending'}]).verifiedFront,false)
 const items=[{info:{kind:'certificate'},history:[{state:'returned'},{state:'checked'}]}]
 assert.deepEqual(proofFlags({items}),{proof:true,certificate:true,checked:false})
 assert.equal(proofFlags({items:[{info:{kind:'auction'},history:[{state:'checked'}]}]}).checked,false)
})
test('100 folders, mismatched memo IDs, incomplete reads and bounded evidence requests',async()=>{
 const rows=Array.from({length:100},(_,i)=>({card:String(i),total:0,coverage:{}}))
 let busy=0,max=0,n=0
 await scan(rows,[{title:'🎙 1',id:'1'},{card:'2',id:'2'},{title:'🎙 3',id:'3'}],{
   images:async()=>[],active:()=>true,tick:i=>n=i,
   proofs:async id=>{if(id==='0')throw Error();max=Math.max(max,++busy);await Promise.resolve();busy--;return {items:[]}},
   get:async id=>({card:id==='2'?id:null,details:{reference:'1'},files:[{bucket:'studio-docs',path:'memo.weba'}]})
 })
 assert.equal(n,100);assert.ok(max<=3)
 assert.equal(summarize(rows,'certificate').unknown.length,1)
 assert.equal(summarize(rows,'voice').yes.length,2)
 assert.equal(rows[3].coverage.voice,false)
})
