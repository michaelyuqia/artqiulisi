import {execFileSync as run} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
assert.equal(process.env.GITHUB_ACTIONS,'true');
const dir=mkdtempSync(join(tmpdir(),'studio-curate-'));
let browser;
try{
 run('npm',['install','--ignore-scripts','--no-audit','--no-fund','playwright-core@1.55.1'],{cwd:dir,timeout:90000})
 const {chromium}=createRequire(join(dir,'package.json'))('playwright-core')
 browser=await chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage()
 page.setDefaultTimeout(6000)
 page.on('pageerror',e=>console.error(e.message))
 page.on('dialog',d=>d.accept())
 await page.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname
  if(path==='/')return r.fulfill({contentType:'text/html',body:'<html lang="en"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/staff.css"><div id="desk"><div id="curate-root"></div></div></html>'})
  if(path==='/staff.css')return r.fulfill({path:'staff/staff.css'})
  if(path==='/style.css')return r.fulfill({path:'public/curation.css'})
  if(/^\/[a-z-]+\.mjs$/.test(path))return r.fulfill({path:'staff'+path,contentType:'text/javascript'})
  return r.abort()
 })
 await page.goto('https://test.invalid/')
 await page.evaluate(async()=>{
  const {curatorial}=await import('/curate.mjs')
  const folders=['A','B'].map(card=>({card,info:{title:card,titleEn:card,year:'2025'}}))
  const blob=await new Promise(r=>document.createElement('canvas').toBlob(r))
  const client={storage:{from:()=>({download:async()=>({data:blob}),upload:async()=>({})})},rpc:async(n,a)=> {
   if(n==='qs_curate'&&a.p.op){window.saved=structuredClone(a.p);return {data:{id:1}}}
   return {data:({qs_folders:folders,qs_curate:[],qs_archive_index:window.ready?{A:{code:'1'},B:{code:'2'}}:{},qs_folder_images:[{path:'abc.png',status:'accepted',revision:1}]})[n]}
  }}
  window.dispose=curatorial(document.querySelector('#curate-root'),client,async()=>'abc',async x=>x,card=>{window.registering=card})
 })
 const click=t=>page.getByRole('button',{name:t}).first().click()
 const first=page.locator('.cu-card').first()
 await first.click()
 assert.equal(await first.locator('strong').evaluate(x=>getComputedStyle(x).color),'rgb(17, 52, 49)')
 await click('Preview draft')
 assert.equal(await page.getByRole('button',{name:/Publish publicly/}).count(),0)
 await click('Return to edit')
 await page.locator('.cu-item .primary').first().click()
 assert.deepEqual(await page.evaluate(()=>[window.saved.op,window.registering]),['save','A'])
 await page.evaluate(async()=>{window.ready=true;await window.dispose.refresh()})
 await page.getByText('Ready for preview and release checks').waitFor()
 console.log('Verified private draft, registration handoff, selection contrast and return')
 await click('Featured works')
 await page.locator('.cu-card').first().click()
 await page.locator('.cu-card').last().click()
 await click('↓')
 await click('Save draft')
 assert.equal(await page.evaluate(()=>window.saved.draft.items[0].card),'B')
 await click('Preview')
 await click('中文 / EN')
 await click('Desktop')
 assert.equal(await page.locator('.compact figure').count(),2)
 await click('Publish publicly')
 await click('Withdraw')
 assert.equal(await page.evaluate(()=>window.saved.op),'withdraw')
 console.log('Verified synthetic curation workflow')
 const room=await browser.newPage({viewport:{width:1280,height:850}})
 const base='https://qiulisistudio.vercel.app'
 await room.goto(base+'/zh/editions/?work=qs-c-008#atelier',{waitUntil:'domcontentloaded'})
 const picture=room.locator('.space-art img')
 await picture.evaluate(i=>i.decode())
 assert.match(await picture.getAttribute('src'),/tiankeng-panel/)
 assert.match(await room.locator('.space-presets strong').innerText(),/240 cm × 120 cm/)
 assert.ok(await room.locator('.space-wall svg').isHidden())
 await room.getByRole('button',{name:'含框',exact:true}).click()
 await picture.evaluate(i=>i.decode())
 assert.match(await picture.getAttribute('src'),/tiankeng-frame/)
 assert.match(await room.locator('.space-presets strong').innerText(),/310 cm × 168 cm/)
 await room.waitForFunction(()=>document.querySelector('.space-art img').style.transform.startsWith('matrix3d'))
 await room.setViewportSize({width:390,height:844})
 await room.getByRole('button',{name:'画芯',exact:true}).click()
 await room.waitForFunction(()=>getComputedStyle(document.querySelector('.space-art img')).clipPath.startsWith('polygon'))
 await room.goto(base+'/works/qs-c-008/',{waitUntil:'domcontentloaded'})
 assert.equal(await room.locator('[data-lot-thumb]').count(),2)
 await room.locator('[data-lot-thumb]').last().click()
 assert.match(await room.locator('[data-lot-image]').getAttribute('href'),/tiankeng-frame/)
 console.log('Verified Tiankeng gallery, unframed relief and frame dimensions on desktop and mobile')
 // Exercise the production sign-in interface without submitting a password or requesting mail.
 const signIn=await browser.newPage()
 const canonical=base+'/studio/'
 const alias='https://artqiulisi.vercel.app'
 await signIn.route(alias+'/**',async route=>{
  const uri=new URL(route.request().url())
  if(uri.pathname.endsWith('config.json'))throw Error('Alias must redirect before loading config')
  const response=await route.fetch({url:base+uri.pathname})
  await route.fulfill({response})
 })
 await signIn.goto(alias+'/studio/?next=ignored#example=ignored',{waitUntil:'commit'})
 await signIn.waitForURL(canonical)
 await signIn.waitForFunction(()=>['password-login','email-login'].every(id=>!document.getElementById(id)?.disabled))
 for(const id of ['password-login','email-login'])assert.ok(await signIn.locator('#'+id).isVisible())
 await signIn.route(canonical+'config.json',route=>route.fulfill({json:{}}),{times:1})
 await signIn.reload()
 await signIn.locator('#notice button').click()
 await signIn.waitForFunction(()=>!document.getElementById('password-login')?.disabled)
 console.log('Verified alias redirect, password and email buttons, and config retry')
}finally{await browser?.close();rmSync(dir,{recursive:true,force:true})}
