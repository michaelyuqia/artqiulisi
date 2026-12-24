// Owner rehearsal only, never imported by the live entry point.
import {collectorDesk} from '../../staff/collector.mjs'
import {rehearsal} from './studio-shell.mjs'
import {fixture} from './fixture.mjs'
import {sampleOwner} from './sample-owner.mjs'
import {references,rehearsalStorage} from './catalogue09.mjs'
import {issue,fitsPurpose} from '../../buyer/model.mjs'
const bytes=new Blob([Uint8Array.from(atob(QA_CATALOGUE),c=>c.charCodeAt(0))],{type:'image/webp'})
const works=references()
const buyer=fixture({getItem(){return null},setItem(){}},{guided:true,references:works})
const owner=sampleOwner(buyer)
buyer.storage=rehearsalStorage(bytes,buyer.canView)
owner.layoutOnly=false
owner.storage=rehearsalStorage(bytes,()=>true)
const links=[]
const staff=buyer.staffAction
buyer.staffAction=p=>{
 if(p.op==='sources')return {...staff(p),namedAccess:true,links}
 if(p.op==='visibility'&&p.decision==='approve'){
  if(p.recipients?.length!==1||p.recipients[0].contact!=='sample-contact')throw Error('Choose verified contacts')
  const result=staff(p)
  const link={...p.recipients[0],settings:p.settings,id:p.id,version:p.version,valid:true}
  links.push(link)
  Object.assign(works.find(x=>x.id===p.id),p.settings,{audience:link.purpose})
  summarize()
  return result
 }
 const result=staff(p)
 if(p.op==="visibility"||p.op==="retire")summarize()
 return result
}
const call=buyer.rpc
buyer.rpc=async(name,args)=>{
 const p=args.p
 if(['submit','save'].includes(p?.op)&&p.project.items.some(x=>{
  const o=works.find(y=>y.id===x.id)
  return issue(o,x)||!fitsPurpose(o,p.project.kind)
 }))return {error:Error('Selection changed')}
 return call(name,args)
}
const login=buyer.signIn
buyer.signIn=()=>login({startHidden:true})
rehearsal(buyer,owner,true)
// Compare independent, in-memory views. Never use this switch with a real client.
const el=id=>document.getElementById(id)
const other=fixture({getItem(){return null},setItem(){}},{
 references:[],user:{id:'0259386d-0953-40e2-9cb6-d24bf340ee48',email:'second@example.invalid'}
})
other.storage=rehearsalStorage(bytes,()=>false)
let otherDesk
const compare=el('compare'),toggle=el('switch'),badge=el('access-state')
function summarize(){
 const open=staff({op:'sources'}).offers.filter(x=>x.active).map(x=>'T'+x.tier)
 const mode=otherDesk?'Buyer B · 未受邀':el('team').hidden?'Buyer A · 模拟买家':'Studio · 工作室'
 badge.textContent=mode+'　/　'+(otherDesk?'No invitation · 未获邀请':
  open.length?'Open to A · 已向 A 开放 '+open.join(', '):'Hidden · 已隐藏')
}
new MutationObserver(()=>{
 compare.hidden=el('desk').hidden||!el('team').hidden
 badge.hidden=el('desk').hidden
 summarize()
}).observe(el('desk'),{attributes:true,attributeFilter:['hidden']})
new MutationObserver(()=>{
 compare.hidden=!el('team').hidden
 summarize()
}).observe(el('team'),{attributes:true,attributeFilter:['hidden']})
compare.onclick=async()=>{
 compare.disabled=true
 try{
  if(otherDesk){
   otherDesk.destroy();otherDesk=null
   el('other').hidden=true
   el('flow').hidden=toggle.hidden=false
   compare.textContent='View as uninvited buyer B · 查看未受邀买家 B'
  }else{
   el('flow').hidden=toggle.hidden=true
   el('other').hidden=false
   otherDesk=collectorDesk(el('other'),other,other.signIn({startHidden:true}).user,{sample:true})
   compare.textContent='Back to buyer A · 返回买家 A'
   await otherDesk.ready
  }
  summarize()
 }finally{compare.disabled=false;compare.focus()}
}
el('quick').onclick=()=>{
 buyer.signIn()
 document.querySelector('#team .qa').textContent='Buyer A already has a T2 invitation. In Inquiry paths choose Hide work to withdraw it. In Requests, claim an inquiry and reply. · 买家 A 已获 T2 邀请。在咨询入口中隐藏作品可撤回开放。在咨询列表中认领并回复。'
 const o=staff({op:'sources'}).offers.find(x=>x.tier===2)
 // Use the same simulated state transitions as the manual path.
 if(o.decision!=='pending')return
 buyer.staffAction({op:'visibility',decision:'approve',confirmed:true,id:o.id,version:o.version,stamp:o.stamp,
  recipients:[{contact:'sample-contact',email:'buyer@example.invalid',purpose:'both'}],
  settings:{frames:['B'],maxCm:150}})
 const approved=staff({op:'sources'}).offers.find(x=>x.id===o.id)
 buyer.staffAction({op:'visibility',decision:'open',confirmed:true,id:o.id,version:o.version,stamp:approved.stamp})
 el('enter').click()
}
