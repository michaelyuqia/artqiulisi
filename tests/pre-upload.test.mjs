import test from 'node:test'
import assert from 'node:assert/strict'
import {identities,candidates,checkIdentity} from '../staff/identity.mjs'
import {measuredAxes} from '../staff/speech-fields.mjs'
import {organizeNotes,speechWarnings,parseReview} from '../staff/organize-notes.mjs'
import {processVoice} from '../staff/local-voice.mjs'

test('all registry pages, permanent prefix collisions, and original-only parent links',async()=>{
 const data=Array.from({length:84},(_,i)=>({kind:i===83?'D':'O',code:'QS-AA-'+(i===83?'D':'O')+'-'+String(i+1).padStart(3,'0')}))
 const calls=[]
 const records=await identities({rpc:async(_,q)=>{calls.push(q.p_offset);return {data:data.slice(q.p_offset,q.p_offset+41)}}},()=>true)
 assert.deepEqual(calls,[0,40,80])
 assert.equal(records.size,84)
 assert.equal(checkIdentity('D','QS-AA',data[82].code,records),'')
 assert.ok(checkIdentity('D','QS-AA',data[83].code,records))
 assert.ok(checkIdentity('O','QS-A1','',records))
 assert.ok(checkIdentity('link','','missing',records))
 assert.equal(checkIdentity('link','',data[83].code,records),'')
 assert.deepEqual(candidates('Blue Sea、Bright Sky、山水系列').map(t=>t.collision),[true,true,false])
 await assert.rejects(identities({rpc:async()=>({error:true})},()=>true))
})
const fields=text=>Object.fromEntries(organizeNotes(text).map(x=>[x.key,x.value]))
test('Mandarin edits, conflicts, mixed dimensions and packaging',()=>{
 assert.equal(fields('作品名称是天坑，尺寸两米四乘一米二。').specs,'两米四 × 一米二')
 assert.equal(fields('创作于2 0 1 8年，包装尺寸240乘120厘米。').year,'2018')
 assert.equal(fields('木箱尺寸260乘130厘米').specs,undefined)
 assert.equal(fields('创作于2018年，不对，是2019年。').year,undefined)
 assert.equal(fields('创作于二零一八年，完成于2019年。').year,undefined)
 assert.ok(speechWarnings('作品叫山，作品叫海。').length)
 assert.deepEqual(parseReview({title:'山'},'作品叫山，作品叫海。').extra,[])
 assert.equal(fields('作品名是天坑。我希望观众看到不对称的美。').title,'天坑')
})
test('explicit axes only, converted to selected unit, always manual review',()=>{
 const raw='高一米二，宽二百四十厘米，厚十五毫米'
 assert.deepEqual(measuredAxes(raw,'cm').map(x=>[x.key,x.value,x.review]),[['width','240',true],['depth','1.5',true]])
 assert.deepEqual(measuredAxes('高一点二米，宽240厘米','mm').map(x=>x.value),['1200','2400'])
 for(const s of ['240乘120厘米','包装尺寸，高240厘米','高1米，高2米','厚约5厘米'])assert.deepEqual(measuredAxes(s,'cm'),[])
 assert.deepEqual(measuredAxes(raw,'in'),[])
})
test('Chinese survives a translation failure, abort never restores a stale transcript',async t=>{
 const controller=new AbortController()
 const old=globalThis.Worker
 t.after(()=>{if(old)globalThis.Worker=old;else delete globalThis.Worker})
 globalThis.Worker=class{
  postMessage(){this.onmessage({data:{zh:'作品名是天坑'}});this.onerror()}
  terminate(){}
 }
 const result=await processVoice(new Float32Array(3),()=>{},controller.signal)
 assert.equal(result.transcript,'作品名是天坑')
 assert.equal(result.en,'')
 await assert.rejects(processVoice(new Float32Array(3),()=>controller.abort(),controller.signal),/closed/)
})
