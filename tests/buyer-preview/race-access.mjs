// For a newly seeded, disposable database with synthetic identities only.
// Exercise the same named-recipient gate as the Studio rather than a legacy global open.
import assert from 'node:assert/strict'
export async function prepareRace({user,portal,rpc,change,decide,first}){
 await user(2)
 await portal({op:'apply',role:'collector',person:'Synthetic race'})
 await user(1)
 const {rows}=await rpc({op:'contacts',scope:'buyers'})
 const c=rows.find(r=>r.email==='user2@example.invalid')
 assert.ok(c?.id)
 await rpc({...await change(first.id,'approve'),settings:{},recipients:[
  {contact:c.id,email:c.email,purpose:'collector'}
 ]})
 await user(2)
 assert.deepEqual(await rpc({op:'catalog'}),[])
 await user(1)
 await decide(first.id,'open')
 await user(2)
 assert.deepEqual((await rpc({op:'catalog'})).map(x=>x.id),[first.id])
}
