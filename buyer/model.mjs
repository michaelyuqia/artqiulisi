export const presets={2:[150,180,240],3:[80,120,200]}
export const cm=(n,u)=>u==='in'?n*2.54:n
export const measure=(n,u='cm')=>n==null?'—':Number(cm(n,u).toFixed(4))+' cm / '+(cm(n,u)/2.54).toFixed(2)+' in'
export const newLine=(o,intent='physical')=>({
 id:o.id,version:o.version,intent,quantity:1,size:null,unit:'cm',frame:'off',
 wallWidth:null,wallHeight:null,placement:'',notes:'',media:'',territory:'',duration:'',exclusive:'unsure'
})
export function issue(o,x){
 if(!o||o.version!==x.version)return 'changed'
 if(!['physical','usage'].includes(x.intent)||x.intent==='usage'&&!o.usage)return 'changed'
 if(!Number.isSafeInteger(x.quantity)||x.quantity>999999999||x.quantity<1||((o.tier===1||x.intent==='usage')&&x.quantity!==1))return 'quantity'
 if(!['cm','in'].includes(x.unit))return 'size'
 if(x.intent==='usage'&&!x.media.trim())return 'media'
 const fixed=o.tier===1||x.intent==='usage'
 if(fixed&&(x.size!==null||x.frame!=='off'))return 'changed'
 for(const k of ['size','wallWidth','wallHeight'])if(x[k]!==null&&(!Number.isFinite(x[k])||x[k]<=0))return k
 if(o.tier===3&&x.size!==null&&cm(x.size,x.unit)>200)return 'cap'
 if(x.size!==null&&ceiling(o)&&cm(x.size,x.unit)>ceiling(o))return 'limit'
 if(![...finishes(o),'off','consult'].includes(x.frame))return 'changed'
 return ''
}
export const lineProblem=(k,t)=>({
 purpose:t('Choose the project type shown for this work or remove it from this inquiry.','请选择该作品指定的咨询用途，或将其移出本次咨询。'),
 limit:t('This size exceeds the selected study limit.','尺寸超出本次示意范围。'),
 changed:t('This reference changed. Review it again or remove the line.','参考资料已变更，请重新核对或移除此项。'),
 quantity:t('Enter a positive whole quantity.','数量须为正整数。'),
 size:t('Enter a positive length or leave blank.','请填写正数或留空。'),
 wallWidth:t('Check wall width.','请核对墙面宽度。'),wallHeight:t('Check wall height.','请核对墙面高度。'),
 media:t('Describe the intended use.','请填写用途。'),
 cap:t('Tier 3 allows up to 200 cm / 78.74 in before framing. Choose a smaller size.','第 3 类作品装框前最长边不得超过 200 cm / 78.74 in，请选择较小尺寸。')
})[k]
export const frameName=(k,t)=>({A:t('Dark','深色'),B:t('Light wood','浅木色'),C:t('Warm metallic','暖金属色'),off:t('Artwork only','仅看作品'),consult:t('Studio guidance','请工作室建议')})[k]
export function node(tag,text,cls){
 const n=document.createElement(tag)
 if(text!=null)n.textContent=text
 if(cls)n.className=cls
 return n
}
export function button(label,act,cls=''){
 const b=node('button',label,cls);b.type='button';b.onclick=act;return b
}
export function field(label,key,value='',type='text',max=240){
 const l=node('label',label),i=node(type==='textarea'?'textarea':'input')
 i.name=key;i.value=value??''
 if(type!=='textarea')i.type=type
 if(type==='number'){i.step='any';i.inputMode='decimal'}else i.maxLength=max
 l.append(i);return l
}
export const ceiling=o=>o.tier===3?Math.min(200,o.maxCm??200):o.maxCm
export const studySizes=o=>presets[o.tier].filter(n=>!ceiling(o)||n<=ceiling(o))
export const finishes=o=>['A','B','C'].filter(k=>!o.frames||o.frames.includes(k))
export const fitsPurpose=(o,kind)=>!o?.audience||o.audience==='both'||o.audience===kind
