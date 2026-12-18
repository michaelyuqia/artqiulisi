import {processVoice,decodeVoice} from './local-voice.mjs';
import {archiveReview} from './submission-voice.mjs';
import {organizeNotes} from './organize-notes.mjs';
import {reference} from './organize.mjs';

export function suggestions(text,english=false){
 const items=Object.fromEntries(organizeNotes(text).map(x=>[x.key,x.value]))
 return {year:items.year||'',medium:items.medium||'',specs:items.specs?.replace(/\s+/g,'')||'',
  [english?'descriptionEn':'description']:items.description||''}

}

export function editor(form,dialog,access){
 const fields=form.elements,box=document.getElementById('voice-tools');
 let controller,seq=0,recording,timer,writing=false,urls=[];
 const node=(tag,text='')=>{const x=document.createElement(tag);x.textContent=text;return x};
 const button=(text,fn)=>{const b=node('button',text);b.type='button';b.className='ghost';b.onclick=fn;return b};
 function stop(){clearTimeout(timer);if(recording?.state==='recording')recording.stop();recording?.stream.getTracks().forEach(t=>t.stop());recording=null}
 const busy=()=>!!recording||writing;
 function lock(value){
  writing=value;form.querySelector('[type=submit]').disabled=value;document.getElementById('dismiss').disabled=value;
 }
 dialog.addEventListener('cancel',e=>{if(busy())e.preventDefault()});
 window.addEventListener('beforeunload',e=>{if(busy()){e.preventDefault();e.returnValue=''}});
 dialog.addEventListener('close',()=>{seq++;controller?.abort();stop();urls.forEach(URL.revokeObjectURL);urls=[];box.replaceChildren();lock(false)});
 return function prepare(f){
  const {signal}=controller=new AbortController();
  const id=++seq,card=f?.card,ref=node('div'),{client,admin,user,hash}=access();
  form.querySelectorAll('.speech-fill').forEach(field=>field.classList.remove('speech-fill'))
  box.replaceChildren(ref);
  if(!card){ref.textContent='保存档案后即可录制口述。';return}
  reference(card,f.info.title).then(r=>{
   if(!r||seq!==id)return;
   ref.append(node('span',r[1]+' · '+r[0]+' 年 · 请核对原件 '));
   if(card==='BH-02'||card==='ORI-004')ref.append(node('p','尺寸待复核 · 参考照片 520 × 260 cm，图录 270 × 530 cm，请分别确认画芯和含框尺寸。'));
   if(!f.info.year)ref.append(button('采用年份',()=>{
    if(fields.title.value.trim()!==f.info.title||fields.year.value.trim())return;
    fields.year.value=r[0];ref.textContent='已填入年份，请保存资料。';
   }));
  });
  if(!admin)return;
  const history=node('div'),status=node('p'),prompt=node('p','请用中文说说作品名字的由来、创作背景和想让观众留意的细节。 · In Mandarin, describe the title, background and details viewers should notice.');
  status.setAttribute('role','status');
  const inbox=async args=>{const {data,error}=await client.rpc('qs_inbox',args);if(error)throw error;return data};
  const title='🎙 '+card;
  function play(blob,container){
   if(id!==seq)return;
   const player=node('audio');player.controls=true;player.src=URL.createObjectURL(blob);urls.push(player.src);container.replaceChildren(player);
  }
  function showDraft(result,container){
   container.replaceChildren()
   archiveReview(container,form,result,signal)
  }
  function row(entry,blob){
   if(id!==seq)return;
   const file=entry.files.find(x=>x.bucket==='studio-docs'&&/\.(wav|weba|m4a|ogg)$/.test(x.path));
   if(!file||entry.details.reference!==card)return;
   const item=node('article'),audio=node('div'),draft=node('div'),msg=node('p');
   const listen=button('▶ 回听原音',async()=>{
    listen.disabled=true;
    try{
     const {data,error}=await client.storage.from('studio-docs').download(file.path);
     if(error||await hash(data)!==file.path.split('/').pop().split('.')[0])throw Error();
     play(data,audio);
    }catch{msg.textContent='暂时无法读取原音，请重试。'}finally{listen.disabled=false}
   });
   if(blob)play(blob,audio);else audio.append(listen);
   const generate=button('本机转写与翻译 · Transcribe and translate',async()=>{
    generate.disabled=true;msg.textContent='原音已保存，正在准备本机语音模型…';
    let partial='';
    try{
     let data=blob;
     if(!data){
      const download=await client.storage.from('studio-docs').download(file.path);
      data=download.data;
     }
     if(!data||await hash(data)!==file.path.split('/').pop().split('.')[0])throw Error('file');
     if(seq!==id)return;
     const samples=await decodeVoice(data);
     const result=await processVoice(samples,p=>{
      if(p.zh)partial=p.zh;
      msg.textContent=p.step==='load'?'加载本机模型 · 当前文件 '+p.progress+'%':p.step==='zh'?'正在本机转写中文…':'已转写，正在本机翻译英文…';
     },signal);
     if(seq!==id)return;
     let kept=false;
     if(user===entry.author){
      try{
       entry=await inbox({p_action:'save',p_id:entry.id,p_rev:entry.rev,p_data:{...entry.details,description:result.transcript,context:JSON.stringify([result.zh,result.en])}});
       kept=true;
      }catch{}
     }
     if(seq!==id)return;
     showDraft(result,draft,entry.id);
     msg.textContent=(result.en?'':'中文已保留，英文翻译未完成。')+(kept?'草稿已暂存，尚未写入作品。':'草稿仅在本页，请核对后采用。');
    }catch(e){
     if(seq!==id)return;
     msg.textContent='原音已保存。'+(e.message==='empty'?'未检测到清晰人声。':'本机处理未完成，可重试或手动填写。');
     if(!draft.children.length)showDraft({transcript:partial,zh:partial,en:''},draft,entry.id);
    }finally{generate.disabled=false}
   });
   item.append(node('strong','原音 · '+new Date(entry.details.credit||entry.changed).toLocaleString()),audio,generate,msg,draft);
   history.prepend(item);
   if(entry.details.context){
    try{const [zh,en]=JSON.parse(entry.details.context);showDraft({zh,en,transcript:entry.details.description},draft,entry.id)}catch{}
   }else if(blob)generate.click();
  }
  async function load(){
   for(let offset=0;seq===id;offset+=30){
    const items=await inbox({p_offset:offset});
    for(const x of items)if(seq===id&&x.title===title&&!x.card)row(await inbox({p_action:'get',p_id:x.id}));
    if(items.length<30)break;
   }
  }
  async function store(blob,prior){
   if(seq!==id)return;
   lock(true);talk.disabled=true;status.textContent='正在私密保存原音…';
   let entry=prior;
   try{
    if(!blob.size){status.textContent='未录到声音，请再试一次。';return}
    if(blob.size>15000000){status.textContent='录音超过 15 MB，请缩短录音。';return}
    entry??=await inbox({p_action:'save',p_data:{title,reference:card,credit:new Date().toISOString()}});
    const ext=blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'weba';
    const path=['intake',user,entry.id,await hash(blob)+'.'+ext].join('/');
    const {error}=await client.storage.from('studio-docs').upload(path,blob,{upsert:false,contentType:blob.type.split(';')[0],metadata:{original_name:'口述-'+card+'.'+ext}});
    if(error&&String(error.statusCode)!=='409')throw error;
    entry=await inbox({p_action:'get',p_id:entry.id});
    if(seq!==id)return;
    if(!entry.files.some(x=>x.path===path))throw Error();
    talk.hidden=false;status.textContent='✓ 原音已私密保存 / Recording saved — '+f.info.title;
    row(entry,blob);
   }catch{
    if(seq!==id)return;
    status.textContent='原音未确认保存，请勿关闭。';talk.hidden=true;
    status.append(button('重试保存',()=>store(blob,entry)));
   }finally{if(id===seq){lock(false);talk.disabled=false}}
  }
  const talk=button('● 中文口述 · Record in Mandarin',async()=>{
   if(recording){stop();talk.disabled=true;return}
   talk.disabled=true;let stream;
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(seq!==id){stream.getTracks().forEach(t=>t.stop());return}
    const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mimeType)throw Error();
    const r=recording=new MediaRecorder(stream,{mimeType,audioBitsPerSecond:64000}),chunks=[];
    r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(seq!==id)return;clearTimeout(timer);recording=null;talk.textContent='● 中文口述 · Record in Mandarin';store(new Blob(chunks,{type:mimeType}))};
    r.start(1000);lock(true);talk.textContent='■ 停止并保存 · Stop and save';status.textContent='正在录音 · 单段最多 3 分钟';timer=setTimeout(stop,180000);
   }catch{stream?.getTracks().forEach(t=>t.stop());recording=null;lock(false);status.textContent='请允许麦克风访问，或换用支持录音的浏览器。'}
   finally{talk.disabled=false}
  });
  const panel=node('details');panel.open=true;
  const check=node('a','试录与检测（不入库） · Test voice without saving');
  check.href='/voice/check/';check.target='_blank';check.rel='noopener noreferrer';
  panel.append(node('summary','口述作品说明 · Provenire'),prompt,talk,check,node('small','停止后私密保存原音。本机免费转写与翻译，首次加载需下载模型。完成前请保留编辑窗口。请先取得说话人同意。 · Get speaker consent first. Stop to save privately. Local transcription and translation require a model download. Keep the editor open.'),status,history);
  const typed=node('details')
  typed.append(node('summary','整理文字资料 · Organize typed notes'))
  panel.insertBefore(typed,history)
  box.append(panel)
  typed.addEventListener('toggle',()=>{
   if(typed.open&&typed.children.length===1)archiveReview(typed,form,null,signal)
  })
  talk.disabled=true;load().catch(()=>{status.textContent='历史原音读取失败，请重新打开。'}).finally(()=>{talk.disabled=false});
 };
}
