const actions={
 series:['Edit series · 修改系列','Changes the current series for this work and all linked folders. The permanent ID stays the same. · 修改此作品及关联档案的正式系列，永久编号不变。'],
 undo:['Undo registration · 撤销入库','Return this work to review. Its ID, history and approved files stay reserved. · 作品回到待复核，保留编号、历史和已通过素材。'],
 delete:['Delete work · 删除作品','Move the whole work to Trash. The source folders and files stay in Media. · 整件作品移入回收站，摄影档案和原文件保留。'],
 restore:['Restore for review · 恢复至待复核','Review the evidence again before registering. · 恢复后请重新核对入库。'],
 verify:['Verify again · 重新入库','I checked the work, series and approved evidence. Reuse the reserved ID. · 我已核对作品、系列与通过的素材，沿用原编号入库。'],
 remove_media:['Delete media · 删除素材','Move this file to the folder trash. The original is retained. · 移入此档案的素材回收站，保留原件。'],
 restore_media:['Restore media · 恢复素材','Restore the file with its previous review status. · 恢复文件及原审核状态。']
}
export function archiveError(message=''){
 if(message.includes('Live display'))return 'Withdraw the live display first · 请先在视觉策展下架正在展示的作品'
 if(message.includes('Undo registration'))return 'Registered evidence. Undo registration first · 此素材已用于入库，请先撤销入库'
 if(message.includes('Restore evidence'))return 'Restore approved evidence first · 请先恢复已登记的通过素材'
 if(message.includes('Stale'))return 'Record changed. Reopen and review · 资料有更新，请重新打开核对'
 return 'Unable to confirm. Refresh and check the record · 未能确认结果，请刷新核对'
}
export function archiveDialog(client,review,op,refresh,file){
 const [title,help]=actions[op]
 const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''})
 const dialog=node('dialog'),form=node('form'),cancel=node('button','Cancel · 取消'),save=node('button',title)
 const status=node('p'),input=node('input'),identity=node('strong',[review.code,review.officialSeries,review.data.title,review.card].filter(Boolean).join(' / '))
 dialog.className='pick-dialog archive-dialog'
 dialog.setAttribute('aria-label',title)
 status.setAttribute('role','alert')
 identity.className='literal'
 form.append(node('h2',title),identity,node('p',help))
 if(file)form.append(Object.assign(node('p',file.label||file.original_name||file.path),{className:'literal'}))
 if(op==='series'){
  const label=node('label','Official series code · 正式系列代码')
  input.required=true;input.value=review.officialSeries;input.maxLength=19
  label.append(input);form.append(label,node('small','QS- + 2–16 letters · QS- 加 2 至 16 个英文字母'))
 }
 if(op==='verify')form.append(node('p',review.files.map(x=>x.label||x.path).join(' / ')))
 cancel.type='button';cancel.className='ghost';cancel.onclick=()=>dialog.close()
 if(['delete','remove_media','undo'].includes(op))save.className='archive-danger'
 form.append(status,cancel,save);dialog.append(form)
 const host=document.querySelector('#review[open]')||document.querySelector('#registration[open]')||document.getElementById('desk')
 host.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.oncancel=e=>{if(save.disabled)e.preventDefault()}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(save.disabled)return
  const p={op,card:review.card,token:review.token,confirmed:true}
  if(op==='series'){
   p.series=input.value.trim().toUpperCase()
   if(!/^QS-[A-Z]{2,16}$/.test(p.series)||p.series===review.officialSeries){
    status.textContent='Enter a different valid code · 请输入不同且有效的系列代码';input.focus();return
   }
  }
  if(file){p.path=file.path;p.revision=file.revision}
  save.disabled=cancel.disabled=input.disabled=true;status.textContent='Saving… · 保存中…'
  try{
   const {error}=await client.rpc('qs_archive_action',{p})
   if(error)throw error
  }catch(error){
   status.textContent=archiveError(error.message);save.disabled=cancel.disabled=input.disabled=false;return
  }
  dialog.close()
  refresh()
 }
 dialog.showModal()
 if(op==='series')input.select()
 else cancel.focus()
}
