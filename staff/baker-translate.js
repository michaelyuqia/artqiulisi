import {env,pipeline} from './transformers.js'
env.allowRemoteModels=false
env.localModelPath='/voice/models/'
env.backends.onnx.wasm.wasmPaths='/voice/'
env.backends.onnx.wasm.numThreads=1
env.backends.onnx.wasm.proxy=false
self.onmessage=async({data})=>{
 try{
  const translate=await pipeline('translation','Xenova/opus-mt-zh-en',{quantized:true})
  const result=[]
  for(const part of data.match(/[^。！？\n]{1,110}[。！？]?/gu)||[]){
   const [r]=await translate(part,{max_new_tokens:240,num_beams:2})
   if(!r.translation_text?.trim())throw Error()
   result.push(r.translation_text.trim())
  }
  postMessage(result.join(' '))
 }catch{postMessage('')}
}
