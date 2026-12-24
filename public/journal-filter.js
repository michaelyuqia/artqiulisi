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
  const title=document.querySelector('.journal-heading h2');
  const initial=title.textContent;
  const {q,year}=form.elements;
  q.value=(url.searchParams.get('q')||'').slice(0,100);
  year.value=url.searchParams.get('year')||'';
  function filter(){
    const query=q.value.trim().toLowerCase();
    const searching=Boolean(query||year.value);
    let count=0;
    for(const entry of entries){
      const text=(entry.dataset.search+' '+entry.textContent).toLowerCase();
      entry.hidden=searching ? !!((year.value&&entry.dataset.year!==year.value)||!query.split(/\s+/).every(word=>text.includes(word))) : entry.hasAttribute('data-reserve');
      if(!entry.hidden) count++;
    }
    title.textContent=searching?(zh?'搜索结果':'Search results'):initial;
    form.querySelector('output').textContent=count?(zh?count+' 篇':count+(count===1?' story':' stories')):(zh?'无匹配结果，请重置。':'No matches. Try resetting the filters.');
    for(const field of [q,year]){
      if(field.value) url.searchParams.set(field.name,field.value);
      else url.searchParams.delete(field.name);
    }
    if(location.href!==url.href) history.replaceState(null,'',url);
    for(const a of document.querySelectorAll('a.language')) a.search=url.search;
  }
  form.oninput=filter;
  form.onsubmit=e=>{e.preventDefault();filter()};
  form.onreset=()=>setTimeout(filter,0);
  form.hidden=false;
  filter();
})();
