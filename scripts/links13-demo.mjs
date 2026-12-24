// No network, secrets, service SDK, tracking, persistent accounts or external resources.
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {digest} from '../tests/buyer-preview/catalogue09.mjs'
const bytes=readFileSync('public/artworks/tiankeng-panel.webp')
if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error('Check catalogue file')
const text=p=>readFileSync(p,'utf8')
const style='data:text/css;base64,'+readFileSync('buyer/buyer.css').toString('base64')
const result=await build({entryPoints:['tests/buyer-preview/links13.mjs'],platform:'browser',bundle:true,minify:true,write:false,
 define:{QA_CATALOGUE:JSON.stringify(bytes.toString('base64')),__QS_SALON_ONLY__:'false'},
 plugins:[{name:'offline-only',setup(b){
  b.onLoad({filter:/staff\/collector\.mjs$/},({path})=>({contents:text(path).replace('/collect/buyer.css',style)}))
 }}]})
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob:; style-src 'unsafe-inline' data:; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>Qiuli Si • Private viewing rehearsal</title>
<style>${text('staff/staff.css').replace(/@font-face\s*\{[^}]+\}/g,'')}
#top{display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin:1rem auto;padding:1rem 0;border-bottom:1px solid #ccc}
#top b{margin-right:auto;font:1.5rem Georgia;letter-spacing:.1em;color:#173752}#desk{padding:0 0 3rem}
#entry{margin:2rem auto;max-width:42rem}#entry h1{font-size:clamp(32px,6vw,60px);line-height:1.15}
main{max-width:92%;margin:auto}.qa{line-height:1.6;background:#eaf1ed;padding:1rem;border-radius:1rem}
</style><body><main><div id="top"><b>QIULI SI　司秋利</b><button id="locale">中文</button><button id="exit" hidden>Reset · 重置</button></div>
<p class="literal">Offline rehearsal　/　Simulated accounts and CRM. Use test details only. Reload to reset.　/　离线演示，账户及咨询均为模拟。</p>
<button id="switch" hidden>Qiuli Si CRM · 成员与客户</button>
<section id="entry"><h1>Private viewing · 私享预展</h1>
<p>《天坑》　Qiuli Si　/　2018</p>
<p>One Studio catalogue image, three illustrative inquiry types. No edition, availability or rights are confirmed. · 仅用一幅图册原图模拟三类咨询，版次、供应与授权均未确定。</p>
<button id="approval">Start with CRM approval · 从工作室核准开始</button> <button class="ghost" id="enter">See the empty salon · 查看未开放状态</button>
</section>
<section id="desk" hidden><section id="flow"></section><section hidden id="team"><h2>Members &amp; CRM · 成员与客户</h2>
<div class="qa literal">Inquiry paths → T2 → Approve work → search <b>buyer</b> → + Sample buyer → choose finishes → confirm approval → Open to buyers → confirm → Return to buyer. After submitting, use Requests to claim and reply.<br>咨询入口 → 核准 T2 → 搜索 buyer → 添加模拟联系人 → 选择配框 → 确认核准 → 另行开放 → 返回藏家。提交后，在咨询列表中认领并回复。</div>
<select hidden id="reviewer" aria-label="Test reviewer"></select><div id="crm"></div></section></section></main>
<script>${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`
writeFileSync(process.argv[2],html,{flag:'wx'})
