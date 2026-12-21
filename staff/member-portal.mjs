import {readShoot} from './shoot-media.mjs'
export function memberPortal({client,email,valid,review,editAccess,hash,room}){
 const node=(parent,tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text)n.textContent=text
  if(cls)n.className=cls
  parent.append(n);return n
 }
 const d=node(document.body,'dialog','','member-desk'),urls=[]
 const alive=()=>valid()&&d.open
 const bar=node(d,'div','','flow-row')
 node(bar,'strong',email,'literal')
 const status=node(d,'p','','flow-status');status.role='status'
 const body=node(d,'div')
 const button=(parent,label,fn)=>{
  const b=node(parent,'button',label,'ghost');b.type='button'
  b.onclick=async()=>{
   if(!alive())return
   b.disabled=true;status.textContent=''
   try{await fn()}catch(e){if(alive()){status.textContent=e.message;status.scrollIntoView({block:'nearest'})}}
   finally{b.disabled=false}
  };return b
 }
 const release=()=>{urls.splice(0).forEach(x=>URL.revokeObjectURL(x))}
 d.onclose=()=>{release();d.remove()}
 button(bar,'关闭 · Close',()=>d.close())
 d.showModal()
 async function load(args={}){
  const {data,error}=await client.rpc('qs_member_desk',{p_email:email,...args})
  if(!alive())return
  if(error)throw Error('账号未验证、权限不足或草稿已更新，请重新打开。 · Check account verification, permissions or draft changes. Reopen to refresh.')
  release();body.replaceChildren()
  node(body,'h2','成员门户 · Member portal')
  node(body,'p',[data.access,...data.roles].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' / ')||'未授权 · No access','literal')
  node(body,'small','管理员视图，修改将记录在您的名下。 · Admin view. Changes are recorded under your account.')
  const actions=node(body,'div','','flow-row')
  if(!data.self)button(actions,'修改权限 · Edit access',()=>{d.close();editAccess()})
  if(data.access==='collector'){
   const [r,requests]=await Promise.all([client.rpc('qs_room',{p:{}}),client.rpc('qs_portal',{p:{op:'list'}})])
   if(!alive())return
   if(r.data?.owner&&Array.isArray(requests.data)){
    const keys=requests.data.filter(x=>x.email===email&&x.project==='Dallas'&&x.requested==='partner'&&x.state==='approved')
    if(!keys.length)node(body,'p','暂无已批准的 Dallas 申请 · No approved Dallas request')
    for(const key of keys){
     const end=r.data.keys?.[key.id],active=end&&Date.parse(end)>Date.now()
     const line=node(body,'div','','flow-row')
     node(line,'span',active?'Dallas / '+new Date(end).toLocaleDateString():'Dallas 未授权 · Dallas inactive')
     if(active&&r.data.live)button(line,'预览展厅 · Preview room',()=>{d.close();room()})
     if(active&&!r.data.live)node(line,'small','展厅已暂停 · Gallery paused')
     const label=active?'撤销访问 · Revoke':'开通 30 天 · Allow 30 days'
     button(line,label,async()=>{
      if(!confirm(email+' — Dallas — '+label))return
      const response=await client.rpc('qs_room',{p:{op:active?'revoke':'allow',id:key.id}})
      if(response.error)throw Error('权限未更改 · Access unchanged')
      if(alive()){room(false);await load()}
     })
    }
   }else node(body,'p','展厅访问由负责人管理 · Room access is managed by the owner')
  }
  const drafts=data.items.filter(x=>!x.card),submitted=data.items.filter(x=>x.card)
  for(const [label,items] of [['草稿 '+drafts.length+' · Drafts '+drafts.length,drafts],['已提交 '+submitted.length+' · Submitted '+submitted.length,submitted]]){
   node(body,'h3',label)
   for(const item of items){
    const line=node(body,'div','','shoot-entry'),head=node(line,'div','','flow-row')
    node(head,'strong',item.title,'literal');node(head,'small',item.changed.slice(0,10))
    if(item.card){button(head,'查看与审核 · Open review',()=>{d.close();review(item.card,item)});continue}
    button(head,'查看与编辑 · View and edit',async()=>{
     const {data:x,error}=await client.rpc('qs_inbox',{p_action:'get',p_id:item.id})
     if(!alive())return
     if(error||x.card||x.rev!==item.rev)throw Error('草稿已更改，请重新打开 · Draft changed. Reopen the portal.')
     const form=node(line,'form');const fields={}
     for(const [key,title,max] of [['title','作品名称 · Title',160],['reference','作品编号 · Reference',120],['credit','摄影署名 · Credit',120],['context','备注 · Notes',1800]]){
      const input=node(node(form,'label',title),key==='context'?'textarea':'input')
      input.maxLength=max;input.value=x.details[key]||'';fields[key]=input
     }
     for(const f of x.files){
      const name=f.label||f.path.split('/').pop()
      button(form,'↓ '+name,async()=>{
       const res=await readShoot(client,f.path,f.bucket)
       if(res.error||await hash(res.data)!==f.path.split('/').pop().split('.')[0])throw Error('文件校验失败 · File verification failed')
       if(!alive())return
       const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(res.data);urls.push(a.href);a.click()
      }).classList.add('literal')
     }
     form.onsubmit=e=>e.preventDefault()
     button(form,'保存修改 · Save edits',async()=>{
      if(!fields.title.value.trim()){fields.title.focus();return}
      if(!confirm(email+' — 保存草稿修改？ Save draft changes?'))return
      await load({p_id:item.id,p_rev:item.rev,p_edit:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]))})
      status.textContent='已保存 · Saved'
     })
     head.querySelector('button').remove()
    })
   }
  }
 }
 load().catch(e=>{status.textContent=e.message})
}
