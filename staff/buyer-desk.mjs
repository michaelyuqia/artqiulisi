import {linked,recipientPicker,recipientsFor} from './buyer-links.mjs'
import {displayKey,displayFile} from '../buyer/media.mjs'
// Only mounted after Studio owner authorization. Every operation is rechecked by qs_buyer.
const labels={
 submitted:'New · 新咨询',review:'In review · 审核中',management:'Management review · 负责人审核',artist:'Artist review · 艺术家审核',technical:'Technical review · 技术审核',
 rights:'Rights review · 授权审核',needs_info:'Waiting for buyer · 等待买家回复',replied:'Replied · 已回复',
 closed:'Closed · 已结束',declined:'Declined · 已婉拒',withdrawn:'Withdrawn · 已撤回'
}
const decisions={proceed:'Proceed to discussion · 可继续商议',changes:'Request changes · 需要调整',decline:'Decline · 婉拒'}
const frames={off:'Artwork only preview · 仅预览作品',A:'Demo A, dark · 示例 A 深色',B:'Demo B, light wood · 示例 B 浅木色',C:'Demo C, warm metal · 示例 C 暖金属色',consult:'Frame advice · 需要装框建议'}
const filters={all:'All items · 全部咨询',actions:'Needs attention · 待处理',unassigned:'Unassigned · 待认领',mine:'My open items · 我负责的项目',waiting:'Buyer replied · 买家已回复',due:'Due or overdue · 今日及逾期',scheduled:'Follow-up planned · 待跟进',unlinked:'Check contact · 待核对联系人',submitted:labels.submitted,assigned:'Assigned · 已分配',needs_info:labels.needs_info,management:labels.management,artist:labels.artist,technical:labels.technical,rights:labels.rights,ready:'Review recorded · 已有审核记录',closed:labels.closed}
const closed=status=>['closed','declined','withdrawn'].includes(status)
const subset=(obj,keys)=>Object.fromEntries(keys.map(k=>[k,obj[k]]))
const join=(...xs)=>xs.filter(x=>x!=null&&x!=='').join(' / ')
const title=s=>join(s?.en,s?.zh)
const date=x=>new Date(x).toLocaleString(document.documentElement.lang||'en',{dateStyle:'medium',timeStyle:'short'})
const dimension=(n,unit='cm')=>{
 if(!n)return '—'
 const cm=unit==='in'?Number(n)*2.54:Number(n)
 return Number(cm.toFixed(4))+' cm / '+(cm/2.54).toFixed(2)+' in'
}
const itemFor=(r,l)=>r.project.items[l.line-1]
const kind=(item,s)=>item.intent==='usage'?'Image use · 图像使用':({1:'T1 Original · T1 原作',2:'T2 Edition interest · T2 收藏版意向',3:'T3 Edition interest · T3 限量版意向'})[s.tier]
const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const waiting=l=>!closed(l.status)&&l.messages?.at(-1)?.by==='buyer'
const daily=['actions','waiting','due','unassigned','mine']
function flags(r,l,day){
 const open=!closed(l.status)
 const due=open&&!!l.followUp&&l.followUp<=day
 const unassigned=open&&!r.coordinator
 const replied=waiting(l)
 return {all:true,mine:open&&r.canRespond,waiting:replied,due,unassigned,
  actions:replied||due||unassigned,scheduled:open&&!!l.followUp,closed:!open,
  unlinked:!r.contactId,assigned:open&&!!r.coordinator,ready:!!l.review?.length&&l.status==='review'}
}
const compare=(a,b)=>a===b?0:a<b?-1:1
// New buyer activity first. Break ties deterministically, including same-time submissions.
function priority(a,b){
 return a.rank-b.rank||
  (a.rank===1?compare(a.l.followUp,b.l.followUp):0)||
  b.activity-a.activity||compare(a.r.id,b.r.id)||a.l.line-b.l.line
}
export function queueView(receipts,{contact='',filter='all',query='',day=today()}={}){
 const key=query.trim().toLowerCase()
 const counts=Object.fromEntries(daily.map(k=>[k,0]))
 const rows=[]
 for(const r of receipts){
  if(contact&&r.contactId!==contact)continue
  for(const l of r.lines){
   const item=itemFor(r,l),s=l.snapshot
   if(key&&!join(r.id,r.person,r.email,r.project.org,r.project.city,s.id,s.source,s.en,s.zh,l.archive?.code,l.archive?.series,item.placement,r.coordinator).toLowerCase().includes(key))continue
   const match=flags(r,l,day)
   for(const k of daily)if(match[k])counts[k]++
   if(!(Object.hasOwn(match,filter)?match[filter]:l.status===filter))continue
   const rank=match.waiting?0:match.due?1:match.unassigned?2:match.closed?4:3
   const activity=Date.parse(l.messages?.at(-1)?.at||r.created)||0
   rows.push({r,l,item,s,rank,activity})
  }
 }
 return {rows:rows.sort(priority),counts}
}
export const queueRows=(receipts,options)=>queueView(receipts,options).rows

