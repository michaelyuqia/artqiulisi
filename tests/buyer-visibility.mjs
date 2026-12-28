import {readFileSync} from 'node:fs'
import {seed} from './buyer-seed.mjs'
export const migration09=readFileSync(new URL('../db/buyer-visibility.sql',import.meta.url),'utf8')
export async function isolated(t,{open=false}={}){
 return install09(await seed(t),open)
}
export async function install09(data,open){
 const {db,user,rpc}=data
 await db.exec(testStorage)
 await db.exec(migration09)
 await db.exec(readFileSync(new URL('../db/artwork-access.sql',import.meta.url),'utf8'))
 return controls09(data,open)
}
export const testStorage=`reset role;
 alter table storage.objects add column id uuid default gen_random_uuid(), add column version text default 'first';
 create function storage.allow_only_operation(text) returns boolean language sql stable as $$
 select current_setting('test.operation',true)=$1 $$;
 grant usage on schema storage to authenticated;`
export async function controls09(data,open){
 const {user,rpc}=data
 await user(1)
 const entries=async()=> (await rpc({op:'sources'})).offers
 async function change(id,decision){
  const all=await entries(),o=all.find(r=>r.id===id)
  const paths=Object.fromEntries(all.filter(r=>!r.retired&&r.code===o.code&&r.decision==='open').map(r=>[r.id,[r.version,r.stamp]]))
  return {op:'visibility',id,decision,stamp:o.stamp,version:o.version,confirmed:true,paths}
 }
 const decide=async(id,decision)=>rpc(await change(id,decision))
 if(open)for(const o of await entries()){
  await decide(o.id,'approve')
  await decide(o.id,'open')
 }
 return {...data,entries,change,decide}
}
