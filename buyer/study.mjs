import {node as n,button as b,field,issue,lineProblem,presets,studySizes,finishes,ceiling,measure,frameName,cm} from './model.mjs'
export function configure({host,o,x,t,image,commit,editing=false,observe}){
 // Wall fields are always displayed in cm. Persist in the submitted line unit.
 for(const key of ['wallWidth','wallHeight'])if(x[key]!=null)x[key]=cm(x[key],x.unit)
 const physical=x.intent==='physical',edition=physical&&o.tier>1
 const form=n('form',null,'study'),left=n('section',null,'visual'),right=n('section',null,'choices')
 form.noValidate=true
 const wall=n('div',null,'wall'),mat=n('div',null,'mat')
 mat.append(image(o));wall.append(mat)
 const live=n('p',null,'scale');live.setAttribute('aria-live','polite')
 left.append(wall,live,n('small',t('Image role','图片说明')+' · '+o.role))
 const headline=physical?[null,t('Original work','原作'),t('Ultimate Collector','典藏版'),t('Limited Edition','限量版')][o.tier]:t('Image use only','图像使用咨询')
 right.append(n('small','T'+o.tier+'   /   '+headline,'eyebrow'),n('h1',t(o.en,o.zh)),n('p',t(o.termsEn,o.termsZh)))
 if(o.width&&o.height)right.append(n('p',t('Recorded reference','参考原件尺寸')+' · '+measure(o.width)+' × '+measure(o.height)))
 const group=label=>{const box=n('fieldset');box.append(n('legend',label));right.append(box);return box}
 const input=(parent,key,label,type='text',max)=>{
  const l=field(label,key,x[key],type,max);parent.append(l)
  const i=l.lastChild
  i.oninput=()=>{x[key]=type==='number'?(i.validity.badInput?NaN:i.value===''?null:i.valueAsNumber):i.value;update()}
  return i
 }
 const switcher=(parent,names,key,change)=>{
  const cells=[]
  for(const [v,name] of Object.entries(names)){
   const a=b(name,()=>{change(v);update()})
   parent.append(a);cells.push([v,a])
  }
  watchers.push(()=>cells.forEach(([v,a])=>a.setAttribute('aria-pressed',String(String(x[key])===v))))
 }
 const watchers=[]
 if(edition){
  right.append(n('p',o.tier===3?t('Artwork only, before framing. Maximum longest side 200 cm / 78.74 in.','装框前作品最长边上限 200 cm / 78.74 in。'):t('Individual artist review is proposed. Any mark or minor adjustment is discretionary.','拟由艺术家逐件审核，是否加印或微调由艺术家决定。')))
  const sizes=group(t('Longest side · size studies','最长边 · 尺寸示例')),sizesRow=n('div',null,'row')
  sizes.append(sizesRow)
  if(ceiling(o))sizes.append(n('p',t('Maximum before framing','装框前最长边上限')+' · '+measure(ceiling(o))))
  for(const num of studySizes(o)){
   const a=b(measure(num),()=>{x.size=num;x.unit='cm';unit.value='cm';size.value=num;update()})
   sizesRow.append(a);watchers.push(()=>a.setAttribute('aria-pressed',String(x.size===num&&x.unit==='cm')))
  }
  const custom=n('div',null,'row');sizes.append(custom)
  const size=input(custom,'size',t('Custom or blank for guidance','自定，留空请工作室建议'),'number')
  const label=n('label',t('Unit','单位')),unit=n('select');unit.name='unit'
  unit.add(new Option('cm','cm'));unit.add(new Option('in','in'));unit.value=x.unit;label.append(unit);custom.append(label)
  unit.onchange=()=>{
   if(x.size!=null&&Number.isFinite(x.size)){
    const before=cm(x.size,x.unit)
    x.size=unit.value==='cm'?before:before/2.54
    size.value=x.size
   }
   x.unit=unit.value;update()
  }
  const frames=group(t('Frame preference · demo finishes','配框意向 · 示意效果')),options=n('div',null,'row')
  frames.append(options)
  switcher(options,Object.fromEntries(['off',...finishes(o),'consult'].map(k=>[k,frameName(k,t)])),'frame',v=>x.frame=v)
  for(const [i,k] of finishes(o).entries())options.children[i+1].prepend(n('i',null,'chip '+k))
  frames.append(n('small',t('Artwork only hides the surround. It does not request unframed delivery. Finish, fit and availability need confirmation.','仅看作品会隐藏外框，不代表要求无框交付。款式、适配及供应均待确认。')))
  const site=n('details');site.append(n('summary',t('Wall measurements · optional','墙面尺寸 · 选填')))
  const pair=n('div',null,'row');site.append(pair);right.append(site)
  input(pair,'wallWidth',t('Width (cm)','宽 (cm)'),'number');input(pair,'wallHeight',t('Height (cm)','高 (cm)'),'number')
  const fit=n('p');site.append(fit)
  watchers.push(()=>{fit.textContent=[x.wallWidth,x.wallHeight].map(v=>measure(v)).join(' × ')+' · '+t('Outer dimensions and clearance pending.','外框尺寸与净空待核实。')})
  if(x.wallWidth||x.wallHeight)site.open=true
  watchers.push(()=>{
   if(x.size&&x.wallWidth&&x.wallHeight&&cm(x.size,x.unit)>Math.max(x.wallWidth,x.wallHeight)){
    fit.textContent+=' '+t('The requested side exceeds both usable wall dimensions. Ask for a site review.','意向长边超过墙面可用宽度和高度，请咨询现场评估。')
   }
  })
  const qty=input(right,'quantity',t('Quantity requested','意向数量'),'number');qty.step='1';qty.min='1'
 }else if(!physical){
  right.append(n('p',t('A separate permissions discussion. No rights are granted here.','单独讨论授权，本次咨询不授予任何权利。')))
  input(right,'media',t('Intended use and medium (required)','使用场景与媒介（必填）')).required=true
  input(right,'territory',t('Territory','地域'));input(right,'duration',t('Duration','期限'))
  switcher(group(t('Exclusivity requested?','是否希望独家使用？')),{unsure:t('Unsure','未定'),yes:t('Yes','是'),no:t('No','否')},'exclusive',v=>x.exclusive=v)
 }else right.append(n('p',t('This is the original at its documented size. Ask about viewing, acquisition or framing below.','原作尺寸固定，可在下方咨询观看、收藏或装框。')))
 if(physical)input(right,'placement',t('Placement · optional','摆放位置 · 选填'))
 input(right,'notes',t('Questions for the studio','给工作室留言'),'textarea',800)
 const error=n('div',null,'error'),footer=n('div',null,'action'),save=n('button',editing?t('Update line','更新此项'):t('Add to inquiry','加入咨询'),'primary')
 error.setAttribute('role','alert');error.tabIndex=-1
 const summary=n('details'),text=n('summary'),detail=n('p')
 summary.append(text,detail);footer.append(summary,save);right.append(error,footer)
 function update(){
  watchers.forEach(fn=>fn())
  const problem=issue(o,x)
  const s=edition?(x.size?measure(x.size,x.unit):t('Size open','尺寸待定'))+' · '+frameName(x.frame,t):headline
  live.textContent=s
  mat.className='mat '+(edition&&o.overlay===true?x.frame:'off')
  if(edition&&!o.overlay&&['A','B','C'].includes(x.frame)){
   live.prepend(n('i',null,'chip '+x.frame))
   live.append(' · '+t('Finish sample only. Image boundaries unverified.','仅展示色样，原图边界待确认。'))
  }
  const value=(o.role==='simulation'||o.overlay===true)&&edition&&x.size&&Number.isFinite(x.size)?cm(x.size,x.unit):0
  mat.style.setProperty('--scale',value?Math.max(.36,Math.min(1,value/presets[o.tier][2])):1)
  text.textContent='T'+o.tier+' · '+s
  detail.textContent=t(o.en,o.zh)+' × '+(x.quantity||'—')+' · '+t('Illustration only. Studio review required.','仅供参考，需工作室确认。')
  error.replaceChildren()
  if(problem){
   const input=form.elements.namedItem(['cap','limit'].includes(problem)?'size':problem)
   error.append(b(lineProblem(problem,t),()=>{
    if(input?.closest('details'))input.closest('details').open=true
    input?.focus()
   }))
   if(['cap','limit'].includes(problem))error.append(b(t('Use ','改选 ')+measure(ceiling(o)),()=>{
    const size=form.elements.namedItem('size')
    x.unit=form.elements.namedItem('unit').value='cm'
    x.size=ceiling(o);size.value=x.size;update();size.focus()
   }))
  }
 }
 function snapshot(){const item={...x}
  if(item.unit==='in')for(const key of ['wallWidth','wallHeight'])if(item[key]!=null)item[key]/=2.54
  return item}
 observe?.(snapshot)
 form.onsubmit=e=>{e.preventDefault();update();if(issue(o,x)){error.focus();return}
  commit(snapshot())}
 form.append(left,right);host.append(form);update()
}
