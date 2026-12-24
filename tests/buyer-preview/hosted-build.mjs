// Local build only. No upload, provisioning, generic project settings or environment fallback.
import {build} from 'esbuild'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {qaOrigin} from './qa-profile.mjs'
const url=qaOrigin()
const key=process.env.QS_QA_PUBLISHABLE_KEY
if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))throw Error('Missing QA publishable key')
const dest='../preview-hosted-qa'
await mkdir(dest)
const staff=await readFile('staff/staff.css','utf8')
const offset=staff.indexOf('#crm .buyer-desk {')
if(offset<0)throw Error('Missing CRM styles')
await copyFile('buyer/index.html',dest+'/index.html')
await writeFile(dest+'/buyer.css',(await readFile('buyer/buyer.css','utf8'))+'\n'+staff.slice(staff.indexOf('#portal,#crm{'),staff.indexOf('#team #crm form button'))+staff.slice(offset))
await build({entryPoints:['tests/buyer-preview/hosted.mjs'],bundle:true,minify:true,platform:'browser',
 define:{QA_PUBLIC_KEY:JSON.stringify(key)},outfile:dest+'/buyer.js'})
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow',
 'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' blob:; connect-src "+url+"; frame-ancestors 'none'; object-src 'none'; form-action 'none'; base-uri 'none'"}
await writeFile(dest+'/vercel.json',JSON.stringify({buildCommand:null,installCommand:'',outputDirectory:'.',
 headers:[{source:'/(.*)',headers:Object.entries(headers).map(([key,value])=>({key,value}))}]}))
