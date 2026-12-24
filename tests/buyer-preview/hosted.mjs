// Separate, locked QA build. No role switch, service key or synthetic identity adapter.
import {createClient} from '@supabase/supabase-js'
import {mount} from '../../buyer/app.mjs'
import {contacts} from '../../staff/portal.mjs'
import {node,button} from '../../buyer/model.mjs'
import {qaOrigin,previewOrigin,mailboxes,requestLink,identifyQA,scopedQA,reviewerQA} from './qa-profile.mjs'

const main=document.querySelector('main'),status=document.querySelector('#message')
const banner=document.querySelector('#demo')
function clear(){
 document.querySelector('nav').replaceChildren()
 main.replaceChildren()
 banner.replaceChildren()
 status.textContent=''
}
async function begin(){
 const url=qaOrigin()
 previewOrigin(location.origin)
 if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(QA_PUBLIC_KEY))throw Error()
 const client=createClient(url,QA_PUBLIC_KEY,{auth:{storageKey:'qs-qa-only',storage:sessionStorage,
  detectSessionInUrl:true,flowType:'implicit'}})
 let valid=true,locked
 function restart(){valid=false;clear();location.replace('/')}
 client.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'||event==='USER_DELETED'||(locked&&
   (session?.user?.id!==locked.id||session.user.email!==locked.email||!session.user.email_confirmed_at)))restart()
 })
 window.addEventListener('pageshow',event=>{if(event.persisted)restart()})
 const {data,error}=await client.auth.getSession()
 if(error)throw error
 clear()
 banner.hidden=false
 banner.append(node('span','Isolated QA · Synthetic accounts only'))
 if(!data.session){
  main.append(node('h1','Sign in to the QA portal'),
   node('p','Use the test mailbox in the approved capture service. No real buyers.'))
  const panel=node('div',null,'row')
  for(const [email,label] of Object.entries(mailboxes)){
   panel.append(button(label,async()=>{
    panel.inert=true;status.textContent='Requesting link…'
    try{
     await requestLink(client,email,location.origin)
     status.textContent='Request accepted. Check the sandbox for '+label+'.'
    }catch{status.textContent='Link request failed. Verify sandbox delivery and limits.'}
    finally{panel.inert=false;status.focus()}
   }))
  }
  main.append(panel)
  return
 }
 banner.append(button('End QA session',async()=>{
  const {error}=await client.auth.signOut({scope:'local'})
  if(error){status.textContent='Sign-out failed. Close this test tab.';status.focus()}
 }))
 const account=await identifyQA(client)
 if(!valid)return
 if(account.id!==data.session.user.id||account.email!==data.session.user.email)throw Error('Session changed')
 locked=account
 const scoped=account.desk?await reviewerQA(client,account,()=>valid):scopedQA(client,account,()=>valid)
 if(!valid)return
 banner.append(node('strong',mailboxes[account.email]))
 if(!account.desk){
  // Sign-out or account change invalidates this entire mount.
  await mount(scoped,false,()=>restart())
  return
 }
 const host=node('div');host.id='crm'
 main.append(node('h1','Members & CRM · 成员与客户'),
  node('p','Only prepared QA works. Open the same preview in a separate browser profile to sign in as a buyer. · 仅使用测试作品。请在另一浏览器配置中以买家身份打开同一预览。'),host)
 await contacts(scoped,()=>valid,undefined,undefined,{buyerOnly:true})
 const desk=host.querySelector('.buyer-desk')
 if(desk)desk.open=true
}
begin().catch(()=>{
 main.replaceChildren(node('h1','QA connection unavailable'),node('p','Check the approved project and test identity.'))
})
