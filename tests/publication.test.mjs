import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('public build excludes private records and keeps catalogue routes', t => {
 const dir = mkdtempSync(join(tmpdir(),'studio-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const privateText = {en:'PRIVATE_CANARY',zh:'PRIVATE_CANARY'};
 const draft = {status:'draft',title:privateText};
 const records = {
  series:[{...draft,id:'hidden-series'}],
  works:[{...draft,id:'qs-w-9876',seriesId:'hidden-series',exhibitionId:'baker-house'}],
  derivatives:[{...draft,id:'qs-d-9876',parentId:'qs-c-001',type:'porcelain',priceStatus:'on-request'}]
 };
 for (const [key,rows] of Object.entries(records)) writeFileSync(join(dir,key+'.json'),JSON.stringify(rows));
 const env = {...process.env, CONTENT_DIR:dir, SUPABASE_URL:'', SUPABASE_PUBLISHABLE_KEY:''};
 execFileSync(process.execPath,['src/build.mjs'],{env});
 for (const path of readdirSync('dist',{recursive:true})) {
  const forbidden = /qs-w-000[1-5]|qs-[wd]-9876|PRIVATE_CANARY|hidden-series/i;
  assert.doesNotMatch(path,forbidden);
  if (/\.(html|xml|json|js|svg)$/.test(path)) {
   assert.ok(!forbidden.test(readFileSync(join('dist',path),'utf8')),path);
  }
 }
 for (let i=1;i<=26;i++) {
  const id='qs-c-'+String(i).padStart(3,'0');
  for (const path of ['w/'+id+'/index.html','qr/'+id+'.svg','works/'+id+'/index.html','zh/works/'+id+'/index.html']) {
   assert.ok(existsSync('dist/'+path),path);
  }
 }
});
