(async()=>{
 const slot=document.querySelector('[data-interview]')
 if(!slot)return
 const page=slot.hasAttribute('data-story-page')
 const cn=document.documentElement.lang.startsWith('zh')
 try{
  const {url,key}=await (await fetch('/studio/config.json',{cache:'no-store'})).json()
  if(!url||!key)throw Error()
  const response=await fetch(url+'/rest/v1/rpc/qs_baker_story',{method:'POST',cache:'no-store',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p:{op:'read',card:slot.dataset.interview}})})
  if(!response.ok)throw Error()
  const data=await response.json()
  if(!data?.zh||!data?.en){
   if(page)slot.textContent=cn?'目前没有公开的访谈。':'No interview is currently available.'
   return
  }
  slot.replaceChildren()
  const title=document.createElement(page?'h1':'h2')
  title.textContent=page?data.title:cn?'工作室访谈':'Studio interview'
  slot.append(title)
  for(const line of (cn?data.zh:data.en).split(/\n+/)){
   const p=document.createElement('p');p.textContent=line;slot.append(p)
  }
  slot.hidden=false
 }catch{if(page)slot.textContent=cn?'暂时无法加载，请刷新。':'Unable to load. Please refresh.'}
})()
