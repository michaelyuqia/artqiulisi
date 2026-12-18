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
import {audioRequest} from '../api/voice.mjs';
test('OpenRouter adapter requests private audio handling without sharing URLs or identity',()=>{
 const req=audioRequest(Buffer.from('audio'),'audio/mp4');
 assert.deepEqual(req.provider,{data_collection:'deny',zdr:true});
 assert.deepEqual(req.messages[1].content[1].input_audio,{format:'m4a',data:'YXVkaW8='});
 assert.throws(()=>audioRequest(Buffer.from('audio'),'text/plain'));
});
import {formatSpeech} from '../staff/local-voice.mjs';
import handler from '../api/voice.mjs';
test('Free mode disables metered endpoint and retains Chinese numbers',()=>{
 let code;
 handler({method:'POST'},{setHeader(){},status(s){code=s;return this},json(){}});
 assert.equal(code,410);
 assert.equal(formatSpeech(' 我 画 的 是 海。  2018 年 '),'我画的是海。2018 年');
});

import {draftSpeech} from '../staff/local-voice.mjs';
test('Bilingual notes preserve original speech and uncertain dates',()=>{
 const raw='嗯，我可能在 2018 年完成。我希望大家看蓝色。';
 const d=draftSpeech(raw,'Um, I may have finished in 2018. I hope people look at the blue.');
 assert.equal(d.transcript,raw);
 assert.equal(d.zh,'我可能在 2018 年完成。\n\n我希望大家看蓝色。');
 assert.equal(d.en,'I may have finished in 2018.\n\nI hope people look at the blue.');
 assert.throws(()=>draftSpeech(raw,''));
});

import {reviewDraft} from '../staff/local-voice.mjs';
test('Flag terminology and years for review without rewriting speech',()=>{
 assert.deepEqual(reviewDraft('这幅花里的蓝色，2018 年','A flower.'),['蓝色','这幅花','2018']);
 assert.deepEqual(reviewDraft('这幅画里的蓝色，2018 年','Blue in the painting, 2018'),[]);
});
