import {processVoice,decodeVoice,formatSpeech,reviewDraft} from './local-voice.mjs'
import {speechFields,localClaims} from './speech-fields.mjs'
export const audioFile=path=>/\.(mp3|m4a|wav|ogg|opus|weba)$/i.test(path)
const node=(p,tag,text='',css='')=>{const e=document.createElement(tag);e.className=css;e.textContent=text;p.append(e);return e}
const action=(p,label,fn)=>{const b=node(p,'button',label,'ghost');b.type='button';b.onclick=fn;return b}
export function submissionVoice({form,names,changed,editable,loading,fetchAudio}){
 const status=form.querySelector('#speech-status'),results=form.querySelector('#speech-results'),cancel=form.querySelector('#speech-cancel')
 let current,controller,links=[],generation=0
 const fields=form.elements
 function busy(on){
  form.setAttribute('aria-busy',String(on))
  cancel.hidden=!on
  for(const b of form.querySelectorAll('#memo,#materials,#submit-intake,.speech-run'))b.disabled=on||loading()
 }
 function stop(){
  generation++;controller?.abort();controller=null;busy(false)
 }
 function clear(){
  stop();current=null;status.textContent='';results.replaceChildren()
  links.forEach(u=>URL.revokeObjectURL(u));links=[]
  form.querySelectorAll('.speech-fill').forEach(x=>x.classList.remove('speech-fill'))
 }
 cancel.onclick=()=>{stop();current=null;status.textContent='Stopped. You can retry from the audio below. · 已停止，可从下方录音重新转写。'}
 function show(text,signal){
  results.replaceChildren()
  const panel=node(results,'div','','speech-paper')
  node(panel,'strong','Mandarin transcript · 中文转写')
  const raw=node(panel,'textarea');raw.rows=4;raw.value=text;raw.setAttribute('aria-label','中文转写 / Transcript')
  const rows=node(panel,'div','','speech-rows')
  const labels={title:'Title · 作品名',description:'Notes · 作品说明',...names}
  function populate({key,value,quote,review},auto){
   const field=fields.namedItem(key)
   if(!field||!value||value.length>field.maxLength)return
   const row=node(rows,'div','','speech-fact')
   const label=node(row,'div');node(label,'small',labels[key]);node(label,'strong',value,'literal')
   if(quote!==value)node(label,'small','“'+quote+'”','literal')
   const controls=node(row,'div')
   const before=field.value
   const empty=!before.trim()||(key==='title'&&before==='Untitled · 待命名')
   function use(){
    if(!editable())return
    if(field.value.trim()&&field.value!==value&&!(key==='title'&&field.value==='Untitled · 待命名')&&!confirm('替换该字段的现有内容？ / Replace this field?'))return
    const previous=field.value
    field.value=value;changed();field.classList.add('speech-fill')
    controls.replaceChildren();node(controls,'small','Filled · 已填入')
    action(controls,'Undo · 撤销',()=>{
     if(field.value===value&&editable()){field.value=previous;field.classList.remove('speech-fill');changed()}
     row.remove()
    })
   }
   if(!editable()){node(controls,'small','Read only · 只读');return}
   if(before===value){node(controls,'small','Matches · 一致');return}
   if(empty&&auto&&!review){use();return}
   action(controls,empty?'Use · 采用':'Review change · 核对替换',use)
   action(controls,'Skip · 忽略',()=>row.remove())
  }
  let pass=0
  function organize(auto){
   const n=++pass,source=raw.value.trim()
   rows.replaceChildren()
   if(!source)return
   const claims=speechFields(source)
   for(const item of claims)populate(item,auto)
   populate({key:'description',value:source,quote:source},auto)
   if(!claims.length)node(rows,'small','No clear fields yet. Add labels to the transcript and try again. · 未识别到明确字段，可补上“作品名、创作年份、材质”等再整理。')
   localClaims(source,signal).then(extra=>{
    if(n!==pass||signal.aborted||raw.value.trim()!==source)return
    for(const item of extra)if(!claims.some(c=>c.key===item.key))populate(item,false)
   })
  }
  action(panel,'Review edited transcript · 按修改后的转写重新提取',()=>organize(false))
  action(panel,'View details → · 查看作品资料 →',()=>form.querySelector('#intake-fields').scrollIntoView({block:'center'}))
  organize(true)
  return en=>{
   const box=node(panel,'details')
   node(box,'summary','English draft · 英文参考稿')
   const translated=node(box,'textarea');translated.rows=4;translated.value=en;translated.setAttribute('aria-label','English draft')
   const flags=reviewDraft(text,en)
   if(flags.length)node(box,'p','请回听核对 / Please check — '+flags.join('、'),'literal')
   if(editable())action(box,'Append to notes · 追加到作品说明',()=>{
    const f=fields.description,v=translated.value.trim()
    if(!editable()||!v||f.value.includes(v))return
    const both=[f.value,v].filter(Boolean).join('\n\n')
    if(both.length>f.maxLength){status.textContent='Notes too long · 作品说明过长，请先精简';return}
    f.value=both;changed()
   })
  }
 }
 async function run(f,blob){
  if(current||loading())return
  clear();current=f.path
  const id=generation
  controller=new AbortController()
  const {signal}=controller
  const active=()=>id===generation&&!signal.aborted
  busy(true)
  let translate
  try{
   status.textContent='Reading saved audio… · 正在读取原音…'
   const data=blob||await fetchAudio(f)
   if(!active())return
   node(results,'p',f.label||'Voice memo','literal')
   const audio=node(results,'audio');audio.controls=true;audio.src=URL.createObjectURL(data);links.push(audio.src)
   status.textContent='Preparing audio… · 正在处理录音…'
   const samples=await decodeVoice(data)
   if(!active())return
   status.textContent='Preparing local AI. First use takes longer. · 正在准备本机模型，首次加载较慢。'
   const draft=await processVoice(samples,p=>{
    if(!active())return
    if(p.zh&&!translate)translate=show(formatSpeech(p.zh),signal)
    status.textContent=p.step==='load'?'Loading model '+p.progress+'% · 加载模型文件 '+p.progress+'%':p.step==='zh'?'Transcribing Mandarin… · 正在转写中文…':'Review the highlighted fields. Translating… · 请核对高亮字段，正在翻译英文…'
   },signal)
   if(!active())return
   translate??=show(formatSpeech(draft.transcript),signal)
   translate(draft.en)
   status.textContent=editable()?'Check the highlighted fields before submitting. · 已整理，请核对高亮字段后提交。':'Transcript ready. Read only. · 转写完成，仅查看。'
  }catch(e){
   if(!active())return
   status.textContent=translate?'Mandarin ready. English unavailable. · 中文已转写，英文未完成。':
    e.message==='length'?'Use 1–310 seconds of audio. · 请选择 1 至 310 秒的录音。':
    e.message==='empty'?'No clear speech. Try recording closer. · 未听清，请靠近麦克风重录。':
    /model|timeout/.test(e.message)?'Model unavailable. Check network and retry. · 模型加载或处理失败，请检查网络后重试。':
    'Could not read audio. Retry in Chrome or Safari. · 原音读取或解码失败，请用 Chrome 或 Safari 重试。'
  }finally{if(active()){current=null;busy(false)}}
 }
 return {run,clear,running:()=>!!current}
}
