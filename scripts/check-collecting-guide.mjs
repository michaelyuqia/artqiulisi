// Check the generated public pages, with no network or buyer session.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
for(const zh of [false,true]){
 const html=route=>readFileSync('dist/'+(zh?'zh/':'')+route+'/index.html','utf8')
 const editions=html('editions')
 assert.match(editions,zh?/第三档[^<]*200 厘米（约 78\.74 英寸），不含外框/:/Tier 3[^<]*200 cm \(78\.74 in\) on the longest side, excluding the frame/)
 assert.doesNotMatch(editions,zh?/第三档[^<]*超过 2 米需分片/:/Above 2 m, joined panels/)
 assert.match(editions,zh?/第二档[^<]*7 米/:/Tier 2[^<]*7 m installations/)
 const contact=html('inquiries')
 assert.ok(contact.includes('href="/studio/?entry=collector'+(zh?'&amp;lang=zh':'')+'"'))
 assert.match(contact,zh?/不生成咨询回执/:/no tracking number/)
 assert.match(contact,/<form class="inquiry-form"[^>]+action="mailto:/)
 assert.ok(contact.indexOf('id="track-title"')<contact.indexOf('<form class="inquiry-form"'))
}
console.log('PASS English and Chinese guides, Tier 2, Tier 3, private Salon entry and mail drafts')
