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
  const art=!!by('approval')
  async function original(scope){
   const photo=await wait(()=>scope.querySelector('img'))
   photo.scrollIntoView({block:'center'})
   await wait(()=>[...scope.querySelectorAll('img')].some(i=>i.naturalWidth===2048&&i.naturalHeight===1150))
   count++
  }
  if(art&&frame.hasAttribute('data-hidden')){
   await press('Start hidden')
   await press('Inquiry paths')
   const sel='.bq-visibility[data-offer="tiankeng-t1"]'
   await press('Approve work',sel);await press('Cancel',sel)
   await press('Approve work',sel);await original(doc);await press('Confirm approval',sel)
   await check('Approved, still hidden')
   await press('Return to buyer','top');await press('Explore');await check('No works to view yet.')
   if(root().querySelector('img'))throw Error('approval exposed photo')
   await press('Qiuli Si CRM','top');await press('Inquiry paths')
   await press('Open to buyers',sel);await press('Confirm opening',sel)
   await press('Return to buyer','top');await original(root())
   if(root().querySelectorAll('img').length!==1)throw Error('extra artwork')
   return 'PASS approval '+count+' checks, overflow '+([...wide].join(',')||'none')
  }
  await press('Enter the salon')
  await check('The Collector’s Salon');await check('Where will the work live?')
  if(art)await original(root())
  by('locale').click();await check('藏家雅室');await check('您想在哪里陈列作品？');await check('私人藏家');await check('商业空间选作');by('locale').click()
  await press('Commercial Projects');await press('Multiple rooms');await press('Collector’s Salon')
  await press('Private Collector');await press('A limited edition');await press('View work')
  if(art)await original(root())
  await press('Save work');await press('Study size');await press('120 cm');await press('Light wood')
  if(art){await original(root());if(!root().querySelector('.mat.B img'))throw Error('frame')}
  await press('Add to inquiry');await press('Save draft');await check('Draft saved')
  await press('Edit','main');await press('200 cm');await press('Update line');await check('78.74 in')
  await press('Send project inquiry');await check('Inquiry received')
  await press('Qiuli Si CRM','top');await press('Open','.bq-item');await check('78.74 in')
  if(art)await original(doc)
  await press('Claim this project')
  edit('.bq-private form[data-op=note] textarea','PRIVATE TEST')
  await press('Save note')
  edit('.bq-reply textarea','Which wall?')
  await press('Preview reply');await press('Publish private');await press('Return to buyer','top')
  await press('View receipt');await check('Which wall?')
  if(root().textContent.includes('PRIVATE TEST'))throw Error('private note exposed')
  edit('main textarea','East wall');await press('Send reply');await check('Reply recorded')
  await press('Qiuli Si CRM','top');await press('Open','.bq-item');await check('East wall')
  await press('Inquiry paths')
  if(art){
   const sel='.bq-visibility[data-offer="tiankeng-t3"]'
   await press('Hide work',sel);await press('Confirm hide',sel)
   await press('Return to buyer','top');await press('Explore');await check('No works to view yet.')
   if(root().querySelector('img')||root().querySelector('article'))throw Error('revoked path visible')
   await press('My requests');await press('View receipt');await check('East wall')
   if(root().querySelector('img')||root().textContent.includes('PRIVATE TEST'))throw Error('receipt leak')
   return 'PASS catalogue '+count+' checks, overflow '+([...wide].join(',')||'none')
  }
  const card=()=>[...doc.querySelectorAll('.bq-visibility')].find(e=>e.innerText.includes('Approve work'))
  await wait(card)
  const id=card().dataset.offer
  const sel='.bq-visibility[data-offer="'+id+'"]'
  async function visible(yes){
   await press('Return to buyer','top');await press('Explore')
   await wait(()=>root().querySelector('article'))
   if(Boolean(root().getElementById('save-'+id))!==yes)throw Error('wrong visibility '+id)
   count++
   await press('Qiuli Si CRM','top');await press('Inquiry paths')
  }
  await press('Approve work',sel);await press('Cancel',sel)
  await press('Approve work',sel);await press('Confirm approval',sel)
  await check('Approved, still hidden')
  await visible(false)
  await press('Open to buyers',sel);await press('Confirm opening',sel)
  await visible(true)
  await press('Hide work',sel);await press('Confirm hide',sel)
  await visible(false)
  if(doc.querySelector('img,svg,canvas')||root().querySelector('img,svg,canvas'))throw Error('Unexpected QA imagery')
  return 'PASS '+count+' checks, overflow '+(Array.from(wide).join(',')||'none')
 }catch(e){return 'FAIL '+count+' '+label+' '+e.message+' overflow '+[...wide].join(',')}
}
window.onload=async()=>{
 await Promise.all([...document.querySelectorAll('iframe')].map(async f=>{f.previousElementSibling.textContent=f.width+' '+await exercise(f)}))
}
