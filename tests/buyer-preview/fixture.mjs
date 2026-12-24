// TEST ONLY. Single synthetic buyer, tab-local persistence, no network or real identity.
// The entry point for a production build must never import this module.
const storageKey = 'qs.preview.buyer.08'
const defaultUser = {id:'0259386d-0953-40e2-9cb6-d24bf340ee47', email:'buyer@example.invalid'}
const copy = value => structuredClone(value)
const now = () => new Date().toISOString()
const reject = message => { throw Error(message) }

// The review fixture contains layout records only. Never illustrate an unverified work.
function studies(){
 return [
  {id:'study-original',tier:1,source:'study-delta',en:'Original format',zh:'原作尺寸示例',width:280,height:170},
  {id:'study-collector',tier:2,source:'study-delta',en:'Collector format',zh:'典藏尺寸示例',width:280,height:170},
  {id:'study-edition',tier:3,source:'study-ember',en:'Edition format',zh:'限量尺寸示例',width:null,height:null}
 ].map(x=>({
  version:1,image:'',overlay:x.tier>1,role:'Layout only / 仅示意尺寸',unit:'cm',year:'',series:'',
  mode:x.tier===1?'inquiry':'interest',usage:x.tier!==2,
  storyEn:'This layout has no approved photograph.',storyZh:'此尺寸示例暂未关联经核准的作品图片。',
  medium:'',termsEn:'Dimensions for review only. No artwork or rights are offered.',
  termsZh:'仅用于测试尺寸，不涉及作品出售或授权。',...x
 }))
}

const initial = () => ({
  signedIn:false, registered:true, draft:{rev:0,project:null},
  requests:[], retry:[], versions:{}, hidden:[]
})
const terminal = new Set(['withdrawn','declined','closed'])
const keyPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const canonical = x => JSON.stringify(x,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)
  ?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value)
const projectKeys = ['kind','locale','city','org','saved','items']
const textKeys = ['placement','notes','duration','exclusive','territory','media']
const itemKeys = ['id','version','quantity','frame','intent','size','wallWidth','wallHeight','unit',...textKeys]
function invalidFields(obj, allowed, text, max){
  return !obj || Object.keys(obj).some(k=>!allowed.includes(k) ||
    text.includes(k) && (typeof obj[k]!=='string'||obj[k].length>max))
}
function validate(project, catalog, sending) {
  if(invalidFields(project,projectKeys,['city','org'],300)||!['commercial','collector'].includes(project.kind)
    ||!['en','zh'].includes(project.locale)||!Array.isArray(project.items)
    ||('saved' in project&&!Array.isArray(project.saved)))reject('Invalid project')
  const saved=project.saved??[]
  if(project.items.length>40||saved.length>200||sending&&!project.items.length)reject('Invalid item count')
  if(saved.some(id=>!catalog.some(x=>x.id===id)))reject('Selection changed')
  return project.items.map((item,i)=>{
    if(invalidFields(item,itemKeys,textKeys,2000))reject('Invalid request line')
    const row=catalog.find(x=>x.id===item.id)
    if(!row||item.version!==row.version)reject('Selection changed')
    const {image,...snapshot}=row
    const {intent,size,unit,quantity,frame,wallWidth,wallHeight}=item
    if(!['physical','usage'].includes(intent)||!['off','A','B','C','consult'].includes(frame)
        ||!['yes','no','unsure'].includes(item.exclusive??'unsure')
        ||!['cm','in'].includes(unit)||!Number.isSafeInteger(quantity)||quantity<=0||quantity>999999999)
      reject('Invalid request line')
    if([size,wallWidth,wallHeight].some(v=>v!=null&&(!Number.isFinite(v)||v<=0)))reject('Invalid measurement')
    if((snapshot.tier===1||intent==='usage')&&(size!=null||frame!=='off'))reject('Invalid customization')
    if(intent==='usage'&&(!snapshot.usage||!item.media?.trim()))reject('Invalid image use')
    if(snapshot.tier===1&&intent==='physical'&&quantity!==1)reject('Invalid original quantity')
    if(snapshot.tier===3&&size!=null&&size*(unit==='in'?2.54:1)>200)reject('Invalid measurement')
    snapshot.demoVersion=1
    snapshot.demoFinish=({A:'Dark',B:'Light wood',C:'Warm metallic'})[frame]??null
    return {line:i+1,status:'submitted',snapshot,messages:[]}
  })
}

