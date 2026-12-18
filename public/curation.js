(async()=>{
 const target=document.querySelector('.selected'),hero=document.querySelector('[data-showcase]')
 if(!target||!hero)return
 const config=await fetch('/studio/config.json',{cache:'no-store'}).then(r=>r.json())
 if(!config.key||config.url!=='https://ltinelrzizomqzlycgaq.supabase.co')return
 const headers={apikey:config.key}
 const data=await fetch(config.url+'/rest/v1/rpc/qs_show',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}',cache:'no-store'}).then(r=>r.json())
 if(!Array.isArray(data))return
 const lang=document.documentElement.lang.startsWith('zh')?'zh':'en'
 const add=(p,t,v='',c='')=>{const e=document.createElement(t);p.append(e);e.textContent=v;e.className=c;return e}
 const urls=[]
 async function paint(img,key){
  if(!/^site\/[a-f0-9]{64}\.webp$/.test(key))throw Error()
  const r=await fetch(config.url+'/storage/v1/object/show-images/'+key,{headers,cache:'no-store'})
  if(!r.ok)throw Error()
  img.src=URL.createObjectURL(await r.blob());urls.push(img.src);await img.decode()
 }
 const observer=new IntersectionObserver(items=>{for(const {target:x,isIntersecting} of items)if(isIntersecting){observer.unobserve(x);x.showImage()}},{rootMargin:'350px'})
 const rank=k=>k==='featured'?0:k==='recent'?1:2
 const stack=document.createElement('div');target.before(stack)
 for(const s of data.sort((a,b)=>rank(a.slot)-rank(b.slot))){
  if(!s.items?.length||!/^(hero$|featured$|recent$|series-|exhibition-)/.test(s.slot))continue
  const section=add(stack,'section','','show-wall')
  add(section,'h2',s[lang])
  const g=add(section,'div','','show-grid')
  for(const [index,i] of s.items.entries()){
   const f=add(g,'figure'),img=add(f,'img');img.alt=i[lang]
   add(f,'figcaption',[i[lang],i.year,i.credit].filter(Boolean).join('  /  '))
   img.showImage=async()=>{
    try{
     await paint(img,i.key)
     img.tabIndex=0;img.setAttribute('role','button')
     img.onclick=()=>{
      const d=add(document.body,'dialog','','show-zoom')
      const close=add(d,'button',lang==='zh'?'关闭 ×':'Close ×')
      close.onclick=()=>d.close();d.onclose=()=>d.remove()
      const big=add(d,'img');big.src=img.src;big.alt=img.alt
      d.showModal()
     }
     img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}}
     if(!index&&s.slot==='hero'){hero.querySelectorAll('video').forEach(v=>v.pause());hero.hidden=true;hero.before(section)}
     if(!index&&s.slot==='featured')target.hidden=true
    }catch{f.remove();if(!g.children.length)section.remove()}
   }
   if(!index)img.showImage();else observer.observe(img)
  }
 }
 addEventListener('pagehide',e=>{if(!e.persisted)urls.forEach(u=>URL.revokeObjectURL(u))})
})().catch(()=>{})
