import { createHash } from 'node:crypto';
import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  rename,
  rm,
} from 'node:fs/promises';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// Private staging only. Build from the latest decision per asset, never from drafts.
export async function preview({ db, root }) {
  const dir = await mkdtemp(join(root, 'build-'));
  try {
    const { rows } = await db.query(`with latest as (
  select distinct on(asset_id) * from registry.releases order by asset_id,id desc)
 select t.token,s.name_en,s.name_zh,s.statement_en,s.statement_zh,b.code,
 r.title_status,r.title_en,r.title_zh,r.body_en,r.body_zh,r.year_from,r.year_to,
 r.height_mm,r.width_mm,r.depth_mm,r.medium,m.object_key,m.sha256,m.credit
 from latest l join registry.revisions r on r.id=l.revision_id
 join registry.assets a on a.id=l.asset_id join registry.routes t on t.asset_id=a.id
 join registry.series b on b.id=a.series_id join registry.series_details s on s.series_id=b.id
 join registry.media m on m.id=r.display_id and m.asset_id=a.id
 where l.action='publish' and m.variant='display' and a.kind='O'`);
    const series = new Map(),
      works = [];
    await mkdir(join(dir, 'photos'));
    for (const r of rows) {
      const id = r.token,
        seriesId = r.code.toLowerCase();
      if (!/^test-[a-z]+-o-[0-9]+$/.test(id)) throw Error('Sandbox IDs only');
      const data = await readFile(join(root, r.object_key));
      if (createHash('sha256').update(data).digest('hex') !== r.sha256)
        throw Error('Checksum mismatch');
      await writeFile(join(dir, 'photos', id + '.webp'), data);
      series.set(seriesId, {
        id: seriesId,
        title: { en: r.name_en, zh: r.name_zh },
        description: { en: r.statement_en || '', zh: r.statement_zh || '' },
      });
      const seq = id.split('-').at(-1);
      works.push({
        id,
        seriesId,
        artistCredit: { en: 'Test artist', zh: '测试艺术家' },
        title:
          r.title_status === 'titled'
            ? { en: r.title_en, zh: r.title_zh }
            : {
                en: r.name_en + ' · Work ' + seq,
                zh: r.name_zh + ' · 作品 ' + seq,
              },
        medium: r.medium,
        year: [r.year_from, r.year_to].filter(Boolean).join('–'),
        size:
          [r.height_mm, r.width_mm, r.depth_mm].filter(Boolean).join(' × ') +
          ' mm',
        description: { en: r.body_en, zh: r.body_zh },
        photoCredit: r.credit,
        image: '/studio-images/' + id + '.webp',
      });
    }
    await writeFile(
      join(dir, 'snapshot.json'),
      JSON.stringify({ series: [...series.values()], works }),
    );
    await promisify(execFile)(process.execPath, ['src/build.mjs'], {
      env: {
        PATH: process.env.PATH,
        QS_SANDBOX: dir,
        SITE_URL: 'https://preview.invalid',
      },
    });
    for (const { id } of works)
      for (const path of [
        'works/' + id + '/index.html',
        'zh/works/' + id + '/index.html',
        'w/' + id + '/index.html',
        'qr/' + id + '.svg',
      ])
        await readFile(join(dir, 'site', path));
    const target = join(root, 'preview');
    await rm(target, { recursive: true, force: true });
    await rename(join(dir, 'site'), target);
    return target;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
