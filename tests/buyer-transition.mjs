// Standalone PGlite exercise after generating the exact, paired release scripts.
import {readFileSync} from 'node:fs'
import {seed} from './buyer-seed.mjs'
import {newLine} from '../buyer/model.mjs'
import assert from 'node:assert/strict'
const sql=part=>readFileSync('../Buyer-08-'+part+'.sql','utf8')
const {db,q,rpc,user,portal,first}=await seed()
try{
 await user(2)
 await portal({op:'apply',role:'collector',person:'Transition test'})
 const send={op:'submit',key:crypto.randomUUID(),rev:0,project:{kind:'collector',locale:'en',items:[newLine(first)]}}
 const {id}=await rpc(send)
 await user(1)
 await rpc({op:'claim',id,rev:1})
 await rpc({op:'note',id,line:1,rev:2,status:'review',text:'Internal memo'})
 await db.exec('reset role')
 const acl=()=>q("select jsonb_build_array(oid,proowner,proacl,proconfig) v from pg_proc where oid='public.qs_buyer(jsonb)'::regprocedure")
 const original=await acl()
 const run=async part=>{
  await db.exec('reset role')
  await db.exec(sql(part))
  assert.deepEqual(await acl(),original)
  await user(2)
  const item=await rpc(send)
  assert.equal(item.id,id)
  assert.equal(item.rev,3)
  assert.doesNotMatch(JSON.stringify(item),/Internal memo/)
  assert.equal((await rpc({op:'mine'})).requests.length,1)
  console.log(part,'same receipt and revision, no duplicate or note leak, function ID and ACL retained')
 }
 await run('rollback')
 await user(1);assert.equal((await rpc({op:'case',id})).assignments,undefined)
 await run('upgrade')
 assert.equal((await rpc({op:'history'})).rows[0].id,id)
 await db.exec('reset role')
 await assert.rejects(db.exec(sql('upgrade')),/Unexpected buyer function baseline/)
 await db.exec('rollback')
 assert.deepEqual(await acl(),original)
 await user(1)
 assert.match(JSON.stringify(await rpc({op:'case',id})),/Internal memo/)
 await rpc({op:'follow',id,line:1,rev:3,due:'2026-01-01',text:'Keep this task'})
 await db.exec('reset role')
 await assert.rejects(db.exec(sql('rollback')),/workflow in use/)
 await db.exec('rollback')
 await user(1)
 assert.equal((await rpc({op:'case',id})).lines[0].followUp,'2026-01-01')
 console.log('Reversal after new workflow blocked. Follow-up preserved.')
 console.log('Reapplication blocked. Existing owner history preserved.')
}finally{await db.close()}
