import {readShoot} from './shoot-media.mjs'
const types={pdf:'application/pdf',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}
import {categories as kinds,states,validDate,decision,readDecision,metadata as effective,filterRows,collect} from './proof-index.mjs'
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
export async function proofBook({client,admin,user,hash},f,cite,focusPath){
 const dialog=tag('dialog','','proof-book')
 dialog.setAttribute('aria-label','佐证资料 / Supporting evidence')
 const close=action('Close × · 关闭 ×',()=>dialog.close())
 const form=tag('form'),list=tag('section'),msg=tag('p','Loading… · 正在读取…')
 msg.setAttribute('role','status')
 const closed=new Promise(resolve=>dialog.addEventListener('close',()=>resolve(),{once:true}))
 const urls=[]
 dialog.onclose=()=>{urls.forEach(u=>URL.revokeObjectURL(u));dialog.remove()}
 dialog.append(close,tag('small','PROVENIRE   /   PRIVATE'),tag('h2','证书与历史佐证 · Supporting evidence'),
 tag('strong',[f.archive?.number,f.info.title,f.card].filter(Boolean).join('  /  '),'literal'),
 tag('p','Private to archive staff. Review does not publish files or grant rights. · 仅档案人员可见。内部核验不会公开原件或授予权利。'),form,msg,list)
 document.body.append(dialog);dialog.showModal()
 const call=async(p_review=null)=>{
  const {data,error}=await client.rpc('qs_work_proofs',{p_card:f.card,p_review})
  if(error)throw error
  return data
 }
 let data
 try{data=await call()}catch{msg.textContent='Cannot read evidence. Reopen to retry. · 读取失败，请重新打开。';return closed}
 if(!dialog.open)return
 const file=field(form,'PDF / MP4 / MOV / WebM / JPG / PNG / WebP   ≤ 50 MB',tag('input'))
 file.type='file';file.multiple=true;file.accept=Object.keys(types).map(k=>'.'+k).join(',')
 const kind=field(form,'Category · 资料类别',tag('select'))
 kind.add(new Option('请选择资料类别',''))
 for(const [value,label] of Object.entries(kinds))if(value!=='unclassified')kind.add(new Option(label,value))
 const source=field(form,'Source or issuer · 来源或签发机构',tag('input'),120)
 const ref=field(form,'证书号、拍品号或文献编号 · Reference',tag('input'),80,false)
 const date=field(form,'签发或事件日期 · Event date',tag('input'),10,false)
 date.placeholder='YYYY / YYYY-MM / YYYY-MM-DD'
 ref.placeholder='未知可留空，多页同一资料可一起上传'
 const locator=field(form,'Page, venue or timestamp · 页码、地点或视频时间点',tag('input'),90,false)
 const claim=field(form,'What does this support? · 这份资料能证明什么？',tag('textarea'),350)
 const save=tag('button','Upload privately · 上传至本作品')
 form.append(tag('small','一批文件共用同一份资料信息。不同证书请分开上传，日期不详请留空。'),save)
 let saving=false
 function lock(on){
  saving=on;close.disabled=on;list.inert=on;form.inert=on
  dialog.oncancel=on?e=>e.preventDefault():null
 }
 function draw(){
  urls.splice(0).forEach(u=>URL.revokeObjectURL(u))
  const count=data.items.filter(x=>x.history[0]?.state==='checked').length
  list.replaceChildren(tag('h3','Reviewed '+count+' / '+data.items.length+' · 已核验 '+count+' / '+data.items.length))
  if(!data.items.length)list.append(tag('p','No supporting files yet · 尚无佐证资料'))
  for(const x of data.items){
   const i=effective(x),latest=x.history[0],article=tag('article'),name=i.original_name||x.path.split('/').pop()
   article.append(tag('small',latest?.state==='checked'?'Reviewed · 已核验':latest?'Needs clarification · 待补证':'Pending · 待核验'),
    tag('h4',name,'literal'),tag('strong',Object.hasOwn(kinds,i.kind)?kinds[i.kind]:'Submission · 原始提交'),
    tag('p',[i.date,i.ref,i.source||i.credit,i.locator,i.claim].filter(Boolean).join(' / '),'literal'))
   const log=tag('details')
   log.append(tag('summary','File & review history · 文件与核验记录'),tag('p',[x.added,x.path].join(' / '),'literal'))
   const initial=x.info||{}
   log.append(tag('p',['原始记录',kinds[initial.kind]||'待归类',initial.ref,initial.source||initial.credit,initial.date,initial.locator,initial.claim].filter(Boolean).join(' / '),'literal'))
   for(const h of x.history){
    const {body,fields}=readDecision(h.note)
    log.append(tag('p',[h.entered,h.actor,states[h.state],fields&&kinds[fields.kind],fields?.ref,fields?.source,fields?.date,body].filter(Boolean).join(' / '),'literal'))
   }
   if(latest?.state==='returned')article.append(tag('p','待补证原因 · '+readDecision(latest.note).body,'literal'))
   const view=tag('div'),open=action('Inspect original · 查阅原件',async()=>{
    open.disabled=true;view.textContent='Checking SHA-256… · 正在校验文件…'
    try{
     const {data:blob,error}=await readShoot(client,x.path,x.bucket)
     if(error||await hash(blob)!==digest(x))throw Error()
     if(!dialog.open||!article.isConnected)return
     const mime=types[ext(x.path)],url=URL.createObjectURL(blob.slice(0,blob.size,mime))
     urls.push(url);view.replaceChildren()
     if(mime==='application/pdf'){
      const a=tag('a','Open verified PDF ↗ · 打开已校验 PDF ↗')
      a.onclick=()=>{verify.disabled=false};a.href=url;a.target='_blank';a.rel='noopener noreferrer';view.append(a)
     }else{
      const media=tag(mime.startsWith('video/')?'video':'img')
      media.addEventListener(mime.startsWith('video/')?'loadeddata':'load',()=>{verify.disabled=false},{once:true})
      media.onerror=()=>{verify.disabled=true;feedback.textContent='浏览器无法预览，请下载核对或补充可预览版本。'}
      media.controls=true;media.src=url;media.alt=name;view.append(media)
     }
     const download=tag('a','Save original · 下载原件')
     download.href=url;download.download=name;view.append(download)
    }catch{view.textContent='Read or hash check failed · 读取或校验失败';open.disabled=false}
   })
   article.append(log,open,view)
   if(cite&&latest?.state==='checked')article.append(action('Cite in statement · 引用到依据',()=>{
    cite([name,i.ref,i.source||i.credit,i.date,i.locator].filter(Boolean).join(' / ').slice(0,480)+' / SHA-256 '+digest(x)+' / #'+latest.id);dialog.close()
   }))
   const note=tag('input'),feedback=tag('p')
   const category=tag('select'),issuer=tag('input'),number=tag('input'),when=tag('input')
   for(const [value,label] of Object.entries(kinds))category.add(new Option(label,value))
   category.value=i.kind;issuer.value=i.source||i.credit||'';number.value=i.ref||'';when.value=i.date||''
   async function decide(state){
    if(saving||!admin||!dialog.open)return
    if(state==='checked'&&(verify.disabled||category.value==='unclassified'||!issuer.value.trim())){
     feedback.textContent='请先查看原件，填写资料类别和来源。';return
    }
    if(!note.value.trim()){feedback.textContent='请填写核验意见。';note.focus();return}
    const info={kind:category.value,ref:number.value.trim(),source:issuer.value.trim(),date:when.value.trim()}
    let record
    try{record=decision(info,note.value)}catch(err){feedback.textContent=err.message;return}
    lock(true)
    try{
     data=await call({state,path:x.path,previous:latest?.id||0,note:record})
     if(dialog.open){focusPath=x.path;draw();msg.textContent='已记录 · '+states[state]}
    }catch{feedback.textContent='核验未保存，请重新打开核对最新记录。'}
    finally{lock(false)}
   }
   const verify=action('Confirm review · 确认核验',()=>decide('checked')),revise=action('Request clarification · 标为待补证',()=>decide('returned'))
   verify.disabled=true
   if(admin){
    const edit=tag('details')
    edit.open=i.kind==='unclassified'||!issuer.value
    edit.append(tag('summary','核对或补录类别、编号、来源与日期'))
    field(edit,'资料类别',category)
    field(edit,'证书号、拍品号或文献编号',number,80,false)
    field(edit,'来源或签发机构',issuer,120)
    field(edit,'日期 · YYYY / YYYY-MM / YYYY-MM-DD',when,10,false)
    edit.append(tag('small','修改随本次核验记录保存，保留原始资料和此前版本。'))
    article.append(edit)
    field(article,'Review note required. Inspect before confirming. · 填写核验意见，查阅原件后可确认',note,500)
    article.append(verify,revise,feedback)
   }
   list.append(article)
   if(x.path===focusPath){
    article.style.borderColor='#256454'
    article.scrollIntoView({block:'start'})
   }
  }
 }
 msg.textContent='';draw()
 form.onsubmit=async e=>{
  e.preventDefault()
  if(saving)return
  if(!validDate(date.value.trim())){msg.textContent='日期无效，请使用 YYYY、YYYY-MM 或 YYYY-MM-DD。';return}
  if(!source.value.trim()||!claim.value.trim()){msg.textContent='Enter source and claim · 请填写来源和证明内容';return}
  if(!Object.hasOwn(kinds,kind.value)||kind.value==='unclassified'){msg.textContent='请选择资料类别。';return}
  const files=Array.from(file.files),results=[],seen=new Set(data.items.map(digest))
  if(['certificate','authenticity'].includes(kind.value)&&!ref.value.trim()&&!confirm('证书编号留空后，无法自动检查跨作品同号。仍要保存吗？'))return
  if(files.length>1&&!confirm('这 '+files.length+' 份文件将使用相同的编号、来源与日期，确认属于同一份资料？'))return
  const metadata={ref:ref.value.trim(),date:date.value.trim(),source:source.value.trim(),kind:kind.value,locator:locator.value.trim(),claim:claim.value.trim()}
  for(const control of form.elements)control.disabled=true
  lock(true)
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
   data=await call();if(!dialog.open)return;focusPath=null;draw()
   msg.textContent='Saved '+added+' · 已保存 '+added
   if(results.length)msg.append(tag('p',results.join(' / '),'literal'))
   else form.reset()
  }catch{msg.textContent='Refresh failed. Reopen to check files. · 刷新失败，请重新打开核对。'}
  finally{for(const control of form.elements)control.disabled=false;lock(false)}
 }
 return closed
}

