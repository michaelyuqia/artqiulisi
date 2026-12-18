// Interview prompts belong only to the five verified private Baker House folders.
export const bakerQuestions=[
 '最初是什么让您想做这件作品？ · What first inspired you to make this work?',
 '做这件作品时，哪一刻您到现在还记得？ · What moment from making it still stays with you?',
 '作品完成以后，有没有一段您特别想讲的经历？ · What story would you tell about its life after completion?',
 '如果您现在就站在观众身边，您会指给他看哪里？ · If you were standing beside a visitor, what would you point out?'
]
export function interviewStatus(f){
 if(!/^BH-0[1-5]$/.test(f?.card||''))return ''
 return f.info?.bakerInterview?.trim()?'访谈已记录 · Interview recorded':'访谈待补充 · Interview pending'
}
export function interviewEditor(form,f){
 form.querySelector('#baker-interview')?.remove()
 const status=interviewStatus(f)
 if(!status)return
 const panel=document.createElement('fieldset')
 panel.id='baker-interview'
 panel.className='wide'
 function add(tag,text){
  const n=document.createElement(tag)
  n.className='wide'
  n.textContent=text
  panel.append(n)
  return n
 }
 add('legend','贝克之家访谈 · Baker House interview')
 add('small','以下 4 题可合并回答。请在页面下方保存资料，回答仅供内部整理。 · Answer all four together and save details below. Responses stay private.')
 const list=add('ol','')
 for(const question of bakerQuestions){
  const item=document.createElement('li')
  item.textContent=question
  list.append(item)
 }
 const label=add('label','访谈回答或录音文件名 · Interview response or recording filename')
 const input=document.createElement('textarea')
 input.name='bakerInterview'
 input.rows=6
 input.maxLength=8000
 input.value=f.info?.bakerInterview||''
 label.append(input)
 form.prepend(panel)
}
