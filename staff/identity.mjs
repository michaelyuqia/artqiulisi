import {initials} from './archive-id.mjs'
import {seriesOf} from './selection.mjs'

export async function identities(client,active){
 const records=new Map()
 for(let offset=0;active();offset+=40){
  const {data,error}=await client.rpc('qs_works',{p_query:'',p_kind:'',p_offset:offset})
  if(error||!Array.isArray(data))throw Error('registry')
  for(const w of data)if(['O','D'].includes(w.kind))records.set(w.code,w)
  if(data.length<=40)return records
 }
 throw Error('closed')
}
export function candidates(series){
 const names=seriesOf({series})
 return names.map(name=>{
  const letters=initials(name)
  const prefix=/^[A-Z]{2,16}$/.test(letters)?'QS-'+letters:''
  return {name,prefix,collision:names.filter(x=>initials(x)===letters).length>1}
 })
}
export function checkIdentity(op,prefix,target,records){
 if(op==='revise')return ''
 if(['O','D'].includes(op)&&!/^QS-[A-Z]{2,16}$/.test(prefix))return '请输入 QS- 加 2 至 16 个英文字母。'
 if(op==='D'&&records.get(target)?.kind!=='O')return '衍生设计须关联已登记原作，请重新核对原作编号。'
 if(op==='link'&&!records.has(target))return '请选择已有原作或设计编号。'
 return ''
}

// Search only the private records already loaded for this review.
const compact=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[\s《》·‐‑–—-]+/gu,'')
export function findWorks(records,op,query){
 const terms=query.trim().split(/\s+/).map(compact).filter(Boolean)
 const result=[]
 for(const w of records.values()){
  if(w.kind!=='O' && !(op==='link'&&w.kind==='D'))continue
  const fields=[w.code,w.series,w.title_zh,w.title_en].map(compact)
  if(terms.every(term=>fields.some(f=>f.includes(term))))result.push(w)
 }
 const key=compact(query)
 return key?result.sort((a,b)=>Number(compact(b.code)===key)-Number(compact(a.code)===key)):result
}
function workPicker({body,rf,records,button,textNode,reset}){
 const group=document.createElement('section'),title=textNode('strong','')
 const search=document.createElement('input'),summary=textNode('p','')
 const list=document.createElement('div'),selection=textNode('p','')
 search.type='search'
 search.placeholder='Title, ID or series · 中英文作品名、编号或系列代码'
 search.setAttribute('aria-label',search.placeholder)
 summary.setAttribute('role','status')
 selection.setAttribute('role','status')
 group.append(title,search,summary,list,selection)
 body.append(group)
 let start=0
 function draw(){
  const op=rf.op.value
  group.hidden=!['D','link'].includes(op)
  list.replaceChildren()
  if(group.hidden)return
  title.textContent=op==='D'?'Choose the original · 选择衍生设计对应的原作':'Find an existing work · 选择照片所属的原作或衍生设计'
  const items=findWorks(records,op,search.value)
  const end=Math.min(start+5,items.length)
  summary.textContent=items.length?(start+1)+'–'+end+' / '+items.length:'No matches · 未找到匹配作品'
  for(const w of items.slice(start,end)){
   const label=[w.code,w.kind==='O'?'Original 原作':'Design 衍生设计',w.title_zh,w.title_en,w.version?'v'+w.version:''].filter(Boolean).join(' · ')
   const pick=button(label,()=>{
    rf.target.value=w.code
    reset()
    rf.target.focus()
   })
   pick.className='ghost'
   pick.style.cssText='display:block;width:100%;text-align:left;white-space:normal;overflow-wrap:anywhere;margin-bottom:6px'
   list.append(pick)
  }
  if(start)list.append(button('← Previous · 上页',()=>{start-=5;draw()}))
  if(end<items.length)list.append(button('Next · 下页 →',()=>{start+=5;draw()}))
 }
 function clear(){rf.target.value='';reset()}
 search.oninput=()=>{start=0;clear();draw()}
 search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
 return {
  update(){search.value='';start=0;clear();draw()},
  show(w){selection.textContent=w?'Selected · 已选 '+[w.code,w.title_zh,w.title_en].filter(Boolean).join(' · '):'Select a result or enter its ID below · 点击选择或在下方填写编号'}
 }
}
export function identityPanel({rf,body,targets,records,series,code,button,textNode}){
 const tags=candidates(series)
 const prefixes=new Set([...records.values()].map(w=>w.series))
 const box=document.createElement('div'),hint=textNode('p','')
 hint.setAttribute('role','status')
 body.append(box,hint)
 const reset=()=>{rf.confirmed.checked=false;render()}
 const picker=code?null:workPicker({body,rf,records,button,textNode,reset})
 const use=value=>{rf.prefix.value=value;reset()}
 if(!code){
  box.append(textNode('strong','选择永久系列代码 · Series prefix'))
  for(const t of tags)box.append(button(t.name+' · '+(t.prefix||'手动填写')+(t.collision?' · 简称重复':''),()=>use(t.prefix),!t.prefix))
  if(prefixes.size){
   const pick=document.createElement('select')
   pick.setAttribute('aria-label','已登记系列代码')
   pick.add(new Option('沿用已登记代码…',''))
   for(const prefix of prefixes)pick.add(new Option(prefix,prefix))
   pick.onchange=()=>{if(pick.value)use(pick.value);pick.value=''}
   box.append(pick)
  }
 }
 function render(){
  const op=rf.op.value,creating=['O','D'].includes(op)
  box.hidden=!creating
  const p=rf.prefix.value.trim().toUpperCase()
  const matches=[...records.values()].filter(w=>w.series===p)
  const target=records.get(rf.target.value.trim().toUpperCase())
  picker?.show(op==='D'&&target?.kind!=='O'?null:target)
  const label=w=>[w.code,w.title_zh||w.title_en].filter(Boolean).join(' · ')
  hint.textContent=code?'保留正式编号 '+code+'，可在上方修改系列或撤销入库。':creating?
   (/^QS-[A-Z]{2,16}$/.test(p)?[p+'-'+op+'-… · '+(op==='O'?'原作':'衍生设计')+'，序号由数据库签发。',
    matches.length?'已有 '+matches.length+' 件，请核对是否同系列。'+matches.slice(0,3).map(label).join(' / '):'将新建永久系列代码。',
    tags.some(t=>t.prefix===p&&t.collision)?'多个系列简称相同，请手动区分。':'',
    op==='D'?'原作 · '+(target?.kind==='O'?label(target):'待选择'):''].filter(Boolean).join(' '):'请选择一个系列代码或手动输入。作品可同时保留多个分类。'):
    '关联已有作品，不签发新编号。'+(target?label(target):'')
 }
 function change(){
  picker?.update()
  targets.replaceChildren(...[...records.values()].filter(w=>rf.op.value!=='D'||w.kind==='O').map(w=>new Option(w.title_zh||w.title_en||w.code,w.code)))
  reset()
 }
 rf.prefix.oninput=()=>{rf.prefix.value=rf.prefix.value.toUpperCase();reset()}
 rf.target.oninput=()=>{rf.target.value=rf.target.value.toUpperCase();reset()}
 rf.prefix.value=''
 change()
 return change
}
