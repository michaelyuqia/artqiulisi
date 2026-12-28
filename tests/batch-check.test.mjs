import test from 'node:test'
import assert from 'node:assert/strict'
import {classify,selectUnique,visibleHashes,groupUploads,saveGroup} from '../staff/batch-intake.mjs'
const a='a'.repeat(64),b='b'.repeat(64)
test('editable shot suggestions and conservative grouping',()=>{
 assert.deepEqual(['正面局部.jpg','BH-01-side.jpg','签名.jpg','背面.png','front_02.jpg','unknown.jpg','品相.jpg','标尺.png','安装.jpg'].map(classify),['detail','side','signature','back','front','other','condition','scale','installation'])
 assert.equal(groupUploads(['000012侧面.jpg','000012细节.png','IMG.jpg','IMG.jpg'].map(name=>({name,size:2}))).items.length,3)
})
test('visible archive pagination, documents and lookup failure',async()=>{
 const deps={allowed:()=>true,client:{rpc:async(name,{p_offset})=>({data:name==='qs_my_uploads'?[]:p_offset?[{path:'intake/'+a+'.jpeg',card:'BH'}]:Array(41).fill({path:'old.jpg'})})},
 rpc:async q=>q.p_id?{files:[{path:'intake/user/id/'+b+'.pdf'}]}:[{id:'1',title:'Draft'}]}
 assert.deepEqual([...await visibleHashes(deps,true)],[[a,'BH'],[b,'Draft']])
 await assert.rejects(visibleHashes({...deps,client:{rpc:async()=>({error:true})}},false),/archive/)
})
test('skip archived and renamed copies, reassign deselected items, preserve saved owners',()=>{
 const row=(file,digest)=>({label:file,parts:[{file,digest}],use:{checked:true}})
 const rows=[row('A.jpg',a),row('B.jpg',b),row('copy.jpeg',b)]
 const known=new Map([[a,'BH']])
 assert.equal(selectUnique(rows,known),2)
 assert.deepEqual(rows.map(r=>r.files),[[],['B.jpg'],[]])
 rows[1].use.checked=false
 selectUnique(rows,known)
 assert.deepEqual(rows[2].files,['copy.jpeg'])
 rows[2].id='saved';rows[1].use.checked=true
 selectUnique(rows,known)
 assert.deepEqual(rows[1].files,[])
})
test('manual category reaches storage and hash is reused',async()=>{
 const file={name:'front.jpg',size:3},item=groupUploads([file]).items[0],files=[]
 item.parts=[{file,digest:a,select:{value:'detail'}}]
 await saveGroup(item,{hash:async stored=>{assert.notEqual(stored,file);return a},user:'me',active:()=>true,rpc:async()=>({id:'1',author:'me',files}),client:{storage:{from:()=>({download:async()=>({data:{size:3}}),upload:async(path,f,opts)=>{
 assert.equal(opts.metadata.shot,'detail');assert.equal(opts.upsert,false);files.push({path});return {}
 }})}}})
 assert.equal(files[0].path,'intake/me/1/'+a+'.jpg')
})
