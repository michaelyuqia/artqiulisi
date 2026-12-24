import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {publication} from '../staff/buyer-desk.mjs'
import {seed} from './buyer-seed.mjs'
import {newLine} from '../buyer/model.mjs'

const check=async(db,name)=>{
 const sql=readFileSync(new URL('./buyer-preview/'+name+'.sql',import.meta.url),'utf8')
 await db.exec('begin read only')
 try{return (await db.query(sql)).rows[0]}finally{await db.exec('rollback')}
}
const green=checks=>{for(const [name,ok] of Object.entries(checks))assert.equal(ok,true,name)}
test('Hosted readiness SQL rejects nonempty projects, missing or public buckets and role drift in isolated SQL',async t=>{
 const {db}=await seed(t,{beforeInstall:async db=>green(await check(db,'empty'))})
 await db.exec('reset role')
 const before=await check(db,'empty')
 for(const k of ['registry_absent','no_studio_rpcs','no_identities','no_objects','no_buckets','no_object_policies']){
  assert.equal(before[k],false,k)
 }
 green(await check(db,'ready'))
 await db.exec("update storage.buckets set public=true where id='archive-private'")
 assert.equal((await check(db,'ready')).private_buckets,false)
 await db.exec("update storage.buckets set public=false where id='archive-private';delete from storage.buckets where id='viewing'")
 assert.equal((await check(db,'ready')).private_buckets,false)
 await assert.rejects(db.exec("insert into storage.objects(bucket_id,name) values('unknown','dummy')"),e=>e.code==='23503')
 // Synthetic role drift only. Roll back every effective change.
 await db.exec("begin;grant select on registry.buyer_events to authenticated")
 const sql=readFileSync(new URL('./buyer-preview/ready.sql',import.meta.url),'utf8')
 assert.equal((await db.query(sql)).rows[0].private_tables,false)
 await db.exec('rollback')
 assert.equal((await check(db,'ready')).private_tables,true)
})
test('Rollback after a failed inquiry and a failed publication preserves retry and revision invariants',async t=>{
 const {user,db,portal,rpc,first}=await seed(t)
 await user(2)
 await portal({op:'apply',role:'collector',person:'Rollback test'})
 const project={kind:'collector',locale:'en',items:[newLine(first)]}
 const send={op:'submit',project,key:crypto.randomUUID(),rev:0}
 const failAfter=async action=>{
  await db.exec('begin')
  try{await action();await assert.rejects(db.exec("select 1/0"),e=>e.code==='22012')}
  finally{await db.exec('rollback')}
 }
 await failAfter(()=>rpc(send))
 assert.equal((await rpc({op:'lookup',key:send.key})).id,null)
 assert.equal((await rpc({op:'mine'})).draft.rev,0)
 const {id}=await rpc(send)
 assert.equal((await rpc(send)).id,id)
 await user(1)
 assert.equal((await rpc({op:'queue'})).length,1)
 const claimed=await rpc({op:'claim',id,rev:1})
 const publish=publication(claimed,claimed.lines[0],'needs_info','Which wall?')
 await assert.rejects(rpc({...publish,confirmed:false}),/Invalid response/)
 await failAfter(()=>rpc(publish))
 assert.equal((await rpc({op:'queue'}))[0].rev,2)
 await user(2)
 assert.equal((await rpc({op:'mine'})).requests[0].lines[0].messages.length,0)
 await user(1)
 await rpc(publish)
 await assert.rejects(rpc(publish),/Stale version/)
 await user(2)
 assert.equal((await rpc({op:'mine'})).requests[0].lines[0].messages.length,1)
})
