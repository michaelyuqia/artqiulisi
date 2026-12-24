import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {salon} from '../buyer/salon.mjs'
import {privateInquiries} from '../scripts/build-staff.mjs'
test('Staged builds keep normal registration and CRM and exclude private inquiry access and fixtures',async()=>{
 const bundle=async entry=>(await build({entryPoints:[entry],define:{__QS_SALON_ONLY__:'true'},bundle:true,minify:true,write:false,platform:'browser'})).outputFiles[0].text
 const studio=await bundle('staff/app.js'),entry=await bundle('buyer/entrance.mjs')
 for(const name of ['qs_portal','qs_registration','qs_access','qs_review_shoot','qs_edit_photo'])assert.ok(studio.includes(name),name)
 assert.doesNotMatch(studio+entry,/qs_buyer|qs-buyer-session|Simulate lost receipt|Sample studio desk/)
 assert.doesNotMatch(entry,/supabase\.co|sessionStorage|\.rpc\(|fetch\(/)
})
test('Both languages route to existing Studio sign-in, published works and contact pages, without a second login inside Studio',t=>{
 const el=tag=>({tag,children:[],setAttribute(){},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes}})
 globalThis.document={createElement:el}
 t.after(()=>{delete globalThis.document})
 const links=x=>[...(x.href?[x.href]:[]),...x.children.flatMap(links)]
 const main=el('main')
 for(const lang of ['en','zh'])for(const embedded of [false,true]){
  salon(main,lang,embedded)
  const prefix=lang==='zh'?'/zh':''
  assert.deepEqual(links(main),[...(embedded?[]:['/studio/']),prefix+'/works/',prefix+'/inquiries/'])
  assert.equal(main.children[0].lang,lang)
 }
})

test('Live Studio and collector bundles use the same RPC and exclude rehearsal controls',async()=>{
 assert.equal(privateInquiries,true)
 const bundle=async entry=>(await build({entryPoints:[entry],define:{__QS_SALON_ONLY__:String(!privateInquiries)},bundle:true,minify:true,write:false,platform:'browser'})).outputFiles[0].text
 const studio=await bundle('staff/app.js'), entry=await bundle('buyer/live.mjs')
 for(const name of ['qs_portal','qs_registration','qs_access','qs_review_shoot','qs_edit_photo'])assert.ok(studio.includes(name),name)
 for(const text of [studio,entry]){
  assert.ok(text.includes('qs_buyer'))
  assert.ok(text.includes('/studio/config.json'))
  assert.ok(!/Simulate lost receipt|Sample studio desk|QA-ONLY-008|test\.uid|example\.invalid|tiankeng-t2/.test(text))
 }
 assert.ok(entry.includes('qs-buyer-session'))
 assert.ok(!studio.includes('qs-buyer-session'))
})
