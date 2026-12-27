// Local browser exercise only. Never imported by the public bundles.
import {fixture} from './buyer-preview/fixture.mjs'
import {mount} from '../buyer/app.mjs'
import {newLine} from '../buyer/model.mjs'
const report=document.createElement('output')
document.body.prepend(report)
const checks=[]
const ok=(x,label)=>{if(!x)throw Error(label);checks.push(label)}
const tick=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
const buttons=()=>[...document.querySelectorAll('button')]
const click=async label=>{
 const target=buttons().find(x=>x.textContent.startsWith(label))
 if(!target)throw Error('Missing '+label)
 target.click()
 await tick()
}
const fits=label=>ok(document.documentElement.scrollWidth<=innerWidth+1,label+' width '+innerWidth)
async function check(){
try{
 const c=fixture({getItem:()=>null,setItem:()=>{}})
 c.signIn()
 const rpc=async p=>(await c.rpc('qs_buyer',{p})).data
 const o=(await rpc({op:'catalog'}))[2]
 const project={kind:'collector',locale:'en',items:[{...newLine(o),size:200,frame:'B'}]}
 for(let rev=0;rev<13;rev++)ok((await rpc({op:'submit',project,rev,key:crypto.randomUUID()}))?.id,'sample '+rev)
 const calls=[],request=c.rpc
 c.rpc=(name,args)=>{calls.push(args.p.op);return request(name,args)}
 await mount(c,true)
 ok(!calls.includes('mine')&&!calls.includes('history')&&calls.includes('draft'),'sign-in only fetches draft')
 await click('My requests')
 const count=()=>document.querySelectorAll('main article').length
 ok(count()===12,'12 summaries')
 fits('list')
 c.failNext('history')
 await click('Load older')
 ok(count()===12&&document.querySelector('#message').textContent.includes('unchanged'),'failed paging preserves results')
 await click('Load older')
 ok(count()===13&&document.activeElement===buttons().at(-1),'focus first added receipt')
 c.failNext('receipt')
 await click('View receipt')
 ok(count()===13,'failed detail preserves history')
 await click('View receipt')
 ok(calls.at(-1)==='receipt'&&document.querySelector('main textarea'),'detail loaded on demand')
 fits('detail')
 const field=document.querySelector('main textarea')
 field.value='Synthetic follow up'
 field.dispatchEvent(new Event('input',{bubbles:true}))
 c.simulateReply()
 await click('Send reply')
 ok(document.querySelector('#message').textContent.includes('unconfirmed'),'conflict explained')
 await click('Refresh messages')
 ok(document.querySelector('main textarea').value===field.value&&document.body.innerText.includes('Sample reply'),'message kept on refresh')
 await click('Send reply')
 ok(document.body.innerText.includes('Synthetic follow up'),'reviewed retry')
 await click('← Back')
 ok(count()===13,'back retains loaded history')
 c.retire(o.id)
 await click('View receipt')
 ok(document.body.innerText.includes('no longer in the current catalog'),'historical reference labeled')
 await click('Explore')
 await click('Refresh catalog')
 ok(!document.body.innerText.includes(o.en),'retired offering removed')
 await click('My requests')
 const [first,second]=await rpc({op:'catalog'})
 const multi=await rpc({op:'submit',rev:13,key:crypto.randomUUID(),project:{...project,items:[newLine(first),newLine(second)]}})
 c.simulateReply(multi.id,2)
 await click('Refresh')
 const status=document.querySelector('.request-controls select')
 status.value='needs_info';status.dispatchEvent(new Event('change'))
 const query=document.querySelector('.request-controls input')
 query.value=second.zh;query.dispatchEvent(new Event('input',{bubbles:true}))
 ok(count()===1&&document.querySelector('.request-jump').textContent.startsWith('#2'),'bilingual item search')
 await click('#2')
 ok(document.activeElement.closest('article')?.dataset.receiptLine==='2','question focused in the right thread')
 await click('← Back')
 ok(count()===1&&document.querySelector('.request-controls input').value===second.zh,'back keeps filters')
 await click('Clear filters')
 ok(count()===12,'reset loaded requests')
 await click('中文')
 ok(document.body.innerText.includes('加载更早的咨询'),'localized history')
 fits('Chinese')
 await click('退出')
 ok(!document.querySelector('main textarea')&&!document.body.innerText.includes('Synthetic follow up'),'clears private content')
 report.textContent='PASS '+checks.length+' checks at '+innerWidth+'px'
}catch(e){report.textContent='FAIL '+innerWidth+' '+e+' '+e.stack}
}
check()