// An index never needs private text, message bodies or a full project.
// Older Studio versions return a larger object even with compact:true.
function deskSummary(r){
 if(!r?.id||!Number.isSafeInteger(r.rev)||!r.lines?.length||r.lines.length!==r.project?.items?.length)throw Error('Invalid queue')
 const project={...subset(r.project,['org','city']),items:r.project.items.map(i=>subset(i,['intent','placement']))}
 const lines=r.lines.map((l,i)=>{
  if(l.line!==i+1||!l.status||!l.snapshot)throw Error('Invalid queue')
  const last=l.messages?.at(-1)
  return {...subset(l,['line','status','changed','followUp']),snapshot:subset(l.snapshot,['id','source','en','zh','tier']),
   archive:l.archive&&subset(l.archive,['code','series']),review:l.review?.length?[true]:[],
   messages:last?[subset(last,['by','at'])]:[],lastBuyerAt:l.lastBuyerAt||l.messages?.findLast(m=>m.by==='buyer')?.at}
 })
 return {...subset(r,['id','rev','created','contactId','person','email','coordinator','canRespond']),summary:true,project,lines}
}
function changed(){throw Error('Queue changed')}
// Collect only authorized compact pages, then filter and page for display.
// The original queue uses a 21st lookahead row. During a rolling upgrade,
// verify that multi-page legacy reads agree before exposing any totals.
export async function readQueue(client,{contact='',alive=()=>true,progress=()=>{},initial}={}){
 let previous=null
 for(let attempt=0;attempt<3;attempt++){
  let before=null,stamp,legacy,expected
  const found=new Map()
  try{
   for(;;){
    if(!alive())return null
    const data=initial??await staffCall(client,{op:'queue',index:true,compact:true,contact:contact||null,before,...(stamp?{stamp}:{})})
    if(!alive())return null
    initial=undefined
    const old=Array.isArray(data)
    if(before&&legacy!==old)changed()
    legacy=old
    if(!old&&(!data.stamp||typeof data.stamp!=='string'||before&&data.stamp!==stamp))changed()
    stamp=old?undefined:data.stamp
    const rows=old?data:data.rows
    if(!Array.isArray(rows)||rows.length>(old?21:100)||!old&&typeof data.more!=='boolean')throw Error('Invalid queue')
    if(expected&&(expected.id!==rows[0]?.id||expected.rev!==rows[0]?.rev))changed()
    expected=old?rows[20]:null
    const page=old?rows.slice(0,20):rows
    for(const r of page){
     if(found.has(r.id))changed()
     found.set(r.id,deskSummary(r))
    }
    const more=old?!!expected:data.more
    if(!more)break
    if(!page.length)throw Error('Invalid queue')
    before=page.at(-1).id
    progress(found.size,attempt)
   }
   const items=[...found.values()].filter(r=>!contact||r.contactId===contact)
   if(!legacy||!before)return items
   if(previous&&previous.size===found.size&&items.every(r=>{
    const prior=previous.get(r.id)
    return prior?.rev===r.rev&&prior.contactId===r.contactId&&prior.coordinator===r.coordinator
   }))return items
   if(previous)progress(0,attempt,true)
   previous=found
  }catch(error){
   if(error?.message!=='Queue changed')throw error
   progress(0,attempt,true)
   previous=null
  }
 }
 changed()
}
// New SQL filters and counts the full authorized set, then returns only a
// page of matching line references. Never derive overall counts from the page.
export async function readDeskPage(client,{contact='',filter='all',query='',day=today(),prior=null,
 alive=()=>true,progress=()=>{}}={}){
 const scope={contact:contact||null,filter,query:query.trim(),day}
 let refreshed=false
 if(prior&&JSON.stringify(scope)!==prior.scope){
  prior=null;refreshed=true
 }
 for(let attempt=0;attempt<2;attempt++){
  if(!alive())return null
  try{
   const data=await staffCall(client,{op:'queue',index:true,compact:true,desk:true,...scope,limit:20,
    ...(prior?{before:prior.cursor,stamp:prior.stamp}:{})})
   if(!alive())return null
   if(data.desk!==true){
    if(prior)changed()
    if(data.matches||data.total!=null)throw Error('Invalid queue')
    const receipts=await readQueue(client,{contact,alive,progress,initial:data})
    return receipts?{receipts,refreshed}:null
   }
   const {rows,matches,counts,total,more,stamp}=data
   if(!stamp||typeof stamp!=='string'||!Array.isArray(rows)||!Array.isArray(matches)||
      rows.length>20||matches.length>20||!Number.isSafeInteger(total)||total<0||
      daily.some(k=>!Number.isSafeInteger(counts?.[k])||counts[k]<0))throw Error('Invalid queue')
   if(prior&&(prior.stamp!==stamp||prior.total!==total||daily.some(k=>prior.counts[k]!==counts[k])))changed()
   const map=new Map((prior?.receipts||[]).map(r=>[r.id,r]))
   const batch=new Map()
   for(const item of rows){
    const r=deskSummary(item)
    if(contact&&contact!==r.contactId)throw Error('Invalid queue')
    if(map.has(r.id)&&map.get(r.id).rev!==r.rev)changed()
    batch.set(r.id,r);map.set(r.id,r)
   }
   // One multi-item receipt may appear on both sides of a page boundary.
   const lines=prior?[...prior.rows]:[]
   const seen=new Set(lines.map(x=>x.r.id+'/'+x.l.line))
   for(const {id,line} of matches){
    const r=batch.get(id),l=r?.lines[line-1]
    if(!l||l.line!==line||seen.has(id+'/'+line))changed()
    seen.add(id+'/'+line)
    const match=flags(r,l,day)
    const rank=match.waiting?0:match.due?1:match.unassigned?2:match.closed?4:3
    lines.push({r,l,s:l.snapshot,item:itemFor(r,l),rank})
   }
   if(lines.length>total||more!==(lines.length<total)||more&&!matches.length)changed()
   return {desk:true,receipts:[...map.values()],rows:lines,counts,total,more,stamp,day,
    scope:JSON.stringify(scope),cursor:matches.at(-1),refreshed}
  }catch(e){
   if(e?.message!=='Queue changed'||attempt)throw e
   prior=null;refreshed=true
   progress(0,attempt,true)
  }
 }
}
function nextStep(r,l,day){
 if(!r.coordinator)return 'Claim project · 认领项目'
 if(waiting(l))return 'Review reply · 查看买家回复'
 if(l.followUp&&l.followUp<=day)return 'Check follow-up · 处理跟进'
 if(l.changed)return 'Verify reference · 核对作品资料'
 if(l.status==='needs_info')return 'Await buyer · 等待买家'
 if(l.status==='replied')return l.followUp?'Follow up as planned · 按计划跟进':'Check next step · 确认下一步'
 if(['management','artist','technical','rights'].includes(l.status))return 'Check decision · 核对审核意见'
 return 'Review request · 审阅咨询'
}
// Build publication from allowlisted fields, never from a staff note or raw receipt.
export function publication(r,l,status,draft){
 const text=draft.trim()
 if(!r.coordinator||r.canRespond!==true||closed(l.status)||!['needs_info','replied','declined','closed'].includes(status)||!text||text.length>2000)throw Error('Invalid reply')
 return {op:'publish',id:r.id,rev:r.rev,line:l.line,status,text,confirmed:true}
}
export async function staffCall(client,p){
 const {data,error}=await client.rpc('qs_buyer',{p})
 if(error||data==null)throw error||Error('No confirmation')
 return data
}
// A buyer may have answered between visits to the same case. Re-read the
// existing authorized endpoint even if a prior queue row holds full messages.
export async function readCase(client,previous,line,contact=''){
 const current=await staffCall(client,{op:'case',id:previous.id})
 if(current.id!==previous.id||current.summary||!Number.isSafeInteger(current.rev)||
  current.rev<previous.rev||!current.lines?.some(item=>item.line===line)||
  contact&&current.contactId!==contact)throw Error('Stale version')
 return current
}
function el(parent,tag,text='',cls=''){
 const node=document.createElement(tag)
 node.className=cls
 node.textContent=text
 parent.append(node)
 return node
}
const literal=(p,t,tag='p')=>el(p,tag,t,'literal')
// Keep the value outside the translated label so a language switch retains the date.
function dated(p,label,value,cls=''){
 const line=el(p,'small','',cls)
 el(line,'span',label)
 literal(line,' '+value,'span')
}
const row=p=>el(p,'div','','bq-row')
const button=(p,text,fn,cls='ghost')=>{
 const b=el(p,'button',text,cls)
 b.type='button';b.onclick=fn
 return b
}
function field(p,label,tag,attrs={}){
 const wrap=el(p,'label',label)
 const x=el(wrap,tag)
 return Object.assign(x,attrs)
}
function select(p,label,options){
 const x=field(p,label,'select')
 for(const [key,name] of Object.entries(options))x.add(new Option(name,key))
 return x
}
const focus=x=>{x.tabIndex=-1;x.focus();x.scrollIntoView({block:'nearest'})}
const heading=(p,t)=>el(p,'h3',t)
function promptText(p,label){
 const t=field(p,label,'textarea',{rows:4,maxLength:2000,required:true})
 t.oninput=()=>t.setCustomValidity('')
 return t
}
function form(parent,label,handler){
 const f=el(parent,'form')
 f.method='post'
 f.onsubmit=e=>{
  e.preventDefault()
  const blank=[...f.elements].find(x=>x.required&&x.value!=null&&!x.value.trim())
  if(blank){blank.setCustomValidity('Enter text · 请输入内容');blank.oninput=()=>blank.setCustomValidity('');blank.reportValidity();return}
  handler()
 }
 const send=()=>{const b=el(f,'button',label);b.type='submit';return b}
 return {f,send}
}
function choices(parent,confirmLabel,apply){
 const actions=row(parent)
 const cancel=button(actions,'Edit · 继续修改',()=>{
  parent.replaceChildren();parent.hidden=true
  parent.previousElementSibling?.querySelector('textarea')?.focus()
 })
 button(actions,confirmLabel,apply,'')
 cancel.focus()
}
const formatContact=r=>join(r.person,r.email,r.project.org)
const confirmedLink=r=>r.contactId?'Linked contact · 已关联联系人':'Restricted intake, check contact · 受限收件箱，待核对联系人'
const dimensions=s=>[s.width,s.height].every(n=>n>0)?dimension(s.width)+' × '+dimension(s.height):'—'
function attachment(parent,client,image,loaded){
 if(client.sampleCatalog&&client.layoutOnly){
  el(parent,'p','Layout rehearsal only. No artwork shown or approved. · 仅模拟流程，未展示或核准真实作品。')
  loaded?.()
  return
 }
 if(!displayKey(image))return
 const box=el(parent,'div','','bq-image')
 const load=async()=>{
  box.textContent='Loading image… · 加载图片中…'
  try{
   const data=await displayFile(client,image)
   if(!box.isConnected)return
   const img=document.createElement('img'),url=URL.createObjectURL(data)
   // Decoding can finish before the load event in a background tab.
   // Verify the current preview exactly once, never a replaced image.
   let verified=false
   const ready=()=>{
    if(verified||!box.isConnected||img.parentNode!==box||!img.complete||!img.naturalWidth)return
    verified=true
    loaded?.()
   }
   img.alt='';img.onload=()=>{URL.revokeObjectURL(url);ready()}
   img.onerror=()=>{URL.revokeObjectURL(url);retry()}
   img.src=url;box.replaceChildren(img)
   if(loaded&&img.decode)img.decode().then(ready,()=>{})
  }catch{retry()}
 }
 const retry=()=>{box.replaceChildren();button(box,'Image unavailable. Retry · 图片暂不可用，重试',load)}
 load()
}
function specification(p,item,s){
 literal(p,title(s),'h4')
 el(p,'strong',kind(item,s))
 literal(p,join(s.id,'v'+s.version,s.source))
 if(item.intent==='usage'){
  const scope={yes:'Exclusive use requested · 希望独家使用',no:'Non-exclusive · 非独家',unsure:'Exclusivity undecided · 独家性待议'}
  literal(p,join(item.media,item.territory,item.duration))
  el(p,'p',scope[item.exclusive]||'Scope pending · 范围待确认')
  el(p,'small','No permission granted · 未授予使用许可')
 }else{
  el(p,'small','Requested quantity and placement · 意向数量与摆放位置')
  literal(p,join('× '+item.quantity,item.placement))
  if(s.tier!==1){
   el(p,'small','Artwork longest side before framing · 装框前作品长边')
   literal(p,dimension(item.size,item.unit))
   el(p,'p',frames[item.frame]||'Frame undecided · 画框待议')
   el(p,'small','Illustrative only. Check fit and feasibility. · 仅供参考，需核实适配与制作条件。')
  }
  if(item.wallWidth||item.wallHeight){
   el(p,'small','Wall width × height · 墙面宽 × 高')
   literal(p,dimension(item.wallWidth,item.unit)+' × '+dimension(item.wallHeight,item.unit))
  }
 }
}
function currentFacts(p,s){
 el(p,'small','Source width × height · 原资料宽 × 高')
 literal(p,dimensions(s))
 literal(p,join(s.year,s.medium,s.series,s.role))
 if(s.storyEn){literal(p,s.storyEn);literal(p,s.storyZh)}
 literal(p,s.termsEn);literal(p,s.termsZh)
}
function trail(p,l){
 heading(p,'Buyer correspondence · 买家往来')
 if(!l.messages.length)el(p,'small','No messages yet · 暂无消息')
 for(const msg of l.messages){
  const group=el(p,'div','','bq-message')
  el(group,'strong',msg.by==='buyer'?'Buyer · 买家':'Studio · 工作室')
  literal(group,date(msg.at),'small');literal(group,msg.text)
 }
}
function privateLog(p,l){
 const details=el(p,'details')
 el(details,'summary','Private notes and decision history · 内部备注和审核记录')
 for(const event of l.reminders||[]){
  el(details,'strong',event.due?'Follow up · 跟进 '+event.due:'Completed · 已完成跟进')
  literal(details,join(event.by,date(event.at)),'small');literal(details,event.text)
 }
 if(!l.reminders?.length&&!l.notes.length&&!l.review.length)el(details,'small','No entries yet · 暂无记录')
 for(const note of l.notes){
  if(note.status)el(details,'strong',labels[note.status])
  literal(details,join(note.by,date(note.at)),'small')
  literal(details,note.text)
 }
 for(const review of l.review){
  el(details,'strong',labels[review.scope]);el(details,'p',decisions[review.decision])
  literal(details,join(review.by,date(review.at),review.rev&&'rev '+review.rev),'small')
  literal(details,review.text)
  literal(details,join(review.date,review.evidence),'small')
 }
}

