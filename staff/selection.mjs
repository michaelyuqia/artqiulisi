import {memo,abbreviations} from './archive-id.mjs';
export const sizes={small:'小于 1 m',middle:'1–3 m',large:'大于 3 m',unknown:'尺寸待核'};
export const seriesOf=i=>[...new Set((i.series||'').split(/[，,、;；]/).map(s=>s.trim()).filter(Boolean))];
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
const node=(tag,text='')=>{const x=document.createElement(tag);x.textContent=text;return x};
const btn=(text,fn)=>{const b=node('button',text);b.type='button';b.className='ghost';b.onclick=fn;return b};
function select(items){
 const x=node('select');for(const [key,value] of Object.entries(items))x.add(new Option(value,key));return x;
}
export function picker(client,reload){
 const chosen=new Map(),cards=new Map();
 let creating=false,active=false,all=[],matches=[],bar,dialog,saving=false,closed=false,message='';
 function refresh(){
  if(!bar)return;
  bar.replaceChildren();bar.className='pickbar'+(active?' picking':'');
  if(!active)bar.append(btn('✓ 选择作品 · Select',()=>{creating=false;active=true;message='';refresh()}),btn('＋ 新建系列文件夹 · New series folder',()=>{creating=true;active=true;message='';refresh()}),node('span',message));
  else{
   const edit=btn(creating?'命名文件夹 · Name folder':'批量分类',review);edit.disabled=!chosen.size;
   bar.append(node('strong','已选 '+chosen.size+' 件'),btn('全选筛选结果 ('+matches.length+')',()=>{for(const f of matches)if(!chosen.has(f.card))chosen.set(f.card,f);refresh()}),edit,
    btn('清空',()=>{chosen.clear();refresh()}),btn('完成',()=>{active=false;chosen.clear();refresh()}));
  }
  for(const [el,f] of cards){
   el.classList.toggle('selecting',active);el.classList.toggle('picked',chosen.has(f.card));
   if(active){el.setAttribute('aria-pressed',String(chosen.has(f.card)));el.tabIndex=0;el.setAttribute('role','button')}
   else{el.removeAttribute('aria-pressed');el.removeAttribute('role');if(el.tagName!=='BUTTON')el.removeAttribute('tabindex')}
  }
 }
 function review(){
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
  if(creating){tags.placeholder='系列名称 · Series name';choices.hidden=true;year.parentElement.hidden=true;size.parentElement.hidden=true}
  const close=btn('取消',()=>d.close());
  const plan=btn('预览修改 →',()=>{
   status.textContent='';preview.replaceChildren();
   if(creating&&seriesOf({series:tags.value}).length!==1){status.textContent='请输入一个系列名称 · Enter one series name';return}
   if(year.value&&!/^(19|20)\d\d$/.test(year.value)){status.textContent='请输入 4 位年份。';return}
   const updates=[];
   try{
    for(const f of chosen.values()){
     const info=applyChanges(f.info,{op:op.value,tags:seriesOf({series:tags.value}),year:year.value,size:size.value});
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
  d.append(node('h2',creating?'新建系列文件夹 · New series folder':'批量分类 · '+chosen.size+' 件'),controls,preview,status,plan,close);document.body.append(d);d.showModal();
 }
 return {begin(host,folders,filtered){bar=host;all=folders;matches=filtered;cards.clear();refresh()},
  bind(el,f){cards.set(el,f);const toggle=e=>{if(!active)return;e.preventDefault();e.stopImmediatePropagation();if(!chosen.delete(f.card))chosen.set(f.card,f);refresh()};
   el.addEventListener('click',toggle,true);el.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key))toggle(e)},true);refresh()},
  get active(){return active},destroy(){closed=true;chosen.clear();cards.clear();dialog?.close();bar?.replaceChildren()}};
}
