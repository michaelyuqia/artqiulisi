// Explicit manual test build only. Output MUST stay behind project SSO.
import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {photo,rehearsalSnapshot} from './linked-db.mjs'

const root=new URL('../../',import.meta.url)
const target=new URL('../review17/',root)
const pkg=new URL('.',import.meta.resolve('@electric-sql/pglite'))
const read=p=>readFileSync(new URL(p,root))
mkdirSync(target) // never overwrite a previous build
function put(path,bytes){
 const file=new URL(path,target)
 mkdirSync(new URL('.',file),{recursive:true})
 writeFileSync(file,bytes,{flag:'wx'})
}
const parts={}
function pack(name,bytes){
 const block=480000
 parts[name]=Math.ceil(bytes.length/block)
 for(let i=0;i<parts[name];i++)put(name+i+'.bin',bytes.subarray(i*block,(i+1)*block))
}
for(const name of ['wasm','data'])pack(name,gzipSync(readFileSync(new URL('pglite.'+name,pkg))))
put('pglite-license.txt',readFileSync(new URL('../LICENSE',pkg)))
pack('catalogue',photo)
for(const name of ['study','edition']){
 const snap=await rehearsalSnapshot(name==='edition')
 pack(name,Buffer.from(await snap.arrayBuffer()))
}
const js=await build({entryPoints:[fileURLToPath(new URL('linked-web.mjs',import.meta.url))],bundle:true,
 platform:'browser',format:'esm',external:['node:*'],write:false,minify:true,
 define:{__QS_SALON_ONLY__:'false',QA_PARTS:JSON.stringify(parts)}})
put('studio/app.js',js.outputFiles[0].contents)
put('studio/staff.css',read('staff/staff.css'))
put('collect/buyer.css',read('buyer/buyer.css'))
put('fonts/eb-garamond-latin-400-normal.woff2',read('public/fonts/eb-garamond-latin-400-normal.woff2'))
const header=read('staff/index.html').toString().split('<section id="entry">')[0]
 .replace('Studio access |','Private viewing · Review 17 |').replace('script defer','script type="module"')
 .replace('<link rel="stylesheet" href="/curation.css">',`<style>
 .lab{border-bottom:1px solid #c2d1ca;padding:14px 0 20px;margin-bottom:22px}
 .lab p,.lab details{font:normal 15px/1.5 system-ui;color:#415c59;max-width:76ch;margin:8px 0}
 .lab section{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 .lab a{padding:10px;color:#183d42;text-underline-offset:4px}
 .lab button[aria-pressed=false]{background:#fff;color:#183d42;border:1px solid #b0c6c1}
 .lab button{min-height:44px}.lab summary{cursor:pointer}
 .lab strong{font:normal 22px Georgia,serif}.lab :focus-visible{outline:3px solid #aa782f;outline-offset:3px}
 </style>`)
put('index.html',header+`
<section class="lab literal">
<strong id="title">Private viewing · 私享鉴赏</strong>
<p>Test accounts · Browser SQL · Only the 《天坑》 catalogue photo is genuine. Use test details only. Reload or change studies to reset. · 身份与授权为模拟，刷新或切换演示将重置。</p>
<section aria-label="Test accounts">
<button data-actor="collector" disabled>Collector A · 藏家 A</button>
<button data-actor="crm" disabled>Members &amp; CRM · 客户管理</button>
<button data-actor="other" disabled>Buyer B · 买家 B</button>
<a id="study" href="?study=edition">Tier 3 · 限量版演示</a></section>
<details><summary>How to test · 测试步骤</summary>
<p>Stay in this tab. As A, view the work, choose a size and frame, add it to an inquiry and send. In CRM, open Requests, claim the project, save an internal note and publish a private reply. Switch to A → My requests → View receipt. B starts without access.</p>
<p>请在同一页面切换身份。用 A 选尺寸、配框并发送咨询。在客户管理中打开咨询、认领，单独保存内部备注，再预览并发送私密回复。切回 A 查看回执并回复。</p>
<p>In the first study, approve T1 for user3 in Inquiry paths. Check B before and after Open to buyers. Hide work revokes both tiers. · 在第一组的咨询入口中核准原作并选择 user3，另行开放后 B 才可见。隐藏作品会撤回同组两个层级。</p></details>
<div id="progress" role="status">Opening test records… · 正在加载测试数据…</div></section>
<section id="desk"></section></main></body></html>`)
console.log('Built protected rehearsal',parts)
