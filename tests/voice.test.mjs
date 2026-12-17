import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readVoice,parseDraft} from '../api/voice.mjs';
test('Voice processing requires administrator, matching folder, and unchanged bytes',async()=>{
 let role='photographer',bytes='original',runs=0;
 const digest=createHash('sha256').update(bytes).digest('hex');
 const entry={author:'a',details:{title:'🎙 BH-01',reference:'BH-01'},files:[{bucket:'studio-docs',path:'intake/a/id/'+digest+'.weba'}]};
 const db={rpc:async name=>({data:{qs_staff_workspace:{roles:[role]},qs_inbox:entry,qs_registration:{card:'BH-01'}}[name]}),storage:{from:()=>({download:async()=>({data:new Blob([bytes])})})}};
 const invoke=async(card='BH-01')=>(await readVoice(db,'id',card,async(data,mime)=>{runs++;assert.equal(mime,'audio/webm');return parseDraft('{"transcript":"海","zh":"海","en":"Sea"}')}))[0];
 assert.equal(await invoke(),403);role='admin';assert.equal(await invoke('BH-02'),404);
 assert.equal(await invoke(),200);bytes='modified';assert.equal(await invoke(),422);
 assert.equal(runs,1);assert.throws(()=>parseDraft('{"zh":"海"}'));
});
