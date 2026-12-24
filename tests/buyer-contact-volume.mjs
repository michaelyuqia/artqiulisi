// Synthetic shape measurement only. No network, auth traffic, uploads or real users.
import {seed} from './buyer-seed.mjs'
import assert from 'node:assert/strict'
const {db,portal,user,rpc}=await seed()
try{
 const add=async(lo,hi)=>{
  await db.exec(`reset role;
   insert into registry.access_requests(applicant,person,email,requested,state,created,project)
   select gen_random_uuid(),'Sample '||i,'case-'||i||'@example.invalid','collector','registered',
    '2026-01-01'::timestamptz+((i%10)||' days')::interval,'Studio'
   from generate_series(${lo},${hi}) i;
   analyze registry.access_requests`)
  await user(1)
 }
 const measure=async(label,read)=>{
  const start=performance.now(),data=await read(),ms=+(performance.now()-start).toFixed(2)
  const result={label,ms,rows:(data.rows??data).length,bytes:Buffer.byteLength(JSON.stringify(data))}
  console.log(JSON.stringify(result))
  return data
 }
 await add(1,1000)
 const original=await measure('1000 / legacy owner list',()=>portal({op:'list'}))
 const first=await measure('1000 / first page',()=>rpc({op:'contacts'}))
 assert.deepEqual([original.length,first.rows.length,first.more],[1000,25,true])
 await add(1001,100000)
 const next=await measure('100000 / first page',()=>rpc({op:'contacts'}))
 const second=await measure('100000 / next page',()=>rpc({op:'contacts',before:next.rows.at(-1).id}))
 assert.equal(new Set([...next.rows,...second.rows].map(r=>r.id)).size,50)
 const found=await measure('100000 / substring search',()=>rpc({op:'contacts',search:'case-100000@'}))
 assert.equal(found.rows.length,1)
 assert.equal(found.rows[0].person,'Sample 100000')
}finally{await db.close()}
