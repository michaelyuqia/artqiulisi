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
}finally{await browser?.close();rmSync(dir,{recursive:true,force:true})}
