import {moveFolders,inFolderBin,inMediaBin} from '../staff/folder-bin.mjs'
import {moveDraft,trashed} from '../staff/draft-trash.mjs'
import { PGlite } from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { migration } from '../scripts/assemble-studio.mjs';

test('Studio invitation, access boundaries, drafts and private routing', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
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
  await db.exec(migration);
  await db.exec('create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[])');
  await db.exec(readFileSync(new URL('../db/studio-intake.sql',import.meta.url),'utf8'));
  await db.exec(readFileSync(new URL('../db/shoot-feedback.sql',import.meta.url),'utf8'));
  await db.exec(readFileSync(new URL('../db/admin-photographer.sql',import.meta.url),'utf8'));
  await db.exec(readFileSync(new URL('../db/work-proof.sql',import.meta.url),'utf8'));
  await db.exec(`
 set test.uid='11111111-1111-1111-1111-111111111111';
 set test.sid='22222222-2222-2222-2222-222222222222';
 insert into auth.users values(auth.uid(),'test@example.invalid',now(),null,null);
 insert into auth.sessions values(current_setting('test.sid')::uuid,auth.uid(),null);
 set role anon;`);
 const q=async(sql,params=[])=>(await db.query(sql,params)).rows[0]?.v;
 await assert.rejects(q('select public.qs_inbox()'));
 await db.exec("reset role;insert into registry.staff values(auth.uid(),'admin',true);set role authenticated");
 await assert.rejects(q("select public.qs_access('test@example.invalid','disabled')"));
 assert.equal((await q("select public.qs_access('photo@example.invalid','photographer') v")).access[0].pending,true);
 const switchUser=async n=>db.exec("reset role;set test.uid='"+n.repeat(8)+"-1111-1111-1111-111111111111';set test.sid='"+(n==='1'?'22222222':'33333333')+"-2222-2222-2222-222222222222';set role authenticated");
 await switchUser('3');
 await db.exec("reset role;insert into auth.users values(auth.uid(),'photo@example.invalid',now(),null,null);insert into auth.sessions values(current_setting('test.sid')::uuid,auth.uid(),null);set role authenticated");
 await q("select public.qs_access()");
 await assert.rejects(q("select public.qs_access('other@example.invalid','admin')"));
 let d=await q("select public.qs_inbox('save',null,0,$1) v",[JSON.stringify({title:'Trial',maker:'Artist',credit:'Studio',year:'2018'})]);
 await assert.rejects(q("select public.qs_inbox('submit',$1,1)",[d.id]));
 const path='intake/'+d.author+'/'+d.id+'/'+'a'.repeat(64)+'.jpg';
 await q("insert into storage.objects(bucket_id,name) values('archive-private',$1)",[path]);
 await q("insert into storage.objects(bucket_id,name) values('studio-docs',$1)",[path.replace('.jpg','.pdf')]);
 await assert.rejects(q("insert into storage.objects(bucket_id,name) values('studio-docs',$1)",[path.replace(d.author,d.id).replace('.jpg','.pdf')]));
 const api=({p_action,p_id,p_rev=0,p_data})=>q("select public.qs_inbox($1,$2,$3,$4) v",[p_action,p_id,p_rev,p_data?JSON.stringify(p_data):null])
 const move=item=>moveDraft(api,item,d.author,()=>true,()=>true)
 const listing=async()=> (await q("select public.qs_inbox() v")).find(x=>x.id===d.id)
 const before=await listing()
 await move(before)
 await assert.rejects(move(before))
 const removed=await listing()
 assert.equal(trashed(removed),true)
 await move(removed)
 const restored=await api({p_action:'get',p_id:d.id})
 assert.deepEqual(restored.details,d.details)
 assert.equal(restored.files.length,2)
 let done=await api({p_action:'submit',p_id:d.id,p_rev:restored.rev})
 await assert.rejects(move(done))
 assert.equal(done.files.length,2);
 await assert.rejects(q("select public.qs_inbox('submit',$1,1)",[d.id]));
 await switchUser('1');
 assert.equal((await q("select public.qs_inbox() v"))[0].card,done.card);
 assert.equal((await q("select total v from public.qs_folders('',0)")).toString(),'1');
 assert.equal(await q("select x->>'status' v from public.qs_folder_images($1,'','',0) x",[done.card]),'pending');
 const results=async()=> (await db.query('select qs_shoot_results() x')).rows.map(r=>r.x)
 const selection=[{path,revision:1}]
 const review=(files,op,msg)=>q('select qs_review_shoot($1,$2,$3,$4) v',[done.card,JSON.stringify(files),op,msg])
 assert.equal((await results()).length,0)
 await switchUser('3')
 assert.equal((await results())[0].status,'pending')
 await assert.rejects(review(selection,'approve',''))
 await switchUser('1')
 await assert.rejects(review(selection,'reshoot',''))
 await assert.rejects(review([...selection,{path:path+'z',revision:1}],'approve',''))
 assert.equal(await review(selection,'reshoot','Please photograph the signature'),1)
 await assert.rejects(review(selection,'approve',''))
 await switchUser('3')
 assert.equal((await results())[0].instruction,'Please photograph the signature')
 await switchUser('1')
 await q("select public.qs_edit_photo($1,(select (x->>'revision')::bigint from qs_folder_images($2,'','',0)x limit 1),$2,'front','pending','Internal only','','Studio','none')",[path,done.card])
 await switchUser('3')
 assert.equal((await results())[0].instruction,null)
 assert.ok(!JSON.stringify(await results()).includes('Internal only'))
 await switchUser('1')
 const proofs=(review=null)=>q("select public.qs_work_proofs($1,$2) v",[done.card,review]);
 assert.equal((await proofs()).items[0].bucket,'studio-docs');
 const proofPath='11111111-1111-1111-1111-111111111111/1/'+'c'.repeat(64)+'.pdf';
 await q("insert into storage.objects(bucket_id,name) values('work-proof',$1)",[proofPath]);
 const decision={path:proofPath,state:'checked',note:'p.12',previous:0};
 await assert.rejects(proofs({...decision,path:'other'}));
 const verified=await proofs(decision);
 assert.equal(verified.items.length,2);
 assert.equal(verified.items.find(x=>x.path===proofPath).history[0].state,'checked');
 await assert.rejects(proofs(decision));
 await switchUser('3');
 await assert.rejects(proofs());
 assert.equal(await q("select count(*)::int v from storage.objects where bucket_id='work-proof'"),0);
 await assert.rejects(q("insert into storage.objects(bucket_id,name) values('work-proof',$1)",[proofPath.replace('11111111','33333333')]));
 await switchUser('1');
 const voice=await q("select public.qs_inbox('save',null,0,$1) v",[JSON.stringify({title:'🎙 '+done.card,reference:done.card,credit:new Date().toISOString()})]);
 const audioPath='intake/'+voice.author+'/'+voice.id+'/'+'b'.repeat(64)+'.weba';
 await q("insert into storage.objects(bucket_id,name) values('studio-docs',$1)",[audioPath]);
 const savedVoice=await q("select public.qs_inbox('save',$1,1,$2) v",[voice.id,JSON.stringify({...voice.details,description:'口述',context:JSON.stringify(['中文','English'])})]);
 assert.equal(savedVoice.files[0].path,audioPath);
 assert.equal(savedVoice.details.reference,done.card);
 await switchUser('3');
 await assert.rejects(q("select public.qs_inbox('get',$1)",[voice.id]));
 assert.equal(await q("select count(*)::int v from storage.objects where name=$1",[audioPath]),0);
 await switchUser('1');
 const inspect=()=>q("select public.qs_registration($1,'inspect','{}') v",[done.card]);
 const photo=await q("select x v from public.qs_folder_images($1,'','',0) x",[done.card]);
 assert.equal((await inspect()).files.length,0);
 await q("select public.qs_edit_photo($1,$2,$3,'front','accepted','','Front','Studio','none')",[path,photo.revision,done.card]);
 const approved=await inspect();
 assert.equal(approved.code,null);
 assert.equal(approved.files[0].path,path);
 await q("select public.qs_save_folder($1,$2,$3)",[done.card,approved.rev,JSON.stringify({...approved.data,statements:undefined,medium:'Ceramic'})]);
 const create=token=>q("select public.qs_registration($1,'create',$2) v",[done.card,JSON.stringify({token,kind:'O',series:'QS-TEST',reason:'checked front',confirmed:true})]);
 await assert.rejects(create(approved.token));
 const registered=await create((await inspect()).token);
 assert.equal(registered.code,'QS-TEST-O-001');
 const idx=await q('select public.qs_archive_index() v');assert.match(idx[done.card].number,/^[0-9]{6}$/);assert.equal(idx[done.card].code,registered.code);assert.equal(idx[done.card].primary,true);
 assert.equal((await inspect()).files[0].path,path);
 await q("select public.qs_access('photo@example.invalid','collector')");
 await switchUser('3');
 assert.equal((await q("select public.qs_access() v")).collector,true);
 await assert.rejects(q('select public.qs_archive_index()'));
 await assert.rejects(q("select public.qs_inbox()"));
 await assert.rejects(q("select public.qs_staff_workspace()"));
 await switchUser('1');
 await q("select public.qs_access('photo@example.invalid','disabled')");
 await switchUser('3');
 assert.equal((await q("select public.qs_access() v")).collector,false);
 await db.exec("reset role");
 await db.exec(readFileSync(new URL('../db/portal.sql',import.meta.url),'utf8'));
 await db.exec(readFileSync(new URL('../db/portal-project.sql',import.meta.url),'utf8'));
 await db.exec(readFileSync(new URL('../db/member-media.sql',import.meta.url),'utf8'));
 const portal=p=>q('select public.qs_portal($1) v',[JSON.stringify(p)]);
 const request={op:'apply',person:'Test',role:'photographer',project:'Dallas',org:'Studio',purpose:'Document the works',proof:'https://example.com/work'};
 await switchUser('3');
 await assert.rejects(portal({...request,role:'collector'}));
 await switchUser('4');
 await db.exec("reset role;insert into auth.users values(auth.uid(),'new@example.invalid',now(),null,null);insert into auth.sessions values(current_setting('test.sid')::uuid,auth.uid(),null);set role authenticated");
 await assert.rejects(portal({op:'list'}));
 await assert.rejects(portal({...request,proof:''}));
 await portal({...request,role:'collector'});
 assert.equal((await q('select public.qs_access() v')).collector,true);
 await q('select public.qs_apply($1) v',[JSON.stringify({...request,project:'dallas'})]);
 await assert.rejects(portal(request));
 await assert.rejects(q('select public.qs_staff_workspace()'));
 assert.equal((await portal({})).state,'pending');
 await switchUser('1');
 const rows=await portal({op:'list'});
 assert.equal(rows[0].project,'Dallas');
 assert.equal(rows[1].mail,null);
 assert.equal(rows[0].mail,'queued');
 const approval={op:'approved',id:rows[0].id,decision:'Matched portfolio'};
 await assert.rejects(portal(approval));
 await switchUser('4');
 await assert.rejects(portal({...approval,verified:true}));
 await switchUser('1');
 await portal({...approval,verified:true});
 await assert.rejects(portal({...approval,verified:true}));
 await switchUser('4');
 assert.deepEqual((await q('select public.qs_staff_workspace() v')).roles,['photographer']);
 await db.exec("reset role");
 await db.exec(readFileSync(new URL('../db/viewing.sql',import.meta.url),'utf8'));
 await db.exec(readFileSync(new URL('../db/room-review.sql',import.meta.url),'utf8'));
 await db.exec(readFileSync(new URL('../db/curation.sql',import.meta.url),'utf8'));
 await db.exec(readFileSync(new URL('../db/archive-actions.sql',import.meta.url),'utf8'));
 await switchUser('1');
 const binCall=p=>q('select public.qs_submission_bin($1) v',[p]);
 const hideItem={id:d.id,card:done.card,rev:done.rev,confirmed:true,op:'hide_submission',previous:'0'};
 await switchUser('3');
 await assert.rejects(binCall(hideItem),/insufficient_privilege/);
 await switchUser('1');
 await assert.rejects(binCall({...hideItem,rev:0}),/Stale submission/);
 await assert.rejects(binCall({...hideItem,card:'other'}));
 assert.equal((await binCall(hideItem)).removed,true);
 const hiddenItem=(await binCall({op:'list'}))[done.card];
 assert.equal(hiddenItem.removed,true);
 assert.equal((await inspect()).code,registered.code);
 assert.equal((await inspect()).files[0].path,path);
 await assert.rejects(binCall(hideItem),/Stale submission/);
 assert.equal((await binCall({...hideItem,op:'restore_submission',previous:hiddenItem.event})).removed,false);
 await assert.rejects(binCall(hideItem),/Stale submission/);
 const archive=(op,review,extra={})=>q('select public.qs_archive_action($1) v',[{op,card:done.card,confirmed:true,token:review.token,...extra}]);
 const archiveRows=(state,search='')=>q("select x v from public.qs_archive_rows($1,'',0,$2) x",[search,state]);
 const curate=p=>q("select public.qs_curate($1) v",[p]);
 const previewKey='site/'+'d'.repeat(64)+'.webp';
 await q("insert into storage.objects(bucket_id,name) values('show-images',$1)",[previewKey]);
 const work={card:done.card,source:path,revision:(await inspect()).files[0].revision,role:'cover',key:previewKey,zh:'画',en:'Art',year:'2018'};
 const publish={slot:'hero',previous:0,confirmed:true,op:'publish',draft:{zh:'选作',en:'Selection',items:[work]}};
 await assert.rejects(curate({...publish,slot:'dallas'}));
 await assert.rejects(curate({...publish,draft:{...publish.draft,items:[{...work,role:'master'}]}}));
 // A workbook preview without a photo_checks row starts pending at revision 0.
 const sheet='e'.repeat(64)+'.webp';
 await db.exec("reset role;insert into registry.folders(card,info,editor) values('SHEET','{}',auth.uid());");
 await q("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2)",[sheet,{card:'SHEET',original_name:'xl/media/image14.png'}]);
 await switchUser('1');
 const sheetReview=()=>q("select public.qs_registration('SHEET','inspect','{}') v");
 const sheetFile=()=>q("select x v from public.qs_folder_images('SHEET','','',0) x");
 const sheetAction=async op=>archive(op,await sheetReview(),{card:'SHEET',path:sheet,revision:0});
 assert.equal((await sheetFile()).status,'pending');
 await sheetAction('remove_media');
 assert.equal(await sheetFile(),undefined);
 assert.deepEqual((await sheetReview()).removed,[sheet]);
 await sheetAction('restore_media');
 assert.equal((await sheetFile()).original_name,'xl/media/image14.png');
 const active=await inspect();
 const readCard=()=>q("select to_jsonb(f) v from public.qs_folders('',0) f where card=$1",[done.card])
 const saveClient={rpc:async(name,{p_card,p_rev,p_info})=>({data:await q("select public.qs_save_folder($1,$2,$3) v",[p_card,p_rev,JSON.stringify(p_info)])})}
 const original=await readCard()
 const moveCard=(f,restore=false,tab)=>moveFolders(saveClient,[f],restore,()=>true,()=>{},tab)
 await db.exec('begin')
 try{
  assert.equal((await moveCard(original)).saved,1)
  const hidden=await readCard()
  assert.ok(inFolderBin(hidden))
  assert.equal((await inspect()).code,active.code)
  assert.deepEqual((await inspect()).files,active.files)
  assert.equal((await moveCard(hidden,false,'media')).saved,1)
  const both=await readCard()
  assert.ok(inFolderBin(both)&&inMediaBin(both))
  // Each remote RPC has its own transaction. Isolate the intentional stale write.
  await db.exec('savepoint stale_request')
  assert.deepEqual((await moveCard(hidden,true)).failed,[done.card])
  await db.exec('rollback to savepoint stale_request')
  assert.deepEqual(await readCard(),both)
  assert.equal((await moveCard(both,true)).saved,1)
  const mediaOnly=await readCard()
  assert.ok(!inFolderBin(mediaOnly)&&inMediaBin(mediaOnly))
  assert.equal((await inspect()).code,active.code)
  assert.deepEqual((await inspect()).files,active.files)
  assert.equal((await moveCard(mediaOnly,true,'media')).saved,1)
  assert.deepEqual((await readCard()).info,original.info)
  assert.deepEqual((await moveCard(original)).failed,[done.card])
 }finally{await db.exec('rollback')}
 await switchUser('3')
 assert.deepEqual((await moveCard(original)).failed,[done.card])
 assert.deepEqual((await moveCard(original,false,'media')).failed,[done.card])
 await switchUser('1')
 assert.equal((await readCard()).rev,original.rev)
 assert.equal((await archiveRows('active')).cover.path,path);
 await switchUser('3');
 await assert.rejects(archive('undo',active),/insufficient_privilege/);
 await assert.rejects(q("select registry.qs_registration($1,'inspect','{}')",[done.card]));
 await switchUser('1');
 await assert.rejects(archive('series',active,{series:'???'}),/Invalid series/);
 await archive('series',active,{series:'qs-new'});
 assert.equal((await archiveRows('active','QS-NEW')).code,registered.code);
 assert.equal((await inspect()).officialSeries,'QS-NEW');
 await assert.rejects(archive('undo',active),/Stale/);
 const media={path,revision:work.revision};
 await assert.rejects(archive('remove_media',await inspect(),media),/Undo registration/);
 await archive('undo',await inspect());
 assert.equal(await archiveRows('active'),undefined);
 assert.equal((await archiveRows('withdrawn')).code,registered.code);
 assert.equal((await q('select public.qs_archive_index() v'))[done.card].code,null);
 await assert.rejects(curate(publish),/Inactive registration/);
 await assert.rejects(q("select public.qs_registration($1,'revise','{}')",[done.card]),/Inactive registration/);
 await archive('delete',await inspect());
 assert.equal((await archiveRows('trash')).series,'QS-NEW');
 await archive('restore',await inspect());
 assert.equal((await inspect()).visibility,'withdrawn');
 await assert.rejects(archive('remove_media',await inspect(),{path,revision:-1}),/Stale/);
 await archive('remove_media',await inspect(),media);
 assert.deepEqual((await inspect()).removed,[path]);
 assert.equal((await inspect()).files.length,0);
 await assert.rejects(archive('verify',await inspect()),/Restore evidence/);
 await assert.rejects(q("select public.qs_check_photo($1,$2,$3,'front','accepted','')",[path,work.revision,done.card]),/Removed media/);
 // Replace all original evidence while withdrawn and verify the new snapshot.
 await db.exec('begin');
 const replacement='intake/'+'f'.repeat(64)+'.jpg';
 await db.exec('reset role');
 await q("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2)",[replacement,{card:done.card}]);
 await db.exec('set role authenticated');
 await q("select public.qs_check_photo($1,0,$2,'front','accepted','')",[replacement,done.card]);
 await archive('verify',await inspect());
 assert.equal((await archiveRows('active')).cover.path,replacement);
 assert.equal((await inspect()).code,registered.code);
 await db.exec('rollback');
 await archive('restore_media',await inspect(),{path});
 const oldVersion=(await inspect()).version;
 await archive('verify',await inspect());
 assert.equal((await inspect()).version,oldVersion+1);
 assert.equal((await archiveRows('active')).cover.path,path);
 assert.equal((await inspect()).code,registered.code);
 const saved=await curate({...publish,op:'save'});
 await assert.rejects(curate(publish));
 const pub=await curate({...publish,previous:saved.id});
 await assert.rejects(archive('delete',await inspect()),/Live display/);
 await assert.rejects(archive('undo',await inspect()),/Live display/);
 await assert.rejects(archive('remove_media',await inspect(),media),/Live display/);
 await db.exec('reset role;set role anon');
 await assert.rejects(curate({}));
 const readShow=()=>q('select public.qs_show(false) v');
 assert.equal((await readShow())[0].items[0].source,undefined);
 assert.equal((await readShow())[0].items[0].en,'Art');
 assert.equal(await q("select public.qs_visible_image($1) v",[previewKey]),true);
 await switchUser('1');
 await curate({slot:'hero',op:'withdraw',previous:pub.id});
 assert.deepEqual(await readShow(),[]);
 assert.equal(await q("select public.qs_visible_image($1) v",[previewKey]),false);
 const room=p=>q('select public.qs_room($1) v',[JSON.stringify(p)]);
 const digest='b'.repeat(64);
 const release={op:'release',digest,parts:1};
 await switchUser('1');
 await assert.rejects(room(release));
 await q("insert into storage.objects(bucket_id,name) values('viewing',$1)",[digest+'/0.bin']);
 assert.equal((await room(release)).live.digest,digest);
 await switchUser('5');
 await db.exec("reset role;insert into auth.users values(auth.uid(),'visitor@example.invalid',now(),null,null);insert into auth.sessions values(current_setting('test.sid')::uuid,auth.uid(),null);set role authenticated");
 await portal({...request,role:'collector'});
 const readRoom=()=>q("select count(*)::int v from storage.objects where bucket_id='viewing'");
 assert.equal(await readRoom(),0);
 await assert.rejects(room(release));
 await assert.rejects(portal({...request,role:'partner'}));
 await q('select public.qs_apply($1) v',[JSON.stringify({...request,role:'partner',phone:'+1 202 555 0100',project:'dallas'})]);
 await switchUser('1');
 const key=(await portal({op:'list'})).find(x=>x.state==='pending').id;
 assert.equal((await portal({op:'list'})).find(x=>x.id===key).phone,'+12025550100');
 await portal({...approval,id:key,verified:true,open_room:true});
 await switchUser('5');
 assert.equal(await readRoom(),1);
 await assert.rejects(room({op:'allow',id:key}));
 await switchUser('1');
 await room({op:'allow',id:key});
 await switchUser('5');
 assert.equal(await readRoom(),1);
 assert.equal((await room({})).history,null);
 await switchUser('1');
 await room({op:'revoke',id:key});
 await switchUser('5');
 assert.equal(await readRoom(),0);
 await switchUser('1');
 const mine=await api({p_action:'save',p_id:null,p_data:{title:'Admin shoot',credit:'Studio'}})
 const myPath='intake/'+mine.author+'/'+mine.id+'/'+'b'.repeat(64)+'.jpg'
 await q("insert into storage.objects(bucket_id,name) values('archive-private',$1)",[myPath])
 await api({p_action:'submit',p_id:mine.id,p_rev:mine.rev})
 assert.deepEqual((await results()).map(x=>x.path),[myPath])
 await switchUser('3')
 assert.equal((await results()).some(x=>x.path===myPath),false)
 const desk=(email,record,edit)=>q('select qs_member_desk($1,$2,$3,$4) v',[email,record?.id,record?.rev,edit])
 await assert.rejects(desk('photo@example.invalid'))
 await switchUser('1')
 await q("select qs_access('photo@example.invalid','photographer')")
 await switchUser('3')
 const batch=await api({p_action:'save',p_id:null,p_data:{title:'Clip',credit:'Photographer'}})
 const chunk='intake/'+batch.author+'/'+batch.id+'/'+'d'.repeat(64)+'.mp4/0.bin'
 await q("insert into storage.objects(bucket_id,name) values('shoot-parts',$1)",[chunk])
 await assert.rejects(q("insert into storage.objects(bucket_id,name) values('shoot-parts',$1)",[chunk.replace(batch.author,batch.id)]))
 await switchUser('1')
 const mail='photo@example.invalid'
 assert.equal((await desk(mail)).items[0].id,batch.id)
 await assert.rejects(desk(mail,batch,{card:'fake'}))
 await assert.rejects(desk('test@example.invalid',batch,{title:'Other'}))
 await assert.rejects(desk(mail,done,{title:'Submitted'}))
 await desk(mail,batch,{title:'New clip'})
 await assert.rejects(desk(mail,batch,{title:'Stale'}))
 await switchUser('3')
 const edited=await api({p_action:'get',p_id:batch.id})
 assert.equal(edited.details.title,'New clip')
 assert.equal(edited.details.credit,'Photographer')
 assert.equal(edited.files.length,0)
 await switchUser('5')
 assert.equal(await q("select count(*)::int v from storage.objects where bucket_id='shoot-parts'"),0)
});
