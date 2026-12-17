document.documentElement.classList.add('js');

function showImageCredit(image) {
  if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-image-credit') || image.hidden) return;
  const mat = document.createElement('span');
  mat.className = 'image-credit-mat';
  mat.textContent = image.dataset.imageCredit || image.alt;
  image.after(mat);
  image.hidden = true;
}

document.addEventListener('error', event => showImageCredit(event.target), true);
for (const image of document.querySelectorAll('img[data-image-credit]')) {
  if (image.complete && image.naturalWidth === 0) showImageCredit(image);
}

const inquiryForm = document.querySelector('.inquiry-form');
if (inquiryForm) {
  const catalogue = inquiryForm.elements.catalogue;
  catalogue.value = new URLSearchParams(location.search).get('work') || '';
  inquiryForm.addEventListener('submit', event => {
    event.preventDefault();
    const topic = inquiryForm.elements.topic.value;
    const catalogueId = catalogue.value.trim().replace(/[\r\n]+/g, ' ');
    const subject = '[' + topic + ']' + (catalogueId ? ' — ' + catalogueId : '');
    const body = [...inquiryForm.querySelectorAll('[data-mail-label]')]
      .filter(field => field.value.trim())
      .map(field => field.dataset.mailLabel + ': ' + field.value.trim().replace(/\r?\n/g, '\r\n'))
      .join('\r\n');
    location.href = inquiryForm.action + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  });
}

const header = document.querySelector('.header');
const menuToggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-menu');

function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 40);
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

if (typeof menu.showModal === 'function') {
  const mobile = window.matchMedia('(max-width: 860px)');
  header.classList.add('has-menu');
  menuToggle.hidden = false;
  menuToggle.addEventListener('click', () => menu.showModal());
  mobile.addEventListener('change', () => {
    if (!mobile.matches && menu.open) menu.close();
  });
}

const filters = document.querySelector('[data-work-filters]');
if (filters) {
  const chips = Array.from(filters.querySelectorAll('[data-filter]'));
  const cards = Array.from(document.querySelectorAll('[data-work-card]'));
  const count = filters.querySelector('[data-count-one]');

  function applyFilter(chip) {
    const key = chip.dataset.filter;
    let total = 0;
    for (const card of cards) {
      const visible = key === 'baker-house' ? card.hasAttribute('data-baker') :
        !card.hasAttribute('data-reserved') && (key === 'all' || card.dataset.medium === key);
      card.hidden = !visible;
      if (visible) total += 1;
    }
    for (const link of chips) {
      link.removeAttribute('aria-current');
      link.setAttribute('aria-pressed', String(link === chip));
    }
    chip.setAttribute('aria-current', 'page');
    count.textContent = (total === 1 ? count.dataset.countOne : count.dataset.countMany)
      .replace('{count}', total);
  }

  function syncFilter() {
    const path = location.pathname.replace(/\/?$/, '/');
    const chip = chips.find(link => link.pathname === path) || chips[0];
    applyFilter(chip);
    for (const link of document.querySelectorAll('a.language')) {
      link.href = path.startsWith('/zh/') ? chip.pathname.slice(3) : '/zh' + chip.pathname;
    }
  }

  for (const chip of chips) {
    chip.addEventListener('keydown', event => {
      if (event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) chip.click();
    });
    chip.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.pathname !== chip.pathname || location.hash) history.pushState(null, '', chip.pathname);
      syncFilter();
      document.querySelector('.work-index').scrollIntoView({ block: 'start' });
    });
  }
  window.addEventListener('popstate', syncFilter);
  syncFilter();
}

