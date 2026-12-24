import {createClient} from '@supabase/supabase-js'
import {mount} from './app.mjs'
async function start(){
 const {url,key}=await (await fetch('/studio/config.json',{cache:'no-store'})).json()
 if(url!=='https://ltinelrzizomqzlycgaq.supabase.co'||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))throw Error()
 const client=createClient(url,key,{auth:{storageKey:"qs-buyer-session",storage:sessionStorage,detectSessionInUrl:true,flowType:'implicit'}})
 // Preserve existing buyer sessions and old verification links in their own tab.
 const {data,error}=await client.auth.getSession()
 const denied=!error&&data.session&&!location.hash&&
  (await client.rpc('qs_buyer',{p:{op:'account'}})).error?.code==='42501'
 if(!error&&(!data.session||denied)&&!location.hash){
  const target=new URL('/studio/',location.origin)
  target.searchParams.set('entry','collector')
  const work=new URLSearchParams(location.search).get('work')
  if(/^[a-zA-Z0-9_-]{1,96}$/.test(work||''))target.searchParams.set('work',work)
  location.replace(target.href)
  return
 }
 await mount(client)
}
start().catch(()=>{
 const main=document.querySelector('main')
 main.textContent='Collection temporarily unavailable. / 暂时无法访问。'
 const retry=document.createElement('button')
 retry.textContent='Retry / 重试';retry.onclick=()=>location.reload();main.append(retry)
})
