// Available before the private inquiry service is activated. No data client or demo.
export function salon(main,lang,embedded=false){
 const zh=lang==='zh'
 const t=(en,cn)=>zh?cn:en
 const path=zh?'/zh':''
 const el=(tag,text,cls)=>{
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(text)node.textContent=text
  return node
 }
 const link=(text,href,cls)=>{
  const a=el('a',text,cls)
  a.href=href
  return a
 }
 const section=el('section',null,'salon-entry')
 section.lang=zh?'zh':'en'
 const intro=el('div')
 intro.append(el('span',t('Qiuli Si Studio   /   Collecting','司秋利工作室   /   收藏'),'eyebrow'),
   el(embedded?'h2':'h1',t('The Collector’s Salon','藏家雅集')),
   el('p',t('Explore Qiuli Si’s ceramic works. For a private collection or a project, tell the studio which work caught your eye and where you imagine it.','从司秋利的陶瓷作品中，寻找与空间相契的一件。无论是私人收藏还是商业项目，欢迎与工作室聊聊您心仪的作品和陈设空间。')))
 if(!embedded)intro.append(link(t('Sign in to Studio','登录工作室'),'/studio/','salon-login'))
 const choices=el('div',null,'salon-links')
 const items=[
  [t('Browse the works','浏览作品'),t('View the public catalogue','查阅公开作品图录'),'/works/'],
  [t('Contact the studio','联系工作室'),t('Private collections and commercial projects','私人收藏与商业空间咨询'),'/inquiries/']]
 for(const [title,subtitle,target] of items){
  const a=link('',path+target)
  const arrow=el('span','→')
  arrow.setAttribute('aria-hidden','true')
  a.append(el('strong',title),arrow,el('small',subtitle))
  choices.append(a)
 }
 choices.append(el('small',t('Private selections and inquiry tracking aren’t open yet. Please contact the studio directly.','私享选作与咨询进度查询尚未开放，敬请直接联系工作室。')))
 section.append(intro,choices)
 main.replaceChildren(section)
}
