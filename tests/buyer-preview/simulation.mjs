import {sampleOwner} from './sample-owner.mjs'
import {fixture} from './fixture.mjs'
import {bridge} from './bridge.mjs'
export function integrated(rehearsal=false){
const buyer=fixture()
let signedIn=false
buyer.isSampleSignedIn=()=>signedIn
buyer.auth.onAuthStateChange((event,s)=>{signedIn=!!s})
buyer.auth.getSession().then(({data})=>{signedIn=!!data.session})
const owner=sampleOwner(buyer)
bridge(buyer,owner,rehearsal?'08 · Fictional data only · One tab · Sign out resets / 模拟测试':'03 / Role simulation · One test tab · Use sample data only')
if(rehearsal){
 const tools=document.createElement('details')
 const summary=document.createElement('summary')
 summary.textContent='Test tools · 测试工具'
 tools.append(summary)
 const trigger=document.createElement('button')
 trigger.textContent='Simulate lost receipt'
 trigger.onclick=()=>{
  buyer.loseReceipt()
  trigger.textContent='Next receipt will be interrupted'
  trigger.disabled=true
 }
 tools.append(trigger);document.querySelector('#demo').append(tools)
}
}
