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
export function identityPanel({rf,body,targets,records,series,code,button,textNode}){
 const tags=candidates(series)
 const prefixes=new Set([...records.values()].map(w=>w.series))
 const box=document.createElement('div'),hint=textNode('p','')
 hint.setAttribute('role','status')
 body.append(box,hint)
 const reset=()=>{rf.confirmed.checked=false;render()}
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
  const label=w=>[w.code,w.title_zh||w.title_en].filter(Boolean).join(' · ')
  hint.textContent=code?'保留正式编号 '+code+'，仅更新版本。':creating?
   (/^QS-[A-Z]{2,16}$/.test(p)?[p+'-'+op+'-… · '+(op==='O'?'原作':'衍生设计')+'，序号由数据库签发。',
    matches.length?'已有 '+matches.length+' 件，请核对是否同系列。'+matches.slice(0,3).map(label).join(' / '):'将新建永久系列代码。',
    tags.some(t=>t.prefix===p&&t.collision)?'多个系列简称相同，请手动区分。':'',
    op==='D'?'原作 · '+(target?.kind==='O'?label(target):'待选择'):''].filter(Boolean).join(' '):'请选择一个系列代码或手动输入。作品可同时保留多个分类。'):
    '关联已有作品，不签发新编号。'+(target?label(target):'')
 }
 function change(){
  targets.replaceChildren(...[...records.values()].filter(w=>rf.op.value!=='D'||w.kind==='O').map(w=>new Option(w.title_zh||w.title_en||w.code,w.code)))
  reset()
 }
 rf.prefix.oninput=()=>{rf.prefix.value=rf.prefix.value.toUpperCase();reset()}
 rf.target.oninput=reset
 rf.prefix.value=''
 change()
 return change
}
