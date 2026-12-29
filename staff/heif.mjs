// Check the container signature, without decoding or rewriting the original.
export const heifName=name=>/\.hei[cf]$/i.test(name)
export async function heifOptions(file){
 if(!heifName(file.name))return {}
 const data=new Uint8Array(await file.slice(0,4096).arrayBuffer())
 const word=i=>String.fromCharCode(...data.subarray(i,i+4))
 const size=data.length>=16?new DataView(data.buffer).getUint32(0):0
 const brands=[word(8)]
 for(let i=16;i+4<=Math.min(size,data.length);i+=4)brands.push(word(i))
 const hevc=brands.some(b=>/^(heic|heix|hevc|hevx|heim|heis|hevm|hevs)$/.test(b))
 if(word(4)!=='ftyp'||size<16||size>file.size||size%4||brands.some(b=>/^(avif|avis)$/.test(b))||
    (!hevc&&(!/\.heif$/i.test(file.name)||!brands.some(b=>b==='mif1'||b==='msf1'))))
   throw Error('请检查 HEIC / HEIF 文件 · Invalid HEIC / HEIF header')
 return {contentType:/\.heic$/i.test(file.name)?'image/heic':'image/heif'}
}