export async function proofLibrary(folders,read,openBook,active){
 const d=tag('dialog','','proof-book'),status=tag('p'),list=tag('section'),form=tag('form')
 d.setAttribute('aria-label','证书与历史佐证')
 d.onclose=()=>d.remove()
 const search=field(form,'查找作品、编号、机构、年份或核验意见',tag('input'),150,false)
 search.type='search';form.onsubmit=e=>e.preventDefault()
 const kind=field(form,'资料类别',tag('select'),0,false),state=field(form,'核验状态',tag('select'),0,false)
 for(const [control,values] of [[kind,kinds],[state,states]]){
  control.add(new Option('全部',''))
  for(const [v,t] of Object.entries(values))control.add(new Option(t,v))
 }
 const flag=action('仅看跨作品同号证书',()=>{duplicates=!duplicates;flag.setAttribute('aria-pressed',String(duplicates));flag.textContent=duplicates?'查看全部编号':'仅看跨作品同号证书';render()})
 const refresh=action('刷新 · Refresh',load)
 const notes=tag('p')
 search.placeholder='例如 000001、证书号、展览名称'
 status.textContent='正在读取私有档案…'
 status.setAttribute('role','status')
 form.append(flag,refresh)
 d.append(action('关闭 ×',()=>d.close()),tag('h2','证书与历史佐证'),tag('p','按事件或签发日期排列，日期不详的资料列在最后。同号仅提示人工核对，不合并文件。'),form,notes,status,list)
 document.body.append(d);d.showModal()
 let rows=[],duplicates=false,limit=30
 function render(){
  const filtered=filterRows(rows,search.value,kind.value,state.value,duplicates)
  status.textContent='共 '+rows.length+' 份资料 · 匹配 '+filtered.length+' 份 · 跨作品同号 '+rows.filter(r=>r.duplicate).length+' 份'
  list.replaceChildren()
  for(const r of filtered.slice(0,limit)){
   const {folder:f,i,file}=r,a=tag('article')
   a.append(tag('small',[r.date||'日期待核',kinds[i.kind],states[r.state],r.duplicate?'⚠ 跨作品同号':''].filter(Boolean).join('  /  ')),
    tag('h4',[f.archive?.number,f.info.title,f.card].filter(Boolean).join(' · '),'literal'),
    tag('strong',[i.ref,i.source||i.credit,i.locator].filter(Boolean).join(' · '),'literal'),
    tag('p',[i.original_name,i.claim].filter(Boolean).join(' / '),'literal'),
    action('查阅与核验 →',async()=>{
     await openBook(f,null,file.path)
     if(d.open&&active())await load()
    }))
   list.append(a)
  }
  if(filtered.length>limit)list.append(action('再显示 30 份',()=>{limit+=30;render()}))
  if(rows.length&&!filtered.length)list.append(tag('p','没有匹配结果，请更换搜索词或筛选条件。'))
  if(!rows.length)list.append(tag('p','进入具体作品的「证书与历史佐证」即可添加资料。'))
 }
 async function load(){
  if(refresh.disabled)return
  refresh.disabled=true;notes.textContent='';rows=[];list.replaceChildren()
  const live=()=>d.open&&active()
  try{
   const result=await collect(folders,read,live,n=>status.textContent='核对档案 '+n+' / '+folders.length)
   if(!live()){if(d.open)d.close();return}
   rows=result.rows
   if(result.failed.length)notes.textContent='结果不完整，未能读取 '+result.failed.join('、')+'。请刷新核对。'
   render()
  }finally{refresh.disabled=false}
 }
 search.oninput=kind.onchange=state.onchange=()=>{limit=30;render()}
 await load()
}
