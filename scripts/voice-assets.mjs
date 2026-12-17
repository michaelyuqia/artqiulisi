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
const base='Xenova/whisper-tiny',dest=target+'/models/'+base;
await mkdir(dest+'/onnx',{recursive:true});
const assets=['tokenizer.json','tokenizer_config.json','preprocessor_config.json','config.json','generation_config.json','onnx/decoder_model_merged_quantized.onnx','onnx/encoder_model_quantized.onnx'];
await Promise.all(assets.map(async file=>{
 const response=await fetch('https://huggingface.co/'+base+'/resolve/main/'+file,{signal:AbortSignal.timeout(75000)});
 if(!response.ok)throw Error('Could not obtain '+file+' '+response.status);
 const buf=Buffer.from(await response.arrayBuffer());
 if(file.endsWith('json'))JSON.parse(buf.toString());else if(buf.length<1000000)throw Error('Invalid model');
 await writeFile(dest+'/'+file,buf);console.log('Local voice',file,buf.length);
}));
await writeFile(target+'/NOTICE.txt','Transformers.js 2.17.2 (Apache-2.0) https://github.com/huggingface/transformers.js\nONNX Runtime Web (MIT) https://github.com/microsoft/onnxruntime\nWhisper tiny (MIT) https://huggingface.co/Xenova/whisper-tiny\n');
await writeFile(target+'/check.html','<!doctype html><meta charset="utf-8"><title>Qiuli Studio · 本机语音检测</title><p role="status">正在加载本机模型…</p><script type="module" src="/voice/check.js"></script>');
await writeFile(target+'/check.js',`import {processVoice} from './local-voice.mjs';
const p=document.querySelector('p');
processVoice(null,x=>p.textContent='模型加载 '+x.progress+'%',new AbortController().signal).then(()=>p.textContent='本机语音模型已就绪 · Ready').catch(e=>p.textContent='无法加载 · '+e.message);`);
