import {seriesOf} from './selection.mjs'
export function combined(chosen,extra){
 return [...new Set([...chosen,...seriesOf({series:extra})])].join('、')
}
export function artworkCategory({f,load,save,active,updated}){
 const node=(tag,text,cls)=>{
  const x=document.createElement(tag)
  if(text)x.textContent=text
  if(cls)x.className=cls
  return x
 }
 const button=text=>{const b=node('button',text,'ghost');b.type='button';return b}
 const wrap=node('div',null,'art-category')
 const trigger=button('文件夹分类 · Folder category'),current=node('span')
 trigger.setAttribute('aria-haspopup','dialog')
 function render(){
  const names=seriesOf(f.info)
  current.className=names.length?'literal':''
  current.textContent=names.length?names.join('、'):'未分系列 · Unassigned'
 }
 render();wrap.append(trigger,current)
 trigger.onclick=async()=>{
  const d=node('dialog',null,'category-picker'),title=node('h3','文件夹分类 · Folder category')
  title.id='category-heading';d.setAttribute('aria-labelledby',title.id)
  const list=node('div',null,'category-list'),status=node('p','正在读取文件夹… · Loading folders…')
  status.setAttribute('role','status')
  const extra=node('input'),label=node('label','新建文件夹 · New folder')
  extra.maxLength=120;extra.placeholder='可用顿号分隔多个名称 · Separate names with commas'
  label.append(extra)
  const cancel=button('取消 · Cancel'),apply=button('保存分类 · Save categories')
  apply.className='primary';apply.disabled=extra.disabled=true
  const buttons=node('div',null,'flow-row');buttons.append(cancel,apply)
  d.append(title,node('strong',f.info.title,'literal'),node('p','可多选，取消勾选即可移出此作品。 · Select multiple folders. Uncheck to remove this work.'),list,label,status,buttons)
  wrap.append(d);d.onclose=()=>{d.remove();if(active())trigger.focus({preventScroll:true})}
  cancel.onclick=()=>d.close()
  d.showModal()
  const original=seriesOf(f.info),chosen=new Set(original)
  function refresh(){
   const result=combined(chosen,extra.value)
   const long=Array.from(result).length>120
   apply.disabled=long||result===original.join('、')
   status.textContent=long?'分类总长度不能超过 120 字 · Maximum 120 characters in total':result?'':'将移出全部文件夹，保留作品 · Remove from all folders and keep the artwork'
  }
  try{
   const folders=await load()
   if(!active()||!d.open)return
   const names=new Set([...original,...folders.flatMap(x=>seriesOf(x.info))])
   for(const name of names){
    const line=node('label'),box=node('input')
    box.type='checkbox';box.checked=chosen.has(name)
    box.onchange=()=>{if(box.checked)chosen.add(name);else chosen.delete(name);refresh()}
    line.append(box,node('span',name,'literal'));list.append(line)
   }
   extra.disabled=false;extra.oninput=refresh;refresh()
   ;(list.querySelector('input')||extra).focus()
  }catch{status.textContent='读取失败，请重新打开 · Reopen to retry';return}
  apply.onclick=async()=>{
   if(!active()||apply.disabled)return
   const series=combined(chosen,extra.value)
   const controls=[...d.querySelectorAll('button,input')]
   controls.forEach(x=>x.disabled=true)
   d.oncancel=e=>e.preventDefault()
   status.textContent='保存中… · Saving…'
   try{
    const rev=await save({p_card:f.card,p_rev:f.rev,p_series:series})
    if(!active())return
    if(rev!==f.rev+1)throw Error()
    f.rev=rev;f.info.series=series;render();d.close();updated()
   }catch{
    d.oncancel=null;cancel.disabled=false
    status.textContent='未确认保存，请重新打开作品核对。 · Save not confirmed. Reopen this artwork to check.'
   }
  }
 }
 return wrap
}
