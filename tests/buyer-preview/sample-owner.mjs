// No image service, network or role switch in the real Studio client.
export function sampleOwner(buyer){
 return {sampleCatalog:true,layoutOnly:true,
  async rpc(name,{p}){
   try{
    if(name!=='qs_buyer'||p.op==='list')throw Error('Access denied')
    if(p.op==='catalog')return buyer.rpc(name,{p})
    return {data:buyer.staffAction(p)}
   }catch(error){return {error}}
  }
 }
}
