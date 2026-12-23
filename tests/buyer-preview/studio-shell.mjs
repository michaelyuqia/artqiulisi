// Isolated role rehearsal. Only the two real Studio views are imported.
import '../../staff/locale.mjs'
import {collectorDesk} from '../../staff/collector.mjs'
import {contacts} from '../../staff/portal.mjs'
export function rehearsal(buyer,owner,sample){
const el=id=>document.getElementById(id)
const toggle=el('switch'),flow=el('flow'),team=el('team'),crm=el('crm'),picker=el('reviewer')
let desk,who
if(sample)buyer.rpc('qs_buyer',{p:{op:'catalog'}}).then(({data})=>{if(data?.length)el('study').src=data[0].image})
for(const email of buyer.team)picker.add(new Option(email,email))
who=picker.value
function enter(session){
 el('entry').hidden=true
 el('desk').hidden=el('exit').hidden=toggle.hidden=false
 desk=collectorDesk(flow,buyer,session.user,{sample})
 toggle.focus()
}
el('enter').onclick=()=>enter(buyer.signIn())
buyer.auth.getSession().then(({data})=>{if(data.session&&!desk)enter(data.session)})
const dirty=()=>crm.querySelector('form[data-edited]')
const busy=()=>desk?.busy()||crm.querySelector('[inert]')
async function view(){
 crm.replaceChildren()
 buyer.switchOwner(who)
 await contacts(owner,()=>!team.hidden,undefined,undefined,{buyerOnly:true})
 const details=crm.querySelector('.buyer-desk')
 if(details)details.open=true
}
picker.onchange=async()=>{
 if(busy()||dirty()&&!confirm('Discard unsaved changes? 放弃未保存内容？')){picker.value=who;return}
 who=picker.value
 await view()
}
el('exit').onclick=async()=>{
 if(busy()||!confirm('Reset this sample session? 清空本次模拟数据？'))return
 desk?.destroy()
 await buyer.auth.signOut()
 location.reload()
}
toggle.onclick=async()=>{
 if(busy()||dirty()&&!confirm('Discard unsaved changes? 放弃未保存内容？'))return
 const open=team.hidden
 flow.hidden=open
 team.hidden=!open
 toggle.textContent=open?'Return to buyer · 返回藏家':'Qiuli Si CRM · 成员与客户'
 if(open)await view()
 else{
  crm.replaceChildren()
  const nav=flow.querySelector('.collector-workspace').shadowRoot.querySelectorAll('nav button')
  const track=[...nav].find(el=>['My requests','我的咨询'].includes(el.textContent))
  if(!desk.changed())track?.click()
 }
 toggle.focus()
 scrollTo(0,0)
}
}
