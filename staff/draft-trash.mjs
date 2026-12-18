// qs_inbox lists titles but not full details. Use a reversible, versioned
// draft-title marker so all devices see the same Trash with no new privileges.
const mark='🗑 QS1:'
const titleOf=x=>x.details?.title??x.title??''
export const trashed=x=>!x.card&&titleOf(x).startsWith(mark)
export const ownDraft=(x,user)=>!!user&&x.author===user&&!x.card&&!titleOf(x).startsWith('🎙 ')
export function displayTitle(x){
 const t=titleOf(x)
 return trashed(x)?t.slice(mark.length+1)+(t[mark.length]==='+'?'…':''):t
}
export function toggleDetails(details,restore){
 const out={...details}
 if(!restore){
  const parts=Array.from(details.title),length=159-Array.from(mark).length
  const tail=parts.slice(length).join('')
  out.title=mark+(tail?'+':'-')+parts.slice(0,length).join('')
  // Preserve the suffix even for a full 160-character title.
  if(tail)out.context=JSON.stringify([tail,details.context??null])
 }else{
  if(!trashed({details})||!['+','-'].includes(details.title[mark.length]))throw Error('Invalid trash record')
  out.title=details.title.slice(mark.length+1)
  if(details.title[mark.length]==='+'){
   const [tail,context]=JSON.parse(details.context)
   if(typeof tail!=='string'||(context!==null&&typeof context!=='string'))throw Error('Invalid trash record')
   out.title+=tail
   if(context===null)delete out.context
   else out.context=context
  }
 }
 return out
}
export const hasContent=details=>Object.entries(details).some(([k,v])=>typeof v==='string'&&v.trim()&&!(k==='title'&&v.trim()==='Untitled · 待命名'))
export async function moveDraft(rpc,item,user,active,ask=confirm){
 const restore=trashed(item)
 const check=x=>!!item.id&&x.id===item.id&&ownDraft(x,user)&&x.rev===item.rev&&trashed(x)===restore&&active()
 if(!check(item))throw Error('草稿已变化，请刷新 · Refresh the draft')
 const current=await rpc({p_action:'get',p_id:item.id})
 if(!check(current))throw Error('草稿已变化，请刷新 · Refresh the draft')
 const next=toggleDetails(current.details,restore)
 const label=restore?next.title:current.details.title
 if(!ask((restore?'恢复草稿？ Restore draft?':'移到回收站？可恢复，附件保留。 Move to Trash? Files are kept.')+'\n'+label+'\n'+current.files.length+' 份附件 / attachments'))return false
 if(!active())return false
 const result=await rpc({p_action:'save',p_id:item.id,p_rev:current.rev,p_data:next})
 if(result.id!==item.id||result.card||trashed(result)===restore)throw Error('请刷新核对 · Refresh to verify')
 return true
}
export async function allSubmissions(rpc,active){
 const rows=new Map()
 for(let offset=0;active();offset+=30){
  const page=await rpc({p_offset:offset})
  for(const x of page)rows.set(x.id,x)
  if(page.length<30)return [...rows.values()]
 }
 return []
}
