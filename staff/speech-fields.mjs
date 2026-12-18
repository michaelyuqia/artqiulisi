// Only extract statements traceable to one source clause. Never guess from the file name.
const digits='零一二三四五六七八九'
function number(s){
 const [a,b]=s.replace(/[〇○]/g,'零').replace(/[兩两]/g,'二').split('点')
 let n=0,carry=''
 for(const c of a){
  const scale={十:10,百:100,千:1000}[c]
  if(scale){n+=Number(carry||1)*scale;carry=''}
  else carry+=digits.indexOf(c)
 }
 return String(n+Number(carry))+(b?'.'+[...b].map(c=>digits.indexOf(c)).join(''):'')
}
function normalize(s){
 return s.normalize('NFKC').replace(/\s+/g,'').replace(/[創畫藝術於這題稱為簽處號體屬長寬釐與說裡兩點釉藍紅]/g,c=>'创画艺术于这题称为签处号体属长宽厘与说里两点釉蓝红'['創畫藝術於這題稱為簽處號體屬長寬釐與說裡兩點釉藍紅'.indexOf(c)])
 .replace(/[零〇○一二两三四五六七八九十百千]+(?:点[零一二三四五六七八九]+)?(?=年|毫米|厘米|公分|米|乘|×|x|X|\*|cm|mm|m|$)/g,number)
}
const dim=/(\d+(?:\.\d+)?)(毫米|厘米|公分|米|mm|cm|m)?(?:乘以?|[×xX*])(\d+(?:\.\d+)?)(毫米|厘米|公分|米|mm|cm|m)(?!乘|[×xX*])/i
const uncertain=/可能|大概|应该|也许|估计|不确定|不记得|待核|左右|大約|约|約|大约|或者|不是|说错|不对|改成|更正|好像|忘了|maybe|around|possibly/i
const clean=s=>s.replace(/^[《「“"']|[》」”"']$/g,'').trim()
export function speechFields(raw){
 const found=new Map(),ambiguous=new Set()
 function add(key,value,quote){
  value=clean(value||'')
  if(!value||uncertain.test(normalize(quote))||/未知|不详|没有|待定/.test(value))return
  if(found.has(key)&&found.get(key).value!==value)ambiguous.add(key)
  else found.set(key,{key,value,quote})
 }
 const text=raw.trim().replace(/([0-9])\s+(?=[0-9])/g,'$1').replace(/([\u3400-\u9fff])[ \t]+(?=[\u3400-\u9fff])/g,'$1')
 const clauses=text.split(/[，,。！？;；\n]+/).flatMap(part=>uncertain.test(normalize(part))||/含框|外框|包装|装箱|照片|拍卖|展览|拍摄/.test(part)?[part]:part.replace(/([^，,。！？;；\n])(?=创作于|創作於|完成于|完成於|创作年份|材质是|材質是|尺寸是|尺寸为|尺寸為|艺术家是|藝術家是|作者是|英文名是|系列是|属于|屬於|签名在|簽名在|我希望|(?<!我)希望观众|(?<!我)希望觀眾)/g,'$1，').split('，')).map(x=>x.trim()).filter(Boolean)
 for(const quote of clauses){
  const s=normalize(quote)
  if(uncertain.test(s))continue
  const date=s.match(/(?:创作(?:时间|年份)?|完成(?:时间|年份)?|作于|年份|绘于|制作)(?:是|为|在|于|:)?((?:19|20)\d{2})(?:年|$)/)
   ||s.match(/(?:在|于|^)((?:19|20)\d{2})年(?:创作|完成|制作|画|绘|$)/)
   ||s.match(/(?:createdin|madein|paintedin|year:?)((?:19|20)\d\d)/i)
  if(date&&!/展览|拍卖|拍摄|收藏/.test(s)&&[...s.matchAll(/(?:19|20)\d\d/g)].length===1)add('year',date[1],quote)
  const spoken=quote.match(/^(?:作品)?(?:尺寸(?:是|为|[:：])?)?([零〇一二两三四五六七八九十0-9]+米[零一二三四五六七八九0-9]{1,2}(?:厘米|公分)?)(?:乘以?|[×xX*])([零〇一二两三四五六七八九十0-9]+米[零一二三四五六七八九0-9]{1,2}(?:厘米|公分)?)$/)
  if(spoken)add('specs',spoken[1]+' × '+spoken[2],quote)
  const size=spoken||/米[零一二三四五六七八九0-9]/.test(s)?null:s.match(dim)
  if(size&&!/含框|外框|包装|装箱|照片|运输|画框|木箱|箱体|像素|底座|负|[-−]/.test(s)&&!/[0-9.]/.test(s.replace(size[0],''))&&!/(?:乘以?|[×xX*]).*(?:乘以?|[×xX*])/.test(s)&&+size[1]&&+size[3]){
   add('specs',size[1]+(size[2]&&size[2]!==size[4]?size[2]:'')+' × '+size[3]+' '+size[4],quote)
  }
  const take=(key,re)=>{const m=quote.match(re);if(m)add(key,m[1],quote)}
  take('title',/^(?:(?:这|這)(?:一)?[件幅张張个](?:作品|画|畫)?|作品|画作|它)?(?:的)?(?:作品名称|作品名|中文名|名称|名稱|名字|题目|題目|标题|標題|取名叫|取名为|取名|题为|名叫|叫做|叫作|叫|名为|名為)(?:叫做|叫|是|为|為|[:：])?\s*(《[^》]+》|.{1,35}$)/)
  if(/^《[^》]+》$/.test(quote))add('title',quote,quote)
  take('titleEn',/^(?:英文名(?:称|稱|字)?|English title)\s*(?:是|叫|為|为|[:：])?\s*([a-zA-Z][\w '-]{0,80})$/i)
  take('maker',/^(?:艺术家|藝術家|作者|创作者|創作者)(?:是|为|為|[:：])?\s*([\u3400-\u9fff]{2,6}?|[A-Za-z ]{2,45})(?:创作|創作|创作的|創作的)?$/)
  take('series',/^(?:这幅画|這幅畫|这件作品|這件作品|作品)?(?:属于|屬於|来自|來自|系列名?称?|系列名稱|隶属于)(?:是|为|為|[:：])?\s*(.{1,40})$/)
  if(/^.{1,14}系列$/.test(quote)&&!/(属于|屬於|来自|來自|系列是|隶属|叫|标题|名称|名为)/.test(quote))add('series',quote,quote)
  take('medium',/^(?:作品的?)?(?:材[质質](?:工[艺藝])?|材料|使用的材料|工[艺藝]|采用的是|採用的是|采用|採用|用的是|媒介)(?:是|为|為|[:：])?\s*(.{1,65})$/)
  take('signature',/^(?:[签簽]名(?:位置)?|落款)(?:是|为|為|[:：])?\s*(.{1,55})$/)
  take('reference',/^(?:作品编[号號]|作品編號|拍摄批次|作品ID)(?:是|为|為|[:：])?\s*([a-z0-9 -]{1,40})$/i)
 }
 // Preserve width/height order and colloquial units exactly as dictated.
 for(let j=0;j<clauses.length-1;j++){
  const side=/^(?:尺寸是?)?([长長宽寬高])(?:是|为|為|度)?[0-9.零〇一二两兩三四五六七八九十百千点點]+(?:公分|厘米|釐米|毫米|米|cm|mm|m)[零一二三四五六七八九0-9]*$/
  const first=clauses[j].match(side),second=clauses[j+1].match(side)
  if(first&&second&&!/含框|外框|包装|运输|装箱|木箱|底座|箱体|照片/.test(clauses[j-1]||'')&&normalize(first[1])!==normalize(second[1])){
   const original=clauses.slice(j,j+2).join('，')
   add('specs',original,original)
  }
 }
 const narrative=text.match(/(?:我希望|我想表达|我想表達|我的灵感|创作背景|創作背景|这件作品的灵感|這件作品的靈感|我在创作|创作时|創作時|希望观众|希望觀眾)[^。！？\n]*[。！？]?/g)
 if(narrative)add('context',narrative.join(' '),narrative.join(' '))
 return [...found.values()].filter(x=>!ambiguous.has(x.key))
}

// Only a named axis and an explicit unit can supply a numeric form field.
export function measuredAxes(raw,unit){
 if(!['cm','mm'].includes(unit)||/包装|装箱|含框|外框|箱体|运输|木箱|照片|画框|底座|估计|大概|左右|约|可能|不对|改口|不是|更正|说错|不确定|应该|好像|差不多|或者|记错|口误|改成/.test(raw))return []
 const map={高:'height',宽:'width',厚:'depth'},axes=new Map()
 for(const quote of raw.split(/[，,。；;！\n]+/)){
  const m=normalize(quote).match(/^(?:作品|实物)?(?:尺寸(?:是|为|:)?)?([高宽厚])度?(?:是|为|:)?(\d+(?:\.\d+)?)(毫米|厘米|公分|米|mm|cm|m)$/i)
  if(!m)continue
  const key=map[m[1]],factor={毫米:1,mm:1,厘米:10,公分:10,cm:10,米:1000,m:1000}[m[3].toLowerCase()]
  const exact=Number(m[2])*factor/(unit==='cm'?10:1),value=String(Number(exact.toFixed(4)))
  if(+value<0.0001||+value>9999999||Math.abs(exact-Number(value))>1e-8||axes.has(key))return []
  axes.set(key,{key,value,quote,review:true,unit})
 }
 return [...axes.values()]
}
