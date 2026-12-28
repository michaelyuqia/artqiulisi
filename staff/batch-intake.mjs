import {trashed} from './draft-trash.mjs'
import {decodeVoice,formatSpeech} from './local-voice.mjs'
import {audioFile} from './submission-voice.mjs'
const docs=/^(heic|heif|glb|pdf|mp3|m4a|wav|ogg|opus|weba)$/
const media=/^(jpg|jpeg|webp|tif|tiff|png|mp4|mov|webm)$/
const extension=f=>f.name.split('.').pop().toLowerCase()
const shots={
 signature:['签名',/签名|落款|印章|signature|seal/i],
 detail:['细节',/细节|局部|detail|close[-_ ]?up/i],
 condition:['品相',/品相|破损|损伤|condition|damage/i],
 scale:['比例',/比例|标尺|scale/i],
 installation:['展陈',/展陈|安装|布展|installation/i],
 back:['背面',/背面|反面|背部|(?:^|[-_ ])(?:back|rear)(?=[-_. 0-9]|$)/i],
 side:['侧面',/侧面|侧拍|(?:^|[-_ ])side(?=[-_. 0-9]|$)/i],
 front:['正面',/正面|(?:^|[-_ ])front(?=[-_. 0-9]|$)/i],
 other:['其他',/$^/]
}
export function classify(name){
 return Object.keys(shots).find(k=>shots[k][1].test(name))||'other'
}

