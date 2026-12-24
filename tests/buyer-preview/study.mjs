import {fixture} from './fixture.mjs'
import {configure} from '../../buyer/study.mjs'
import {node,button,newLine,measure,frameName} from '../../buyer/model.mjs'
const t=en=>en,host=document.querySelector('main')
const demo=document.querySelector('#demo')
demo.hidden=false;demo.textContent='01 / Size & frame study · Illustrative art only · No live submissions'
fixture().rpc('qs_buyer',{p:{op:'catalog'}}).then(({data})=>{
 function open(o){
  const x=newLine(o);x.size=o.tier===2?180:120;x.frame='B'
  host.replaceChildren()
  const options={host,o,x,t,image:f=>Object.assign(new Image(),{src:f.image,alt:f.en}),commit:item=>{
   host.replaceChildren(node('h1','Study saved in this view only'),node('p',[o.en,measure(item.size,item.unit),frameName(item.frame,t)].join(' · ')),button('Edit',()=>{host.replaceChildren();configure(options)}))
   host.focus()
  }};configure(options)
 }
 for(const o of data.filter(x=>x.tier>1))document.querySelector('nav').append(button('Tier '+o.tier,()=>open(o)))
 open(data.find(o=>o.tier===2))
})
