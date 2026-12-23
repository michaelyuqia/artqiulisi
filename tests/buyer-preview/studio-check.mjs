// Local-only check. Serve the generated static preview with this file beside /studio/.
async function exercise(frame){
 const doc=frame.contentDocument
 const by=id=>doc.getElementById(id)
 const root=()=>doc.querySelector('.collector-workspace')?.shadowRoot
 const active=()=>by('flow').hidden?doc:root()||doc
 let label='enter',count=0,wide=new Set()
 const wait=async fn=>{
  for(let i=0;i<100;i++){
   const value=fn()
   if(value)return value
   await new Promise(r=>setTimeout(r,30))
  }
  throw Error(label+' '+[...active().querySelectorAll('button')].map(b=>b.textContent.slice(0,20)).join(','))
 }
 const idle=()=>!doc.querySelector('[inert]')&&!root()?.querySelector('[inert]')
 async function press(name,area=''){
  label=name
  const button=await wait(()=>idle()&&[...(area==='top'?doc:active()).querySelectorAll((area&&area!=='top'?area+' ':'')+'button')].find(x=>x.textContent.trim().startsWith(name)&&!x.disabled&&x.getClientRects().length))
  button.click()
  await new Promise(r=>setTimeout(r,50))
  await wait(idle)
  count++
  if(doc.documentElement.scrollWidth>frame.clientWidth+2)wide.add(name)
 }
 const edit=(sel,value)=>{
  const el=active().querySelector(sel)
  el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))
 }
 async function check(v){
  label=v
  await wait(()=>[...active().querySelectorAll('main,#message,#crm')].some(n=>n.innerText.includes(v)))
  count++
 }
 try{
  if(doc.documentElement.lang.startsWith('zh'))by('locale').click()
  await press('Use sample collector')
  await check('Who is this for?')
  by('locale').click();await check('这次为谁挑选作品？');by('locale').click()
  await press('Large commercial buyer');await press('Multiple rooms');await press('My collection')
  await press('Collector');await press('A limited edition');await press('View work')
  await press('Save reference');await press('Study size');await press('120 cm');await press('Light wood')
  await press('Add to inquiry');await press('Save draft');await check('Draft saved')
  await press('Edit','main');await press('200 cm');await press('Update line');await check('78.74 in')
  await press('Send project inquiry');await check('Inquiry received')
  await press('Qiuli Si CRM','top');await press('Open','.bq-item');await check('78.74 in')
  await press('Claim this project')
  edit('.bq-private form[data-op=note] textarea','PRIVATE TEST')
  await press('Save note')
  edit('.bq-reply textarea','Which wall?')
  await press('Preview reply');await press('Publish private');await press('Return to buyer','top')
  await press('View receipt');await check('Which wall?')
  if(root().textContent.includes('PRIVATE TEST'))throw Error('private note exposed')
  edit('main textarea','East wall');await press('Send reply');await check('Reply recorded')
  await press('Qiuli Si CRM','top');await press('Open','.bq-item');await check('East wall')
  return 'PASS '+count+' checks, overflow '+(Array.from(wide).join(',')||'none')
 }catch(e){return 'FAIL '+count+' '+label+' '+e.message+' overflow '+[...wide].join(',')}
}
window.onload=async()=>{
 await Promise.all([...document.querySelectorAll('iframe')].map(async f=>{f.previousElementSibling.textContent=f.width+' '+await exercise(f)}))
}
