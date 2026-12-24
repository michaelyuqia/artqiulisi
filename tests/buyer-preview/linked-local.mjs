// Not a hosting target. Local role selection simulates authentication.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {openDatabase,photo} from './linked-db.mjs'
import {key} from './catalogue09.mjs'
const ephemeral=process.argv.includes('--check')
const port=ephemeral?8587:8586
const host='127.0.0.1:'+port
const src=p=>readFileSync(new URL('../../'+p,import.meta.url))
const js=(await build({entryPoints:['tests/buyer-preview/linked-client.mjs'],write:false,platform:'browser',bundle:true,define:{__QS_SALON_ONLY__:'false'}})).outputFiles[0].contents
const header=src('staff/index.html').toString().split('<section id="entry">')[0]
 .replace('<link rel="stylesheet" href="/curation.css">','<link rel="stylesheet" href="/local.css">')
const assets=new Map([
 ['/studio/app.js',['text/javascript',js]],['/studio/staff.css',['text/css',src('staff/staff.css')]],
 ['/collect/buyer.css',['text/css',src('buyer/buyer.css')]],
 ['/fonts/eb-garamond-latin-400-normal.woff2',['font/woff2',src('public/fonts/eb-garamond-latin-400-normal.woff2')]],
 ['/local.css',['text/css',`
 .labbar,.roles{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
 .labbar{border-block:1px solid #c3d3ce;padding:12px 0;font-size:15px;margin-bottom:24px}
 .labbar strong{margin-right:auto}.labbar a,.roles a{color:#163e39;text-underline-offset:4px;padding:8px}
 .roles a{display:inline-block;border:1px solid #bad0c8;background:#fff;text-decoration:none;padding:14px 20px;border-radius:8px}
 .roles a:first-child{background:#173e38;color:white}.roles a:hover{text-decoration:underline}
 .path{padding:clamp(16px,3vw,38px);border:1px solid #d7ddd7;border-radius:14px;background:white;margin:18px 0}
 .path h2{margin:0}.path p,.hint{max-width:72ch;line-height:1.6}.hint{color:#435c59}
 .labbar a:focus-visible,.roles a:focus-visible{outline:3px solid #a46718;outline-offset:3px}
 @media(max-width:620px){.labbar{gap:6px}.labbar strong{width:100%}.roles a{width:100%}}
 `]]
])
const names={collector:'Collector A · 藏家 A',crm:'Members & CRM · 成员与客户',other:'Collector B · 藏家 B'}
const link=(group,actor)=>`<a href="/${group}/${actor}" target="_blank" rel="noopener">${names[actor]}</a>`
const groups=['study','edition']
const guide=(group,actor)=>{
 const step=actor==='crm'?
  'Requests → Open → Claim this project. Save staff notes separately. Choose Preview reply → Publish private reply. Refresh to see the buyer’s answer. · 咨询列表 → 打开 → 认领，内部备注与客户回复分开保存。预览并发布回复后，刷新查看回信。':
  actor==='collector'?'View artwork → Study size & frame → Add to inquiry → Send project inquiry. Return to My requests → View receipt for replies. · 查看作品 → 体验尺寸与画框 → 加入咨询 → 发送。在我的咨询中查看回执并回复。':
  'B starts with no shared work. Refresh after Studio opens access. A’s receipts stay private. · 藏家 B 初始无可见作品。工作室开放后刷新，A 的回执仍为私密。'
 return `<details class="hint"><summary>How to test · 测试步骤</summary><p>${step}</p>${actor==='crm'&&group==='study'?'<p>Inquiry paths → T1 → Approve work. Find user3, select Collector B and confirm approval. Check B before and after Open to buyers. Hide work closes both tiers for everyone in this study. · 咨询入口 → T1 → 核准作品。搜索 user3 并选择藏家 B。核准后仍不可见，须另行开放。隐藏会同时关闭本组两个级别。</p>':''}</details>`
}
const page=(title,body)=>header.replace('Studio access | Qiuli Si',title+' | Qiuli Si')+
 '<small class="literal">LOCAL QA　 /　 Simulated identities · Test data only · No email　 /　 本机测试，请勿输入真实信息</small>'+body+'</main></body></html>'
