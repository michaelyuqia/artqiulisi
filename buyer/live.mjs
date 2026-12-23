import {createClient} from '@supabase/supabase-js'
import {mount} from './app.mjs'
async function start(){
 const {url,key}=await (await fetch('/studio/config.json',{cache:'no-store'})).json()
 if(url!=='https://ltinelrzizomqzlycgaq.supabase.co'||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))throw Error()
 const client=createClient(url,key,{auth:{storageKey:"qs-buyer-session",storage:sessionStorage,detectSessionInUrl:true,flowType:'implicit'}})
 await mount(client)
}
start().catch(()=>{
 const main=document.querySelector('main')
 main.textContent='Collection temporarily unavailable. / 暂时无法访问。'
 const retry=document.createElement('button')
 retry.textContent='Retry / 重试';retry.onclick=()=>location.reload();main.append(retry)
})
