import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './buyer-preview/fixture.mjs'
import {newLine} from '../buyer/model.mjs'
import {publication} from '../staff/buyer-desk.mjs'
test('Synthetic walkthrough covers lost receipt, staff privacy, withdrawal and version conflict',async()=>{
 const c=fixture(),call=p=>c.rpc('qs_buyer',{p})
 assert.ok((await call({op:'mine'})).error)
 c.signIn({newAccount:true})
 assert.equal((await call({op:'account'})).data.collector,false)
 assert.ok((await c.rpc('qs_portal',{p:{op:'apply',person:'Buyer',role:'collector'}})).data)
 assert.ok((await call({op:'queue'})).error)
 const [a,b,d]=(await call({op:'catalog'})).data
 const project={kind:'commercial',locale:'en',city:'',org:'',saved:[a.id],items:[
  {...newLine(b),size:180,frame:'B'},{...newLine(d),size:200,quantity:7,frame:'C'},
  {...newLine(d,'usage'),media:'Sample'}]}
 const send={op:'submit',rev:0,key:'00000000-0000-4000-8000-000000000123',project}
 c.loseReceipt();assert.ok((await call(send)).error)
 const {id}= (await call(send)).data
 assert.equal((await call(send)).data.id,id)
 assert.ok((await c.rpc('qs_portal',{p:{op:'list'}})).error)
 const [contact]=c.staffAction({op:'contacts'}).rows
 assert.deepEqual(c.staffAction({op:'contacts',search:'not-here'}).rows,[])
 assert.deepEqual(c.staffAction({op:'contacts',contact:contact.id,receipt:'other'}).rows,[])
 assert.equal(c.staffAction({op:'contacts',contact:contact.id,receipt:id}).rows[0].id,contact.id)
 assert.equal(contact.person,'Buyer')
 assert.deepEqual(c.staffAction({op:'queue',contact:contact.id}).map(r=>[r.contactId,r.id]),[[contact.id,id]])
 assert.deepEqual(c.staffAction({op:'queue',contact:'other'}),[])
 const mine=async()=>(await call({op:'mine'})).data
 assert.equal((await mine()).requests.length,1)
 assert.deepEqual((await mine()).draft.project.saved,[a.id])
 assert.equal(c.staffAction({op:'queue'})[0].project.saved,undefined)
 c.staffAction({op:'claim',id,rev:1})
 const review=c.staffAction({op:'note',id,line:1,rev:2,status:'artist',text:'NEVER EXPOSE'})
 assert.equal(review.lines[0].status,'artist')
 const reply=publication(review,review.lines[0],'needs_info','Which wall?')
 c.staffAction(reply)
 assert.doesNotMatch(JSON.stringify(await mine()),/NEVER EXPOSE|sample-contact|example.invalid/)
 assert.ok((await call({op:'reply',id,line:1,rev:3,text:'Lobby'})).error)
 assert.equal((await call({op:'reply',id,line:1,rev:4,text:'Lobby'})).data.lines[0].messages.length,2)
 const after=(await call({op:'withdraw',id,rev:5,line:2})).data
 assert.deepEqual(after.lines.map(l=>l.status),['review','withdrawn','submitted'])
 c.bump(d.id)
 assert.match((await call({op:'save',rev:1,project})).error.message,/Selection changed/)
 c.offline();assert.ok((await call({op:'catalog'})).error)
 c.offline(false);assert.equal((await mine()).requests.length,1)
 await c.auth.signOut();assert.ok((await call({op:'mine'})).error)
})

test('Reload preserves assignment and private notes separately from buyer history, including failed persistence',async()=>{
 let bytes,full=false
 const store={getItem:()=>bytes,setItem:(_,next)=>{if(full)throw Error('Quota');bytes=next}}
 let c=fixture(store)
 const rpc=async p=>(await c.rpc('qs_buyer',{p})).data
 c.signIn()
 const [work]=await rpc({op:'catalog'})
 const project={locale:'en',kind:'collector',items:[newLine(work)]}
 const key='12345678-1234-4000-8000-000000000007'
 c.loseReceipt()
 assert.equal(await rpc({op:'submit',project,rev:0,key}),null)
 c=fixture(store)
 const {id}=await rpc({op:'lookup',key})
 assert.ok(id)
 c.staffAction({op:'claim',id,rev:1})
 const action={op:'note',id,rev:2,line:1,status:'artist',text:'PRIVATE'}
 full=true
 assert.throws(()=>c.staffAction(action),/Quota/)
 full=false
 assert.equal(c.staffAction(action).lines[0].notes.length,1)
 c=fixture(store)
 const [row]=c.staffAction({op:'queue'})
 assert.equal(row.canRespond,true)
 assert.equal(row.lines[0].notes[0].text,'PRIVATE')
 assert.equal(row.lines[0].status,'artist')
 assert.doesNotMatch(JSON.stringify(await rpc({op:'mine'})),/PRIVATE|artist|sample-studio/)
 await c.auth.signOut()
 assert.deepEqual(fixture(store).staffAction({op:'queue'}),[])
})