export function fixture(storage,{guided=false,references=null,user=defaultUser}={}){
  const samples=references??studies()
  const sessionKey=references?'qs.rehearsal.tiankeng.09d':storageKey
  if(guided&&!references)samples.push({...samples[0],id:'study-pending',source:'study-proof',en:'Studio proof',zh:'测试样张',
    storyEn:'A fictional approval exercise.',storyZh:'仅用于模拟核准流程。'})
  const team=['sample-studio@example.invalid','sample-reviewer@example.invalid']
  let reviewer=team[0]
  let store
  try {store=storage??globalThis.sessionStorage} catch {/* Local file sandbox. */}
  let state=JSON.parse(store?.getItem(sessionKey)??'null')||initial()
  function commit(next){
    store?.setItem(sessionKey, JSON.stringify(next))
    state=next
  }
  const session=()=>state.signedIn?{user:copy(user)}:null
  const listeners=new Set()
  function notify(event){for(const listener of listeners) listener(event,session())}
  const visibility=x=>state.visibility?.[x.id]??{decision:x.id==='study-pending'?'pending':'open',stamp:'0'}
  const catalog=()=>samples.filter(x=>!state.hidden.includes(x.id)&&visibility(x).decision==='open').map(x=>({...x,version:state.versions[x.id]??1}))
  let offline=false,failNext='',loseReceipt=false
  function mock(name,p){
    const {op,id,project,rev,key}=p
    if(references&&!state.signedIn)reject('Sign in required')
    if(name==='qs_buyer'&&op==='catalog')return catalog().filter(o=>p.reference==null||o.id===p.reference)
    if(!state.signedIn)reject('Sign in required')
    if(name==='qs_buyer'&&op==='account')return {collector:state.registered}
    if(name==='qs_portal'){
      if(!op||op==='mine')return state.registered?{state:'registered',role:'collector'}:{}
      if(op==='apply'&&p.role==='collector'&&!state.registered&&p.person?.trim().length>=2){
        commit({...state,registered:true,person:p.person.trim(),registeredAt:now()})
        return {state:'registered'}
      }
    }
    if(name!=='qs_buyer'||!state.registered)reject('Access denied')
    if(op==='lookup')return {id:state.retry.find(x=>x.key===key)?.id??null}
    if(op==='draft')return state.draft
    if(op==='receipt'){
      const r=state.requests.find(x=>x.id===id)??reject('Access denied')
      const live=catalog()
      const recent=copy(r)
      if(p.recent)for(const l of recent.lines)if(l.messages.length>12){l.messages=l.messages.slice(-12);l.older=true}
      return {...recent,inactive:r.lines.filter(l=>!live.some(o=>o.id===l.snapshot.id&&o.version===l.snapshot.version)).map(l=>l.line)}
    }
    if(op==='earlier'){
      const messages=state.requests.find(x=>x.id===id)?.lines.find(l=>l.line===p.line)?.messages
      const i=messages?.findIndex(x=>x.rev===p.before)
      if(!(i>0))reject('Access denied')
      return {messages:messages.slice(Math.max(0,i-12),i),older:i>12}
    }
    if(op==='history'){
      const start=p.before?state.requests.findIndex(x=>x.id===p.before)+1:0
      if(p.before&&!start)reject('Access denied')
      return {more:state.requests.length>start+12,rows:state.requests.slice(start,start+12)
       .map(({id,created,lines})=>({id,created,lines:lines.map(({status,snapshot:{en,zh}})=>({status,snapshot:{en,zh}}))}))}
    }
    if(op==='mine')return {draft:state.draft,requests:state.requests}
    if(op==='save'||op==='submit'){
      const sending=op==='submit'
      if(sending){
        if(!keyPattern.test(key))reject('Invalid retry key')
        const found=state.retry.find(x=>x.key===key)
        if(found){
          const prior=state.requests.find(x=>x.id===found.id)
          if(canonical(prior.project)!==canonical(project))reject('Retry conflict')
          return prior
        }
      }
      if(rev!==state.draft.rev)reject('Stale version')
      const lines=validate(project,catalog(),sending)
      const draft={rev:rev+1,project:sending?(project.saved?.length?{...project,items:[],city:'',org:''}:null):project}
      if(!sending){commit({...state,draft});return draft}
      const receipt={id:crypto.randomUUID(),rev:1,created:now(),project,lines}
      commit({...state,draft,requests:[receipt,...state.requests],retry:[...state.retry,{key,id:receipt.id}]})
      if(loseReceipt){loseReceipt=false;reject('Network unavailable')}
      return receipt
    }
    if(op==='reply'||op==='withdraw')return message(id,rev,p.line,p.text,'buyer',op==='withdraw')
    reject('Access denied')
  }
  function message(id,rev,n,value,by,withdraw=false){
    if(!state.signedIn||!state.registered)reject('Access denied')
    const next=copy(state)
    const receipt=next.requests.find(x=>x.id===id)
    if(!receipt)reject('Access denied')
    if(rev!==receipt.rev)reject('Stale version')
    const line=receipt.lines.find(x=>x.line===n)
    if(!line)reject('Invalid line')
    if(terminal.has(line.status))reject('Closed line')
    const text=withdraw||typeof value!=='string'?'':value.trim()
    if(!withdraw&&(!text||[...text].length>2000))reject('Invalid message')
    if(text)line.messages.push({by,text,at:now(),rev:receipt.rev+1})
    line.status=withdraw?'withdrawn':by==='studio'?'needs_info':'review'
    receipt.rev++
    commit(next)
    return copy(receipt)
  }
  // The role switch is available only to the synthetic preview harness.
  function ownerRecord(r){
    const row=copy(r)
    delete row.project.saved
    const record=state.staff?.[r.id]
    row.contactId='sample-contact';row.email=user.email;row.person=state.person||'Sample buyer'
    row.coordinator=record?.owner;row.canRespond=row.coordinator===reviewer
    row.assignees=team.filter(x=>x!==row.coordinator).map(email=>({email,uid:email}))
    row.assignments=copy(record?.assignments||[])
    row.lines.forEach(l=>{
      const info=record?.lines[l.line]
      l.archive={code:references?'QA-008':l.snapshot.tier===3?'SAMPLE-D-002':'SAMPLE-O-001',kind:l.snapshot.tier===3?'D':'O',series:'Study',version:1,submittedVersion:'1',visibility:'active'}
      l.review=copy(info?.review||[]);l.notes=copy(info?.notes||[])
      l.reminders=copy(info?.reminders||[]);l.followUp=l.reminders.at(-1)?.due
      if(info?.status&&l.status==='review'&&info.rev>(l.messages.at(-1)?.rev||0))l.status=info.status
      l.changed=!catalog().some(o=>o.id===l.snapshot.id&&o.version===l.snapshot.version)
    })
    return row
  }
  function staffAction(p){
    if(p.op==='sources')return {controls:true,sources:[],offers:samples.map(x=>({
      ...x,...visibility(x),code:references?'QA-008':x.id==='study-pending'?'SAMPLE-O-003':x.tier===3?'SAMPLE-D-002':'SAMPLE-O-001',
      version:state.versions[x.id]||1,eligible:!state.hidden.includes(x.id),retired:state.hidden.includes(x.id),
      active:!state.hidden.includes(x.id)&&visibility(x).decision==='open'}))}
    if(p.op==='visibility'){
      const all=staffAction({op:'sources'}).offers
      const o=all.find(x=>x.id===p.id)
      if(!p.confirmed||!o?.eligible||o.version!==p.version||o.stamp!==p.stamp||
        ({pending:'approve',approve:'open',open:'hide',hide:'open'})[o.decision]!==p.decision)reject('Stale version')
      const paths=all.filter(x=>x.active&&x.code===o.code)
      const changes=p.decision==='hide'?paths:[o]
      if(p.decision==='hide'&&(Object.keys(p.paths||{}).length!==paths.length||
        paths.some(x=>p.paths[x.id]?.[0]!==x.version||p.paths[x.id]?.[1]!==x.stamp)))reject('Stale version')
      const next={...state,visibility:{...state.visibility}}
      for(const x of changes)next.visibility[x.id]={decision:p.decision,stamp:String(Number(x.stamp)+1)}
      commit(next);return {ok:true}
    }
    if(p.op==='retire'){
      if(!p.confirmed||!catalog().some(x=>x.id===p.id&&x.version===p.version))reject('Stale version')
      commit({...state,hidden:[...state.hidden,p.id]});return {ok:true}
    }
    if(p.op==='contacts'){
      const rows=staffAction({op:'list'}).filter(c=>
       (!p.contact||p.contact===c.id&&state.requests.some(r=>r.id===p.receipt))&&
       (!p.state||p.state==='all'||p.state===c.state)&&
       (!p.search||[c.email,c.person].join(' ').toLowerCase().includes(p.search.toLowerCase())))
      return {rows,state:p.state||'all',more:false}
    }
    if(p.op==='list')return state.registered&&state.signedIn?[{
      id:'sample-contact',email:user.email,person:state.person||'Sample buyer',requested:'collector',
      state:'registered',current:'collector',created:state.registeredAt||state.requests.at(-1)?.created||now()
    }]:[]
    if(p.op==='case')return ownerRecord(state.requests.find(x=>x.id===p.id)??reject('Access denied'))
    if(p.op==='queue'){
      if(p.contact&&p.contact!=='sample-contact')return []
      const offset=p.before?state.requests.findIndex(x=>x.id===p.before)+1:0
      return state.requests.slice(offset,offset+21).map(ownerRecord)
    }
    const next=copy(state),r=next.requests.find(x=>x.id===p.id)
    if(!r||p.rev!==r.rev)reject('Stale version')
    const staff=next.staff??={}
    if(p.op==='claim'){
      if(staff[r.id])reject('Already assigned')
      staff[r.id]={owner:reviewer,lines:{},assignments:[{by:reviewer,to:reviewer,at:now()}]}
    }else if(p.op==='assign'){
      const record=staff[r.id]
      if(record?.owner!==reviewer||!p.confirmed||!team.includes(p.to)||p.to===reviewer||!p.text.trim())reject('Access denied')
      record.owner=p.to;record.assignments.push({by:reviewer,to:p.to,at:now(),reason:p.text})
    }else{
      const record=staff[r.id],l=r.lines[p.line-1]
      if(record?.owner!==reviewer||!l||terminal.has(l.status))reject('Closed line')
      const info=record.lines[p.line]??={notes:[],review:[]}
      const event={...p,at:now(),by:record.owner}
      if(p.op==='follow'){
        const log=info.reminders??=[]
        log.push({...event,due:p.done?null:p.due})
      }else if(p.op==='note'){info.rev=r.rev+1;info.notes.push(event);info.status=p.status;l.status='review'}
      else if(p.op==='review'){info.review.push(event);info.status=l.status='review'}
      else if(p.op==='publish'&&p.confirmed&&p.text.trim()){
        l.messages.push({by:'studio',at:now(),text:p.text,rev:r.rev+1});l.status=p.status;info.status=null
      }else reject('Access denied')
    }
    r.rev++;commit(next)
    return ownerRecord(r)
  }
  return {
    canView:()=>!!session()&&catalog().length>0,
    staffAction,team:[...team],switchOwner(id){if(!team.includes(id))reject('Access denied');reviewer=id},
    async rpc(name,args={}){
      try{
        const p=copy(args.p??args)
        if(offline||failNext&&p.op===failNext){failNext='';reject('Network unavailable')}
        return {data:copy(mock(name,p)),error:null}
      }catch(err){return {data:null,error:{message:err.message}}}
    },
    auth:{
      async getSession(){return {data:{session:session()},error:null}},
      async getUser(){return {data:{user:session()?.user??null},error:null}},
      async signOut(){
        reviewer=team[0];commit(initial())
        notify('SIGNED_OUT')
        return {error:null}
      },
      onAuthStateChange(listener){
        listeners.add(listener)
        return {data:{subscription:{unsubscribe:()=>listeners.delete(listener)}}}
      }
    },
    signIn({newAccount=false,startHidden=false}={}){
      if(references&&startHidden&&!state.signedIn)commit({...state,visibility:Object.fromEntries(samples.map(x=>[x.id,{decision:'pending',stamp:'0'}]))})
      commit({...state,signedIn:true,registered:!newAccount})
      notify('SIGNED_IN')
      return session()
    },
    simulateReply(id=state.requests[0]?.id,line=1){
      const r=state.requests.find(x=>x.id===id)
      const zh=r?.project.locale==='zh'
      return message(id,r?.rev,line,zh?'模拟回复：请问您希望在哪个空间陈列？':'Sample reply: Where would you like to display the piece?', 'studio')
    },
    offline(value=true){offline=value},
    failNext(op='submit'){failNext=op},
    loseReceipt(){loseReceipt=true},
    bump(id){commit({...state,versions:{...state.versions,[id]:(state.versions[id]??1)+1}})},
    retire(id){commit({...state,hidden:[...state.hidden,id]})},
    reset(){offline=false;failNext='';loseReceipt=false;commit(initial());notify('SIGNED_OUT')}
  }
}

export function simulateReply(client,id,line=1){return client.simulateReply(id,line)}
