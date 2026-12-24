// Offline local browser harness only. Supply a temp HTML path, then open it in a test browser.
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const file=process.argv[2]
if(!file?.endsWith('.html'))throw Error('Supply a temporary HTML path')
const text=path=>readFileSync(path,'utf8')
const artist=readFileSync('public/artworks/tiankeng-panel.webp').toString('base64')
const code=String.raw`
import {contacts} from './staff/portal.mjs'
import {configure} from './buyer/study.mjs'
import {newLine} from './buyer/model.mjs'
import {references,rehearsalStorage} from './tests/buyer-preview/catalogue09.mjs'
const output=document.querySelector('output')
async function run(){
 const checks=[]
 const check=(v,name)=>{if(!v)throw Error(name);checks.push(name)}
 const get=s=>document.querySelector(s)
 const wait=()=>new Promise(resolve=>setTimeout(resolve,35))
 const find=t=>[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith(t))
 const click=t=>{let b=find(t);if(!b||b.disabled)throw Error(t+' unavailable');b.click()}
 const bytes=new Blob([Uint8Array.from(atob(ARTIST),c=>c.charCodeAt(0))],{type:'image/webp'})
 const person={person:'QA buyer',email:'project@example.invalid',id:'qa',current:'collector',state:'registered',created:'2026-01-01'}
 const o={...references()[1],decision:'pending',stamp:'0',code:'TEST-ONLY',archiveVersion:'1',eligible:true}
 let links=[],failed=false
 const client={storage:rehearsalStorage(bytes,()=>true),async rpc(name,{p}){
  if(p.op==='contacts'){
   if(p.search&&!failed){failed=true;return {error:Error('Offline')}}
   return {data:{rows:[person],state:'all',pending:0,unsent:0,rooms:0}}
  }
  if(p.op==='sources')return {data:{namedAccess:true,controls:true,sources:[],offers:[{...o},{...o,id:'other',code:'OTHER'}],links}}
  if(p.op==='visibility'){
   if(p.decision==='approve')links=p.recipients.map(r=>({...r,id:o.id,version:1,settings:p.settings,valid:true}))
   o.decision=p.decision;o.stamp=String(+o.stamp+1);o.active=o.decision==='open'
   return {data:{ok:true}}
  }
  throw Error(p.op)
 }}
 await contacts(client,()=>true,null,null,{buyerWork:{code:o.code,version:1,kind:'O'}})
 await wait()
 check(document.querySelectorAll('[data-offer]').length===1,'Work filter')
 click('Approve work')
 const ready=async t=>{for(let i=0;i<90&&find(t)?.disabled;i++)await wait()}
 await ready('Confirm approval')
 click('Confirm approval')
 const search=get('fieldset input[type=search]')
 check(document.activeElement===search&&o.decision==='pending','Empty contact blocked')
 search.value='project'
 const enter=()=>search.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
 enter();await wait()
 check(document.body.textContent.includes('Unable to verify'),'Offline feedback')
 enter();await wait();click('+ QA buyer')
 const select=get('fieldset select')
 check(document.activeElement===select,'Contact focus')
 select.value='commercial';select.onchange()
 const size=get('fieldset input[type=number]');size.value='150';size.oninput()
 get('fieldset input[value=B]').click()
 check(document.documentElement.scrollWidth<=innerWidth+1,'Staff width '+document.documentElement.scrollWidth)
 click('Confirm approval');await wait()
 check(o.decision==='approve'&&!o.active&&links[0].purpose==='commercial','Approved hidden')
 click('Open to buyers');await ready('Confirm opening');click('Confirm opening');await wait()
 check(o.active&&get('.bq-links').innerText.includes(person.email),'Explicit opening')
 click('Linked works');await wait()
 check(document.querySelectorAll('[data-offer]').length===1,'CRM contact filter')
 click('Hide work');click('Confirm hide');await wait()
 check(o.decision==='hide','Hide')
 document.querySelector('style').textContent=BUYER_CSS
 const host=document.querySelector('main');host.replaceChildren()
 const offer={...o,...links[0].settings}
 let saved
 configure({host,o:offer,x:newLine(offer),t:(en,zh)=>innerWidth<=400?zh:en,image:()=>{const i=new Image();i.src=URL.createObjectURL(bytes);return i},commit:x=>saved=x})
 check(!!find('150 cm')&&!find('180 cm')&&!find('Dark')&&!find('深色'),'Scoped options')
 click('150 cm');click(innerWidth<=400?'浅木色':'Light wood')
 check(document.documentElement.scrollWidth<=innerWidth+1,'Buyer width')
 click(innerWidth<=400?'加入咨询':'Add to inquiry')
 check(saved.size===150&&saved.frame==='B','Size and frame')
 output.textContent='PASS '+innerWidth+' '+checks.join(', ')
}
run().catch(e=>output.textContent='FAIL '+e.message)
`
const js=(await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false,platform:'browser',define:{ARTIST:JSON.stringify(artist),BUYER_CSS:JSON.stringify(text('buyer/buyer.css')),__QS_SALON_ONLY__:'false'}})).outputFiles[0].text
writeFileSync(file,'<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src blob:"><style>'+text('staff/staff.css')+'</style><body><output style="overflow-wrap:anywhere">Running</output><main id="desk"><section id="team"><div id="crm"></div></section></main><script>'+js.replaceAll('</script','<\\/script')+'</script></body></html>',{flag:'wx'})
