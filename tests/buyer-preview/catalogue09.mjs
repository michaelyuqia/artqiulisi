// Only used by the protected owner rehearsal. These are three simulated inquiry
// paths against ONE catalogue illustration, never three registry records.
export const digest='9a9b6f0947e434ec1fcc32ca06379c8d30846b6588cecb673542a1a8a3d88a24'
export const key='buyer/'+digest+'.webp'
export function references(){
 return [1,2,3].map(tier=>({
  id:'tiankeng-t'+tier,source:'qs-c-008',tier,version:1,image:key,overlay:tier!==1,
  en:'Stone from Space',zh:'天坑',medium:'Ceramic · 陶瓷',year:'2018',series:'',
  width:240,height:120,unit:'cm',role:'Studio catalogue, p. 10 · 工作室图册第 10 页',
  mode:tier===1?'inquiry':'interest',usage:false,
  storyEn:'Qiuli Si, 2018. See the ceramic relief in full, including its irregular upper edge.',
  storyZh:'司秋利，2018 年。图中保留了陶瓷浮雕完整的轮廓，可见上缘的起伏。',
  termsEn:tier===1?'Catalogue reference only. No offer or reservation.':'Scale and frame study only. No edition is offered.',
  termsZh:tier===1?'仅供图册参考，不涉及出售或预订。':'仅演示尺寸与配框，不代表已有版次。'
 }))
}
export function rehearsalStorage(bytes,allowed){
 return {from:bucket=>({async download(path){
  if(bucket!=='show-images'||path!==key||!allowed())return {error:Error('Unavailable')}
  // The shared displayFile reader checks this blob against the pinned digest.
  return {data:bytes}
 }})}
}
