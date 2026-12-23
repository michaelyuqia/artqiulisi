// Run only in an isolated checkout after studio-build.mjs. Never deploy these files.
import {cp,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
const target='../09c-local/'
await cp('../preview-09c',target,{recursive:true})
await cp('tests/buyer-preview/studio-check.mjs',target+'studio-check.mjs')
await build({entryPoints:['tests/buyer-preview/compat09.mjs'],bundle:true,format:'esm',platform:'browser',outfile:target+'compat09.js'})
await writeFile(target+'compat.html','<!doctype html><meta charset="utf-8"><script type=module src="compat09.js"></script><output>Running</output><section id="crm"></section><nav></nav><div id="message"></div><main></main>')
await writeFile(target+'matrix.html','<!doctype html><meta charset="utf-8"><script type=module src="studio-check.mjs"></script><section>'+
 [320,390,1280].map(w=>'<p>Running</p><iframe src="/studio/" width="'+w+'" height="850"></iframe>').join('')+'</section>')
await writeFile(target+'approval.html','<!doctype html><meta charset="utf-8"><script type=module src="studio-check.mjs"></script><section><p>Running</p><iframe data-hidden src="/studio/" width="390" height="850"></iframe></section>')
