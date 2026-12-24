import {measure,frameName} from '../buyer/model.mjs'
const both=(en,zh)=>en+' · '+zh
const add=(p,tag,text='',props={})=>{
 const e=Object.assign(document.createElement(tag),{textContent:text},props)
 p.append(e);return e
}
const btn=(p,text,onclick)=>add(p,'button',text,{type:'button',onclick,className:'ghost'})
const purposes={collector:'Private collector · 私人藏家',commercial:'Commercial project · 商业项目',both:'Both · 两者'}
export const recipientsFor=(data,o)=>data.links.filter(r=>r.id===o.id&&r.version===o.version)
export function linked(p,links){
 const box=add(p,'div','',{className:'bq-links'})
 add(box,'strong','Selected CRM contacts · 指定联系人')
 for(const l of links)add(box,'p',[l.person,l.email||'Unavailable · 已失效',purposes[l.purpose]].filter(Boolean).join(' / '))
 const cfg=links[0]?.settings
 if(cfg?.frames){
  add(box,'small',[cfg.maxCm?measure(cfg.maxCm):'',...cfg.frames.map(f=>frameName(f,both)),'Guidance · 工作室建议'].filter(Boolean).join(' / '))
 }
 add(box,'small','To change recipients or preferences, save a new hidden version. · 如需更换联系人或选项，请保存新版本并重新核准。')
}
export function recipientPicker(parent,o,search,alive,mark){
 const panel=add(parent,'fieldset','',{className:'bq-links'})
 add(panel,'legend','Who may see this version? · 指定可见联系人')
 add(panel,'small','Select verified CRM accounts. Opening is a separate step. · 仅限已验证账户，核准后需另行开放。')
 const input=add(add(panel,'label','Name, email or organization · 姓名、邮箱或机构'),'input','',{type:'search',maxLength:160})
 const status=add(panel,'p','',{role:'status',tabIndex:-1})
 const results=add(panel,'div'),picked=add(panel,'div')
 const selected=new Map()
 let seq=0
 function draw(){
  picked.replaceChildren()
  add(picked,'strong','Selected · 已选择 '+selected.size+' / 50')
  for(const [id,c] of selected){
   const line=add(picked,'div','',{className:'bq-row'})
   const purpose=add(add(line,'label',c.email),'select')
   for(const [v,label] of Object.entries(purposes))purpose.add(new Option(label,v))
   purpose.value=c.purpose;purpose.onchange=()=>{c.purpose=purpose.value;mark()}
   btn(line,'Remove · 移除',()=>{selected.delete(id);mark();draw();results.replaceChildren();input.focus()})
  }
 }
 draw()
 async function find(){
  const q=input.value.trim(),n=++seq
  results.replaceChildren()
  if(!q){input.focus();status.textContent='Enter a name or email · 请输入姓名或邮箱';return}
  status.textContent='Checking… · 正在核对…'
  try{
   const page=await search(q)
   if(n!==seq||!panel.isConnected||!alive())return
   const matches=page.rows.filter(r=>r.current==='collector'&&['registered','approved'].includes(r.state))
   status.textContent=(matches.length?'Select an account · 选择账户':'No eligible account · 无符合条件的账户')+(page.more?' · Refine search · 请缩小搜索范围':'')
   for(const r of matches){
    const pick=btn(results,'+ '+[r.person,r.org,r.email].filter(Boolean).join(' / '),()=>{
     if(selected.size>=50){status.textContent='50 contacts maximum · 最多 50 位联系人';return}
     selected.set(r.id,{contact:r.id,email:r.email,purpose:'collector'})
     mark();draw();pick.disabled=true;picked.querySelectorAll('select')[selected.size-1].focus()
    })
    pick.disabled=selected.has(r.id)
   }
  }catch{if(n===seq)status.textContent='Unable to verify. Search again. · 核对失败，请重新搜索。'}
 }
 input.oninput=()=>{seq++;results.replaceChildren();status.textContent=''}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find()}}
 btn(panel,'Find a contact · 查找联系人',find)
 let max
 const checks=[]
 if(o.tier>1){
  add(panel,'h4','Size & frame studies · 尺寸与画框示意')
  max=add(add(panel,'label','Longest side before framing (cm) · 画芯最长边（厘米）'),'input','',{type:'number',step:'any',placeholder:'Optional · 可选'})
  if(o.tier===3){max.max='200';max.value='200';max.required=true}
  const value=add(panel,'output')
  function refresh(){
   max.setCustomValidity(max.value&&max.valueAsNumber<=0?'Use a positive size · 须大于零':'')
   value.textContent=max.value?measure(max.valueAsNumber):''
  }
  refresh();max.oninput=()=>{mark();refresh()}
  for(const k of ['A','B','C']){
   const box=add(add(panel,'label',frameName(k,both)),'input','',{type:'checkbox',value:k})
   box.onchange=mark;checks.push(box)
  }
  add(panel,'small','Only checked finishes appear. Buyers can always ask for advice. · 仅展示所选示例，买家始终可以咨询工作室。')
 }
 return ()=>{
  if(!selected.size){status.textContent='Select at least one contact · 请至少选择一位联系人';input.focus();return null}
  if(max&&!max.reportValidity())return null
  const settings=max?{frames:checks.filter(x=>x.checked).map(x=>x.value),...(max.value?{maxCm:max.valueAsNumber}:{})}:{}
  return {recipients:[...selected.values()],settings}
 }
}
