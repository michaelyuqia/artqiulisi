export function eligible(photo,card){
 return photo.card===card && ['pending','accepted'].includes(photo.status) &&
  photo.flag!=='reshoot' && /\.(jpg|jpeg|webp|png|heic|heif)$/i.test(photo.path)
}
export async function choices(client,cards){
 if(!cards.length)return new Map()
 const {data,error}=await client.rpc('qs_studio_covers',{p_cards:cards})
 if(error||!Array.isArray(data))throw Error('封面读取失败 · Could not read covers')
 return new Map(data.map(x=>[x.card,x]))
}
export async function attachCovers(client,folders){
 try{
  const found=await choices(client,folders.map(f=>f.card))
  for(const f of folders)f.studioCover=found.get(f.card)
 }catch{ /* Older servers still have automatic covers. */ }
}
export function coverControls(client,card,grid){
 const entries=[]
 let current=null,busy=false,loaded=false
 const feedback=document.createElement('small')
 feedback.setAttribute('role','status')
 function paint(){
  for(const [button,x] of entries){
   const selected=current===x.path
   button.disabled=busy||!loaded
   button.dataset.chosen=String(selected)
   button.textContent=selected?'✓ 当前封面 · 恢复自动 / Reset to auto':'设为封面 · Set as cover'
   button.setAttribute('aria-label',button.textContent+' — '+(x.label||x.original_name||x.path.split('/').pop()))
  }
 }
 async function read(){
  try{current=(await choices(client,[card])).get(card)?.path??null;loaded=true}
  catch{feedback.textContent='封面读取失败，请刷新 · Refresh to load cover'}
  paint()
 }
 return (tile,x)=>{
  if(!eligible(x,card))return
  const b=document.createElement('button')
  b.type='button';b.className='studio-cover ghost'
  tile.append(b);entries.push([b,x]);paint()
  if(entries.length===1){tile.append(feedback);read()}
  b.onclick=async()=>{
   if(!loaded||busy||!grid.isConnected||!grid.contains(b))return
   const next=current===x.path?null:x.path
   const focus=b===document.activeElement;busy=true;paint();tile.append(feedback);feedback.textContent='保存中 · Saving…'
   try{
    const {data,error}=await client.rpc('qs_set_studio_cover',{p_card:card,p_path:next,p_previous:current})
    if(error||data!==true)throw Error()
    current=next
    feedback.textContent=next?'封面已保存 · Cover saved':'已恢复自动选择 · Automatic cover'
   }catch{
    loaded=false
    feedback.textContent='未确认保存，请核对 · Check current cover'
    await read()
   }finally{busy=false;paint();if(focus&&grid.contains(b)&&document.activeElement===document.body)b.focus({preventScroll:true})}
  }
 }
}
