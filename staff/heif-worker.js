// Same-origin HEIF decoder. See ./heif-license.txt for source and license.
import build from './heif-lib.js'
self.onmessage=async ({data:{file,max}})=>{
 try{
  const decoder=new (build().HeifDecoder)()
  const images=decoder.decode(new Uint8Array(await file.arrayBuffer()))
  const image=images.find(x=>x.is_primary())||images[0]
  const w=image.get_width(),h=image.get_height()
  if(w<1||h<1||w*h>52000000)throw Error()
  const pixels=new ImageData(w,h)
  const data=await new Promise(resolve=>image.display(pixels,resolve))
  if(!data)throw Error()
  const source=new OffscreenCanvas(w,h)
  source.getContext('2d').putImageData(data,0,0)
  const scale=Math.min(1,max/Math.max(w,h))
  const out=new OffscreenCanvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))
  const ctx=out.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,0,0,out.width,out.height)
  self.postMessage(await out.convertToBlob({type:'image/webp',quality:0.94}))
 }catch{self.postMessage(null)}
}
