// Build only the browser-side review rules. No API, private data or credentials.
import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=resolve(process.argv[2] || '../provenire-studio-entry');
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const schema=JSON.parse(await readFile(resolve(root,'apps/api/src/modules/data-model/schema/generated/provenire.linkml.json')));
const fields=Object.entries(schema.classes.Artwork.attributes).map(([key,v])=>({key,group:v.annotations?.field_group?.value})).filter(f=>f.group);
const view={types:[{id:'Artwork',branch:'artifact',fields}],reviewGroups:{ownership:'ownership',permissions:'permissions',type:'identity'}};
const bundle=await build({entryPoints:[resolve(root,'packages/contract/src/rules/studio.ts')],write:false,platform:'browser',bundle:true,format:'esm',minify:true});
await writeFile('staff/provenire.mjs','// Generated from Provenire '+revision+' by scripts/sync-provenire.mjs\nexport const schema='+JSON.stringify(view)+';\n'+bundle.outputFiles[0].text);
