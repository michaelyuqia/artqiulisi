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
const intent=new URLSearchParams(location.search).get('entry')||localStorage.getItem('qs-entry')
const roles={partner:'Private viewing / Partner · 私享厅或机构合作方',photographer:'Photographer · 摄影师',media:'Media · 媒体',admin:'Administrator · 管理员'}
const states={pending:'Pending · 待审核',registered:'Collectors · 已注册藏家',approved:'Approved · 已通过',rejected:'Declined · 已拒绝'}
const scope={partner:'Private access requires owner approval · 私享项目须经负责人审批',admin:'Full studio administration · 工作室全局管理权限',media:'Own uploads only · 仅本人上传',photographer:'Own uploads only · 仅本人上传'}
export function entryModes(){
 const login=get('login')
 for(const button of get('modes').children)button.onclick=()=>{
  const mode=login.dataset.mode=button.dataset.mode
  for(const b of get('modes').children)b.setAttribute('aria-pressed',String(b===button))
  get('hint').textContent={
   login:'Use your password or verify your email · 使用密码登录，或通过邮箱验证',
   collector:'Verify your email to open a collector account. Private rooms require approval. · 验证邮箱后可开通藏家账号。私享厅需另行审批。',
   team:'Viewing guests choose Private viewing / Partner after verification. Enter the project name and apply for approval. · 观展来宾验证邮箱后，请选「私享厅或机构合作方」，填写项目名并提交审批。'
  }[mode]
  get('pwbox').hidden=get('password-login').hidden=login.elements.password.disabled=mode!=='login'
  get('password-login').type=mode==='login'?'submit':'button'
  get('email-login').className=mode==='login'?'ghost':''
  get('email-login').textContent=mode==='login'?'First visit or forgot password · 首次登录或忘记密码':'Verify email to continue · 验证邮箱并继续'
 }
 get('modes').firstElementChild.click()
}
export async function application(client,session,collector,valid,reopen){
 const box=get('portal')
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
export async function contacts(client,valid,assignments,memberActions){
 const box=get('crm')
 const root=document.createElement('article')
 box.hidden=false;box.replaceChildren(root)
 const reload=()=>contacts(client,valid,assignments,memberActions)
 const {data,error}=await client.rpc('qs_portal',{p:{op:'list'}})
 if(!valid()||!root.isConnected)return
 if(error){root.textContent='Application review requires owner access · 仅负责人可审核申请';return}
 node(root,'h2','Applications & contacts · 申请与联系人')
 const pending=data.filter(r=>r.state==='pending'&&r.requested!=='collector')
 const outstanding=pending.filter(r=>r.mail!=='accepted').length
 const rooms=pending.filter(r=>r.project==='Dallas'&&r.requested==='partner'&&r.sms_state!=='accepted').length
 node(root,'p','待审批 '+pending.length+'　邮件未确认 '+outstanding+'　Dallas 短信未确认 '+rooms+' · Pending '+pending.length+'　Email unconfirmed '+outstanding+'　Dallas SMS unconfirmed '+rooms,{role:'status'})
 node(root,'small','服务商接收后仍可能未送达。请以此处的申请为准。 · Provider acceptance does not guarantee delivery. Check this queue for all requests.')
 const bar=node(root,'div',null,{className:'crm-bar'})
 const search=node(bar,'input',null,{type:'search',placeholder:'Name, email, organization or project · 姓名、邮箱、机构或项目'})
 const filter=choice(bar,'Status · 状态','state',{all:'All · 全部',...states})
 filter.value=data.some(r=>r.state==='pending')?'pending':'all'
 node(bar,'button','Refresh · 刷新',{onclick:reload})
 const count=node(root,'p'),list=node(root,'section')
 function draw(){
  list.replaceChildren()
  const rows=data.filter(r=>(filter.value==='all'||r.state===filter.value)&&[r.person,r.email,r.phone,r.org,r.project_name||r.project,r.requested].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
  count.textContent=rows.length+' / '+data.length
  for(const r of rows){
   const card=node(list,'details')
   const head=node(card,'summary')
   node(head,'strong',[r.person,r.org,r.project_name||r.project].filter(Boolean).join('  /  '),{className:'literal'})
   node(head,'span',roles[r.requested]||'Collector · 藏家')
   node(head,'small',states[r.state])
   node(card,'p',r.email+'  ·  '+r.created.slice(0,10)+'  ·  '+(r.current||'—'),{className:'literal'})
   if(memberActions&&r.current)card.append(memberActions({email:r.email,role:r.current}))
   if(r.phone)node(card,'p',r.phone,{className:'literal'})
   for(const value of [r.purpose,r.proof,r.decision])if(value)node(card,'p',value,{className:'literal'})
   if(r.state!=='pending')continue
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
 search.oninput=filter.onchange=draw;draw()
}
