// Node-only contract lab. No production configuration, external calls or real sessions.
// Each Supabase SDK instance gets an isolated test transport. Nothing listens on a port.
import {createClient} from '@supabase/supabase-js'
import sharp from 'sharp'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {seed} from '../buyer-seed.mjs'

const origin='http://127.0.0.1:8507'
const redirect=origin+'/collect/'
const json=(data,status=200)=>Response.json(data,{status})
const denied=()=>json({code:'42501',message:'Access denied'},403)
export async function lab(t){
 const {db,q,user,rpc,portal}=await seed(t)
 const bytes=await sharp({create:{width:520,height:260,channels:3,background:'#1c6970'}}).webp().toBuffer()
 const inboxes=new Map([1,2,3].map(n=>['user'+n+'@example.invalid',[]]))
 // PGlite has one connection. Serialize identity switch + SQL together.
 let tail=Promise.resolve()
 function enqueue(fn){
  const task=tail.then(fn)
  tail=task.catch(()=>{})
  return task
 }
 function device(){
  let actor=0
  const transport=async(input,init)=>{
   const request=new Request(input,init)
   const url=new URL(request.url)
   if(url.origin!==origin)return denied()
   const path=url.pathname
   if(request.method==='POST'&&path==='/auth/v1/otp'){
    const payload=await request.json()
    const inbox=inboxes.get(payload.email)
    if(!inbox||payload.create_user!==false||url.searchParams.get('redirect_to')!==redirect)return denied()
    // Only a fixed loopback SMTP sink can be enabled. No real sign-in links.
    const message=process.env.BUYER_LOCAL_SMTP==='1'
      ?JSON.parse(execFileSync('/usr/bin/python3',['-I',fileURLToPath(new URL('./capture.py',import.meta.url)),payload.email],
       {encoding:'utf8',timeout:8000,env:{}}))
      :{to:payload.email,returnTo:redirect,subject:'Synthetic sign-in rehearsal'}
    if(message.to!==payload.email||message.returnTo!==redirect)return denied()
    inbox.push(message)
    return json({})
   }
   const who=actor
   return enqueue(async()=>{
    if(who)await user(who)
    else await db.exec('reset role; set role anon')
    try{
     if(request.method==='POST'&&['/rest/v1/rpc/qs_buyer','/rest/v1/rpc/qs_portal'].includes(path)){
      const {p}=await request.json()
      return json(await (path.endsWith('qs_portal')?portal(p):rpc(p)))
     }
     const match=path.match(/^\/storage\/v1\/object\/(?:authenticated\/)?(show-images|archive-private)\/(.+)$/)
     if(request.method==='GET'&&match){
      const ok=await q('select exists(select from storage.objects where bucket_id=$1 and name=$2) v',match.slice(1))
      if(ok)return new Response(bytes,{headers:{'content-type':'image/webp'}})
     }
     return denied()
    }catch(e){return json({code:e.code,message:e.message},e.code==='42501'?403:400)}
   })
  }
  const client=createClient(origin,'inert-test-placeholder',{global:{fetch:transport},
   auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  return {client,
   request:email=>client.auth.signInWithOtp({email,options:{emailRedirectTo:redirect,shouldCreateUser:false}}),
   // Explicit fixture identity selection, never a real Auth verification.
   openSample(email){
    const mail=inboxes.get(email)?.shift()
    if(!mail)throw Error('No captured message')
    actor=Number(email[4])
    return mail
   },
   endSample(){actor=0},
   call:(p,name='qs_buyer')=>client.rpc(name,{p})}
 }
 return {device,bytes}
}
