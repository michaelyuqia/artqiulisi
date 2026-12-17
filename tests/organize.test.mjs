import test from 'node:test';
import assert from 'node:assert/strict';
import {longest,sizeGroup,reference,arrange,classify} from '../staff/organize.mjs';
import {suggestions} from '../staff/dictation.mjs';
test('Measure by longest side, keeping ambiguous measurements separate',()=>{
 assert.equal(longest({specs:'240×120 cm'}),240);
 assert.equal(longest({specs:'520×260 cm / 530×270 cm'}),null);
 assert.equal(longest({height:420,width:1000,unit:'mm'}),100);
 assert.equal(longest({specs:'1.5 米 × 300厘米'}),300);
 assert.deepEqual([null,99,100,300,301].map(sizeGroup),['unknown','small','middle','middle','large']);
});
test('Year suggestions require reference and matching title, never size',async()=>{
 assert.equal((await reference('LIST-02','《生命》'))[0],2026);
 assert.equal((await reference('LIST-005','生命'))[0],2023);
 assert.equal(await reference('BH-03','天坑'),undefined);
 assert.equal(await reference('BH-03','飞天'),undefined);
 const folders=await classify([{card:'BH-01',info:{title:'《天坑》',specs:'240×120cm'}},{card:'BH-03',info:{title:'飞天',specs:'240×120cm'}},{card:'BH-02',info:{title:'无极',year:'2022年'}}]);
 assert.equal(folders[0].info.year,undefined);
 assert.deepEqual(arrange(folders,{order:'year'}).map(f=>f.sorting.year),['2022','2018','']);
 assert.equal(arrange(folders,{year:'2018'}).length,1);
});
test('Dictation only suggests explicit metadata',()=>{
 const d=suggestions('创作于2018年。材质是陶瓷，尺寸为240乘120厘米。');
 assert.equal(d.year,'2018');assert.equal(d.medium,'陶瓷');assert.equal(d.specs,'240×120厘米');
 assert.equal(suggestions('展览于2019年').year,'');
 assert.equal(suggestions('创作于2018年，完成于2020年').year,'');
});
import {applyChanges} from '../staff/selection.mjs';
test('Multi-select preserves measurements, earlier series, custom fields and source metadata',async()=>{
 const info={title:'A',series:'海、山',year:'2021',specs:'180×200cm',notes:'保留',coverTurns:2,unit:'cm'};
 const changed=applyChanges(info,{op:'add',tags:['山','火'],size:'large',year:'2025'});
 assert.equal(changed.series,'海、山、火');assert.equal(changed.specs,info.specs);
 assert.equal(changed.coverTurns,undefined);assert.equal(changed.notes,'保留');
 assert.equal(applyChanges(changed,{op:'remove',tags:['火']}).series,info.series);
 const list=await classify([{card:'A',info},{card:'B',info:changed}]);
 assert.equal(arrange(list,{series:['火','土'],year:['2021','2025'],size:['large']})[0].card,'B');
 assert.equal(arrange(list,{series:['山'],size:['middle','large']}).length,2);
});
import {folderGroups} from '../staff/organize.mjs';
test('Folders count a work once per series, preserve missing fields and separate sizes',()=>{
 const list=[{info:{series:'山、海、海'},sorting:{size:'small',year:'2024'}},{info:{series:'山'},sorting:{size:'middle',year:'2021',candidate:'2021'}},{info:{},sorting:{size:'unknown',year:''}}];
 assert.deepEqual(Object.fromEntries(folderGroups(list,'series')),{'山':2,'海':1,'':1});
 assert.deepEqual(folderGroups(list,'size'),[['small',1],['middle',1],['unknown',1]]);
 for(const [v,count] of folderGroups(list,'year'))assert.equal(arrange(list,{year:[v]}).length,count);
});
import {abbreviations,memo,matchesFolder} from '../staff/archive-id.mjs'
test('Numbers survive retagging and aliases are searchable',()=>{
 const f={card:'BH-01',archive:{number:'000001'},info:{series:'虎符系列、石斧、Ocean Waves、Fire'}}
 assert.deepEqual(abbreviations(f.info.series),['HF','SF','OW','FIRE'])
 assert.equal(memo(f),'000001 · HF / SF / OW / FIRE')
 assert(matchesFolder(f,'sf-000001'))
 f.info.series='无极'
 assert.equal(memo(f),'000001 · WJ')
 assert(matchesFolder(f,'BH-01'));assert(matchesFolder(f,'000001'));assert(!matchesFolder(f,'HF'))
})
