// The collector never receives an archive path or a durable signed URL.
export const displayKey=k=>typeof k==='string'&&/^(?:buyer|site)\/[a-f0-9]{64}\.webp$/.test(k)
export async function displayFile(client,key){
 if(!displayKey(key))throw Error('Invalid display reference')
 const {data,error}=await client.storage.from('show-images').download(key,{}, {cache:'no-store'})
 if(error||!data)throw Error('Image unavailable')
 if(key.startsWith('buyer/')){
  const bytes=await crypto.subtle.digest('SHA-256',await data.arrayBuffer())
  const hex=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
  if(key!=='buyer/'+hex+'.webp')throw Error('Image mismatch')
 }
 return data
}
