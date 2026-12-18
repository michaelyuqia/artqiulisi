import test from 'node:test'
import assert from 'node:assert/strict'
import {findWorks,checkIdentity} from '../staff/identity.mjs'

const records=new Map(['O','D','U'].map(kind=>{
 const code='QS-FST-'+kind+'-001'
 return [code,{code,kind,series:'QS-FST',title_zh:'《福寿桃》',title_en:'Longevity Peach'}]
}))
test('same title across original, design and unit never changes eligibility',()=>{
 assert.deepEqual(findWorks(records,'D','福寿桃').map(w=>w.kind),['O'])
 assert.deepEqual(findWorks(records,'link','PEACH fst').map(w=>w.kind),['O','D'])
 assert.deepEqual(findWorks(records,'D','QS-FST-D-001'),[])
 assert.ok(checkIdentity('D','QS-FST','QS-FST-D-001',records))
})
test('full width numbers and variations in separators match the issued ID',()=>{
 assert.deepEqual(findWorks(records,'link','qs–fst o００１').map(w=>w.code),['QS-FST-O-001'])
 assert.deepEqual(findWorks(records,'link','桃 missing'),[])
})
