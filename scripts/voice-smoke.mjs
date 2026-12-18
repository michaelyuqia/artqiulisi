// Opt-in production smoke test on a disposable GitHub runner. Synthetic audio only.
import {execFileSync as run} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
assert.equal(process.env.GITHUB_ACTIONS,'true');
const dir=mkdtempSync(join(tmpdir(),'studio-voice-'));
let browser;
try{
 const wave=join(dir,'test.wav');
 const exec=(bin,args,opts={})=>run(bin,args,{cwd:dir,timeout:90000,...opts});
 exec('npm',['install','--ignore-scripts','--no-audit','--no-fund','playwright-core@1.55.1']);
 const {chromium}=createRequire(join(dir,'package.json'))('playwright-core');
 const sample='我希望大家看到这幅画里的蓝色。';
 try{
  exec('python3',['-m','venv','venv']);
  exec('venv/bin/pip',['install','--quiet','piper-tts==1.3.0']);
  exec('venv/bin/python',['-m','piper.download_voices','zh_CN-huayan-medium']);
  exec('venv/bin/python',['-m','piper','-m','zh_CN-huayan-medium.onnx','-f',wave,'--',sample]);
 }catch{
  console.log('Using espeak-ng fallback');
  exec('sudo',['apt-get','update','-qq']);
  exec('sudo',['apt-get','install','-y','espeak-ng']);
  exec('espeak-ng',['-v','cmn','-s','135','-w',wave,sample]);
 }
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wave+'%noloop']});
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log('Page',e.message.slice(0,140)));
 page.on('response',r=>{if(!r.ok())console.log('Resource',r.status(),new URL(r.url()).pathname)});
 const pageURL='https://qiulisistudio.vercel.app/voice/check/';
 await page.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===new URL(pageURL).origin&&u.pathname.startsWith('/voice/')&&route.request().method()==='GET'?route.continue():route.abort()});
 await page.goto(pageURL);
 await page.getByText(/Ready/).waitFor({timeout:75000});
 console.log('Model ready');
 await page.locator('button').click();
 await page.getByText(/Recording…/).waitFor({timeout:10000});
 await page.waitForTimeout(5600);
 await page.locator('button').click();
 await page.getByText(/Check drafts|未完成/).waitFor({timeout:90000});
 const zh=await page.locator('#zh').innerText(),en=await page.locator('#en').innerText();
 console.log('Mandarin test',sample,'=>',zh,'/',en);
 assert.match(zh,/蓝|藍/);assert.match(en,/blue/i);
 // Run the real submission UI with an isolated in-memory backend and the deployed model.
 const {readFileSync}=await import('node:fs')
 const {build}=await import('esbuild')
 const fake=`
 el('entry').hidden=true;el('desk').hidden=el('submissions').hidden=false
 memberId='runner';admin=true
 const objects=new Map(),records=new Map()
 let record={id:'test',author:memberId,rev:0,details:{},files:[]}
 client={storage:{from:bucket=>({
   async upload(path,file){objects.set(path,file);record.files.push({bucket,path,label:file.name,size:file.size});return {}},
   async download(path){return {data:objects.get(path)}}
 })},async rpc(n,args){
   if(n==='qs_inbox'&&!args.p_action)return {data:[]}
   if(n!=='qs_inbox'||!['save','get'].includes(args.p_action))throw Error('Unexpected write')
   if(args.p_action==='save'){
    if(!args.p_id&&args.p_data.reference?.match(/^\\d{6}$/)){
     const id='group-'+args.p_data.reference
     if(records.has(id))throw Error('duplicate')
     record={id,author:memberId,rev:0,details:{},files:[]}
     records.set(id,record)
    }
    record.details=args.p_data;record.rev++
   }else if(records.has(args.p_id))record=records.get(args.p_id)
   return {data:structuredClone(record)}
 }}
 window.checkDraft=()=>record
 window.batchStats=()=>[records.size,[...records.values()].filter(d=>d.details.reference===d.details.description&&d.files.length===1&&d.files[0].label.startsWith(d.details.reference)).length]
 window.openSaved=()=>compose('test')
 window.openWork=()=>editFolder({card:'TEST-01',info:{title:'已核对标题',year:'2015',series:'星空'}})
 compose()
 `
 const bundled=await build({stdin:{contents:readFileSync('staff/app.js','utf8').replace(/boot\(\);\s*$/,fake),resolveDir:join(process.cwd(),'staff')},bundle:true,write:false,platform:'browser'})
 const ui=await browser.newPage({locale:'zh-CN'})
 ui.on('pageerror',e=>console.log('UI error',e.message.slice(0,160)))
 const csp=JSON.parse(readFileSync('vercel.json','utf8')).headers.find(x=>x.source==='/studio/').headers.find(x=>x.key==='Content-Security-Policy').value
 await ui.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!==new URL(pageURL).origin||r.request().method()!=='GET')return r.abort()
  if(u.pathname.startsWith('/voice/'))return r.continue()
  if(u.pathname==='/studio/')return r.fulfill({path:'staff/index.html',contentType:'text/html',headers:{'content-security-policy':csp}})
  if(u.pathname==='/studio/app.js')return r.fulfill({contentType:'text/javascript',body:bundled.outputFiles[0].text})
  if(u.pathname==='/studio/staff.css')return r.fulfill({path:'staff/staff.css'})
  return r.abort()
 })
 await ui.goto(new URL('/studio/',pageURL).href)
 await ui.locator('#intake [name=year]').fill('2017')
 await ui.locator('#memo').click()
 await ui.locator('#memo.recording').waitFor()
 await ui.waitForTimeout(5500)
 await ui.locator('#memo').click()
 const finish=async()=>{
  await ui.waitForFunction(()=>document.querySelector('#intake').getAttribute('aria-busy')==='false'&&document.querySelector('.speech-paper details'),null,{timeout:90000}).catch(async e=>{console.log('Speech status',await ui.locator('#speech-status').innerText());throw e})
 }
 await finish()
 const field=name=>ui.locator('#intake [name='+name+']')
 assert.equal(await field('description').inputValue(),'')
 assert.match(await ui.locator('#speech-source').inputValue(),/蓝/)
 assert.match(await ui.locator('#speech-results .speech-en textarea').inputValue(),/blue/i)
 await ui.locator('.apply-speech').click()
 assert.match(await field('description').inputValue(),/蓝/)
 assert.match(await field('context').inputValue(),/蓝/)
 await ui.waitForFunction(()=>window.checkDraft().details.description)
 console.log('New memo transcribed and saved',await ui.locator('#intake [name=context]').inputValue())
 await ui.evaluate(()=>window.openSaved())
 await ui.locator('.speech-run').click()
 await finish()
 assert.equal(await ui.locator('#intake [name=year]').inputValue(),'2017')
 assert.equal(await ui.evaluate(()=>window.checkDraft().files.length),1)
 console.log('Verified saved memo transcription and existing field protection')
 await ui.locator('#speech-source').fill('这个作品是斯秋莉的作品然后年是2019年我创造这部作品因为我喜欢它这是我的艺术家')
 await ui.locator('#speech-organize').click()
 await ui.locator('.word-checks button').first().click()
 assert.equal(await ui.locator('.claim-row[data-key=maker] input:not([type=checkbox])').inputValue(),'司秋利')
 assert.equal(await ui.locator('.claim-row[data-key=title],.claim-row[data-key=titleEn]').count(),0)
 await ui.locator('.apply-speech').click()
 assert.equal(await field('maker').inputValue(),'司秋利')
 assert.equal(await field('year').inputValue(),'2017')
 await ui.locator('.review-action button').first().click()
 assert.equal(await field('maker').inputValue(),'')
 await ui.locator('#show-inbox').click()
 await ui.locator('#batch-intake summary').first().click()
 const samples=Array.from({length:100},(_,i)=>String(i+1).padStart(6,'0')).flatMap(id=>[
  {name:id+'.txt',mimeType:'text/plain',buffer:Buffer.from(id)},
  {name:id+'.pdf',mimeType:'application/pdf',buffer:Buffer.from('mock'+id)}
 ])
 await ui.locator('#batch-root input[type=file]:not([webkitdirectory])').setInputFiles(samples)
 assert.equal(await ui.locator('.batch-item').count(),100)
 await ui.locator('.batch-bar button').nth(2).click()
 await ui.waitForFunction(()=>window.batchStats()[1]===100)
 assert.deepEqual(await ui.evaluate(()=>window.batchStats()),[100,100])
 await ui.locator('.batch-item button').nth(79).click()
 await ui.locator('#intake').waitFor()
 assert.equal(await field('reference').inputValue(),'000080')
 assert.equal(await field('description').inputValue(),'000080')
 console.log('Verified corrections, undo, 100 private drafts with 200 simulated files, and opening draft 80')
 await ui.locator('#show-inbox').click()
 // Test the queue with ten distinct synthetic Mandarin clips, one at a time on a single device.
 const terms=['蓝色','红色','绿色','白色','黑色','黄色','金色','线条','细节','光影']
 const clips=terms.map((term,i)=>{
  const path=join(dir,'0001'+String(i+1).padStart(2,'0')+'.wav')
  const sentence='我希望大家看到这幅画里的'+term+'。'
  try{exec('venv/bin/python',['-m','piper','-m','zh_CN-huayan-medium.onnx','-f',path,'--',sentence])}
  catch{exec('espeak-ng',['-v','cmn','-s','135','-w',path,sentence])}
  return path
 })
 ui.once('dialog',d=>d.accept())
 await ui.locator('#batch-root input[type=file]:not([webkitdirectory])').setInputFiles(clips)
 assert.equal(await ui.locator('.batch-item').count(),10)
 await ui.locator('.batch-bar button').nth(2).click()
 await ui.locator('.batch-item button').last().waitFor({timeout:210000})
 let matches=0
 const outputs=new Set()
 for(let i=0;i<10;i++){
  await ui.locator('.batch-item button').nth(i).click()
  await ui.locator('#intake').waitFor()
  const copy=await ui.locator('#speech-source').inputValue()
  assert.ok(copy.trim())
  outputs.add(copy)
  if(copy.includes(terms[i]))matches++
  assert.equal(await field('reference').inputValue(),String(101+i).padStart(6,'0'))
  assert.equal(await field('description').inputValue(),'')
  await ui.locator('#show-inbox').click()
 }
 console.log('Verified batch Mandarin transcription, 10 clips, exact target words:',matches,'distinct transcripts:',outputs.size)
 assert.ok(outputs.size>=2)
 await ui.evaluate(()=>window.openWork())
 const tools=ui.locator('#voice-tools')
 await tools.locator('summary').filter({hasText:/整理文字资料|Organize typed notes/}).click()
 await tools.locator('textarea').first().fill('这件作品叫风，创作于二〇一八年，材质是陶瓷。我希望观众留意蓝色的釉。')
 await tools.locator('button').filter({hasText:/整理信息与作品说明|Organize information/}).click()
 await tools.locator('.apply-speech').click()
 assert.equal(await ui.locator('#folder-form [name=title]').inputValue(),'已核对标题')
 assert.equal(await ui.locator('#folder-form [name=year]').inputValue(),'2015')
 assert.equal(await ui.locator('#folder-form [name=medium]').inputValue(),'陶瓷')
 assert.equal(await ui.locator('#folder-form [name=description]').inputValue(),'')
 console.log('Verified archive editor review and existing work protection')
}finally{await browser?.close();rmSync(dir,{recursive:true,force:true})}
