// Build-time only. Keep executable files and the speech model on our origin.
import {copyFile,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
const target='dist/voice',root='.voice-build';
await mkdir(target,{recursive:true});
await mkdir(root,{recursive:true});
execFileSync('npm',['install','--prefix',root,'--ignore-scripts','--no-audit','--no-fund','@xenova/transformers@2.17.2'],{stdio:'inherit'});
const pkg=resolve(root,'node_modules/@xenova/transformers');
await copyFile(pkg+'/dist/transformers.min.js',target+'/transformers.js');
const ort=dirname(createRequire(pkg+'/package.json').resolve('onnxruntime-web'));
for(const file of ['ort-wasm-simd.wasm','ort-wasm.wasm'])await copyFile(ort+'/'+file,target+'/'+file);
const base='Xenova/whisper-base',dest=target+'/models/'+base;
await mkdir(dest+'/onnx',{recursive:true});
const assets=['tokenizer.json','tokenizer_config.json','preprocessor_config.json','config.json','generation_config.json','onnx/decoder_model_merged_quantized.onnx','onnx/encoder_model_quantized.onnx'];
await Promise.all(assets.map(async file=>{
 const response=await fetch('https://huggingface.co/'+base+'/resolve/main/'+file,{signal:AbortSignal.timeout(75000)});
 if(!response.ok)throw Error('Could not obtain '+file+' '+response.status);
 const buf=Buffer.from(await response.arrayBuffer());
 if(file.endsWith('json'))JSON.parse(buf.toString());else if(buf.length<1000000)throw Error('Invalid model');
 await writeFile(dest+'/'+file,buf);console.log('Local voice',file,buf.length);
}));
await writeFile(target+'/NOTICE.txt','Transformers.js 2.17.2 (Apache-2.0) https://github.com/huggingface/transformers.js\nONNX Runtime Web (MIT) https://github.com/microsoft/onnxruntime\nWhisper base (MIT) https://huggingface.co/Xenova/whisper-base\n');
await writeFile(target+'/check.html',`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Qiuli Si Studio · 试录</title><link rel="stylesheet" href="/voice/check.css"><main><small>QIULI SI　 /　 STUDIO</small><h1>中文试录 <span>Voice check</span></h1><p>试录只在本机处理，不上传、不入库。请说一句中文，例如「我希望观众留意画面中的蓝色」。</p><p>This test stays on this device. Speak in Mandarin for up to 30 seconds. Use the artwork editor to save a recording.</p><button disabled>开始试录 · Record</button><p role="status">正在加载本机模型… Loading…</p><section hidden><h2>原音 / Audio</h2><audio controls></audio><h2>中文草稿</h2><p id="zh"></p><h2>English draft</h2><p id="en"></p></section><a href="/studio/">工作室 · Studio →</a></main><script type="module" src="/voice/check.js"></script></html>`);
await writeFile(target+'/check.css',`body{background:#f7f6f1;color:#163637;font:16px/1.7 system-ui}main{max-width:620px;margin:7vh auto;padding:24px}h1{font:38px Georgia,serif}h1 span,h2,small{font-size:16px;letter-spacing:.08em}button{background:#163637;color:white;border:0;border-radius:30px;padding:16px 26px;font-size:17px;cursor:pointer}button:disabled{opacity:.6}a{color:#145959}audio{max-width:100%}section{background:white;padding:20px;border-radius:16px;margin-bottom:24px;white-space:pre-wrap}`);
await writeFile(target+'/check.js',`import {processVoice,decodeVoice,reviewDraft} from './local-voice.mjs';
const get=s=>document.querySelector(s),p=get('[role=status]'),btn=get('button'),audio=get('audio');
const ctrl=new AbortController()
let recorder,timer,url
function stop(){if(recorder?.state==='recording')recorder.stop();clearTimeout(timer);recorder?.stream.getTracks().forEach(t=>t.stop())}
addEventListener('pagehide',()=>{stop();ctrl.abort();if(url)URL.revokeObjectURL(url)})
const progress=x=>p.textContent=x.step==='load'?'加载 / Loading '+x.progress+'%':x.step==='zh'?'中文转写 / Transcribing…':'翻译 / Translating…'
btn.onclick=async()=>{
 if(recorder?.state==='recording'){stop();return}
 btn.disabled=true
 let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(ctrl.signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
  recorder=new MediaRecorder(stream)
  const parts=[]
  recorder.ondataavailable=e=>parts.push(e.data)
  recorder.onstop=async()=>{
   stop();btn.disabled=true;btn.textContent='再次试录 · Try again'
   if(ctrl.signal.aborted)return
   try{
    const blob=new Blob(parts,{type:recorder.mimeType})
    if(url)URL.revokeObjectURL(url)
    audio.src=url=URL.createObjectURL(blob)
    get('section').hidden=false
    const result=await processVoice(await decodeVoice(blob),progress,ctrl.signal)
    get('#zh').textContent=result.zh;get('#en').textContent=result.en
    const flags=reviewDraft(result.zh,result.en)
    p.textContent=flags.length?'请回听核对 / Check drafts against audio — '+flags.join('、'):'已生成草稿，请核对原音。 · Check drafts against audio.'
   }catch{p.textContent='未完成，请说清楚一句中文再试。 · Please try a clear Mandarin sentence.'}
   finally{btn.disabled=false}
  }
  recorder.start();timer=setTimeout(stop,30000);btn.disabled=false
  get('#zh').textContent=get('#en').textContent='';get('section').hidden=true
  btn.textContent='停止并整理 · Stop and process';p.textContent='正在试录 · Recording…'
 }catch{stream?.getTracks().forEach(t=>t.stop());p.textContent='请开启麦克风权限 · Allow microphone access';btn.disabled=false}
}
processVoice(null,progress,ctrl.signal).then(()=>{p.textContent='本机语音模型已就绪 · Ready';btn.disabled=false}).catch(()=>p.textContent='无法加载，请刷新 · Reload to retry');`);
