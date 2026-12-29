import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {combined} from '../staff/artwork-category.mjs'
test('preserve selected series, deduplicate new and existing labels, allow unassignment',()=>{
 assert.equal(combined(new Set(['北京展馆','山']),' 山，海、海;New '),'北京展馆、山、海、New')
 assert.equal(combined(new Set(),''),'')
})
test('only admin can change membership, preserving original fields and rejecting conflicts',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema registry;
 create function auth.uid() returns text language sql as $$select 'fixture'::text$$;
 create function registry.has_role(text[]) returns boolean language sql as $$select current_setting('test.role')=any($1)$$;
 create table registry.audit(actor text,action text);
 create table registry.folders(card text primary key,rev integer,info jsonb,editor text,modified timestamptz);
 insert into registry.folders(card,rev,info) values ('A',1,'{"title":"云","coverPath":"legacy","coverTurns":1,"year":"2021","series":"山"}'),('B',1,'{"title":"云"}');`)
 await db.exec(readFileSync(new URL('../db/artwork-category.sql',import.meta.url),'utf8'))
 const save=(rev,names)=>db.query("select public.qs_set_artwork_series('A',$1,$2) as rev",[rev,names])
 await db.exec('set role anon')
 await assert.rejects(save(1,'海'),/permission denied/)
 for(const role of ['archivist','photographer','reviewer','collector']){
  await db.exec("set role authenticated;set test.role='"+role+"'")
  await assert.rejects(save(1,'海'),{code:'42501'})
 }
 await db.exec("set test.role='admin'")
 assert.equal((await save(1,'山、海')).rows[0].rev,2)
 await assert.rejects(save(1,'old'),/Stale/)
 await assert.rejects(save(2,'长'.repeat(121)),/Invalid series/)
 await db.exec('reset role')
 assert.deepEqual((await db.query("select info from registry.folders order by card")).rows.map(x=>x.info),[{title:'云',coverPath:'legacy',coverTurns:1,year:'2021',series:'山、海'},{title:'云'}])
 await save(2,'')
 assert.equal((await db.query("select info->>'series' as s from registry.folders where card='A'")).rows[0].s,'')
 assert.equal((await db.query('select * from registry.audit')).rows.length,2)
})
