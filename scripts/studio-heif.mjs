// Build-time only. No visitor requests to external services.
import {createHash} from 'node:crypto'
import {writeFile} from 'node:fs/promises'
const revision='78345a3fcdb4a1d70d513fce2646aeff0127f7ba'
const root='https://raw.githubusercontent.com/hoppergee/heic-to/'+revision+'/'
async function get(path){
 const response=await fetch(root+path,{signal:AbortSignal.timeout(30000)})
 if(!response.ok)throw Error('Decoder build: '+response.status)
 return Buffer.from(await response.arrayBuffer())
}
const source=await get('src/lib/libheif-without-unsafe-eval.js')
if(createHash('sha256').update(source).digest('hex')!=='75aaf03816c22f8cf40dbcaeb22bee83f2e1c5da4b7417577a7883b296348734')throw Error('Unexpected HEIF decoder')
const license=await get('LICENSE')
await writeFile('dist/studio/heif-lib.js',source)
await writeFile('dist/studio/heif-license.txt',`Unmodified heic-to decoder. Source, build instructions and licensing:
https://github.com/hoppergee/heic-to/tree/${revision}
https://github.com/strukturag/libheif/tree/v1.23.7
https://github.com/strukturag/libde265/tree/v1.0.16
https://www.gnu.org/licenses/gpl-3.0.txt
${license}`)
