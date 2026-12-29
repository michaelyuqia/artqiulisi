import { build } from 'esbuild';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';
export function publicConfig(url, key) {
  if (!url && !key) return {};
  if (
    new URL(url).origin !== 'https://ltinelrzizomqzlycgaq.supabase.co' ||
    !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)
  )
    throw Error('Expected the studio Supabase URL and publishable key');
  return { url: new URL(url).origin, key };
}
// Release control is source-only. Never infer database readiness from a login or URL.
export const privateInquiries = true;
export async function buildStaff() {
  await mkdir('dist/collect', {recursive:true});
  for(const name of ['index.html','buyer.css'])await copyFile('buyer/'+name,'dist/collect/'+name);
  await build({entryPoints:[privateInquiries?'buyer/live.mjs':'buyer/entrance.mjs'],bundle:true,platform:'browser',minify:true,outfile:'dist/collect/buyer.js'});
  await mkdir('dist/voice',{recursive:true});
  await copyFile('staff/local-worker.js','dist/voice/local-worker.js');
  await copyFile('staff/local-voice.mjs','dist/voice/local-voice.mjs');
  const config = publicConfig(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
  );
  await mkdir('dist/studio', { recursive: true });
  for (const name of ['index.html', 'staff.css', 'heif-worker.js'])
    await copyFile('staff/' + name, 'dist/studio/' + name);
  if(process.env.VERCEL)await import('./studio-heif.mjs');
  await writeFile('dist/studio/config.json', JSON.stringify(config));
  await build({
    entryPoints: ['staff/app.js'],define:{__QS_SALON_ONLY__:String(!privateInquiries)},
    bundle: true,
    platform: 'browser',
    minify: true,
    outfile: 'dist/studio/app.js',
  });
}
if (process.env.VERCEL_GIT_COMMIT_SHA && /^[0-9a-f]{40}$/.test(process.env.VERCEL_GIT_COMMIT_SHA)) {
  await writeFile('dist/release.json',JSON.stringify({commit:process.env.VERCEL_GIT_COMMIT_SHA}));
}
