import {node,button,field} from './model.mjs'

// History contains only buyer-visible titles and statuses in immutable submission
// order. Never search the internal CRM case or prefetch message bodies.
const queryLimit=200
const titleOnly=query=>Array.from(query).slice(0,queryLimit).join('')
const done=status=>['closed','withdrawn','declined'].includes(status)
export function matchingItems(receipt,{query='',filter='all'}={}){
 const key=titleOnly(query).trim().toLowerCase()
 const matchesId=receipt.id.toLowerCase().includes(key)
 return receipt.lines.flatMap(({status,snapshot},i)=>{
  if(filter==='closed'?!done(status):filter!=='all'&&status!==filter)return []
  if(!matchesId&&![snapshot.en,snapshot.zh].some(title=>title?.toLowerCase().includes(key)))return []
  return [i+1]
 })
}

// A supplied function binds the caller's current session. Only allow the fields
// used by the list through, even when the server returns a larger payload.
export function publicSummary(page,limit=12){
 if(!Array.isArray(page?.rows)||page.rows.length>limit||typeof page.more!=='boolean'||
   page.more&&!page.rows.length)throw Error('Invalid history page')
 const rows=page.rows.map(row=>{
  if(!row?.id||!Array.isArray(row.lines)||!row.lines.length||row.lines.length>40)throw Error('Invalid receipt')
  return {id:row.id,created:row.created,lines:row.lines.map(({snapshot:{en,zh},status})=>{
   if(typeof status!=='string')throw Error('Invalid status')
   return {snapshot:{en,zh},status}
  })}
 })
 return {rows,more:page.more,stamp:page.stamp,search:page.search===true}
}

// Bounded cursor reads keep backpressure on the existing service. An older
// server has no revision stamp, so check the head again after traversing.
export async function scanRequests(fetchPage,previous=null,current=()=>true,criteria={}){
 const query=titleOnly(criteria.query??'').trim(),filter=criteria.filter||'all'
 const search=query||filter!=='all'?{search:true,query,filter}:{}
 const scope=JSON.stringify(search)
 if(previous&&previous.scope!==scope)throw Error('History changed')
 const rows=previous?[...previous.rows]:[],ids=new Set(rows.map(r=>r.id))
 let stamp=previous?.stamp,head=previous?.head,assisted=previous?.assisted
 for(let page=0;page<20;page++){
  if(!current())return null
  const params={index:true,...search,before:rows.at(-1)?.id??null}
  if(stamp!=null)params.stamp=stamp
  const result=publicSummary(await fetchPage(params),100)
  if(!current())return null
  if(!rows.length){
   stamp=result.stamp;assisted=result.search
   if(stamp==null)head=JSON.stringify(result)
  }
  if(result.stamp!==stamp||result.search!==assisted||assisted&&!stamp)throw Error('History changed')
  for(const row of result.rows){
   if(ids.has(row.id))throw Error('History changed')
   ids.add(row.id)
   rows.push(row)
  }
  // New servers filter before the page limit. Wait for a user request
  // before retrieving the next matching page, even for a common title.
  if(assisted)return {rows,more:result.more,stamp,assisted,scope}
  if(!result.more){
   if(stamp==null&&rows.length>result.rows.length){
    const latest=publicSummary(await fetchPage({index:true,...search,before:null}),100)
    if(!current())return null
    if(head!==JSON.stringify(latest))throw Error('History changed')
   }
   return {rows,more:false,stamp,head,assisted,scope}
  }
 }
 return {rows,more:true,stamp,head,assisted,scope}
}

