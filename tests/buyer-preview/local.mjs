// Bind loopback only. No external, hosted or configurable database target.
import {seed} from '../buyer-seed.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {isolated} from '../buyer-visibility.mjs'
const data=process.argv.includes('--studio')?await isolated(undefined,{open:true}):await seed()
const {db,user,portal,rpc}=data
const host='127.0.0.1:8507'
const studio=process.argv.includes('--studio')
const entry=studio?'studio-sql':'sql-client'
const js=(await build({entryPoints:['tests/buyer-preview/'+entry+'.mjs'],write:false,bundle:true,platform:'browser'})).outputFiles[0].contents
const assets=new Map()
if(studio){
 await rpc({...data.offer('original',data.a.code,1),version:1})
 await user(2)
 await portal({op:'apply',role:'collector',person:'Test Collector'})
 const html=await readFile('../preview-09d/layout.html','utf8')
 assets.set('/studio/',['text/html',html])
 assets.set('/studio/sample.js',['text/javascript',js])
 assets.set('/studio/staff.css',['text/css',await readFile('staff/staff.css')])
 assets.set('/collect/buyer.css',['text/css',await readFile('buyer/buyer.css')])
 assets.set('/studio-check.mjs',['text/javascript',await readFile('tests/buyer-preview/studio-check.mjs')])
 assets.set('/matrix.html',['text/html','<!doctype html><meta charset="utf-8"><script type=module src="/studio-check.mjs"></script><p>Running</p><iframe width="390" height="820" src="/studio/"></iframe>'])
}else{
 assets.set('/',['text/html',await readFile('buyer/index.html')])
 assets.set('/buyer.js',['text/javascript',js])
 assets.set('/buyer.css',['text/css',await readFile('../preview-08/buyer.css')])
const test=(await readFile('buyer/index.html','utf8')).replace('</body>','<script type="module" src="/roundtrip.mjs"></script></body>')
assets.set('/roundtrip',['text/html',test])
assets.set('/roundtrip.mjs',['text/javascript',await readFile('tests/buyer-preview/roundtrip.mjs')])
}
let queue=Promise.resolve()
const server=createServer(async(req,res)=>{
 const deny=()=>{res.writeHead(403);res.end()}
 if(req.headers.host!==host)return deny()
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src blob:; frame-ancestors 'self'")
 if(req.method==='GET'&&assets.has(req.url)){
  const [type,body]=assets.get(req.url)
  res.setHeader('Content-Type',type+'; charset=utf-8');return res.end(body)
 }
 if(req.method!=='POST'||!['/buyer','/studio'].includes(req.url)||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return deny()
 let bytes=''
 for await(const chunk of req){bytes+=chunk;if(bytes.length>150000)return deny()}
 res.setHeader('Content-Type','application/json')
 // Serialize the test identity switch and transaction in this one embedded DB.
 queue=queue.then(async()=>{
  const {name,p}=JSON.parse(bytes)
  const register=req.url==='/buyer'&&p.op==='apply'&&p.role==='collector'
  if(name!=='qs_buyer'&&!(name==='qs_portal'&&register))return deny()
  await user(req.url==='/studio'?1:2)
  const data=await (name==='qs_buyer'?rpc(p):portal(p))
  console.log(req.url,p.op,data.id||'',data.rev||'')
  res.end(JSON.stringify({data}))
 }).catch(e=>{console.log('rejected',e.code);res.end(JSON.stringify({error:{code:e.code,message:e.message}}))})
})
server.listen(8507,'127.0.0.1',()=>console.log('Ready',host))
process.once('SIGINT',()=>server.close(()=>db.close()))
