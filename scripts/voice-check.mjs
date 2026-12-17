// Opt-in deployment test, one second of silence, no archive access.
import {generateText} from 'ai';
const audio=Buffer.alloc(32044);
audio.write('RIFF');audio.writeUInt32LE(audio.length-8,4);audio.write('WAVEfmt ',8);
audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(1,22);
audio.writeUInt32LE(16000,24);audio.writeUInt32LE(32000,28);audio.writeUInt16LE(2,32);audio.writeUInt16LE(16,34);
audio.write('data',36);audio.writeUInt32LE(audio.length-44,40);
try{
 const result=await generateText({model:'google/gemini-3.1-flash-lite',maxRetries:0,maxOutputTokens:500,abortSignal:AbortSignal.timeout(20000),
 providerOptions:{gateway:{zeroDataRetention:true,disallowPromptTraining:true}},
 messages:[{role:'user',content:[{type:'text',text:'If silent, say silent in Mandarin and English.'},{type:'file',mediaType:'audio/wav',data:audio}]}]});
 console.log('Voice check',result.finishReason,/[\u4e00-\u9fff]/.test(result.text),/[a-z]/i.test(result.text));
}catch(e){console.log('Voice check',e.name,e.statusCode,!!process.env.VERCEL_OIDC_TOKEN,/credit|balance/i.test(e.message)?'balance':/zero.data|zdr/i.test(e.message)?'zdr':/auth|token/i.test(e.message)?'auth':'other')}
