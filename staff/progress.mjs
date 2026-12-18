import {metadata} from './proof-index.mjs'
// Folder coverage only. Neither a registration check nor a publication grant.
const filled=v=>!!String(v??'').trim()&&!/^(待定|未知|待核实|待确认|待补充|unknown|tbd|[-—])$/i.test(String(v).trim())
export function basics(i){
 return {
 title:filled(i.title),year:/^\d{4}年?$/.test(String(i.year??'').trim()),
 series:filled(i.series),medium:filled(i.medium),
 dimensions:['cm','mm','in'].includes(i.unit)&&[i.width,i.height].every(v=>Number.isFinite(+v)&&+v>0),
 description:filled(i.description)
 }
}
export const fields={
 title:'作品名 · Title',year:'年份 · Year',series:'系列 · Series',medium:'材质 · Medium',
 dimensions:'宽高与单位 · Width, height and unit',description:'中文说明 · Chinese description'
}
export function coverage(f,indexOK){
 const values=basics(f.info)
 return {...values,complete:Object.values(values).every(Boolean),uploaded:+f.total>0,
 approved:+f.accepted>0,registered:indexOK&&f.archive?.number?!!f.archive.code:null,
 english:filled(f.info.titleEn)&&filled(f.info.descriptionEn)}
}
export function summarize(rows,key){
 const yes=[],no=[],unknown=[]
 for(const f of rows){
  const v=f.coverage[key]
  ;(v==null?unknown:v?yes:no).push(f)
 }
 return {yes,no,unknown}
}
export function photoFlags(files){
 const photos=files.filter(x=>/\.(jpe?g|png|webp|tiff?)$/i.test(x.path)&&x.flag!=='reshoot'&&x.status!=='returned')
 return {front:photos.some(x=>x.shot==='front'),verifiedFront:photos.some(x=>x.shot==='front'&&x.status==='accepted')}
}
export function proofFlags(data){
 if(!Array.isArray(data?.items))throw Error('Missing evidence metadata')
 const certs=data.items.filter(x=>metadata(x).kind==='certificate')
 return {proof:data.items.length>0,certificate:certs.length>0,checked:certs.some(x=>x.history?.[0]?.state==='checked')}
}
export async function voiceFlag(f,sources,get){
 let unknown=false
 for(const s of sources){
  try{
   const item=await get(s.id)
   if(!Array.isArray(item?.files))throw Error()
   if((item.card===f.card||(!item.card&&item.details?.reference===f.card))&&item.files.some(x=>x.bucket==='studio-docs'&&/\.(wav|weba|m4a|ogg|mp3|aac|flac)$/i.test(x.path)))return true
  }catch{unknown=true}
 }
 return unknown?null:false
}
export async function scan(rows,items,{images,proofs,get,active,tick}){
 const sources=new Map()
 for(const x of items){
  const key=x.card||(/^🎙 /.test(x.title)?x.title.slice(3):null)
  if(!key)continue
  if(!sources.has(key))sources.set(key,[])
  sources.get(key).push(x)
 }
 let next=0,count=0
 async function worker(){
  while(active()&&next<rows.length){
   const f=rows[next++],v=f.coverage
   try{Object.assign(v,proofFlags(await proofs(f.card)))}catch{v.proof=v.certificate=v.checked=null}
   if(!active())return
   v.voice=await voiceFlag(f,sources.get(f.card)||[],get)
   if(!active())return
   tick(++count)
  }
 }
 try{
  const groups=new Map()
  for(const file of await images()){
   if(!groups.has(file.card))groups.set(file.card,[])
   groups.get(file.card).push(file)
  }
  for(const f of rows){
   const files=groups.get(f.card)||[]
   if(files.length===+f.total)Object.assign(f.coverage,photoFlags(files))
  }
 }catch{/* Unknown until a successful scan. */}
 await Promise.all([worker(),worker(),worker()])
}