const lot = document.querySelector('.lot');
if (lot) {
  const lightbox = lot.querySelector('.lot-lightbox');
  const stage = lot.querySelector('[data-lot-image]');
  const thumbnails = Array.from(lot.querySelectorAll('[data-lot-thumb]'));

  const stageImage = stage?.querySelector('img');
  const stageSizes = stageImage?.sizes;
  let animateStageImage = stageImage && !stageImage.complete;
  stageImage?.addEventListener('load', () => {
    if (animateStageImage) stageImage.classList.add('is-loaded');
  });

  if ('IntersectionObserver' in window) {
    const inquiry = lot.querySelector('[data-lot-inquire]');
    const sticky = lot.querySelector('.lot-sticky');
    const footer = document.querySelector('.footer');
    const stickyHeaderHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'));
    let inquiryPassed = false;
    let footerVisible = true;

    const updateSticky = () => { sticky.hidden = !inquiryPassed || footerVisible; };
    new IntersectionObserver(([entry]) => {
      inquiryPassed = !entry.isIntersecting && entry.boundingClientRect.bottom <= entry.rootBounds.top;
      updateSticky();
    }, { rootMargin: `-${stickyHeaderHeight}px 0px 0px` }).observe(inquiry);
    new IntersectionObserver(([entry]) => {
      footerVisible = entry.isIntersecting;
      updateSticky();
    }).observe(footer);
    // A jump can skip the intersection entirely, leaving the observer state unchanged.
    document.addEventListener('scrollend', () => {
      inquiryPassed = inquiry.getBoundingClientRect().bottom <= stickyHeaderHeight;
      updateSticky();
    });
  }

  function updateLotImage(image, source, src, alt, sizes) {
    if (image.hidden) {
      image.nextElementSibling?.remove();
      image.hidden = false;
    }
    for (const attribute of ['width', 'height', 'data-image-credit']) {
      const value = source.getAttribute(attribute);
      if (value !== null) image.setAttribute(attribute, value || alt);
      else image.removeAttribute(attribute);
    }
    image.alt = alt;
    if (source.srcset) {
      image.sizes = sizes;
      image.srcset = source.srcset;
    } else {
      image.removeAttribute('srcset');
      image.removeAttribute('sizes');
    }
    image.src = src;
  }

  for (const thumbnail of thumbnails) {
    thumbnail.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      for (const link of thumbnails) link.removeAttribute('aria-current');
      thumbnail.setAttribute('aria-current', 'true');
      stage.href = thumbnail.href;
      animateStageImage = true;
      stageImage.classList.remove('is-loaded');
      updateLotImage(stageImage, thumbnail.querySelector('img'), thumbnail.href, thumbnail.dataset.alt, stageSizes);
    });
  }

  if (lightbox && typeof lightbox.showModal === 'function') {
    const closeButton = lightbox.querySelector('button');
    lightbox.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      // The close button is the only tab stop in this modal.
      event.preventDefault();
      closeButton.focus();
    });
    lightbox.addEventListener('close', () => stage.focus({ preventScroll: true }));
    stage.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      updateLotImage(lightbox.querySelector('img'), stageImage, stage.href, stageImage.alt, '100vw');
      lightbox.showModal();
      closeButton.focus();
    });
  }

  const actions = lot.querySelector('.lot-actions');
  const share = actions.querySelector('[data-share]');
  const status = actions.querySelector('[data-share-status]');
  actions.hidden = false;

  share.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin).href;
    status.textContent = '';
    if (navigator.share) {
      try {
        await navigator.share({ title: lot.querySelector('h1').textContent, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = share.dataset.copied;
    } catch {
      window.prompt(share.dataset.copyLabel, url);
    }
  });

  actions.querySelector('[data-print]').addEventListener('click', async () => {
    const images = Array.from(document.querySelectorAll('.lot-factsheet img'));
    for (const image of images) image.loading = 'eager';
    await Promise.allSettled(images.map(image => image.decode()));
    window.print();
  });
}

for(const group of document.querySelectorAll('.collecting')){
 const cards=[...group.querySelectorAll('details')]
 for(const card of cards)card.querySelector('summary').addEventListener('click',event=>{
  event.preventDefault()
  for(const other of cards)other.open=other===card
 })
}

