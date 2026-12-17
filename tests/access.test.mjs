import { PGlite } from '@electric-sql/pglite';
import test from 'node:test';
import assert from 'node:assert/strict';
import { migration } from '../scripts/assemble-studio.mjs';

test('Supabase staff adapter rejects anonymous, unassigned, revoked, expired and cross-bucket access', async (t) => {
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
  await db.exec(`
 set test.uid='11111111-1111-1111-1111-111111111111';
 set test.sid='22222222-2222-2222-2222-222222222222';
 insert into auth.users values(auth.uid(),'test@example.invalid',now(),null,null);
 insert into auth.sessions values(current_setting('test.sid')::uuid,auth.uid(),null);
 set role anon;`);
  const read = () => db.query('select public.qs_staff_workspace() w');
  await assert.rejects(read(), /permission denied/);
  await db.exec('set role authenticated');
  await assert.rejects(
    read(),
    /insufficient_privilege|insufficient privilege/i,
  );
  await db.exec(
    "reset role;insert into registry.staff values(auth.uid(),'admin',true);set role authenticated",
  );
  assert.deepEqual((await read()).rows[0].w.roles, ['admin']);
  const put = (b) =>
    db.query(
      "insert into storage.objects(bucket_id,name) values($1,'intake/'||repeat('a',64)||'.jpg')",
      [b],
    );
  await put('archive-private');
  await assert.rejects(put('client-private'), /row-level security/);
  await assert.rejects(
    db.query('select * from registry.staff'),
    /permission denied/,
  );
  assert.equal(
    (await db.query('select * from public.qs_archive_files()')).rows.length,
    1,
  );
  const photos = (q = '', status = '', offset = 0) =>
    db
      .query('select * from public.qs_photos($1,$2,$3)', [q, status, offset])
      .then((x) => x.rows);
  const path = (await photos())[0].path;
  const review = (rev, status, note = '') =>
    db.query("select qs_check_photo($1,$2,'TEST-001','front',$3,$4) id", [
      path,
      rev,
      status,
      note,
    ]);
  await assert.rejects(review(0, 'returned'));
  const id = (await review(0, 'returned', 'Check focus')).rows[0].id;
  await assert.rejects(review(0, 'accepted'), /Refresh required/);
  assert.equal((await photos('test-001', 'returned'))[0].note, 'Check focus');
  const accepted = (await review(id, 'accepted')).rows[0].id;
  const save = (rev, title, width = '12') =>
    db.query("select qs_save_folder('TEST-001',$1,$2)", [
      rev,
      JSON.stringify({ title, width, unit: 'in' }),
    ]);
  await save(0, 'Folder');
  await assert.rejects(save(0, 'Duplicate'));
  await assert.rejects(save(1, 'Bad', '-1'));
  await save(1, '重命名');
  await assert.rejects(save(1, 'Stale'));
  await db.exec("select qs_comment('TEST-001','Check edge')");
  assert.equal(
    (await db.query("select * from qs_thread('TEST-001',0)")).rows[0].body,
    'Check edge',
  );
  assert.equal(
    (await db.query("select * from qs_folders('重命名',0)")).rows[0].total,
    1,
  );
  await db.query(
    "select qs_edit_photo($1,$2,'TEST-001','front','accepted','','Profile','Studio','pick')",
    [path, accepted],
  );
  const grid = () =>
    db.query("select qs_folder_images('TEST-001','Profile','pick',0) as photo");
  assert.equal((await grid()).rows[0].photo.credit, 'Studio');
  await db.exec('begin');
  const rpc = async (action = 'inspect', input = {}, card = 'TEST-001') =>
    (await db.query('select qs_registration($1,$2,$3) x',[card,action,JSON.stringify(input)])).rows[0].x;
  await db.exec("select qs_save_folder('ALT',0,'{\"title\":\"《重命名》\",\"unit\":\"cm\"}')");
  const evidence = async (entry) =>
    (await db.query("select qs_evidence('TEST-001',$1::jsonb) x",[entry])).rows[0].x;
  const entry={field:'inscriptions',value:'Stamp',source:'Photo 1',previous:0,rev:2,path};
  assert.equal((await evidence(entry)).statements.length,1);
  await db.exec('savepoint stale_claim');
  await assert.rejects(evidence(entry), /Stale evidence/);
  await db.exec('rollback to stale_claim');
  assert.equal((await evidence(null)).statements[0].source,'Photo 1');
  const inspection = await rpc();
  assert.equal(inspection.matches.length,1);
  assert.equal(inspection.files.length,1);
  const choice={series:'QS-TEST',kind:'O',reason:'Checked physical work',confirmed:true,token:inspection.token};
  const original=await rpc('create',choice);
  assert.equal(original.code,'QS-TEST-O-001');
  await db.exec('savepoint retry');
  await assert.rejects(rpc('create',choice),/Stale review/);
  await db.exec('rollback to retry');
  assert.equal((await rpc()).events.length,1);
  assert.equal((await db.query('select qs_work_sources($1) card',[original.code])).rows[0].card,'TEST-001');
  await save(2,'Updated');
  assert.equal((await rpc('revise',{...choice,token:(await rpc()).token})).version,2);
  await db.exec("reset role;update registry.staff set role='archivist';set role authenticated");
  const denied = await rpc();
  await db.exec('savepoint priv');
  await assert.rejects(rpc('revise',{...choice,token:denied.token}),/insufficient/i);
  await db.exec('rollback to priv;reset role;update registry.staff set role=\'admin\';set role authenticated');
  await db.exec("reset role;insert into storage.objects(bucket_id,name) values ('archive-private','other/b.jpg');set role authenticated");
  await db.query("select qs_check_photo('other/b.jpg',0,'ALT','front','accepted','')");
  await db.exec('savepoint design');
  const alt={...choice,token:(await rpc('inspect',{},'ALT')).token,target:original.code};
  assert.equal((await rpc('create',{...alt,kind:'D'},'ALT')).code,'QS-TEST-D-001');
  await db.exec('rollback to design');
  assert.equal((await rpc('link',alt,'ALT')).code,original.code);
  assert.equal((await rpc()).events.length,3);
  await db.exec('rollback');
  // Imported references follow their latest assignment, including returns.
  const ref = 'a'.repeat(64) + '.webp';
  await db.exec(`begin; reset role;
    insert into storage.objects(bucket_id,name,created_at)
    values ('archive-private','${ref}',now());
    insert into registry.preview_details values ('${ref}','File A',1);
    update registry.folders set info=info || '{"description":"作品说明"}'::jsonb where card='TEST-001';
    set role authenticated;`);
  const cover = async () =>
    (await db.query("select info from qs_folders('TEST-001',0)")).rows[0].info.coverPath;
  const check = async (rev, card, state) =>
    (await db.query("select qs_check_photo($1,$2,$3,'other',$4,'Verify') as id",
      [ref, rev, card, state])).rows[0].id;
  const first = await check(0, 'TEST-001', 'pending');
  assert.equal(await cover(), ref);
  const details = (await db.query("select qs_folder_images('TEST-001',$1,'',0) image", [ref])).rows[0].image;
  assert.equal(details.description, '作品说明');
  assert.equal(details.note, 'Verify');
  assert.equal(details.source_note, 'File A');
  assert.equal(details.turns, 1);
  assert.equal(details.credit, null);
  assert.equal((await db.query("select info from qs_folders('TEST-001',0)")).rows[0].info.coverTurns, 1);
  const second = await check(first, 'TEST-001', 'returned');
  assert.equal(await cover(), undefined);
  await check(second, 'TEST-002', 'pending');
  assert.equal(await cover(), undefined);
  await db.exec('rollback');
  await db.exec(`
    reset role;
    insert into storage.objects(bucket_id,name,created_at,user_metadata)
    select 'archive-private','intake/'||lpad(i::text,64,'0')||'.jpg',now(),
    jsonb_build_object('original_name',i||'.jpg','card','TEMP-照片')
    from generate_series(1,3000) i;
    insert into registry.series(code) values('TEST-AB');
    insert into registry.assets(kind,code,series_id)
    select 'O','TEST-'||i,s.id from registry.series s,generate_series(1,2000) i;
    set role authenticated;`);
  assert.equal((await photos('照片', 'pending', 2960)).length, 40);
  assert.equal((await photos('', 'accepted')).length, 1);
  assert.equal((await photos()).length, 41);
  assert.equal((await read()).rows[0].w.archive.length, 0);
  assert.equal(
    (await db.query("select * from qs_works('AB','O',1960)")).rows.length,
    40,
  );
  await db.exec(
    "reset role;update registry.staff set role='archivist';set role authenticated",
  );
  await assert.rejects(review(id, 'accepted'), /insufficient/i);
  const uploadPath = (name) =>
    db.query(
      "insert into storage.objects(bucket_id,name) values('archive-private',$1)",
      [name],
    );
  const video = 'b'.repeat(64) + '.mp4';
  await uploadPath('intake/' + video);
  await db.exec(
    "reset role;update registry.staff set role='photographer';set role authenticated",
  );
  const mine = 'intake/11111111-1111-1111-1111-111111111111/';
  await uploadPath(mine + video);
  await uploadPath(mine + 'a'.repeat(64) + '.jpg');
  await assert.rejects(uploadPath(mine + 'a'.repeat(64) + '.html'));
  await assert.rejects(uploadPath('intake/' + video));
  await assert.rejects(
    uploadPath('intake/22222222-2222-2222-2222-222222222222/' + video),
  );
  assert.equal(
    (await db.query('select * from storage.objects')).rows.length,
    2,
  );
  const own = () => db.query("select * from qs_my_uploads('','',0)");
  assert.equal((await own()).rows.length, 2);
  assert.equal((await photos()).length, 0);
  assert.equal(
    (await db.query("select * from qs_folders('',0)")).rows.length,
    0,
  );
  await assert.rejects(save(2, 'No access'));
  await assert.rejects(review(id, 'accepted'));
  await db.exec(
    'reset role;update registry.staff set active=false;set role authenticated',
  );
  await assert.rejects(read());
  assert.equal((await own()).rows.length, 0);
  await assert.rejects(save(2, 'Denied'));
  assert.equal((await grid()).rows.length, 0);
  assert.equal((await photos()).length, 0);
  assert.equal(
    (await db.query('select * from storage.objects')).rows.length,
    0,
  );
  await db.exec(
    "reset role;update registry.staff set active=true;update auth.sessions set not_after=now()-interval '5 minutes';set role authenticated",
  );
  await assert.rejects(read());
});
