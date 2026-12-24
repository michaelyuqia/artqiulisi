// LOCAL ONLY. This module cannot accept a connection string or a hosted client.
import {PGlite} from '@electric-sql/pglite'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {populateDisposableFixture} from '../buyer-seed.mjs'
import {controls09,testStorage} from '../buyer-visibility.mjs'
import {release} from '../../scripts/buyer-release13.mjs'
import {references,digest,key} from './catalogue09.mjs'
import {delivery} from './linked-scope.mjs'

export const photo=readFileSync(new URL('../../public/artworks/tiankeng-panel.webp',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(photo),digest)
const revision=sha(release)
assert.equal(revision,'6b68fd82f9f845f6b1cdf01b53c68aaf2b1fd544d5464ebfc55e665cece1b95c')

async function initialize(db,edition){
 const data=await populateDisposableFixture(db,d=>d.exec(testStorage),release,null,{emptyArchive:true})
 const {q,rpc,portal,user,change}=await controls09(data,false)
 for(const i of [2,3]){
  await user(i)
  await portal({op:'apply',role:'collector',person:i===2?'Collector A':'Collector B'})
 }
 await user(1)
 // One existing catalogue image. The registration and all offers are synthetic.
 const register=async(parent)=>{
  const card=parent?'QA-DESIGN':'QA-ORIGINAL'
  const source='intake/'+(edition&&!parent?sha('local-parent-fixture'):digest)+'.webp'
  await q('select public.qs_save_folder($1,0,$2)',[card,{title:'天坑',titleEn:'Stone from Space',width:'240',height:'120',unit:'cm',medium:'Ceramic',year:'2018',description:'Private fixture description'}])
  await db.exec('reset role')
  await db.query("insert into storage.objects(bucket_id,name,user_metadata) values('archive-private',$1,$2)",[source,{card}])
  if(!parent)await db.query("insert into storage.objects(bucket_id,name) values('show-images',$1)",[key])
  await user(1)
  await q("select public.qs_check_photo($1,0,$2,'front','accepted','') v",[source,card])
  const inspected=await q("select public.qs_registration($1,'inspect','{}') v",[card])
  const {code}=await q("select public.qs_registration($1,'create',$2) v",[card,{token:inspected.token,confirmed:true,kind:parent?'D':'O',target:parent,series:'QS-TEST',reason:'Local rehearsal only'}])
  return code
 }
 const original=await register()
 // Respect the existing composition exclusion between tiers 2 and 3.
 const code=edition?await register(original):original
 const s=(await rpc({op:'sources'})).sources.find(o=>o.code===code)
 for(const tier of edition?[3]:[1,2]){
  const {id,storyEn,storyZh,termsEn,termsZh}=references()[tier-1]
  await rpc({op:'offer',id,code,image:key,token:s.token,version:0,tier,overlay:tier>1,source:'private-study',termsEn,termsZh,storyEn,storyZh,usage:false,confirmed:true})
  if(tier===1)continue
  const a=(await rpc({op:'contacts',scope:'buyers'})).rows.find(c=>c.email==='user2@example.invalid')
  await rpc({...await change(id,'approve'),settings:{maxCm:edition?200:240,frames:['A','B','C']},recipients:[{contact:a.id,email:a.email,purpose:'both'}]})
  await rpc(await change(id,'open'))
 }
 await db.exec('reset role;create table local_marker(revision text,edition boolean)')
 await db.query('insert into local_marker values($1,$2)',[revision,edition])
}

export async function openDatabase({edition=false,persist=false}={}){
 const dir=fileURLToPath(new URL('../../../linked16-'+(edition?'edition':'studio'),import.meta.url))
 const fresh=!persist||!existsSync(dir)
 if(persist&&fresh)mkdirSync(dir,{mode:0o700})
 if(!fresh&&!existsSync(dir+'/PG_VERSION'))throw Error('Unrecognized directory. Preserving existing data.')
 const db=new PGlite(persist?dir:undefined)
 try{
  if(fresh)await initialize(db,edition)
  assert.deepEqual((await db.query('select * from local_marker')).rows,[{revision,edition}])
 }catch(e){await db.close();throw e}
 return delivery(db)
}

// Always start empty. Never export the on-disk database or accept external records.
export async function rehearsalSnapshot(edition){
 const db=new PGlite()
 try{
  await initialize(db,edition)
  return await db.dumpDataDir('gzip')
 }finally{await db.close()}
}
