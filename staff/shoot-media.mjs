// A single private archive record points to immutable parts under the same author and draft.
const partSize=25_000_000, limit=200_000_000
import {heifOptions} from './heif.mjs'
const kinds={heic:'image/heic',heif:'image/heif',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',png:'image/png',tif:'image/tiff',tiff:'image/tiff',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm'}
const typeFor=name=>Object.hasOwn(kinds,name.split('.').pop().toLowerCase())&&name.includes('.')?kinds[name.split('.').pop().toLowerCase()]:null
export const accepts=file=>!!typeFor(file.name)&&file.size>0&&file.size<=limit
export const video=name=>typeFor(name)?.startsWith('video/')
export const formats=Object.keys(kinds).map(x=>'.'+x).concat('image/heic','image/heif').join(',')
const prefix='QS-SHOOT-V1:'
const duplicate=e=>String(e?.statusCode??e?.status)==='409'||e?.error==='Duplicate'
export async function uploadShoot(client,path,file,metadata,progress){
 if(!accepts(file))throw Error('文件格式或大小不符 · Unsupported format or size')
 const opts={...await heifOptions(file),upsert:false,metadata,contentType:typeFor(file.name)}
 const archive=client.storage.from('archive-private')
 if(file.size<=50_000_000)return archive.upload(path,file,opts)
 const parts=client.storage.from('shoot-parts')
 const n=Math.ceil(file.size/partSize)
 for(let i=0;i<n;i++){
  const key=path+'/'+i+'.bin'
  progress(i,n)
  const piece=file.slice(i*partSize,(i+1)*partSize,'application/octet-stream')
  const {error}=await parts.upload(key,piece,{upsert:false,contentType:'application/octet-stream'})
  if(error&&!duplicate(error))return {error}
  if(error){
   const existing=await parts.download(key)
   if(existing.error||existing.data?.size!==piece.size)throw Error('请重试上传 · Retry upload')
   const a=new Uint8Array(await piece.arrayBuffer()),b=new Uint8Array(await existing.data.arrayBuffer())
   for(let j=0;j<a.length;j++)if(a[j]!==b[j])throw Error('文件不一致，请新建批次 · File mismatch. Start a new batch.')
  }
 }
 progress(n,n)
 // Commit last. Incomplete parts never appear in the inbox or approval queue.
 return archive.upload(path,new Blob([prefix+file.size],{type:'application/octet-stream'}),
  {...opts,contentType:'application/octet-stream',metadata:{...metadata,original_bytes:file.size}})
}
export async function readShoot(client,path,bucket='archive-private'){
 const result=await client.storage.from(bucket).download(path)
 if(result.error||bucket!=='archive-private'||!result.data||result.data.size>64||!typeFor(path))return result
 const marker=await result.data.text()
 if(!marker.startsWith(prefix))return result
 const size=Number(marker.slice(prefix.length))
 const invalid={error:Error('Incomplete media'),data:null}
 if(!Number.isSafeInteger(size)||size<=50_000_000||size>limit)return invalid
 const parts=client.storage.from('shoot-parts'),chunks=[]
 for(let start=0;start<size;start+=partSize){
  const {data,error}=await parts.download(path+'/'+chunks.length+'.bin')
  if(error||data?.size!==Math.min(partSize,size-start))return invalid
  chunks.push(data)
 }
 // Callers verify the original SHA-256 before preview or download.
 return {data:new Blob(chunks,{type:typeFor(path)}),error:null}
}
