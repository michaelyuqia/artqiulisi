import { PGlite } from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';

import assert from 'node:assert/strict';
import { migration } from '../scripts/assemble-studio.mjs';

export async function seed(t,{beforeInstall,buyerInstall,beforeBuyer}={}){
  const db = new PGlite();
  t?.after(() => db.close());
  return populateDisposableFixture(db,beforeInstall,buyerInstall,beforeBuyer)
}

// For the PGlite wrapper above and the explicitly gated, empty CI service only.
// Creates fake Auth and Storage. Never point this at Supabase.
export async function populateDisposableFixture(db,beforeInstall,buyerInstall,beforeBuyer,{emptyArchive=false}={}){
  await db.exec(`
 create role anon; create role authenticated;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
 create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('test.sid'))$$;
 create table storage.objects(bucket_id text,name text,created_at timestamptz,metadata jsonb,user_metadata jsonb);
 alter table storage.objects enable row level security;
 grant usage on schema storage,auth to authenticated,anon;
 grant all on storage.objects to authenticated,anon;
 `);
  await db.exec('create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[])');
  if(beforeInstall)await beforeInstall(db)
  // Existing project provisioned this bucket outside the Studio migration chain.
  // These are PGlite fixtures only, never SQL to run on the hosted service.
  await db.exec(`alter table storage.objects add foreign key(bucket_id) references storage.buckets(id);
    insert into storage.buckets(id,name,public) values('archive-private','archive-private',false)`)
  await db.exec(migration);
  await db.exec(readFileSync(new URL('../db/studio-intake.sql',import.meta.url),'utf8'));
  await db.exec(readFileSync(new URL('../db/shoot-feedback.sql',import.meta.url),'utf8'));
  await db.exec(readFileSync(new URL('../db/admin-photographer.sql',import.meta.url),'utf8'));
  await db.exec(readFileSync(new URL('../db/work-proof.sql',import.meta.url),'utf8'));
  const q=async(sql,params=[])=>(await db.query(sql,params)).rows[0]?.v;
  const user=async n=>db.exec(`reset role;
    set test.uid='00000000-0000-4000-8000-00000000000${n}';
    set test.sid='00000000-0000-4000-8100-00000000000${n}';
    set role authenticated;`)
  for (let n=1;n<=5;n++) {
    await user(n);
    await db.exec(`reset role;
      insert into auth.users values(auth.uid(),'user${n}@example.invalid',now(),null,null);
      insert into auth.sessions values(current_setting('test.sid')::uuid,auth.uid(),null);`)
    if (n===1||n===4) await db.exec(`insert into registry.staff values(auth.uid(),'${n===1?'admin':'photographer'}',true)`)
  }
  for(const name of ['portal','portal-project','member-media','viewing','room-review','curation','archive-actions','buyer']){
    if(name==='buyer'&&beforeBuyer)await beforeBuyer(db)
    await db.exec(name==='buyer'&&buyerInstall?buyerInstall:readFileSync(new URL(`../db/${name}.sql`,import.meta.url),'utf8'))
  }
  const rpc=p=>q('select public.qs_buyer($1) v',[p])
  const client={rpc:async (name,{p})=>{
    assert.equal(name,'qs_buyer')
    return {data:await rpc(p)}
  }}
  const portal=p=>q('select public.qs_portal($1) v',[p])
  const curate=p=>q('select public.qs_curate($1) v',[p])
  if(emptyArchive)return {db,q,user,rpc,client,portal,curate}
  const work=async (letter,parent)=>{
    const card='TEST-'+letter.toUpperCase(), source='intake/'+letter.repeat(64)+'.jpg', key='site/'+letter.repeat(64)+'.webp'
    await user(1)
    await q('select public.qs_save_folder($1,0,$2)',[card,{title:card,titleEn:card,unit:'cm',width:'520',height:'260',medium:'Ceramic',description:'internal studio text'}])
    await db.exec('reset role')
    await q("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2)",[source,{card}])
    await user(1)
    await q("insert into storage.objects(bucket_id,name) values('show-images',$1)",[key])
    await q("select public.qs_check_photo($1,0,$2,'front','accepted','')",[source,card])
    const inspected=await q("select public.qs_registration($1,'inspect','{}') v",[card])
    const {code}=await q("select public.qs_registration($1,'create',$2) v",[card,{token:inspected.token,confirmed:true,kind:parent?'D':'O',series:'QS-TEST',reason:'approved for internal use',target:parent}])
    return {code,item:{card,source,revision:inspected.files[0].revision,role:'cover',key,zh:'作品'+letter,en:'Artwork '+letter,year:'2025'}}
  }
  const a=await work('a'), b=await work('b'), c=await work('c',b.code)
  const show={op:'publish',previous:0,slot:'featured',confirmed:true,draft:{en:'Selection',zh:'选作',items:[a.item,b.item,c.item]}}
  const live=await curate(show)
  const sources=(await rpc({op:'sources'})).sources
  assert.equal(sources.length,3)
  assert.deepEqual(await rpc({op:'catalog'}),[])
  const offer=(id,code,tier)=>{
    const {image,token}=sources.find(w=>w.code===code)
    return {op:'offer',id,code,image,token,version:0,tier,overlay:tier===2,source:'art-'+code.toLowerCase(),termsEn:'Review only',termsZh:'仅供参考',usage:true,confirmed:true}
  }
  const first=await rpc(offer('original',a.code,1))
  const second=await rpc(offer('variation',a.code,2))
  const third=await rpc(offer('print',c.code,3))
  return {db,q,user,rpc,client,portal,curate,a,b,c,show,live,sources,offer,first,second,third}
}
