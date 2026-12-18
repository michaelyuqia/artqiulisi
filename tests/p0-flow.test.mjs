import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('Saved voice clips clear old drafts, allow retry, and retain Chinese on translation failure',async()=>{
 const source=read('scripts/voice-assets.mjs').split("target+'/check.js',`")[1].split('`);')[0]
 const elements={}
 const get=k=>elements[k]??={pause(){},removeAttribute(){}}
 let calls=0
 const ctx={document:{querySelector:get},addEventListener(){},AbortController,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},
  decodeVoice:async blob=>{calls++;if(!blob.size)throw Error('empty');return new Float32Array(32000)},
  processVoice:async pcm=>pcm?{zh:'蓝色',en:''}:true,reviewDraft:()=>[]}
 vm.runInNewContext(source.slice(source.indexOf('const get=')),ctx)
 const analyze=vm.runInNewContext('analyze',ctx)
 await analyze({size:12})
 assert.equal(get('#zh').textContent,'蓝色')
 assert.match(get('#en').textContent,/Translation unavailable/)
 await analyze({size:25000001})
 assert.equal(calls,1)
 assert.equal(get('#zh').textContent,'')
 assert.ok(get('section').hidden)
 await analyze({size:0})
 assert.match(get('[role=status]').textContent,/No clear speech/)
 assert.equal(get('input').disabled,false)
})

test('Design shows only matching units and supports returning from a serial to the design',async()=>{
 const source=read('staff/app.js').split('async function workSources')[1].split('function viewWork')[0]
 const design='QS-HF-D-001',unit=design+'-U-00001'
 const el=()=>({children:[],append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items}})
 const body=el()
 const ctx={regSeq:0,reg:{open:true},startReg(){body.replaceChildren();return ++ctx.regSeq},el:()=>body,document:{createElement:el},
 button:(label,action)=>({label,action}),textNode:(_,label)=>({label}),
 client:{rpc:async(name,args)=>{
  if(name==='qs_work_sources')return {data:[]}
  assert.equal(args.p_kind,'U')
  assert.equal(args.p_query,design+'-U-')
  return {data:[unit,'QS-HF-D-002-U-00001'].map(code=>({kind:'U',code,state:'draft'}))}
 }}}
 vm.runInNewContext('async function workSources'+source,ctx)
 await ctx.workSources(design,'D')
 const rows=body.children.at(-1).children
 assert.equal(rows.length,2)
 await rows[1].action()
 assert.match(body.children[0].label,/00001/)
 assert.ok(body.children[1].label.endsWith(design))
 await body.children[1].action()
 assert.ok(body.children.at(-1).children[1].label.startsWith(unit))
})
