import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from './buyer-seed.mjs'
import {controls09,testStorage} from './buyer-visibility.mjs'
import {release} from '../scripts/buyer-release13.mjs'
import {migration} from '../scripts/salon-admin.mjs'

test('Active admins customize the Salon without owner-only privileges. Revocation and downgrade retain offers.',async t=>{
 const data=await controls09(await seed(t,{beforeInstall:db=>db.exec(testStorage),buyerInstall:release}),false)
 const {db,user,rpc,portal,offer,change,decide,second,a}=data
 await user(2);await portal({op:'apply',role:'collector',person:'Test Buyer'})
 await db.exec("reset role;insert into registry.staff values('00000000-0000-4000-8000-000000000005','admin',true)")
 const denied=async op=>assert.rejects(rpc({op}),e=>e.code==='42501')
 await user(5);await denied('sources')
 await db.exec('reset role');await db.exec(migration())
 await user(5)
 assert.equal((await rpc({op:'salon'})).customize,true)
 for(const op of ['contacts','queue','note','publish','retire','account','mine','case','catalog'])await denied(op)
 const page=await rpc({op:'salon_contacts',search:'Test Buyer'})
 assert.equal(page.rows.length,1)
 const c=page.rows[0]
 assert.deepEqual(Object.keys(c).sort(),['current','email','id','org','person','state'])
 const id=second.id
 await rpc({...offer(id,a.code,2),version:1})
 await rpc({...await change(id,'approve'),settings:{maxCm:150,frames:['B']},recipients:[{contact:c.id,email:c.email,purpose:'collector'}]})
 await user(2);assert.deepEqual(await rpc({op:'catalog'}),[])
 await user(5);await decide(id,'open')
 await user(2);assert.equal((await rpc({op:'catalog'}))[0].maxCm,150)
 for(const n of [2,3,4]){
  await user(n)
  for(const op of ['salon','salon_contacts','sources','offer','visibility'])await denied(op)
 }
 await user(5);await decide(id,'hide');await user(2);assert.deepEqual(await rpc({op:'catalog'}),[])
 await user(5)
 await db.exec("reset role;update registry.staff set active=false where user_id=auth.uid()")
 await user(5);await denied('salon');await denied('sources')
 await db.exec('reset role');await db.exec(migration(true))
 await user(1);assert.equal((await rpc({op:'sources'})).offers.find(o=>o.id===id).decision,'hide')
})

test('Collector tab combines password login and registration and preserves team verification',async()=>{
 const children=['login','collector','team'].map(mode=>({dataset:{mode},setAttribute(){},click(){this.onclick()}}))
 const password={value:''},email={}
 const nodes={login:{dataset:{},elements:{password,email}},modes:{children,firstElementChild:children[0]}}
 globalThis.document={getElementById:id=>nodes[id]??={dataset:{}}}
 globalThis.location={search:'?entry=collector'}
 const {entryModes}=await import('../staff/portal.mjs')
 entryModes()
 assert.equal(nodes.login.dataset.mode,'collector')
 assert.equal(email.autocomplete,'username')
 assert.equal(password.disabled,false)
 assert.equal(nodes['password-login'].type,'submit')
 assert.match(nodes['entry-title'].textContent,/Salon/)
 assert.match(nodes['email-login'].textContent,/Register/)
 password.value='example'
 children[2].click()
 assert.equal(password.value,'')
 assert.equal(password.disabled,true)
 children[0].click()
 assert.equal(password.disabled,false)
 assert.match(nodes['email-login'].textContent,/forgot/)
})
