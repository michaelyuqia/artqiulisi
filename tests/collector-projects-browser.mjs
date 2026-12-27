// Local browser regression exercise. Synthetic RPCs and synthetic artwork
// references only. No production client, data, real credentials or network.
// Bundle with esbuild (format=esm), use in place of buyer.js in a temporary
// copy of buyer/index.html, and serve only on loopback with buyer/buyer.css.
// Run one 375px or 1280px frame at a time. Read the visible output element.
import {fixture} from './buyer-preview/fixture.mjs'
import {mount} from '../buyer/app.mjs'
if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))throw Error('Local exercise only')
const report=document.createElement('output')
document.body.prepend(report)
const checks=[]
const ok=(x,label)=>{if(!x)throw Error(label);checks.push(label)}
const tick=()=>new Promise(resolve=>setTimeout(resolve,40))
const waitFor=async check=>{
 for(let i=0;i<60;i++){if(check())return;await tick()}
 throw Error('No expected result')
}
const btn=label=>[...document.querySelectorAll('button')].find(x=>x.textContent.startsWith(label))
const click=async label=>{const target=btn(label);if(!target)throw Error('Missing '+label);target.click();await tick()}
const fits=label=>ok(document.documentElement.scrollWidth<=innerWidth+1,label+' width '+innerWidth)
const fill=(name,value)=>{const i=document.querySelector('input[name="'+name+'"]');i.value=value;i.dispatchEvent(new Event('input',{bubbles:true}))}
const text=()=>document.body.innerText
const expand=()=>{document.querySelector('.project-switcher').open=true}
const c=fixture({getItem:()=>null,setItem:()=>{}})
c.signIn()
const rpc=c.rpc
const projects=[]
const index=()=>projects.map(({projectId:id,name,rev})=>({id,name,rev}))
const d=()=>({kind:'commercial',locale:'en',org:'',city:'',items:[],saved:[]})
let recover=null,late,finish,rolledBack=false,watcher,changed=true,denied=false
let inputs=[],serverSearch=false
const old={id:'older',created:'2026-01-01',lines:[{snapshot:{en:'Earlier selection',zh:'早期作品'},status:'review'}]}
const auth=c.auth.onAuthStateChange
c.auth.onAuthStateChange=listener=>{watcher=listener;return auth(listener)}
c.rpc=async(name,{p})=>{
 const success=obj=>({data:structuredClone(obj)})
 if(p.op==='history'&&late)return new Promise(resolve=>finish=()=>resolve(success({rows:[{id:'old-session',lines:[{snapshot:{en:'SECRET-LATE',zh:'晚'},status:'review'}]}],more:false})))
 if(p.op==='history'){
  if(p.index&&!p.before)inputs.push(p)
  if(serverSearch){
   ok(p.search===true&&p.index&&p.filter==='management','management server query')
   return success({rows:[{...old,lines:[{snapshot:{en:'Earlier selection',zh:'早期作品'},status:'management'}]}],stamp:'assisted',search:true,more:false})
  }
  if(p.index&&p.before){
   ok(p.stamp==='first','stamp forwarded')
   if(denied)return {error:{code:'42501',message:'Access denied'}}
   return success({rows:[old],more:false,stamp:changed?'changed':'first'})
  }
  const {data}=await rpc(name,{p})
  return success({...data,more:true,...(p.index?{stamp:'first'}:{})})
 }
 if(p.op==='lookup'&&p.key===recover?.key)return success(recover)
 if(p.op==='draft')return success({rev:0,project:null,projects:index()})
 if(p.op.startsWith('project_')){
  if(rolledBack)return {error:{message:'Unknown operation'}}
  let obj=projects.find(x=>x.projectId===p.projectId)
  if(p.op==='project_create'){
   obj={projectId:crypto.randomUUID(),name:p.name,rev:0,project:d()}
   projects.push(obj)
  }
  if(!obj)throw Error('No project')
  if(p.op==='project_save'){
   ok(obj.rev===p.rev,'revision'); obj.project=p.project;obj.rev++
  }
  if(p.op==='project_submit'){
   const reply=await rpc(name,{p:{...p,op:'submit',rev:0}})
   if(reply.error)throw Error(reply.error.message)
   recover={id:reply.data.id,key:p.key,projectId:obj.projectId}
   obj.rev++;obj.project=d()
   return {error:{message:'Network'}}
  }
  return success({...obj,projects:index()})
 }
 if(p.op==='save'||p.op==='submit')throw Error('Cross-project write')
 return rpc(name,{p})
}
try{
 await mount(c,false)
 expand();fill('projectName','A private hotel');await click('Create project')
 ok(text().includes('A private hotel'),'named context');fits('browse')
 const work=(await rpc('qs_buyer',{p:{op:'catalog'}})).data[1]
 const card=[...document.querySelectorAll('.card')].find(x=>x.innerText.includes(work.en))
 card.querySelector('button').click();await tick();await click('Study size')
 fill('placement','A room');fill('size',180);fill('wallWidth',120);fill('wallHeight',250)
 ok(document.querySelector('.fit-advice').textContent.includes('usable wall width'),'fit orientation')
 fits('study');await click('Add to inquiry')
 expand();await click('Default draft');ok(text().includes('Save your current draft'),'dirty guard')
 await click('Save draft');ok(text().includes('Draft saved'),'project saved')
 await click('Preview bilingual');ok(text().includes(work.zh)&&text().includes(work.en)&&text().includes('A room'),'brief');fits('brief')
 await click('Return to inquiry');expand();fill('projectName','B private hotel');await click('Create project')
 ok(!text().includes('A room'),'rooms isolated')
 expand();await click('A private hotel');ok(text().includes('A room'),'reopen named')
 rolledBack=true;await click('Save draft');ok(text().includes('Save not confirmed')&&text().includes('A room'),'legacy mismatch unchanged');rolledBack=false
 await click('Send project inquiry');ok(text().includes('Check receipt'),'interrupted')
 await click('Check receipt');ok(text().includes('Receipt found')&&text().includes('A room'),'recover')
 await click('My requests');ok(text().includes('View receipt'),'history available')
 fill('lookup','早');fill('lookup','早期');fill('lookup','早期作品')
 await waitFor(()=>text().includes('incomplete'))
 ok(inputs.length===1&&inputs[0].search&&inputs[0].query==='早期作品'&&inputs[0].filter==='all','debounced title only')
 ok(document.querySelector('[name=lookup]').maxLength===200,'search capped')
 ok(text().includes('incomplete')&&!text().includes('No matching')&&!text().includes('Earlier selection'),'changed snapshot fails closed')
 changed=false
 await click('Retry full search')
 ok(text().includes('Earlier selection'),'retried older title')
 await click('Clear filters')
 serverSearch=true
 const select=document.querySelector('.request-controls select')
 select.value='management';select.dispatchEvent(new Event('change'))
 await waitFor(()=>text().includes('Earlier selection'))
 ok(text().includes('Management review')&&!text().includes('incomplete'),'server-assisted status match')
 await click('Clear filters');serverSearch=false
 late=true
 fill('lookup','SECRET-LATE');await waitFor(()=>!!finish)
 // The user changes filters while a previous query is still in flight.
 await click('Clear filters')
 finish();await tick()
 ok(!text().includes('SECRET-LATE'),'cleared query ignores late result')
 finish=null
 fill('lookup','SECRET-LATE');await waitFor(()=>!!finish)
 watcher('SIGNED_IN',{user:{id:'another'}});finish();await tick()
 ok(!text().includes('A private hotel')&&!text().includes('A room')&&!text().includes('SECRET-LATE')&&!document.querySelector('.request-controls'),'session cleared')
 late=false;denied=true
 await mount(c,false)
 await click('My requests');fill('lookup','Earlier selection');await waitFor(()=>!document.querySelector('.request-controls'))
 ok(!document.querySelector('.request-controls')&&!text().includes('Earlier selection')&&text().includes('Buyer sign in'),'revoked history access clears buyer workspace')
 report.textContent='PASS '+checks.length+' project checks at '+innerWidth
}catch(e){report.textContent='FAIL '+e+' '+e.stack}
