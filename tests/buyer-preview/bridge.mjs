// Test-only switch. Never included by buyer/live.mjs or staff/app.js.
import {mount} from '../../buyer/app.mjs'
import {contacts} from '../../staff/portal.mjs'
import {node,button} from '../../buyer/model.mjs'
export async function bridge(buyer,owner,label){
 const demo=document.querySelector('#demo'),main=document.querySelector('#main'),crm=node('section'),desk=node('div')
 desk.id='crm';crm.hidden=true;crm.id='sample-desk'
 main.after(crm)
 const title=node('h1','Members & CRM · 成员与客户')
 title.tabIndex=-1
 crm.append(node('small','QIULI SI  /  STUDIO TEST'),title,
  node('p','Open a submitted inquiry or select a contact below. Claim the inquiry before replying. Only synthetic records are shown.'),desk)
 const picker=node('select')
 picker.setAttribute('aria-label','Sample CRM owner · 模拟负责人')
 for(const email of buyer.team||[])picker.add(new Option(email,email))
 const view=async()=>{
  desk.replaceChildren()
  title.focus()
  await contacts(owner,()=>!crm.hidden,undefined,undefined,{buyerOnly:true})
  if(crm.hidden)return
  const details=desk.querySelector('.buyer-desk')
  if(details)details.open=true
 }
 let who=picker.value
 picker.onchange=async()=>{
  if(desk.querySelector('[inert]')||desk.querySelector('form[data-edited]')&&!confirm('Discard unsaved changes? 放弃未保存内容？')){
   picker.value=who;return
  }
  who=picker.value;buyer.switchOwner(who);await view()
 }
 if(buyer.team)desk.before(picker)
 const toggle=button('Qiuli Si CRM',async()=>{
  if(main.inert||desk.querySelector('[inert]'))return
  const open=crm.hidden
  if(!open&&desk.querySelector('form[data-edited]')&&!confirm('Close this sample desk and discard unsaved text?'))return
  main.hidden=document.querySelector('header').hidden=document.querySelector('#message').hidden=open
  crm.hidden=!open;desk.replaceChildren()
  toggle.textContent=open?'Return to buyer':'Qiuli Si CRM'
  if(open){
   if(buyer.team)buyer.switchOwner(picker.value)
   await view()
  }else{
   const history=[...document.querySelectorAll('nav button')].find(el=>['My requests','我的咨询'].includes(el.textContent))
   if(buyer.isSampleSignedIn())history?.click()
   else main.focus()
  }
  scrollTo(0,0)
 })
 demo.hidden=false
 demo.append(node('span',label),toggle)
 await mount(buyer,true)
}
