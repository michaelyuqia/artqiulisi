const add=(parent,tag,label,props={})=>{
 const n=Object.assign(document.createElement(tag),props)
 if(label)n.textContent=label
 parent.append(n)
 return n
}
const hash=async file=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')
const chunk=4*1024*1024
async function call(client,p={}){
 const {data,error}=await client.rpc('qs_room',{p})
 if(error)throw Error('Access unavailable · 暂无权限')
 return data
}
function display(html,client,live){
 const dialog=add(document.body,'dialog','',{className:'viewing-dialog'})
 const close=()=>{clearInterval(timer);dialog.close();dialog.remove()}
 const timer=setInterval(async()=>{
  try{const r=await call(client);if((live?r.live?.digest!==live:!r.owner)||!dialog.isConnected)close()}catch{close()}
 },30000)
 dialog.onclose=close
 add(dialog,'button','Close · 关闭',{type:'button',onclick:close})
 const frame=add(dialog,'iframe','',{title:'Private viewing'})
 frame.onload=()=>frame.contentWindow.postMessage({gallery:html},location.origin)
 frame.src='/room-host/'
 dialog.showModal()
}
export async function viewing(client,valid){
 const root=document.getElementById('room')
 let info
 try{info=await call(client)}catch{return}
 if(!valid()||!(info.owner||info.live))return
 const bucket=client.storage.from('viewing')
 const panel=document.createElement('details')
 root.hidden=false;root.replaceChildren(panel)
 panel.open=!info.owner
 add(panel,'summary','Dallas · 私享厅')
 const bar=add(panel,'div',null,{className:'room-bar'}),status=add(panel,'p','',{role:'status'})
 if(info.live){
  const wall=add(panel,'section','',{className:'show-wall',hidden:true})
  let urls=[],epoch=0,stamp='',timer
  function clear(){
   epoch++;stamp='';clearTimeout(timer)
   wall.hidden=true;wall.replaceChildren()
   urls.forEach(url=>URL.revokeObjectURL(url));urls=[]
  }
  async function update(){
   if(!panel.open||!panel.isConnected||!valid())return clear()
   const token=++epoch
   try{
    const {data,error}=await client.rpc('qs_show',{p_room:true})
    if(token!==epoch)return
    if(error||!valid()||!panel.isConnected||!panel.open)return clear()
    const s=data?.find(x=>x.slot==='dallas')
    if(!s?.items?.length)return clear()
    const lang=document.documentElement.lang.startsWith('zh')?'zh':'en'
    if(stamp!==lang+JSON.stringify(s)){
     clear();stamp=lang+JSON.stringify(s)
     const id=epoch
     add(wall,'h2',s[lang]);wall.hidden=false
     const grid=add(wall,'div','',{className:'show-grid'})
     for(const i of s.items){
      if(!/^dallas\/[a-f0-9]{64}\.webp$/.test(i.key))continue
      const f=add(grid,'figure'),img=add(f,'img','',{alt:i[lang]})
      add(f,'figcaption',[i[lang],i.year,i.credit].filter(Boolean).join(' / '))
      client.storage.from('show-images').download(i.key).then(({data,error})=>{
       if(!valid()||id!==epoch||!f.isConnected||error||!data)return f.remove()
       img.src=URL.createObjectURL(data);urls.push(img.src)
      }).catch(()=>f.remove())
     }
    }
    timer=setTimeout(update,30000)
   }catch{clear()}
  }
  panel.ontoggle=()=>{clear();if(panel.open)update()}
  if(panel.open)update()
 }
 let busy=false
 const button=(label,fn,target=bar)=>add(target,'button',label,{type:'button',onclick:async()=>{
  if(busy)return
  busy=true;status.textContent='…'
  try{await fn();status.textContent=''}catch(e){status.textContent=e.message||'Try again · 请重试'}finally{busy=false}
 }})
 const refresh=async p=>{
  await call(client,p)
  if(!valid())return
  await viewing(client,valid)
  if(valid())root.querySelector('details').open=true
 }
 async function download(version){
  const parts=[]
  for(let i=0;i<version.parts;i++){
   if(!valid())throw Error('Session ended')
   status.textContent=(i+1)+' / '+version.parts
   const {data,error}=await bucket.download(version.digest+'/'+i+'.bin')
   if(error)throw Error('Cannot load gallery · 读取失败')
   parts.push(data)
  }
  const file=new Blob(parts)
  if(await hash(file)!==version.digest)throw Error('Invalid file · 文件校验失败')
  return file
 }
 if(info.live)button('Enter private room · 进入私享厅',async()=>{
  const html=await (await download(info.live)).text()
  if(valid())display(html,client,info.live.digest)
 }).dataset.enterRoom="yes"
 else add(bar,'small','No active gallery · 尚未启用展厅')
 if(!info.owner)return
 if(info.live)button('Download current HTML · 下载当前版本',async()=>{
  const file=await download(info.live)
  if(!valid())return
  const url=URL.createObjectURL(new Blob([file],{type:'text/html'}))
  const a=add(panel,'a','',{href:url,download:'Dallas-'+info.live.digest.slice(0,12)+'.html'})
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
 })
 if(info.live)button('Pause access · 暂停开放',async()=>{if(confirm('Pause access? 暂停全部访客访问？'))await refresh({op:'pause'})})
 const upload=add(panel,'div',null,{className:'room-bar'})
 const file=add(add(upload,'label','Self-contained HTML · 单文件网页'),'input',null,{type:'file',accept:'.html,.htm'})
 let preview=null
 button('Preview · 预览',async()=>{
  const source=file.files[0]
  if(!source||source.size>60*chunk)throw Error('Select HTML up to 240 MiB · 请选择 240 MiB 以内的 HTML')
  const html=await source.text()
  if(!/<html[\s>]/i.test(html)||/file:\/\/\//i.test(html))throw Error('Embed local assets first · 请先内嵌本地素材')
  if(!valid())return
  display(html,client);preview=source
 },upload)
 button('Update private room · 更新私享厅',async()=>{
  if(!preview||preview!==file.files[0])throw Error('Preview first · 请先预览')
  if(!confirm('Replace the gallery for approved viewers? 仅更新获批访客可见的展厅？'))return
  const source=preview,digest=await hash(source),parts=Math.ceil(source.size/chunk)
  for(let i=0;i<parts;i++){
   if(!valid())return
   status.textContent=(i+1)+' / '+parts
   const {error}=await bucket.upload(digest+'/'+i+'.bin',source.slice(i*chunk,(i+1)*chunk,'application/octet-stream'),{cacheControl:'0',upsert:false})
   if(error&&!/already exists|duplicate/i.test(error.message))throw Error('Upload interrupted · 上传中断，可重试')
  }
  await download({digest,parts})
  if(valid())await refresh({op:'release',digest,parts})
 },upload)
 for(const v of info.history||[]){
  const row=add(panel,'div',null,{className:'room-bar'})
  add(row,'small',new Date(v.created).toLocaleString()+'  /  '+v.digest.slice(0,10))
  if(!v.live)button('Restore · 恢复此版本',async()=>{
   if(confirm('Restore version? 恢复这个版本？'))await refresh({op:'release',digest:v.digest,parts:v.parts})
  },row)
 }
 const {data}=await client.rpc('qs_portal',{p:{op:'list'}})
 if(!valid())return
 for(const r of (data||[]).filter(r=>r.project==='Dallas'&&r.state==='approved'&&r.requested==='partner'&&r.current==='collector')){
  const row=add(panel,'div',null,{className:'room-bar'})
  const end=info.keys?.[r.id],enabled=end&&Date.parse(end)>Date.now()
  add(row,'span',r.email+(enabled?'  /  '+new Date(end).toLocaleDateString():''),{className:'literal'})
  button(enabled?'Revoke · 撤销访问':'Allow 30 days · 开通 30 天',async()=>{
   if(confirm(r.email+' — '+(enabled?'Revoke? 撤销？':'30 days? 授权 30 天？')))await refresh({op:enabled?'revoke':'allow',id:r.id})
  },row)
 }
 button('Refresh · 刷新',()=>viewing(client,valid).then(()=>{if(valid())root.querySelector('details').open=true}))
}
