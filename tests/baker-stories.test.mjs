import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
test('Baker interviews stay private until owner approval and can be withdrawn',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 await db.exec(`create role anon;create role authenticated;create schema auth; create schema registry;create schema storage;
 create table storage.buckets(id text,name text,public boolean,file_size_limit int);
 create table storage.objects(bucket_id text,name text);
 create table registry.folders(card text primary key, info jsonb);
 insert into registry.folders values('BH-01','{"title":"Test"}');
 create table registry.portal_owner(uid uuid);
 insert into registry.portal_owner values('11111111-1111-1111-1111-111111111111');
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create function registry.has_role(text[]) returns boolean language sql as $$select current_setting('test.role')=any($1)$$;
 set test.uid='22222222-2222-2222-2222-222222222222';set test.role='photographer';`)
 await db.exec(readFileSync(new URL('../db/baker-stories.sql',import.meta.url),'utf8'))
 const rpc=async(op,p={})=>(await db.query('select public.qs_baker_story($1) as x',[JSON.stringify({card:'BH-01',op,...p})])).rows[0].x
 const {id}=await rpc('submit',{raw:'Private',zh:'草稿',en:'Draft'})
 assert.equal(await rpc('read'),null)
 const approve={id,zh:'核准',en:'Edited',confirmed:true}
 await assert.rejects(rpc('publish',approve))
 await assert.rejects(rpc('submit',{audio:'bad'}))
 await db.exec("set test.role='admin'")
 await assert.rejects(rpc('publish',approve))
 await db.exec("set test.uid='11111111-1111-1111-1111-111111111111'")
 await rpc('publish',approve)
 await rpc('submit',{zh:'新草稿'})
 await db.exec("set role anon;set test.role='guest'")
 assert.deepEqual(await rpc('read'),{title:'Test',zh:'核准',en:'Edited'})
 await assert.rejects(rpc('list'))
 await db.exec("reset role; set test.role='admin'")
 await rpc('withdraw',{id})
 assert.equal(await rpc('read'),null)
})
