const types={pdf:'application/pdf',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}
const kinds={certificate:'Collection certificate · 收藏证书',publication:'Books & catalogues · 藏书与出版图录',exhibition:'Exhibition · 展览记录',auction:'Auction · 拍卖记录',ownership:'Ownership & transfers · 权属与流转',process:'Creation & interviews · 创作过程与访谈',signature:'Signature or seal · 签名与印章',permission:'Licence · 授权文件',other:'Other · 其他资料'}
const ext=name=>name.split('.').pop().toLowerCase()
const digest=x=>x.path.split('/').pop().split('.')[0]
function tag(type,text='',cls=''){
 const node=document.createElement(type);node.className=cls;node.textContent=text;return node
}
function action(text,fn){
 const b=tag('button',text,'ghost');b.type='button';b.onclick=fn;return b
}
function field(parent,title,input,max,required=true){
 const wrap=tag('label',title);input.required=required;if(max)input.maxLength=max;wrap.append(input);parent.append(wrap);return input
}
export async function proofBook({client,admin,user,hash},f,cite){
 const dialog=tag('dialog','','proof-book')
 dialog.setAttribute('aria-label','佐证资料 / Supporting evidence')
 const close=action('Close × · 关闭 ×',()=>dialog.close())
 const form=tag('form'),list=tag('section'),msg=tag('p','Loading… · 正在读取…')
 msg.setAttribute('role','status')
 const urls=[]
 dialog.onclose=()=>{urls.forEach(u=>URL.revokeObjectURL(u));dialog.remove()}
 dialog.append(close,tag('small','PROVENIRE   /   PRIVATE'),tag('h2','Supporting evidence · 佐证资料'),
 tag('strong',[f.archive?.number,f.info.title,f.card].filter(Boolean).join('  /  '),'literal'),
 tag('p','Private to archive staff. Review does not publish files or grant rights. · 仅档案人员可见。内部核验不会公开原件或授予权利。'),form,msg,list)
 document.body.append(dialog);dialog.showModal()
 const call=async(p_review=null)=>{
  const {data,error}=await client.rpc('qs_work_proofs',{p_card:f.card,p_review})
  if(error)throw error
  return data
 }
 let data
 try{data=await call()}catch{msg.textContent='Cannot read evidence. Reopen to retry. · 读取失败，请重新打开。';return}
 if(!dialog.open)return
 const file=field(form,'PDF / MP4 / MOV / WebM / JPG / PNG / WebP   ≤ 50 MB',tag('input'))
 file.type='file';file.multiple=true;file.accept=Object.keys(types).map(k=>'.'+k).join(',')
 const kind=field(form,'Category · 资料类别',tag('select'))
 for(const [value,label] of Object.entries(kinds))kind.add(new Option(label,value))
 const source=field(form,'Source or issuer · 来源或签发机构',tag('input'),120)
 const locator=field(form,'Date, page or timestamp · 日期、页码或视频时间点',tag('input'),90,false)
 const claim=field(form,'What does this support? · 这份资料能证明什么？',tag('textarea'),350)
 const save=tag('button','Upload privately · 上传至本作品')
 form.append(save)
 function draw(){
  const count=data.items.filter(x=>x.history[0]?.state==='checked').length
  list.replaceChildren(tag('h3','Reviewed '+count+' / '+data.items.length+' · 已核验 '+count+' / '+data.items.length))
  if(!data.items.length)list.append(tag('p','No supporting files yet · 尚无佐证资料'))
  for(const x of data.items){
   const i=x.info||{},latest=x.history[0],article=tag('article'),name=i.original_name||x.path.split('/').pop()
   article.append(tag('small',latest?.state==='checked'?'Reviewed · 已核验':latest?'Needs clarification · 待补证':'Pending · 待核验'),
    tag('h4',name,'literal'),tag('strong',Object.hasOwn(kinds,i.kind)?kinds[i.kind]:'Submission · 原始提交'),
    tag('p',[i.source||i.credit,i.locator,i.claim].filter(Boolean).join(' / '),'literal'))
   const log=tag('details')
   log.append(tag('summary','File & review history · 文件与核验记录'),tag('p',[x.added,x.path].join(' / '),'literal'))
   for(const h of x.history)log.append(tag('p',[h.entered,h.actor,h.state,h.note].join(' / '),'literal'))
   const view=tag('div'),open=action('Inspect original · 查阅原件',async()=>{
    open.disabled=true;view.textContent='Checking SHA-256… · 正在校验文件…'
    try{
     const {data:blob,error}=await client.storage.from(x.bucket).download(x.path)
     if(error||await hash(blob)!==digest(x))throw Error()
     if(!dialog.open||!article.isConnected)return
     const mime=types[ext(x.path)],url=URL.createObjectURL(blob.slice(0,blob.size,mime))
     urls.push(url);view.replaceChildren()
     if(mime==='application/pdf'){
      const a=tag('a','Open verified PDF ↗ · 打开已校验 PDF ↗')
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';view.append(a)
     }else{
      const media=tag(mime.startsWith('video/')?'video':'img')
      media.controls=true;media.src=url;media.alt=name;view.append(media)
     }
     const download=tag('a','Save original · 下载原件')
     download.href=url;download.download=name;view.append(download)
     verify.disabled=false
    }catch{view.textContent='Read or hash check failed · 读取或校验失败';open.disabled=false}
   })
   article.append(log,open,view)
   if(cite&&latest?.state==='checked')article.append(action('Cite in statement · 引用到依据',()=>{
    cite([name,i.source||i.credit,i.locator].filter(Boolean).join(' / ').slice(0,480)+' / SHA-256 '+digest(x)+' / #'+latest.id);dialog.close()
   }))
   const note=tag('input'),feedback=tag('p')
   async function decide(state){
    if(!note.value.trim()){note.focus();note.reportValidity();return}
    verify.disabled=revise.disabled=true
    try{data=await call({state,path:x.path,previous:latest?.id||0,note:note.value.trim()});draw()}
    catch{feedback.textContent='Review failed. Reopen to refresh. · 核验未保存，请重新打开。'}
   }
   const verify=action('Confirm review · 确认核验',()=>decide('checked')),revise=action('Request clarification · 标为待补证',()=>decide('returned'))
   verify.disabled=true
   if(admin){
    field(article,'Review note required. Inspect before confirming. · 填写核验意见，查阅原件后可确认',note,500)
    article.append(verify,revise,feedback)
   }
   list.append(article)
  }
 }
 msg.textContent='';draw()
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!source.value.trim()||!claim.value.trim()){msg.textContent='Enter source and claim · 请填写来源和证明内容';return}
  const files=Array.from(file.files),results=[],seen=new Set(data.items.map(digest))
  const metadata={source:source.value.trim(),kind:kind.value,locator:locator.value.trim(),claim:claim.value.trim()}
  for(const control of form.elements)control.disabled=true
  close.disabled=true;dialog.oncancel=e=>e.preventDefault()
  let added=0
  try{
   for(const item of files){
    msg.textContent='↑ '+item.name
    const suffix=ext(item.name)
    if(!Object.hasOwn(types,suffix)||!item.size||item.size>50000000){results.push(item.name+' (format / 50 MB)');continue}
    try{
     const sha=await hash(item)
     if(seen.has(sha)){results.push(item.name+' (duplicate / 重复)');continue}
     if(!dialog.open)return
     const {error}=await client.storage.from('work-proof').upload(user+'/'+data.serial+'/'+sha+'.'+suffix,item,{
      upsert:false,contentType:types[suffix],metadata:{...metadata,original_name:item.name.slice(0,255)}})
     if(error)throw error
     added++;seen.add(sha)
    }catch{results.push(item.name+' (failed / 失败)')}
   }
   data=await call();draw()
   msg.textContent='Saved '+added+' · 已保存 '+added
   if(results.length)msg.append(tag('p',results.join(' / '),'literal'))
   else form.reset()
  }catch{msg.textContent='Refresh failed. Reopen to check files. · 刷新失败，请重新打开核对。'}
  finally{for(const control of form.elements)control.disabled=false;close.disabled=false;dialog.oncancel=null}
 }
}
