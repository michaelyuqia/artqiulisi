import {requestList,publicSummary} from './requests.mjs'
import {displayKey,displayFile} from './media.mjs'
import {node as n,button as b,field,studySizes,finishes,fitsPurpose,issue,newLine,measure,frameName,lineProblem,wallAdvice,tier3MaxCm} from './model.mjs'
import {projectCommand,projectIndex,projectsMenu,briefItems,briefPanel} from './projects.mjs'
import {configure} from './study.mjs'
const closed=s=>['withdrawn','closed','declined'].includes(s)
const clean=locale=>({locale,kind:'collector',org:'',city:'',items:[],saved:[]})
const box=(...children)=>{const el=n('div',null,'row');el.append(...children);return el}
const p=text=>n('p',text), heading=text=>n('h1',text)
const action=(text,fn)=>b(text,fn,'primary')
const option=(text,on,fn)=>{const a=b(text,fn);a.setAttribute('aria-pressed',String(on));return a}
const slug=s=>/^[a-zA-Z0-9_-]{1,96}$/.test(s||'')?s:''
export async function mount(client,demo=false,reauthenticate=null,studio=null){
 const scope=studio?.root||document
 const host=scope.querySelector('main'),nav=scope.querySelector('nav'),msg=scope.querySelector('#message')
 const query=new URLSearchParams(location.search)
 let lang=studio?.lang()||(query.get('lang')==='zh'?'zh':'en'),deep=slug(query.get('work'))
 const t=(en,zh)=>lang==='zh'?zh:en
 const kind=k=>k==='commercial'?t('Commercial Projects','商业空间选作'):t('Private Collector','私人藏家')
 const tier=o=>['',t('Original','原作'),t('Ultimate Collector','典藏版'),t('Limited Edition','限量版')][o.tier]
 const title=o=>t(o.en,o.zh)
 const object=o=>'T'+o.tier+' · '+tier(o)
 const disclaimer=()=>t('An inquiry reserves nothing and grants no rights. All options need studio confirmation.','咨询不构成预订或授权。所有选项均待工作室确认。')
 let user,active=false,epoch=0,busy=false,project=clean(lang),dirty=false,offers=[],requests=[],older=false,receipt=null,rev=0
 let projects=null,projectId=null,creating=null
 let page='home',arg,trail=[],pending=null,conflict=null,next='home',queryText='',filter=0,dimension='all',preferred=0
 const urls=[],messages=new Map()
 const historySearch={query:'',filter:'all'}
 function clearHistory(){
  projects=null;projectId=null;creating=null
  requests=[];older=false;receipt=null
  historySearch.query='';historySearch.filter='all'
 }
 let disposed=false,editing=false,firstPaint=true,waitingForReceipt=false
 const sync=()=>studio?.status(dirty||editing||[...messages.values()].some(Boolean),busy)
 function expired(){
  if(disposed)return
  disposed=true;epoch++;busy=false;clear();messages.clear();clearHistory();offers=[];project=clean(lang);user=null;active=false
  nav.inert=host.inert=false;host.removeAttribute('aria-busy')
  studio.status(false,false)
  host.append(p(t('Collector session unavailable. Sign back in through Studio.','藏家会话已失效，请重新登录工作室。')))
 }
 const loaders=new Map()
 const releaseImages=()=>{
  for(const stop of loaders.values())stop()
  loaders.clear()
  urls.splice(0).forEach(s=>URL.revokeObjectURL(s))
 }
 const offer=id=>offers.find(o=>o.id===id)
 const notice=(text='',bad=false)=>{msg.className=bad?'error':'';msg.textContent=text;if(bad)msg.focus()}
 const clear=()=>{releaseImages();host.replaceChildren();nav.replaceChildren();notice()}
 // The tab remembers only an opaque idempotency key. The database resolves
 // it against the current verified buyer, never against a caller-supplied ID.
 const marker=()=> 'qs.buyer.pending.'+user.id
 function remember(key){
  try{if(key)sessionStorage.setItem(marker(),key);else sessionStorage.removeItem(marker())}catch{/* Memory fallback. */}
 }
 function interrupted(){
  try{return sessionStorage.getItem(marker())}catch{return null}
 }
 function invalidate(){
  if(studio)return expired()
  if(user)remember(null)
  if(!demo)offers=[]
  epoch++;busy=false;user=null;active=false;dirty=false;project=clean(lang);clearHistory();rev=0;messages.clear()
  trail=[];pending=null;conflict=null;arg=null;next='home';queryText='';preferred=filter=0;dimension='all';deep=''
  nav.inert=host.inert=false;host.removeAttribute('aria-busy');show('home')
 }
 const subscription=client.auth.onAuthStateChange((evt,s)=>{
  if(evt==='SIGNED_OUT'||user&&s?.user?.id!==user.id||studio&&s?.user?.id&&s.user.id!==studio.uid)invalidate()
 })
 const listeners=studio?{signal:studio.signal}:undefined
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()},listeners)
 window.addEventListener('pagehide',()=>clear(),listeners)
 if(studio){
  studio.signal.addEventListener('abort',()=>{
   disposed=true;epoch++;clearHistory();messages.clear();offers=[];project=clean(lang);subscription?.data?.subscription?.unsubscribe();clear()
  },{once:true})
  studio.localized(value=>{
   if(disposed||lang===value)return
   lang=value
   if(busy||!active||waitingForReceipt||!nav.childElementCount)return
   if(page==='configure'&&arg?.current)arg.x=arg.current()
   show()
  })
  nav.addEventListener('click',e=>{
   if(editing&&page==='configure'&&e.target.closest('button')&&!confirm(t('Leave without adding these changes to the inquiry?','尚未将更改加入咨询，仍要离开吗？'))){
    e.preventDefault();e.stopImmediatePropagation()
   }
  },{capture:true,signal:studio.signal})
  host.addEventListener('input',()=>{if(page==='configure')editing=true;sync()},listeners)
  host.addEventListener('click',e=>{if(page==='configure'&&e.target.closest('[aria-pressed]')){editing=true;sync()}},listeners)
 }
 function image(o){
  if(client.layoutOnly||demo&&!o.image){
   const note=n('span',t('Size study','尺寸示意'),'layout-note')
   note.append(n('small',t('No artwork shown','未展示作品')))
   return note
  }
  const img=new Image();img.width=1;img.height=1;img.alt=title(o)+' · '+o.role;img.decoding='async'
  const fail=()=>img.replaceWith(n('span',t('Image unavailable','图片暂时不可见')))
  img.onerror=fail
  if(displayKey(o.image)){
   const start=()=>{
    if(!loaders.has(img))return
    loaders.get(img)()
    displayFile(client,o.image).then(data=>{
     if(!img.isConnected)return
     img.src=URL.createObjectURL(data);urls.push(img.src)
    }).catch(fail)
   }
   const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(rows=>{
    if(rows.some(x=>x.isIntersecting))start()
   },{rootMargin:'320px'}):null
   loaders.set(img,()=>{observer?.disconnect();loaders.delete(img)})
   if(observer)observer.observe(img);else start()
  }else img.alt=t('Image unavailable','图片暂时不可见')
  return img
 }
 async function rpc(op,params={},name='qs_buyer'){
  if(disposed)throw Error('Session changed')
  const id=epoch
  const {data,error}=await client.rpc(name,{p:{op,...params}})
  if(id!==epoch)throw Error('Session changed')
  if(error)throw error
  if(data==null)throw Error('No confirmation')
  return data
 }
 async function run(fn,failed){
  if(busy||disposed)return
  const id=epoch,origin=scope.activeElement
  busy=nav.inert=host.inert=true;host.setAttribute('aria-busy','true');sync();notice(t('Working…','处理中…'))
  try{await fn(id)}
  catch(e){
   if(id!==epoch)return
   if(e.code==='42501'||/Access denied|Sign in required|JWT expired/i.test(e.message)){
    invalidate()
    if(studio)return
    notice(t('Buyer access unavailable. Check existing invitations in Studio or sign in with a separate buyer account.','无法使用买家账户。请在工作室核对邀请或使用单独的买家账号。'),true)
    if(!demo){const link=n('a',t('Open Studio','前往工作室'));link.href='/studio/';msg.append(' ',link)}
    return
   }
   if(failed)failed(e)
   else notice(t('Could not complete this step. Check your connection and retry.','操作未完成，请检查网络并重试。'),true)
  }finally{
   if(id===epoch){
    busy=nav.inert=host.inert=false
    host.removeAttribute('aria-busy');sync()
    if(msg.textContent===t('Working…','处理中…'))notice()
    if(msg.textContent)msg.focus()
    else if(origin?.isConnected&&origin!==document.body)origin.focus({preventScroll:true})
    else host.focus({preventScroll:true})
   }
  }
 }
 function mark(){dirty=true;project.locale=lang;sync()}
 function go(where,data=null){
  if(where==='login'&&arg?.x)deep=slug(arg.x.id)
  if(page!=='configure')trail.push([page,arg,scrollY])
  show(where,data)
 }
 function back(){const [w,a,y]=trail.pop()||['home',null,0];show(w,a);scrollTo(0,y)}
 function show(where=page,data=arg){
  if(disposed)return
  if(where!=='configure')editing=false
  waitingForReceipt=false;sync()
  if(where==='detail')deep=slug(data)
  clear();page=where;arg=data;if(!studio)document.documentElement.lang=lang==='zh'?'zh-CN':'en'
  const menu=(label,key,fn=()=>go(key,null))=>{
   const el=b(label,fn);if(page===key)el.setAttribute('aria-current','page');nav.append(el)
  }
  if(!demo&&!studio&&!user){
   page='login'
   nav.append(b(t('中文','English'),()=>{lang=t('zh','en');show()}))
   login();return
  }
  if(studio||active&&!demo)menu(t('Collector’s Salon','藏家雅室'),'home')
  if(page!=='home')nav.append(b(t('← Back','← 返回'),back))
  menu(t('Explore','浏览'),'browse');menu(t('Saved','收藏')+' '+project.saved.length,'saved')
  menu(t('Inquiry','咨询')+' '+project.items.length,'review')
  menu(t('My requests','我的咨询'),'track',()=>active?track():enter('track'))
  if(active)menu(t('My account','我的账户'),'account')
  if(!studio){
  if(user)nav.append(b(t('Sign out','退出'),()=>run(async()=>{
   const {error}=await client.auth.signOut({scope:'local'});if(error)throw error
   if(user)invalidate()
  })))
  else menu(t('Buyer sign in','买家登录'),'login',()=>enter(page==='login'?'home':page))
  nav.append(b(t('中文','English'),()=>{if(page==='configure'&&host.querySelector('form')){
   const current=arg.current
   if(current) arg.x=current()
  }
  lang=t('zh','en');show()}))
  }
  if(conflict){resolveDraft();return}
  if(user&&!active&&where!=='register'){page='register';register();return}
  if(active&&projects&&['home','account','browse','saved','review'].includes(page)){
   host.append(projectsMenu({projects,id:projectId,t,switchTo:switchProject,create:name=>switchProject(null,name)}))
  }
  const render={brief,home,account,browse:gallery,saved:gallery,detail,compare,configure:study,review,login,register,track:historyList,receipt:thread}
  ;(render[page]||home)()
  if(studio&&firstPaint){firstPaint=false;return}
  if(studio)nav.scrollIntoView({block:'start'})
  else scrollTo(0,0)
  host.focus({preventScroll:true})
 }
 function account(){
  host.append(heading(t('My account','我的账户')),p(user.email),
   p(t('Choose a setting for your inquiry. Save your draft to keep your choices and saved works.','选择本次咨询的用途。保存草稿即可保留所选项目和收藏。')),
   purpose(),p(dirty?t('Changes in this tab have not been saved.','本页更改尚未保存。'):t('No unsaved changes to this inquiry.','当前咨询没有未保存的更改。')),
   box(saveButton(),b(t('Review selections','核对选择'),()=>go('review')),b(t('View my requests','查看我的咨询'),()=>track())))
 }
 function purpose(){
  return box(...['collector','commercial'].map(k=>option(kind(k),project.kind===k,()=>{
   project.kind=k;mark();preferred=filter=0
   if(page==='home')go('browse',null);else show()
  })))
 }
 function home(){
  if(studio||active&&!demo){
   host.append(heading(t('The Collector’s Salon','藏家雅室')))
   if(project.items.length)host.append(action(t('Continue inquiry','继续咨询')+' · '+project.items.length,()=>go('review')))
   host.append(n('h2',t('Where will the work live?','您想在哪里陈列作品？')),p(t('Choose a setting to begin. You can change it later.','从陈列空间开始选作，稍后可随时更改。')))
   const choices=n('div',null,'purposes')
   for(const [k,label] of [['collector',t('Find a piece for your home or personal collection.','为居所选一件作品，或为个人收藏添一件新作。')],['commercial',t('Select works for a hotel, office or multiple locations.','为酒店、办公场所或多个空间挑选作品。')]]){
    const choice=b('',()=>{if(project.kind!==k){project.kind=k;mark()}preferred=filter=0;queryText='';dimension='all';go('browse')})
    choice.append(n('strong',kind(k)),n('span',label),n('span','→'))
    choices.append(choice)
   }
   const lead=offers.find(o=>displayKey(o.image))
   if(lead&&!client.layoutOnly){
    const intro=n('div',null,'collection-intro'),copy=n('section')
    copy.append(...[...host.childNodes].filter(child=>!child.classList?.contains('project-switcher')),choices)
    const feature=n('figure'),caption=n('figcaption')
    const open=b(t('View artwork →','查看作品 →'),()=>go('detail',lead.id),'link')
    caption.append(n('span',title(lead)+'  ·  '+tier(lead)),open)
    feature.append(art(lead),caption)
    intro.append(copy,feature);host.append(intro)
   }else host.append(choices)
   host.append(box(b(t('Explore all works →','浏览全部作品 →'),()=>go('browse'),'link'),
    b(t('View requests and Studio replies →','查看咨询与工作室回复 →'),()=>track(),'link')))
   if(!offers.length)empty()
   return
  }
  host.append(n('small',t('Private inquiries   /   Qiuli Si Studio','私人咨询   /   司秋利工作室'),'eyebrow'),heading(t('The Collector’s Salon','藏家雅室')),
   p(t('Where will the work live? You can change this later.','您想在哪里陈列作品？稍后可更改。')),purpose(),
   b(t('Explore all works →','浏览全部作品 →'),()=>go('browse',null),'link'))
  if(project.items.length)host.append(action(t('Continue inquiry','继续咨询'),()=>go('review',null)))
  const grid=n('div',null,'cards')
  for(const o of [1,2,3].map(v=>offers.find(a=>a.tier===v)).filter(Boolean))grid.append(card(o))
  host.append(grid)
  if(!offers.length)empty()
  host.append(p(disclaimer()))
 }
 function empty(){
  host.append(p(t('No works to view yet. Please check back later.','暂无可浏览的作品，欢迎稍后再来。')))
  if(studio)return
  if(!demo){const a=n('a',t('Studio website','工作室官网'));a.href='/';host.append(a)}
 }
 function art(o){const wrap=n('div',null,'art');wrap.append(image(o));return wrap}
 const eligibility=o=>o.tier===1?t('Availability to confirm','是否可收藏待确认'):t('Interest only · edition terms under review','仅登记意向 · 版次条款待确认')
 const dimensions=o=>o.width&&o.height?measure(o.width)+' × '+measure(o.height):t('Dimensions to confirm','尺寸待定')
 function star(o){
  const yes=project.saved.includes(o.id)
  const button=b(yes?t('Unsave','取消收藏'):t('Save work','收藏'),()=>{
   if(!yes&&project.saved.length>=200)return notice(t('Remove a saved work first.','请先移除一项收藏。'),true)
   project.saved=yes?project.saved.filter(id=>id!==o.id):[...project.saved,o.id];mark()
   const y=scrollY;show();scrollTo(0,y);scope.getElementById('save-'+o.id)?.focus({preventScroll:true});notice(t('Updated in this tab. Save your draft to sync.','已在本页更新。请保存草稿以同步。'))
  })
  button.id='save-'+o.id;return button
 }
 function card(o,full=false){
  const a=n('article',null,'card')
  a.append(art(o),n('small',object(o),'eyebrow'),n('h2',title(o)),n('small',t(o.zh,o.en)+' · '+o.id),
   p((o.tier===1?t('Documented','原作尺寸'):t('Source reference','原作参考'))+' · '+dimensions(o)),
   n('strong',eligibility(o)),p(t(o.termsEn,o.termsZh)))
  if(o.audience&&o.audience!=='both')a.append(n('small',kind(o.audience)))
  if(full){
   a.append(p(describe(o)))
   if(o.tier>1)a.append(p(t('Study sizes only','仅为尺寸示例')+' · '+studySizes(o).map(v=>measure(v)).join(' · ')),p([...finishes(o),'consult'].map(k=>frameName(k,t)).join(' · ')))
   a.append(p(disclaimer()))
  }
  a.append(box(action(t('View work','查看作品'),()=>go('detail',o.id)),star(o)))
  return a
 }
 function gallery(){
  const saved=page==='saved',commercial=project.kind==='commercial'
  host.append(heading(saved?t('Saved works','我的收藏'):t('Explore works','浏览作品')))
  if(!saved){
   if(studio||active&&!demo){
    host.append(n('h2',commercial?t('Which space are you planning for?','您在为哪类空间选作？'):t('What would you like to explore?','想了解哪类作品？')))
    if(!commercial){
     const options=box()
     for(const [level,reason] of [[1,t('A specific original','了解原作')],[2,t('An edition with artist review','希望艺术家参与审核')],[3,t('A limited edition','了解限量版')]]){
      if(offers.some(x=>x.tier===level))options.append(option(reason,preferred===level,()=>{preferred=level;filter=0;show()}))
     }
     host.append(options,p(t('Your choice brings relevant works to the top. You can browse every approved option.','相关作品将优先显示，您仍可浏览全部已开放作品。')))
    }
   }
   host.append(purpose(),p(commercial?t('For a lobby, compare a fixed original with a proposed edition. For rooms, ask about quantity.','大堂可比较原作与典藏版，多间客房可咨询限量版数量。'):t('Look for a specific original or compare edition studies.','查找特定原作或比较不同版次。')))
   if(commercial)host.append(box(...[ [2,t('Signature wall','主墙')],[3,t('Multiple rooms','多个房间')]].map(([k,v])=>option(v,preferred===k,()=>{preferred=k;filter=0;show()}))))
  }else{
   host.append(p(t('Saving a work keeps it on your list without sending an inquiry or reserving it.','收藏不会发送咨询或预订作品。')),saveButton())
   for(const id of project.saved.filter(id=>!offer(id)))host.append(b(t('Unavailable · remove ','不可用 · 移除 ')+id,()=>{project.saved=project.saved.filter(k=>k!==id);mark();show()}))
  }
  const filters=n('details')
  if(studio){filters.open=!!queryText||dimension!=='all'||!!filter;filters.append(n('summary',t('Search and filter','搜索与筛选')));host.append(filters)}
  const search=field(t('Title, series or reference','作品名、系列或编号'),'search',queryText,'search')
  const label=n('label',t('Reference longest side','参考作品最长边')),select=n('select')
  for(const [k,v] of [['all',t('Any','全部')],['short','≤ 200 cm / 78.74 in'],['long','> 200 cm / 78.74 in'],['unknown',t('Unknown','待定')]])select.add(new Option(v,k))
  select.value=dimension;label.append(select)
  const grid=n('div',null,'cards'),count=n('p');count.setAttribute('role','status')
  let limit=12
  const more=b(t('Show more works','查看更多作品'),()=>{
   const first=limit;limit+=12;refresh();grid.children[first]?.querySelector('button')?.focus()
  })
  function refresh(){
   releaseImages()
   const found=offers.filter(o=>{
    const d=o.width&&o.height?(Math.max(o.width,o.height)>200?'long':'short'):'unknown'
    return (!saved||project.saved.includes(o.id))&&(!filter||filter===o.tier)&&(dimension==='all'||dimension===d)&&[o.id,o.source,o.en,o.zh,o.series].join(' ').toLowerCase().includes(queryText.trim().toLowerCase())
   }).sort((a,b)=>Number(b.tier===preferred)-Number(a.tier===preferred))
   count.textContent=found.length?t('Works · ','作品 · ')+found.length:saved&&!project.saved.length?t('No saved works yet.','尚无收藏。'):t('No matches. Try clearing your filters.','没有匹配结果，请清除筛选条件。')
   grid.replaceChildren(...found.slice(0,limit).map(o=>card(o)))
   more.hidden=found.length<=limit
  }
  search.lastChild.oninput=e=>{queryText=e.target.value;refresh()}
  select.onchange=()=>{dimension=select.value;refresh()}
  const filterHost=studio?filters:host
  filterHost.append(box(search,label),box(...[0,1,2,3].map(k=>option(k?tier({tier:k}):t('Show all','全部'),filter===k,()=>{filter=k;if(!k){preferred=0;queryText='';dimension='all'}show()})),
   b(t('Compare','比较'),()=>go('compare',null)),
   b(t('Refresh catalog','刷新作品'),()=>run(async()=>{
    offers=await rpc('catalog');show()
    notice(t('Catalog updated. Check any changed selections before sending.','作品已刷新，提交前请核对所选作品。'))
   }))))
  host.append(count,grid,more)
  refresh();if(!offers.length)empty()
 }
 function describe(o){
  return [null,t('Fixed original. One work. Viewing and acquisition by inquiry.','原作仅一件，观看与收藏均需咨询。'),
   t('Proposed ceramic edition with individual artist review. Any mark or minor adjustment is discretionary.','拟由艺术家逐件审核的陶瓷典藏版。加印或微调由艺术家决定。'),
   t('Numbered edition. Maximum longest side before framing · ','编号限量版。装框前最长边上限 · ')+measure(tier3MaxCm)+t('. Quantity needs review.','。数量待核实。')][o.tier]
 }
 function compare(){
  host.append(heading(t('Compare works','比较作品')),p(t('Different titles may show different compositions. Edition formats and finishes are studies only.','不同标题可能对应不同构图。版次尺寸和配框仅供参考。')))
  const grid=n('div',null,'cards')
  let shown=0
  const more=b(t('Compare more works','比较更多作品'),()=>{const i=shown;append();grid.children[i]?.querySelector('button')?.focus()})
  function append(){
   for(const o of offers.slice(shown,shown+12))grid.append(card(o,true))
   shown+=12;more.hidden=shown>=offers.length
  }
  append()
  host.append(grid,more);if(!offers.length)empty()
 }
 function detail(){
  const o=offer(arg)
  if(!o){
   host.append(heading(t('Reference unavailable','该作品暂不可查看')),p(t('This link is no longer available. Your other selections have been kept.','链接已失效，其他已选项目已保留。')),action(t('Browse approved works','浏览已开放的作品'),()=>go('browse',null)))
   return
  }
  const a=n('section',null,'split'),text=n('div')
  text.append(n('small',object(o)+' · '+o.id,'eyebrow'),heading(title(o)),p([o.series,o.year,o.medium].filter(Boolean).join(' · ')),p(t('Image','图片')+' · '+o.role),p(dimensions(o)),...(o.storyEn&&o.storyZh?[p(t(o.storyEn,o.storyZh))]:[]),n('h2',t('What you’re requesting','咨询内容')),p(describe(o)),n('strong',eligibility(o)),p(t(o.termsEn,o.termsZh)),p(disclaimer()),
   box(fitsPurpose(o,project.kind)?action(o.tier===1?t('Ask about this original','咨询原作'):t('Study size & frame','查看尺寸与配框'),()=>go('configure',{x:newLine(o),i:-1})):action(t('Switch inquiry to ','将本次咨询切换为')+kind(o.audience),()=>{project.kind=o.audience;mark();show()}),star(o)))
  if(fitsPurpose(o,project.kind)&&o.usage&&project.kind==='commercial')text.append(b(t('Ask about image use separately','另行咨询图像用途'),()=>go('configure',{x:newLine(o,'usage'),i:-1}),'link'))
  for(const other of offers.filter(x=>x.id!==o.id&&x.source===o.source))text.append(b(t('Related work · ','相关作品 · ')+object(other)+' · '+title(other),()=>go('detail',other.id)))
  a.append(art(o),text);host.append(a)
 }
 function study(){
  const {x,i}=arg,o=offer(x.id)
  if(!o||o.version!==x.version)return empty()
  const current={...x}
  if(i>=0&&project.items[i]?.version!==o.version)host.append(p(t('Updated reference. Read the current terms before updating this line.','资料已变更，请核对新条款后再更新此项。')))
  configure({host,o,x:current,t,image,editing:i>=0,observe:get=>arg.current=get,commit:item=>{
   if(i<0&&project.items.length>=40)return notice(t('Up to 40 requests per submission.','每次最多提交 40 项咨询。'),true)
   if(i>=0)project.items[i]=item;else project.items.push(item)
   mark();trail=trail.filter(([k])=>!['configure','review'].includes(k));show('review',null)
  }})
 }
 function enter(target){
  next=target
  if(user)return go('register',null)
  go('login',null)
 }
 function login(){
  if(reauthenticate){host.append(action(t('Return to test sign-in','返回测试登录'),reauthenticate));return}
  const panel=n('form',null,'panel narrow')
  panel.append(heading(t('Buyer sign in','买家登录')),p(t('Use your verified Studio email. Your project stays in this tab until you save.','使用已验证的工作室邮箱。保存前请保留本页面。')))
  if(demo){
   panel.append(action(t('Use sample buyer','模拟买家登录'),()=>{client.signIn();boot()}),
    b(t('Try registration','模拟注册'),()=>{client.signIn({newAccount:true});boot()}))
  }else{
   const email=field(t('Email','邮箱'),'email','','email',254),password=field(t('Password','密码'),'password','','password',256)
   const mail=email.lastChild,pw=password.lastChild
   mail.required=true;mail.autocomplete='email';pw.autocomplete='current-password';pw.required=true
   const goIn=n('button',t('Sign in','登录'),'primary')
   panel.onsubmit=e=>{e.preventDefault();run(async id=>{
    const {error}=await client.auth.signInWithPassword({email:mail.value.trim(),password:pw.value})
    pw.value='';if(error)throw error
    await identify(id)
   },()=>notice(t('Unable to sign in. Retry or use email verification.','登录失败，请重试或使用邮箱验证。'),true))}
   const send=b(t('New or returning? Email a sign-in link','注册或通过邮箱验证登录'),()=>{
    if(!mail.reportValidity())return
    const last=Number(sessionStorage.getItem('buyer-link-time')||0)
    if(Date.now()-last<60000)return notice(t('Wait one minute before resending.','请一分钟后重试。'),true)
    sessionStorage.setItem('buyer-link-time',String(Date.now()))
    const dest=new URL('/collect/',location.origin);dest.searchParams.set('lang',lang)
    if(deep)dest.searchParams.set('work',deep)
    run(async()=>{
     const {error}=await client.auth.signInWithOtp({email:mail.value.trim(),options:{emailRedirectTo:dest.href,shouldCreateUser:true,data:{entry:'collector'}}})
     if(error)throw error
     notice(t('Check your email and spam folder. Follow the link to verify. Keep this tab open for any unsaved selections.','请查收邮件及垃圾箱，点击链接验证。保留本页以免丢失未保存的选择。'))
    },()=>notice(t('Email verification unavailable. Please try again in one minute or use your password.','邮箱验证暂时无法使用。一分钟后重试或使用密码。'),true))
   })
   panel.append(email,send,password,goIn)
  }
  host.append(panel)
 }
 function register(){
  const panel=n('form',null,'panel narrow'),label=field(t('Name','姓名'),'person','','text',100)
  label.lastChild.required=true;label.lastChild.minLength=2;label.lastChild.autocomplete='name'
  panel.append(heading(t('Open your buyer account','开通买家账户')),p(user.email),label,p(t('A collector account covers commercial inquiries too. Studio and private room access are separate.','藏家账户也可用于商业咨询。工作室及私享厅权限需另行申请。')),n('button',t('Open account','开通账户'),'primary'))
  panel.onsubmit=e=>{e.preventDefault();run(async id=>{
   await rpc('apply',{role:'collector',person:label.lastChild.value.trim()},'qs_portal')
   await identify(id)
  },()=>notice(t('Account setup unavailable. Check your name and existing access with the studio.','无法开通，请核对姓名，或联系工作室确认账户权限。'),true))}
  host.append(panel)
 }
 async function identify(id){
  const {data,error}=await client.auth.getSession()
  if(id!==epoch)return
  if(error)throw error
  if(!data.session){if(studio)return expired();if(!demo)return show('login',null);finishLogin();return}
  const check=await client.auth.getUser()
  if(id!==epoch)return
  if(check.error||!check.data.user)throw Error('Sign in required')
  if(studio&&(data.session.user?.id!==studio.uid||check.data.user.id!==studio.uid))return expired()
  user=check.data.user
  const access=await rpc('account')
  if(!access.collector){if(studio)return expired();show('register',null);return}
  const draft=await readDraft(null)
  projects=projectIndex(draft)
  offers=await rpc('catalog')
  active=true;rev=draft.rev
  if(draft.project&&dirty){conflict=draft;show('review',null);return}
  if(draft.project)project={...clean(lang),...draft.project}
  const key=interrupted()
  if(key&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)){
   pending={key}
   return checkReceipt()
  }
  if(next==='track')await fetchHistory()
  finishLogin()
 }
 function finishLogin(){
  const target=next
  next='home';trail=[]
  if(target==='track'&&active)return show('track',null)
  if(['detail','configure'].includes(target)&&deep)return show('detail',deep)
  if(target==='review'||target==='saved'||dirty)return show(target==='saved'?'saved':'review',null)
  if(deep)return show('detail',deep)
  show('home',null)
 }
 async function refreshCatalog(){
  if(!active||disposed||busy)return
  const id=epoch
  let latest,failed=false
  try{latest=await rpc('catalog')}catch{latest=[];failed=true}
  if(id!==epoch||disposed||busy)return
  if(JSON.stringify(latest)===JSON.stringify(offers)&&!failed)return
  offers=latest
  if(page==='configure'&&arg?.current)arg.x=arg.current()
  if(['detail','configure','browse','home','saved','compare','review','brief'].includes(page)&&!pending)show()
  if(failed)notice(t('Cannot verify visibility. Refresh to retry.','暂时无法确认可见范围，请刷新重试。'),true)
 }
 if(studio)studio.refresh=refreshCatalog
 if(!demo)document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCatalog()},listeners)
 function boot(){return run(async id=>{
  if(!studio&&demo)offers=await rpc('catalog')
  await identify(id)
 },()=>{clear();host.append(heading(t('Temporarily unavailable','暂时无法加载')),p(t('Check your connection. Saved records have not been cleared.','请检查网络。已保存记录未被清空。')),action(t('Retry','重试'),boot))})}
 async function readDraft(id=projectId){
  const draft=await rpc(...projectCommand('draft',id))
  projectIndex(draft,id)
  return draft
 }
 function switchProject(id,name=''){
  if(dirty||editing||waitingForReceipt){
   if(page!=='review')go('review',null)
   return notice(t('Save your current draft before changing projects.','切换项目前，请先保存当前草稿。'),true)
  }
  if(!name&&id===projectId)return
  run(async()=>{
   let draft
   if(name){
    if(creating?.name!==name)creating={name,key:crypto.randomUUID(),locale:lang}
    draft=await rpc('project_create',creating)
    if(!draft.projectId||draft.name!==name)throw Error('Unexpected project')
    id=draft.projectId
   }else draft=await readDraft(id)
   const index=projectIndex(draft,id)
   const latest=await rpc('catalog')
   if(!Array.isArray(latest))throw Error('Invalid catalogue')
   projects=index;projectId=id;creating=null;offers=latest;rev=draft.rev
   project={...clean(lang),...draft.project};pending=null;conflict=null
   trail=[];preferred=filter=0;queryText='';dimension='all';deep=''
   show(project.items.length?'review':'browse',null)
   notice(t('Opened project · ','已打开项目 · ')+(draft.name||t('Default draft','默认草稿')))
  },()=>notice(t('Could not open this project. Your current draft is unchanged. Retry to check the saved project.','无法打开此项目，当前草稿保持不变。请重试以核对已保存项目。'),true))
 }
 function openBrief(){
  run(async()=>{
   offers=await rpc('catalog')
   if(invalid()){
    show('review',null)
    return notice(t('Review the changed selections before opening the brief.','请核对变更的作品后再查看简报。'),true)
   }
   go('brief')
  })
 }
 function brief(){
  if(invalid()||!project.items.length)return show('review',null)
  const items=briefItems(project,offers)
  host.append(briefPanel({items,name:projects?.find(row=>row.id===projectId)?.name||t('Default draft','默认草稿'),
   revision:rev,draft:dirty,org:project.org,city:project.city,t,close:back}))
 }
 function resolveDraft(){
  const cloud=conflict
  host.append(heading(t('Choose a draft','选择草稿')),p(t('A different revision is on file. Keeping this tab replaces the saved version only on your next save or submission.','存在其他版本。保留本页时，只有下次保存或提交才会替换已保存的版本。')))
  for(const [caption,draft] of [[t('On file','已保存'),cloud.project],[t('This tab','本页'),project]]){
   const panel=n('article',null,'panel');panel.append(n('h2',caption),p(draft?.city||''))
   for(const x of draft?.items||[])panel.append(p([x.id,'v'+x.version,x.quantity+' × '+measure(x.size,x.unit),frameName(x.frame,t),x.placement,x.notes].filter(Boolean).join(' · ')))
   host.append(panel)
  }
  const choose=useCloud=>{
   if(useCloud){project={...clean(lang),...cloud.project};dirty=false;pending=null}
   rev=cloud.rev;conflict=null;next='home';trail=[];show('review',null)
  }
  host.append(box(action(t('Load saved version','读取云端版本')+' ('+(cloud.project?.items.length||0)+')',()=>choose(true)),b(t('Keep this tab','保留本页')+' ('+project.items.length+')',()=>choose(false))))
 }
 function saveButton(){return b(t('Save draft','保存草稿'),()=>active?write(false):enter('review'))}
 function summary(a,o,x){
  a.append(n('h3',title(o)),n('small',object(o)+' · '+o.id+' · v'+o.version),p(t(o.termsEn,o.termsZh)))
  if(x.intent==='usage')a.append(p([t('Image use only','仅咨询图像使用'),x.media,x.territory,x.duration,t('Exclusive','独家')+' · '+x.exclusive].filter(Boolean).join(' / ')))
  else{
   a.append(p(t('Documented reference','原作参考')+' · '+dimensions(o)))
   if(o.tier>1)a.append(p(t('Preference','意向')+' · '+(x.size==null?t('Size open','尺寸待定'):measure(x.size,x.unit))+' · '+frameName(x.frame,t)+' × '+x.quantity))
   if(x.wallWidth||x.wallHeight)a.append(p(t('Wall','墙面')+' · '+measure(x.wallWidth,x.unit)+' × '+measure(x.wallHeight,x.unit)+' · '+t('Fit to confirm','适配待确认')))
   if(x.placement)a.append(p(t('Location · ','位置 · ')+x.placement))
   if(x.wallWidth||x.wallHeight)a.append(n('p',wallAdvice(o,x,t),'fit-advice'))
  }
  if(x.notes)a.append(p(x.notes))
 }
 function invalid(){
  return project.saved.some(id=>!offer(id))||project.items.some(x=>issue(offer(x.id),x)||!fitsPurpose(offer(x.id),project.kind))
 }
 function review(){
  host.append(heading(t('Review your inquiry','核对咨询')),purpose())
  for(const [i,x] of project.items.entries()){
   const o=offer(x.id),a=n('article',null,'panel'),problem=issue(o,x)||(!fitsPurpose(o,project.kind)?'purpose':''),row=box()
   if(o&&!problem){a.append(art(o));summary(a,o,x)}
   else a.append(n('h2',x.id),p(lineProblem(problem,t)))
   if(problem==='purpose')row.append(b(kind(o.audience),()=>{project.kind=o.audience;mark();show()}))
   else if(o&&(x.intent==='physical'||o.usage))row.append(b(problem?t('Review new terms','核对新条款'):t('Edit','修改'),()=>go('configure',{x:{...x,version:o.version},i})))
   row.append(b(t('Remove','移除'),()=>{project.items.splice(i,1);mark();trail=[];show('review',null)}))
   a.append(row);host.append(a)
  }
  if(!project.items.length)host.append(p(t('Choose a work to start your inquiry.','请选择一件作品开始咨询。')))
  host.append(b(t('Add another work','继续挑选'),()=>go('browse',null),'link'))
  const fields=box()
  for(const [key,label] of [['city',t('Delivery city · optional','交付城市 · 选填')],['org',t('Organization · optional','机构 · 选填')]]){
   if(key==='org'&&project.kind!=='commercial'&&!project.org)continue
   const f=field(label,key,project[key]);f.lastChild.oninput=e=>{project[key]=e.target.value;mark()};fields.append(f)
  }
  host.append(fields,p(disclaimer()),p(active?t('Private replies here for ','站内私信将发送至 ')+user.email:t('Sign in to save or send.','登录后可保存或发送。')))
  if(invalid())host.append(p(t('Review changed references. Remove unavailable ones from Saved and Inquiry before continuing.','请核对有变化的作品，并移除收藏和咨询中已下架的项目。')))
  const row=box(saveButton())
  if(active&&project.kind==='commercial'&&project.items.length&&!invalid())row.append(b(t('Preview bilingual brief','预览双语简报'),openBrief))
  if(project.items.length)row.append(action(active?t('Send project inquiry','发送项目咨询'):t('Sign in to continue','登录后继续'),()=>active?write(true):enter('review')))
  host.append(row)
 }
 function interruption(){
  waitingForReceipt=true;clear()
  const panel=n('section',null,'panel narrow')
  panel.append(heading(t('Did the studio receive it?','工作室收到咨询了吗？')),
   p(t('The confirmation was interrupted. Check for a receipt before sending again. This check sends nothing.','确认中断，请先查询回执。查询不会重复发送咨询。')),
   action(t('Check receipt','查询回执'),()=>run(checkReceipt,interruption)))
  host.append(panel)
  host.focus()
  scrollTo(0,0)
 }
 async function checkReceipt(){
  const {id,projectId:found}=await rpc('lookup',{key:pending.key})
  const target=id?(found??null):projectId
  const draft=await readDraft(target)
  if(id)receipt=await fetchReceipt(id)
  remember(null)
  if(id){
   projects=projectIndex(draft,target);projectId=target
   rev=draft.rev
   project={...clean(lang),...draft.project}
   dirty=false;pending=null;trail=[];next='home'
   show('receipt',id)
   notice(t('Receipt found. Nothing was sent again.','已找到回执，未重复提交。'))
  }else{
   if(draft.rev!==rev)conflict=draft
   show('review',null)
   notice(t('No receipt found yet. Check your selections before retrying.','暂未查到回执，请核对后重试。'))
  }
 }
 function write(send){
  if(!active||busy)return
  if(invalid()||send&&!project.items.length)return notice(t('Resolve all flagged references before continuing.','请先核对全部异常项目。'),true)
  const copy=structuredClone(project),body=JSON.stringify({projectId,copy})
  if(send&&pending?.body!==body)pending={body,key:crypto.randomUUID()}
  if(send)remember(pending.key)
  run(async()=>{
   const result=await rpc(...projectCommand(send?'submit':'save',projectId,{rev,project:copy,...(send?{key:pending.key}:{})}))
   if((result.projectId??null)!==projectId)throw Error('Project mismatch')
   if(!send){
    const index=projectIndex(result,projectId)
    if(index)projects=index
    dirty=false;rev=result.rev
    if(page==='account')show()
    notice(t('Draft saved to your account.','草稿已保存至账户。'));return}
   if(!result.id||!result.lines?.length)throw Error('Missing receipt')
   dirty=false;remember(null);rev++;pending=null;receipt=result
   project={...clean(lang),saved:copy.saved,kind:copy.kind};trail=[];show('receipt',result.id)
   notice(t('Inquiry received. The studio will review each line.','已收到咨询，工作室将逐项核对。'))
  },e=>{
   if(/Stale version|Selection changed|Retry conflict/.test(e.message)){
    if(send)remember(null)
    const stale=e.message==='Stale version'
    offers=[];clear();host.append(heading(t('Review changes','核对变更')),p(t('Nothing was resubmitted. Check My requests if a receipt was interrupted.','未重新提交。若确认中断，请查阅我的咨询。')),
     action(t('Refresh records','刷新记录'),()=>run(async()=>{
      offers=await rpc('catalog');const draft=await readDraft()
      if(stale)conflict=draft
      show('review',null)
     })))
   }else if(send)interruption()
   else notice(t('Save not confirmed. Keep this tab open and retry.','未确认保存，请保留本页后重试。'),true)
  })
 }
 function state(s){
  const v={submitted:['Submitted','已提交'],review:['Studio review','工作室审核'],management:['Management review','管理审核'],artist:['Artist review','艺术家审核'],technical:['Technical review','技术核对'],rights:['Rights review','授权核对'],needs_info:['Your answer needed','待您补充'],replied:['Studio replied','工作室已回复'],declined:['Declined','未通过'],closed:['Closed','已结束'],withdrawn:['Withdrawn','已撤回']}
  return t(...(v[s]||v.review))
 }
 function overall(r){
  const statuses=r.lines.map(x=>x.status)
  if(statuses.every(s=>s===statuses[0]))return state(statuses[0])
  if(statuses.every(closed))return state('closed')
  if(statuses.includes('needs_info'))return state('needs_info')
  return t('In progress · ','处理中 · ')+statuses.filter(s=>!closed(s)).length+'/'+statuses.length
 }
 async function fetchHistory(append=false){
  const before=append?requests.at(-1)?.id:null
  const result=publicSummary(await rpc('history',{before}))
  const merged=append?[...requests,...result.rows]:result.rows
  if(new Set(merged.map(r=>r.id)).size!==merged.length)throw Error('Repeated receipt')
  requests=merged;older=result.more
 }
 async function fetchReceipt(id){
  const value=await rpc('receipt',{id,recent:true})
  if(value.id!==id||!value.lines?.length||!value.project?.items)throw Error('Missing receipt')
  return value
 }
 function updateReceipt(value){
  receipt=value
  const summary=requests.find(x=>x.id===value.id)
  if(summary)summary.lines.forEach((x,i)=>{x.status=value.lines[i].status})
 }
 function track(id,append=false,target=0){
  run(async()=>{
   if(id){
    const fromList=page==='track'
    const current=await fetchReceipt(id)
    updateReceipt(current)
    if(fromList)go('receipt',id);else show('receipt',id)
    if(target)requestAnimationFrame(()=>{
     if(disposed||page!=='receipt'||receipt!==current)return
     const article=host.querySelector('[data-receipt-line="'+target+'"]')
     const point=Array.from(article?.querySelectorAll('.message')||[]).at(-1)||article
     point?.focus()
     point?.scrollIntoView({block:'center'})
    })
    return
   }
   const offset=append?requests.length:0
   await fetchHistory(append)
   trail=[];show('track',null)
   if(append)requestAnimationFrame(()=>{
    if(!disposed&&page==='track'){
     const next=[...host.querySelectorAll('article[data-request-index]')].find(a=>Number(a.dataset.requestIndex)>=offset)
     const first=next?.querySelector('button')||host.querySelector('.request-count')
     first?.focus();first?.scrollIntoView({block:'center'})
    }
   })
  },()=>notice(id?t('Receipt unavailable. Retry to check the latest messages.','暂时无法加载回执，请重试。'):
    t('Could not load requests. Your previous results are unchanged. Please retry.','无法加载咨询，原结果已保留，请重试。'),true))
 }
 function historyList(){
  host.append(heading(t('My requests','我的咨询')),b(t('Refresh','刷新'),()=>track()))
  if(!requests.length){host.append(p(t('No inquiries submitted yet.','还没有提交咨询。')));return}
  requestList(host,{requests,older,t,state,overall,search:historySearch,
   open:(id,line)=>track(id,false,line),loadMore:()=>track(null,true),fetchPage:params=>rpc('history',params),denied:invalidate})
 }
 function thread(){
  const r=receipt?.id===arg?receipt:null
  if(!r){host.append(p(t('This inquiry is unavailable.','无法查看此咨询。')));return}
  host.append(heading(t('Inquiry receipt','咨询回执')),p(r.id+' · '+new Date(r.created).toLocaleString()),p([r.projectName,kind(r.project.kind),r.project.org,r.project.city].filter(Boolean).join(' · ')),
   n('h2',overall(r)),p(t('Keep this reference. Return to My requests to check Studio replies and answer questions.','请保留咨询编号。返回“我的咨询”查看工作室回复并补充信息。')),b(t('Refresh messages','刷新消息'),()=>track(r.id)),p(disclaimer()))
  for(const line of r.lines){
   const a=n('article',null,'panel'),key=r.id+':'+line.line
   a.dataset.receiptLine=String(line.line)
   a.tabIndex=-1
   a.append(n('small',line.line+' / '+state(line.status),'eyebrow'))
   if(!closed(line.status)){
    const hint=line.status==='needs_info'?t('The Studio has a question. Please reply below.','工作室需要补充信息，请在下方回复。'):
     line.status==='replied'?t('Read the Studio reply below. You can continue the conversation here.','请查看下方的工作室回复，您可在此继续交流。'):
     t('Awaiting Studio review. You can add a private message below.','待工作室核对。您可以在下方补充私信。')
    a.append(n('p',hint,'next-step'))
   }
   if(r.inactive?r.inactive.includes(line.line):offer(line.snapshot.id)?.version!==line.snapshot.version)
    a.append(p(t('As submitted. This version is no longer in the current catalog.','以下为提交时的记录，此版本已不在当前目录中。')))
   summary(a,line.snapshot,r.project.items[line.line-1])
   if(line.older){
    const previous=b(t('Earlier messages','更早的消息'),()=>run(async()=>{
     const before=line.messages[0].rev
     const result=await rpc('earlier',{id:r.id,line:line.line,before})
     if(!Array.isArray(result.messages)||!result.messages.length||result.messages.at(-1).rev>=before)throw Error()
     line.messages=[...result.messages,...line.messages];line.older=result.older
     show('receipt',r.id)
     const first=host.querySelectorAll('article')[line.line-1].querySelector('.message')
     first?.focus()
    },()=>notice(t('Could not load earlier messages. Try again.','早期消息加载失败，请重试。'),true)))
    a.append(previous)
   }
   for(const m of line.messages)a.append(Object.assign(n('strong',(m.by==='studio'?t('Studio','工作室'):t('You','您'))+' · '+new Date(m.at).toLocaleString(),'message'),{tabIndex:-1}),p(m.text))
   if(!closed(line.status)){
    const answer=field(t('Private reply or requested change','私信回复或提出修改'),'answer',messages.get(key),'textarea',2000)
    answer.lastChild.oninput=e=>{messages.set(key,e.target.value);sync()}
    const send=withdraw=>{
     const text=withdraw?'':answer.lastChild.value.trim()
     if(!withdraw&&!text){notice(t('Enter a message first.','请填写回复。'),true);answer.lastChild.focus();return}
     run(async()=>{
      const updated=await rpc(withdraw?'withdraw':'reply',{id:r.id,rev:r.rev,line:line.line,text,recent:true})
      messages.delete(key);updateReceipt({...updated,inactive:r.inactive,projectName:r.projectName,projectId:r.projectId});show('receipt',r.id)
      notice(withdraw?t('Item withdrawn.','此项已撤回。'):t('Reply recorded. Your original request is unchanged.','回复已记录，原咨询保持不变。'))
     },()=>notice(t('Update unconfirmed. Refresh messages and review the latest status before retrying.','更新未确认。请刷新消息，核对最新状态后再重试。'),true))
    }
    const confirm=n('details');confirm.append(n('summary',t('Withdraw this item','撤回此项')),p(t('This closes this line only. Its history remains.','仅结束此项，历史记录会保留。')),b(t('Confirm withdrawal','确认撤回'),()=>send(true)))
    a.append(answer,action(t('Send reply','发送回复'),()=>send(false)),confirm)
   }
   host.append(a)
  }
  host.append(b(t('Start another inquiry','继续挑选'),()=>go('browse',null)))
 }
 return boot()
}
