import {memo,abbreviations} from './archive-id.mjs';
export const sizes={small:'小于 1 m',middle:'1–3 m',large:'大于 3 m',unknown:'尺寸待核'};
export const seriesOf=i=>[...new Set((i.series||'').split(/[，,、;；\n]/).map(s=>s.trim()).filter(Boolean))];
export function applyChanges(info,{op,tags,year,size}){
 const {coverPath,coverTurns,...next}=info;
 const original=seriesOf(info);
 if(!next.unit&&!next.height&&!next.width&&!next.depth)next.unit='cm';
 if(op==='clear')next.series='';
 else if(tags.length)next.series=(op==='remove'?original.filter(x=>!tags.includes(x)):op==='set'?tags:[...new Set([...original,...tags])]).join('、');
 if(next.series?.length>120&&next.series!==info.series)throw Error('系列名称合计超过 120 字，请缩短。');
 if(year)next.year=year;
 if(size)next.sizeGroup=size==='auto'?'':size;
 return next;
}
// The series catalogue is derived from memberships. Never create placeholder artwork.
export function organizeSeries(info,source,names,member){
 const original=seriesOf(info);
 if(!source&&!member)return info;
 if(source&&!member&&!original.includes(source))return info;
 const next=original.flatMap(name=>name===source?(member?names:[]):[name]);
 if(member&&!original.includes(source))next.push(...names);
 const tags=[...new Set(next)];
 if(tags.join('、')===original.join('、'))return info;
 return applyChanges(info,{op:tags.length?'set':'clear',tags});
}
const node=(tag,text='')=>{const x=document.createElement(tag);x.textContent=text;return x};
const btn=(text,fn)=>{const b=node('button',text);b.type='button';b.className='ghost';b.onclick=fn;return b};
function select(items){
 const x=node('select');for(const [key,value] of Object.entries(items))x.add(new Option(value,key));return x;
}
export function picker(client,reload,onMove){
 const chosen=new Map(),cards=new Map();
 let creating=false,active=false,all=[],matches=[],bar,dialog,saving=false,closed=false,message='';
 function refresh(){
  if(!bar)return;
  bar.replaceChildren();bar.className='pickbar'+(active?' picking':'');
  if(!active)bar.append(btn('✓ 选择作品 · Select',()=>{creating=false;active=true;message='';refresh()}),btn('＋ 新建系列文件夹 · New series folder',()=>{creating=true;active=true;message='';refresh()}),btn('管理系列 · Manage series',()=>{creating=false;review(true)}),node('span',message));
  else{
   const edit=btn(creating?'命名文件夹 · Name folder':'批量修改系列 · Edit series',()=>review());edit.disabled=!chosen.size;
   const remove=btn('批量删除 · Delete selected',()=>onMove([...chosen.values()]))
   remove.className='archive-danger';remove.disabled=!chosen.size;

   bar.append(node('strong','已选 '+chosen.size+' 件'),btn('全选筛选结果 ('+matches.length+')',()=>{for(const f of matches)if(!chosen.has(f.card))chosen.set(f.card,f);refresh()}),edit,...(onMove&&!creating?[remove]:[]),
    btn('清空',()=>{chosen.clear();refresh()}),btn('完成',()=>{active=false;chosen.clear();refresh()}));
  }
  for(const [el,f] of cards){
   el.classList.toggle('selecting',active);el.classList.toggle('picked',chosen.has(f.card));
   for(const action of el.querySelectorAll('.card-actions'))action.hidden=active;
   if(active){el.setAttribute('aria-pressed',String(chosen.has(f.card)));el.tabIndex=0;el.setAttribute('role','button')}
   else{el.removeAttribute('aria-pressed');el.removeAttribute('role');if(el.tagName!=='BUTTON')el.removeAttribute('tabindex')}
  }
 }
 function review(manage=false){
  const d=dialog=node('dialog');d.className='pick-dialog';
  const op=select({add:'添加系列',set:'替换系列',remove:'移出系列',clear:'清空系列'}),tags=node('input'),year=node('input'),size=select({'':'尺寸分组保持不变',auto:'恢复按实测自动分组',...sizes});
  if(creating)op.disabled=true;
  const choices=node('div'),preview=node('div'),status=node('p'),controls=node('section');
  status.setAttribute('role','status');choices.className='flow-row';
  tags.placeholder='输入系列，多个用顿号分开';year.placeholder='创作年份，留空保持不变';year.inputMode='numeric';year.maxLength=4;
  const field=(text,input)=>{const l=node('label',text);l.append(input);return l};
  for(const name of new Set(all.flatMap(f=>seriesOf(f.info)))){
   const b=btn(name,()=>{const set=new Set(seriesOf({series:tags.value}));if(!set.delete(name))set.add(name);tags.value=[...set].join('、');tags.oninput()});
   b.dataset.name=name;choices.append(b);
  }
  const memoHint=node('small');memoHint.className='literal';
  tags.oninput=()=>{memoHint.textContent=abbreviations(tags.value).join(' / ');for(const b of choices.children)b.setAttribute('aria-pressed',String(seriesOf({series:tags.value}).includes(b.dataset.name)))};
  op.onchange=()=>tags.disabled=choices.inert=op.value==='clear';
  controls.append(field('系列 · Series',op),tags,memoHint,choices,field('年份 · Year',year),field('尺寸分类 · Size',size),node('small','分类不改变实测尺寸。仅修改内部档案，已入库版本需另行确认。'));
  if(creating){tags.placeholder='可同时新建多个，用顿号分开';year.parentElement.hidden=true;size.parentElement.hidden=true}
  const source=node('select'),members=new Set(),names=[...new Set(all.flatMap(f=>seriesOf(f.info)))].sort((a,b)=>a.localeCompare(b,'zh'));
  const warning=node('p');
  if(manage){
   source.add(new Option('＋ 新建一个或多个系列',''));
   for(const name of names)source.add(new Option(name+' · '+all.filter(f=>seriesOf(f.info).includes(name)).length,name));
   const search=node('input'),grid=node('div'),count=node('strong'),actions=node('div');
   search.type='search';search.placeholder='搜索作品、档案号或系列';
   grid.style.cssText='max-height:34vh;overflow:auto;display:grid;gap:4px';
   const label=f=>[f.archive?.number,f.info.title,f.card,f.info.series].filter(Boolean).join(' · ');
   const visible=()=>all.filter(f=>label(f).toLowerCase().includes(search.value.trim().toLowerCase()));
   function render(){
    grid.replaceChildren();
    for(const f of visible()){
     const b=btn(label(f),()=>{
      if(!members.delete(f.card))members.add(f.card);
      b.setAttribute('aria-pressed',String(members.has(f.card)));summary();
     });
     b.classList.add('literal');b.style.textAlign='left';b.setAttribute('aria-pressed',String(members.has(f.card)));grid.append(b);
    }
    summary();
   }
   function summary(){count.textContent='已选 '+members.size+' 件 · 当前显示 '+grid.childElementCount+' 件'}
   search.oninput=render;
   actions.append(btn('选中搜索结果',()=>{for(const f of visible())members.add(f.card);render()}),btn('移出搜索结果',()=>{for(const f of visible())members.delete(f.card);render()}));
   source.onchange=()=>{
    tags.value=source.value;search.value='';members.clear();
    for(const f of all)if(seriesOf(f.info).includes(source.value))members.add(f.card);
    render();status.textContent='';
   };
   controls.replaceChildren(field('选择系列 · 全部档案',source),field('系列名称 · 可直接改名',tags),
    node('small','多个名称用顿号分开，勾选的作品会加入这些系列。改为已有名称会合并。取消选中只移出当前系列，空系列自动消失。'),
    search,actions,count,grid,node('small','仅调整内部分类，保留其他系列、档案号和作品文件。'));
   source.onchange();
  }
  const close=btn('取消',()=>d.close());
  const plan=btn('预览修改 →',()=>{
   status.textContent='';preview.replaceChildren();
   const targets=seriesOf({series:tags.value});
   if((creating||manage)&&!targets.length){status.textContent='请输入系列名称';return}
   if(manage&&!source.value&&!members.size){status.textContent='请至少选择一件作品。';return}
   if(manage){
    const merged=targets.filter(x=>x!==source.value&&names.includes(x));
    warning.textContent=!members.size?'将移出该系列的全部作品，系列将不再显示。':merged.length?'将合并到已有系列：'+merged.join('、'):'';
    preview.append(warning);
   }
   if(year.value&&!/^(19|20)\d\d$/.test(year.value)){status.textContent='请输入 4 位年份。';return}
   const updates=[];
   try{
    for(const f of manage?all:chosen.values()){
     const info=manage?organizeSeries(f.info,source.value,targets,members.has(f.card)):applyChanges(f.info,{op:op.value,tags:seriesOf({series:tags.value}),year:year.value,size:size.value});
     const changes=[];
     for(const [k,label] of [['series','系列'],['year','年份'],['sizeGroup','尺寸分组']]){
      const show=v=>k==='sizeGroup'?sizes[v]||'自动':v||'未填';
      if((info[k]||'')!==(f.info[k]||''))changes.push(label+'　'+show(f.info[k])+' → '+show(info[k]));
     }
     if(changes.length){updates.push({f,info});preview.append(node('strong',[f.info.title,memo({...f,info}),f.card].filter(Boolean).join(' · ')),node('p',changes.join('\n')))}
    }
   }catch(err){preview.replaceChildren();status.textContent=err.message;return}
   if(!updates.length){status.textContent='没有需要更改的内容。';return}
   controls.hidden=plan.hidden=true;
   const back=btn('← 修改',()=>{controls.hidden=plan.hidden=false;preview.replaceChildren()});
   const save=btn('确认更新 '+updates.length+' 件',async()=>{
    if(saving)return;
    saving=true;back.disabled=close.disabled=save.disabled=true;
    let count=0;const failed=[];
    for(const {f,info} of updates){
     if(closed)return;
     status.textContent='保存中 '+(count+failed.length+1)+' / '+updates.length;
     try{
      const {error}=await client.rpc('qs_save_folder',{p_card:f.card,p_rev:f.rev,p_info:info});
      if(error)throw error;
      count++;
     }catch{failed.push(f.card)}
    }
    saving=false;chosen.clear();active=false;
    message='已更新 '+count+' 件。'+(failed.length?'以下未保存，请重新核对版本或资料 '+failed.join('、'):'');
    status.textContent=message;preview.replaceChildren();close.disabled=false;close.textContent='返回档案';close.onclick=()=>{d.close();reload()};
    d.oncancel=e=>{e.preventDefault();close.click()};
    if(!failed.length)close.click();
   });
   preview.append(back,save);
  });
  d.oncancel=e=>{if(saving)e.preventDefault()};d.onclose=()=>d.remove();
  d.append(node('h2',manage?'管理系列 · Manage series':creating?'新建系列文件夹 · New series folder':'批量修改系列 · '+chosen.size+' 件'),controls,preview,status,plan,close);document.body.append(d);d.showModal();
 }
 return {reset(){active=creating=false;chosen.clear();cards.clear();message=''},begin(host,folders,filtered){bar=host;all=folders;
   const current=new Map(all.map(f=>[f.card,f.rev]));
   for(const [key,f] of chosen)if(current.get(key)!==f.rev)chosen.delete(key);
   matches=filtered;cards.clear();refresh()},
  bind(el,f){cards.set(el,f);const toggle=e=>{if(!active)return;e.preventDefault();e.stopImmediatePropagation();if(!chosen.delete(f.card))chosen.set(f.card,f);refresh()};
   el.addEventListener('click',toggle,true);el.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key))toggle(e)},true);refresh()},
  get active(){return active},destroy(){closed=true;chosen.clear();cards.clear();dialog?.close();bar?.replaceChildren()}};
}
