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
await writeFile(target+'/check.html',`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Qiuli Si Studio · 试录</title><link rel="stylesheet" href="/voice/check.css"><main><small>QIULI SI　 /　 STUDIO</small><h1>中文试录 <span>Voice check</span></h1><p>试录只在本机处理，不上传、不入库。请说一句中文，例如「我希望观众留意画面中的蓝色」。</p><p>This test stays on this device. Speak in Mandarin for up to 30 seconds. Use the artwork editor to save a recording.</p><button disabled>开始试录 · Record</button><p><label>或选择本机录音 · Try a saved recording<br><input type="file" accept="audio/*,.m4a,.weba" disabled></label><br><small>最长 5 分钟，最多 25 MB · Up to 5 minutes, 25 MB</small></p><p role="status">正在加载本机模型… Loading…</p><section hidden><h2>原音 / Audio</h2><audio controls></audio><h2>中文草稿</h2><p id="zh"></p><h2>English draft</h2><p id="en"></p></section><a href="/studio/">工作室 · Studio →</a></main><script type="module" src="/voice/check.js"></script></html>`);
await writeFile(target+'/check.css',`body{background:#f7f6f1;color:#163637;font:16px/1.7 system-ui}main{max-width:620px;margin:7vh auto;padding:24px}h1{font:38px Georgia,serif}h1 span,h2,small{font-size:16px;letter-spacing:.08em}button{background:#163637;color:white;border:0;border-radius:30px;padding:16px 26px;font-size:17px;cursor:pointer}button:disabled{opacity:.6}a{color:#145959}audio{max-width:100%}section{background:white;padding:20px;border-radius:16px;margin-bottom:24px;white-space:pre-wrap}`);
await writeFile(target+'/check.js',`import {processVoice,decodeVoice,reviewDraft} from './local-voice.mjs';
const get=s=>document.querySelector(s),p=get('[role=status]'),btn=get('button'),audio=get('audio');
const ctrl=new AbortController()
let recorder,timer,url
function stop(){if(recorder?.state==='recording')recorder.stop();clearTimeout(timer);recorder?.stream.getTracks().forEach(t=>t.stop())}
addEventListener('pagehide',()=>{stop();ctrl.abort();if(url)URL.revokeObjectURL(url)})
const progress=x=>p.textContent=x.step==='load'?'加载 / Loading '+x.progress+'%':x.step==='zh'?'中文转写 / Transcribing…':'翻译 / Translating…'
const file=get('input')
function busy(value){btn.disabled=file.disabled=value}
function clear(){
 get('#zh').textContent=get('#en').textContent=''
 get('section').hidden=true
 audio.pause();audio.removeAttribute('src')
 if(url)URL.revokeObjectURL(url)
 url=null
}
async function analyze(blob){
 busy(true);clear()
 try{
  if(blob.size>25000000)throw Error('size')
  p.textContent='正在读取录音 · Reading audio…'
  const pcm=await decodeVoice(blob)
  if(pcm.length>4800000)throw Error('length')
  if(ctrl.signal.aborted)return
  audio.src=url=URL.createObjectURL(blob)
  get('section').hidden=false
  const result=await processVoice(pcm,progress,ctrl.signal)
  get('#zh').textContent=result.zh
  get('#en').textContent=result.en||'英文未完成，请核对中文。 · Translation unavailable. Review the Chinese draft.'
  const flags=reviewDraft(result.zh,result.en)
  p.textContent=flags.length?'请回听核对 / Check drafts against audio — '+flags.join('、'):'已生成草稿，请核对原音。 · Check drafts against audio.'
 }catch(e){
  const errors={size:'文件过大 · Choose a file under 25 MB',length:'录音时长应为 0.5 秒至 5 分钟 · Use 0.5 seconds to 5 minutes',empty:'未识别到语音 · No clear speech detected',model:'模型加载失败 · Check your connection and try again',timeout:'处理超时 · Try a shorter clip'}
  p.textContent=errors[e.message]||'无法读取录音，请尝试其他格式 · Try a different audio format'
 }finally{busy(false)}
}
file.onchange=()=>{const clip=file.files[0];file.value='';if(clip)analyze(clip)}
btn.onclick=async()=>{
 if(recorder?.state==='recording'){btn.disabled=true;stop();return}
 busy(true)
 let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(ctrl.signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
  recorder=new MediaRecorder(stream)
  const parts=[]
  recorder.ondataavailable=e=>parts.push(e.data)
  recorder.onstop=()=>{
   stop();btn.textContent='再次试录 · Try again'
   if(!ctrl.signal.aborted)analyze(new Blob(parts,{type:recorder.mimeType}))
  }
  recorder.start();timer=setTimeout(()=>{btn.disabled=true;stop()},30000);btn.disabled=false
  clear()
  btn.textContent='停止并整理 · Stop and process';p.textContent='正在试录 · Recording…'
 }catch{stream?.getTracks().forEach(t=>t.stop());p.textContent='请开启麦克风权限或选择本机录音 · Allow microphone access or choose a recording';busy(false)}
}
processVoice(null,progress,ctrl.signal).then(()=>{p.textContent='本机语音模型已就绪 · Ready';busy(false)}).catch(()=>{p.textContent='模型未就绪，试录时会重试 · Model unavailable. Record or choose audio to retry.';busy(false)});`);

await copyFile('staff/baker-translate.js',target+'/baker-translate.js')
const translator='Xenova/opus-mt-zh-en'
const local=target+'/models/'+translator
await mkdir(local+'/onnx',{recursive:true})
try{
 await Promise.all(['config.json','tokenizer.json','tokenizer_config.json','onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx'].map(async f=>{
  const r=await fetch('https://huggingface.co/'+translator+'/resolve/main/'+f,{signal:AbortSignal.timeout(60000)})
  if(!r.ok)throw Error(f+' '+r.status)
  const buf=Buffer.from(await r.arrayBuffer())
  if(f.endsWith('json'))JSON.parse(buf.toString())
  await writeFile(local+'/'+f,buf)
 }))
 console.log('Baker translator ready')
}catch(err){console.warn('Browser translation only:',err.message)}
await writeFile(target+'/NOTICE.txt','OPUS-MT zh-en, Helsinki-NLP, ONNX conversion by Xenova https://huggingface.co/Xenova/opus-mt-zh-en\n',{flag:'a'})
