import test from 'node:test'
import assert from 'node:assert/strict'
import {issue, newLine, ceiling, studySizes, tier3MaxCm} from '../buyer/model.mjs'

test('Edition guidance, controls and the named ceiling use the unframed long edge',()=>{
 const edition={id:'edition-test',version:1,tier:3,maxCm:250,frames:['A']}
 assert.equal(tier3MaxCm,200)
 assert.equal(ceiling(edition),200)
 for(const [size,unit,expected] of [[200,'cm',''],[78.74,'in',''],[200.01,'cm','cap'],[78.75,'in','cap']]){
  for(const frame of ['off','A','consult'])
   assert.equal(issue(edition,{...newLine(edition),frame,size,unit}),expected)
 }
 const lower={...edition,maxCm:120}
 assert.equal(issue(lower,{...newLine(lower),size:120.01}),'limit')
 assert.equal(issue(lower,{...newLine(lower),size:47.25,unit:'in'}),'limit')
 assert.deepEqual(studySizes(lower),[80,120])
 assert.equal(issue({...edition,tier:2},{...newLine(edition),size:240}),'')
})
