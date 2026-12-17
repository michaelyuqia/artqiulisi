import {analyze,terms} from './evidence.mjs';
import {reference} from './organize.mjs';

export function suggestions(text,english=false){
 const raw=text.trim();
 const years=[...new Set([...raw.matchAll(/(?:创作于|完成于|创作年份|作于|created in|made in|painted in|完成时间)[：:\s]*(19\d\d|20\d\d)(?!\d)/gi)].map(m=>m[1]))];
 const medium=raw.match(/(?:材质|材料|medium)\s*(?:是|为|[:：])\s*([^。！？，,;；\n.]{1,65})/i)?.[1];
 const specs=raw.match(/(?:尺寸|dimensions?)\s*(?:是|为|[:：])?\s*(\d+(?:\.\d+)?\s*[×x*乘]\s*\d+(?:\.\d+)?\s*(?:毫米|厘米|公分|米|mm|cm|in|m))/i)?.[1];
 return {year:years.length===1?years[0]:'',medium:medium||'',specs:specs?.replace('乘','×')||'',
 [english?'descriptionEn':'description']:raw.replace(/\s+/g,' ').replace(/([。！？.!?])\s*/g,english?'$1 ':'$1').trim()};
}

export function editor(form,dialog,access){
 const fields=form.elements,box=document.getElementById('voice-tools');
 let seq=0,recording,timer,writing=false,urls=[];
 const node=(tag,text='')=>{const x=document.createElement(tag);x.textContent=text;return x};
 const button=(text,fn)=>{const b=node('button',text);b.type='button';b.className='ghost';b.onclick=fn;return b};
 function stop(){clearTimeout(timer);if(recording?.state==='recording')recording.stop();recording?.stream.getTracks().forEach(t=>t.stop());recording=null}
 const busy=()=>!!recording||writing;
 function lock(value){
  writing=value;form.querySelector('[type=submit]').disabled=value;document.getElementById('dismiss').disabled=value;
 }
 dialog.addEventListener('cancel',e=>{if(busy())e.preventDefault()});
 window.addEventListener('beforeunload',e=>{if(busy()){e.preventDefault();e.returnValue=''}});
 dialog.addEventListener('close',()=>{seq++;stop();urls.forEach(URL.revokeObjectURL);urls=[];box.replaceChildren();lock(false)});
 return function prepare(f){
  const id=++seq,card=f?.card,ref=node('div'),{client,admin,user,hash}=access();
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
  const history=node('div'),status=node('p'),prompt=node('p','请用中文说说作品名字的由来、创作背景和想让观众留意的细节。');
  status.setAttribute('role','status');
  const inbox=async args=>{const {data,error}=await client.rpc('qs_inbox',args);if(error)throw error;return data};
  const title='🎙 '+card;
  function play(blob,container){
   if(id!==seq)return;
   const player=node('audio');player.controls=true;player.src=URL.createObjectURL(blob);urls.push(player.src);container.replaceChildren(player);
  }
  function showDraft(result,container,source){
   container.replaceChildren();
   const raw=node('textarea'),zh=node('textarea'),en=node('textarea');
   raw.value=result.transcript;raw.readOnly=true;zh.value=result.zh;en.value=result.en;zh.maxLength=en.maxLength=3000;
   const label=(name,el)=>{const l=node('label',name);l.append(el);return l};
   const accept=button('确认采用中英文 →',()=>{
    if(!zh.value.trim()||!en.value.trim())return;
    if((fields.description.value||fields.descriptionEn.value)&&!confirm('替换表单内已有的中英文说明？保存资料后才生效。'))return;
    fields.description.value=zh.value.trim();fields.descriptionEn.value=en.value.trim();
    accept.textContent='已填入，请在下方保存资料';
    fields.description.scrollIntoView({block:'center'});
   });
   container.append(label('原音转写 · 待核对',raw),label('中文草稿',zh),label('English draft',en),accept);
   const s=suggestions(result.transcript);
   for(const c of analyze(card,{title:f.info.title,year:s.year,medium:s.medium,specs:s.specs},[],[],null).claims){
    const target=fields.namedItem(({date:'year',dimensions:'specs',medium:'medium'})[c.key]);
    if(!target||!c.value||target.value)continue;
    const b=button(terms[c.key]+' · '+c.value,()=>{if(!target.value){target.value=c.value;b.remove()}});
    container.append(b);
   }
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
   const generate=button('整理中英文 · AI',async()=>{
    generate.disabled=true;msg.textContent='原音已保存，正在转写并整理双语说明…';
    try{
     const token=(await client.auth.getSession()).data.session?.access_token;
     if(!token||seq!==id)throw Error();
     const response=await fetch('/api/voice/',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id:entry.id,card})});
     if(response.status===402){msg.textContent='原音已保存。请管理员检查 AI 服务额度或密钥，之后可直接重试。';return}
     if(!response.ok)throw Error();
     const result=await response.json();
     if(!result.transcript||!result.zh||!result.en)throw Error();
     let kept=false;
     if(user===entry.author){
      try{
       entry=await inbox({p_action:'save',p_id:entry.id,p_rev:entry.rev,p_data:{...entry.details,description:result.transcript,context:JSON.stringify([result.zh,result.en])}});
       kept=true;
      }catch{}
     }
     if(seq!==id)return;
     showDraft(result,draft,entry.id);
     msg.textContent=kept?'草稿已暂存，尚未写入作品。':'草稿仅在本页，请核对后采用。';
    }catch{msg.textContent='原音已保存。转写未完成，请确认有清晰人声或稍后重试。'}finally{generate.disabled=false}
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
    if(blob.size>15000000)throw Error();
    entry??=await inbox({p_action:'save',p_data:{title,reference:card,credit:new Date().toISOString()}});
    const ext=blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'weba';
    const path=['intake',user,entry.id,await hash(blob)+'.'+ext].join('/');
    const {error}=await client.storage.from('studio-docs').upload(path,blob,{upsert:false,contentType:blob.type.split(';')[0],metadata:{original_name:'口述-'+card+'.'+ext}});
    if(error&&String(error.statusCode)!=='409')throw error;
    entry=await inbox({p_action:'get',p_id:entry.id});
    if(!entry.files.some(x=>x.path===path))throw Error();
    talk.hidden=false;status.textContent='已保存至本作品 · '+f.info.title;
    row(entry,blob);
   }catch{
    status.textContent='原音未确认保存，请勿关闭。';talk.hidden=true;
    status.append(button('重试保存',()=>store(blob,entry)));
   }finally{if(id===seq){lock(false);talk.disabled=false}}
  }
  const talk=button('● 中文口述',async()=>{
   if(recording){stop();talk.disabled=true;return}
   talk.disabled=true;let stream;
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(seq!==id){stream.getTracks().forEach(t=>t.stop());return}
    const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mimeType)throw Error();
    const r=recording=new MediaRecorder(stream,{mimeType,audioBitsPerSecond:64000}),chunks=[];
    r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(seq!==id)return;clearTimeout(timer);recording=null;talk.textContent='● 中文口述';store(new Blob(chunks,{type:mimeType}))};
    r.start(1000);lock(true);talk.textContent='■ 停止并保存';status.textContent='正在录音 · 单段最多 3 分钟';timer=setTimeout(stop,180000);
   }catch{stream?.getTracks().forEach(t=>t.stop());recording=null;lock(false);status.textContent='请允许麦克风访问，或换用支持录音的浏览器。'}
   finally{talk.disabled=false}
  });
  const panel=node('details');panel.open=true;
  panel.append(node('summary','口述作品说明 · Provenire'),prompt,talk,node('small','停止后自动私密保存，并通过 OpenRouter 或 Vercel AI Gateway 转写及起草。请先取得说话人同意。'),status,history);
  box.append(panel);
  talk.disabled=true;load().catch(()=>{status.textContent='历史原音读取失败，请重新打开。'}).finally(()=>{talk.disabled=false});
 };
}
