import {artworkCategory} from './artwork-category.mjs'
import {preview as photoPreview} from './heif-preview.mjs'
import {attachCovers,coverControls} from './studio-cover.mjs'
import {collectorDesk} from './collector.mjs'
import {inFolderBin,folderDialog} from './folder-bin.mjs'
import {archiveDialog} from './archive-actions.mjs'
import {formats,accepts,video,readShoot,uploadShoot} from './shoot-media.mjs'
import {storyDesk} from './story-panel.mjs'
import {interviewStatus} from './baker-interview.mjs'
import {ownDraft,moveDraft,trashed,displayTitle} from './draft-trash.mjs'
import {proofBook,proofLibrary} from './work-proof.mjs'
import {basics,fields,coverage,scan,summarize} from './progress.mjs';
import {abbreviations,memo,loadNumbers,matchesFolder} from './archive-id.mjs';
import {picker} from './selection.mjs';
import {classify,controls,initial,arrange,caption} from './organize.mjs';
// Role-specific private workflows. All writes still use the registry's permission checks.
export function workspace({client,root,role,user,views,hash,proofs,edit,register,media,record,details,reviewBatch}){
 let binOpen=false,moveDialog,notice=''
 const sort=initial(),batch=picker(client,()=>dashboard().catch(fail),role==='admin'?rows=>move(rows,false):null);
 function move(rows,restore){
  if(!admin||!rows.length||moveDialog?.open)return
  const token=turn
  moveDialog=folderDialog(client,rows,restore,()=>turn===token&&root.isConnected&&!root.hidden,({saved,failed})=>{
   batch.reset()
   notice=(restore?'已恢复 ':'已移至回收站 ')+saved+' 件 / '+saved+(restore?' restored':' moved to Trash')
   if(failed.length)notice+='。请刷新核对以下档案 · Check these records after refreshing: '+failed.join('、')
   if(restore&&!failed.length){binOpen=false;mode='incoming';focus=null;q=who='';Object.assign(sort,initial())}
   dashboard().catch(fail)
  })
 }
 const admin=role==='admin',photo=role==='photographer';
 let turn=0,albums=[],mode='incoming',q='',who='',busy=false,staged=[],draft=null,urls=[],offset=0;
 const el=(tag,value,cls)=>{const x=document.createElement(tag);if(value!=null)x.textContent=value;if(cls)x.className=cls;return x};
 const block=(...nodes)=>{const x=el('div');x.append(...nodes);return x};
 const row=(...nodes)=>{const x=block(...nodes);x.className='flow-row';return x};
 const btn=(text,fn,primary=false)=>{const b=el('button',text,primary?'primary':'ghost');b.type='button';b.onclick=()=>Promise.resolve().then(fn).catch(fail);return b};
 const option=(items,value)=>{const x=el('select');for(const [k,label] of items)x.add(new Option(label,k));x.value=value;return x};
 const field=(label,node)=>{const x=el('label',label);x.append(node);return x};
 const input=(placeholder,max=160)=>{const x=el('input');x.placeholder=placeholder;x.maxLength=max;return x};
 const status=el('p','','flow-status');status.setAttribute('role','status');
 const fail=e=>{status.textContent=e.message||'操作失败，请刷新后重试。';status.scrollIntoView({block:'nearest'})};
 const rpc=async(name,args={})=>{const {data,error}=await client.rpc(name,args);if(error)throw Error('保存或读取失败，请检查权限及资料版本。 Refresh and retry.');return data};
 const inbox=args=>rpc('qs_inbox',args);
 const clean=()=>{turn++;urls.forEach(URL.revokeObjectURL);urls=[]};
 const clear=()=>{clean();status.textContent='';root.replaceChildren(status);return turn};
 const show=(...nodes)=>root.insertBefore(Object.assign(block(...nodes),{className:'flow-body'}),status);
 const url=blob=>{const u=URL.createObjectURL(blob);urls.push(u);return u};
 const shots=Object.entries(views);
 const shotLabel=k=>views[k]||'Other · 其他';
 const noChange=()=>{if(busy)throw Error('请等待当前任务完成。')};
 const wait=async task=>{noChange();busy=true;root.inert=true;try{return await task()}finally{root.inert=false;busy=false}};
 const heading=(title,sub)=>block(el('h2',title),el('p',sub,'flow-sub'));
 let collection
 function collector(){
  collection?.destroy()
  clear()
  collection=collectorDesk(root,client,user)

 }
 const photoName=f=>f.label||f.original_name||f.path.split('/').pop();
 async function storedImage(f,container,seq){
  const {data,error}=await readShoot(client,f.path,f.bucket);
  if(turn!==seq||!container.isConnected)return;
  if(error||!data||await hash(data)!==f.path.split('/').pop().split('.')[0])throw Error('文件校验失败');
  if(turn!==seq||!container.isConnected)return;
  const img=el(/\.(mov|mp4|webm)$/i.test(f.path)?'video':'img');
  img.alt=photoName(f);if(img.tagName==='VIDEO'){img.controls=true;img.playsInline=true;img.preload='auto'}
  img.onerror=()=>{
   const link=el('a','下载原件 · Download original')
   link.href=url(data);link.download=photoName(f)
   container.replaceChildren(el('small','无法预览 · Preview unavailable'),link)
  };
  img.onload=img.onloadeddata=()=>{container.dataset.ready='yes'};
  const display=await photoPreview(data,f.path,()=>turn===seq&&container.isConnected,f.small?820:2400)
  if(turn!==seq||!container.isConnected)return
  img.src=url(display);container.replaceChildren(img);
  if(img.tagName==='IMG')img.onclick=()=>{
   const d=el('dialog',null,'flow-full'),big=img.cloneNode();d.append(btn('Close · 关闭',()=>d.close()),big,el('p',photoName(f)));
   d.onclose=()=>d.remove();root.append(d);d.showModal();
  };
 }
 function fileFrame(f){
  const frame=el('div','载入中…','photo-frame'),seq=turn;
  if(video(f.path)){
   const play=btn('载入视频 · Load video',async()=>{
    play.disabled=true
    try{await storedImage(f,frame,seq)}finally{play.disabled=false}
   })
   frame.replaceChildren(play);return frame
  }
  const watch=new IntersectionObserver(entries=>{
   if(seq!==turn){watch.disconnect();return}
   if(!entries.some(e=>e.isIntersecting))return;
   watch.disconnect();storedImage(f,frame,seq).catch(e=>frame.textContent=e.message);
  });watch.observe(frame);return frame;
 }
 let refreshUploads,storyBox,opened=false;
 function photographer(){
  const seq=clear();
  const form=el('form',null,'shoot-form'),title=input('例如《天坑》或拍摄批次'),ref=input('作品 ID / 临时编号，可留空',120),credit=input('摄影师或工作室',120),notes=el('textarea');
  notes.maxLength=1800;notes.placeholder='拍摄日期、作品状况或需要管理员核对的地方';notes.rows=2;
  credit.value='';title.required=credit.required=true;
  const picker=el('input');picker.type='file';picker.className='shoot-file';picker.multiple=true;picker.accept=formats;
  const drop=field('选择照片或视频，或拖入此处 · Choose or drop photos and videos',picker);drop.className='shoot-drop';
  drop.append(el('small','JPG / PNG / WebP / HEIC / HEIF / TIFF / MP4 / MOV / WebM — 每个文件最多 200 MB · JPG / PNG / WebP / HEIC / HEIF / TIFF / MP4 / MOV / WebM — 200 MB per file'));
  const tray=el('div',null,'shoot-tray'),report=el('p','','flow-status'),send=el('button','提交审核 · Submit for review','primary'),history=el('div',null,'flow-history');
  const discard=btn('放弃本次填写 · Discard',async()=>{
   if(busy)return
   if(draft){
    if(!await changeDraft(draft))return
   }else if(!confirm('放弃本次填写和未上传文件？ Discard unsaved changes?'))return
   if(turn!==seq)return
   staged=[];draft=null;photographer()
  })
  discard.classList.add('trash-draft')
  const tally=el('p','','flow-status')
  const saveDraft=el('button','保存草稿 · Save draft','ghost')
  saveDraft.type='submit'
  const nextBatch=btn('开始下一批 · Start next batch',()=>{
   if(root.dataset.unsaved==='true')return
   draft=null;staged=[];photographer()
  })
  nextBatch.hidden=true
  const fill=option([['','补齐未选角度 · Fill missing views'],...shots],'')
  fill.setAttribute('aria-label','补齐未选角度 / Fill missing views')
  fill.onchange=()=>{if(fill.value){for(const x of staged)if(!x.shot)x.shot=fill.value;fill.value='';draw()}}
  const draw=()=>{
   nextBatch.hidden=true
   discard.textContent=draft?'删除草稿 · Delete draft':'放弃本次填写 · Discard'
   root.dataset.unsaved=String(!!(staged.length||title.value||credit.value||ref.value||notes.value));tray.replaceChildren();
   staged.forEach((item,i)=>{
    const line=el('article',null,'shoot-line'),img=el(video(item.file.name)?'video':'img')
    if(video(item.file.name)){img.controls=true;img.playsInline=true;img.preload='metadata'}
    else img.alt='待上传'
    img.onerror=()=>img.replaceWith(el('small','本机无法预览，仍可上传 · Preview unavailable. Upload supported.'))
    if(/\.hei[cf]$/i.test(item.file.name)){
     item.preview??=photoPreview(item.file,item.file.name,()=>staged.includes(item)&&turn===seq,720)
     item.preview.then(blob=>{if(img.isConnected&&turn===seq)img.src=url(blob)})
    }else img.src=item.url;
    const name=input('文件名 · File name',230),angle=option([['','选择角度'],...shots],item.shot);
    name.value=item.name;name.required=angle.required=true;
    name.oninput=()=>item.name=name.value;angle.onchange=()=>{item.shot=angle.value;summary()};
    line.append(img,field('文件名 · File name',name),field('角度 · View',angle),btn('移除',()=>{URL.revokeObjectURL(item.url);staged.splice(i,1);draw()}));tray.append(line);
   });
   send.disabled=saveDraft.disabled=!staged.length&&!draft?.files.length;summary();
  };
  function summary(){
   const pending=staged.filter(x=>!x.shot).length
   const mb=(staged.reduce((sum,x)=>sum+x.file.size,0)/1e6).toFixed(1)
   tally.textContent='待上传 '+staged.length+' ('+mb+' MB)，未选角度 '+pending+' · '+staged.length+' queued ('+mb+' MB), '+pending+' missing views'
   tally.hidden=!staged.length;discard.hidden=root.dataset.unsaved!=='true'&&!draft;fill.hidden=!pending
  }
  function add(files){
   const invalid=[];
   for(const file of files){
    if(!accepts(file)){invalid.push(file.name);continue}
    const guessed=shots.find(([key,label])=>file.name.toLowerCase().includes(key)||file.name.includes(label.split(' · ').pop()))?.[0]||'';
    staged.push({file,url:url(file),name:file.name,shot:guessed||(video(file.name)?'other':'')});
   }
   report.textContent=invalid.length?'请检查格式或大小 / Check format or size — '+invalid.join(', '):'';draw();
  }
  picker.onchange=()=>{add([...picker.files]);picker.value=''};
  drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])};
  const saved=block(),meta=block(field('作品名称 / 批次 · Title',title),field('作品编号 · Reference',ref),field('摄影署名 · Credit',credit));meta.className='shoot-meta';
  form.append(meta,drop,tally,fill,saved,tray,field('给管理员的备注 · Notes',notes),report,row(send,saveDraft,nextBatch,discard));
  function savedFiles(){
   saved.replaceChildren(...(draft?.files||[]).map(f=>el('p','已上传 · '+photoName(f)+' · '+shotLabel(f.shot))));
   draw();
  }
  form.onsubmit=async e=>{
   e.preventDefault();
   if(!title.value.trim()||!credit.value.trim()||staged.some(x=>!x.name.trim())){report.textContent='请填写作品名称、摄影署名和每个文件的名称。';return}
   const onlySave=e.submitter===saveDraft
   try{await wait(async()=>{
    const seen=new Set((draft?.files||[]).map(x=>x.path.split('/').pop().split('.')[0]))
    const duplicates=[]
    for(const [i,x] of staged.entries()){
     report.textContent='检查重复文件 / Checking duplicates '+(i+1)+' / '+staged.length
     x.digest??=await hash(x.file)
     if(turn!==seq)return
     if(seen.has(x.digest))duplicates.push(x.name)
     seen.add(x.digest)
    }
    if(duplicates.length)throw Error('请移除重复文件 / Remove duplicates — '+duplicates.join(', '))
    const data={...draft?.details,title:title.value.trim(),reference:ref.value.trim(),credit:credit.value.trim(),context:notes.value.trim()};
    if(trashed(data))throw Error('请换用其他标题 · Reserved draft prefix')
    draft=await inbox({p_action:'save',p_id:draft?.id||null,p_rev:draft?.rev||0,p_data:data});
    if(turn!==seq)return;
    const total=staged.length;
    while(staged.length){
     const item=staged[0],file=item.file;
     report.textContent='正在上传 '+(total-staged.length+1)+' / '+total;
     const path=['intake',user.id,draft.id,item.digest+'.'+file.name.split('.').pop().toLowerCase()].join('/');
     if(turn!==seq)return;
     const {error}=await uploadShoot(client,path,file,{original_name:item.name.trim(),source_filename:file.name,shot:item.shot,credit:data.credit,card:'My uploads'},(i,n)=>{
      if(seq!==turn)throw Error('Session ended')
      report.textContent=item.name+' — '+i+' / '+n+' 分段 · '+item.name+' — '+i+' / '+n+' parts'
     });
     if(turn!==seq)return;
     if(error&&String(error.statusCode)!=='409')throw Error('上传未完成，请重试。已上传的文件会保留。');
     draft=await inbox({p_action:'get',p_id:draft.id});
     if(turn!==seq)return;
     if(trashed(draft)||draft.card){draft=null;throw Error('草稿状态已变，请刷新。')}
     if(!draft.files.some(f=>f.path===path))throw Error('尚未确认文件入库，请重试。');
     URL.revokeObjectURL(item.url);staged.shift();savedFiles();
     if(error)throw Error('相同文件已经保存，本次未重复添加。请核对列表后再次提交。');
    }
    if(!draft.files.some(f=>f.bucket==='archive-private'))throw Error('请先选择照片或视频。 · Select photos or videos first.');
    if(onlySave){
     report.textContent='草稿和素材已保存，尚未送审。 · Draft saved privately. Not submitted.'
     root.dataset.unsaved='false';nextBatch.hidden=false;await refreshHistory();return
    }
    const result=await inbox({p_action:'submit',p_id:draft.id,p_rev:draft.rev});
    if(turn!==seq)return;
    draft=null;photographer();status.textContent='已送审 · '+result.details.title+' · '+result.files.length+' 份素材。无需再次上传。';root.scrollIntoView({block:'start'});
   })}catch(err){report.textContent=err.message;savedFiles()}
  };
  const tabs=el('div',null,'shoot-tabs'),buttons=new Map(),counts=new Map()
  const upload=block(el('p','每批一件作品，照片和视频可一起上传。 · Upload photos and videos together for one artwork per batch.','flow-sub'),form)
  const interviews=storyBox??=storyDesk(client,user.id)
  const search=input('搜索作品、摄影师或编号'),refresh=btn('刷新 · Refresh',()=>refreshHistory())
  search.type='search';search.setAttribute('aria-label','搜索 · Search')
  const binButton=btn('回收站 · Trash',()=>activate(trash?'drafts':'trash'))
  const tools=row(search,refresh,binButton)
  const reviewFilter=option([['all','全部 · All'],['pending',reviewBatch?'未全部通过 · Incomplete':'待审 · Pending'],['approved','全部通过 · Approved']], 'all')
  reviewFilter.setAttribute('aria-label','审核状态 · Review status')
  tools.insertBefore(reviewFilter,refresh)
  const list=block(tools,history)
  let page=0,section=reviewBatch&&!opened?'team':'upload',trash=false,historySeq=0,items=[],team=[],grouped=new Map(),offline=false,loaded=false
  opened=true
  for(const [key,label] of [
   ...(reviewBatch?[['team','团队审核 · Team review']]:[]),
   ['upload','照片与视频 · Photos & videos'],['drafts','草稿 · Drafts'],['history','已提交 · Submitted'],['returns','补拍记录 · Reshoots'],['stories','访谈 · Interviews']
  ]){
   const b=btn(label,()=>activate(key)),count=el('span','','shoot-count')
   count.hidden=true;b.append(count);buttons.set(key,b);counts.set(key,count);tabs.append(b)
  }
  const visited=[]
  const previous=btn('← 返回摄影上页 · ← Previous photo tab',()=>{
   if(visited.length){activate(visited.pop(),true);buttons.get(trash?'drafts':section)?.focus()}
  })
  previous.hidden=true
  tabs.prepend(previous)
  function activate(key,back=false){
   if(section!==key&&!back){visited.push(section);if(visited.length>50)visited.shift()}
   previous.hidden=!visited.length
   section=key;trash=key==='trash';page=0;search.value='';reviewFilter.value='all'
   for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(k===(trash?'drafts':key)))
   upload.hidden=key!=='upload';interviews.hidden=key!=='stories';list.hidden=!upload.hidden||!interviews.hidden
   if(!interviews.hidden)interviews.open=true
   binButton.hidden=key!=='drafts'&&!trash;reviewFilter.hidden=!['history','team'].includes(key)
   search.placeholder=key==='team'?'搜索作品、摄影师或编号':'搜索作品名称 · Search by title'
   if(!list.hidden)renderHistory()
  }
  search.oninput=reviewFilter.onchange=()=>{page=0;renderHistory()}
  show(tabs,upload,list,interviews);draw();activate(section)
  async function changeDraft(item){
   if(busy)return false
   return wait(async()=>moveDraft(inbox,item,user.id,()=>seq===turn))
  }
  async function refreshHistory(){
   const run=++historySeq
   const [all,folders]=await Promise.all([pages(p_offset=>inbox({p_offset}),30,seq),
    reviewBatch?pages(p_offset=>rpc('qs_folders',{p_query:'',p_offset}),24,seq):[]])
   if(turn!==seq||run!==historySeq)return
   const map=new Map(),byCard=new Map(all.filter(x=>x.card).map(x=>[x.card,x]))
   let failed=false
   try{
    for(const x of await pages(p_offset=>rpc('qs_shoot_results',{p_offset}),100,seq)){
     if(!map.has(x.submission))map.set(x.submission,[])
     map.get(x.submission).push(x)
    }
   }catch{failed=true}
   if(turn!==seq||run!==historySeq)return
   grouped=map;offline=failed;loaded=true
   items=all.filter(x=>x.author===user.id)
   team=folders.filter(f=>byCard.has(f.card)&&+f.total>0).map(f=>({...byCard.get(f.card),folder:f}))
   team.sort((a,b)=>Number(complete(a))-Number(complete(b)))
   for(const key of ['team','drafts','returns','history']){
    const badge=counts.get(key)
    if(!badge)continue
    badge.hidden=offline&&key==='returns'
    badge.textContent=rows(key).length
   }
   renderHistory()
  }
  const resultsFor=x=>grouped.get(x.id)||[]
  function complete(x){return x.folder?+x.folder.total===+x.folder.accepted:resultsFor(x).length>0&&resultsFor(x).every(r=>r.status==='accepted')}
  function rows(key){
   if(key==='team')return team
   if(key==='returns')return items.filter(x=>x.card&&resultsFor(x).some(r=>r.status==='returned'))
   if(key==='history')return items.filter(x=>x.card)
   return items.filter(x=>ownDraft(x,user.id)&&trashed(x)===(key==='trash'))
  }
  function renderHistory(){
   history.replaceChildren()
   if(!loaded){history.append(el('p','读取中… · Loading…'));return}
   if(list.hidden)return
   const bin=rows('trash')
   binButton.textContent=trash?'← 草稿 · Back to drafts':'回收站 '+bin.length+' · Trash '+bin.length
   if(offline&&['history','returns'].includes(section))history.append(el('p','暂时无法读取审核结果 · Review details unavailable'))
   const term=search.value.trim().toLowerCase()
   const matches=rows(section).filter(x=>{
    if(![displayTitle(x),x.folder?.info.title,x.card,x.email,...resultsFor(x).map(r=>r.name)].join(' ').toLowerCase().includes(term))return false
    if(reviewFilter.value==='approved')return complete(x)
    if(reviewFilter.value==='pending')return x.folder?!complete(x):reviewBatch?!complete(x):resultsFor(x).some(r=>r.status==='pending')
    return true
   })
   page=Math.min(page,Math.max(0,Math.ceil(matches.length/12)-1))
   if(!matches.length&&!(offline&&section==='returns'))history.append(el('p',term||reviewFilter.value!=='all'?'没有匹配记录 · No matching batches':({
    drafts:'暂无草稿 · No drafts',trash:'回收站为空 · Trash is empty',history:'暂无提交 · No submissions yet',returns:'暂无补拍记录 · No reshoot requests',team:'暂无团队素材 · No team uploads'
   })[section],'shoot-empty'))
   for(const item of matches.slice(page*12,page*12+12)){
    const name=block(el('strong',item.folder?.info.title||displayTitle(item),'literal'),el('small',[item.changed?.slice(0,10),item.folder&&item.email].filter(Boolean).join(' · '),'literal'))
    const b=row(name);b.classList.add('shoot-entry')
    if(item.folder){
     const f=item.folder
     b.append(el('span',f.accepted+' / '+f.total+' 已通过 · '+f.accepted+' / '+f.total+' approved'),btn('核对 → · Review →',()=>reviewBatch(item.card,item)))
     history.append(b);continue
    }
    if(ownDraft(item,user.id)){
     if(!trash)b.append(btn('继续上传 · Resume',async()=>{
      if(item.id===draft?.id)return activate('upload')
      if(root.dataset.unsaved==='true')return fail(Error('请先保存当前拍摄批次。 · Save your current batch first.'))
      const d=await inbox({p_action:'get',p_id:item.id});if(seq!==turn)return
      if(root.dataset.unsaved==='true'||section!=='drafts')return
      if(!ownDraft(d,user.id)||trashed(d))return refreshHistory()
      draft=d;title.value=d.details.title;credit.value=d.details.credit||'';ref.value=d.details.reference||'';notes.value=d.details.context||'';savedFiles();activate('upload');tabs.scrollIntoView({block:'nearest'})
     }))
     const move=btn(trash?'恢复 · Restore':'删除 · Delete',async()=>{
      if(item.id===draft?.id){discard.click();return}
      if(await changeDraft(item)&&turn===seq)await refreshHistory()
     })
     if(!trash)move.classList.add('trash-draft')
     b.append(move)
    }
    const results=grouped.get(item.id)||[]
    if(item.card&&results.length){
     const n=key=>results.filter(x=>x.status===key).length
     const breakdown=el('details');breakdown.open=n('returned')>0
     breakdown.append(el('summary','通过 '+n('accepted')+' / 待审 '+n('pending')+' / 补拍 '+n('returned')+' · Approved '+n('accepted')+' / Pending '+n('pending')+' / Reshoot '+n('returned')))
     for(const result of results){
      if(section==='returns'&&result.status!=='returned')continue
      const line=el('div',null,'shoot-result')
      line.append(el('strong',result.name||result.path.split('/').pop(),'literal'),el('small',shotLabel(result.shot)),el('span',result.status==='returned'?'补拍 · Reshoot':result.status==='accepted'?'已通过 · Approved':'待审 · Pending'))
      if(result.instruction)line.append(el('p',result.instruction,'literal'))
      if(result.status==='returned')line.append(btn('新建补拍批次 · Start reshoot',async()=>{
       if(root.dataset.unsaved==='true')return fail(Error('请先保存当前拍摄批次。 · Save your current batch first.'))
       const old=await inbox({p_action:'get',p_id:item.id})
       if(seq!==turn||root.dataset.unsaved==='true'||!['history','returns'].includes(section))return
       draft=null;saved.replaceChildren()
       title.value=old.details.title;credit.value=old.details.credit||'';ref.value=old.details.reference||item.card
       notes.value=('补拍 / Reshoot — '+item.card+' — '+(result.name||'')+' '+shotLabel(result.shot)).slice(0,1800)
       report.textContent=result.instruction||'请选择新文件 · Select a replacement file'
       draw();activate('upload');tabs.scrollIntoView({block:'nearest'})
      }))
      breakdown.append(line)
     }
     b.append(breakdown)
    }
    history.append(b)
   }
   if(matches.length>12){
    const prev=btn('上一页 · Previous',()=>{page--;renderHistory();tabs.scrollIntoView()}),next=btn('下一页 · Next',()=>{page++;renderHistory();tabs.scrollIntoView()})
    prev.disabled=!page;next.disabled=(page+1)*12>=matches.length
    history.append(row(prev,el('span',(page+1)+' / '+Math.ceil(matches.length/12)),next))
   }
  }
  refreshUploads=()=>refreshHistory().catch(fail)
  refreshUploads()
  root.oninput=e=>{if(!form.contains(e.target))return;nextBatch.hidden=true;discard.hidden=false;root.dataset.unsaved=String(!!(title.value||credit.value||staged.length||ref.value||notes.value))};
 }
 async function pages(fetchPage,size,seq){
  const list=[];
  while(seq===turn){
   const page=await fetchPage(list.length);
   list.push(...page.slice(0,size));
   if(page.length<size||size!==30&&page.length===size)break;
  }
  return list;
 }
 const images=(card,seq)=>pages(p_offset=>rpc('qs_folder_images',{p_card:card,p_query:'',p_status:'',p_offset}),40,seq);
 function checklist(info,compact=false){
  const gaps=Object.entries(basics(info)).filter(([,v])=>!v).map(([k])=>k)
  const node=el('div',null,'coverage-note')
  node.append(el('b','基础资料 '+(6-gaps.length)+'/6 · Core fields '+(6-gaps.length)+'/6'))
  if(compact){node.firstChild.textContent='基础资料 / Core   '+(6-gaps.length)+' / 6';node.title=gaps.map(k=>fields[k]).join(' • ');return node}
  if(gaps.length)node.append(el('span','待补 · Missing'),...gaps.map(k=>el('span',fields[k])))
  return node
 }
 let focus=null;
 async function dashboard(){
  delete root.dataset.detail;
  offset=0;
  if(focus?.deep)focus=null;
  const seq=clear();
  const grid=el('div',null,'flow-grid'),search=input('搜索作品、摄影师或编号'),filters=row(),tools=row(search);
  search.type='search';search.value=q;
  const top=row(heading('档案管理 · Archive','六位档案号固定，系列简称随分类更新。正式编号在核对入库后签发。 · Archive numbers stay fixed. Series initials follow your tags. Registration assigns the permanent work ID.'),btn('＋ 新建提交',()=>details(null),true));
  const sorting=block(),bar=block(),overview=el('section',null,'archive-progress'),summary=row();show(top,storyDesk(client,user.id),overview,sorting,filters,tools,summary,bar,grid);grid.textContent='正在读取摄影档案…';
  let folders,items;try{[folders,items]=await Promise.all([pages(p_offset=>rpc('qs_folders',{p_query:'',p_offset}),24,seq),pages(p_offset=>inbox({p_offset}),30,seq)])}catch{
   if(seq===turn)grid.replaceChildren(el('p','读取失败，请重试 · Could not load records'),btn('刷新 ↻',dashboard))
   return
  }
  if(seq!==turn)return;
  // A concurrent upload can reorder offset-based pages while reading.
  if(new Set(folders.map(f=>f.card)).size!==folders.length||new Set(items.map(i=>i.id)).size!==items.length){
   grid.replaceChildren(el('p','档案正在更新，请刷新 · Records changed. Refresh to recount.'),btn('刷新 ↻',dashboard));return
  }
  const bin=folders.filter(inFolderBin)
  folders=folders.filter(f=>!inFolderBin(f))
  const binButton=btn('回收站 ('+bin.length+') · Trash ('+bin.length+')',()=>{
   batch.reset();binOpen=!binOpen;dashboard().catch(fail)
  })
  binButton.classList.add('folder-trash')
  binButton.setAttribute('aria-pressed',String(binOpen))
  if(admin)top.append(binButton)
  if(notice){
   const result=el('p',notice,'folder-result');notice='';result.tabIndex=-1;result.setAttribute('role','status')
   top.after(result);result.focus()
  }
  if(binOpen){
   binButton.textContent='← 返回全部档案 · All folders'
   headingBin()
   function headingBin(){
    for(const item of [sorting,filters,tools,summary,bar])item.hidden=true
    overview.append(el('h3','档案回收站 / Trash ('+bin.length+')'))
    if(!bin.length)overview.append(el('p','回收站为空 · Trash is empty'))
    if(bin.length>1)overview.append(btn('全部恢复 · Restore all',()=>move(bin,true)))
   }
   grid.replaceChildren()
   await loadNumbers(client,bin).catch(()=>false)
   if(turn!==seq)return
   for(const f of bin){
    const item=el('article',null,'album')
    item.append(el('strong',f.info.title||f.card,'literal'),el('small',[memo(f),f.card].filter(Boolean).join(' / '),'literal'),
     btn('恢复 · Restore',()=>move([f],true)))
    grid.append(item)
   }
   binButton.focus()
   return
  }
  const byCard=new Map(items.filter(x=>x.card).map(x=>[x.card,x]));
  const [,indexed]=await Promise.all([classify(folders),loadNumbers(client,folders).catch(()=>false),attachCovers(client,folders)]);if(seq!==turn)return;
  controls(sorting,folders,sort,()=>{offset=0;render()});
  albums=folders.map(f=>({...f,coverage:coverage(f,indexed),source:byCard.get(f.card)}));
  if(admin)top.append(btn('证书与历史佐证 · Evidence library',()=>proofLibrary(
   albums,card=>rpc('qs_work_proofs',{p_card:card,p_review:null}),
   (f,cite,path)=>proofBook({client,admin,user:user.id,hash},f,cite,path),
   ()=>seq===turn&&root.isConnected&&!root.hidden)))
  const people=option([['','全部提交人'],...[...new Set(items.filter(x=>x.card).map(x=>x.email))].map(x=>[x,x])],who);
  people.setAttribute('aria-label','按提交人筛选');who=people.value;tools.append(people,btn('未归档照片',loose),btn('刷新 ↻',dashboard));
  const groups={incoming:['全部档案',albums],review:['需核验',albums.filter(f=>+f.total>+f.accepted)],submitted:['来自提交',albums.filter(f=>f.source)],ready:['已有通过照片',albums.filter(f=>+f.accepted)]};
  const core={complete:'基础资料齐全 · All six fields',uploaded:'已上传素材 · Media uploaded',approved:'有通过素材 · Media approved',registered:'已关联入库编号 · Linked to registry'}
  const more={...fields,english:'英文名及说明 · English title and text'}
  const deep={front:'正面照 · Front photo',verifiedFront:'通过的正面照 · Approved front',voice:'已附原音 · Recording attached',proof:'佐证材料 · Evidence attached',certificate:'已标为收藏证书 · Certificate attached',checked:'已核验证书 · Certificate checked'}
  const names={...core,...more,...deep},states={yes:'已具备 · Present',no:'待补 · Missing',unknown:'未能核对 · Unknown'}
  const stats=block(),extra=el('details'),breakdown=block(),checks=block(),readout=el('small')
  stats.className=breakdown.className=checks.className='coverage-grid'
  readout.setAttribute('role','status')
  function choose(key,state){
   focus={key,state,deep:!!deep[key]};mode='incoming';q=who=people.value=search.value='';offset=0
   Object.assign(sort,initial());sorting.replaceChildren();controls(sorting,folders,sort,()=>{offset=0;render()})
   render();summary.scrollIntoView({block:'nearest'})
  }
  function metrics(target,labels){
   target.replaceChildren()
   for(const key of Object.keys(labels)){
    const {yes,no,unknown}=summarize(albums,key)
    const meter=el('progress');meter.max=albums.length||1;meter.value=yes.length;meter.setAttribute('aria-label',labels[key])
    const card=block(el('span',labels[key]),el('b',yes.length+' / '+albums.length),meter)
    const links=row()
    for(const [state,rows] of Object.entries({no,yes,unknown})){
     if(!rows.length)continue
     const [zh,en]=(state==='no'&&key==='approved'?'暂无通过 · None approved':state==='no'&&key==='registered'?'未关联 · Unlinked':states[state]).split(' · ')
     const b=btn(zh+' '+rows.length+' · '+en+' '+rows.length,()=>choose(key,state))
     b.dataset.state=state;b.setAttribute('aria-label',labels[key]+' '+b.textContent);links.append(b)
    }
    card.append(links);target.append(card)
   }
  }
  const review=btn('需核验 '+groups.review[1].length+' · Review '+groups.review[1].length,()=>{
   focus=null;mode='review';q=who=people.value=search.value='';offset=0
   Object.assign(sort,initial());controls(sorting,folders,sort,()=>{offset=0;render()})
   render();filters.scrollIntoView({block:'nearest'})
  })
  review.disabled=!groups.review[1].length
  const scanButton=btn('检查正面照、录音与佐证 · Check front photos, audio and evidence',async()=>{
   scanButton.disabled=true
   const active=()=>turn===seq&&overview.isConnected&&!root.hidden
   try{
    readout.textContent='读取素材记录… · Reading media…'
    await scan(albums,items,{images:()=>images(null,seq),proofs:p_card=>rpc('qs_work_proofs',{p_card,p_review:null}),
     get:p_id=>inbox({p_action:'get',p_id}),active,tick:n=>readout.textContent=n+' / '+albums.length})
    if(!active()){readout.textContent='检查中止，请重试 · Interrupted, retry';return}
    metrics(checks,deep);readout.textContent='已检查 '+albums.length+' 份档案 · Checked '+albums.length+' records'
    scanButton.textContent='重新检查 · Recheck'
    if(focus&&deep[focus.key]){offset=0;render()}
   }finally{scanButton.disabled=false}
  })
  scanButton.disabled=!albums.length
  metrics(stats,core);metrics(breakdown,more)
  extra.append(el('summary','查看各字段完整度 · Review individual fields'),breakdown)
  overview.append(el('h3','工作台  /  '+albums.length+' 份档案 · Dashboard  /  '+albums.length+' records'),
   el('small','按档案统计，点击数字筛选。基础资料只看填写情况，入库和发布另行审核。 · Counts are per folder. Select a count to filter. Field coverage does not certify or publish a work.'),
   stats,extra,row(review,scanButton,readout),checks)
  if(!albums.length)overview.append(el('p','暂无档案，请先新建提交。 · No records yet. Start a submission.'))
  function render(){
   filters.replaceChildren();grid.replaceChildren();
   for(const [k,[label,entries]] of Object.entries(groups)){
    const b=btn(label+'  '+entries.length,()=>{mode=k;offset=0;render()});b.setAttribute('aria-pressed',String(mode===k));filters.append(b);
   }
   const scope=focus?summarize(groups[mode][1],focus.key)[focus.state]:groups[mode][1]
   const list=arrange(scope,sort).filter(f=>(!who||f.source?.email===who)&&matchesFolder(f,q));
   summary.replaceChildren()
   if(focus)summary.append(el('strong',names[focus.key]),el('span',states[focus.state]),el('span',list.length+' 项 · '+list.length+' results'),btn('清除条件 × · Clear ×',()=>{focus=null;offset=0;render()}))
   batch.begin(bar,albums,list);
   if(!list.length)grid.append(el('p','暂无匹配档案。可切换筛选条件，或新建提交。'));
   for(const f of list.slice(offset,offset+12)){
    const card=el('article',null,'album'),manual=f.studioCover,cover=manual||f.info.coverPath?fileFrame({path:manual?.path||f.info.coverPath,label:f.info.title,small:true}):el('div',f.total?'摄影 · '+f.total:'待补素材','photo-frame');
    if(!manual&&!f.info.coverPath&&+f.total){
     const io=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      io.disconnect();
      if(!cover.isConnected||turn!==seq)return;
      rpc('qs_folder_images',{p_card:f.card,p_query:'',p_status:'',p_offset:0}).then(fs=>{
       const first=fs.find(x=>x.status!=='returned'&&x.flag!=='reshoot');
       if(first&&cover.isConnected&&seq===turn)cover.replaceWith(fileFrame({...first,small:true}));
      }).catch(()=>{});
     });io.observe(cover);
    }
    const title=el('strong',f.info.title||f.card);
    card.append(cover,el('small',memo(f),'literal'),title,el('small',caption(f)),el('small',[f.info.series,f.source?.email||f.card].filter(Boolean).join(' · ')),el('small',f.accepted+' / '+f.total+' 已通过'));
    const actions=row();actions.classList.add('card-actions')
    const modify=btn('修改 · Edit',()=>{current={card:f.card,source:f.source};edit(f)})
    const reviewWork=btn('核对 · Review',()=>open(f.card,f.source),true)
    const remove=btn('删除 · Delete',()=>move([f],false))
    remove.classList.add('archive-danger')
    for(const b of admin?[modify,reviewWork,remove]:[reviewWork]){
     b.setAttribute('aria-label',b.textContent+' '+(f.info.title||f.card))
     actions.append(b)
    }
    if(admin&&+f.total){
     const choose=btn('选择封面 · Choose cover',async()=>{
      await open(f.card,f.source)
      root.querySelector('.studio-cover[data-chosen=true],.studio-cover')?.scrollIntoView({block:'center'})
     })
     choose.setAttribute('aria-label',choose.textContent+' '+(f.info.title||f.card))
     card.append(choose)
    }
    card.append(actions)
    card.insertBefore(checklist(f.info,true),card.lastChild);batch.bind(card,f);grid.append(card);
   }
   grid.parentNode.querySelector('.flow-pages')?.remove();const pager=row();
   if(offset)pager.append(btn('← 上一页',()=>{offset-=12;render();filters.scrollIntoView()}));
   if(offset+12<list.length)pager.append(btn('下一页 →',()=>{offset+=12;render();filters.scrollIntoView()}));
   grid.after(pager);pager.className='flow-row flow-pages';
   
  }
  people.onchange=()=>{who=people.value;offset=0;render()};search.oninput=()=>{q=search.value;offset=0;render()};offset=0;render();
 }
 async function loose(){
  root.dataset.detail='true';
  const seq=clear(),grid=el('div',null,'flow-grid'),title=input('作品名称或临时名称'),selected=new Set();
  const make=btn('建立档案并核验',()=>wait(async()=>{
   if(!selected.size||!title.value.trim())throw Error('请先选照片并填写名称。');
   const card='SH-'+crypto.randomUUID();
   await rpc('qs_save_folder',{p_card:card,p_rev:0,p_info:{title:title.value.trim(),unit:'cm'}});
   let message='已分组。核验后再通过照片。';
   try{
    for(const x of selected){
     if(seq!==turn)return;
     await rpc('qs_edit_photo',{p_path:x.path,p_previous:x.revision,p_card:card,p_shot:x.shot||'other',p_status:'pending',p_note:x.note||'',p_label:x.label||'',p_credit:x.credit||'',p_flag:x.flag||'none'});
    }
   }catch{message='部分照片无法分组，请核对后在摄影档案处理剩余照片。'}
   if(seq===turn)await open(card,null,message);
  }),true);
  make.disabled=true;
  show(btn('← 全部档案',dashboard),heading('未归档照片','从以往上传记录中勾选同一件作品的照片。新提交请在「来自提交」中查看。'),grid,row(field('作品名称',title),make));
  grid.textContent='载入中…';
  const items=(await images('My uploads',seq)).filter(x=>x.path.split('/').length===3&&x.status==='pending'&&x.flag!=='reshoot');
  if(seq!==turn)return;
  grid.textContent=items.length?'':'暂无未归档的旧照片。';
  for(const x of items){
   const check=el('input'),tile=el('article',null,'album');check.type='checkbox';
   check.onchange=()=>{check.checked?selected.add(x):selected.delete(x);make.disabled=!selected.size;make.textContent='建立档案并核验 ('+selected.size+')'};
   tile.append(fileFrame(x),field(shotLabel(x.shot),check),el('strong',photoName(x)),el('small',x.credit));grid.append(tile);
  }
 }
 async function open(card,source,message=''){
  root.dataset.detail='true';
  const seq=clear();status.textContent='载入素材… · Loading media…';
  const [r,files,submitted]=await Promise.all([rpc('qs_registration',{p_card:card,p_action:'inspect',p_input:{}}),images(card,seq),source?.id?inbox({p_action:'get',p_id:source.id}):null]);
  if(seq!==turn)return;
  status.textContent='';
  const {statements,...info}=r.data,f={card,rev:r.rev,info},selected=new Set();
  await loadNumbers(client,[f]);if(seq!==turn)return;
  const meta=()=>[memo(f),info.titleEn,info.year,info.medium,info.specs,info.height&&info.width?info.height+' × '+info.width+' '+info.unit:''].filter(Boolean).join(' · ');
  const grid=el('div',null,'flow-grid'),actions=row(),hint=el('p',message,'flow-status');
  const reason=el('textarea')
  reason.rows=3;reason.maxLength=500;reason.placeholder='例如：请补拍右下角签名，避免反光。'
  const picked=new Map()
  const updateCount=()=>{
   approve.disabled=reshoot.disabled=!selected.size||selected.size>200
   count.textContent='已选 '+selected.size+' / '+picked.size+' · Selected '+selected.size+' / '+picked.size
   if(selected.size>200)hint.textContent='每次最多审核 200 张 · Review up to 200 at a time'
  }
  const decide=async op=>{
   const feedback=reason.value.trim(),yes=op==='approve'
   if(!selected.size||selected.size>200||seq!==turn)return
   if(!yes&&!feedback){hint.textContent='请填写补拍要求 · Add reshoot instructions';reason.focus();return}
   const list=[...selected]
   const note=yes?'仅内部通过，不公开。 · Private approval only.':'通过摄影师账号提交的素材，上传者可在记录中查看补拍要求。 · Feedback appears in the photographer’s submitted batch.'
   if(!window.confirm([info.title||card,card,(yes?'通过 / Approve ':'补拍 / Reshoot ')+list.length,note,...list.slice(0,6).map(photoName),list.length>6?'…':'',yes?'':feedback].filter(Boolean).join('\n')))return
   await wait(async()=>{
    hint.textContent='保存中… · Saving…'
    const {data,error}=await client.rpc('qs_review_shoot',{p_card:card,p_files:list.map(x=>({path:x.path,revision:x.revision})),p_action:op,p_feedback:yes?'':feedback})
    if(seq!==turn)return
    if(error||data!==list.length){hint.textContent='未确认保存，请重新打开核对。 · Reopen this folder to check the latest review.';return}
    await open(card,source,(yes?'已内部通过 ':'已标记补拍 ')+data+' 张 · '+data+(yes?' approved privately':' marked for reshoot'))
   })
  }
  const count=el('small'),approve=btn('通过所选 · Approve selected',()=>decide('approve'),true)
  const reshoot=btn('要求补拍 · Request reshoot',()=>decide('reshoot'))
  const pickReady=btn('选中已载入的待审素材 · Select loaded previews',()=>{
   for(const [x,check] of picked)if(!check.disabled&&selected.size<200){check.checked=true;selected.add(x)}
   updateCount()
  })
  pickReady.disabled=true
  reason.oninput=()=>{if(reason.value.trim())hint.textContent=''}
  const unpick=btn('取消选择 · Clear selection',()=>{for(const c of picked.values())c.checked=false;selected.clear();hint.textContent='';updateCount()})
  updateCount()
  const confirm=btn(r.code?'更新入库版本 · Update registration': '确认入库 / 关联已有作品 · Register or link work',()=>register(card),!!r.files.length);
  confirm.disabled=!r.files.length&&!r.code;
  const change=(op,file)=>archiveDialog(client,r,op,()=>{
   if(seq===turn)open(card,source,'已保存 · Saved').catch(fail)
  },file)
  if(r.visibility==='withdrawn')confirm.textContent='核对后重新入库 · Review and verify again'
  if(r.visibility==='trash')confirm.textContent='查看回收站记录 · Review deleted work'
  const add=btn('＋ 添加照片或视频 · ＋ Add photos or video',()=>{
   media(f);
   const upload=document.getElementById('upload');
   if(upload?.getClientRects().length){
    upload.scrollIntoView({block:'center'});
    upload.elements.file.click();
   }
  },true);
  const back=row(btn('← 全部档案',dashboard),btn('摄影档案 · 调整角度或退回',()=>media(f)));
  if(submitted)back.append(btn('原始提交 · Original submission',()=>details(source.id)));
  if(r.code&&(!r.visibility||r.visibility==='active'))back.append(btn(r.code+' ↗',()=>record(r.code)));
  const summaryLine=el('div',meta()||'作品资料待补充','literal')
  const identity=block(el('h2',info.title||card,'literal'),summaryLine,
   el('small',[source?.email,submitted?.details.reference,card].filter(Boolean).join(' · '),'literal'));
  if(admin)identity.append(artworkCategory({
   f,active:()=>turn===seq&&identity.isConnected,
   load:async()=> (await pages(p_offset=>rpc('qs_folders',{p_query:'',p_offset}),24,seq)).filter(x=>!inFolderBin(x)),
   save:args=>rpc('qs_set_artwork_series',args),
   updated:()=>{
    r.rev=f.rev;r.data.series=info.series
    summaryLine.textContent=meta()||'作品资料待补充'
    completeness.replaceChildren(...checklist(info).childNodes)
    hint.textContent='已保存文件夹分类 · Folder categories saved'
   }
  }))
  const header=block(identity,add);header.className='review-head';
  grid.className='review-grid';
  const tools=row(el('strong','核对素材 · Review media'),el('small',r.files.length+' / '+files.length+' 已通过 · '+r.files.length+' / '+files.length+' approved'));
  tools.classList.add('review-tools');
  if(files.length>1){
   const many=btn('网格 · Grid',()=>layout(false)),one=btn('大图 · Large',()=>layout(true));
   function layout(large){
    grid.classList.toggle('large',large);
    many.setAttribute('aria-pressed',String(!large));one.setAttribute('aria-pressed',String(large));
   }
   layout(false);tools.append(many,one);
  }else grid.classList.add('large');
  const gallery=block(tools,grid);
  actions.className='review-panel';
  const completeness=checklist(info);actions.append(completeness);
  if(interviewStatus(f))actions.append(btn('访谈录音与审核 · Interview and review',()=>edit(f)));
  const description=submitted?.details.context||info.description;
  if(description)actions.append(el('strong','作品说明 · Description'),el('p',description,'literal'));
  actions.append(el('strong','素材审核 · Media review'),hint,
   el('small','核对预览后再选。通过仅供内部使用。 · Review the previews before selecting. Approval is private.'),count,pickReady,unpick,approve,
   field('给摄影师的补拍要求 · Reshoot instructions for photographer',reason),reshoot,
   el('strong','作品资料 · Work details'),btn('编辑作品资料 · Edit details',()=>edit(f)),
   btn('证书与历史佐证 · Supporting evidence',()=>proofs(f)),
   el('strong','内部入库 · Registration'),
   el('small',r.visibility==='trash'?'已删除 · In trash':r.visibility==='withdrawn'?'已撤销入库 · Awaiting review':r.code?'已入库 · Registered':r.files.length?'入库包含所有已通过素材，不会公开。 · All approved media stay private on registration.':'请先通过至少一张照片。 · Approve at least one photo first.'),confirm);
  if(admin&&r.visibility==='active')actions.append(btn('撤销入库 · Undo registration',()=>change('undo')))
  if(admin&&r.removed?.length){
   const trash=el('details',null,'archive-bin')
   trash.append(el('summary','素材回收站 / Deleted media ('+r.removed.length+')'))
   for(const path of r.removed)trash.append(el('small',path,'literal'),btn('恢复素材 · Restore media',()=>change('restore_media',{path})))
   gallery.append(trash)
  }
  const body=block(gallery,actions);body.className='review-body';
  show(back,header,body);
  root.scrollIntoView({block:'start'});
  const addCover=admin?coverControls(client,card,grid):null
  for(const x of files){
   const tile=el('article',null,'album'),frame=fileFrame(x),check=el('input');
   check.type='checkbox';check.disabled=true;
   const accepted=x.status==='accepted'&&x.flag!=='reshoot',pending=x.status==='pending'&&x.flag!=='reshoot';
   check.checked=accepted;
   if(pending){
    picked.set(x,check);updateCount();
    const ready=new MutationObserver(()=>{if(frame.dataset.ready){check.disabled=false;pickReady.disabled=false;ready.disconnect()}});
    ready.observe(frame,{attributes:true});
   }
   check.onchange=()=>{check.checked?selected.add(x):selected.delete(x);updateCount()};
   const label=field(accepted?'已通过 · Approved':pending?'选用 · Select':x.flag==='reshoot'||x.status==='returned'?'待补拍 · Reshoot':'待核对 · Check in Media',check);
   label.prepend(el('strong',shotLabel(x.shot)));
   const name=el('small',photoName(x),'literal');
   tile.append(frame,label,name);addCover?.(tile,x);
   if(admin){
    const remove=btn('删除素材 · Delete media',()=>change('remove_media',x))
    remove.classList.add('archive-danger');remove.setAttribute('aria-label',remove.textContent+' '+photoName(x))
    tile.append(remove)
   }
   if(x.credit||x.note)tile.append(el('small',[x.credit,x.note].filter(Boolean).join(' · '),'literal'));
   grid.append(tile);
  }
  if(!files.length)grid.append(el('p','暂无照片，请点击上方按钮添加素材。 · No photos yet. Add media above.','review-empty'));
  current={card,source};
 }
 let current;
 const home=()=>{if(admin)return dashboard().catch(fail);if(photo)photographer();else collector()};
 return {home,refreshUploads:()=>refreshUploads?.(),loose:()=>loose().catch(fail),open:(card,src)=>open(card,src).catch(fail),
  saved:f=>open(f.card,current?.card===f.card?current.source:f.source,'作品资料已保存。请核对后入库或关联已有编号。').catch(fail),
  registered:()=>current&&open(current.card,current.source,'已保存至内部台账。').catch(fail),
  buyerChanged:()=>!!collection?.changed(),buyerBusy:()=>!!collection?.busy(),
  destroy(){collection?.destroy();moveDialog?.close();batch.destroy();clean();root.oninput=null;root.inert=false;delete root.dataset.unsaved;root.replaceChildren()}};
}
