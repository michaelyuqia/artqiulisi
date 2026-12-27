// Browser-only integration exercise, synthetic owner and receipts, no network backend.
import {contacts} from '../staff/portal.mjs'

export async function runStaffScenario(root){
 const checks=[]
 const ok=(value,label)=>{if(!value)throw Error(label);checks.push(label)}
 const tick=()=>new Promise(resolve=>setTimeout(resolve,15))
 const at='2026-01-01T01:00:00Z'
 const ref='5e26804c-88ce-49ee-ba87-1b78ccae3c81'
 const person={id:'approved-contact',person:'Sample',email:'client@example.invalid',created:at,state:'registered',requested:'collector'}
 const source={kind:'O',code:'STUDY-1',token:'opaque',image:'site/'+'e'.repeat(64)+'.webp',role:'simulation',
  en:'Synthetic artwork',zh:'测试作品',medium:'Ceramic',series:'Study',width:40,height:60,unit:'cm'}
 const {image,token,code,kind,...metadata}=source
 const snapshot={...metadata,id:'edition-study',tier:2,source:'study',version:1,termsEn:'Sample only',termsZh:'仅示意'}
 const item={intent:'physical',id:snapshot.id,version:1,placement:'private location',quantity:2,size:120,frame:'A',unit:'cm',notes:'<img onerror="alert(1)" src=x>'}
 const project={items:[item],kind:'commercial',org:'Sample team',locale:'zh',city:'City'}
 const l={archive:{code,kind,visibility:"active",series:"Synthetic",version:1,submittedVersion:"1"},line:1,status:'submitted',snapshot,notes:[],messages:[],review:[],changed:false}
 const r={project,id:ref,rev:1,lines:[l],created:at,person:person.person,email:person.email,contactId:person.id,coordinator:null}
 const calls=[]
 let denied=false,stale=false,approved,releaseOld
 const client={
  storage:{from:()=>({download:async()=>({data:new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="150" height="120"><rect width="120" height="100" fill="teal"/></svg>'],{type:'image/svg+xml'})})})},
  async rpc(name,{p}){
   if(denied)return {error:{code:'42501'}}
   if(name==='qs_buyer'&&p.op==='contacts'){
    const page={state:'all',more:false,pending:0,rooms:0,unsent:0,rows:[person]}
    if(p.search==='delayed')await new Promise(resolve=>{releaseOld=resolve})
    if(p.search==='offline')throw Error('Simulated outage')
    if(p.search==='missing')page.rows=[]
    if(p.search==='pages'){
     if(!p.before)page.more=true
     else page.rows=[{...person,id:'later',person:'Older contact'}]
    }
    return {data:page}
   }
   if(name!=='qs_buyer')throw Error(name)
   calls.push(p)
   if(p.op==='case'&&p.id===r.id)return {data:structuredClone(r)}
   if(p.op==='queue'){
    if(p.contact)return {data:structuredClone([r,{...r,id:'restricted',contactId:null}])}
    const items=Array.from({length:22},(_,i)=>({...r,id:'row-'+i}))
    return {data:structuredClone(p.before?items.slice(20):items.slice(0,21))}
   }
   if(p.op==='catalog')return {data:[{...snapshot,image}]}
   if(p.op==='sources')return {data:{controls:true,namedAccess:true,links:[],sources:[source],offers:approved?[approved]:[]}}
   if(p.op==='offer'){approved={...p,...metadata,active:true,version:p.version+1};return {data:approved}}
   if(p.id!==r.id||r.rev!==p.rev||stale)return {error:{message:'Stale version'}}
   if(p.op==='claim'){r.coordinator='owner@example.invalid';r.canRespond=true}
   else if(p.op==='note'){l.status=p.status;l.notes.push({by:r.coordinator,at,text:p.text})}
   else if(p.op==='review'){l.status='review';l.review.push({...p,by:r.coordinator,at})}
   else if(p.op==='publish'){l.status=p.status;l.messages.push({by:'studio',at,text:p.text})}
   else throw Error('Unexpected operation '+p.op)
   r.rev++
   return {data:structuredClone(r)}
  }
 }
 let opened
 const init=()=>contacts(client,()=>true,null,null,{openWork:(id,k)=>{opened=[id,k]}})
 const get=s=>root.querySelector(s)
 const click=async label=>{
  const target=[...root.querySelectorAll('button')].find(x=>x.textContent.startsWith(label))
  if(!target)throw Error('Missing '+label)
  target.click();await tick()
 }
 const edit=(x,v)=>{x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))}
 const width=label=>ok(document.documentElement.scrollWidth<=innerWidth+1,label+' fits '+innerWidth)
 await init()
 ok(!calls.length,'queue loads on demand')
 get('#crm article details').open=true
 await click('Buyer requests')
 ok(root.querySelectorAll('.bq-item').length===1,'CRM contact filters by exact ID')
 width('contact')
 await click('Open')
 ok(get('.bq-grid').textContent.includes('<img onerror=')&&!get('img[src=x]'),'untrusted notes are text')
 ok(!get('.bq-reply'),'claim required')
 await click('Open registered work')
 ok(opened[0]===code&&opened[1]===kind,'exact archive callback')
 await click('Claim')
 edit(get('.bq-reply textarea'),'First draft')
 const search=async query=>{
  edit(get('#crm article .crm-bar input'),query)
  await click('Search ·')
 }
 await search('pages')
 await click('Load more contacts')
 ok(root.querySelectorAll('#crm article details').length===2,'additional CRM page preserves earlier cards')
 await search('offline')
 ok(root.textContent.includes('Previous results remain')&&get('.bq-reply textarea').value==='First draft','network outage preserves results and draft')
 await search('delayed')
 edit(get('#crm article .crm-bar input'),'missing')
 await click('Search ·')
 ok(!get('#crm article details'),'filtered contacts can be empty')
 releaseOld();await tick()
 ok(!get('#crm article details'),'a late response cannot replace newer results')
 await click('Open CRM contact')
 const back=get('[data-buyer-return]')
 ok(back?.closest('details')?.open&&document.activeElement===back.previousElementSibling,'reveal linked CRM contact through active filters and focus it')
 await click('← Back to inquiry')
 ok(document.activeElement.textContent.startsWith('Open CRM contact')&&get('.bq-reply textarea').value==='First draft','return to original inquiry preserves focus and draft')
 const privateForm=get('.bq-private form')
 privateForm.querySelector('select').value='artist'
 edit(privateForm.querySelector('textarea'),'PRIVATE')
 await click('Save note')
 ok(get('.bq-reply textarea').value==='First draft','note save preserves separate unsent reply')
 ok(l.status==='artist'&&!l.messages.length,'concept route does not publish a reply')
 edit(get('.bq-grid section:nth-child(2) input'),'Lobby')
 await click('Open concept')
 ok(!/PRIVATE|client@|private location|onerror/.test(get('dialog').textContent),'restricted concept card')
 await click('Close')
 get('.bq-private details').open=true
 const decision=get('.bq-private details form')
 decision.querySelector('select').value='changes'
 decision.querySelector('input[type=date]').value='2026-01-01'
 decision.querySelector('input:not([type=date])').value='test-evidence'
 edit(decision.querySelector('textarea'),'Review only')
 await click('Record decision')
 ok(l.review.length===1&&!l.messages.length,'dated review with evidence is internal')
 const draft=get('.bq-reply textarea')
 edit(draft,'Please confirm.')
 await init()
 person.email='changed@example.invalid'
 await init()
 await click('Open CRM contact')
 ok(!get('[data-buyer-return]')&&get('.bq-status').textContent.includes('no longer matches'),'changed CRM identity cannot be opened')
 person.email=r.email
 await init()
 ok(get('.bq-reply textarea')===draft,'CRM refresh preserves reply draft')
 await click('Preview reply')
 ok(!l.messages.length&&!get('.bq-preview').textContent.includes('PRIVATE'),'preview only')
 edit(draft,'Please confirm dimensions.')
 ok(get('.bq-preview').hidden,'edit invalidates preview')
 await click('Preview reply')
 width('review')
 stale=true
 await click('Publish private')
 ok(get('.bq-status').textContent.includes('changed')&&draft.value==='Please confirm dimensions.','failed save retains draft')
 stale=false
 r.rev++
 const start=calls.length
 await click('Refresh')
 ok(calls[start]?.op==='case'&&calls[start]?.id===r.id&&calls[start+1]?.reference===snapshot.id,'refresh exact old case then only its reference')
 ok(get('.bq-reply textarea').value===draft.value&&get('.bq-preview').hidden,'stale case refresh keeps text and requires a new preview')
 await click('Preview reply')
 await click('Publish private')
 ok(l.messages.length===1&&l.messages[0].text===draft.value&&!JSON.stringify(calls.find(x=>x.op==='publish')).includes('PRIVATE'),'explicit private publish')
 await click('← Back to list')
 l.messages.push({by:'buyer',at,text:'The library, please.'})
 l.status='review';r.rev++
 const beforeOpen=calls.length
 await click('Open')
 ok(calls[beforeOpen]?.op==='case'&&get('.bq-grid').textContent.includes('The library, please.'),'reopening refreshes buyer replies')
 await click('Inquiry paths')
 const offer=get('.buyer-desk form')
 const [id,slug]=offer.querySelectorAll('input:not([type=checkbox])')
 edit(id,'new-study');edit(slug,'new-alias')
 const [en,zh]=offer.querySelectorAll('textarea')
 edit(en,'Sample only');edit(zh,'仅示意')
 await click('Preview in both')
 ok(!approved&&!get('.bq-preview').hidden,'bilingual inquiry preview before release')
 await get('.bq-preview img').decode()
 get('.bq-preview input[type=checkbox]').checked=true
 await click('Save hidden version')
 ok(approved?.id==='new-study'&&approved.token===source.token&&approved.confirmed,'owner verified version and token')
 width('offers')
 denied=true
 await init()
 ok(!get('.buyer-desk'),'access failure clears protected panel')
 denied=false
 await init()
 await click('Buyer requests')
 await click('Clear contact')
 ok(root.querySelectorAll('.bq-item').length===20,'bounded first page')
 await click('Load older requests')
 ok(calls.at(-1).before==='row-19'&&root.querySelectorAll('.bq-item').length===22,'cursor loads remaining rows')
 width('paged queue')
 await click('Open')
 return checks
}
