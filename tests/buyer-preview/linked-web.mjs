// No real session, production API or production data. A single tab owns a fresh SQL fixture.
import '../../staff/locale.mjs'
import {PGlite} from '@electric-sql/pglite'
import {collectorDesk} from '../../staff/collector.mjs'
import {contacts} from '../../staff/portal.mjs'
import {delivery} from './linked-scope.mjs'
import {key} from './catalogue09.mjs'
import {identifyQA,reviewerQA,scopedQA} from './qa-profile.mjs'
const el=id=>document.getElementById(id)
const study=location.search==='?study=edition'?'edition':'study'
const status=el('progress'),desk=el('desk')
const buttons=[...document.querySelectorAll('[data-actor]')]
const ids={collector:2,other:3,crm:1}
async function bytes(name,compressed=false){
 const parts=await Promise.all(Array.from({length:QA_PARTS[name]},async(_,i)=>{
  const r=await fetch('/'+name+i+'.bin',{redirect:'error',mode:'same-origin'})
  if(!r.ok)throw Error('Load failed')
  return r.arrayBuffer()
 }))
 const b=new Blob(parts)
 return compressed?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob():b
}
let session,changing=false,busy=0
const pending=()=>busy||session?.view?.busy()
const edits=()=>desk.querySelector('form[data-edited="true"]')||session?.view?.changed()
window.addEventListener('beforeunload',e=>{if(pending()||edits()){e.preventDefault();e.returnValue=true}})
async function main(){
 if(study==='edition'){
  el('title').textContent='Tier 3 · 200 cm / 78.74 in · Artwork only · 不含框'
  el('study').href='/'
  el('study').textContent='Tiers 1 & 2 · 原作与收藏'
 }
 const [wasm,fsBundle,loadDataDir]=await Promise.all([bytes('wasm',true),bytes('data',true),bytes(study)])
 const sql=new PGlite({pgliteWasmModule:await WebAssembly.compile(await wasm.arrayBuffer()),fsBundle,loadDataDir})
 await sql.waitReady
 const db=delivery(sql)
 async function switchTo(actor){
  if(changing||session?.actor===actor)return
  if(pending()){status.textContent='Please wait for the current action. · 请等待操作完成。';return}
  if(edits()&&!confirm('Switch accounts? Only saved changes will be kept. · 切换后仅保留已保存的修改。'))return
  changing=true
  session?.view?.destroy()
  desk.replaceChildren()
  const current=session={actor}
  const valid=()=>session===current
  status.textContent='Opening… · 正在打开…'
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.actor===actor))
  try{
   const n=ids[actor]
   const user={id:'00000000-0000-4000-8000-00000000000'+n,email:'user'+n+'@example.invalid',email_confirmed_at:'QA'}
   const client={auth:{
    getUser:async()=>({data:{user}}),getSession:async()=>({data:{session:{user}}}),
    onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:()=>location.reload()
   },async rpc(name,{p}){
    if(!valid())return {error:Error('Account changed')}
    busy++
    try{return {data:await db.call(actor,name,p)}}
    catch(e){return {error:{message:e.message,code:e.code}}}
    finally{busy--}
   },storage:{from:bucket=>({async download(path){
    if(bucket!=='show-images'||path!==key||!valid()||!await db.media(actor))return {error:Error('Unavailable')}
    const data=new Blob([await bytes('catalogue')],{type:'image/webp'})
    return valid()&&await db.media(actor)?{data}:{error:Error('Unavailable')}
   }})}}
   const profile=await identifyQA(client)
   const scoped=profile.desk?await reviewerQA(client,profile,valid):scopedQA(client,profile,valid)
   if(profile.desk){
    desk.innerHTML='<section id="team"><h1>Members &amp; CRM · 成员与客户</h1><div id="crm"></div></section>'
    await contacts(scoped,valid,undefined,undefined,{buyerOnly:true})
    el('crm').querySelector('.buyer-desk').open=true
   }else{
    current.view=collectorDesk(desk,scoped,user)
    await current.view.ready
   }
   status.textContent=''
  }catch{
   desk.replaceChildren()
   session=null
   status.textContent='Could not open this account. Select it to retry. · 请选择账号重试。'
  }finally{changing=false}
 }
 for(const b of buttons){b.disabled=false;b.onclick=()=>switchTo(b.dataset.actor)}
 await switchTo('collector')
}
main().catch(()=>{status.textContent='Test database could not start. Reload in a current browser. · 测试数据库启动失败，请在新版浏览器刷新。'})
