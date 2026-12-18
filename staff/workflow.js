import {storyDesk} from './story-panel.mjs'
import {interviewStatus} from './baker-interview.mjs'
import {ownDraft,moveDraft,trashed,displayTitle} from './draft-trash.mjs'
import {proofBook,proofLibrary} from './work-proof.mjs'
import {basics,fields,coverage,scan,summarize} from './progress.mjs';
import {abbreviations,memo,loadNumbers,matchesFolder} from './archive-id.mjs';
import {picker} from './selection.mjs';
import {classify,controls,initial,arrange,caption} from './organize.mjs';
// Role-specific private workflows. All writes still use the registry's permission checks.
export function workspace({client,root,role,user,views,hash,proofs,edit,register,media,record,details}){
 const sort=initial(),batch=picker(client,()=>dashboard().catch(fail));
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
 function collector(){
  clear();
  const message=block(el('h3','暂无已分享作品'),el('p','本页仅为藏家预留。作品与证书查阅功能将在后续开放。'));
  message.className='collector-empty';
  show(heading('My collection · 我的收藏','QIULI SI   /   PRIVATE COLLECTION'),message);
 }
 const photoName=f=>f.label||f.original_name||f.path.split('/').pop();
 async function storedImage(f,container,seq){
  const b=client.storage.from(f.bucket||'archive-private');
  const {data,error}=await b.download(f.path);
  if(turn!==seq||!container.isConnected)return;
  if(error||!data||await hash(data)!==f.path.split('/').pop().split('.')[0])throw Error('文件校验失败');
  if(turn!==seq||!container.isConnected)return;
  const img=el(/\.(mov|mp4|webm)$/i.test(f.path)?'video':'img');
  img.alt=photoName(f);if(img.tagName==='VIDEO')img.controls=true;
  img.onerror=()=>container.replaceChildren(el('small','无法预览 · 请在摄影档案核对原件'));
  img.onload=img.onloadeddata=()=>{container.dataset.ready='yes'};
  img.src=url(data);container.replaceChildren(img);
  if(img.tagName==='IMG')img.onclick=()=>{
   const d=el('dialog',null,'flow-full'),big=img.cloneNode();d.append(btn('Close · 关闭',()=>d.close()),big,el('p',photoName(f)));
   d.onclose=()=>d.remove();root.append(d);d.showModal();
  };
 }
 function fileFrame(f){
  const frame=el('div','载入中…','photo-frame'),seq=turn;
  const watch=new IntersectionObserver(entries=>{
   if(seq!==turn){watch.disconnect();return}
   if(!entries.some(e=>e.isIntersecting))return;
   watch.disconnect();storedImage(f,frame,seq).catch(e=>frame.textContent=e.message);
  });watch.observe(frame);return frame;
 }
 function photographer(){
  const seq=clear();
  const form=el('form',null,'shoot-form'),title=input('例如《天坑》或拍摄批次'),ref=input('作品 ID / 临时编号，可留空',120),credit=input('摄影师或工作室',120),notes=el('textarea');
  notes.maxLength=1800;notes.placeholder='拍摄日期、作品状况或需要管理员核对的地方';notes.rows=3;
  credit.value='';title.required=credit.required=true;
  const picker=el('input');picker.type='file';picker.multiple=true;picker.accept='.jpg,.jpeg,.webp,.png,.tif,.tiff';
  const drop=field('选择照片或拖入此处 · Add photos',picker);drop.className='shoot-drop';
  drop.append(el('small','JPG / PNG / WebP / TIFF · 每张最多 50 MB'));
  const tray=el('div',null,'shoot-tray'),report=el('p','','flow-status'),send=el('button','提交给管理员 · Submit photos','primary'),history=el('div',null,'flow-history');
  const discard=btn('放弃本次填写 · Discard',async()=>{
   if(busy)return
   if(draft){
    if(!await changeDraft(draft))return
   }else if(!confirm('放弃本次填写和未上传照片？ Discard unsaved changes?'))return
   if(turn!==seq)return
   staged=[];draft=null;photographer()
  })
  discard.classList.add('trash-draft')
  const draw=()=>{
   discard.textContent=draft?'删除草稿 · Delete draft':'放弃本次填写 · Discard'
   root.dataset.unsaved=String(!!(staged.length||title.value||credit.value||ref.value||notes.value));tray.replaceChildren();
   staged.forEach((item,i)=>{
    const line=el('article',null,'shoot-line'),img=el('img');img.alt='待上传';img.src=item.url;
    const name=input('图片名称',230),angle=option([['','选择角度'],...shots],item.shot);
    name.value=item.name;name.required=angle.required=true;
    name.oninput=()=>item.name=name.value;angle.onchange=()=>item.shot=angle.value;
    line.append(img,field('图片名称 · Name',name),field('角度 · View',angle),btn('移除',()=>{URL.revokeObjectURL(item.url);staged.splice(i,1);draw()}));tray.append(line);
   });
   send.disabled=!staged.length&&!draft?.files.length;
  };
  function add(files){
   let invalid=0;
   for(const file of files){
    if(!file.size||file.size>50000000||!/[.](jpe?g|webp|png|tiff?)$/i.test(file.name)){invalid++;continue}
    const guessed=shots.find(([key,label])=>file.name.toLowerCase().includes(key)||file.name.includes(label.split(' · ').pop()))?.[0]||'';
    staged.push({file,url:url(file),name:file.name,shot:guessed});
   }
   report.textContent=invalid?invalid+' 张格式或大小不符合要求。':'';draw();
  }
  picker.onchange=()=>{add([...picker.files]);picker.value=''};
  drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])};
  const saved=block(),meta=block(field('作品名称 / 批次 · Title',title),field('作品编号 · Reference',ref),field('摄影署名 · Credit',credit));meta.className='shoot-meta';
  form.append(meta,drop,saved,tray,field('给管理员的备注 · Notes',notes),report,row(send,discard));
  function savedFiles(){
   saved.replaceChildren(...(draft?.files||[]).map(f=>el('p','已上传 · '+photoName(f)+' · '+shotLabel(f.shot))));
   draw();
  }
  form.onsubmit=async e=>{
   e.preventDefault();
   if(!title.value.trim()||!credit.value.trim()||staged.some(x=>!x.name.trim())){report.textContent='请填写作品名称、摄影署名和每张照片的名称。';return}
   try{await wait(async()=>{
    const data={...draft?.details,title:title.value.trim(),reference:ref.value.trim(),credit:credit.value.trim(),context:notes.value.trim()};
    if(trashed(data))throw Error('请换用其他标题 · Reserved draft prefix')
    draft=await inbox({p_action:'save',p_id:draft?.id||null,p_rev:draft?.rev||0,p_data:data});
    if(turn!==seq)return;
    const total=staged.length;
    while(staged.length){
     const item=staged[0],file=item.file;
     report.textContent='正在上传 '+(total-staged.length+1)+' / '+total;
     const path=['intake',user.id,draft.id,await hash(file)+'.'+file.name.split('.').pop().toLowerCase()].join('/');
     if(turn!==seq)return;
     const {error}=await client.storage.from('archive-private').upload(path,file,{upsert:false,metadata:{original_name:item.name.trim(),source_filename:file.name,shot:item.shot,credit:data.credit,card:'My uploads'}});
     if(turn!==seq)return;
     if(error&&String(error.statusCode)!=='409')throw Error('上传未完成，请重试。已成功的照片会保留。');
     draft=await inbox({p_action:'get',p_id:draft.id});
     if(turn!==seq)return;
     if(trashed(draft)||draft.card){draft=null;throw Error('草稿状态已变，请刷新。')}
     if(!draft.files.some(f=>f.path===path))throw Error('尚未确认文件入库，请重试。');
     staged.shift();savedFiles();
     if(error)throw Error('相同照片已经保存，本次未重复添加。请核对列表后再次提交。');
    }
    if(!draft.files.some(f=>f.bucket==='archive-private'))throw Error('请先选择照片。');
    const result=await inbox({p_action:'submit',p_id:draft.id,p_rev:draft.rev});
    if(turn!==seq)return;
    draft=null;photographer();status.textContent='已送审 · '+result.details.title+' · '+result.files.length+' 份素材。无需再次上传。';root.scrollIntoView({block:'start'});
   })}catch(err){report.textContent=err.message;savedFiles()}
  };
  show(storyDesk(client,user.id),heading('摄影上传 · Photo upload','每次只提交一件作品。正面、背面、签名和细节照可一起上传。'),form,el('h3','我的拍摄记录 · My uploads'),history);draw();
  async function changeDraft(item){
   if(busy)return false
   return wait(async()=>moveDraft(inbox,item,user.id,()=>seq===turn))
  }
  let trash=false
  async function refreshHistory(){
   const items=await pages(p_offset=>inbox({p_offset}),30,seq)
   if(turn!==seq)return
   const bin=items.filter(x=>trashed(x)&&ownDraft(x,user.id))
   history.replaceChildren(btn(trash?'← 我的拍摄记录 · My uploads':'回收站（'+bin.length+'） · Trash ('+bin.length+')',async()=>{trash=!trash;await refreshHistory()}))
   const shown=trash?bin:items.filter(x=>!trashed(x))
   if(!shown.length)history.append(el('p',trash?'回收站为空 · Trash is empty':'还没有上传记录。'))
   for(const item of shown){
    const b=row(el('strong',displayTitle(item),'literal'),el('small',item.card?'已提交 · Submitted':trash?'回收站 · Trash':'未提交 · Draft'))
    if(ownDraft(item,user.id)){
     if(!trash)b.append(btn('继续上传 · Resume',async()=>{
      if(staged.length||title.value||credit.value||ref.value||notes.value||draft)return fail(Error('请先完成当前拍摄批次。'))
      const d=await inbox({p_action:'get',p_id:item.id});if(seq!==turn)return
      if(!ownDraft(d,user.id)||trashed(d))return refreshHistory()
      draft=d;title.value=d.details.title;credit.value=d.details.credit||'';ref.value=d.details.reference||'';notes.value=d.details.context||'';savedFiles();form.scrollIntoView()
     }))
     const move=btn(trash?'恢复 · Restore':'删除 · Delete',async()=>{
      if(item.id===draft?.id){discard.click();return}
      if(await changeDraft(item)&&turn===seq)await refreshHistory()
     })
     if(!trash)move.classList.add('trash-draft')
     b.append(move)
    }
    history.append(b)
   }
  }
  refreshHistory().catch(fail)
  root.oninput=()=>{root.dataset.unsaved=String(!!(title.value||credit.value||staged.length||ref.value||notes.value))};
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
  const byCard=new Map(items.filter(x=>x.card).map(x=>[x.card,x]));
  const [,indexed]=await Promise.all([classify(folders),loadNumbers(client,folders).catch(()=>false)]);if(seq!==turn)return;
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
    const card=el('article',null,'album'),cover=f.info.coverPath?fileFrame({path:f.info.coverPath,label:f.info.title}):el('div',f.total?'摄影 · '+f.total:'待补素材','photo-frame');
    if(!f.info.coverPath&&+f.total){
     const io=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      io.disconnect();
      if(!cover.isConnected||turn!==seq)return;
      rpc('qs_folder_images',{p_card:f.card,p_query:'',p_status:'',p_offset:0}).then(fs=>{
       const first=fs.find(x=>x.status!=='returned'&&x.flag!=='reshoot');
       if(first&&cover.isConnected&&seq===turn)cover.replaceWith(fileFrame(first));
      }).catch(()=>{});
     });io.observe(cover);
    }
    const title=el('strong',f.info.title||f.card);
    card.append(cover,el('small',memo(f),'literal'),title,el('small',caption(f)),el('small',[f.info.series,f.source?.email||f.card].filter(Boolean).join(' · ')),row(el('span',f.accepted+' / '+f.total+' 已通过'),btn('核对 →',()=>open(f.card,f.source))));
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
  const seq=clear();status.textContent='载入照片…';
  const [r,files,submitted]=await Promise.all([rpc('qs_registration',{p_card:card,p_action:'inspect',p_input:{}}),images(card,seq),source?.id?inbox({p_action:'get',p_id:source.id}):null]);
  if(seq!==turn)return;
  status.textContent='';
  const {statements,...info}=r.data,f={card,rev:r.rev,info},selected=new Set();
  await loadNumbers(client,[f]);if(seq!==turn)return;
  const meta=[memo(f),info.titleEn,info.year,info.medium,info.specs,info.height&&info.width?info.height+' × '+info.width+' '+info.unit:''].filter(Boolean).join(' · ');
  const grid=el('div',null,'flow-grid'),actions=row(),hint=el('p',message,'flow-status');
  const approve=btn('通过所选并补资料 · Approve and edit',()=>wait(async()=>{
   let count=0;
   try{
    for(const x of selected){
     if(seq!==turn)return;
     await rpc('qs_edit_photo',{p_path:x.path,p_card:card,p_previous:x.revision,p_shot:x.shot||'other',p_status:'accepted',p_label:x.label||'',p_credit:x.credit||'',p_note:x.note||'',p_flag:x.flag||'none'});count++;
    }
   }catch(e){if(seq===turn)await open(card,source,'已通过 '+count+' 张，其余请重新核对。');return}
   if(seq!==turn)return;
   await open(card,source,'已通过 '+count+' 张。保存资料后可确认入库。');
   if(turn===seq+1)edit(f);
  }),true);approve.disabled=true;
  const confirm=btn(r.code?'更新入库版本 · Update registration': '确认入库 / 关联已有作品 · Register or link work',()=>register(card),!!r.files.length);
  confirm.disabled=!r.files.length;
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
  if(r.code)back.append(btn(r.code+' ↗',()=>record(r.code)));
  const identity=block(el('h2',info.title||card,'literal'),el('div',meta||'作品资料待补充','literal'),
   el('small',[source?.email,submitted?.details.reference,card].filter(Boolean).join(' · '),'literal'));
  const header=block(identity,add);header.className='review-head';
  grid.className='review-grid';
  const tools=row(el('strong','核对照片 · Review media'),el('small',r.files.length+' / '+files.length+' 已通过 · '+r.files.length+' / '+files.length+' approved'));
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
  actions.append(checklist(info));
  if(interviewStatus(f))actions.append(btn('访谈录音与审核 · Interview and review',()=>edit(f)));
  const description=submitted?.details.context||info.description;
  if(description)actions.append(el('strong','作品说明 · Description'),el('p',description,'literal'));
  actions.append(el('strong','照片审核 · Photo review'),hint,
   el('small','点击放大，勾选属于这件作品的照片。 · Enlarge and select photos of this work.'),approve,
   el('strong','作品资料 · Work details'),btn('编辑作品资料 · Edit details',()=>edit(f)),
   btn('证书与历史佐证 · Supporting evidence',()=>proofs(f)),
   el('strong','内部入库 · Registration'),
   el('small',r.code?'已入库 · Registered':r.files.length?'入库包含所有已通过素材，不会公开。 · All approved media stay private on registration.':'请先通过至少一张照片。 · Approve at least one photo first.'),confirm);
  const body=block(gallery,actions);body.className='review-body';
  show(back,header,body);
  root.scrollIntoView({block:'start'});
  for(const x of files){
   const tile=el('article',null,'album'),frame=fileFrame(x),check=el('input');
   check.type='checkbox';check.disabled=true;
   const accepted=x.status==='accepted'&&x.flag!=='reshoot',pending=x.status==='pending'&&x.flag!=='reshoot';
   check.checked=accepted;
   if(pending){
    const ready=new MutationObserver(()=>{if(frame.dataset.ready){check.disabled=false;ready.disconnect()}});
    ready.observe(frame,{attributes:true});
   }
   check.onchange=()=>{check.checked?selected.add(x):selected.delete(x);approve.disabled=!selected.size;approve.textContent='通过所选并补资料 ('+selected.size+') · Approve and edit ('+selected.size+')'};
   const label=field(accepted?'已通过 · Approved':pending?'选用 · Select':'待核对 · Check in Media',check);
   label.prepend(el('strong',shotLabel(x.shot)));
   const name=el('small',photoName(x),'literal');
   tile.append(frame,label,name);
   if(x.credit||x.note)tile.append(el('small',[x.credit,x.note].filter(Boolean).join(' · '),'literal'));
   grid.append(tile);
  }
  if(!files.length)grid.append(el('p','暂无照片，请点击上方按钮添加素材。 · No photos yet. Add media above.','review-empty'));
  current={card,source};
 }
 let current;
 const home=()=>{if(admin)return dashboard().catch(fail);if(photo)photographer();else collector()};
 return {home,loose:()=>loose().catch(fail),open:(card,src)=>open(card,src).catch(fail),
  saved:f=>open(f.card,current?.source,'作品资料已保存。请核对后入库或关联已有编号。').catch(fail),
  registered:()=>current&&open(current.card,current.source,'已保存至内部台账。').catch(fail),
  destroy(){batch.destroy();clean();root.oninput=null;root.inert=false;delete root.dataset.unsaved;root.replaceChildren()}};
}
