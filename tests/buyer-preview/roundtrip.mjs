// Only loaded on the local ephemeral SQL test page. No Playwright or external clients.
const checks=[]
let label='startup'
const find=s=>document.querySelector(s)
const wait=async fn=>{
 for(let i=0;i<250;i++){
  const x=fn()
  if(x)return x
  await new Promise(r=>setTimeout(r,40))
 }
 throw Error(label+' '+(find('.bq-status')?.textContent||find('#message')?.textContent))
}
const ready=()=>!find('[inert]')
const press=async (text,scope='body')=>{
 label=text
 const button=await wait(()=>ready()&&[...document.querySelectorAll(scope+' button')].find(x=>x.textContent.startsWith(text)&&!x.closest('[hidden]')))
 button.click()
 await wait(ready)
 checks.push(text)
}
const edit=(selector,value)=>{
 const x=find(selector)
 x.value=value;x.dispatchEvent(new Event('input',{bubbles:true}))
}
const check=async text=>{
 label=text;await wait(()=>document.body.innerText.includes(text));checks.push(text)
}
const output=document.createElement('output')
document.body.prepend(output)
try{
 await press('Buyer sign in');await press('Try registration')
 await check('Open your buyer account')
 edit('input[name=person]','Test Collector')
 await press('Open account');await press('My account')
 await press('Explore');await press('Limited Edition')
 await press('View work');await press('Save reference');await press('Study size')
 await press('120 cm');await press('Light wood');await press('Add to inquiry')
 await press('Save draft');await check('Draft saved')
 await press('Edit','main');await press('200 cm');await press('Update line')
 await check('78.74 in');await press('Send project inquiry');await check('Inquiry received')
 await press('Qiuli Si CRM');await press('Open ·','.bq-item')
 await check('78.74 in');await check('Submitted · 咨询时 v1');await press('Claim this project')
 edit('.bq-private form[data-op=note] textarea','PRIVATE TEST')
 await press('Save note')
 find('.bq-private details').open=true
 edit('[data-op=follow] textarea','INTERNAL REMINDER')
 await press('Save follow-up');await check('Follow up')
 edit('.bq-reply textarea','Which wall?')
 await press('Preview reply');await press('Publish private')
 await check('Private reply published');await press('Return to buyer')
 await press('View receipt');await check('Which wall?')
 if(/PRIVATE TEST|INTERNAL REMINDER/.test(document.body.innerText))throw Error('private leak')
 edit('main textarea','East wall')
 await press('Send reply');await check('Reply recorded')
 await press('Qiuli Si CRM');await check('Buyer replied');await press('Open ·','.bq-item')
 await check('East wall');await check('Follow up')
 output.textContent='PASS '+checks.length+' '+checks.join(' / ')
}catch(e){output.textContent='FAIL '+label+' '+e.message+' '+checks.join(' / ')}