function workflow(p,r,l,item,save){
 const base={id:r.id,line:l.line,rev:r.rev}
 const internal=el(p,'section','','bq-private')
 heading(internal,'Internal only · 仅工作室可见')
 const {f:note,send:add}=form(internal,'Save note and route · 保存备注并分流',()=>save({...base,op:'note',text:reason.value.trim(),status:route.value}))
 note.dataset.op='note'
 const route=select(note,'Next review · 下一步审核',subset(labels,l.changed?['review']:item.intent==='usage'?['review','management','rights']:l.snapshot.tier===2?['review','artist','management','technical']:['review','management','technical']))
 if([...route.options].some(o=>o.value===l.status))route.value=l.status
 const reason=promptText(note,'Private note or review question · 内部备注或审核问题')
 add()
 if(!l.changed&&['artist','management','technical','rights'].includes(l.status)){
  const section=el(internal,'details')
  el(section,'summary','Record specialist decision · 记录专项意见')
  el(section,'strong',labels[l.status])
  el(section,'p','Record the dated source of the decision. Do not send staff notes to the buyer. · 请注明审核意见的日期和出处，勿向买家发送内部备注。')
  if(l.status==='artist')el(section,'small','Concept only. No finished piece has been certified. · 仅审构图方案，未认证成品。')
  const {f:record,send:submit}=form(section,'Record decision · 记录意见',()=>save({...base,op:'review',scope:l.status,decision:decision.value,date:day.value,evidence:evidence.value.trim(),text:assessment.value.trim()}))
  record.dataset.op='review'
  const decision=select(record,'Decision · 审核结论',{'':'Choose a decision · 请选择结论',...decisions})
  decision.required=true
  const day=field(record,'Decision date · 审核日期','input',{type:'date',required:true})
  const evidence=field(record,'Reviewer and evidence reference · 审核人及依据编号','input',{required:true,maxLength:500})
  const assessment=promptText(record,'Internal rationale · 内部依据')
  submit()
 }
 const schedule=el(internal,'details')
 el(schedule,'summary',l.followUp?'Follow up · 待跟进 '+l.followUp:'Schedule follow-up · 安排跟进')
 el(schedule,'small','Studio task only. No email will be sent. · 仅记录内部任务，不发送邮件。')
 const {f:task,send:plan}=form(schedule,'Save follow-up · 保存跟进',()=>save({...base,op:'follow',due:due.value,text:taskText.value.trim()}))
 task.dataset.op='follow'
 const due=field(task,'Due date · 跟进日期','input',{type:'date',required:true,value:l.followUp||today()})
 const taskText=promptText(task,'Next step for staff · 内部下一步')
 plan()
 if(l.followUp)button(schedule,'Mark complete · 标记完成',()=>{
  if(!task.dataset.edited||confirm('Discard follow-up edits and complete? 放弃本次编辑并完成跟进？'))
   save({...base,op:'follow',done:true,text:'Completed · 已完成'})
 })
 const reply=el(p,'section','','bq-reply')
 heading(reply,'Reply to buyer · 回复买家')
 el(reply,'small','Only the reviewed reply and status are shared. Do not promise a reservation, edition number or usage rights. · 仅发送确认后的回复和状态。请勿承诺预留、版号或授权。')
 const {f:publicForm,send:preview}=form(reply,'Preview reply · 预览回复',()=>{
  const payload=publication(r,l,status.value,body.value)
  show.hidden=false;show.replaceChildren()
  heading(show,'Buyer will see · 买家将看到')
  literal(show,join(title(l.snapshot),r.id,'#'+l.line),'small')
  el(show,'strong',labels[payload.status]);literal(show,payload.text)
  choices(show,'Publish private reply · 确认发送私信',()=>{
   if(payload.text===body.value.trim()&&payload.status===status.value)return save(payload)
   show.hidden=true;show.replaceChildren();body.focus()
  })
 })
 publicForm.dataset.op='publish'
 const status=select(publicForm,'Buyer status · 买家可见状态',subset(labels,['needs_info','replied','declined','closed']))
 const body=promptText(publicForm,'Private message to buyer · 发给买家的私信')
 preview()
 const show=el(reply,'section','','bq-preview')
 show.hidden=true
 publicForm.oninput=publicForm.onchange=()=>{show.hidden=true;show.replaceChildren()}
}

