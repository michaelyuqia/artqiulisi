import test from 'node:test'
import assert from 'node:assert/strict'
import {organizeSeries,seriesOf} from '../staff/selection.mjs'
const work={title:'A',series:'山、海、云',year:'2025',unit:'cm',height:'120',notes:'keep'}
test('create multiple series, rename in place, merge, split and remove without disturbing other series',()=>{
 const update=(source,names,member=true)=>organizeSeries(work,source,names,member)
 assert.deepEqual(update('',seriesOf({series:'雪、雨，雪'})),{...work,series:'山、海、云、雪、雨'})
 assert.deepEqual(update('海',['江']),{...work,series:'山、江、云'})
 assert.equal(update('海',['山']).series,'山、云')
 assert.equal(update('海',['江','河']).series,'山、江、河、云')
 assert.equal(update('海',['江'],false).series,'山、云')
 assert.equal(update('雨',['雪'],false),work)
 assert.equal(organizeSeries({...work,series:'海'},'海',['海'],false).series,'')
 assert.throws(()=>update('海',['a'.repeat(121)]),/120/)
 assert.equal(work.series,'山、海、云')
})
