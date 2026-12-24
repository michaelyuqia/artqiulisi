import {mountBuyerDesk} from './buyer-desk.mjs'
import {viewing} from './viewing.mjs'
const get=id=>document.getElementById(id)
const node=(parent,tag,text,attrs={})=>{
 const x=Object.assign(document.createElement(tag),attrs)
 if(text!=null)x.textContent=text
 parent.append(x)
 return x
}
const field=(form,label,name,attrs={},tag='input')=>node(node(form,'label',label),tag,null,{name,required:true,...attrs})
const choice=(form,label,name,items)=>{
 const select=field(form,label,name,{},'select')
 for(const [id,text] of Object.entries(items))select.add(new Option(text,id))
 return select
}
let intent=new URLSearchParams(location.search).get('entry')||localStorage.getItem('qs-entry')
const roles={partner:'Private viewing / Partner · 私享厅或机构合作方',photographer:'Photographer · 摄影师',media:'Media · 媒体',admin:'Administrator · 管理员'}
const states={pending:'Pending · 待审核',registered:'Collectors · 已注册藏家',approved:'Approved · 已通过',rejected:'Declined · 已拒绝'}
const scope={partner:'Private access requires owner approval · 私享项目须经负责人审批',admin:'Full studio administration · 工作室全局管理权限',media:'Own uploads only · 仅本人上传',photographer:'Own uploads only · 仅本人上传'}
export function entryModes(){
 const login=get('login')
 for(const button of get('modes').children)button.onclick=()=>{
  const mode=login.dataset.mode=button.dataset.mode
  const salon=mode==='collector', password=mode!=='team'
  get('entry-title').textContent=salon?'The Collector’s Salon · 藏家雅集':'Studio access · 工作室入口'
  get('username-label').textContent=salon?'Username (email address) · 用户名（邮箱）':'Email · 邮箱'
  login.elements.email.autocomplete='username'
  if(!password)login.elements.password.value=''
  get('password-login').textContent=salon?'Sign in to the Salon · 登录藏家雅集':'Sign in · 密码登录'
  for(const b of get('modes').children)b.setAttribute('aria-pressed',String(b===button))
  get('hint').textContent={
   login:'Use your password or verify your email · 使用密码登录，或通过邮箱验证',
   collector:'For private collections and commercial projects. Team accounts open Studio. · 私人收藏与商业空间选作。团队账号将进入工作室。',
   team:'Viewing guests choose Private viewing / Partner after verification. Enter the project name and apply for approval. · 观展来宾验证邮箱后，请选「私享厅或机构合作方」，填写项目名并提交审批。'
  }[mode]
  get('pwbox').hidden=get('password-login').hidden=login.elements.password.disabled=!password
  get('password-login').type=password?'submit':'button'
  get('email-login').className=password?'ghost':''
  get('email-login').dataset.label=salon?'Register or reset password by email · 邮箱注册或重设密码':mode==='login'?'First visit or forgot password · 首次登录或忘记密码':'Verify email to continue · 验证邮箱并继续'
  if(!get('email-login').dataset.sending)get('email-login').textContent=get('email-login').dataset.label
 }
 const mode=new URLSearchParams(location.search).get('entry')
 const tabs=get('modes')
 ;([...tabs.children].find(b=>b.dataset.mode===mode)||tabs.firstElementChild).click()
}
export async function application(client,session,collector,valid,reopen){
 const box=get('portal')
 if(get('login')?.dataset?.mode==='collector')intent='collector'
 const {data,error}=await client.rpc('qs_portal',{p:{}})
 if(!valid())return
 box.hidden=false
 if(error){box.textContent='Unable to load account · 无法读取账户，请重新登录';return}
 const panel=node(box,'details')
 panel.open=!collector||data.state==='pending'||intent==='team'
 node(panel,'summary',data.state==='pending'?states.pending:'Account & project access · 账户与项目申请')
 if(data.state&&data.state!=='registered'){
  node(panel,'h3',states[data.state])
  node(panel,'p',roles[data.role])
  node(panel,'p',[data.project,data.decision].filter(Boolean).join(' — '),{className:'literal'})
  if(data.state==='pending'){
   node(panel,'button','Refresh status · 刷新状态',{onclick:()=>reopen(session)})
   return
  }
 }
 const f=node(panel,'form',null,{method:'post'})
 const role=choice(f,'Access requested · 选择身份','role',{...(!collector?{collector:'Collector · 藏家'}:{}),...roles})
 role.value=collector||(intent||session.user.user_metadata?.entry)==='team'?'partner':'collector'
 field(f,'Full name · 姓名','person',{minLength:2,maxLength:100,autocomplete:'name'})
 const group=node(f,'fieldset')
 field(group,'Organization or studio · 机构或工作室','org',{minLength:2,maxLength:150,autocomplete:'organization'})
 const project=field(group,'Project name · 申请的项目名称','project',{maxLength:80,placeholder:'Studio'})
 const phone=field(group,'Mobile with country code · 联系电话（含国家区号）','phone',{type:'tel',placeholder:'+1 202 555 0100',autocomplete:'tel',maxLength:30})
 field(group,'What do you need access to and why? · 申请用途及工作范围（至少 10 字）','purpose',{minLength:10,maxLength:800},'textarea')
 field(group,'Official profile or portfolio · 机构人员页或作品集链接','proof',{type:'url',placeholder:'https://',pattern:'https://.+',maxLength:500})
 node(group,'small','Provide evidence of your affiliation. Do not include ID documents. · 请提供能证明身份的页面，不要提交身份证件。')
 const info=node(f,'p'),submit=node(f,'button'),msg=node(f,'small','',{role:'status'})
 role.onchange=()=>{
  project.placeholder=role.value==='partner'?'Project name on your invitation · 邀请中的项目名':'Studio'
  phone.parentElement.hidden=phone.disabled=role.value!=='partner'
  const self=role.value==='collector'
  group.disabled=group.hidden=self
  info.textContent=scope[role.value]||'No review required · 无需审批'
  submit.textContent=self?'Open collector account · 开通藏家账号':'Submit for review · 提交申请'
 }
 role.onchange()
 f.onsubmit=async e=>{
  e.preventDefault()
  if(submit.disabled)return
  const p={...Object.fromEntries(new FormData(f)),op:'apply'}
  if(p.project)p.project=p.project.trim()
  if(p.phone&&!/^[+][1-9][0-9]{7,14}$/.test(p.phone.replace(/[ ().-]/g,''))){
   msg.textContent='Include + and country code · 请加上 + 和国家区号';phone.focus();return
  }
  submit.disabled=true
  const {error}=await client.rpc(p.role==='collector'?'qs_portal':'qs_apply',{p})
  if(!valid())return
  if(error){submit.disabled=false;msg.textContent='Check your project, evidence and existing permissions · 请核对项目名、证明链接及已有权限';return}
  localStorage.removeItem('qs-entry')
  await reopen(session)
 }
}
const buyerDesks=new WeakMap()
export async function contacts(client,valid,assignments,memberActions,{buyerOnly=false,openWork,buyerWork}={}){
 const box=get('crm')
 const root=document.createElement('article')
 // Re-authorize on every visit without throwing away a pending private reply.
 let previous=box.querySelector(':scope > .buyer-inquiries')
 if(previous)previous.hidden=true
 box.hidden=false;box.replaceChildren(...(previous?[previous]:[]),root)
 const reload=()=>contacts(client,valid,assignments,memberActions,{buyerOnly,openWork,buyerWork})
 const alive=()=>valid()&&root.isConnected
 const staged=typeof __QS_SALON_ONLY__!=='undefined'&&__QS_SALON_ONLY__
 if(staged&&buyerOnly){stop();return}
 let legacy=staged
 const fetchPage=async query=>{
  if(legacy){
   const {data,error}=await client.rpc('qs_portal',{p:{op:'list'}})
   if(error||!Array.isArray(data))throw error||Error('Invalid directory')
   const pending=data.filter(r=>r.state==='pending'&&r.requested!=='collector')
   const state=query.state||(pending.length?'pending':'all')
   const term=(query.search||'').toLowerCase()
   const rows=data.filter(r=>(state==='all'||r.state===state)&&
    [r.person,r.email,r.phone,r.org,r.project_name||r.project,r.requested].join(' ').toLowerCase().includes(term))
   return {rows,state,more:false,pending:pending.length,unsent:pending.filter(r=>r.mail!=='accepted').length,
    rooms:pending.filter(r=>r.project==='Dallas'&&r.requested==='partner'&&r.sms_state!=='accepted').length}
  }
  if(typeof __QS_SALON_ONLY__!=='undefined'&&__QS_SALON_ONLY__){
   throw Error('Private inquiries disabled')
  }else{
  const {data,error}=await client.rpc('qs_buyer',{p:{op:'contacts',scope:buyerOnly?'buyers':'studio',...query}})
  if(error)throw error
  if(!Array.isArray(data?.rows)||data.rows.length>25)throw Error('Invalid contact page')
  return data
  }
 }
 function stop(){
  if(!alive())return
  box.replaceChildren(root);root.replaceChildren()
  node(root,'p','Unable to verify owner access. Check your connection and account. · 无法验证负责人权限，请检查网络和账号。',{role:'alert'})
  node(root,'button','Retry · 重试',{type:'button',onclick:reload})
 }
 const start=node(root,'p','Checking Studio access… · 正在核实权限…',{role:'status'})
 let page
 try{page=await fetchPage({})}catch(e){
  if(!(typeof __QS_SALON_ONLY__!=='undefined'&&__QS_SALON_ONLY__)&&alive()&&!buyerOnly&&!legacy&&e?.code==='42501'){
   let grant
   try{grant=await client.rpc('qs_buyer',{p:{op:'salon'}})}catch{stop();return}
   if(!alive())return
   if(!grant?.error&&grant?.data?.customize===true){
    if(previous&&!previous.salonOnly){previous.remove();previous=null}
    const host=previous||document.createElement('div')
    root.remove()
    if(!previous){
     host.salonOnly=true
     host.className='buyer-inquiries'
     box.prepend(host)
     buyerDesks.set(host,mountBuyerDesk(host,client,valid,[],{salonOnly:true,openWork}))
    }
    host.hidden=false
    if(buyerWork||!previous)buyerDesks.get(host).openPaths(buyerWork)
    return
   }
  }
  // Only the existing full Studio contacts view can use the pre-rollout owner RPC.
  // No fallback on authorization, network or unexpected response errors.
  if(!alive()||buyerOnly||e?.code!=='PGRST202'){stop();return}
  legacy=true
  try{page=await fetchPage({})}catch{stop();return}
 }
 if(!alive())return
 start.remove()
 if(previous?.salonOnly){previous.remove();previous=null}
 const host=previous||document.createElement('div')
 if(legacy)node(root,'p','Buyer inquiries unavailable. Existing Studio contacts are shown. · 买家咨询尚未启用，当前显示原工作室联系人。',{role:'status'})
 if(!(typeof __QS_SALON_ONLY__!=='undefined'&&__QS_SALON_ONLY__)&&!legacy&&!previous){
  host.className='buyer-inquiries'
  box.prepend(host)
  buyerDesks.set(host,mountBuyerDesk(host,client,valid,page.rows,{reviewOnly:buyerOnly&&!client.sampleCatalog&&!client.visibilityReview,openWork}))
 }
 const buyers=legacy?null:buyerDesks.get(host)
 if(buyers&&!buyerOnly){
  const customize=node(root,'button','Customize Collector’s Salon · 定制藏家雅集',{type:'button',onclick:()=>buyers.openPaths()})
  box.prepend(customize)
 }
 host.hidden=legacy
 node(root,'h2',buyerOnly?'Qiuli Si contacts · 工作室联系人':'Applications & contacts · 申请与联系人')
 const totals=node(root,'p','',{role:'status'})
 totals.hidden=buyerOnly
 if(!buyerOnly)node(root,'small','服务商接收后仍可能未送达。请以此处的申请为准。 · Provider acceptance does not guarantee delivery. Check this queue for all requests.')
 const bar=node(root,'div',null,{className:'crm-bar'})
 const search=node(bar,'input',null,{type:'search',maxLength:160,placeholder:'Name, email, organization or project · 姓名、邮箱、机构或项目'})
 search.setAttribute('aria-label','Search CRM contacts · 查找联系人')
 const options=buyerOnly?{registered:states.registered,approved:states.approved}:states
 const filter=choice(bar,'Status · 状态','state',{all:'All · 全部',...options})
 filter.value=page.state
 const find=node(bar,'button','Search · 查找',{type:'button',onclick:()=>load()})
 node(bar,'button','Refresh · 刷新',{type:'button',onclick:reload})
 const count=node(root,'p','',{role:'status',tabIndex:-1}),list=node(root,'section'),cards=new Map()
 const more=node(root,'button','Load more contacts · 加载更多联系人',{type:'button',onclick:()=>load(true)})
 let version=0,timer,rows=[],cursor=null,opening=0
 const denied=e=>['42501','PGRST301','PGRST303'].includes(e?.code)
 function draw(result,append=false){
  if(!append){list.replaceChildren();cards.clear();rows=[]}
  for(const r of result.rows){
   if(!cards.has(r.id))addCard(r)
   if(!rows.some(x=>x.id===r.id))rows.push(r)
  }
  cursor=result.more?result.rows.at(-1)?.id:null
  more.hidden=!cursor
  more.disabled=false
  const {pending,unsent,rooms}=result
  if(!buyerOnly)totals.textContent='待审批 '+pending+'　邮件未确认 '+unsent+'　Dallas 短信未确认 '+rooms+' · Pending '+pending+'　Email unconfirmed '+unsent+'　Dallas SMS unconfirmed '+rooms
  count.textContent=rows.length?'Showing '+rows.length+(rows.length===1?' contact':' contacts')+' · 已显示 '+rows.length+' 位联系人':'No matching contacts · 没有匹配的联系人'
  buyers?.updateContacts(rows,reveal)
 }
 async function load(append=false){
  clearTimeout(timer)
  if(!alive()||append&&!cursor)return
  const current=++version
  opening++
  more.disabled=true
  count.textContent='Searching… · 查找中…'
  list.setAttribute('aria-busy','true')
  try{
   const result=await fetchPage({state:filter.value,search:search.value.trim(),before:append?cursor:null})
   if(!alive()||current!==version)return
   draw(result,append)
   if(append)count.focus()
  }catch(e){
   if(!alive()||current!==version)return
   if(denied(e)){stop();return}
   more.disabled=!append
   count.textContent='Could not load. Previous results remain. Retry search. · 加载失败，仍显示上次结果，请重试。'
  }finally{if(current===version)list.removeAttribute('aria-busy')}
 }
 // Always recheck the receipt and linked contact on the server, even for a loaded card.
 async function reveal(receipt,origin){
  if(!alive()||!origin.isConnected)return false
  const current=++opening
  let result
  try{result=await fetchPage({contact:receipt.contactId,receipt:receipt.id})}
  catch(e){if(denied(e))stop();throw e}
  if(!alive()||!origin.isConnected||current!==opening)return false
  const [r]=result.rows
  if(result.rows.length!==1||r.id!==receipt.contactId||!r.email||!receipt.email||
    r.email.toLowerCase()!==receipt.email.toLowerCase()||!['registered','approved'].includes(r.state))return false
  clearTimeout(timer);version++;list.removeAttribute('aria-busy');more.disabled=!cursor
  const prior=cards.get(r.id)
  prior?.remove()
  addCard(r)
  const card=cards.get(r.id)
  if(!rows.some(x=>x.id===r.id))count.textContent='Linked contact shown alongside search results · 另显示关联联系人'
  card.open=true
  list.querySelectorAll('[data-buyer-return]').forEach(x=>x.remove())
  const back=node(card,'button','← Back to inquiry · 返回当前咨询',{type:'button',onclick:()=>{
   if(!valid()||!origin.isConnected){back.remove();return}
   host.querySelector('.buyer-desk').open=true
   origin.focus();origin.scrollIntoView({block:'center'})
  }})
  back.dataset.buyerReturn=''
  card.querySelector('summary').after(back)
  card.querySelector('summary').focus()
  card.scrollIntoView({block:'center'})
  return true
 }
 search.oninput=()=>{
  clearTimeout(timer);version++;opening++;more.disabled=true
  timer=setTimeout(()=>load(),300)
 }
 search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find.click()}}
 filter.onchange=()=>load()
 draw(page)
 if(buyerWork&&!get('team').hidden){
  if(buyers)buyers.openPaths(buyerWork)
  else{
   const note=node(root,'article',null,{className:'bq-links',tabIndex:-1})
   root.prepend(note)
   node(note,'strong',buyerWork.code+' · v'+buyerWork.version)
   node(note,'p','Private access is disabled. No contact can be added here yet. Registration never opens a work to buyers. · 私享功能尚未启用，暂时不能关联联系人。入库不会开放作品。')
   node(note,'button','Review work · 核对作品',{type:'button',onclick:()=>openWork(buyerWork.code,buyerWork.kind)})
   note.focus()
  }
 }
 function addCard(r){
   const card=node(list,'details')
   cards.set(r.id,card)
   const head=node(card,'summary')
   node(head,'strong',[r.person,r.org,r.project_name||r.project].filter(Boolean).join('  /  '),{className:'literal'})
   node(head,'span',roles[r.requested]||'Collector · 藏家')
   node(head,'small',states[r.state])
   node(card,'p',r.email+'  ·  '+r.created.slice(0,10)+'  ·  '+(r.current||'—'),{className:'literal'})
   if(buyers&&['registered','approved'].includes(r.state))node(card,'button','Buyer requests · 查看买家咨询',{type:'button',onclick:()=>buyers.openContact(r.id)})
   if(buyers&&(!buyerOnly||client.sampleCatalog||client.visibilityReview)&&r.current==='collector'&&['registered','approved'].includes(r.state))
    node(card,'button','Linked works · 已关联作品',{type:'button',onclick:()=>buyers.openPaths(null,r)})
   if(buyerOnly)return
   if(memberActions&&r.current)card.append(memberActions({email:r.email,role:r.current}))
   if(r.phone)node(card,'p',r.phone,{className:'literal'})
   for(const value of [r.purpose,r.proof,r.decision])if(value)node(card,'p',value,{className:'literal'})
   if(r.state!=='pending')return
   node(card,'small',({queued:'Email queued · 邮件待发送',accepted:'Email accepted by provider · 发信服务已接收',sending:'Sending · 发送中',failed:'Email failed · 邮件发送失败'})[r.mail])
   const room=r.project==='Dallas'&&r.requested==='partner'
   if(room)node(card,'p',({sending:'SMS sending · 短信发送中',accepted:'SMS accepted by provider · 短信服务已接收',failed:'SMS failed · 短信发送失败'})[r.sms_state]||'SMS not sent · 短信尚未发送')
   const grant=room?'Dallas private viewing for 30 days · 授权访问 Dallas 私享厅 30 天':scope[r.requested]
   node(card,'p',grant)
   const f=node(card,'form',null,{method:'post'})
   const verified=field(f,'I checked identity and scope · 已核实身份证明及权限范围','verified',{type:'checkbox',required:false})
   const reason=field(f,'Decision visible to applicant · 审核意见（申请人可见）','decision',{minLength:2,maxLength:500})
   node(f,'button','Decline · 拒绝',{value:'rejected',className:'ghost'})
   const approve=node(f,'button',room?'Approve & open for 30 days · 批准并开通 30 天':'Approve · 批准',{value:'approved',disabled:true})
   verified.onchange=()=>approve.disabled=!verified.checked
   const msg=node(f,'small','',{role:'status'})
   f.onsubmit=async e=>{
    e.preventDefault()
    const op=e.submitter?.value
    if(!op||!confirm([states[op],r.email,roles[r.requested],r.project,op==='approved'?grant:''].join('\n')))return
    for(const b of f.querySelectorAll('button'))b.disabled=true
    const {error}=await client.rpc('qs_portal',{p:{op,id:r.id,decision:reason.value,verified:verified.checked,open_room:room&&op==='approved'}})
    if(!valid())return
    if(error){msg.textContent='Review failed. Refresh and check access. · 审核失败，请刷新核对权限。';return}
    const a=await client.rpc('qs_access')
    if(valid()){if(a.data?.access)assignments(a.data.access);if(room)await viewing(client,valid);await reload()}
   }
 }

}
