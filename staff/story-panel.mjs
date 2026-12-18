import {decodeVoice,processVoice,reviewDraft} from './local-voice.mjs'
import {bakerQuestions} from './baker-interview.mjs'

const add=(p,tag,text='',attrs={})=>{
 const n=Object.assign(document.createElement(tag),{textContent:text},attrs)
 p.append(n);return n
}
const btn=(p,text,fn)=>add(p,'button',text,{type:'button',className:'ghost',onclick:fn})
const field=(p,label,value='')=>add(add(p,'label',label),'textarea','',{rows:5,maxLength:12000,value})
const names=['天坑','无极','飞天','世外桃源','力量']
export function storyDesk(client,user){
 const d=document.createElement('details')
 add(d,'summary','贝克之家访谈与审批 · Baker House interviews & review')
 const select=add(d,'select','',{'ariaLabel':'Baker House artwork'})
 names.forEach((name,i)=>select.add(new Option('BH-0'+(i+1)+'  《'+name+'》','BH-0'+(i+1))))
 const list=add(d,'ol')
 bakerQuestions.forEach(q=>add(list,'li',q))
 const body=add(d,'div')
 function start(){body.dataset.card=select.value;body.dataset.edited='';body.replaceChildren();storyPanel(body,client,user,select.value,select)}
 select.onchange=()=>{if(body.dataset.edited==='yes'&&!confirm('放弃未保存的编辑？ Discard unsaved edits?')){select.value=body.dataset.card;return}start()}
 d.ontoggle=()=>{if(d.open&&!body.children.length)start()}
 return d
}
export function storyPanel(panel,client,user,card,select){
 const root=add(panel,'section','',{className:'wide story-panel'})
 const ctrl=new AbortController(),urls=[]
 let recorder,timer,busy=false,dirty=false,seq=0
 const dialog=panel.closest('dialog')
 function stop(){
  clearTimeout(timer)
  if(recorder?.state==='recording')recorder.stop()
  recorder?.stream.getTracks().forEach(t=>t.stop())
 }
 function close(){
  if(dialog&&!dialog.open&&busy)lock(false)
  ctrl.abort();stop();observer.disconnect();urls.forEach(u=>URL.revokeObjectURL(u))
  root.remove()
 }
 const observer=new MutationObserver(()=>{if(!root.isConnected)close()})
 observer.observe(document.body,{childList:true,subtree:true})
 dialog?.addEventListener('close',close,{once:true,signal:ctrl.signal})
 dialog?.addEventListener('cancel',ev=>{if(busy)ev.preventDefault()},{signal:ctrl.signal})
 window.addEventListener('beforeunload',ev=>{if(busy||dirty){ev.preventDefault();ev.returnValue=''}},{signal:ctrl.signal})
 const rpc=async(op,args={})=>{
  if(ctrl.signal.aborted)throw Error("closed")
  const {data,error}=await client.rpc('qs_baker_story',{p:{op,card,...args}})
  if(error)throw error
  return data
 }
 add(root,'strong','访谈录音与留言 · Interview recordings and messages')
 add(root,'p','请先取得录音许可。原音和留言仅内部可见，自动生成的双语稿须由负责人审核。 · Obtain consent. Sources are private. Only the owner can publish the bilingual text.')
 const actions=add(root,'div')
 const talk=btn(actions,'● 录音 · Record',record)
 const upload=add(add(actions,'label','选择语音或文字文件 · Audio or text file'),'input','',{type:'file',accept:'.wav,.mp3,.ogg,.opus,.m4a,.aac,.webm,.weba,.flac,.txt,.md'})
 add(actions,'small','录音或音频每段最多 5 分钟，25 MB。支持 MP3、M4A、WAV、WebM 及 UTF-8 TXT。 · Up to 5 minutes and 25 MB per audio clip. Keep this page open.')
 const pasted=field(actions,'粘贴中文留言 · Paste a Mandarin message')
 pasted.oninput=()=>{dirty=!!pasted.value;if(select)select.disabled=dirty}
 const submit=btn(actions,'整理留言并送审 · Prepare message for review',()=>process(null,pasted.value))
 const status=add(root,'p','',{role:'status'})
 const history=add(root,'div')
 const retry=btn(root,'刷新访谈记录 · Refresh interviews',()=>{if(!dirty||confirm('放弃未保存的修改并刷新？ Discard unsaved changes?')){dirty=!!pasted.value;if(select)select.disabled=dirty;load()}})
 function lock(on){
  busy=on
  for(const x of [upload,pasted,submit,talk,retry])x.disabled=on
  if(select)select.disabled=on||!!pasted.value
  history.inert=on
  if(dialog){
   dialog.querySelector('#dismiss').disabled=on
   dialog.querySelector('[type=submit]').disabled=on
  }
 }
 const say=t=>status.textContent=t
 async function record(){
  if(recorder?.state==='recording'){talk.disabled=true;stop();return}
  if(busy)return
  lock(true)
  let stream
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(ctrl.signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
   const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t))
   const r=recorder=new MediaRecorder(stream,{mimeType,audioBitsPerSecond:64000}),parts=[]
   r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   r.onstop=()=>{
    stop();recorder=null;talk.textContent='● 录音 · Record'
    if(ctrl.signal.aborted)return
    const ext=mimeType.includes('webm')?'webm':mimeType.includes('ogg')?'ogg':'m4a'
    process(new File(parts,'voice.'+ext,{type:mimeType.split(';')[0]}))
   }
   r.start(1000);talk.disabled=false;talk.textContent='■ 停止并送审 · Stop and submit'
   say('录音中，5 分钟后自动停止 · Recording, up to 5 minutes')
   timer=setTimeout(stop,300000)
  }catch{stream?.getTracks().forEach(t=>t.stop());lock(false);say('请允许麦克风访问或选择文件 · Allow microphone access or select a file')}
 }
 upload.onchange=async()=>{
  const file=upload.files[0];upload.value=''
  if(!file)return
  if(/\.(txt|md)$/i.test(file.name)){
   if(file.size>64000)return say('文字过长 · File too long')
   try{await process(null,new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))}
   catch{say('请使用 UTF-8 文本 · Choose UTF-8 text')}
  }else await process(file)
 }
 async function process(file,text=''){
  let raw=text.trim(),zh='',en='',audio=null
  lock(true)
  try{
   if(file){
    const ext=file.name.split('.').pop().toLowerCase().replace(/^weba$/,'webm')
    if(!/^(mp3|m4a|ogg|webm|aac|opus|flac|wav)$/.test(ext)||file.size>25000000||!file.size)return say('请检查音频格式和大小 · Check file type and size')
    say('正在读取录音 · Reading audio…')
    let samples
    try{samples=await decodeVoice(file);if(samples.length>4800000)throw Error()}
    catch{return say('请检查录音是否清晰、可播放，并在 5 分钟内 · Use a playable, audible clip up to 5 minutes')}
    if(ctrl.signal.aborted)return
    audio=user+'/'+card+'/'+crypto.randomUUID()+'.'+ext
    say('正在私密保存原音 · Saving private audio…')
    const {error}=await client.storage.from('baker-voice').upload(audio,file,{upsert:false,contentType:file.type||'application/octet-stream'})
    if(error)throw error
    try{
     const r=await processVoice(samples,x=>say(x.step==='load'?'加载模型 · Loading '+x.progress+'%':x.step==='zh'?'中文转写 · Transcribing…':'英文翻译 · Translating…'),ctrl.signal)
     raw=r.transcript;zh=r.zh;en=r.en
     if(!en)en=await translateMessage(zh,ctrl.signal)
    }catch{}
   }else{
    if(!raw||raw.length>12000)return say('请输入 1–12000 字 · Enter 1–12,000 characters')
    zh=raw
    say('正在本机翻译 · Translating on device…')
    try{en=await translateMessage(raw,ctrl.signal)}catch{}
   }
   if(ctrl.signal.aborted)return
   zh=paragraphs(zh);en=paragraphs(en)
   await rpc('submit',{raw,zh,en,audio})
   if(!file&&text===pasted.value){pasted.value='';dirty=false}
   say(!zh?'原音已送审，请手动补写或重试 · Audio submitted. Transcription unavailable.':!en?'中文已送审，英文需补充 · Chinese submitted. English needs completion.':'双语草稿已送审，未公开 · Bilingual draft saved for approval')
   await load()
  }catch{
   say('未确认送审，请重试 · Submission not confirmed. Retry.')
   if(file&&!ctrl.signal.aborted){
    const u=URL.createObjectURL(file);urls.push(u)
    add(status,'a','保存本地副本 · Download recording',{href:u,download:file.name})
   }
  }finally{if(!ctrl.signal.aborted)lock(false)}
 }
 async function load(){
  const id=++seq
  try{
   const result=await rpc('list')
   if(id!==seq||ctrl.signal.aborted)return
   panel.dataset.edited='';history.replaceChildren()
   const live=result.items.find(x=>x.state==='published')
   add(history,'h4',card+' '+result.title+' · '+result.items.filter(x=>x.state==='pending').length+' 待审核 / pending')
   if(result.owner){
    add(history,'a','查看扫码页面 · QR page',{href:'/baker-story/'+card.toLowerCase()+'/',target:'_blank',rel:'noopener'})
    add(history,'a','　下载二维码 · Download QR',{href:'/qr/'+card.toLowerCase()+'.svg',download:card+'.svg'})
   }
   for(const x of result.items){
    const item=add(history,'details')
    const pending=x.state==='pending',published=x.state==='published'
    add(item,'summary',(pending?'待审核 / Pending':published?'已发布 / Live':'已撤下 / Withdrawn')+' — '+new Date(x.created).toLocaleString())
    if(x.recording)btn(item,'回听原音 · Play source',async ev=>{
     const b=ev.currentTarget;b.disabled=true
     const {data,error}=await client.storage.from('baker-voice').download(x.recording)
     if(error){b.disabled=false;b.textContent='重试 · Retry';return}
     if(ctrl.signal.aborted)return
     const u=URL.createObjectURL(data);urls.push(u)
     b.replaceWith(Object.assign(document.createElement('audio'),{src:u,controls:true}))
    })
    const original=add(item,'details')
    add(original,'summary','原文或转写 · Original message or transcript')
    add(original,'p',x.raw_text,{className:'literal'})
    const z=field(item,'中文 / Chinese',x.live_zh??x.zh)
    const e=field(item,'英文 / English',x.live_en??x.en)
    z.readOnly=e.readOnly=!pending||!result.owner
    const flags=reviewDraft(z.value,e.value)
    if(flags.length)add(item,'small','请核对 / Check '+flags.join('、'))
    if(!result.owner||(!published&&!pending))continue
    if(pending){
     const changed=()=>{dirty=true;panel.dataset.edited='yes'}
     z.oninput=e.oninput=changed
    }
    const msg=add(item,'p','',{role:'status'})
    btn(item,pending?'审核并发布双语文字 · Approve & publish text':'撤下公开文字 · Withdraw',async()=>{
     if(pending&&(!z.value.trim()||!e.value.trim())){msg.textContent='请补全中英文 · Both languages required';return}
     if(!confirm(result.title+' '+card+'\n'+(pending?'确认授权与双语内容，替换当前扫码文字？原音不公开。\nPublish these texts and replace any live version? Audio remains private.':'撤下公开文字？ Withdraw this story?')))return
     lock(true)
     try{await rpc(pending?'publish':'withdraw',{id:x.id,previous:live?.id||null,zh:z.value.trim(),en:e.value.trim(),confirmed:true})
      dirty=!!pasted.value
      say(pending?'已发布 · Published':'已撤下 · Withdrawn');await load()
     }catch{msg.textContent='操作未确认，请刷新核对 · Refresh and verify before retrying'}
     finally{if(!ctrl.signal.aborted)lock(false)}
    })
   }
  }catch{say('读取失败，请刷新访谈记录 · Reload interviews')}
 }
 load()
}
export function paragraphs(text){
 return text.trim().replace(/([。！？]|[.!?](?=\s))\s*/g,(match,end,index)=>end+'\n').split(/\n+/).reduce((groups,line)=>{
  if(!line.trim())return groups
  if(!groups.length||groups.at(-1).length>=95)groups.push(line.trim())
  else groups[groups.length-1]+=(/[。！？]$/.test(groups.at(-1))?'':' ')+line.trim()
  return groups
 },[]).join('\n\n')
}
async function translateMessage(raw,signal){
 if(!globalThis.Translator)return fallback(raw,signal)
 let model
 try{model=await Translator.create({sourceLanguage:'zh',targetLanguage:'en',signal})}catch{return fallback(raw,signal)}
 try{
  const parts=[]
  for(const line of raw.match(/[^。！？\n]{1,300}[。！？]?/gu)||[])parts.push(await model.translate(line,{signal}))
  return parts.join(' ')
 }finally{model.destroy()}
}

function fallback(raw,signal){
 return new Promise((resolve,reject)=>{
  if(signal.aborted)return reject(Error('closed'))
  const w=new Worker('/voice/baker-translate.js',{type:'module'})
  const stop=()=>end('')
  const timeout=setTimeout(stop,300000)
  function end(value){
   signal.removeEventListener('abort',stop);clearTimeout(timeout);w.terminate()
   if(value)resolve(value);else reject(Error('translation'))
  }
  signal.addEventListener('abort',stop,{once:true})
  w.onmessage=e=>end(e.data);w.onerror=stop
  w.postMessage(raw)
 })
}
