import {build} from 'esbuild'
import {copyFile,mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {digest,references} from './catalogue09.mjs'
import {works} from '../../src/catalogue.mjs'
import assert from 'node:assert/strict'
const dest='../preview-09d'
const source=works.find(x=>x.id==='qs-c-008')
const ref=references()[0]
assert.deepEqual([source.image,source.title.en,source.title.zh,source.size,source.year],
 ['/artworks/tiankeng-panel.webp',ref.en,ref.zh,'120 × 240 cm',Number(ref.year)])
const bytes=await readFile('public'+source.image)
assert.equal(createHash('sha256').update(bytes).digest('hex'),digest)
for(const f of ['studio','collect','fonts'])await mkdir(dest+'/'+f,{recursive:true})
for(const f of ['eb-garamond-latin-400-normal.woff2','EB-Garamond-OFL.txt']){
 await copyFile('public/fonts/'+f,dest+'/fonts/'+f)
}
await copyFile('staff/staff.css',dest+'/studio/staff.css')
await copyFile('buyer/buyer.css',dest+'/collect/buyer.css')
const header=(await readFile('staff/index.html','utf8')).split('<section id="entry">')[0].replace('/studio/app.js','/studio/sample.js').replace('<link rel="stylesheet" href="/curation.css">','').replace('href="/"','href="/studio/"')
const layout=header+`
<div class="flow-row sample-notice"><small class="literal">Fictional data only · No artwork shown · Sign out to reset / 仅模拟流程，无作品图片，退出重置</small>
<button hidden id="switch">Qiuli Si CRM · 成员与客户</button></div>
<section id="entry" class="collector-invite">
<div class="invitation"><span class="literal">QIULI SI　 /　 司秋利</span>
<h1>Private collection · 私人收藏</h1>
<p>Explore scale, framing and a private conversation with the studio. · 从尺寸、配框到与工作室的私密交流。</p>
<small class="literal">01　 COLLECTOR　　 02　 STUDIO</small></div>
<article><p class="label">QIULI SI / STUDIO</p><h1>Studio access · 工作室入口</h1>
<p>Use one tab to switch between collector and studio. No email required. · 在同一页面切换藏家与工作室，无需邮箱。</p>
<button id="enter">Enter the salon · 进入藏家雅室</button></article></section>
<section hidden id="desk"><section id="flow"></section>
<section hidden id="team"><h1>Members &amp; CRM · 成员与客户</h1>
<p>Claim a request to reply. Open Inquiry paths to review buyer visibility. · 认领咨询后即可回复。进入咨询入口管理作品可见范围。</p>
<label>Reviewer / 模拟负责人<select id="reviewer"></select></label><section id="crm"></section></section></section>
</main></body></html>`
await writeFile(dest+'/layout.html',layout) // Loopback SQL test only, no image.
const review=layout.replace('Fictional data only · No artwork shown · Sign out to reset / 仅模拟流程，无作品图片，退出重置',
 'Owner preview　/　Studio catalogue image. Simulated CRM. Sign out to reset. · 内部预览　/　图册原图，模拟咨询，退出后重置。')
 .replace('<small class="literal">Owner preview','<small>Owner preview')
 .replace('Private collection · 私人收藏','Stone from Space<br>《天坑》')
 .replace('Explore scale, framing and a private conversation with the studio. · 从尺寸、配框到与工作室的私密交流。','Qiuli Si · 2018　 /　 Ceramic · 陶瓷')
 .replace('01　 COLLECTOR　　 02　 STUDIO','STUDIO CATALOGUE　 /　 008')
 .replace('Studio access · 工作室入口','The Collector’s Salon · 藏家雅室')
 .replace('Use one tab to switch between collector and studio. No email required. · 在同一页面切换藏家与工作室，无需邮箱。','Try an inquiry, then switch to CRM in this tab. Use test details only. · 可在本页切换藏家与工作室，请仅填写模拟资料。')
 .replace('</button></article></section>', '</button><button id="approval" class="ghost">Start hidden and test approval · 从隐藏状态测试核准</button></article></section>')
 .replace('Claim a request to reply. Open Inquiry paths to review buyer visibility.', 'Claim a request to reply. Use Inquiry paths to approve, open or hide in this tab only.')
await writeFile(dest+'/studio/index.html',review)
await build({entryPoints:['tests/buyer-preview/studio.mjs'],bundle:true,minify:true,define:{QA_CATALOGUE:JSON.stringify(bytes.toString('base64'))},platform:'browser',outfile:dest+'/studio/sample.js'})
await writeFile(dest+'/vercel.json',JSON.stringify({buildCommand:null,installCommand:'',outputDirectory:'.',redirects:[{source:'/',destination:'/studio/',permanent:false}],headers:[{source:'/(.*)',headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Content-Security-Policy',value:"default-src 'self'; img-src blob:; connect-src 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; base-uri 'none'"}]}]}))
