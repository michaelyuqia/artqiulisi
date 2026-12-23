import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fixture} from './buyer-preview/fixture.mjs'
import {key,references,rehearsalStorage} from './buyer-preview/catalogue09.mjs'
import {displayFile} from '../buyer/media.mjs'
test('Owner-only illustration preserves catalogue bytes, cannot load another key, approval stays hidden',async()=>{
 const bytes=readFileSync('public/artworks/tiankeng-panel.webp')
 const b=fixture(undefined,{references:references()})
 b.storage=rehearsalStorage(new Blob([bytes]),b.canView)
 const get=()=>displayFile(b,key)
 await assert.rejects(get)
 b.signIn({startHidden:true})
 const list=()=>b.staffAction({op:'sources'}).offers
 const decide=(o,decision,paths={})=>b.staffAction({op:'visibility',decision,confirmed:true,id:o.id,stamp:o.stamp,version:o.version,paths})
 const prior=list()[0]
 decide(prior,'approve')
 assert.throws(()=>decide(prior,'open'))
 await assert.rejects(get)
 decide(list()[0],'open')
 assert.deepEqual(Buffer.from(await (await get()).arrayBuffer()),bytes)
 await assert.rejects(displayFile(b,'buyer/'+'0'.repeat(64)+'.webp'))
 decide(list()[1],'approve');decide(list()[1],'open')
 assert.throws(()=>decide(list()[0],'hide'))
 decide(list()[0],'hide',Object.fromEntries(list().filter(o=>o.active).map(o=>[o.id,[o.version,o.stamp]])))
 assert.ok(list().every(o=>!o.active))
 await assert.rejects(get)
 await b.auth.signOut()
 await assert.rejects(get)
})
