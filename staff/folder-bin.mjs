export const inFolderBin=f=>f.info?.dashboardTrash==='1'
// Both tabs use the same folder revision, with independent visibility flags.
export const inMediaBin=f=>f.info?.mediaFolderTrash==='1'
export async function moveFolders(client,folders,restore,alive,tick,scope='dashboard'){
 if(!['dashboard','media'].includes(scope))throw Error('Invalid folder tab')
 const hidden=scope==='media'?inMediaBin:inFolderBin
 const key=scope==='media'?'mediaFolderTrash':'dashboardTrash'
 const failed=[],rows=[...new Map(folders.map(f=>[f.card,f])).values()]
 let saved=0
 for(const f of rows){
  if(!alive())break
  tick(saved+failed.length+1,rows.length)
  try{
   if(!f.card||!Number.isInteger(f.rev)||f.rev<1||hidden(f)!==restore)throw Error()
   const {coverPath,coverTurns,...info}=f.info
   if(!info.unit&&!info.width&&!info.height&&!info.depth)info.unit='cm'
   if(restore)delete info[key]
   else info[key]='1'
   const {error,data}=await client.rpc('qs_save_folder',{p_card:f.card,p_rev:f.rev,p_info:info})
   if(error||data!==f.rev+1)throw Error()
   saved++
  }catch{failed.push(f.card)}
 }
 return {saved,failed}
}
export function folderDialog(client,folders,restore,active,done,scope='dashboard'){
 const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text})
 const dialog=node('dialog'),list=node('ul'),status=node('p')
 const cancel=node('button','取消 · Cancel'),save=node('button',restore?'确认恢复 · Restore':'移至回收站 · Move to Trash')
 const media=scope==='media'
 const title=media?(restore?'恢复摄影文件夹 · Restore media folders':'删除摄影文件夹 · Delete media folders'):restore?'恢复档案 · Restore folders':'删除档案 · Delete folders'
 dialog.className='pick-dialog folder-confirm';dialog.setAttribute('aria-label',title)
 status.setAttribute('role','status')
 cancel.className='ghost';save.className=restore?'primary':'archive-danger'
 const heading=node('h2',title)
 const hint=node('p',media?(restore?'恢复到摄影档案，保留原有分类。 · Return folders to Photography & video with their existing categories.':'仅从摄影档案的文件夹列表移除，可在文件夹回收站恢复。作品档案、原文件和发布内容均保留。 · Hide from Photography & video only. You can restore these folders from Folder trash. Artwork records, files and published content are kept.'):restore?'恢复后可在全部档案查看。 · Return these cards to the active archive.':'仅从档案管理移除，可在回收站恢复。保留原图、入库记录及已发布内容。 · Hide from this dashboard only. Photos, registrations and published displays are retained.')
 for(const f of folders)list.append(node('li',[f.archive?.number,f.info.title,f.card].filter(Boolean).join(' / ')))
 list.className='literal'
 dialog.append(heading,node('strong',folders.length+' 件 / records'),hint,list,status,cancel,save)
 document.body.append(dialog)
 cancel.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 dialog.oncancel=e=>{if(save.disabled)e.preventDefault()}
 save.onclick=async()=>{
  if(save.disabled||!active())return
  cancel.disabled=save.disabled=true
  const result=await moveFolders(client,folders,restore,()=>active()&&dialog.open,(i,n)=>{status.textContent='保存中 · Saving '+i+' / '+n},scope)
  dialog.close()
  if(active())done(result)
 }
 dialog.showModal();cancel.focus()
 return dialog
}