function spacePreview(figure,source,picker){
 const zh=document.documentElement.lang.startsWith('zh')
 const t=(en,cn)=>zh?cn:en
 let width=Number(figure.dataset.width),height=Number(figure.dataset.height),imperial=false
 if(!picker&&(!(width>0&&height>0)||!source))return
 const make=(parent,tag,name,text)=>{
  const node=document.createElement(tag)
  node.className=name
  if(text)node.textContent=text
  parent.append(node)
  return node
 }
 const modal=picker?figure:make(document.body,'dialog','space-modal')
 const header=make(modal,'div','space-head')
 const heading=make(header,picker?'a':'span','')
 const nav=make(header,'div','space-views')
 const front=make(nav,'button','',t('Front','正面'))
 const angleView=make(nav,'button','',t('Angle','斜角'))
 const swap=make(nav,'button','',t('Feet','英尺'))
 const stage=make(modal,'div','space-stage')
 const wall=make(stage,'div','space-wall')
 make(wall,'div','space-floor')
 const art=make(wall,'img','space-art')
 const human=document.createElementNS('http://www.w3.org/2000/svg','svg')
 human.setAttribute('viewBox','0 0 50 175')
 human.setAttribute('aria-hidden','true')
 human.innerHTML='<ellipse cx="25" cy="12" rx="9" ry="12"/><path d="M20 19L19 25Q6 27 5 35L1 87Q0 96 6 95L12 53L14 85L10 169L6 175H20L25 105L31 175H45L40 169L36 85L38 54L44 94Q50 95 49 86L45 35Q44 27 31 25L30 19Z"/>'
 wall.append(human)
 const controls=make(modal,'div','space-tools')
 const slider=(label,min,max,value,step)=>{
  const text=make(controls,'label','',label)
  const out=make(text,'output','')
  const input=make(text,'input','')
  Object.assign(input,{type:'range',min,max,step,value})
  input.oninput=render
  return {input,out,value}
 }
 const minimum=1
 const size=slider(t('Wall width','墙面宽度'),minimum,Math.max(12,minimum+4),Math.max(5,minimum),0.1)
 const angle=slider(t('View angle','视角'),-32,32,0,1)
 const colors=make(controls,'div','space-colors')
 const palette=[['#e6dfd1',t('Limestone','米色')],['#8b9490',t('Sage','灰绿')],['#32434b',t('Ink','墨蓝')]]
 function paint(color){
  wall.style.backgroundColor=color
  human.style.fill=color===palette[2][0]?'#d9d4c9':'#494a45'
  for(const b of colors.children)b.setAttribute('aria-pressed',String(b.dataset.color===color))
 }
 for(const [color,title] of palette){
  const b=make(colors,'button','')
  b.title=title;b.setAttribute('aria-label',title);b.style.backgroundColor=b.dataset.color=color
  b.onclick=()=>paint(color)
 }
 const reset=make(controls,'button','',t('Reset','重置'))
 const scale=slider(t('Study size','模拟比例'),25,100,100,5)
 const presets=make(modal,'div','space-presets')
 const sizes=[100,75,50].map(percent=>{
  const b=make(presets,'button','',percent===100?t('Original size','原尺寸'):percent+'%')
  b.onclick=()=>{scale.input.value=percent;render()}
  return b
 })
 const compare=make(presets,'button','',t('Compare original','对比原尺寸'))
 const ghost=make(wall,'div','space-reference')
 const measurement=make(presets,'strong','')
 compare.onclick=()=>{compare.setAttribute('aria-pressed',String(compare.getAttribute('aria-pressed')!=='true'));render()}
 front.onclick=()=>{angle.input.value=0;render()}
 angleView.onclick=()=>{angle.input.value=-24;render()}
 swap.onclick=()=>{imperial=!imperial;render()}
 const caption=make(modal,'p','space-caption')
 const fmt=cm=>imperial?(cm/30.48).toFixed(2)+' ft':Number(cm.toFixed(1))+' cm'
 const init=()=>{
  const selected=picker?.selectedOptions[0]
  if(selected){
   width=Number(selected.dataset.width);height=Number(selected.dataset.height)
   art.src=selected.dataset.art;art.alt=selected.textContent
   heading.href=selected.value
   heading.textContent=art.alt+' ↗'
  }else{
   art.src=source.currentSrc||source.src;art.alt=source.alt
   heading.textContent=document.querySelector('.lot h1').textContent
  }
  const min=Math.ceil((width+135)/10)/10
  size.input.max=Math.max(12,min+5)
  size.input.min=min;size.value=Math.max(5,min+.6)
  reset.click()
 }
 reset.onclick=()=>{
  for(const item of [angle,size,scale])item.input.value=item.value
  compare.setAttribute('aria-pressed','false')
  paint(palette[0][0]);render()
 }
 function render(){
  const w=Number(size.input.value)*100,h=Math.max(310,height+90)
  const unit=Math.min(stage.clientWidth*.86/w,stage.clientHeight*.8/h)
  const pct=+scale.input.value, ratio=pct/100
  size.out.value=imperial?fmt(w):(w/100).toFixed(1)+' m'
  angle.out.value=angle.input.value+'°'
  scale.out.value=pct+'%'
  swap.textContent=imperial?t('Metric','公制'):t('Feet','英尺')
  front.setAttribute('aria-pressed',String(+angle.input.value===0))
  angleView.setAttribute('aria-pressed',String(+angle.input.value!==0))
  sizes.forEach((b,i)=>b.setAttribute('aria-pressed',String(pct===[100,75,50][i])))
  measurement.textContent=fmt(width*ratio)+' × '+fmt(height*ratio)
  caption.textContent=t('Figure','人物')+' '+fmt(175)+t('  ·  Drag to rotate. The frame shows the scaled catalogue size. Installation photos retain their perspective. For visual reference only.','  ·  拖动旋转视角。外框按图录尺寸等比显示，现场照片保留原透视。仅供陈设参考。')
  compare.disabled=pct===100
  ghost.hidden=compare.disabled||compare.getAttribute('aria-pressed')!=='true'
  Object.assign(wall.style,{width:w*unit+'px',height:h*unit+'px',transform:'rotateY('+angle.input.value+'deg)'})
  for(const item of [ghost,art]){
   const factor=item===ghost?1:ratio
   Object.assign(item.style,{width:width*unit*factor+'px',height:height*unit*factor+'px',left:((w-width*factor-65)/2)*unit+'px',bottom:((h-height*factor)/2)*unit+'px'})
  }
  Object.assign(human.style,{height:175*unit+'px',width:50*unit+'px',right:((w-width-90)/4)*unit+'px'})
 }
 let drag
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,+angle.input.value]}
 stage.onpointermove=e=>{if(drag){angle.input.value=drag[1]+(e.clientX-drag[0])*90/stage.clientWidth;render()}}
 stage.onlostpointercapture=()=>{drag=null}
 if(picker){
  picker.onchange=init;init()
  new ResizeObserver(render).observe(stage)
 }else{
  const launch=make(figure,'button','space-launch',t('View in a room  ↗','空间预览  ↗'))
  modal.setAttribute('aria-label',launch.textContent)
  const close=make(nav,'button','',t('Close ×','关闭 ×'))
  close.onclick=()=>modal.close()
  launch.onclick=()=>{modal.showModal();init();window.addEventListener('resize',render)}
  modal.onclose=()=>window.removeEventListener('resize',render)
 }
}
const dimensionsFigure=document.querySelector('.lot-scale')
if(dimensionsFigure)spacePreview(dimensionsFigure,document.querySelector('[data-lot-image] img'))
const chooser=document.querySelector('[data-room-works]')
if(chooser)spacePreview(document.querySelector('[data-room-scene]'),null,chooser)
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const reveal=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   e.target.classList.add('studio-arrive')
   reveal.unobserve(e.target)
  }
 },{rootMargin:'0px 0px -4% 0px'})
 document.querySelectorAll('.home-page .section-heading,.home-page .art-card,.collecting,.atelier-heading').forEach(element=>reveal.observe(element))
}
