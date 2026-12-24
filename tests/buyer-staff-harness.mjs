// Run from the repository root. No fetch or production bundle.
import {build} from 'esbuild'
import {copyFile,mkdir,writeFile} from 'node:fs/promises'
const out='../staff-08-check'
await mkdir(out,{recursive:true})
await build({entryPoints:['tests/buyer-staff-browser.mjs'],bundle:true,platform:'browser',format:'esm',outfile:out+'/test.js'})
await copyFile('staff/staff.css',out+'/staff.css')
await writeFile(out+'/index.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CRM smoke test</title>
<link rel="stylesheet" href="staff.css">
<body><output id="results" style="display:block;overflow-wrap:anywhere">Running</output>
<main id="desk"><section id="team"><div id="crm"></div></section></main>
<script type="module">
import {runStaffScenario} from './test.js'
const result=document.getElementById('results')
try{const checks=await runStaffScenario(document.getElementById('desk'));result.textContent='PASS '+checks.length+' • '+checks.join(' • ')}
catch(e){result.textContent='FAIL '+e+' '+e.stack}scrollTo(0,0)
</script>`)
await build({entryPoints:['tests/buyer-history-browser.mjs'],bundle:true,platform:'browser',outfile:out+'/buyer.js'})
for(const file of ['buyer.css','index.html'])await copyFile('buyer/'+file,out+'/'+(file==='index.html'?'history.html':file))
await writeFile(out+'/matrix.html',`<!doctype html><title>Local QA matrix</title>
<h1>Local buyer and staff checks</h1>
<script type="module">
for(const file of ['history.html','index.html'])for(const width of [320,390,1280]){
 const frame=document.createElement('iframe'),result=document.createElement('p')
 result.textContent=file+' '+width+' running'
 frame.style='display:block;width:'+width+'px;height:820px;position:absolute;left:0px;top:300px'
 frame.src=file
 document.body.append(result,frame)
 await new Promise(resolve=>{const poll=setInterval(()=>{
  const label=frame.contentDocument?.querySelector('output')?.textContent
  if(!label||!/^PASS|^FAIL/.test(label))return
  result.textContent=file+' '+width+' '+label.slice(0,label.startsWith('PASS')?14:300)
  clearInterval(poll);frame.remove();resolve()
 },100)})
}
</script>`)
