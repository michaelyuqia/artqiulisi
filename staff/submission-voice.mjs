import {measuredAxes} from './speech-fields.mjs'
import {processVoice,decodeVoice,formatSpeech,reviewDraft} from './local-voice.mjs'
import {reviewText,organizeNotes,corrections,languageReview,speechWarnings} from './organize-notes.mjs'
export const audioFile=path=>/\.(mp3|m4a|wav|ogg|opus|weba)$/i.test(path)
const node=(p,tag,text='',css='')=>{const e=document.createElement(tag);e.className=css;e.textContent=text;p.append(e);return e}
const action=(p,label,fn)=>{const b=node(p,'button',label,'ghost');b.type='button';b.onclick=fn;return b}
export function submissionVoice({form,names,changed,editable,loading,fetchAudio,archive}){
 const control=key=>archive?archive[key]:form.querySelector('#speech-'+key)
 const status=control('status'),results=control('results'),cancel=control('cancel')
 let current,controller,links=[],generation=0
 const fields=form.elements
 function busy(on){
  form.setAttribute('aria-busy',String(on))
  cancel.hidden=!on;organizeButton.disabled=on;source.readOnly=on
  for(const b of form.querySelectorAll('#memo,#materials,#submit-intake,.speech-run'))b.disabled=on||loading()
 }
 function stop(){
  generation++;controller?.abort();controller=null;busy(false)
 }
 function clear(){
  stop();current=null;status.textContent='';results.replaceChildren();source.value='';source.oninput=null
  links.forEach(u=>URL.revokeObjectURL(u));links=[]
  form.querySelectorAll('.speech-fill').forEach(x=>x.classList.remove('speech-fill'))
 }
 if(cancel)cancel.onclick=()=>{stop();current=null;status.textContent='Stopped. You can retry from the audio below. · 已停止，可从下方录音重新转写。'}
 function show(text,signal,voice=true){
  const panel=node(results,'div','','speech-paper')
  const raw=source
  raw.value=reviewText(text)
  const original=node(panel,'details','','source-record')
  node(original,'summary',voice?'Original transcript · 原始转写':'Original notes · 原始文字')
  node(original,'p',text,'literal')
  const labels={title:'Title · 作品名',description:'Description · 作品说明',...names}
  const review=node(panel,'div','','review-area')
  const notices=node(review,'div','','word-checks')
  const origin=node(review,'small')
  const rows=node(review,'div','','review-fields')
  const footer=node(review,'div','','review-action')
  let pass=0,undoList=[],choices=[],version,model
  const note=node(footer,'div');note.setAttribute('role','status')
  const overwrite=(field)=>field.value.trim()&&!(field.name==='title'&&field.value.startsWith('Untitled · 待命名'))
  const undo=action(footer,'Undo autofill · 撤销本次填写',()=>{
   if(!editable())return
   for(const {field,old,value} of undoList)if(field.value===value){
    field.value=old;field.classList.remove('speech-fill')
   }
   changed();undoList=[];undo.hidden=true;organize()
  })
  undo.hidden=true
  const apply=action(footer,'Autofill from provided information · 根据所提供的信息自动填写',()=>{
   if(!editable()||raw.value!==version||loading())return
   const selected=choices.filter(x=>x.tick.checked&&x.edit.value.trim()&&x.field.value!==x.edit.value.trim())
   if(!selected.length){note.textContent='Select a suggestion first · 请先勾选要填写的建议';return}
   if(selected.some(x=>x.key==='titleEn'&&!/^[a-zA-Z][a-zA-Z0-9 ’&:,.'-]*$/.test(x.edit.value.trim()))){note.textContent='Check the English title · 请核对英文名';return}
   if(selected.some(x=>x.unit&&(x.unit!==fields.unit.value||!/^\d{1,7}(?:\.\d{1,4})?$/.test(x.edit.value.trim())||+x.edit.value<0.0001||+x.edit.value>9999999))){
    note.textContent='请检查尺寸数值和单位。更改单位后，请重新整理。';return
   }
   const conflicts=selected.filter(x=>overwrite(x.field))
   if(conflicts.length&&!confirm('替换以下已有内容？ / Replace existing values?\n'+conflicts.map(x=>labels[x.key]+' — '+x.field.value.slice(0,70)+' → '+x.edit.value.trim().slice(0,70)).join('\n')))return
   undoList=[]
   for(const {field,edit,tick} of selected){
    const value=edit.value.trim()
    undoList.push({field,old:field.value,value})
    field.value=value;field.classList.add('speech-fill');tick.checked=false
   }
   changed();undo.hidden=false
   note.textContent='Filled '+selected.length+' fields. Review before submitting. · 已填入 '+selected.length+' 项，请核对后提交。'
   status.textContent=archive?'Review and save details below · 已填入表单，请核对后点击下方「保存资料」':'Applied to private draft · 已填入私有草稿'
   update()
  })
  apply.className='apply-speech'
  function update(){
   const count=choices.filter(c=>c.tick.checked&&c.edit.value.trim()).length
   apply.disabled=!count||raw.value!==version
   apply.hidden=!editable()
   apply.textContent='Autofill from provided information ('+count+') · 根据所提供的信息自动填写（'+count+'）'
  }
  function add({key,value,quote,review,unit}){
   const field=fields.namedItem(key)
   if(!field||!value||(field.maxLength>=0&&value.length>field.maxLength)||choices.some(x=>x.key===key))return
   const card=node(rows,'div','','claim-row')
   card.dataset.key=key
   const label=node(card,'label')
   const tick=node(label,'input');tick.type='checkbox'
   tick.checked=!!editable()&&!review&&!overwrite(field)
   tick.disabled=!editable()
   tick.onchange=update
   node(label,'strong',labels[key]+(unit?' ('+unit+')':''))
   if(overwrite(field))node(card,'small',field.value===value?'Matches current value · 与现有内容一致':'Existing value kept unless selected · 默认保留已有内容')
   else if(review)node(card,'small','Check inference before selecting · 推断建议，请核对后勾选')
   const edit=node(card,['description','descriptionEn','context'].includes(key)?'textarea':'input')
   edit.setAttribute('aria-label',labels[key]);if(field.maxLength>=0)edit.maxLength=field.maxLength
   if(edit.tagName==='TEXTAREA')edit.rows=key==='description'?4:2
   edit.value=value;edit.readOnly=!editable()
   edit.oninput=()=>{tick.checked=!!edit.value.trim();update()}
   if(quote){
    const proof=node(card,'details')
    node(proof,'summary','Source · 查看依据')
    node(proof,'p',quote,'literal')
   }
   choices.push({key,field,edit,tick,unit})
   update()
   return card
  }
  function correction({from,to}){
   if(!editable()||notices.querySelectorAll('button').length>=10)return
   const b=action(notices,'“'+from+'” → “'+to+'”',()=>{
    if(raw.value!==version)return
    raw.value=raw.value.replaceAll(from,to)
    organize()
   })
   b.classList.add('literal')
  }
  function organize(){
   const n=++pass;version=raw.value
   const source=version.trim()
   model?.abort();model=new AbortController()
   notices.replaceChildren();rows.replaceChildren();note.textContent='';choices=[]
   const changes=corrections(source)
   if(changes.length)node(notices,'small','Click a correction to apply it to the review copy. · 如有错词，点击建议修正校对稿，或在上方直接修改。')
   changes.forEach(correction)
   const warnings=speechWarnings(source)
   for(const warning of warnings)node(notices,'p',warning).setAttribute('role','status')
   const items=organizeNotes(source)
   if(archive&&!warnings.length)items.push(...measuredAxes(source,fields.unit.value))
   const mismatches=items.filter(x=>{
    const field=fields.namedItem(x.key)
    return ['year','title','maker','medium','specs','series','signature','reference'].includes(x.key)&&field&&overwrite(field)&&
     field.value.trim().replace(/[《》]/g,'')!==x.value
   })
   if(mismatches.length){
    const alert=node(notices,'p','Existing information differs. Review the description too. · 口述与档案不一致，请同时核对作品说明。')
    alert.setAttribute('role','status')
    for(const {key,value} of mismatches)node(notices,'small',fields.namedItem(key).value+' ≠ '+value,'literal')
   }
   for(const item of items)add(warnings.length||corrections(item.value).length||mismatches.length&&item.key==='description'?{...item,review:true}:item)
   if(archive?.translation){
    const en=add({key:'descriptionEn',value:archive.translation,review:true,quote:archive.original})
    if(en){
     node(en,'small','Translated from original audio. Check against any Chinese edits. · 英文来自原音，请对照校对后的中文修改。')
     const flags=reviewDraft(source,archive.translation)
     if(flags.length)node(en,'strong','请回听核对 / Check — '+flags.join('、'),'literal')
    }
   }
   if(!warnings.length&&!items.some(x=>x.key==='description')&&source){
    node(rows,'p','Add a visual detail, a material or the story behind the work to draft a description. · 请补充画面细节、材质或创作缘由，再整理作品说明。')
   }
   update()
   if(warnings.length){origin.textContent='请修改上方校对稿，再点「整理信息」。';return}
   origin.textContent='Checking for additional suggestions on this device… · 正在检查本机能否进一步润色…'
   const local=model
   const timer=setTimeout(()=>local.abort(),35000)
   languageReview(source,local.signal).then(r=>{
    if(n!==pass||signal.aborted||!panel.isConnected||version!==raw.value)return
    origin.textContent=r?'Review the draft and select fields below. · 请核对下方说明并勾选字段。':'Basic editing available. Local language model unavailable. · 已用基础规则整理，本机语言模型暂不可用。'
    if(!r||undoList.length)return
    r.edits.filter(x=>!changes.some(y=>x.from===y.from)).forEach(correction)
    for(const item of r.extra)add(item)
    const d=choices.find(x=>x.key==='description')
    if(r.description&&d&&r.description!==d.edit.value){
     const box=node(d.edit.parentElement,'div','','polished')
     node(box,'small','On-device AI alternative · 本机 AI 润色建议')
     node(box,'p',r.description,'literal')
     if(editable())action(box,'Use this wording · 换用此稿',()=>{
      d.edit.value=r.description;d.tick.checked=!overwrite(d.field);update()
     })
    }else if(r.description&&!d)add({key:'description',value:r.description,quote:source,review:true})
   }).finally(()=>clearTimeout(timer))
  }
  signal.addEventListener('abort',()=>{pass++;model?.abort()},{once:true})
  raw.oninput=()=>{
   pass++;model?.abort();apply.disabled=true;review.hidden=true
   status.textContent='Source changed. Organize again to refresh. · 校对稿已修改，请重新整理。'
  }
  if(editable())action(footer,'Review fields → · 查看填写结果 →',()=>(archive?fields.description:form.querySelector('#intake-fields')).scrollIntoView({block:'center'}))
  organize()
  return en=>{
   const box=node(panel,'details','','speech-en')
   node(box,'summary','English translation of original audio · 原音英文参考稿')
   const translated=node(box,'textarea');translated.rows=4;translated.value=en;translated.setAttribute('aria-label','English draft')
   const flags=reviewDraft(text,en)
   if(flags.length)node(box,'p','请回听核对 / Please check — '+flags.join('、'),'literal')
   if(editable())action(box,'Append to description · 追加到作品说明',()=>{
    const f=fields.description,v=translated.value.trim()
    if(!editable()||!v||f.value.includes(v))return
    const both=[f.value,v].filter(Boolean).join('\n\n')
    if(both.length>f.maxLength){status.textContent='Notes too long · 作品说明过长，请先精简';return}
    f.value=both;changed()
   })
  }
 }
 const source=control('source')
 const organizeButton=control('organize')
 function typed(value){
  if(!editable()||loading()||current||!value.trim()){status.textContent='Add notes first · 请先输入文字或录音';return}
  controller?.abort();controller=new AbortController()
  const previous=results.querySelector('.speech-paper')
  const initial=previous?.querySelector('.source-record'),english=previous?.querySelector('.speech-en')
  previous?.remove()
  show(value,controller.signal,!!archive?.original)
  if(initial)results.querySelector('.source-record').replaceWith(initial)
  if(english)results.querySelector('.speech-paper').append(english)
  status.textContent='Review before autofill · 请先核对，再自动填写'
 }
 organizeButton.onclick=()=>typed(source.value)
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
    status.textContent=p.step==='load'?'Loading model '+p.progress+'% · 加载模型文件 '+p.progress+'%':p.step==='zh'?'Transcribing Mandarin… · 正在转写中文…':'Review suggestions while translation runs… · 建议已生成，正在翻译英文…'
   },signal)
   if(!active())return
   translate??=show(formatSpeech(draft.transcript),signal)
   if(!draft.en){status.textContent='中文已保留，可核对并填表。英文翻译未完成。';return}
   translate(draft.en)
   status.textContent=editable()?'Review suggestions before autofill · 已整理，请确认建议后自动填写。':'Transcript ready. Read only. · 转写完成，仅查看。'
  }catch(e){
   if(!active())return
   status.textContent=translate?'Mandarin ready. English unavailable. · 中文已转写，英文未完成。':
    e.message==='length'?'Use 1–310 seconds of audio. · 请选择 1 至 310 秒的录音。':
    e.message==='empty'?'No clear speech. Try recording closer. · 未听清，请靠近麦克风重录。':
    /model|timeout/.test(e.message)?'Model unavailable. Check network and retry. · 模型加载或处理失败，请检查网络后重试。':
    'Could not read audio. Retry in Chrome or Safari. · 原音读取或解码失败，请用 Chrome 或 Safari 重试。'
  }finally{if(active()){current=null;busy(false)}}
 }
 return {run,clear,typed,dispose:()=>controller?.abort(),running:()=>!!current}
}


