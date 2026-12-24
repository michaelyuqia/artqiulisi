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
#entry{max-width:58rem;padding:clamp(16px,4vw,56px);background:white;border:1px solid #cfdcd8;border-radius:18px}
#entry h1{margin:.25em 0}#entry .kicker{font-size:.82rem;letter-spacing:.12em;color:#35675d;font-weight:700}
#entry .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:1rem;margin:2rem 0}
#entry .choices button{width:100%;min-height:52px;border-radius:12px;white-space:normal;line-height:1.4}
#entry small{display:block;line-height:1.55;margin-top:.75rem}
#entry p{line-height:1.55}#review-nav{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;margin:1rem 0}
#access-state{margin-right:auto;font-weight:600;color:#164c43}#review-nav button{white-space:normal;line-height:1.4}
#other{padding-bottom:2rem}#flow[hidden],#other[hidden],#review-nav [hidden]{display:none!important}
</style><body><main><div id="top"><b>QIULI SI　司秋利</b><button id="locale">中文</button><button id="exit" hidden>Reset · 重置</button></div>
<p class="literal">Offline rehearsal　/　Simulated accounts and CRM. Use test details only. Reload to reset.　/　离线演示，账户及咨询均为模拟。</p>
<div id="review-nav"><span id="access-state" role="status" hidden></span><button id="switch" hidden>Qiuli Si CRM · 成员与客户</button>
<button class="ghost" id="compare" hidden>View as uninvited buyer B · 查看未受邀买家 B</button></div>
<section id="entry"><div class="kicker">COLLECTOR’S SALON　/　15</div><h1>Private viewing · 私享预展</h1>
<p>《天坑》　Qiuli Si　/　2018</p>
<p>One Studio catalogue image, three illustrative inquiry types. No edition, availability or rights are confirmed. · 仅用一幅图册原图模拟三类咨询，版次、供应与授权均未确定。</p>
<div class="choices">
<div><button id="quick">Enter as buyer A · 买家体验</button><small>Start with a simulated T2 invitation for a 150 cm (59.06 in) study in light wood. Compare buyer B, who has no invitation.<br>模拟受邀体验，画芯最长边 150 厘米，浅木色配框。可对比未受邀的买家 B。</small></div>
<div><button id="approval">Start with CRM approval · 从工作室核准开始</button><small>Choose the buyer, size and finishes. Approval keeps the work hidden until you open it.<br>选择联系人、尺寸与配框。核准后须另行开放。</small></div>
<div><button class="ghost" id="enter">See the empty salon · 查看未开放状态</button><small>Start before any invitation. Switch to the CRM to open a work for buyer A.<br>查看尚未受邀的状态，可切换至工作室为买家 A 开放作品。</small></div>
</div>
</section>
<section id="desk" hidden><section id="flow"></section><section id="other" hidden></section><section hidden id="team"><h2>Members &amp; CRM · 成员与客户</h2>
<div class="qa literal">Inquiry paths → T2 → Approve work → search <b>buyer</b> → + Sample buyer → choose finishes → confirm approval → Open to buyers → confirm → Return to buyer. After submitting, use Requests to claim and reply.<br>咨询入口 → 核准 T2 → 搜索 buyer → 添加模拟联系人 → 选择配框 → 确认核准 → 另行开放 → 返回藏家。提交后，在咨询列表中认领并回复。</div>
<select hidden id="reviewer" aria-label="Test reviewer"></select><div id="crm"></div></section></section></main>
<script>${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`
writeFileSync(process.argv[2],html,{flag:'wx'})
