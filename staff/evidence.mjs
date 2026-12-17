import {studioReview, schema} from './provenire.mjs';

export const terms = {
  maker:'Maker · 作者',workshop:'Workshop · 工作室',place:'Place made · 创作地',
  date:'Year · 创作年份',inscriptions:'Signature or seal · 款识与印章',
  medium:'Medium · 材料与工艺',dimensions:'Dimensions · 实测尺寸',
  history:'Exhibitions & literature · 展览与出版',cultural_significance:'Context · 创作背景',
  credit_line:'Credit line · 收藏署名',ownership_history:'Provenance · 流转记录',
  ownership:'Ownership · 权属依据',permissions:'Permissions · 授权范围'
};
export const groups={attribution:'Attribution · 归属',materials:'Materials · 材料',measurements:'Measurements · 测量',description:'History & context · 背景',provenance:'Provenance · 来源',ownership:'Ownership · 权属',permissions:'Permissions · 授权'};
export function analyze(card,d,files,statements,code) {
  const size=['height','width','depth'].map((key,i)=>d[key] && 'HWD'[i]+' '+d[key]+' '+d.unit).filter(Boolean).join(' × ');
  const base={date:d.year,medium:[d.medium,d.technique].filter(Boolean).join(' · '),dimensions:size || d.specs};
  const fields=Object.keys(terms).map(key=>{
    const entry=statements.find(x=>x.field===key);
    return {key,value:entry?.value || base[key] || '',source:entry?.source || (base[key] ? card+' · Studio folder / 文件夹资料' : ''),image:entry?.path && files.some(f=>f.path===entry.path && f.revision===entry.review_id) ? entry.path : undefined};
  });
  return studioReview({id:card,title:d.title,identified:Boolean(code),fields,
    files:files.map(x=>({path:x.path,bytes:Number(x.bytes)||0,accepted:x.status==='accepted' && x.flag!=='reshoot'}))},schema);
}
