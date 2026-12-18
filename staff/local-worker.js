import {env,pipeline} from './transformers.js';
env.allowRemoteModels=false;
env.localModelPath='/voice/models/';
env.backends.onnx.wasm.wasmPaths='/voice/';
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
let loading;
async function load(){
 return loading??=pipeline('automatic-speech-recognition','Xenova/whisper-base',{
  quantized:true,progress_callback:p=>{
   if(p.status==='progress'&&p.total&&p.file.endsWith('.onnx'))postMessage({progress:Math.floor(p.progress),step:'load'});
  }
 });
}
self.onmessage=async({data})=>{
 try{
  const model=await load();
  if(data.check){postMessage({ready:true});return}
  const options={language:'chinese',chunk_length_s:28,stride_length_s:4,do_sample:false,num_beams:2};
  postMessage({step:'zh'});
  const zh=(await model(data.samples,{...options,task:'transcribe'})).text.trim();
  if(!zh){postMessage({error:'empty'});return}
  if(data.onlyChinese){postMessage({transcript:zh});return}
  postMessage({step:'en',zh});
  const en=(await model(data.samples,{...options,task:'translate'})).text.trim();
  postMessage({result:{transcript:zh,zh,en}});
 }catch{postMessage({error:'model'})}
};
