import test from 'node:test'
import assert from 'node:assert/strict'
import {decision,readDecision,metadata,indexRows,filterRows,collect,validDate} from '../staff/proof-index.mjs'
import {proofFlags} from '../staff/progress.mjs'
const folder=card=>({card,archive:{number:'00000'+card,code:'QS-AB-O-00'+card},info:{title:'山'+card,series:'山水'}})
const cert={kind:'certificate',source:'工作室',date:'2020-02-29',ref:'QS-88'}
const file=(info,history=[])=>({info,history,added:'2026-12-18'})
test('partial dates preserve original precision and reject impossible dates',()=>{
 for(const v of ['','1992','2018-12','2020-02-29'])assert.equal(validDate(v),true)
 for(const v of ['2019-02-29','2020-13','2000-11-31','12/10','2020-00'])assert.equal(validDate(v),false)
})
test('immutable review history, legacy notes, unclassified submissions and reclassification',()=>{
 const original={original_name:'sample.pdf',claim:'p. 9'}
 const x=file(original,[{state:'checked',note:decision(cert,'已回查原件')}])
 assert.equal(metadata(x).kind,'certificate')
 assert.equal(proofFlags({items:[x]}).checked,true)
 x.history.unshift({state:'returned',note:'请补背面'})
 assert.equal(proofFlags({items:[x]}).checked,false)
 assert.equal(metadata(x).source,'工作室')
 x.history.unshift({state:'checked',note:decision({...cert,kind:'exhibition'},'现场清单')})
 assert.equal(proofFlags({items:[x]}).certificate,false)
 assert.equal(readDecision(x.history[2].note).body,'已回查原件')
 assert.equal(original.kind,undefined)
 assert.equal(metadata(file(null)).kind,'unclassified')
 assert.equal(readDecision('QS-PROOF/1 broken').body,'QS-PROOF/1 broken')
 assert.throws(()=>decision(cert,' '))
 assert.throws(()=>decision(cert,'甲'.repeat(500)))
})
test('same-work pages stay together, cross-work duplicate references are flagged but never merged',()=>{
 const groups=[{folder:folder(1),items:[file(cert),file(cert)]}]
 assert.ok(indexRows(groups).every(r=>!r.duplicate))
 groups.push({folder:folder(2),items:[file({...cert,ref:'ｑｓ- 88',date:'2022'}),file({kind:'auction',ref:'QS-88'})]})
 const rows=indexRows(groups)
 assert.equal(rows.length,4)
 assert.equal(rows[0].date,'2022')
 assert.equal(rows[3].date,'')
 assert.equal(filterRows(rows,'','certificate','pending',true).length,3)
 assert.equal(filterRows(rows,'QS-AB-O-001','','',false).length,2)
 assert.equal(filterRows(rows,'工作室','','',false).length,3)
 assert.equal(filterRows(rows,'000002','auction','pending',false).length,1)
})
test('partial failures remain visible and reads are bounded',async()=>{
 let busy=0,peak=0
 const {failed,rows}=await collect(Array.from({length:66},(_,i)=>folder(i)),async id=>{
  peak=Math.max(peak,++busy);await Promise.resolve();busy--
  if(id===4)throw Error()
  return {items:[file(cert)]}
 },()=>true,()=>{})
 assert.deepEqual(failed,[4]);assert.equal(rows.length,65);assert.ok(peak<=4)
})