function offerForm(p,client,sources,offers,save){
 heading(p,'Prepare a hidden version · 准备未开放版本')
 el(p,'p','Use an active registry record and its verified display image. Verify the catalogue alias, audience, rights, release history and both languages. No sales or edition allocation. · 请核对在库档案、展示图片、目录别名、受众、使用权、发行记录及双语文案。此处仅开放咨询。')
 if(!sources.length){el(p,'p','No eligible references · 暂无符合条件的资料');return}
 const {f,send}=form(p,'Preview in both languages · 预览双语内容',()=>{
  const s=sources[Number(source.value)],prior=offers.find(o=>o.id===id.value)
  if(prior&&(prior.id!==existing.value||prior.code!==s.code||prior.tier!==Number(tier.value)||prior.source!==slug.value)){
   source.setCustomValidity('Choose the existing version above to revise it. Its object, tier and alias must match. · 更新时请先选择现有版本，作品、级别和别名须一致。')
   source.reportValidity();return
  }
  const story=storyEn.value.trim(),translation=storyZh.value.trim()
  if(!!story!==!!translation){
   const missing=story?storyZh:storyEn
   missing.setCustomValidity('Provide both languages or leave both blank · 请同时填写中英文或全部留空')
   missing.reportValidity();return
  }
  const payload={...(story?{storyEn:story,storyZh:translation}:{}),op:'offer',id:id.value,version:prior?.version||0,code:s.code,image:s.image,token:s.token,tier:Number(tier.value),
   source:slug.value,termsEn:en.value.trim(),termsZh:zh.value.trim(),usage:usage.checked,overlay:Number(tier.value)>1&&overlay.checked,confirmed:true}
  show.hidden=false;show.replaceChildren()
  heading(show,'Buyer preview · 买家预览')
  literal(show,join(title(s),payload.source,payload.id,'v'+(payload.version+1)))
  el(show,'strong',kind({intent:'physical'},payload))
  let imageLoaded=false
  attachment(show,client,s.image,()=>{imageLoaded=true})
  currentFacts(show,{...s,...payload})
  el(show,'p',payload.usage?'Separate image-use inquiries enabled · 可另行咨询图像使用':'No image-use inquiries · 未开放图像使用咨询')
  if(payload.tier>1)el(show,'p',payload.overlay?'Demo surround enabled · 可模拟外框':'Finish samples only · 仅显示色样')
  const checked=field(show,'I verified the mapping, photo rights, scope, versions and bilingual terms · 已核对映射、图像授权、范围、版本及双语文案','input',{type:'checkbox'})
  choices(show,'Save hidden version · 保存未开放版本',()=>{
   checked.setCustomValidity('')
   if(!imageLoaded){checked.setCustomValidity('Wait for the image or retry · 请等待图片加载或重试');checked.reportValidity();return}
   if(!checked.checked){checked.focus();checked.setCustomValidity('Please verify · 请先核对');checked.reportValidity();return}
   save(payload)
  })
  checked.onchange=()=>checked.setCustomValidity('')
 })
 const existing=select(f,'New or revise · 新增或更新',{'':'New inquiry path · 新入口',...Object.fromEntries(offers.map(o=>[o.id,join(o.id,'v'+o.version)]))})
 const source=select(f,'Verified source · 已核对来源',Object.fromEntries(sources.map((s,i)=>[i,join(s.code,title(s),s.role,s.image.startsWith('buyer/')?'Private 私享':'Website 官网',s.image.split('/')[1].slice(0,8))])))
 const tier=select(f,'Inquiry type · 咨询类型',{})
 const attrs={required:true,maxLength:64,pattern:'[a-z0-9][a-z0-9\\-]{0,63}'}
 const id=field(f,'Stable offering ID (lowercase slug) · 咨询入口编号（小写别名）','input',attrs)
 const slug=field(f,'Verified buyer catalogue slug · 已核实的买家目录别名','input',attrs)
 const en=promptText(f,'Buyer terms in English · 买家英文说明')
 const zh=promptText(f,'Buyer terms in Chinese · 买家中文说明')
 const storyEn=field(f,'Approved buyer story in English (optional pair) · 买家英文故事（选填）','textarea',{maxLength:1500})
 const storyZh=field(f,'Approved buyer story in Chinese · 买家中文故事','textarea',{maxLength:1500})
 const usage=field(f,'Accept separate image-use inquiries · 接受单独的图像使用咨询','input',{type:'checkbox'})
 const overlay=field(f,'For edition studies only, I verified unobstructed image edges for a simulated surround · 仅供版次示意，已核对图像边界无遮挡，可模拟外框','input',{type:'checkbox'})
 const update=()=>{
  overlay.checked=false
  tier.replaceChildren()
  if(source.value==='')return
  const s=sources[Number(source.value)]
  for(const n of s.kind==='O'?[1,2]:[3])tier.add(new Option(kind({intent:'physical'},{tier:n}),String(n)))
 }
 source.required=tier.required=true
 source.onchange=update;update()
 existing.onchange=()=>{
  const o=offers.find(x=>x.id===existing.value)
  source.value=o?String(sources.findIndex(x=>x.image===o.image&&x.code===o.code)):'0'
  update()
  id.readOnly=slug.readOnly=!!o;id.value=o?.id||'';slug.value=o?.source||''
  if(o)tier.value=String(o.tier)
  storyEn.value=o?.storyEn||'';storyZh.value=o?.storyZh||''
  storyEn.setCustomValidity('');storyZh.setCustomValidity('')
  en.value=o?.termsEn||'';zh.value=o?.termsZh||'';usage.checked=!!o?.usage
 }
 send()
 const show=el(p,'article','','bq-preview');show.hidden=true
 f.oninput=f.onchange=()=>{source.setCustomValidity('');storyEn.setCustomValidity('');storyZh.setCustomValidity('');show.hidden=true;show.replaceChildren()}
}

