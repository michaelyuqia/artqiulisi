export function sampleOwner(buyer){
const pictures=new Map()
const owner={sampleCatalog:true,
 storage:{from:()=>({download:async key=>({data:pictures.get(key)})})},
 async rpc(name,{p}){
  try{
   if(name!=='qs_buyer'||p.op==='list')throw Error('Access denied')
   if(p.op==='catalog'){
    const {data}=await buyer.rpc(name,{p})
    return {data:data.map(o=>{
     const image='site/'+String(o.tier).repeat(64)+'.webp'
     pictures.set(image,new Blob([decodeURIComponent(o.image.split(',')[1])],{type:'image/svg+xml'}))
     return {...o,image}
    })}
   }
   return {data:buyer.staffAction(p)}
  }catch(error){return {error}}
 }
}
return owner
}
