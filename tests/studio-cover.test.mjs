import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {eligible,coverControls,attachCovers} from '../staff/studio-cover.mjs'

test('only eligible images of the current artwork',()=>{
 const x={card:'A',path:'front.HEIC',status:'pending',flag:'none'}
 assert.ok(eligible(x,'A'))
 assert.ok(!eligible(x,'B'))
 for(const change of [{status:'returned'},{flag:'reshoot'},{path:'a.mov'},{path:'a.pdf'}])assert.ok(!eligible({...x,...change},'A'))
})
test('admin choice persists across clients and upload, resets independently of review',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 await db.exec(`create role authenticated;create role anon;create schema registry;
 create function registry.has_role(text[]) returns boolean language sql as $$select current_setting('test.role')=any($1)$$;
 create table registry.folders(card text primary key);
 insert into registry.folders values ('A'),('B');
 create table registry.intake_view(card text,path text,status text,flag text,turns integer default 0);
 insert into registry.intake_view(card,path,status,flag) values
 ('A','front.HEIC','pending','none'),('A','side.jpg','accepted','pick'),('A','clip.mov','pending','none'),
 ('A','back.jpg','returned','none'),('A','old.jpg','pending','reshoot'),('B','alt.jpg','accepted','none');`)
 await db.exec(readFileSync(new URL('../db/studio-covers.sql',import.meta.url),'utf8'))
 const role=r=>db.exec("set role authenticated;set test.role='"+r+"'")
 const write=(path,prior=null)=>db.query("select public.qs_set_studio_cover('A',$1,$2)",[path,prior])
 const read=async()=> (await db.query("select * from public.qs_studio_covers(array['A'])")).rows.map(x=>x.path)
 await role('admin')
 for(const p of ['alt.jpg','clip.mov','old.jpg','back.jpg','fake.jpg'])await assert.rejects(write(p),/unavailable/)
 await write('front.HEIC')
 await db.exec("reset role;insert into registry.intake_view values ('A','new.png','accepted','pick',0)")
 await role('archivist')
 assert.deepEqual(await read(),['front.HEIC'])
 await assert.rejects(write(null,'front.HEIC'),/Admin/)
 for(const r of ['photographer','reviewer','collector']){
  await role(r);assert.deepEqual(await read(),[])
  await assert.rejects(write('side.jpg'),/Admin/)
 }
 await db.exec('set role anon')
 await assert.rejects(read(),/permission denied/)
 await role('admin')
 await assert.rejects(write('side.jpg'),/changed/)
 await write('side.jpg','front.HEIC')
 assert.deepEqual(await read(),['side.jpg'])
 await write(null,'side.jpg')
 assert.deepEqual(await read(),[])
 await write('new.png')
 await db.exec("reset role;update registry.intake_view set card='B' where path='new.png'")
 assert.deepEqual(await read(),[])
 await write('side.jpg')
 await db.exec("update registry.intake_view set status='returned' where path='side.jpg'")
 assert.deepEqual(await read(),[])
})
test('select, switch and reset from independent card controls',async t=>{
 const node=()=>({dataset:{},children:[],append(n){this.children.push(n)},setAttribute(){}})
 globalThis.document={createElement:node}
 t.after(()=>delete globalThis.document)
 let selected=null
 const client={async rpc(name,p){
  if(name==='qs_studio_covers')return {data:selected?[{card:'A',path:selected}]:[]}
  assert.equal(p.p_previous,selected)
  selected=p.p_path;return {data:true}
 }}
 const add=coverControls(client,'A',{isConnected:true,contains:()=>true}),a=node(),b=node()
 add(a,{card:'A',status:'pending',path:'a.jpg'})
 add(b,{card:'A',status:'accepted',path:'b.png'})
 await new Promise(resolve=>setImmediate(resolve))
 await a.children[0].onclick()
 assert.equal(a.children[0].dataset.chosen,'true')
 await b.children[0].onclick()
 assert.equal(a.children[0].dataset.chosen,'false')
 const folders=[{card:'A'},{card:'B'}]
 await attachCovers(client,folders)
 assert.equal(folders[0].studioCover.path,'b.png')
 assert.equal(folders[1].studioCover,undefined)
 await b.children[0].onclick()
 assert.equal(selected,null)
})
