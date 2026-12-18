export function reviewDraft(zh,en){
 const terms=[['蓝色|藍色','blue'],['红色|紅色','red'],['白色','white'],['黑色','black'],['绿色|綠色','green'],['黄色|黃色','yellow'],['金色','gold'],['陶瓷','ceramic|porcelain|pottery'],['这幅花|這幅花','check homophone']];
 const flags=terms.filter(([src,dst])=>new RegExp(src).test(zh)&&!new RegExp(dst,'i').test(en)).map(([src])=>zh.match(new RegExp(src))[0]);
 for(const n of zh.match(/\d{4}/g)||[])if(!en.includes(n))flags.push(n);
 return [...new Set(flags)];
}
export function draftSpeech(transcript,translation){
 const zh=formatSpeech(transcript).replace(/(^|[。！？])(?:嗯+|呃+|啊+)[，,、]\s*/g,'$1')
  .replace(/([。！？])(?=这件作品|创作时|创作背景|我希望|希望大家|画面中|作品中)/g,'$1\n\n').trim();
 const en=translation.trim().replace(/\s+/g,' ').replace(/(^|[.!?] )(?:um+|uh+),\s*/gi,'$1')
  .replace(/([.!?]) (?=I hope |When I |In this work |The title )/g,'$1\n\n').trim();
 if(!zh||!en)throw Error('empty');
 return {transcript,zh,en};
}
export function formatSpeech(text){
 return text.trim().replace(/\s+/g,' ').replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1').replace(/([。！？])\s*/g,'$1');
}
export async function decodeVoice(blob){
 const context=new AudioContext();
 try{
  const source=await context.decodeAudioData(await blob.arrayBuffer());
  if(source.duration<0.5||source.duration>310)throw Error('length');
  const offline=new OfflineAudioContext(1,Math.ceil(source.duration*16000),16000);
  const input=offline.createBufferSource();input.buffer=source;input.connect(offline.destination);input.start();
  const pcm=(await offline.startRendering()).getChannelData(0);
  if(!pcm.some(n=>Math.abs(n)>0.003))throw Error('empty');
  return pcm;
 }finally{await context.close()}
}
export function processVoice(samples,progress,signal){
 return new Promise((resolve,reject)=>{
  if(signal.aborted)return reject(Error('closed'));
  const worker=new Worker('/voice/local-worker.js',{type:'module'});
  let chinese=''
  const cancel=()=>finish(null,'closed');
  const timer=setTimeout(()=>finish(null,'timeout'),600000);
  function finish(data,error){
   clearTimeout(timer);signal.removeEventListener('abort',cancel);worker.terminate();
   if(error&&error!=='closed'&&chinese&&!signal.aborted){
    resolve({transcript:chinese,zh:formatSpeech(chinese),en:''});return
   }
   if(error)reject(Error(error));else resolve(data);
  }
  signal.addEventListener('abort',cancel,{once:true});
  worker.onmessageerror=()=>finish(null,'model');
  worker.onerror=()=>finish(null,'model');
  worker.onmessage=({data})=>{
   if(data.zh?.trim())chinese=data.zh.trim()
   if(data.error)return finish(null,data.error);
   if(data.ready)return finish(true);
   if(data.result){
    const {transcript,en}=data.result;
    try{return finish(draftSpeech(transcript,en))}catch{return finish(null,'empty')}
   }
   progress(data);
  };
  if(samples)worker.postMessage({samples},[samples.buffer]);else worker.postMessage({check:true});
 });
}
