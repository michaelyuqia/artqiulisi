// Node-only driver for a pre-provisioned LOCAL Supabase stack. No hosted URLs,
// service keys, role selection in requests, auto-registration or database admin.
import {createClient} from '@supabase/supabase-js'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {digest,key} from './catalogue09.mjs'
import {verifyInquiry} from './verify-inquiry.mjs'
const api='http://127.0.0.1:54321'
const emails={collector:'user2@example.invalid',other:'user3@example.invalid',crm:'user1@example.invalid'}
export function localFetch(transport){
 return (input,init={})=>{
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url)
  if(url.origin!==api||url.username||url.password||
    !/^\/(auth\/v1\/(token|user)|rest\/v1\/rpc\/qs_buyer|storage\/v1\/object\/(authenticated\/)?show-images\/buyer\/[a-f0-9]{64}\.webp)$/.test(url.pathname))
   throw Error('Refused non-test destination')
  return transport(input,{...init,redirect:'error',cache:'no-store',credentials:'omit'})
 }
}
export async function localService({publishable,passwords},transport=fetch){
 if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(publishable)||
   !Object.keys(emails).every(id=>typeof passwords?.[id]==='string'&&passwords[id].length>=12))
  throw Error('Local fixture credentials required')
 const device=()=>createClient(api,publishable,{global:{fetch:localFetch(transport)},
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 const clients=new Map(),users=new Set()
 for(const [actor,email] of Object.entries(emails)){
  const client=device()
  const login=await client.auth.signInWithPassword({email,password:passwords[actor]})
  if(login.error||!login.data?.session)throw Error('Local login failed')
  const {data:{user},error}=await client.auth.getUser()
  if(error||user?.email!==email||!user.id||!user.email_confirmed_at||users.has(user.id))throw Error('Invalid local account')
  users.add(user.id)
  clients.set(actor,client)
 }
 const request=async(client,p)=>client.rpc('qs_buyer',{p})
 const anon=await request(device(),{op:'catalog'})
 if(anon.data!=null||!['42501','PGRST301','PGRST302'].includes(anon.error?.code))throw Error('Check anonymous access')
 return {
  async call(actor,name,p){
   if(name!=='qs_buyer'||!clients.has(actor))throw Error('Test endpoint required')
   const {data,error}=await request(clients.get(actor),p)
   if(error){
    if(!['42501','P0001'].includes(error.code))throw Error('Unexpected RPC failure')
    throw Object.assign(Error('Request denied by database'),{code:error.code})
   }
   return data
  },
  async media(actor){
   const {data,error}=await clients.get(actor).storage.from('show-images').download(key,{}, {cache:'no-store'})
   if(error){
    const code=Number(error.statusCode??error.status)
    if(![400,403,404].includes(code))throw Error('Unexpected storage failure')
    return false
   }
   if(createHash('sha256').update(Buffer.from(await data.arrayBuffer())).digest('hex')!==digest)
    throw Error('Catalogue image mismatch')
   return true
  }
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
  if(process.argv[2]!=='--fresh-qs-local-17'||process.stdin.isTTY||process.env.SUPABASE_URL||process.env.DATABASE_URL)
   throw Error('Refused environment')
  let text=''
  for await(const chunk of process.stdin){text+=chunk;if(text.length>8192)throw Error('Invalid input')}
  const service=await localService(JSON.parse(text))
  await verifyInquiry(service)
  console.log('PASS local Supabase Auth, private Storage, duplicate submission, CRM, replies and revocation')
 }catch{
  // Avoid logging credentials, account identifiers or raw service errors.
  console.error('STOP local QA did not pass. Verify local-only service, test accounts, Studio schema and fresh T2 grant.')
  process.exitCode=1
 }
}
