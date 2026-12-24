import {displayKey} from '../../buyer/media.mjs'
// Activation requires a separately reviewed QA project reference in source.
// Never read a production environment variable or accept a project from a URL.
const approvedRef=null
export function qaOrigin(){
 if(!/^[a-z]{20}$/.test(approvedRef)||[1370852149, 1492837960, 1257972742, 3903162260, 3037118223, 3755841230].includes(mark(approvedRef)))
  throw Error('No approved isolated project')
 return 'https://'+approvedRef+'.supabase.co'
}
export function previewOrigin(origin){
 if(!/^https:\/\/artqiulisi-[a-z0-9]{9}-yuqia5888-7029\.vercel\.app$/.test(origin))
  throw Error('A protected QA deployment URL is required')
 return origin+'/'
}
export const mailboxes=Object.freeze({
 'user2@example.invalid':'Buyer A','user3@example.invalid':'Buyer B','user1@example.invalid':'Studio reviewer'
})
export async function requestLink(client,email,origin){
 if(!Object.hasOwn(mailboxes,email))throw Error('Unknown test mailbox')
 const {error}=await client.auth.signInWithOtp({email,options:{
  emailRedirectTo:previewOrigin(origin),shouldCreateUser:false
 }})
 if(error)throw error
}
// The browser may expose only the existing, pre-seeded approval workflow.
// Confirm the owner RPC and named-access schema before enabling its controls.
const verifiedReviewers=new WeakSet()
export async function reviewerQA(client,account,valid){
 if(!account.desk||account.email!=='user1@example.invalid'||!valid())throw Error('Studio owner required')
 const {data,error}=await client.rpc('qs_buyer',{p:{op:'sources'}})
 if(!valid()||error||data?.controls!==true||data?.namedAccess!==true||
    !Array.isArray(data.offers)||!Array.isArray(data.links))throw Error('Named access unavailable')
 const reviewer={...account}
 verifiedReviewers.add(reviewer)
 return scopedQA(client,reviewer,valid)
}
export async function identifyQA(client){
 const {data,error}=await client.auth.getUser()
 const email=data?.user?.email
 if(error||!data?.user?.id||!Object.hasOwn(mailboxes,email)||!data.user.email_confirmed_at)throw Error('Unverified test identity')
 if(email!=='user1@example.invalid')return {email,id:data.user.id,desk:false}
 // Mailbox labels are not authority. Both RPCs recheck the authenticated owner.
 const contacts=await client.rpc('qs_buyer',{p:{op:'contacts',scope:'buyers'}})
 if(contacts.error||!Array.isArray(contacts.data?.rows))throw Error('Studio owner required')
 return {email,id:data.user.id,desk:true}
}

// Defense in depth for this rehearsal. The database still owns authorization.
// Never pass unrestricted password/registration methods to the QA buyer component.
export function scopedQA(client,account,valid){
 const denied=()=>({data:null,error:{code:'42501',message:'Access denied'}})
 const same=user=>valid()&&user?.id===account.id&&user?.email===account.email&&!!user?.email_confirmed_at
 const auth={
  signInWithPassword:async()=>denied(),signInWithOtp:async()=>denied(),
  signOut:()=>client.auth.signOut({scope:'local'}),
  onAuthStateChange:fn=>client.auth.onAuthStateChange((event,session)=>{
   if(same(session?.user))fn(event,session)
   else fn('SIGNED_OUT',null)
  }),
  async getUser(){
   const result=await client.auth.getUser()
   return same(result.data?.user)?result:denied()
  },
  async getSession(){
   const result=await client.auth.getSession()
   return same(result.data?.session?.user)?result:denied()
  }
 }
 const visibilityReview=verifiedReviewers.has(account)
 const ops=account.desk?['catalog','case','queue','contacts','claim','follow','link','note','review','publish']:
  ['catalog','account','draft','history','receipt','earlier','save','lookup','submit','withdraw','reply']
 if(visibilityReview)ops.push('sources','visibility')
 async function rpc(name,{p}){
  if(p?.op==='visibility'){
   if(!visibilityReview||!valid()||name!=='qs_buyer'||p.confirmed!==true||
      !['approve','open','hide'].includes(p.decision))return denied()
   if(p.decision==='approve'&&(!Array.isArray(p.recipients)||!p.recipients.length||
     p.recipients.some(r=>!['user2@example.invalid','user3@example.invalid'].includes(r?.email))))return denied()
   const {data,error}=await auth.getUser()
   if(error||!same(data?.user))return denied()
  }
  const apply=!account.desk&&name==='qs_portal'&&p.op==='apply'&&p.role==='collector'
  if(!valid()||(!apply&&(name!=='qs_buyer'||!ops.includes(p.op))))return denied()
  const payload=apply?{op:'apply',role:'collector',person:p.person}:
   p.op==='contacts'?{...p,scope:'buyers'}:p
  const res=await client.rpc(name,{p:payload})
  return valid()?res:denied()
 }
 const storage={from:bucket=>({async download(key){
  if(!valid()||bucket!=='show-images'||!displayKey(key))return denied()
  const res=await client.storage.from(bucket).download(key,{}, {cache:'no-store'})
  return valid()?res:denied()
 }})}
 return {auth,rpc,storage,visibilityReview}
}

// Deny known non-QA references without listing unrelated project names.
function mark(t){let n=0;for(const ch of t)n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;return n}
