// One behavior check for the snapshot and an independently provisioned, local Supabase fixture.
// Only the transport decides where it runs. Never supply a production transport.
import assert from 'node:assert/strict'
import {newLine} from '../../buyer/model.mjs'
export async function verifyInquiry({call,media}){
 const rpc=actor=>p=>call(actor,'qs_buyer',p)
 const a=rpc('collector'),b=rpc('other'),staff=rpc('crm')
 const catalog={op:'catalog'}
 const [work]=await a(catalog)
 assert.equal(work?.id,'tiankeng-t2')
 assert.deepEqual(await b(catalog),[])
 assert.equal(await media('collector'),true)
 assert.equal(await media('other'),false)
 await assert.rejects(b({op:'queue'}),{code:'42501'})
 const project={kind:'collector',locale:'en',items:[{...newLine(work),size:150,frame:'B'}]}
 const draft=await a({op:'draft'})
 assert.equal(draft.rev,0)
 const {rev}=await a({op:'save',rev:0,project})
 assert.equal(rev,1)
 const command={op:'submit',rev,project,key:crypto.randomUUID()}
 const [{id},retry]=await Promise.all([a(command),a(command)])
 assert.ok(id&&retry.id===id)
 const rows=await staff({op:'queue',compact:true})
 const buyers=(await staff({op:'contacts',scope:'buyers'})).rows
 const contact=buyers.find(c=>c.email==='user2@example.invalid')
 assert.ok(contact?.id)
 assert.equal(rows.length,1)
 assert.equal(rows[0].contactId,contact.id)
 await staff({op:'claim',id,rev:1})
 await staff({op:'note',id,rev:2,line:1,status:'review',text:'INTERNAL-QA17'})
 await staff({op:'publish',id,rev:3,line:1,status:'needs_info',text:'Please confirm 150 cm.',confirmed:true})
 const receipt={op:'receipt',id}
 await assert.rejects(b(receipt),{code:'42501'})
 const view=JSON.stringify(await a(receipt))
 assert.match(view,/Please confirm 150 cm/)
 assert.doesNotMatch(view,/INTERNAL-QA17|contactId|Private fixture description/)
 await a({op:'reply',id,rev:4,line:1,text:'Yes, before framing.'})
 const record=await staff({op:'case',id})
 assert.match(JSON.stringify(record),/Yes, before framing/)
 assert.equal(record.rev,5)
 const {offers}=await staff({op:'sources'})
 const o=offers.find(r=>r.id===work.id)
 const paths=Object.fromEntries(offers.filter(r=>r.code===o.code&&r.decision==='open').map(r=>[r.id,[r.version,r.stamp]]))
 await staff({op:'visibility',id:o.id,decision:'hide',stamp:o.stamp,version:o.version,confirmed:true,paths})
 assert.deepEqual(await a(catalog),[])
 assert.equal(await media('collector'),false)
 assert.deepEqual((await a(receipt)).inactive,[1])
 return id
}
