import {decodeVoice,formatSpeech} from './local-voice.mjs'
import {audioFile} from './submission-voice.mjs'
const docs=/^(heic|heif|glb|pdf|mp3|m4a|wav|ogg|opus|weba)$/
const media=/^(jpg|jpeg|webp|tif|tiff|png|mp4|mov|webm)$/
const extension=f=>f.name.split('.').pop().toLowerCase()
export function groupUploads(files){
 const groups=new Map(),invalid=[]
 for(const file of files){
  const ext=extension(file),path=file.webkitRelativePath||file.name
  if(path.split('/').some(x=>x.startsWith('.')||x==='__MACOSX'))continue
  if(!file.size||file.size>50000000||(!docs.test(ext)&&!media.test(ext)&&ext!=='txt')||ext==='txt'&&file.size>24000){invalid.push(path);continue}
  const folders=path.split('/').slice(1,-1)
  const id=file.name.match(/^([a-z]{1,8}-\d{2,8}|\d{6})(?=[ _.-]|正面|背面|反面|签名)/i)?.[1]?.toUpperCase()
  const key=folders.length?'dir/'+folders[0]:id?'ref/'+id:'file/'+path
  if(!groups.has(key))groups.set(key,{group:key,label:folders[0]||id||file.name,files:[],status:'pending',paths:new Set()})
  groups.get(key).files.push(file)
 }
 return {items:[...groups.values()],invalid}
}
export async function saveGroup(item,{rpc,client,user,hash,active}){
 const check=()=>{if(!active())throw Error('closed')}
 check()
 const text=[]
 for(const file of item.files.filter(f=>extension(f)==='txt')){
  const value=(await file.text()).trim()
  if(!value||value.includes('\uFFFD'))throw Error('UTF-8')
  text.push(value)
 }
 const description=text.join('\n\n')
 if(description.length>4000)throw Error('4000')
 check()
 if(!item.id){
  const draft=await rpc({p_action:'save',p_data:{title:'Untitled · 待命名 / '+item.label.slice(0,125),reference:item.label.slice(0,160),description}})
  if(!draft?.id)throw Error('draft')
  item.id=draft.id
 }
 check()
 const saved=await rpc({p_action:'get',p_id:item.id})
 if(saved.author!==user||saved.card)throw Error('locked')
 const known=new Set(saved.files.map(f=>f.path))
 for(const f of item.files){
  check()
  const ext=extension(f)
  if(ext==='txt')continue
  const path=['intake',user,item.id,(await hash(f))+'.'+ext].join('/')
  check()
  item.paths.add(path)
  if(known.has(path))continue
  const shot=/(正面|[-_ ]front[.])/i.test(f.name)?'front':/(背面|反面|[-_ ]back[.])/i.test(f.name)?'back':/(签名|[-_ ]signature[.])/i.test(f.name)?'signature':'other'
  const {error}=await client.storage.from(docs.test(ext)?'studio-docs':'archive-private').upload(path,f,{upsert:false,metadata:{original_name:f.name.slice(0,255),shot,credit:'',card:'My uploads'}})
  if(error&&String(error.statusCode)!=='409')throw Error('upload')
  known.add(path)
 }
 check()
 const result=await rpc({p_action:'get',p_id:item.id})
 check()
 if([...item.paths].some(path=>!result.files.some(f=>f.path===path)))throw Error('verify')
 item.text=description
 return result
}
// Only one recording is decoded at a time. Keep model weights warm for the batch.
function transcriber(signal){
 let worker
 const close=()=>{worker?.terminate();worker=null}
 signal.addEventListener('abort',close,{once:true})
 return {close,async read(file){
  const samples=await decodeVoice(file)
  if(signal.aborted)throw Error('closed')
  worker??=new Worker('/voice/local-worker.js',{type:'module'})
  return new Promise((resolve,reject)=>{
   const fail=()=>{clearTimeout(timer);close();signal.removeEventListener('abort',fail);reject(Error('audio'))}
   const timer=setTimeout(fail,600000)
   signal.addEventListener('abort',fail,{once:true})
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(data.error)return fail()
    if(!data.transcript)return
    clearTimeout(timer);signal.removeEventListener('abort',fail);resolve(formatSpeech(data.transcript))
   }
   worker.postMessage({samples,onlyChinese:true},[samples.buffer])
  })
 }}
}
export function batchIntake(root,access){
 let rows=[],current,busy=false,paused=false
 const cn=()=>document.documentElement.lang.startsWith('zh')
 const t=(a,b)=>cn()?a:b
 const add=(p,tag,text='')=>{const e=document.createElement(tag);e.textContent=text;p.append(e);return e}
 const btn=(p,text,fn)=>{const b=add(p,'button',text);b.type='button';b.onclick=fn;return b}
 const bar=add(root,'div');bar.className='batch-bar'
 const input=folder=>{
  const f=add(bar,'input');f.type='file';f.multiple=true;f.hidden=true
  if(folder)f.setAttribute('webkitdirectory','')
  f.onchange=()=>{if(!busy)prepare([...f.files]);f.value=''}
  return btn(bar,folder?'选择总文件夹 · Choose parent folder':'选择多个文件 · Choose files',()=>f.click())
 }
 const folder=input(true),files=input(false)
 const go=btn(bar,'开始保存草稿 · Save private drafts',run)
 const pause=btn(bar,'暂停 · Pause',()=>{paused=true;pause.disabled=true;pause.textContent=t('完成当前件后暂停','Pausing after current work')})
 const status=add(root,'p');status.setAttribute('role','status')
 const list=add(root,'div');list.className='batch-list'
 function controls(){
  folder.disabled=files.disabled=busy
  pause.hidden=!busy;pause.disabled=paused
  go.hidden=busy||!rows.some(x=>x.use.checked&&(x.status!=='done'||x.waiting))
  go.textContent=rows.some(x=>x.id)?t('继续 / 重试未完成项','Resume / retry unfinished'):t('确认分组并保存私有草稿','Confirm groups and save drafts')
  for(const row of rows){row.use.disabled=busy||!!row.id;row.open.disabled=busy;row.open.hidden=row.status!=='done'}
 }
 function summary(){
  const selected=rows.filter(x=>x.use.checked),total=selected.length
  const count=selected.filter(x=>x.status==='done').length,failed=selected.filter(x=>x.status==='failed').length
  const bytes=selected.flatMap(x=>x.files).reduce((n,f)=>n+f.size,0)
  status.textContent=count+' / '+total+t(' 件已保存',' saved')+'  ·  '+(bytes/1e6).toFixed(1)+' MB'+(failed?' · '+failed+t(' 件失败',' failed'):'')+(busy?t('　请保持页面打开','　Keep this tab open'):'')
 }
 function reset(){
  current?.abort();current=null;rows=[];busy=paused=false;list.replaceChildren();status.textContent='';controls()
 }
 function prepare(chosen){
  if(!chosen.length)return
  if(rows.length&&!confirm(t('替换本页队列？已保存的草稿保留，未采用的转写需重新生成。','Replace this queue? Saved drafts remain. Unapplied transcripts will need reprocessing.')))return
  reset()
  const {items,invalid}=groupUploads(chosen)
  if(invalid.length)add(list,'p',t('无法上传，请核对：','Skipped files — ')+invalid.join(' / ')).className='literal'
  if(!items.length||items.length>100){status.textContent=items.length+t(' 组。请每次选择 1 至 100 件作品。',' groups. Choose 1–100 works at a time.');return}
  rows=items
  for(const row of rows){
   const line=add(list,'div');line.className='batch-item'
   row.use=add(line,'input');row.use.type='checkbox';row.use.checked=true;row.use.setAttribute('aria-label',row.label)
   row.use.onchange=()=>{summary();controls()}
   const d=add(line,'details')
   add(d,'summary',row.label+'  ·  '+row.files.length).className='literal'
   for(const f of row.files)add(d,'small',f.name).className='literal'
   row.note=add(line,'small',t('待确认','Pending'))
   row.open=btn(line,t('核对','Review'),async()=>{
    if(!busy&&row.id)await access().review(row)
   })
  }
  summary();controls()
 }
 async function run(){
  if(busy||!rows.length)return
  const deps=access()
  if(!deps.allowed())return
  current=new AbortController()
  const signal=current.signal,asr=transcriber(signal)
  paused=false;busy=true;pause.textContent=t('暂停','Pause');controls()
  try{
   for(const row of rows){
    if(signal.aborted||paused)break
    if(!row.use.checked||row.status==='done')continue
    row.note.textContent=t('正在保存','Saving')
    try{
     await saveGroup(row,{...deps,active:()=>!signal.aborted&&deps.allowed()})
     if(signal.aborted)return
     row.status='done'
     const audio=row.files.filter(f=>audioFile(f.name))
     row.note.textContent=t('草稿已存','Saved')
     if(audio.length>1)row.note.textContent=t('已存，逐条转写','Saved, review audio separately')
     if(audio.length===1){
      row.waiting=audio[0]
      row.note.textContent=t('已存，等待转写','Saved, queued for transcription')
     }
    }catch(e){
     row.status='failed'
     row.note.textContent=['4000','UTF-8'].includes(e.message)?t('请检查文本编码或长度','Check text encoding or length'):t('保存失败，可重试','Save failed, retry')
    }
    if(!signal.aborted)summary()
   }
   // Back up all originals before starting the slower local transcription pass.
   for(const row of rows){
    if(signal.aborted||paused||!deps.allowed())break
    if(row.waiting){
      row.note.textContent=t('本机转写中','Transcribing')
      try{row.transcript=await asr.read(row.waiting);row.note.textContent=t('已转写，待核对','Transcribed')}
      catch{row.note.textContent=t('原音已存，打开重试','Saved, retry transcription')}
      row.waiting=null
    }
   }
  }finally{
   asr.close()
   if(!signal.aborted){busy=false;controls();summary();deps.refresh()}
  }
 }
 controls()
 return {reset,busy:()=>busy}
}
