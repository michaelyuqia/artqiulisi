import {salon} from './salon.mjs'
const nav=document.querySelector('nav')
const toggle=document.createElement('button')
const home=document.createElement('a')
nav.append(home,toggle)
function render(lang){
 const zh=lang==='zh'
 document.documentElement.lang=zh?'zh':'en'
 document.title=zh?'藏家雅集 | 司秋利工作室':'The Collector’s Salon | Qiuli Si Studio'
 home.href=zh?'/zh/':'/'
 home.textContent=zh?'返回主站':'Studio home'
 toggle.textContent=zh?'English':'中文'
 toggle.onclick=()=>render(zh?'en':'zh')
 salon(document.querySelector('main'),lang)
}
render(new URLSearchParams(location.search).get('lang')==='zh'?'zh':'en')
