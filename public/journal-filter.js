(()=>{
  const form=document.querySelector('#archive-tools');
  if(!form){
    const follow=()=>{
      const target=document.getElementById(location.hash.slice(1));
      if(target?.hasAttribute('data-moved')) location.replace(target.href);
    };
    follow();
    addEventListener('hashchange',follow);
    return;
  }
  const url=new URL(location.href);
  const topic=url.searchParams.get('topic');
  if(topic && [...document.querySelectorAll('.journal-topics a')].some(a=>a.pathname.endsWith('/'+topic+'/'))){
    url.pathname=url.pathname.replace(/journal\/.*/, 'journal/topics/'+topic+'/');
    url.searchParams.delete('topic');
    location.replace(url);
    return;
  }
  const entries=[...document.querySelectorAll('[data-archive-item]')];
  const zh=document.documentElement.lang.startsWith('zh');
  const list=document.querySelector('#journal-list');
  const more=document.querySelector('.journal-next');
  const fields=[...form.querySelectorAll('input,select')];
  const {q,year,order,view}=form.elements;
  const front=list.classList.contains('front-page');
  const divider=list.querySelector('.journal-break');
  const label=list.querySelector('.journal-bulletin');
  for(const field of fields){
    const value=url.searchParams.get(field.name);
    if(value && (!field.options || [...field.options].some(o=>o.value===value))) field.value=value.slice(0,100);
  }
  const batch=9;
  let limit=Math.min(entries.length,Math.max(batch,parseInt(url.searchParams.get('limit'),10)||batch));
  const index=new Map(entries.map(el=>[el,(el.dataset.search+' '+el.textContent).normalize('NFKC').toLowerCase()]));
  function render(expand=false){
    const terms=q.value.trim().normalize('NFKC').toLowerCase().split(/\s+/);
    const curated=front&&!terms[0]&&!year.value&&!view.value&&!order.value;
    const rows=entries.filter(el=>(!year.value||year.value===el.dataset.year)&&
      (!view?.value||el.dataset.report==='1')&&terms.every(word=>index.get(el).includes(word)));
    if(!curated) rows.sort((a,b)=>{
      if(!a.dataset.year||!b.dataset.year)return +a.dataset.rank-b.dataset.rank;
      return (order.value==='old'?-1:1)*(a.dataset.rank-b.dataset.rank);
    });
    const previous=limit;
    if(expand)limit+=batch;
    list.classList.toggle('front-page',curated);
    for(const el of entries)el.hidden=true;
    if(label)label.hidden=divider.hidden=!curated;
    rows.forEach((el,i)=>{
      if(curated&&i===1)list.append(label);
      if(curated&&!el.dataset.slot&&rows[i-1]?.dataset.slot)list.append(divider);
      list.append(el);
      el.hidden=i>=limit;
    });
    more.hidden=limit>=rows.length;
    const n=rows.length;
    form.querySelector('output').textContent=n?(zh?'共 '+n+' 篇':n+(n===1?' story':' stories')):(zh?'未找到相关文章，请重置筛选。':'No matches. Try resetting the filters.');
    for(const field of fields){
      if(field.value && !(field===order&&!front&&order.value==='new'))url.searchParams.set(field.name,field.value);
      else url.searchParams.delete(field.name);
    }
    if(limit>batch)url.searchParams.set('limit',String(limit));
    else url.searchParams.delete('limit');
    url.hash=location.hash;
    if(location.href!==url.href)history.replaceState(null,'',url);
    for(const a of document.querySelectorAll('a.language'))a.search=url.search;
    if(expand)rows[previous]?.querySelector('a')?.focus();
  }
  form.oninput=()=>{limit=batch;render()};
  form.onsubmit=e=>{e.preventDefault();render()};
  form.onreset=()=>setTimeout(()=>{limit=batch;render()},0);
  more.onclick=()=>render(true);
  form.hidden=false;
  render();
})();
