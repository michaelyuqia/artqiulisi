import {readShoot} from './shoot-media.mjs'
import {loadNumbers,matchesFolder} from './archive-id.mjs'
import {seriesOf} from './selection.mjs'
import {longest,sizeGroup} from './organize.mjs'
const el=(parent,tag,text='',cls='')=>{
 const x=document.createElement(tag);x.textContent=text;x.className=cls;parent.append(x);return x
}
const btn=(p,label,fn,cls='ghost')=>{const b=el(p,'button',label,cls);b.type='button';b.onclick=fn;return b}
const input=(p,title,value,fn)=>{
 const x=el(el(p,'label',title),'input');x.value=value||'';x.oninput=()=>fn(x.value);return x
}
const select=(p,title,entries,fn)=>{
 const x=el(p,'select');x.setAttribute('aria-label',title)
 for(const [v,l] of entries)x.add(new Option(l,v))
 x.onchange=()=>fn(x.value);return x
}
const names={hero:['首页主视觉','Homepage hero'],featured:['精选作品','Featured works'],recent:['近期作品','Recent works'],dallas:['Dallas 私享选品','Dallas selection']}
const roles={cover:'封面 · Cover',hero:'主视觉 · Hero',detail:'局部 · Detail',installation:'现场 · Installation',simulation:'模拟 · Simulation',master:'母版 · Master',video:'视频 · Video',evidence:'佐证 · Evidence'}
const restricted=['master','video','evidence']
const cn=()=>document.documentElement.lang.startsWith('zh')
const tr=(a,b)=>cn()?a:b
export function curatorial(root,client,hash,oriented,archive){
 let valid=true,busy=false,dirty=false,slot='hero',draft,db={},files=[],page=0,drag,io,dialog
 const cache=new Map(),urls=[],meta=new Map()
 const rpc=async(name,args)=>{const {data,error}=await client.rpc(name,args);if(error)throw error;return data}
 const call=p=>rpc('qs_curate',{p})
 const list=async(name,args,limit)=>{
  const result=[]
  while(valid){
   const r=await rpc(name,{...args,p_offset:result.length})
   result.push(...r.slice(0,limit));if(r.length<=limit)break
  }return result
 }
 function media(card){
  if(!meta.has(card))meta.set(card,list('qs_folder_images',{p_card:card,p_query:'',p_status:''},40))
  return meta.get(card)
 }
 const ready=x=>x.status==='accepted'&&x.flag!=='reshoot'&&!['back','signature','evidence','certificate'].includes(x.shot)&&/\.(png|webp|jpe?g)$/i.test(x.path)
 const active=()=>db[slot]||{}
 root.replaceChildren()
 const header=el(root,'header','','cu-row')
 const intro=el(header,'div')
 el(intro,'small','STUDIO   /   CURATION')
 el(intro,'h2','视觉策展 · Curation')
 const tools=el(header,'div','','cu-row')
 const tabs=el(root,'div','','cu-row cu-tabs')
 const guide=el(root,'div','','cu-guide')
 const alert=el(root,'p','正在载入档案… · Loading…','cu-status');alert.setAttribute('role','status')
 const plane=el(root,'div','','cu-plane'),left=el(plane,'div'),right=el(plane,'aside')
 let grid,search,year,series,size,state
 const clean=()=>{dirty=true;alert.textContent=tr('有未保存修改','Unsaved changes')}
 const fail=e=>{alert.textContent=/Stale/.test(e.message)?tr('其他管理员已更新，请重新载入','Another editor saved changes. Reload.'):tr('操作未完成。请检查入库版本、图片审核和网络连接。','Unable to complete. Check registration, photo review and connection.')}
 function guard(fn){return async()=>{if(busy||!valid)return;busy=true;root.inert=true;try{await fn()}catch(e){fail(e)}finally{busy=false;root.inert=false}}}
 async function image(path,turns=0){
  if(!path)throw Error()
  const k=path+'@'+turns
  if(!cache.has(k))cache.set(k,(async()=>{
   const {data,error}=await readShoot(client,path)
   if(error||await hash(data)!==path.split('/').pop().split('.')[0])throw Error()
   const raw=await oriented(data,turns)
   const bitmap=await createImageBitmap(raw)
   const canvas=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height))
   canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale)
   canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
   const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.91))
   if(!valid||blob?.type!=='image/webp')throw Error()
   const url=URL.createObjectURL(blob);urls.push(url);return {blob,url,width:canvas.width,height:canvas.height}
  })())
  try{return await cache.get(k)}catch(e){cache.delete(k);throw e}
 }
 function thumb(p,i){
  const img=el(p,'img');img.alt=i.zh||''
  img.loadImage=async()=>{try{
   let path=i.source,turns=i.turns
   if(!path){const f=(await media(i.card)).find(x=>/\.(webp|jpg|jpeg|png)$/i.test(x.path));path=f?.path;turns=f?.turns}
   if(!img.isConnected)return
   const result=await image(path,turns);img.src=result.url;img.title=result.width+' × '+result.height+' px'
  }catch{img.alt=tr('暂无预览','Preview unavailable')}}
  io.observe(img);return img
 }
 io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){io.unobserve(e.target);e.target.loadImage()}})
 function modal(){
  dialog?.close();const m=dialog=el(document.body,'dialog','','cu-modal')
  m.onclose=()=>m.remove();btn(m,'关闭 × · Close ×',()=>m.close());m.showModal();return m
 }
 function open(k,title){
  if(dirty&&!confirm(tr('放弃未保存的修改？','Discard unsaved changes?')))return
  slot=k;dirty=false
  const [zh,en]=names[k]||title||['','']
  draft=structuredClone(active().draft||{zh,en,items:[]})
  page=0;search.value=year.value=series.value=size.value=state.value=''
  if(k.startsWith('series-')&&[...series.options].some(o=>o.value===draft.zh))series.value=draft.zh
  alert.textContent=k==='dallas'?tr('仅显示在已授权的 Dallas 私享厅内','Only visible in the authorized Dallas room'):tr('选作品 → 排顺序 → 核对双语与授权 → 发布到官网','Choose works → arrange → review titles and rights → publish')
  render()
 }
 function issues(i){
  const f=files.find(x=>x.card===i.card),checks=[]
  if(!f?.archive?.code)checks.push(tr('核对照片并入库','Review photos and register'))
  if(!i.approved||restricted.includes(i.role))checks.push(tr('选择审核通过的展示图','Choose an approved image'))
  if(!i.zh.trim()||!i.en.trim())checks.push(tr('补齐双语作品名','Complete both titles'))
  if(slot==='recent'&&!/^[0-9]{4}$/.test(i.year))checks.push(tr('补创作年份','Add creation year'))
  return checks
 }
 function guideText(){
  guide.replaceChildren()
  const text={
   hero:tr('选择 1 件作品，替换官网首页第一屏。再次选图会更换主视觉。','Choose one work for the first screen on the homepage. A new selection replaces the previous choice.'),
   featured:tr('多选作品，替换官网首页的「作品选览」。第一件会放大显示。','Select several works to replace Selected works on the homepage. The first image leads.'),
   recent:tr('按创作年份筛选并挑选新作。只有选中的作品会出现在首页近期作品栏。','Filter by creation year. Only selected works appear in Recent works on the homepage.'),
   dallas:tr('只在已授权的 Dallas 私享厅中展示，官网不可见。','Visible only in the authorized Dallas room.')
  }
  el(guide,'strong',text[slot]||tr('为官网首页建立独立展览或系列，排在第一的作品用作封面。','Build a homepage collection. The first work becomes its cover.'))
  el(guide,'p',tr('选图和保存草稿仅团队可见。先预览，再由管理员确认发布。','Selections and drafts stay private. Preview before confirming release.'))
 }
 function render(){
  guideText()
  tabs.replaceChildren()
  for(const k of new Set([...Object.keys(names),...Object.keys(db),slot])){
   if(k==='roles')continue
   const label=names[k]?.[cn()?0:1]||(k===slot?draft:db[k].draft)[cn()?'zh':'en']||tr('未命名','Untitled')
   const b=btn(tabs,(db[k]?.live_id?'● ':'')+label,()=>open(k),k===slot?'primary':'ghost')
   b.classList.add('literal')
  }
  for(const [key,zh,en] of [['series','系列','Series'],['exhibition','展览','Exhibition']]){
   btn(tabs,'＋ '+tr(zh,en),()=>open(key+'-'+crypto.randomUUID(),[key==='series'&&series.value||zh,en]))
  }
  draw();tray()
 }
 function filtered(){
  return files.filter(f=>matchesFolder(f,search.value)&&(!series.value||seriesOf(f.info).includes(series.value))&&(!year.value||String(f.info.year||'?')===year.value)&&(!size.value||(f.info.sizeGroup||sizeGroup(longest(f.info)))===size.value)&&(!state.value||(state.value==='yes')===!!f.archive?.code))
 }
 const redraw=()=>{page=0;draw()}
 function draw(){
  grid.replaceChildren()
  const results=filtered()
  const list=el(grid,'div','','cu-grid')
  for(const f of results.slice(page,page+12)){
   const pos=draft.items.findIndex(i=>i.card===f.card)
   const b=btn(list,'',guard(async()=>{
    if(pos!==-1)draft.items.splice(pos,1)
    else{
     const m=await media(f.card),file=m.find(x=>ready(x)&&x.path===f.info.coverPath)||m.find(ready)||m.find(x=>/\.(webp|jpg|jpeg|png)$/i.test(x.path))
     const i={card:f.card,zh:f.info.title||'',en:f.info.titleEn||'',year:String(f.info.year||'')}
     if(file)assign(i,file)
     if(slot==='hero')draft.items=[]
     draft.items.push(i)
    }
    clean();draw();tray()
   }),'cu-card ghost literal')
   b.setAttribute('aria-pressed',String(pos>=0))
   thumb(b,{card:f.card,source:f.info.coverPath,turns:f.info.coverTurns,zh:f.info.title})
   el(b,'em',pos>=0?'✓ '+(pos+1):'＋')
   el(b,'small',[f.archive?.number||f.card,f.info.year||'—'].join('   /   '))
   el(b,'strong',cn()?f.info.title:f.info.titleEn||f.info.title)
   el(b,'small',f.archive?.code||tr('可排版 · 待入库','Draft only · unregistered'))
  }
  const nav=el(grid,'div','','cu-row')
  el(nav,'span',results.length+tr(' 件作品',' works'))
  if(page)btn(nav,'←',()=>{page-=12;draw()})
  if(page+12<results.length)btn(nav,'→',()=>{page+=12;draw()})
 }
 function assign(i,x){
  Object.assign(i,{source:x.path,turns:x.turns||0,revision:x.revision,credit:x.credit||'',role:slot==='hero'?'hero':'cover',approved:ready(x)})
 }
 function move(from,to){
  if(from===to||to<0||to>=draft.items.length)return
  draft.items.splice(to,0,draft.items.splice(from,1)[0]);clean();render()
 }
 function tray(){
  right.replaceChildren()
  el(right,'small',active().live_id?'● '+tr('有已发布版本','Live version available'):tr('工作室草稿','Private draft'))
  el(right,'h3',tr('已选作品','Selection')+'  /  '+draft.items.length)
  const readyCount=draft.items.filter(i=>!issues(i).length).length
  const step=el(right,'div','','cu-step')
  if(!draft.items.length)el(step,'strong',tr('点击左侧作品上的 ＋ 开始排版','Select a work with + to begin'))
  else if(readyCount<draft.items.length){
   el(step,'strong',tr('可预览 · 还有 ','Preview available · ')+(draft.items.length-readyCount)+tr(' 件待完善',' to review'))
   el(step,'p',draft.items.some(i=>!files.find(f=>f.card===i.card)?.archive?.code)
    ?tr('点击「去核对入库」，通过照片、完善资料并确认入库。回到视觉策展后自动核对进度。','Open registration, approve photos, complete the record and register. Return here for updated progress.')
    :tr('点击「图与标题」，选择已通过的图片并补全中英文作品名。','Use Edit to select an approved image and complete labels.'))
  }else el(step,'strong',tr('已完成初检，请预览并核对发布范围','Ready for preview and release checks'))
  const titles=el(right,'div','','cu-pair')
  for(const k of ['zh','en'])input(titles,k==='zh'?'栏目中文名 · Chinese heading':'栏目英文名 · English heading',draft[k],v=>{draft[k]=v;clean()})
  el(right,'p',slot==='hero'?tr('点击一件作品设为首页主视觉。','Choose one hero artwork.'):tr('拖动或用箭头排序。第一件用作封面。','Drag or use arrows. First work is the cover.'))
  const rows=el(right,'div','','cu-order')
  draft.items.forEach((i,j)=>{
   const row=el(rows,'article','','cu-item')
   row.draggable=true;row.ondragstart=e=>{drag=j;e.dataTransfer.setData('text/plain',String(j))}
   row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();if(Number.isInteger(drag))move(drag,j);drag=null};row.ondragend=()=>drag=null
   thumb(row,i).draggable=false
   const group=el(row,'div')
   el(group,'strong',(j+1)+'  '+(cn()?i.zh:i.en||i.zh),'literal')
   const f=files.find(x=>x.card===i.card)
   const checks=issues(i)
   el(group,'small',checks.length?checks.join('  /  '):tr('✓ 可预览发布','✓ Ready for preview'),'cu-check')
   if(!f?.archive?.code)btn(group,'去核对入库 ↗ · Register ↗',guard(async()=>{
    if(dirty)await persist('save')
    if(valid)archive(i.card)
   }),'primary')
   btn(group,'图与标题 · Edit',guard(()=>edit(i)))
   if(draft.items.length>1){
    btn(group,'↑',()=>move(j,j-1)).disabled=!j
    btn(group,'↓',()=>move(j,j+1)).disabled=j===draft.items.length-1
   }
   btn(group,'移除 · Remove',()=>{draft.items.splice(j,1);clean();render()})
  })
  const actions=el(right,'div','','cu-row')
  btn(actions,'保存草稿 · Save draft',guard(()=>persist('save')),'primary')
  btn(actions,readyCount&&readyCount===draft.items.length?'预览与发布 · Preview & release':'预览草稿 · Preview draft',preview,'primary').disabled=!draft.items.length
  btn(actions,'版本 · History',guard(history))
  if(active().live_id)btn(actions,'撤回 · Withdraw',guard(()=>persist('withdraw')))
 }
 async function edit(i){
  const m=modal(),images=await media(i.card)
  el(m,'h2','图片与展签 · Image and label')
  const settings=el(m,'div','','cu-pair')
  for(const [field,label] of [['zh','作品名称'],['en','English title'],['year','年份 · Year'],['credit','摄影署名 · Credit']])input(settings,label,i[field],v=>{i[field]=v;clean();tray()})
  el(m,'p','选择本次展出的图片。母版、视频、佐证仅作内部标记。 · Choose an image. Master, video and evidence remain internal.')
  const grid=el(m,'div','','cu-grid')
  for(const x of images){
   const box=el(grid,'div')
   if(/\.(mp4|mov|webm)$/i.test(x.path))el(box,'p','▶ Video')
   else thumb(box,{source:x.path,turns:x.turns})
   el(box,'small',x.label||x.shot||x.original_name,'literal')
   const role=select(box,'用途 / Role',Object.entries(roles),()=>{})
   role.value=i.tags?.[x.path]||(i.source===x.path?i.role:/\.(mov|mp4|webm)$/i.test(x.path)?'video':/signature|back/.test(x.shot)?'evidence':'cover')
   role.onchange=()=>{(i.tags??={})[x.path]=role.value;if(i.source===x.path)i.role=role.value;clean();tray();update()}
   const use=btn(box,'',()=>{assign(i,x);i.role=role.value;clean();tray();m.close()})
   function update(){use.disabled=!ready(x)||restricted.includes(role.value);use.textContent=use.disabled?tr('仅内部 / 待审核','Private / pending'):tr('使用此图','Use image')}
   update()
  }
  btn(m,'完成 · Done',()=>m.close(),'primary')
 }
 function preview(){
  const m=modal(),bar=el(m,'div','','cu-row'),frame=el(m,'div','','show-wall literal')
  let lang=cn()?'zh':'en'
  const info=el(bar,'strong',slot==='dallas'?tr('Dallas 私享厅预览','Private Dallas preview'):tr('官网栏目预览','Website section preview'))
  function drawPreview(){
   frame.replaceChildren();el(frame,'h2',draft[lang])
   const g=el(frame,'div','','show-grid')
   for(const i of draft.items){
    const x=el(g,'figure');thumb(x,i);el(x,'figcaption',[i[lang]||'—',i.year,i.credit].filter(Boolean).join('  /  '))
   }
  }
  btn(bar,'中文 / EN',()=>{lang=lang==='zh'?'en':'zh';drawPreview()})
  btn(bar,'手机 / Desktop',()=>frame.classList.toggle('compact'))
  drawPreview()
  const errors=draft.items.filter(i=>issues(i).length)
  if(errors.length){
   const todo=el(m,'div','','cu-step')
   frame.before(todo)
   el(todo,'strong',tr('预览不会发布。请先完成以下项目','Private preview. Complete these steps before release'))
   for(const i of errors)el(todo,'p',(i.zh||i.en||i.card)+' — '+issues(i).join(' / '),'literal')
   btn(todo,'返回修改 · Return to edit',()=>m.close())
   return
  }
  if(!draft.zh.trim()||!draft.en.trim())el(bar,'strong',tr('请补齐栏目中英文名','Both collection titles are required'))
  const send=btn(m,slot==='dallas'?'发布至 Dallas · Release privately':'发布至官网 · Publish publicly',guard(async()=>{m.close();await persist('publish')}),'primary')
  send.disabled=!draft.zh.trim()||!draft.en.trim()
 }
 async function history(){
  const m=modal();el(m,'h2','版本记录 · Version history')
  const versions=await call({op:'history',slot})
  if(!versions.length)el(m,'p','尚未保存 · No saved versions')
  for(const r of versions){
   const line=el(m,'p','#'+r.id+' / '+r.action+' / '+new Date(r.created).toLocaleString()+' / '+r.draft.zh,'literal')
   btn(line,'恢复为草稿 · Restore draft',()=>{if(dirty&&!confirm(tr('放弃当前修改？','Discard changes?')))return;draft=structuredClone(r.draft);clean();render();m.close()})
  }
 }
 async function persist(op){
  if(op==='withdraw'&&!confirm(tr('撤回这个栏目的线上版本？未保存的修改将丢失。','Withdraw the live collection and discard unsaved edits?')))return
  if(op==='publish'){
   if(!confirm((slot==='dallas'?'Dallas':'官网 / Public website')+' — '+draft.items.length+tr(' 件。确认展签和图片使用权已核实，并同意向此范围发布？',' works. Confirm labels, image rights and release to this audience?')))return
   for(const i of draft.items){
    alert.textContent=tr('生成展示图…','Preparing display copy…')+i.zh
    const {blob}=await image(i.source,i.turns)
    i.key=(slot==='dallas'?'dallas/':'site/')+await hash(blob)+'.webp'
    const bucket=client.storage.from('show-images')
    const {error}=await bucket.upload(i.key,blob,{cacheControl:'0',upsert:false})
    if(error){const existing=await bucket.download(i.key);if(!existing.data||await hash(existing.data)!==await hash(blob))throw error}
   }
  }
  const r=await call({op,slot,previous:active().id||0,draft,confirmed:op==='publish'})
  db[slot]={id:r.id,draft:structuredClone(op==='withdraw'?active().draft:draft),live_id:op==='publish'?r.id:op==='withdraw'?null:active().live_id}
  dirty=false;open(slot)
  alert.textContent=({save:'✓ 已保存草稿 · Draft saved',publish:'✓ 已发布 · Published',withdraw:'已撤回 · Withdrawn'})[op]
 }
 async function start(keep=false){
  const previous=keep&&draft?draft:null
  const [saved,all]=await Promise.all([call({}),list('qs_folders',{p_query:''},24)])
  if(!await loadNumbers(client,all))throw Error()
  if(!valid)return
  meta.clear();tools.replaceChildren();left.replaceChildren()
  btn(tools,'刷新档案 · Refresh',guard(async()=>{
   await start(true)
  }))
  const fresh=Object.fromEntries(saved.map(v=>[v.slot,v]))
  if(previous&&dirty&&active().id!==fresh[slot]?.id){
   if(!confirm(tr('其他管理员已保存新版本。放弃你的未保存修改并载入新版？','Another editor saved a newer version. Discard local changes to reload?'))){
    fresh[slot]=active()
   }else dirty=false
  }
  db=fresh
  files=all.sort((a,b)=>(Number(b.info.year)||0)-(Number(a.info.year)||0))
  el(tools,'span',files.length+tr(' 份档案',' records')+'   /   '+files.filter(f=>f.archive?.code).length+tr(' 已入库',' registered'))
  const filters=el(left,'div','','cu-filters')
  search=input(filters,'搜索 · Search','',redraw);search.placeholder=tr('作品名或编号','Title or number')
  function filter(title,options){return select(el(filters,'label',title),title,[['',tr('全部','All')],...options],redraw)}
  year=filter('年份 · Year',[...new Set(files.map(f=>String(f.info.year||'?')))].map(v=>[v,v]))
  series=filter('系列 · Series',[...new Set(files.flatMap(f=>seriesOf(f.info)))].map(v=>[v,v]))
  size=filter('长边 · Size',[['small','< 1 m'],['middle','1–3 m'],['large','> 3 m'],['unknown','—']])
  state=filter('入库 · Status',[['yes',tr('已入库','Registered')],['no',tr('待入库','Pending')]])
  grid=el(left,'div')
  if(previous&&(dirty||!active().draft)){
   draft=previous;page=0;render()
  }else open(slot)
  if(previous){
   for(const i of draft.items){
    const f=files.find(x=>x.card===i.card)
    if(!f)continue
    const images=await media(i.card)
    if(!valid)return
    const match=images.find(x=>x.path===i.source)
    if(match&&ready(match)&&!restricted.includes(i.role)){
     if(!i.approved||match.revision!==i.revision){
      i.approved=true;i.revision=match.revision;i.turns=match.turns||0;i.credit=match.credit||i.credit||'';clean()
     }
    }else if(i.approved){i.approved=false;clean()}
    for(const [k,v] of [['zh',f.info.title],['en',f.info.titleEn],['year',f.info.year]]){
     if(!i[k]&&v){i[k]=String(v);clean()}
    }
   }
   tray()
  }
 }
 guard(()=>start())()
 const dispose=()=>{valid=false;dialog?.close();io?.disconnect();urls.forEach(URL.revokeObjectURL);root.replaceChildren()}
 dispose.hasChanges=()=>dirty
 dispose.refresh=guard(()=>start(true))
 return dispose
}
