import {seriesOf,sizes} from './selection.mjs';
import index from './year-index.mjs';
const normalize=s=>String(s||'').normalize('NFKC').replace(/[《》\s]/g,'');
const units={mm:.1,cm:1,m:100,in:2.54,'米':100,'毫米':.1,'厘米':1,'公分':1,'英寸':2.54};
export function longest(info){
 const h=Number(info.height),w=Number(info.width),d=Number(info.depth||0);
 if(h>0&&w>0&&units[info.unit])return Math.max(h,w,d||0)*units[info.unit];
 const specs=normalize(info.specs).toLowerCase();
 const match=specs.match(/^(\d+(?:\.\d+)?)(mm|cm|m|in|米|毫米|厘米|公分|英寸)?[×x*✕](\d+(?:\.\d+)?)(mm|cm|m|in|米|毫米|厘米|公分|英寸)?(?:[×x*✕](\d+(?:\.\d+)?)(mm|cm|m|in|米|毫米|厘米|公分|英寸)?)?$/);
 if(!match)return null;
 const unit=match[6]||match[4]||match[2]||info.unit;
 const lengths=[1,3,5].filter(i=>match[i]).map(i=>Number(match[i])*units[match[i+1]||unit]);
 return lengths.every(n=>n>0)?Math.max(...lengths):null;
}
export const sizeGroup=n=>!n?'unknown':n<100?'small':n<=300?'middle':'large';
const cache=new Map();
export async function reference(card,title){
 let key=normalize(card).toUpperCase().replace(/^(LIST|BH)-0*(\d+)$/,(_,p,n)=>p+'-'+n.padStart(2,'0'));
 if(!/^(CAT|ORI|LIST|BH)-\d+$/.test(key))return;
 key+='|'+normalize(title);
 if(!cache.has(key)){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  const digest=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  cache.set(key,index[digest]);
 }
 return cache.get(key);
}
export async function classify(folders){
 await Promise.all(folders.map(async f=>{
  const i=f.info,n=longest(i),ref=await reference(f.card,i.title);
  const actual=normalize(i.year).match(/^(\d{4})年?$/)?.[1];
  const candidate=!normalize(i.year)&&ref?String(ref[0]):'';
  f.sorting={n,size:Object.hasOwn(sizes,i.sizeGroup)?i.sizeGroup:sizeGroup(n),year:actual||candidate||'',candidate,ref};
 }));
 return folders;
}
export function caption(f){
 const {n,year,candidate,ref}=f.sorting;
 return [f.info.sizeGroup?sizes[f.sorting.size]+' (手动)':'',n?'长边 '+Number((n/100).toFixed(4))+' m':'尺寸待核',year?year+(candidate?' 待核':ref&&+year!==ref[0]?' 有冲突':''):'年份待核'].filter(Boolean).join('   ·   ');
}
export const initial=()=>({size:[],year:[],series:[],order:'size'});
export function arrange(list,s){
 const match=(keys,...values)=>!keys?.length||values.some(v=>Array.isArray(keys)?keys.includes(v):keys===v);
 const result=list.filter(({sorting:x,info})=>{
  const tags=seriesOf(info);
  return match(s.size,x.size)&&match(s.series,...(tags.length?tags:['']))&&match(s.year,x.year,(!x.year||x.candidate||x.ref&&+x.year!==x.ref[0])?'?':null);
 });
 const key=(s.order||'size').startsWith('year')?'year':'n',dir=['year','large'].includes(s.order)?-1:1;
 if(s.order!=='recent')result.sort(({sorting:a},{sorting:b})=>!a[key]?b[key]?1:0:!b[key]?-1:dir*(a[key]-b[key]));
 return result;
}
export function controls(host,list,state,redraw){
 host.replaceChildren();host.className='organize';
 function select(label,key,opts){
  const field=document.createElement('label'),sel=document.createElement('select');
  field.append(label,sel);host.append(field);
  for(const [value,name] of opts)sel.add(new Option(name,value));
  sel.value=state[key];if(sel.selectedIndex<0)sel.value=state[key]='';
  sel.onchange=()=>{state[key]=sel.value;redraw()};
 }
 function many(label,key,opts){
  const menu=document.createElement('details'),title=document.createElement('summary'),box=document.createElement('div');
  const sync=()=>{title.textContent=label+' · '+(state[key].length?state[key].map(k=>opts.find(o=>o[0]===k)?.[1]||k).join('、'):'全部')};
  menu.append(title,box);host.append(menu);sync();
  for(const [k,name] of opts){
   const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=state[key].includes(k);
   c.onchange=()=>{state[key]=c.checked?[...state[key],k]:state[key].filter(x=>x!==k);sync();redraw()};
   l.append(c,name);box.append(l);
  }
 }
 const names=[...new Set(list.flatMap(f=>seriesOf(f.info)))].sort();
 many('系列','series',[['','未分系列'],...names.map(x=>[x,x])]);
 const years=[...new Set(list.map(f=>f.sorting.year).filter(Boolean))].sort().reverse();
 many('尺寸','size',[['small','小于 1 m'],['middle','1–3 m（含边界）'],['large','大于 3 m'],['unknown','尺寸待核']]);
 many('年份','year',[...years.map(y=>[y,y]),['?','缺失或待核']]);
 select('排序 · Sort','order',[['size','小 → 大'],['large','大 → 小'],['year','年份 · 新 → 旧'],['yearAsc','年份 · 旧 → 新'],['recent','最近更新']]);
 const reset=document.createElement('button');reset.type='button';reset.className='ghost';reset.textContent='重置';
 reset.onclick=()=>{Object.assign(state,initial());controls(host,list,state,redraw);redraw()};host.append(reset);
}
