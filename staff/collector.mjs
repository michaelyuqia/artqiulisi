// Reuse the Studio client and session. Shadow DOM isolates layout, never authorization.
import {salon} from '../buyer/salon.mjs'
import {mount} from '../buyer/app.mjs'

export function collectorDesk(container,client,user,{sample=false}={}){
 const panel=document.createElement('section')
 panel.className='collector-workspace'
 const root=panel.attachShadow({mode:'open'})
 const css=document.createElement('link')
 // Avoid exposing a full-resolution image before shadow styles constrain it.
 const layout=new Promise(resolve=>{
  const timer=setTimeout(resolve,2500)
  css.onload=css.onerror=()=>{clearTimeout(timer);resolve()}
 })
 css.rel='stylesheet'
 css.href='/collect/buyer.css'
 const nav=document.createElement('nav'),message=document.createElement('div'),main=document.createElement('main')
 nav.setAttribute('aria-label','Collector · 藏家')
 message.id='message'
 message.setAttribute('role','status')
 message.tabIndex=main.tabIndex=-1
 main.textContent='Loading collection… · 正在加载作品…'
 root.append(css,nav,message,main)
 const records=document.createElement('details')
 const title=document.createElement('summary'),emptyNote=document.createElement('div')
 title.textContent='Private works and certificates · 私享作品与证书'
 emptyNote.className='collector-empty'
 const heading=document.createElement('h3'),note=document.createElement('p')
 heading.textContent='暂无已分享作品'
 note.textContent='本页仅为藏家预留。作品与证书查阅功能将在后续开放。'
 emptyNote.append(heading,note)
 records.append(title,emptyNote)
 container.append(panel,records)
 const lifecycle=new AbortController()
 const lang=()=>document.documentElement.lang.startsWith('zh')?'zh':'en'
 let dirty=false,working=false
 const context={root,lang,uid:user.id,signal:lifecycle.signal,
  status(d,b){dirty=d;working=b},
  localized(fn){
   const observer=new MutationObserver(()=>fn(lang()))
   observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
   lifecycle.signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  }}
 const ready=layout.then(()=>{
  if(lifecycle.signal.aborted)return
  if(typeof __QS_SALON_ONLY__!=='undefined'&&__QS_SALON_ONLY__){
   nav.hidden=true
   context.localized(value=>salon(main,value,true))
   salon(main,lang(),true)
  }else return mount(client,sample,null,context)
 }).catch(()=>{
  if(!lifecycle.signal.aborted){
   nav.replaceChildren()
   main.textContent='Unable to open the collection. Refresh to retry. · 暂时无法打开收藏，请刷新重试。'
  }
 })
 return {ready,refresh:()=>context.refresh?.(),changed:()=>dirty,busy:()=>working,destroy(){lifecycle.abort();panel.remove();records.remove()}}
}
