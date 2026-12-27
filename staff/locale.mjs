// Translate interface labels only. Keep form values, evidence and artwork records intact.
const toggle=document.getElementById('locale')
const entryParams = new URLSearchParams(globalThis.location?.search)
const entryLanguage = entryParams.get('entry') === 'collector' && entryParams.get('lang') === 'zh' ? 'zh' : ''
let zh=(entryLanguage||localStorage.getItem('studio-language')||navigator.language).startsWith('zh')
const custom={
 'Studio archive':'工作室档案','Photography':'摄影上传','Collector':'藏家','Checking connection…':'正在连接…',
 'Signed out.':'已退出。','Active':'已启用','Disabled':'已停用',
 'Admin manages the archive and accounts. Photographers see their own submissions. Collectors have no access to internal records.':'管理员管理档案和账户，摄影师只能查看自己的提交，藏家无法访问内部档案。'
}
const en={
 '选取已上传的照片，核对后补充资料。同一件作品只登记一次。':'Review existing photos and complete each record once.',
 '搜索作品、摄影师或编号':'Search by work, photographer or ID','＋ 新建提交':'+ New submission','全部档案':'All records','需核验':'Needs review','来自提交':'Submissions','已有通过照片':'Approved photos','全部提交人':'All contributors','按提交人筛选':'Filter by contributor','未归档照片':'Unfiled photos','刷新 ↻':'Refresh ↻','正在读取摄影档案…':'Loading photos…',
 '暂无匹配档案。可切换筛选条件，或新建提交。':'No matches. Change filters or start a submission.',
 '系列':'Series','年份':'Year','全部尺寸':'All sizes','全部年份':'All years','未分系列':'Unassigned','缺失或待核':'Unknown or unverified','小 → 大':'Smallest first','大 → 小':'Largest first','年份 · 新 → 旧':'Newest first','年份 · 旧 → 新':'Oldest first','最近更新':'Recently updated','重置':'Reset','添加系列':'Add series','替换系列':'Replace series','移出系列':'Remove series','清空系列':'Clear series','选择':'Select','取消':'Cancel','全选':'Select all','清空':'Clear',
 '暂无已分享作品':'No works shared yet','本页仅为藏家预留。作品与证书查阅功能将在后续开放。':'Access to works and certificates will be available later.',
 '例如《天坑》或拍摄批次':'Artwork title or shoot reference','作品 ID / 临时编号，可留空':'Optional work ID','摄影师或工作室':'Photographer or studio','拍摄日期、作品状况或需要管理员核对的地方':'Date, condition or review notes','图片名称':'Photo name','选择角度':'Select a view','移除':'Remove','载入中…':'Loading…','← 全部档案':'← All records','建立档案并核验':'Create and review record','摄影档案 · 调整角度或退回':'Media · Adjust angle or return'
}
const originals=new WeakMap()
function translate(raw){
 const key=raw.trim()
 if(custom[key])return zh?custom[key]:key
 if(en[key])return zh?key:en[key]
 const count=key.match(/^(全部档案|需核验|来自提交|已有通过照片)\s+(\d+)$/)
 if(count)return (zh?count[1]:en[count[1]])+' '+count[2]
 const pair=key.split(/\s+·\s+/)
 if(pair.length!==2||pair.some(x=>!x))return raw
 const cn=pair.map(x=>/[\u3400-\u9fff]/.test(x))
 if(cn[0]===cn[1])return raw
 return pair[cn[0]===zh?0:1]
}
function render(x){
 const text=x.nodeType===3, parent=text?x.parentElement:x
 if(!parent||parent.nodeType!==1||parent.closest('.literal,#identity,script,style,textarea,figcaption,.flow-grid,.folder-grid,#assignments,.results,option:not([value])'))return
 const attr=text?'data':'placeholder'
 if(!text&&!parent.hasAttribute('placeholder'))return
 let prev=originals.get(x)
 const raw=prev&&prev.value===x[attr]?prev.raw:x[attr]
 const value=translate(raw)
 if(value!==x[attr]){originals.set(x,{raw,value});x[attr]=value}
}
function walk(root){
 render(root)
 if(root.nodeType!==1)return
 const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT)
 while(w.nextNode())render(w.currentNode)
}
function update(){
 document.documentElement.lang=zh?'zh-CN':'en'
 toggle.textContent=zh?'English':'中文'
 walk(document.body)
}
toggle.onclick=()=>{zh=!zh;localStorage.setItem('studio-language',zh?'zh':'en');update()}
update()
new MutationObserver(records=>{
 for(const r of records)if(r.type==='childList')r.addedNodes.forEach(walk);else render(r.target)
}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder']})
