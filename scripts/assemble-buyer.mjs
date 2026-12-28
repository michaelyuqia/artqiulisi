// Review output only. No connections. For a first install on a matching Studio schema.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const body=name=>{
 const text=readFileSync(new URL('../db/'+name+'.sql',import.meta.url),'utf8')
 if(text.match(/^begin;$/gm)?.length!==1||text.match(/^commit;$/gm)?.length!==1||!/^commit;\s*$/m.test(text)||!text.trimEnd().endsWith('commit;'))throw Error('Unexpected transaction boundaries')
 return text.replace(/^begin;$/m,'').replace(/commit;\s*$/,'')
}
export const firstInstall=['begin;', "set local lock_timeout='3s';",body('buyer'),body('buyer-visibility'),body('artwork-access'),'commit;'].join('\n')
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)process.stdout.write(firstInstall+'\n')
