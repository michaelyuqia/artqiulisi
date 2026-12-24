// Synthetic identities only. Never import from a production entry point.
import {key} from './catalogue09.mjs'
import {identifyQA,reviewerQA,scopedQA} from './qa-profile.mjs'

export function delivery(db){
 const actors={collector:2,other:3,crm:1}
 async function scoped(actor,fn){
  if(!Object.hasOwn(actors,actor))throw Error('Access denied')
  const n=actors[actor]
  // PGlite queues full transactions. SET LOCAL cannot leak a role to the next request.
  return db.transaction(async tx=>{
   const id='00000000-0000-4000-8000-00000000000'+n
   await tx.exec("set local role authenticated;set local test.uid='"+id+"';set local test.sid='00000000-0000-4000-8100-00000000000"+n+"'")
   const auth={getUser:async()=>({data:{user:{id,email:'user'+n+'@example.invalid',email_confirmed_at:'QA'}}})}
   const rpc=async(name,{p})=>{
    const sql=name==='qs_buyer'?'select public.qs_buyer($1::jsonb) v':'select public.qs_portal($1::jsonb) v'
    return {data:(await tx.query(sql,[p])).rows[0].v}
   }
   const adapter={auth,rpc}
   const account=await identifyQA(adapter)
   const client=account.desk?await reviewerQA(adapter,account,()=>true):scopedQA(adapter,account,()=>true)
   return fn(client,tx)
  })
 }
 return {
  close:()=>db.close(),
  call:(actor,name,p)=>scoped(actor,async client=>{
   const {data,error}=await client.rpc(name,{p})
   if(error)throw Object.assign(Error(error.message),{code:error.code})
   return data
  }),
  media:actor=>scoped(actor,async(_,tx)=>{
   await tx.exec("set local test.operation='storage.object.get_authenticated'")
   return (await tx.query("select exists(select from storage.objects where bucket_id='show-images' and name=$1) v",[key])).rows[0].v
  })
 }
}
