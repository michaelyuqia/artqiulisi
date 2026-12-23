import {build} from 'esbuild'
import {copyFile,mkdir,writeFile,readFile} from 'node:fs/promises'
const dest='../preview-08i'
for(const f of ['studio','collect'])await mkdir(dest+'/'+f,{recursive:true})
await copyFile('staff/staff.css',dest+'/studio/staff.css')
await copyFile('buyer/buyer.css',dest+'/collect/buyer.css')
const header=(await readFile('staff/index.html','utf8')).split('<section id="entry">')[0].replace('/studio/app.js','/studio/sample.js').replace('<link rel="stylesheet" href="/curation.css">','').replace('href="/"','href="/studio/"')
await writeFile(dest+'/studio/index.html',header+`
<div class="flow-row"><small class="literal">Fictional data only · One tab · Sign out to reset / 模拟数据，退出后清空</small>
<button hidden id="switch">Qiuli Si CRM · 成员与客户</button></div>
<section id="entry"><figure><img id="study" alt=""><figcaption>Sample study / 模拟作品</figcaption></figure>
<article><p class="label">QIULI SI / STUDIO</p><h1>Studio access · 工作室入口</h1>
<p>Try the collector workflow and the studio inbox together. · 在同一页面体验藏家咨询与工作室回复。</p>
<button id="enter">Use sample collector · 以示例藏家进入</button></article></section>
<section hidden id="desk"><section id="flow"></section>
<section hidden id="team"><h1>Members &amp; CRM · 成员与客户</h1>
<p>Open a request and claim it before replying. · 打开咨询，认领后即可回复。</p>
<label>Reviewer / 模拟负责人<select id="reviewer"></select></label><section id="crm"></section></section></section>
</main></body></html>`)
await build({entryPoints:['tests/buyer-preview/studio.mjs'],bundle:true,minify:true,platform:'browser',outfile:dest+'/studio/sample.js'})
await writeFile(dest+'/vercel.json',JSON.stringify({buildCommand:null,installCommand:'',outputDirectory:'.',redirects:[{source:'/',destination:'/studio/',permanent:false}],headers:[{source:'/(.*)',headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Content-Security-Policy',value:"default-src 'self'; img-src 'self' data: blob:; connect-src 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; base-uri 'none'"}]}]}))
