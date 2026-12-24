// Owner rehearsal only, never imported by the live entry point.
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
  return result
 }
 return staff(p)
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
