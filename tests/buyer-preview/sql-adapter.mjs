const fake={user:{id:'00000000-0000-4000-8000-000000000002',email:'user2@example.invalid'}}
let session=null,listener
const rpc=as=>async(name,{p})=>await (await fetch('/'+as,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,p})})).json()
const storage={from:()=>({download:async()=>({data:new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="teal"/><text x="150" y="100" fill="white">TEST IMAGE</text></svg>'],{type:'image/svg+xml'})})})}
const buyer={storage,rpc:rpc('buyer'),isSampleSignedIn:()=>!!session,signIn:()=>{session=fake;listener?.('SIGNED_IN',session);return session},
 auth:{getUser:async()=>({data:fake}),getSession:async()=>({data:{session}}),onAuthStateChange:fn=>listener=fn,
 signOut:async()=>{session=null;listener('SIGNED_OUT',null);return {}}}}
export {buyer,storage,rpc}
