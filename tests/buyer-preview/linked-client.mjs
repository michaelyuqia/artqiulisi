import '../../staff/locale.mjs'
import {createClient} from '@supabase/supabase-js'
import {collectorDesk} from '../../staff/collector.mjs'
import {contacts} from '../../staff/portal.mjs'
import {identifyQA,reviewerQA,scopedQA} from './qa-profile.mjs'
const byId=id=>document.getElementById(id)
async function start(){
 if(location.hostname!=='127.0.0.1')throw Error()
 const actor=location.pathname.split('/')[2]
 const n={collector:2,crm:1,other:3}[actor]
 if(!n)return
 const sdk=createClient(location.origin+'/local'+location.pathname,'fixture-only',{
  accessToken:async()=>null,global:{headers:{'x-studio-local':'fixture'},fetch:(url,options)=>{
   if(new URL(url).origin!==location.origin)throw Error()
   return fetch(url,{...options,redirect:'error',credentials:'omit',cache:'no-store'})
  }}
 })
 const user={id:'00000000-0000-4000-8000-00000000000'+n,email:'user'+n+'@example.invalid',email_confirmed_at:'QA'}
 const client={rpc:sdk.rpc.bind(sdk),storage:sdk.storage,auth:{
  getSession:async()=>({data:{session:{user}}}),getUser:async()=>({data:{user}}),
  onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:()=>location.replace('/')
 }}
 const valid=()=>true
 const profile=await identifyQA(client)
 const scoped=profile.desk?await reviewerQA(client,profile,valid):scopedQA(client,profile,valid)
 if(profile.desk){
  await contacts(scoped,valid,undefined,undefined,{buyerOnly:true})
  const panel=byId('crm').querySelector('.buyer-desk')
  if(!panel)throw Error()
  panel.open=true
 }else{
  const desk=collectorDesk(byId('flow'),scoped,user)
  await desk.ready
  window.addEventListener('beforeunload',e=>{if(desk.changed()||desk.busy())e.preventDefault()})
 }
 byId('progress').hidden=true
}
if(byId('desk'))start().catch(()=>{
 byId('progress').textContent='Unable to load local data. Check the server and refresh. · 请检查本地服务后刷新。'
})
