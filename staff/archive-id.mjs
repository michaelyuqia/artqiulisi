import han from './han-initials.mjs';
// A mutable search aid only. The registration service owns formal asset IDs.
export function initials(name){
 const words=name.normalize('NFKC').replace(/系列\s*$|\s+series\s*$/i,'').trim().match(/[\u4e00-\u9fff]|[A-Za-z]+|[0-9]+/g)||[]
 return words.map(w=>/^[A-Za-z]/.test(w)?(words.length===1||/^[A-Z]+$/.test(w)?w:w[0]).toUpperCase():/^\d/.test(w)?w:han[w.codePointAt(0)-0x4e00]).join('')
}
export function abbreviations(series=''){
 return [...new Set(series.split(/[，,、;；]/).map(initials).filter(Boolean))]
}
export function memo(f){
 const number=f.archive?.number||''
 const tags=abbreviations(f.info?.series)
 return [number,tags.join(' / '),f.archive?.code].filter(Boolean).join(' · ')
}
export function matchesFolder(f,query){
 const q=query.trim().toLowerCase()
 return !q||[f.card,f.info.title,f.info.titleEn,f.info.year,f.info.series,f.source?.email,memo(f),
 ...abbreviations(f.info.series).flatMap(t=>[t+'-'+f.archive?.number,f.archive?.number+'-'+t])]
 .some(v=>v&&String(v).toLowerCase().includes(q))
}
export async function loadNumbers(client,folders){
 const {data,error}=await client.rpc('qs_archive_index')
 if(error||!data)return false
 for(const f of folders)if(Object.hasOwn(data,f.card))f.archive=data[f.card]
 return true
}