// The archive and intake use the same review cards. Archive changes stay in
// the editor until an administrator explicitly saves the work.
export function archiveReview(container,form,result,signal){
 const names={height:'高 · Height',width:'宽 · Width',depth:'厚 · Depth',titleEn:'English title · 英文名',year:'Year · 创作年份',series:'Series · 系列',
  medium:'Material · 材质',specs:'Specifications · 规格说明',descriptionEn:'English description · 英文说明'}
 const label=node(container,'label','Review copy · 校对稿')
 const source=node(label,'textarea')
 source.rows=4;source.maxLength=6000
 source.placeholder='输入口述或文字资料，核对后再填写 · Type or paste notes here'
 const organize=action(container,'Organize information · 整理信息与作品说明',()=>{})
 const status=node(container,'p');status.setAttribute('role','status')
 const results=node(container,'div','','archive-review')
 const ui=submissionVoice({form,names,editable:()=>!signal.aborted&&container.isConnected,
  loading:()=>false,changed:()=>form.elements.series?.dispatchEvent(new Event('input')),archive:{source,organize,status,results,original:result?.transcript,translation:result?.en}})
 signal.addEventListener('abort',ui.dispose,{once:true})
 if(result?.transcript)ui.typed(result.transcript)
 else source.value=form.elements.description.value
}
