(()=>{
  const form=document.querySelector('#archive-tools');
  const entries=[...document.querySelectorAll('[data-archive-item]')];
  const zh=document.documentElement.lang.startsWith('zh');
  const url=new URL(location.href);
  const fields=['q','year','topic'].map(name=>form.elements.namedItem(name));
  for(const input of fields) input.value=(url.searchParams.get(input.name)||'').slice(0,100);
  function filter(){
    const [q,year,topic]=fields.map(el=>el.value.trim().toLowerCase());
    let count=0;
    for(const entry of entries){
      const data=entry.dataset;
      const text=(data.search+' '+entry.textContent).toLowerCase();
      entry.hidden=!!((year&&!data.years.split(' ').includes(year))||
        (topic&&!data.topic.split(' ').includes(topic))||!q.split(/\s+/).every(word=>text.includes(word)));
      if(!entry.hidden) count++;
    }
    form.querySelector('output').textContent=count?(zh?count+' 篇':count+(count===1?' story':' stories')):(zh?'无匹配结果，请尝试重置。':'No matches. Try resetting the filters.');
    for(const field of fields) {
      if(field.value) url.searchParams.set(field.name,field.value);
      else url.searchParams.delete(field.name);
    }
    if(location.href!==url.href) history.replaceState(null,'',url);
  }
  form.oninput=filter;
  form.onsubmit=e=>{e.preventDefault();filter()};
  form.onreset=()=>setTimeout(filter,0);
  form.hidden=false;
  filter();
})();
