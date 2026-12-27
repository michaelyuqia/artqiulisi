import {node,button,field} from './model.mjs'

// History contains only buyer-visible titles and statuses in immutable submission
// order. Never search the internal CRM case or prefetch message bodies.
const done=status=>['closed','withdrawn','declined'].includes(status)
export function matchingItems(receipt,{query='',filter='all'}={}){
 const key=query.trim().toLowerCase()
 const matchesId=receipt.id.toLowerCase().includes(key)
 return receipt.lines.flatMap(({status,snapshot},i)=>{
  if(filter==='closed'?!done(status):filter!=='all'&&status!==filter)return []
  if(!matchesId&&![snapshot.en,snapshot.zh].some(title=>title?.toLowerCase().includes(key)))return []
  return [i+1]
 })
}

export function requestList(host,{requests,older,t,state,overall,search,open,loadMore}){
 const controls=node('div',null,'request-controls')
 const label=field(t('Artwork title or receipt number','作品名或咨询编号'),'lookup',search.query,'search')
 const input=label.lastChild
 input.autocomplete='off'
 const status=node('label',t('Item status','项目状态')),select=node('select')
 for(const [key,name] of [['all',t('All items','全部项目')],['needs_info',state('needs_info')],['replied',state('replied')],['closed',t('Completed or withdrawn','已结束或撤回')]]){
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
 host.append(controls,count,list)
 if(older)host.append(node('p',t('Results cover loaded requests. Load older requests to search further.','仅搜索已加载的咨询。加载更早的咨询可扩大搜索范围。')),
  button(t('Load older requests','加载更早的咨询'),loadMore))
 function render(){
  search.query=input.value
  search.filter=select.value
  list.replaceChildren()
  for(const [index,r] of requests.entries()){
   const numbers=matchingItems(r,search)
   if(!numbers.length)continue
   const card=node('article',null,'panel')
   card.dataset.requestIndex=String(index)
   const title=i=>t(r.lines[i-1].snapshot.en,r.lines[i-1].snapshot.zh)
   const view=button(t('View receipt','查看回执'),()=>open(r.id),'primary')
   view.setAttribute('aria-label',view.textContent+' · '+title(numbers[0])+' · '+r.id)
   card.append(node('h2',overall(r)),node('p',new Date(r.created).toLocaleString()+' · '+r.id),view)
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
  count.textContent=n?t(n+' of '+requests.length+' requests',n+' / '+requests.length+' 条咨询'):t('No matching requests.','未找到匹配的咨询。')
 }
 input.oninput=select.onchange=render
 render()
}
