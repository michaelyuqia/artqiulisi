import {build} from 'esbuild'
import {copyFile,mkdir,writeFile} from 'node:fs/promises'
const mode=process.argv[2]
if(!['study','journey','integrated','rehearsal','crm'].includes(mode))throw Error('unknown checkpoint')
const dest=mode==='crm'?'../preview-08':'../preview-'+mode
await mkdir(dest,{recursive:true})
for(const name of ['index.html','buyer.css'])await copyFile('buyer/'+name,dest+'/'+name)
await build({entryPoints:['tests/buyer-preview/'+mode+'.mjs'],bundle:true,minify:true,outfile:dest+'/buyer.js',platform:'browser'})
await writeFile(dest+'/vercel.json',JSON.stringify({buildCommand:null,installCommand:'',outputDirectory:'.',headers:[{source:'/(.*)',headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Content-Security-Policy',value:"default-src 'self'; img-src 'self' data: blob:; connect-src 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; base-uri 'none'"}]}]}))
if(mode==='integrated'||mode==='rehearsal'||mode==='crm'){
 const {readFile,appendFile}=await import('node:fs/promises')
 const css=await readFile('staff/staff.css','utf8')
 const start=css.indexOf('#crm .buyer-desk {')
 if(start<0)throw Error('CRM styles missing')
 await appendFile(dest+'/buyer.css','\n#sample-desk{margin:auto;padding:24px 0;width:92%}\n'+css.slice(css.indexOf('#portal,#crm{'),css.indexOf('#team #crm form button'))+css.slice(start))
}