assets.set('/',['text/html',page('Studio review',`
<h1>Private viewing · 私享鉴赏</h1>
<p class="hint">Only the catalogue photograph of 《天坑》 is real. Each study has its own local database. Use the same row for both sides. · 仅《天坑》图册原图为真。两组数据独立，请在同一组内切换身份。</p>
${groups.map((g,i)=>`<section class="path"><h2>${i?'02　Edition study · 限量版尺寸演示':'01　Collector & studio · 藏家与工作室'}</h2>
<p>${i?'Check the 200 cm artwork limit in Tier 3, excluding the frame. · 第 3 层级作品长边上限 200 厘米，不含框。':'Start with Collector A. Select a size and frame, then send an inquiry. Tier 1 starts hidden for approval testing. · 请先用藏家 A 体验尺寸、配框和咨询。原作入口初始隐藏，可测试审批。'}</p>
<div class="roles">${Object.keys(names).map(a=>link(g,a)).join('')}</div></section>`).join('')}
<p>In CRM, refresh Requests, claim the inquiry and reply. Return to My requests as A. B starts with no access. · 在客户管理中刷新咨询，认领后回复。藏家 A 可在“我的咨询”查看。B 默认无权查看。</p>
`)])
for(const group of groups)for(const actor of Object.keys(names)){
 const title=names[actor]
 const links=Object.keys(names).filter(a=>a!==actor).map(a=>link(group,a)).join('')
 assets.set('/'+group+'/'+actor,['text/html',page(title,`<div class="labbar"><strong>${group==='study'?'01':'02'}　${title}</strong><a href="/">Overview · 总览</a>${links}</div>
 ${guide(group,actor)}<section id="desk"><p id="progress" role="status">Opening local records… · 正在打开本地档案…</p>
 ${actor==='crm'?'<section id="team"><h1>Members &amp; CRM · 成员与客户</h1><div id="crm"></div></section>':'<section id="flow"></section>'}</section>`)])
}
const databases=new Map()
function get(group){
 if(!databases.has(group))databases.set(group,openDatabase({edition:group==='edition',persist:!ephemeral}))
 return databases.get(group)
}
async function handle(req,res){
 const send=(status,type,data)=>{res.writeHead(status,{'Content-Type':type});res.end(data)}
 const deny=()=>send(403,'application/json','{"message":"Access denied"}')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
 if(req.headers.host!==host||req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')return deny()
 if(req.method==='GET'&&assets.has(req.url))return send(200,...assets.get(req.url))
 const match=req.url.match(/^\/local\/(study|edition)\/(collector|crm|other)\/(.+)$/)
 if(!match||req.headers['x-studio-local']!=='fixture'||req.headers.origin&&req.headers.origin!=='http://'+host)return deny()
 const [,group,actor,path]=match
 if(req.method==='GET'&&['storage/v1/object/show-images/'+key,'storage/v1/object/authenticated/show-images/'+key].includes(path)){
  if(!await (await get(group)).media(actor))return deny()
  return send(200,'image/webp',photo)
 }
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||!/^application\/json\b/i.test(req.headers['content-type']||'')||
  !/^rest\/v1\/rpc\/qs_(buyer|portal)$/.test(path))return deny()
 let body=''
 req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>150000)return deny()}
 let p
 try{p=JSON.parse(body).p}catch{return deny()}
 if(typeof p?.op!=='string')return deny()
 const data=await (await get(group)).call(actor,path.split('/').pop(),p)
 send(200,'application/json',JSON.stringify(data))
}
const server=createServer((req,res)=>handle(req,res).catch(e=>{
 console.error('Request rejected',e.code||e.name)
 if(!res.headersSent)res.writeHead(400,{'Content-Type':'application/json'})
 res.end(JSON.stringify({code:e.code,message:e.code?e.message:'Local request failed'}))
}))
server.listen(port,'127.0.0.1',async()=>{
 await get('study')
 console.log('Ready http://'+host+'/')
})
for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>server.close(async()=>{
 for(const pending of databases.values())await (await pending).close()
}))
