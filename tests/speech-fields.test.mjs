import assert from 'node:assert/strict'
import test from 'node:test'
import {speechFields} from '../staff/speech-fields.mjs'
import {audioFile} from '../staff/submission-voice.mjs'
const fields=t=>Object.fromEntries(speechFields(t).map(x=>[x.key,x.value]))
test('Chinese spoken information becomes reviewable intake fields',()=>{
 const raw='这件作品叫天坑，艺术家是司秋利，创作于二零一八年，尺寸二百四十厘米乘一百二十厘米，属于宇宙系列，材质是陶瓷浮雕，签名在右下角，我希望大家看到蓝色。'
 assert.deepEqual(fields(raw),{title:'天坑',maker:'司秋利',year:'2018',specs:'240 × 120 厘米',series:'宇宙系列',medium:'陶瓷浮雕',signature:'在右下角',context:'我希望大家看到蓝色。'})
 for(const row of speechFields(raw))assert.ok(raw.includes(row.quote))
 assert.equal(fields('這件作品叫飛天創作於二〇一八年尺寸是兩米乘一米').specs,'2 × 1 米')
 assert.equal(fields('这幅画叫力量创作于2019年材质是陶瓷尺寸是4.4米乘以2.3米').title,'力量')
 assert.equal(fields('尺寸是两点五米乘一米').specs,'2.5 × 1 米')
 assert.equal(fields('作品名是天坑').title,'天坑')
})
test('Do not infer rights, unverified dates, contradictory values or crate measurements',()=>{
 assert.deepEqual(fields('2017年拍卖。创作于2018年，创作于2019年。含框尺寸520乘260厘米，允许授权。'),{})
 assert.deepEqual(fields('可能创作于二零一八年。大概是210乘120厘米。'),{})
 assert.deepEqual(fields('尺寸是12乘30乘70厘米'),{})
 assert.ok(audioFile('folder/Memo-1.weba'))
 assert.ok(!audioFile('art.jpg'))
})
test('Natural phrasing keeps orientation and units as spoken',()=>{
 assert.deepEqual(fields('这件作品的名字叫力量，长四米四，宽两米三，采用的是陶瓷。'),{title:'力量',specs:'长四米四，宽两米三',medium:'陶瓷'})
})
