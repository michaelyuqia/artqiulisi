import {test} from 'node:test'
import assert from 'node:assert/strict'
import {interviewStatus,interviewEditor,bakerQuestions} from '../staff/baker-interview.mjs'
test('Baker House prompts and the private response follow only the selected work',t=>{
 class Element{
  children=[]
  append(x){this.children.push(x)}
  prepend(x){this.children.unshift(x);x.remove=()=>this.children.shift()}
  querySelector(){return this.children[0]}
 }
 globalThis.document={createElement:()=>new Element()}
 t.after(()=>delete globalThis.document)
 const form=new Element()
 for(let i=1;i<=5;i++){
  const f={card:'BH-0'+i,info:{}}
  assert.match(interviewStatus(f),/pending/)
  interviewEditor(form,f)
  assert.equal(form.children.length,1)
  const panel=form.children[0]
  assert.deepEqual(panel.children[2].children.map(x=>x.textContent),bakerQuestions)
  assert.equal(panel.children[3].children[0].value,'')
  f.info.bakerInterview='访谈 '+i
  interviewEditor(form,f)
  assert.match(interviewStatus(f),/recorded/)
  assert.equal(form.children[0].children[3].children[0].value,'访谈 '+i)
 }
 for(const card of ['BH-06','BH-010','ED-01','LIST-01',null]){
  interviewEditor(form,{card,info:{}})
  assert.equal(form.children.length,0)
 }
})
