import test from 'node:test'
import assert from 'node:assert/strict'
import {newLine,issue,measure} from '../buyer/model.mjs'
test('T3 is checked before rounding and frame is independent',()=>{
 const o={id:'r',tier:3,version:1},x=newLine(o)
 for(const [size,unit,expected] of [[200,'cm',''],[200.01,'cm','cap'],[78.75,'in','cap'],[78.74,'in',''],[200.000001,'cm','cap'],[-1,'in','size']])
 for(const frame of ['A','B','C','off','consult'])assert.equal(issue(o,{...x,size,unit,frame}),expected)
 assert.equal(measure(200),'200 cm / 78.74 in')
 assert.equal(measure(180),'180 cm / 70.87 in')
})
test('original fixed, usage separate, revisions checked',()=>{
 const o={id:'r',tier:1,version:1},x=newLine(o)
 assert.ok(issue(o,{...x,size:150}));assert.ok(issue(o,{...x,quantity:2}));assert.ok(issue(o,{...x,version:0}))
 assert.ok(issue(o,{...x,intent:'usage',media:'cover'}));assert.equal(issue({...o,tier:2},{...x,size:240}),'')
})
