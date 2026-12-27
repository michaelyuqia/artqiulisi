import {node,button,field,measure,frameName,wallAdvice,issue,fitsPurpose} from './model.mjs'

// Legacy clients and legacy servers continue to use only the default draft.
// An explicit operation for each named write prevents accidentally saving the
// wrong draft if a server predates project support.
export function projectCommand(op,id,params={}){
 if(!['draft','save','submit'].includes(op))throw Error('Invalid project action')
 return id?['project_'+op,{...params,projectId:id}]:[op,params]
}

export function projectIndex(draft,id=null){
 if((draft.projectId??null)!==id||!Number.isSafeInteger(draft.rev)||draft.rev<0)throw Error('Unexpected project')
 if(!id&&draft.projects===undefined)return null
 if(!Array.isArray(draft.projects))throw Error('Missing projects')
 const result=draft.projects.map(({id,name,rev})=>{
  if(!id||!name||!Number.isSafeInteger(rev)||rev<0)throw Error('Invalid project')
  return {id,name,rev}
 })
 if(new Set(result.map(row=>row.id)).size!==result.length||id&&!result.some(row=>row.id===id&&row.name===draft.name&&row.rev===draft.rev))throw Error('Project changed')
 return result
}

export function projectsMenu({projects,id,t,switchTo,create}){
 const panel=node('details',null,'project-switcher')
 const primary=t('Default draft','默认草稿')
 const current=projects.find(row=>row.id===id)
 panel.append(node('summary',t('Project','项目')+' · '+(current?.name??primary)))
 const note=node('p',t('Each project keeps its own selections and saved works. Save any changes before switching. Only you can open your drafts.','各项目的选作与收藏分别保存。切换前请先保存修改。只有您本人可以打开草稿。'))
 const list=node('div',null,'project-list')
 for(const row of [{id:null,name:primary},...projects]){
  const choose=button(row.name,()=>switchTo(row.id))
  if(row.id===id){choose.setAttribute('aria-current','true');choose.disabled=true}
  list.append(choose)
 }
 const form=node('form',null,'project-create')
 const entry=field(t('New project name','新项目名称'),'projectName','','text',80)
 const input=entry.lastChild
 input.required=true;input.autocomplete='off'
 const make=node('button',t('Create project','新建项目'),'primary')
 form.append(entry,make)
 input.oninput=()=>input.setCustomValidity('')
 form.onsubmit=e=>{
  e.preventDefault()
  const name=input.value.trim()
  const names=[primary,'Default draft','默认草稿',...projects.map(r=>r.name)]
  if(!name||names.some(x=>x.toLowerCase()===name.toLowerCase())){
   input.setCustomValidity(t('Choose a unique project name.','请使用尚未使用的项目名称。'));input.reportValidity()
   return
  }
  create(name)
 }
 panel.append(note,list,form)
 return panel
}

// Use only the current catalogue projection, never room photos, staff fields,
// historical messages or the buyer's contact details.
export function briefItems(project,offers){
 return project.items.map(x=>{
  const o=offers.find(row=>row.id===x.id)
  if(issue(o,x)||!fitsPurpose(o,project.kind))throw Error('Selection changed')
  const label=[o.en,o.zh].filter(Boolean).join(' · ')
  const use=x.intent==='usage'
  return {
   label,
   room:use?'Image use · 图像用途':x.placement?.trim()||'Room to confirm · 房间待定',
   ref:[o.id,'v'+o.version,'T'+o.tier].join(' · '),
   details:use?[x.media,x.territory,x.duration,'Exclusivity · 独家要求 '+x.exclusive].filter(Boolean).join(' / '):
     [x.quantity+' × '+(o.tier===1?'Original · 原作':x.size?measure(x.size,x.unit):'Size to confirm · 尺寸待定'),frameName(x.frame,(en,zh)=>en+' · '+zh)].join(' / '),
   wall:use?'':(x.wallWidth||x.wallHeight)?'Wall · 墙面 '+measure(x.wallWidth,x.unit)+' × '+measure(x.wallHeight,x.unit):'',
   review:use?'Rights review required · 用途须经授权审核':wallAdvice(o,x,(en)=>en)+'\n'+wallAdvice(o,x,(_,zh)=>zh)
  }
 })
}

export function briefPanel({items,name,revision,city,org,draft,t,close}){
 const box=node('section',null,'client-brief')
 const title=node('h1',t('Project brief','项目简报'))
 const text=[name,org,city].filter(Boolean).join(' · ')
 const date=new Date().toLocaleDateString(t('en-GB','zh-CN'),{dateStyle:'long'})
 const label=draft?t('Unsaved preview · based on revision ','未保存的预览 · 基于版本 '):t('Saved draft · revision ','已保存草稿 · 版本 ')
 box.append(node('small',label+revision+' · '+date,'eyebrow'),title,node('h2',text))
 for(const [i,item] of items.entries()){
  const row=node('article',null,'brief-item')
  row.append(node('small',String(i+1).padStart(2,'0')+' / '+item.room,'eyebrow'),node('h3',item.label),node('small',item.ref))
  for(const info of [item.details,item.wall,item.review])if(info)row.append(node('p',info))
  box.append(row)
 }
 box.append(node('p','For discussion only. The Studio must confirm dimensions, availability, framing and rights. This brief is not a quotation or reservation.','brief-note'),
  node('p','本简报仅供讨论。尺寸、可选作品、装框及授权均须经工作室确认，不构成报价或预订。'),
  button(t('Return to inquiry','返回咨询'),close,'primary'))
 return box
}