export function requestList(host,{requests,older,t,state,overall,search,open,loadMore,fetchPage,denied}){
 const controls=node('div',null,'request-controls')
 const label=field(t('Artwork title or receipt number','作品名或咨询编号'),'lookup',search.query,'search',queryLimit)
 const input=label.lastChild
 input.autocomplete='off'
 const status=node('label',t('Item status','项目状态')),select=node('select')
 const statuses=['needs_info','replied','submitted','review','management','artist','technical','rights']
 for(const [key,name] of [
  ['all',t('All items','全部项目')],...statuses.map(key=>[key,state(key)]),
  ['closed',t('All completed or withdrawn','已结束或撤回')],['withdrawn',state('withdrawn')],['declined',state('declined')]
 ]){
  const item=node('option',name)
  item.value=key
  select.append(item)
 }
 select.value=search.filter
 status.append(select)
 const reset=button(t('Clear filters','清除筛选'),()=>{
  input.value=''
  select.value='all'
  render()
  input.focus()
 },'link')
 controls.append(label,status,reset)
 const count=node('p'),list=node('section')
 count.setAttribute('role','status')
 count.tabIndex=-1
 count.className='request-count'
 const next=button(t('Load older requests','加载更早的咨询'),loadMore)
 const retry=button('',()=>extend())
 host.append(controls,count,retry,list)
 let index=null,pending=false,failed=false,limit=12
 const filtering=()=>!!search.query.trim()||search.filter!=='all'
 const current=()=>list.isConnected&&filtering()
 let run=0,timer
 async function extend(){
  if(pending||!current())return
  const id=++run,valid=()=>current()&&id===run
  pending=true;failed=false;draw()
  try{
   const found=await scanRequests(fetchPage,index,valid,search)
   if(!valid())return
   index=found
  }catch(e){
   if(!valid())return
   if(e.code==='42501'||/Access denied|Sign in required|JWT expired/i.test(e.message))return denied()
   failed=true;index=null
  }
  if(valid()){pending=false;draw()}
 }
 function render(event){
  clearTimeout(timer)
  run++;pending=false;index=null;failed=false;limit=12
  search.query=titleOnly(input.value)
  search.filter=select.value
  if(!older||!filtering())return draw()
  if(event?.type!=='input')return extend()
  // Keep typing fluid and show matches already on screen while waiting.
  // No query, message or draft content goes into a URL or local storage.
  pending=true;draw()
  if(!event.isComposing)timer=setTimeout(()=>{
   pending=false
   extend()
  },230)
 }
 function draw(){
  const active=filtering(),source=active&&index?index.rows:requests
  const partial=active&&older&&(!index||index.more)
  retry.hidden=!partial||pending||index?.assisted===true
  retry.textContent=failed?t('Retry full search','重新搜索全部咨询'):t('Continue searching older requests','继续搜索更早的咨询')
  count.setAttribute('aria-busy',String(pending))
  list.replaceChildren()
  let total=0
  for(const [index,r] of source.entries()){
   const numbers=matchingItems(r,search)
   if(!numbers.length)continue
   total++
   if(active&&total>limit)continue
   const card=node('article',null,'panel request-card')
   card.dataset.requestIndex=String(index)
   const title=i=>t(r.lines[i-1].snapshot.en,r.lines[i-1].snapshot.zh)
   const view=button(t('View receipt','查看回执'),()=>open(r.id),'primary')
   view.setAttribute('aria-label',view.textContent+' · '+title(numbers[0])+' · '+r.id)
   const header=node('div',null,'request-heading')
   const identity=node('div')
   identity.append(node('h2',overall(r)),node('p',new Date(r.created).toLocaleDateString(t('en-GB','zh-CN'),{dateStyle:'medium'})+' · '+r.id))
   header.append(identity,view);card.append(header)
   if(r.lines.some(line=>line.status==='needs_info'))card.dataset.action='answer'
   for(const i of numbers){
    const item=r.lines[i-1]
    const text='#'+i+' · '+title(i)+' · '+state(item.status)
    if(item.status==='needs_info'||item.status==='replied'){
     const jump=button(text+' →',()=>open(r.id,i),'request-jump')
     jump.setAttribute('aria-label',t('Open conversation','查看对话')+' · '+text+' · '+r.id)
     card.append(jump)
    }else card.append(node('div',text,'request-line'))
   }
   list.append(card)
  }
  const n=list.childElementCount
  if(partial&&index?.assisted&&!pending)count.textContent=t(n+' matches shown. More available.', '已显示 '+n+' 条匹配结果，还有更多。')
  else if(partial)count.textContent=failed?t('Search interrupted or history changed. These results are incomplete.','搜索中断或记录有变动，结果不完整。'):
   pending?t('Checking earlier requests…','正在核对更早的咨询…'):t('Search paused. Continue for complete results.','搜索已暂停，请继续查询以获得完整结果。')
  else if(!active&&older)count.textContent=t('Showing the latest '+n+'. Search covers all requests.','已显示最近 '+n+' 条，可搜索全部咨询。')
  else count.textContent=n?t(n+' of '+total+' requests',n+' / '+total+' 条咨询'):t('No matching requests.','未找到匹配的咨询。')
  if(active?n<total||index?.assisted&&index.more:older)host.append(next);else next.remove()
  next.textContent=active?t('Show more matches','查看更多匹配结果'):t('Load older requests','加载更早的咨询')
  next.disabled=active&&pending
  next.onclick=active?async()=>{
   limit+=12
   if(n===total&&index?.assisted&&index.more){
    const generation=run+1
    await extend()
    if(run!==generation||!current())return
   }else draw()
   const first=list.children[n]?.querySelector('button')||count
   first.focus()
  }:loadMore
 }
 input.oninput=input.oncompositionend=select.onchange=render
 render()
}