export function mountBuyerDesk(host,client,valid,contacts=[],{reviewOnly=false,openWork,salonOnly=false}={}){
 let revealContact,workFilter,clientFilter,editingLinks=false
 const alive=()=>valid()&&host.isConnected
 const details=el(host,'details','','buyer-desk')
 const summary=el(details,'summary',salonOnly?'Customize Collector’s Salon · 定制藏家雅集':'Buyer requests · 藏家与采购咨询')
 const nav=row(details)
 const feedback=el(details,'p','','bq-status')
 feedback.setAttribute('role','status');feedback.tabIndex=-1
 const main=el(details,'div')
 let page=null,requestId=0,searchTimer
 let visible=20,checkedAt,busy=false,dirty=false,receiptId=null,line=1,receipts=[],filter='all',contact='',query='',offers=salonOnly,loaded=false
 const canLeave=()=>!busy&&(!dirty||confirm('Discard unsaved text? 放弃未保存的内容？'))
 main.oninput=e=>{
  const form=e.target.closest('form')
  if(form){dirty=true;form.dataset.edited='true'}
 }
 const queue=button(nav,'Requests · 咨询列表',()=>{if(canLeave()){contact='';filter='all';query='';receiptId=null;offers=false;load()}})
 const catalog=button(nav,'Inquiry paths · 咨询入口',()=>{if(canLeave()){workFilter=clientFilter=null;offers=true;load()}})
 queue.hidden=salonOnly
 catalog.hidden=reviewOnly
 button(nav,'Refresh · 刷新',()=>{
  if(receiptId&&!offers)return refreshCase()
  if(canLeave())load()
 })
 details.ontoggle=()=>{
  if(!details.open&&!receiptId&&!offers&&!dirty&&!busy)loaded=false
  if(details.open&&!loaded)load()
 }
 function status(text){feedback.textContent=text}
 function view(){
  clearTimeout(searchTimer);requestId++
  host.closest('#crm')?.querySelector('[data-buyer-return]')?.remove()
  dirty=editingLinks=false
  queue.setAttribute('aria-pressed',String(!offers))
  catalog.setAttribute('aria-pressed',String(offers))
  main.replaceChildren()
 }
 async function operation(fn){
  if(!alive()||busy)return
  busy=true
  main.inert=nav.inert=true
  try{
   await fn()
  }catch(e){
   if(!alive())return
   if(['42501','PGRST301','PGRST303'].includes(e?.code)){
    page=null;receipts=[];loaded=false;receiptId=null;view()
    status('Access unavailable. Check your account. · 无法访问，请核对账户。')
   }else if(!offers&&!loaded){
    status('Unable to verify the entire queue. Refresh to retry. · 无法核对完整列表，请刷新重试。')
   }else if(e?.message==='Selection changing, retry'||e?.message==='Selection changed or approval required'){
    status('Refresh and verify the current image and approval before retrying. · 请刷新并核对最新图片与核准状态后重试。')
   }else if(['Stale version','Selection changed','Closed line','Already assigned'].includes(e?.message)){
    status('The request or reference changed. Refresh to review the latest version before continuing. · 咨询或资料已变更。请刷新并核对最新版本。')
   }else if(e?.message==='Choose verified contacts'){
    status('Check that each contact has one verified, active collector account. Save a new version to change approved contacts. · 请核对每位联系人的唯一有效藏家账户，变更已核准名单须保存新版本。')
   }else if(e?.message==='Invalid review'){
    status('Check the reviewer, evidence, decision date and current review stage. · 请核实审核人、依据、日期及当前审核阶段。')
   }else if(e?.message==='Composition conflict'){
    status('This composition is already associated with another tier. Reconcile the history before publication. · 此构图已关联其他级别。请先核实发行记录。')
   }else if(e?.message==='Invalid mapping'){
    status('Check the buyer alias, reference and tier. · 请核对买家目录别名、作品及级别。')
   }else status('No confirmation. Check access and connection. Keep a copy of your input, then refresh to verify the latest revision. · 未能确认，请核对权限和网络。保留输入后刷新，再核对最新版本。')
   feedback.focus()
  }finally{main.inert=nav.inert=busy=false}
 }
 function load(){
  return operation(async()=>{
   view()
   page=null;receipts=[]
   loaded=false
   status('Loading… · 加载中…')
   if(offers){
    const data=await staffCall(client,{op:'sources'})
    if(!alive())return
    renderOffers(data)
    status('')
   }else{
    let moved=false
    visible=20
    const result=await readDeskPage(client,{contact,filter,query,alive,progress:(n,attempt,changed)=>{
     if(changed)moved=true
     status(moved?'Activity changed. Refreshing the list… · 咨询有更新，正在重新载入…':
      attempt?'Verifying all requests… · 正在核对全部咨询…':
      'Checking older requests… · 正在核对更早的咨询… '+n)
    }})
    if(!alive()||!result)return
    receipts=result.receipts
    page=result.desk?result:null
    checkedAt=new Date()
    draw()
    status(moved?'Activity changed. Updated the list. · 咨询有更新，已重新载入。':'')
   }
   loaded=true
  })
 }
 function captureDrafts(except){
  // Keep unrelated form drafts within this exact receipt and item. Never transfer
  // fields between internal notes, specialist decisions and buyer replies.
  const drafts=new Map()
  for(const f of main.querySelectorAll('form[data-edited][data-op]')){
   if(f.dataset.op===except)continue
   const controls=[...f.querySelectorAll('input,select,textarea')]
   drafts.set(f.dataset.op,controls.map(x=>x.value))
  }
  return drafts
 }
 function restoreDrafts(drafts){
    for(const f of main.querySelectorAll('form[data-op]')){
     const values=drafts.get(f.dataset.op)
     if(!values)continue
     const fields=[...f.querySelectorAll('input,select,textarea')]
     if(fields.length!==values.length)continue
     fields.forEach((x,i)=>{if(x.tagName!=='SELECT'||[...x.options].some(o=>o.value===values[i]))x.value=values[i]})
     f.dataset.edited='true';dirty=true
    }
 }
 function refreshCase(){
  const drafts=captureDrafts()
  const previous=receipts.find(r=>r.id===receiptId)
  return operation(async()=>{
   status('Checking latest messages… · 正在核对最新消息…')
   const current=await readCase(client,previous,line,contact)
   if(!alive())return
   const item=current.lines.find(l=>l.line===line)
   // Do not silently drop a specialist form or copy it into a different decision.
   const prior=previous.lines.find(l=>l.line===line)
   if(drafts.size&&(!current.canRespond||closed(item.status)||prior.changed!==item.changed||
     (drafts.has('review')&&prior.status!==item.status))){
    if(!confirm('The review stage or reference changed. Discard unsaved text and load the update? 审核阶段或作品已变更。放弃未保存内容并加载最新记录？')){
     status('Update paused. Copy your text before refreshing. · 更新已暂停，请复制草稿后再刷新。')
     return
    }
    drafts.clear()
   }
   receipts=receipts.map(x=>x.id===receiptId?current:x)
   draw()
   restoreDrafts(drafts)
   status(drafts.size?'Drafts kept. Check the conversation for previous delivery before previewing again. · 已保留草稿，请先核对消息是否已发送，再重新预览。':'Latest request loaded · 已加载最新咨询')
   feedback.focus()
  })
 }
 function save(p){
  const drafts=captureDrafts(p.op)
  if(((closed(p.status)||p.op==='assign')&&drafts.size||drafts.has('review')&&['note','publish'].includes(p.op))
   &&!confirm('This action closes a form with unsaved text. Discard that text? 此操作将关闭含未保存内容的表单，是否放弃？'))return
  return operation(async()=>{
   status('Saving… · 保存中…')
   const data=await staffCall(client,p)
   if(!alive())return
   if(['offer','retire','visibility'].includes(p.op)){
    const updated=await staffCall(client,{op:'sources'})
    if(!alive())return
    view()
    renderOffers(updated)
   }else{
    if(data.id!==p.id||!Number.isSafeInteger(data.rev)||data.rev<=p.rev||!Array.isArray(data.lines))throw Error()
    receipts=receipts.map(x=>x.id===p.id?data:x)
    draw()
    restoreDrafts(drafts)
   }
   const result={approve:'Approved and still hidden · 已核准，尚未开放',open:'Access opened · 已开放',hide:'Hidden across tiers · 已对买家隐藏全部级别'}
   status(p.op==='visibility'?result[p.decision]:p.op==='publish'?'Private reply published · 私信已发送':'Saved · 已保存')
   feedback.focus()
  })
 }
 function renderOffers(data){
  const list=el(main,'section','','bq-list')
  heading(list,'Customize Collector’s Salon · 定制藏家雅集')
  if(!data.controls){el(list,'p','Visibility controls unavailable. Check the migration. · 暂不可管理，请检查数据库版本。');return}
  el(list,'p','Approve each version first. Only opening it lets verified buyers see it. · 核准后仍隐藏，需另行向已验证的买家开放。')
  if(!reviewOnly&&!client.sampleCatalog&&!client.visibilityReview){
   const preview=el(list,'a','Buyer sign-in ↗ · 买家登录')
   preview.href='/studio/?entry=collector';preview.target='_blank';preview.rel='noopener noreferrer'
   el(list,'small','Use a collector account to see its private selection. · 请使用藏家账号查看其专属作品。')
  }
  if(!data.namedAccess&&!client.sampleCatalog){
   el(list,'p','Named access requires the reviewed database update. No changes made. · 需先完成指定联系人数据库更新，未更改权限。')
   return
  }
  const all=data.offers
  if(workFilter){
   const {code,version,kind}=workFilter
   literal(list,join(code,'v'+version),'h4')
   data={...data,offers:all.filter(o=>o.code===code),sources:data.sources.filter(s=>s.code===code&&s.token.split(':')[1]===String(version))}
   if(!data.sources.length){
    el(list,'p','No matching display image for this revision. Refresh Works, check the registered evidence and verify an approved display copy. A thumbnail alone does not qualify. · 此版本无匹配展示图。请刷新入库作品，核对登记佐证和已审核展示图。缩略图不能用于授权。')
    if(openWork)button(list,'Review sources · 核对来源',()=>openWork(code,kind))
   }
  }
  if(clientFilter){
   literal(list,clientFilter.email,'h4')
   data={...data,offers:all.filter(o=>recipientsFor(data,o).some(l=>l.contact===clientFilter.id))}
   button(list,'View inquiries · 查看咨询',()=>{if(canLeave()){receiptId=null;contact=clientFilter.id;filter='all';query='';offers=false;load()}})
  }
  if(workFilter||clientFilter)button(list,'Show all works · 查看全部作品',()=>catalog.click())
  if(!data.offers.length)el(list,'p','No inquiry paths yet · 暂无咨询入口')
  for(const o of data.offers){
   const x=el(list,'article','','bq-visibility')
   x.dataset.offer=o.id
   x.dataset.state=o.active?'open':o.eligible?o.decision:'hidden'
   literal(x,join(title(o),o.code,'T'+o.tier,'v'+o.version),'h4')
   const state={open:'Open to buyers · 已向买家开放',approve:'Approved, still hidden · 已核准，未开放',hide:'Hidden from buyers · 已对买家隐藏',pending:'Pending approval, hidden · 待核准，未开放'}
   el(x,'strong',o.retired?'Retired · 已停用':!o.eligible?'Hidden, source needs review · 已隐藏，请核对来源':state[o.decision])
   if(o.retired)continue
   const links=data.namedAccess?recipientsFor(data,o):[]
   const staleLinks=links.some(l=>!l.valid)
   if(links.length){
    linked(x,links)
    if(staleLinks)el(x,'strong','Contact access changed. Save a new hidden version and approve contacts again. · 联系人权限已变化，请保存新的隐藏版本并重新核准。')
   }
   if(workFilter&&String(workFilter.version)!==o.archiveVersion&&o.decision!=='open')continue
   const actions=row(x)
   if(openWork&&o.code)button(actions,'Open registered work · 查看入库作品',()=>openWork(o.code,o.tier===3?'D':'O'))
   if((o.eligible&&!staleLinks)||o.decision==='open'){
    const cmd=o.decision==='open'?'hide':o.decision==='pending'?'approve':'open'
    const labels={approve:'Approve work · 核准作品',open:'Open to buyers · 向买家开放',hide:'Hide work · 对买家隐藏'}
    const confirmLabels={approve:'Confirm approval · 确认核准',open:'Confirm opening · 确认开放',hide:'Confirm hide · 确认隐藏'}
    const review=el(x,'section')
    const paths=Object.fromEntries(all.filter(r=>!r.retired&&r.code===o.code&&r.decision==='open').map(r=>[r.id,[r.version,r.stamp]]))
    const trigger=button(actions,labels[cmd],()=>{
     if(!canLeave())return
     if(editingLinks){load();return}
     for(const section of list.querySelectorAll('.bq-visibility > section'))section.replaceChildren()
     const editor=main.querySelector('form')
     if(editor)editor.inert=true
     review.replaceChildren()
     let readLinks
     if(cmd==='hide'){
      el(review,'p','Hide all open versions of this work across tiers? Existing inquiries are retained. · 隐藏此作品全部已开放级别？既有咨询记录会保留。')
      literal(review,Object.keys(paths).join(' / '))
     }else{
      currentFacts(review,o)
      el(review,'p',cmd==='approve'?'Approval keeps this version hidden. Check both languages and image rights. · 核准后仍隐藏，请核对双语资料与图像授权。':data.namedAccess?'Open only to the contacts listed above. · 仅向上方所列联系人开放。':'Sample accounts only · 仅模拟账户')
     }
     if(!client.sampleCatalog&&o.image?.startsWith('site/'))el(review,'small','Already on the public site. Hiding here does not withdraw that image. · 此图已在官网公开，此处隐藏不影响官网。')
     if(cmd==='approve'&&data.namedAccess){
      readLinks=recipientPicker(review,o,search=>staffCall(client,{op:salonOnly?'salon_contacts':'contacts',scope:'buyers',search}),alive,()=>{editingLinks=true;dirty=true})
     }
     const bar=row(review)
     const cancel=button(bar,'Cancel · 取消',()=>{if(editor)editor.inert=false;editingLinks=false;dirty=!!editor?.dataset.edited;review.replaceChildren();trigger.focus()})
     const ok=button(bar,confirmLabels[cmd],()=>{
      const selection=readLinks?readLinks():{}
      if(selection&&(!editor?.dataset.edited||canLeave()))save({...selection,op:'visibility',confirmed:true,id:o.id,version:o.version,stamp:o.stamp,paths,decision:cmd})
     },'')
     if(cmd!=='hide'){
      ok.disabled=true
      const image=el(review,'div')
      review.prepend(image)
      attachment(image,client,o.image,()=>{ok.disabled=false})
     }
     cancel.focus()
    },'')
   }
   if(!salonOnly&&o.active&&!client.visibilityReview)button(actions,'Retire · 停用',()=>{
    if(canLeave()&&confirm('Retire this version? 停用此版本？\n'+o.id+' / v'+o.version))save({op:'retire',id:o.id,version:o.version,confirmed:true})
   })
  }
  if(client.sampleCatalog){
   el(list,'p','Sample only. Sign out to reset. · 仅限模拟，退出重置。')
  }else if(!clientFilter&&!client.visibilityReview)offerForm(main,client,data.sources,data.offers,payload=>{
   if(!editingLinks||canLeave())save(payload)
  })
 }
 function draw(){
  view()
  const r=receipts.find(x=>x.id===receiptId)
  const l=r?.lines.find(x=>x.line===line)
  if(l&&!r.summary){detail(r,l);return}
  receiptId=null
  heading(main,'Daily desk · 今日工作台')
  el(main,'small','Item counts follow your contact and search. Dates use this device’s calendar. · 以下按咨询明细计数，随联系人和搜索范围更新。日期以本机为准。')
  const timestamp=el(main,'div')
  const shortcuts=el(main,'div','','bq-daily')
  const bar=row(main)
  const search=field(bar,'Contact, work or reference · 联系人、作品或编号','input',{type:'search',value:query,maxLength:160})
  const state=select(bar,'Queue · 咨询状态',filters);state.value=filter
  if(contact){
   literal(bar,contacts.find(x=>x.id===contact)?.email||contact)
   button(bar,'Clear contact · 清除联系人筛选',()=>{contact='';visible=20;load()})
  }
  const totals=new Map()
  for(const key of daily){
   const choose=button(shortcuts,'',()=>{
    state.value=state.value===key?'all':key
    change()
   })
   const value=el(choose,'strong')
   el(choose,'span',filters[key])
   totals.set(key,{choose,value})
  }
  const count=el(main,'p','','bq-count')
  count.setAttribute('role','status')
  const list=el(main,'section','','bq-list')
  const more=button(main,'Load older requests · 显示更多咨询',()=>{
   if(server)return update(true)
   const start=visible
   visible+=20
   show()
   list.children[start]?.querySelector('button')?.focus()
  })
  let server=!!page?.desk
  function change(delay=0){
   visible=20
   query=search.value;filter=state.value
   if(!server){show();return}
   clearTimeout(searchTimer)
   const token=++requestId
   // Leave the input active. Superseded reads cannot repaint this view.
   pending()
   searchTimer=setTimeout(()=>{if(token===requestId&&alive())update(false)},delay)
  }
  function pending(){
   status('')
   more.hidden=true
   list.replaceChildren()
   count.textContent='Checking matching items… · 正在核对匹配的咨询…'
   for(const [key,{choose,value}] of totals){
    value.textContent='—'
    choose.setAttribute('aria-pressed',String(filter===key))
   }
  }
  async function update(append){
   const token=++requestId,prior=append?page:null
   const active=()=>token===requestId&&alive()&&list.isConnected
   const start=prior?.rows.length||0
   pending()
   try{
    const result=await readDeskPage(client,{contact,filter,query,prior,alive:active})
    if(!active()||!result)return
    receipts=result.receipts
    page=result.desk?result:null
    server=!!page
    checkedAt=new Date()
    show()
    if(result.refreshed)status('Activity changed. Updated from the first item. · 咨询有更新，已从首条重新载入。')
    if(append)list.children[result.refreshed?0:start]?.querySelector('button')?.focus()
   }catch(e){
    if(!active())return
    page=null;receipts=[]
    if(['42501','PGRST301','PGRST303'].includes(e?.code)){
     loaded=false;view()
     status('Access unavailable. Check your account. · 无法访问，请核对账户。')
    }else{
     count.textContent='Unable to verify these results. Refresh to retry. · 暂时无法核对结果，请刷新重试。'
    }
   }
  }
  function show(){
   list.replaceChildren()
   timestamp.replaceChildren()
   if(checkedAt)dated(timestamp,'Last full check · 上次核对全部咨询',date(checkedAt))
   const day=page?.day||today()
   const {rows,counts,total=rows.length}=page||queueView(receipts,{filter,contact,query,day})
   for(const [key,{choose,value}] of totals){
    value.textContent=counts[key]
    choose.setAttribute('aria-pressed',String(filter===key))
   }
   const showing=server?rows.length:Math.min(rows.length,visible)
   count.textContent='Showing '+showing+' of '+total+(total===1?' item':' items')+' · 已显示 '+showing+' 条，共 '+total+' 条'
   more.hidden=showing>=total
   if(!rows.length)el(list,'p',receipts.length||query||contact||filter!=='all'?'No matching items · 未找到匹配咨询':'No requests yet · 暂无咨询')
   for(const {r,l,s,item,rank} of rows.slice(0,showing)){
    const card=el(list,'div','','bq-item')
    if(rank<3)card.dataset.action=['reply','due','unassigned'][rank]
    const identity=el(card,'div')
    literal(identity,join(formatContact(r),r.project.city),'strong')
    literal(identity,join(date(r.created),r.id,'#'+l.line),'small')
    const days=Math.floor((Date.now()-Date.parse(r.created))/86400000)
    if(!closed(l.status)&&days>0)el(identity,'small',days+' days since submission · 提交至今 '+days+' 天')
    el(identity,'small',confirmedLink(r))
    const what=el(card,'div')
    literal(what,title(s),'strong');el(what,'small',kind(item,s))
    if(item.placement)literal(what,item.placement,'small')
    if(l.archive)literal(what,join(l.archive.code,l.archive.series),'small')
    if(l.changed)el(what,'small','Version changed · 版本已变更','bq-warn')
    const who=el(card,'div')
    el(who,'strong',labels[l.status])
    if(r.coordinator)literal(who,r.coordinator,'small')
    else if(!closed(l.status))el(who,'small','Needs an owner · 待认领','bq-warn')
    if(l.followUp&&!closed(l.status))dated(who,'Follow up · 跟进',l.followUp,l.followUp<=day?'bq-warn':'')
    if(waiting(l))el(who,'small','Buyer replied · 买家已回复','bq-warn')
    if(l.lastBuyerAt)dated(who,'Last buyer message · 买家来信',date(l.lastBuyerAt))
    if(!closed(l.status))el(who,'small',nextStep(r,l,day),'bq-next')
    const open=button(card,'Open · 查看',()=>{
     const openDetail=()=>{receiptId=r.id;line=l.line;draw();focus(main.querySelector('h3'))}
     return operation(async()=>{
      status('Opening request… · 正在打开…')
      const current=await readCase(client,r,l.line,contact)
      if(!alive())return
      receipts=receipts.map(x=>x.id===r.id?current:x)
      status('');openDetail()
      requestAnimationFrame(()=>{if(alive()&&receiptId===r.id)focus(main.querySelector('h3'))})
     })
    })
    open.dataset.ref=r.id+'/'+l.line
    open.setAttribute('aria-label','Open / 查看 '+title(s)+' #'+l.line+' / '+r.id)
   }
  }
  state.onchange=()=>change()
  search.oninput=()=>change(250)
  show()
 }
 function detail(r,l){
  const item=itemFor(r,l),s=l.snapshot
  const tools=row(main)
  button(tools,'← Back to list · 返回列表',async()=>{
   if(!canLeave())return
   receiptId=null
   if(page){
    await load()
    if(!alive()||!loaded)return
   }else{
    receipts=receipts.map(x=>x.id===r.id?deskSummary(x):x)
    draw()
   }
   const prev=[...main.querySelectorAll('[data-ref]')].find(x=>x.dataset.ref===r.id+'/'+l.line)
   ;(prev||main.querySelector('input')).focus()
  })
  if(r.lines.length>1){
   const sibling=select(tools,'Project item · 项目明细',Object.fromEntries(r.lines.map(other=>[other.line,join('#'+other.line,title(other.snapshot))])))
   sibling.value=String(line)
   sibling.onchange=()=>{
    if(!canLeave()){sibling.value=String(line);return}
    line=Number(sibling.value);draw();focus(main.querySelector('h3'))
   }
  }
  const head=heading(main,formatContact(r))
  head.className='literal'
  literal(main,join(r.project.city,r.project.kind,r.project.locale,r.id,'rev '+r.rev,date(r.created)))
  el(main,'strong',confirmedLink(r))
  if(r.contactId){
   literal(main,r.contactId,'small')
   if(revealContact){
    const link=button(tools,'Open CRM contact · 查看客户档案',async()=>{
     if(!alive()||busy)return
     if(link.disabled)return
     link.disabled=true
     status('Verifying contact… · 正在核对联系人…')
     let opened
     try{opened=await revealContact(r,link)}
     catch{
      if(alive()&&link.isConnected){status('Could not load contact. Try again. · 无法加载联系人，请重试。');feedback.focus()}
      return
     }finally{link.disabled=false}
     if(!alive()||!link.isConnected)return
     if(opened)status('')
     else{
      status('Contact no longer matches. Refresh Members & CRM to verify. · 联系人信息已变化，请刷新成员与客户后核对。')
      feedback.focus()
     }
    })
   }
  }
  else{
   const matches=(r.candidates||[]).filter(c=>r.email&&c.email===r.email&&['registered','approved'].includes(c.state))
   if(matches.length){
    const links=row(main)
    const candidate=select(links,'Verify association · 核实关联',{'':'Select CRM contact · 请选择联系人',...Object.fromEntries(matches.map(c=>[c.id,join(c.person,c.org,c.email,c.id)]))})
    candidate.required=true
    button(links,'Link verified account · 关联已核实的账户',()=>{
     if(candidate.reportValidity()&&confirm('Confirm this CRM association? 确认关联至此联系人？\n'+candidate.selectedOptions[0].text))
      save({op:'link',id:r.id,rev:r.rev,contactId:candidate.value})
    })
   }else el(main,'small','No matching verified contact. Keep in restricted intake. · 无可核实的联系人，保留在受限收件箱。')
  }
  if(l.archive){
   const work=l.archive,links=row(main)
   literal(links,join(work.code,work.series,'Submitted · 咨询时 v'+work.submittedVersion,'Current · 当前 v'+work.version),'strong')
   if(work.visibility!=='active')el(links,'small','Inactive archive record · 档案已停用','bq-warn')
   else if(openWork)button(links,'Open registered work · 查看入库作品',()=>{
    if(alive()&&!busy)openWork(work.code,work.kind)
   })
   else if(client.sampleCatalog)button(links,'Open registered work · 查看入库作品',()=>{
    const modal=el(main,'dialog')
    modal.setAttribute('aria-label','Sample archive · 模拟档案')
    heading(modal,'Sample archive · 模拟档案')
    literal(modal,join(work.code,work.series,title(s)))
    literal(modal,join(s.id,'v'+s.version,kind(item,s)))
    el(modal,'p','Fictional reference only. The live Studio opens its existing registration and evidence dialog here. · 示例档案，正式版将打开现有入库记录与佐证。')
    button(modal,'Close · 关闭',()=>modal.close())
    modal.onclose=()=>modal.remove()
    modal.showModal()
   })
  }else el(main,'small','Archive link unavailable · 暂无匹配的入库档案','bq-warn')
  const assignment=row(main)
  el(assignment,'strong',labels[l.status])
  if(r.coordinator)literal(assignment,r.coordinator)
  else if(!closed(l.status))button(assignment,'Claim this project · 认领此项目',()=>save({op:'claim',id:r.id,rev:r.rev}),'')
  if(r.assignments?.length){
   const log=el(main,'details')
   el(log,'summary','Assignment history · 分配记录')
   for(const a of r.assignments)literal(log,join(date(a.at),a.by,'→ '+a.to,a.reason))
  }
  if(r.canRespond&&!closed(l.status)){
   if(r.assignees?.length){
    const move=el(main,'details')
    el(move,'summary','Transfer project · 转交整个项目')
    const {f,send}=form(move,'Confirm transfer · 确认转交',()=>{
     if(confirm('Transfer every item to '+to.selectedOptions[0].text+'? You will no longer reply. 转交后您将无法回复。'))
      save({op:'assign',id:r.id,rev:r.rev,to:to.value,text:why.value.trim(),confirmed:true})
    })
    f.dataset.op='assign'
    const to=select(f,'Existing CRM owner · 现有负责人',{'':'Select owner · 选择负责人',...Object.fromEntries(r.assignees.map(a=>[a.uid,a.email]))})
    to.required=true
    const why=promptText(f,'Internal handoff · 内部交接说明');why.maxLength=500
    send()
   }else el(main,'small','No other authorized CRM owner · 暂无其他可转交的负责人')
  }
  const grid=el(main,'div','','bq-grid')
  const submitted=el(grid,'section')
  heading(submitted,'As submitted · 提交内容')
  specification(submitted,item,s)
  if(item.notes)literal(submitted,item.notes)
  const original=el(submitted,'details')
  el(original,'summary','Terms at submission · 提交时的说明')
  currentFacts(original,s)
  trail(submitted,l)
  const facts=el(grid,'section')
  heading(facts,'Current reference · 当前资料')
  const reference=el(facts,'div')
  const request=async()=>{
   reference.textContent='Loading… · 加载中…'
   try{
    const live=await staffCall(client,{op:'catalog',reference:s.id})
    if(!alive()||!reference.isConnected)return
    const now=live.find(x=>x.id===s.id)
    reference.replaceChildren()
    if(!now||now.version!==s.version||l.changed)el(reference,'p','Changed. Ask the buyer for a new request before specialist review. · 资料已变更，专项审核前请买家重新提交。','bq-warn')
    if(!now){el(reference,'small','No current buyer reference · 暂无已开放资料');return}
    literal(reference,join(title(now),'v'+now.version),'strong')
    attachment(reference,client,now.image)
    currentFacts(reference,now)
    if(r.canRespond&&l.status==='artist'&&s.tier===2&&item.intent==='physical'&&!l.changed&&now.version===s.version)
     brief(reference,item,now)
   }catch{
    if(!alive()||!reference.isConnected)return
    reference.replaceChildren()
    button(reference,'Unable to load. Retry · 暂时无法载入，重试',request)
   }
  }
  request()
  privateLog(facts,l)
  const actions=el(grid,'div')
  if(closed(l.status))el(actions,'p','This item is closed · 此项已结束')
  else if(!r.coordinator)el(actions,'p','Claim this project before review · 请先认领项目再处理')
  else if(!r.canRespond)el(actions,'p','Only the assigned owner can respond · 仅认领的负责人可回复')
  else workflow(actions,r,l,item,save)
 }
 function brief(p,item,s){
  // No free-form buyer text, address, CRM contact, or private staff notes.
  const place=field(p,'Anonymized placement for artist · 给艺术家的匿名摆放位置','input',{maxLength:120,required:true})
  button(p,'Open concept card · 打开构图审核卡',()=>{
   if(!place.reportValidity()||!place.value.trim())return
   const modal=el(p,'dialog')
   modal.setAttribute('aria-label','Artist concept / 构图审核')
   button(modal,'Close × · 关闭 ×',()=>modal.close())
   modal.onclose=()=>modal.remove()
   heading(modal,'Concept review only · 仅审核构图方案')
   literal(modal,join(title(s),s.source,'v'+s.version))
   attachment(modal,client,s.image)
   literal(modal,place.value.trim())
   literal(modal,dimension(item.size,item.unit))
   el(modal,'p',frames[item.frame])
   el(modal,'p','Can this T2 composition proceed to proposal at this scale? Frame shown as a preference only. No physical piece is being certified. · 此 T2 构图及尺寸能否进入提案？画框仅为意向。此审核不认证成品。')
   modal.showModal()
  })
 }
 return {
  openPaths(work,person){
   if(reviewOnly||!canLeave())return
   workFilter=work;clientFilter=person;offers=true;receiptId=null
   details.open=true;summary.focus();details.scrollIntoView({block:'start'});load()
  },
  updateContacts(next,reveal){contacts=next;revealContact=reveal},
  openContact(id){
   if(!canLeave())return
   receiptId=null;contact=id;query='';filter='all';offers=false
   details.open=true;summary.focus();details.scrollIntoView({block:'start'});load()
  }
 }
}
