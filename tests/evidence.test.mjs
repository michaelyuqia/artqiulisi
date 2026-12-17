import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../staff/evidence.mjs';
test('Provenire pilot keeps claims, measurements, observed markings and use rights separate',()=>{
 const file={path:'a.webp',bytes:500,status:'accepted',revision:2};
 const h=['inscriptions','ownership','permissions'].map(field=>({field,path:file.path,value:'example',source:'private log',review_id:2}));
 const check=()=>analyze('F',{title:'sample',specs:'10 cm'},[file],h,'QS-AB-O-001');
 const claim=k=>check().claims.find(x=>x.key===k);
 assert.equal(claim('dimensions').group,'measurements');
 assert.equal(claim('inscriptions').status,'observed');
 assert.equal(claim('ownership').status,'reported');
 assert.deepEqual(check().allowedUses,[]);
 file.revision++;
 assert.equal(claim('inscriptions').status,'reported');
 file.status='returned';
 assert.equal(check().checks.find(x=>x.id==='artifact_in_usable_file').ok,false);
});