// Use only the current member's visible objects. No signed URLs or original downloads.
export async function visibleHashes({client,rpc,allowed},includeDocs){
 const known=new Map()
 function remember(file,source){
  const key=file.path?.split('/').pop().match(/^([a-f0-9]{64})\./i)?.[1]
  if(key)known.set(key.toLowerCase(),source||file.original_name||file.label||'✓')
 }
 for(const method of ['qs_folder_images','qs_my_uploads']){
  for(let offset=0;;offset+=40){
   if(!allowed())throw Error('closed')
   const {data,error}=await client.rpc(method,{p_query:'',p_status:'',p_offset:offset,...(method==='qs_folder_images'?{p_card:null}:{})})
   if(error||!Array.isArray(data))throw Error('archive')
   for(const f of data)remember(f,f.card)
   if(data.length<=40)break
  }
 }
 if(includeDocs)for(let offset=0;;offset+=30){
  if(!allowed())throw Error('closed')
  const page=await rpc({p_offset:offset})
  for(const draft of page){
   if(!allowed())throw Error('closed')
   const entry=await rpc({p_action:'get',p_id:draft.id})
   for(const f of entry.files)remember(f,draft.title)
  }
  if(page.length<30)break
 }
 return known
}
export function selectUnique(rows,known){
 const used=new Map(known)
 let skipped=0
 for(const row of [...rows].sort((a,b)=>Number(!!b.id)-Number(!!a.id))){
  row.files=[]
  for(const part of row.parts){
   part.match=part.digest&&used.get(part.digest)
   if(!row.use.checked)continue
   if(part.match){skipped++;continue}
   row.files.push(part.file)
   if(part.digest)used.set(part.digest,row.label+' / '+part.file.name)
  }
 }
 return skipped
}
export function groupUploads(files){
 const groups=new Map(),invalid=[]
 for(const file of files){
  const ext=extension(file),path=file.webkitRelativePath||file.name
  if(path.split('/').some(x=>x.startsWith('.')||x==='__MACOSX'))continue
  if(!file.size||file.size>50000000||(!docs.test(ext)&&!media.test(ext)&&ext!=='txt')||ext==='txt'&&file.size>24000){invalid.push(path);continue}
  const folders=path.split('/').slice(1,-1)
  const id=file.name.match(/^([a-z]{1,8}-\d{2,8}|\d{6})(?=[ _.-]|正面|背面|反面|签名|侧面|局部|细节|品相|比例|展陈|落款)/i)?.[1]?.toUpperCase()
  let key=folders.length?'dir/'+folders[0]:id?'ref/'+id:'file/'+path
  if(!folders.length&&!id&&groups.has(key))key+='/'+groups.size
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
 if(saved.author!==user||saved.card||trashed(saved))throw Error('locked')
 const known=new Set(saved.files.map(f=>f.path))
 for(const f of item.files){
  check()
  const ext=extension(f)
  if(ext==='txt')continue
  const part=item.parts?.find(p=>p.file===f)
  const digest=part?.digest||await hash(f)
  const path=['intake',user,item.id,digest+'.'+ext].join('/')
  check()
  item.paths.add(path)
  const bucket=client.storage.from(docs.test(ext)?'studio-docs':'archive-private')
  if(!known.has(path)){
   const shot=part?.select?.value||classify(f.name)
   const {error}=await bucket.upload(path,f,{upsert:false,metadata:{original_name:f.name.slice(0,255),shot,credit:'',card:'My uploads'}})
   if(error&&String(error.statusCode??error.status)!=='409'&&error.error!=='Duplicate')throw Error('upload')
  }
  // An object name alone cannot confirm a successful retry.
  check()
  const {data,error}=await bucket.download(path,{}, {cache:'no-store'})
  check()
  if(error||!data)throw Error('verify')
  if(data.size!==f.size||await hash(data)!==digest)throw Error('checksum')
  check()
  known.add(path)
 }
 check()
 const result=await rpc({p_action:'get',p_id:item.id})
 check()
 if(result.author!==user||result.card||trashed(result))throw Error('locked')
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
 let known,skipped=0,checking=false,rows=[],current,busy=false,paused=false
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
 add(root,'p','按文件内容查重，重复项自动跳过。展开分组可修改照片类别。TXT 仅作说明。 · Exact copies are skipped. Expand a group to edit photo categories. TXT is used as notes.')
 const folder=input(true),files=input(false)
 const go=btn(bar,'开始保存草稿 · Save private drafts',run)
 const pause=btn(bar,'暂停 · Pause',()=>{paused=true;pause.disabled=true;pause.textContent=t('完成当前件后暂停','Pausing after current work')})
 const status=add(root,'p');status.setAttribute('role','status')
 const list=add(root,'div');list.className='batch-list'
 function controls(){
  folder.disabled=files.disabled=busy
  pause.hidden=checking||!busy;pause.disabled=paused
  go.hidden=busy||!known||!rows.some(x=>x.files.length&&x.use.checked&&(x.status!=='done'||x.waiting))
  go.textContent=rows.some(x=>x.id)?t('继续 / 重试未完成项','Resume / retry unfinished'):t('确认分组并保存私有草稿','Confirm groups and save drafts')
  for(const row of rows){row.use.disabled=busy||!!row.id;for(const p of row.parts)if(p.select)p.select.disabled=busy||!!row.id||!!p.match||!row.use.checked;row.open.disabled=busy;row.open.hidden=row.status!=='done'}
 }
 function summary(){
  const selected=rows.filter(x=>x.use.checked&&x.files.length),total=selected.length
  const count=selected.filter(x=>x.status==='done').length,failed=selected.filter(x=>x.status==='failed').length
  const bytes=selected.flatMap(x=>x.files).reduce((n,f)=>n+f.size,0)
  status.textContent=skipped+t(' 份重复已跳过 · ',' duplicates skipped · ')+count+' / '+total+t(' 件已保存',' saved')+'  ·  '+(bytes/1e6).toFixed(1)+' MB'+(failed?' · '+failed+t(' 件失败',' failed'):'')+(busy?t('　请保持页面打开','　Keep this tab open'):'')
 }
 function reset(){
  known=null;checking=false;skipped=0;current?.abort();current=null;rows=[];busy=paused=false;list.replaceChildren();status.textContent='';controls()
 }
 function update(){
  skipped=selectUnique(rows,known)
  for(const row of rows){
   for(const p of row.parts)p.info.textContent=p.match&&row.use.checked?t('重复，跳过 · ','Duplicate, skipped · ')+p.match:''
   if(!row.id)row.note.textContent=!row.use.checked?'—':row.files.length?row.files.length+t(' 份待保存',' ready'):t('全部重复','All duplicates')
  }
  summary();controls()
 }
 async function prepare(chosen){
  if(!chosen.length)return
  if(rows.length&&!confirm(t('替换本页队列？已保存的草稿保留，未采用的转写需重新生成。','Replace this queue? Saved drafts remain. Unapplied transcripts will need reprocessing.')))return
  reset()
  const {items,invalid}=groupUploads(chosen)
  if(invalid.length)add(list,'p',t('无法上传，请核对：','Skipped files — ')+invalid.join(' / ')).className='literal'
  if(!items.length||items.length>100){status.textContent=items.length+t(' 组。请每次选择 1 至 100 件作品。',' groups. Choose 1–100 works at a time.');return}
  rows=items
  const deps=access(),token=current=new AbortController()
  const allowed=()=>!token.signal.aborted&&deps.allowed()
  checking=busy=true
  for(const row of rows){
   const line=add(list,'div');line.className='batch-item'
   row.use=add(line,'input');row.use.type='checkbox';row.use.checked=true;row.use.setAttribute('aria-label',row.label)
   row.use.onchange=update
   const d=add(line,'details')
   add(d,'summary',row.label+'  ·  '+row.files.length).className='literal'
   row.parts=row.files.map(file=>{
    const line=add(d,'div')
    add(line,'small',file.name).className='literal'
    let select
    if(/^(jpg|jpeg|png|webp|tiff?|heic|heif)$/.test(extension(file))){
     select=add(line,'select');select.setAttribute('aria-label',file.name)
     for(const [key,[zh]] of Object.entries(shots))add(select,'option',t(zh,key)).value=key
     select.value=classify(file.name)
    }else add(line,'small',extension(file).toUpperCase())
    return {file,select,info:add(line,'small')}
   })
   row.note=add(line,'small',t('待确认','Pending'))
   row.open=btn(line,t('核对','Review'),async()=>{
    if(!busy&&row.id)await access().review(row)
   })
  }
  controls()
  status.textContent=t('正在检查可见档案…','Checking visible records…')
  try{
   const parts=rows.flatMap(r=>r.parts)
   const index=await visibleHashes({...deps,allowed},parts.some(p=>docs.test(extension(p.file))))
   let n=0
   for(const p of parts){
    if(!allowed())throw Error('closed')
    status.textContent=t('内容查重 ','Checking duplicates ')+(++n)+' / '+parts.length
    if(extension(p.file)!=='txt')p.digest=await deps.hash(p.file)
   }
   if(!allowed())throw Error('closed')
   known=index;checking=busy=false;update()
  }catch{
   if(token.signal.aborted)return
   reset();status.textContent=t('查重未完成，请重新选择。尚未上传。','Check failed. Select files again. Nothing uploaded.')
  }
 }
 async function run(){
  if(busy||!known||!rows.length)return
  const deps=access()
  if(!deps.allowed())return
  current=new AbortController()
  const signal=current.signal,asr=transcriber(signal)
  paused=false;busy=true;pause.textContent=t('暂停','Pause');controls()
  try{
   for(const row of rows){
    if(signal.aborted||paused)break
    if(!row.files.length||!row.use.checked||row.status==='done')continue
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
     row.note.textContent=e.message==='checksum'?t('文件校验失败，原文件未覆盖，请检查后新建草稿','Checksum failed. No overwrite. Check the file and create a new draft.'):['4000','UTF-8'].includes(e.message)?t('请检查文本编码或长度','Check text encoding or length'):t('保存失败，可重试','Save failed, retry')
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
 return {reset,busy:()=>busy,forget(id){
  for(const row of rows.filter(x=>x.id===id))row.use.closest('.batch-item').remove()
  rows=rows.filter(x=>x.id!==id)
  if(known&&!busy)update()
 }}
}
