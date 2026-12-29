import {heifName} from './heif.mjs'
// Keep only one full-resolution decode in flight. Release the worker after each photo.
let tail=Promise.resolve()
export function preview(file,path,active,max=1600){
 if(!heifName(path))return Promise.resolve(file)
 const job=tail.then(()=>{
  if(!active())return file
  return new Promise(resolve=>{
   const worker=new Worker('/studio/heif-worker.js',{type:'module'})
   const finish=result=>{clearTimeout(timer);worker.terminate();resolve(result||file)}
   const timer=setTimeout(()=>finish(null),45000)
   worker.onmessage=e=>finish(e.data)
   worker.onerror=worker.onmessageerror=()=>finish(null)
   worker.postMessage({file,max})
  })
 }).catch(()=>file)
 tail=job.then(()=>{})
 return job
}
