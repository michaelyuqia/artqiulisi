import {fixture} from './fixture.mjs'
import {mount} from '../../buyer/app.mjs'
import {node,button} from '../../buyer/model.mjs'
const client=fixture(),bar=document.querySelector('#demo')
bar.hidden=false
bar.append(node('span','02 / Simulation · Sample data only · No emails or live inquiries'))
const tools=node('details'),status=node('span')
status.setAttribute('role','status')
tools.append(node('summary','Test scenarios'))
for(const [title,fn] of [
 ['Lose next receipt',()=>client.loseReceipt()],['Change edition terms',()=>client.bump('study-edition')],
 ['Simulate studio question',()=>client.simulateReply()],['Reset samples',()=>{client.reset();location.reload()}]
])tools.append(button(title,()=>{try{fn();status.textContent=title+' ✓'}catch{status.textContent='Submit an open inquiry first.'}}))
bar.append(tools,status)
mount(client,true)
