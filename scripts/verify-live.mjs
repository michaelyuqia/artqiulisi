import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const get = path => fetch('https://qiulisistudio.vercel.app'+path,{signal:AbortSignal.timeout(10000),redirect:'error',cache:'no-store'});
const sha=process.env.GITHUB_SHA;
assert.match(sha,/^[a-f0-9]{40}$/);
for(let i=0;i<24;i++){
 const release=await get('/release.json?check='+sha).then(r=>r.json()).catch(()=>null);
 if(release?.commit===sha)break;
 if(i===23)throw Error('Vercel has not served this revision');
 await wait(5000);
}
const login=await get('/studio/');
assert.equal(login.status,200);
assert.match(login.headers.get('content-security-policy')||'',/frame-ancestors 'none'/);
assert.match(login.headers.get('content-security-policy')||'',/img-src 'self' blob:/);
const html = await login.text();
assert.match(html,/Studio archive/);
assert.match(html,/id="decision"/);
for(const id of ['folder-form','folder-grid','queue','comment'])assert.ok(html.includes('id="'+id+'"'));
assert.match(html,/id="files-search"/);
assert.match(html,/id="player"/);
assert.match(login.headers.get('content-security-policy')||'',/media-src 'self' blob:/);
for(const route of ['/','/zh/'])assert.ok((await (await get(route)).text()).includes('class="staff-login" href="https://qiulisistudio.vercel.app/studio/"'));
const config=await (await get('/studio/config.json')).json();
assert.equal(config.url,'https://ltinelrzizomqzlycgaq.supabase.co');
assert.ok(config.key?.startsWith('sb_publishable_'));
for(const route of ['/','/zh/','/studio/app.js','/works/qs-c-001/','/qr/qs-c-001.svg'])assert.equal((await get(route)).status,200,route);
console.log('Verified production revision, studio sign-in, catalogue, QR and bilingual entry points.');

for(const path of ['/voice/check/','/voice/check.js','/voice/local-worker.js','/voice/local-voice.mjs'])assert.equal((await get(path)).status,200,path);
if(process.env.GITHUB_EVENT_PATH){
 const {readFileSync}=await import('node:fs');
 const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 if(event.head_commit?.message?.includes("[test-curation]"))await import("./curation-smoke.mjs");
 if(event.head_commit?.message?.includes('[test-voice]'))await import('./voice-smoke.mjs');
}
