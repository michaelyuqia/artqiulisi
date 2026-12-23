// Local-only browser exercise. No hosted API, Auth sessions or storage.
import {contacts} from '../../staff/portal.mjs'
import {mount} from '../../buyer/app.mjs'
const out=document.querySelector('output')
const box=document.getElementById('crm')
try{
 const calls=[]
 const adapter=code=>({async rpc(n){
  calls.push(n)
  if(n==='qs_buyer')return {error:{code}}
  return {data:[{id:'dummy',requested:'collector',person:'Example',email:'example@example.invalid',created:'2026-12-23',state:'registered'}]}
 }})
 await contacts(adapter('PGRST202'),()=>true)
 if(!box.textContent.includes('Example')||box.querySelector('.buyer-inquiries')||calls.join()!=='qs_buyer,qs_portal')throw Error('Legacy directory')
 for(const [code,buyerOnly] of [['42501',false],['PGRST202',true],['NETWORK',false]]){
  calls.length=0
  await contacts(adapter(code),()=>true,null,null,{buyerOnly})
  if(calls.join()!=='qs_buyer'||box.textContent.includes('Example')||!box.querySelector('[role=alert]'))throw Error('Access fallback')
 }
 calls.length=0
 await mount({...adapter('42501'),auth:{onAuthStateChange(){},async getSession(){return {data:{session:null}}}}})
 if(calls.length||!document.querySelector('main input[type=email]'))throw Error('Before sign in')
 out.textContent='PASS legacy contacts, denied owner, restricted scope, network failure, no pre-login query'
}catch(e){out.textContent='FAIL '+e.message}
