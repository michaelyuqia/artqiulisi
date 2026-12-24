import {rehearsal} from './studio-shell.mjs'
import {fixture} from './fixture.mjs'
import {sampleOwner} from './sample-owner.mjs'
import {references,rehearsalStorage} from './catalogue09.mjs'
// Compile-time constant exists only in studio-build.mjs. Never fetch archive files.
const bytes=new Blob([Uint8Array.from(atob(QA_CATALOGUE),c=>c.charCodeAt(0))],{type:'image/webp'})
const buyer=fixture(undefined,{guided:true,references:references()}),owner=sampleOwner(buyer)
buyer.storage=rehearsalStorage(bytes,buyer.canView)
owner.layoutOnly=false
owner.storage=rehearsalStorage(bytes,()=>true)
rehearsal(buyer,owner,true)
