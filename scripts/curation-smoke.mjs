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
  if(path==='/')return r.fulfill({contentType:'text/html',body:'<html lang="en"><link rel="stylesheet" href="/style.css"><div id="curate-root"></div></html>'})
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
   return {data:({qs_folders:folders,qs_curate:[],qs_archive_index:{A:{code:'1'},B:{code:'2'}},qs_folder_images:[{path:'abc.png',status:'accepted',revision:1}]})[n]}
  }}
  curatorial(document.querySelector('#curate-root'),client,async()=>'abc',async x=>x,()=>{})
 })
 const click=t=>page.getByRole('button',{name:t}).first().click()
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
}finally{await browser?.close();rmSync(dir,{recursive:true,force:true})}
