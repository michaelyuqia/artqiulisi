export const categories={
 certificate:'收藏证书 · Certificate',authenticity:'真品证书 · Authenticity certificate',
 exhibition:'展览记录 · Exhibition',auction:'拍卖记录 · Auction',publication:'出版与图录 · Publication',
 press:'媒体报道 · Press',ownership:'收藏与流转 · Provenance',process:'创作与访谈 · Creation',
 signature:'签名与印章 · Signature',condition:'品相与修复 · Condition',permission:'授权文件 · Licence',
 correspondence:'往来函件 · Correspondence',other:'其他资料 · Other',unclassified:'待归类 · Unclassified'
}
export const states={pending:'待核验 · Pending',returned:'待补证 · Returned',checked:'已核验 · Reviewed'}
export function validDate(s){
 if(!s)return true
 if(!/^[1-9]\d{3}(-\d{2}(-\d{2})?)?$/.test(s))return false
 const full=s.length===4?s+'-01-01':s.length===7?s+'-01':s
 const d=new Date(full+'T00:00:00Z')
 return !isNaN(+d)&&d.toISOString().startsWith(full)
}
// Optional catalogue snapshot in an append-only administrator review.
// Old free-text decisions and original object metadata stay intact.
const mark='QS-PROOF/1 '
export function readDecision(note=''){
 if(typeof note==='string'&&note.startsWith(mark)){
  try{
   const [kind,ref,date,source,body]=JSON.parse(note.slice(mark.length))
   if([kind,ref,date,source,body].every(x=>typeof x==='string')&&Object.hasOwn(categories,kind)&&validDate(date))
    return {body,fields:{kind,ref,date,source}}
  }catch{}
 }
 return {body:note}
}
export function decision(info,note){
 const {kind,ref='',date='',source=''}=info
 if(!Object.hasOwn(categories,kind)||!validDate(date)||!note.trim())throw Error('请核对类别、日期和核验意见。')
 const value=mark+JSON.stringify([kind,ref,date,source,note.trim()])
 if(value.length>500)throw Error('核验记录超过 500 字符，请精简意见或来源。')
 return value
}
export function metadata(x){
 const base={...x.info}
 for(const h of x.history||[]){
  const entry=readDecision(h.note)
  if(entry.fields){Object.assign(base,entry.fields);break}
 }
 if(!Object.hasOwn(categories,base.kind))base.kind='unclassified'
 return base
}
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/\s/g,'')
export function indexRows(groups){
 const rows=[],refs=new Map()
 for(const {folder,items} of groups)for(const file of items){
  const i=metadata(file),state=file.history?.[0]?.state||'pending'
  const ref=['certificate','authenticity'].includes(i.kind)?norm(i.ref):''
  const date=i.date&&validDate(i.date)?i.date:''
  const text=norm([folder.card,folder.archive?.number,folder.archive?.code,folder.info.title,folder.info.series,i.original_name,i.source,i.credit,i.ref,i.locator,i.claim,date,...(file.history||[]).map(h=>readDecision(h.note).body)].join('|'))
  rows.push({folder,file,i,state,ref,date,text})
  if(ref){
   if(!refs.has(ref))refs.set(ref,new Set())
   refs.get(ref).add(folder.card)
  }
 }
 for(const r of rows)r.duplicate=!!r.ref&&refs.get(r.ref).size>1
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||String(b.file.added).localeCompare(String(a.file.added)))
}
export function filterRows(rows,q,kind,state,duplicates){
 return rows.filter(r=>(!kind||r.i.kind===kind)&&(!state||r.state===state)&&(!duplicates||r.duplicate)&&r.text.includes(norm(q)))
}
export async function collect(folders,read,active,tick){
 const groups=[],failed=[]
 let n=0
 async function worker(){
  while(active()&&n<folders.length){
   const folder=folders[n++]
   try{
    const {items}=await read(folder.card)
    if(!Array.isArray(items))throw Error()
    groups.push({folder,items})
   }catch{failed.push(folder.card)}
   if(active())tick(groups.length+failed.length)
  }
 }
 await Promise.all(Array.from({length:4},worker))
 return {rows:indexRows(groups),failed}
}
