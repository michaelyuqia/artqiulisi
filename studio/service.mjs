import { createHash, randomUUID, randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
const digest = (b) => createHash('sha256').update(b).digest('hex');
const requireThat = (ok, msg = 'Access denied') => {
  if (!ok) throw Error(msg);
};
const fields = [
  'title_status',
  'title_en',
  'title_zh',
  'body_en',
  'body_zh',
  'year_from',
  'year_to',
  'height_mm',
  'width_mm',
  'depth_mm',
  'medium',
  'technique',
  'display_id',
  'client_image',
];
const publicFields =
  'r.title_status,r.title_en,r.title_zh,r.body_en,r.body_zh,r.year_from,r.year_to,r.height_mm,r.width_mm,r.depth_mm,r.medium,r.technique,a.code,s.name_en,s.name_zh';
const joins =
  ' join registry.assets a on a.id=r.asset_id join registry.series_details s on s.series_id=a.series_id ';
export function studio(db, root) {
  // userId is supplied only by the authenticated server session.
  return async function run(userId, action, input = {}) {
    const created = [];
    try {
      return await db.transaction(async (tx) => {
        const rows = async (sql, ...args) => (await tx.query(sql, args)).rows;
        const one = async (...args) => (await rows(...args))[0];
        const roles = (
          await rows(
            'select role from registry.staff where user_id=$1 and active',
            userId,
          )
        ).map((r) => r.role);
        const has = (...needed) => needed.some((k) => roles.includes(k));
        const allow = (...needed) => requireThat(has(...needed));
        const log = async (asset) =>
          rows(
            'insert into registry.audit(actor,asset_id,action) values($1,$2,$3)',
            userId,
            asset,
            action,
          );
        const { asset, id } = input;
        const assignedReview = async (work) => has('reviewer') && !!(await one(
          'select 1 from registry.review_assignments where user_id=$1 and asset_id=$2 for share',
          userId, work,
        ));
        const canInspect = async (work) => has('admin','archivist','artist') || await assignedReview(work);
        if (action === 'assign-reviewer' || action === 'unassign-reviewer') {
          allow('admin');
          const result = action === 'assign-reviewer'
            ? await one(`insert into registry.review_assignments(user_id,asset_id,assigned_by)
                select user_id,$1,$3 from registry.staff where role='reviewer' and active and user_id=$2
                on conflict do nothing returning user_id`,asset,input.reviewer,userId)
            : await one('delete from registry.review_assignments where asset_id=$1 and user_id=$2 returning user_id',asset,input.reviewer);
          requireThat(result,'Invalid or unchanged reviewer assignment');
          await log(asset);
          return true;
        }
        if (action === 'session') return { roles };
        if (action === 'live') {
          allow('admin');
          return rows(`select a.code,x.revision_id from (select distinct on(asset_id) * from registry.releases order by asset_id,id desc) x
    join registry.assets a on a.id=x.asset_id where x.action='publish'`);
        }
        if (action === 'list') {
          allow(
            'archivist',
            'admin',
            'photographer',
            'reviewer',
            'artist',
            'commercial',
          );
          return rows(
            `select a.id,a.code,a.kind,r.id revision,r.version,
   coalesce((select action from registry.decisions where revision_id=r.id order by id desc limit 1),'draft') state
   from registry.assets a left join lateral(select * from registry.revisions where asset_id=a.id order by version desc limit 1) r on true
   where $1 or ($3 and exists(select 1 from registry.assignments where user_id=$2 and asset_id=a.id))
      or ($4 and exists(select 1 from registry.review_assignments where user_id=$2 and asset_id=a.id)) order by a.code`,
            has('admin', 'archivist', 'artist', 'commercial'),
            userId, has('photographer'), has('reviewer'),
          );
        }
        if (action === 'register') {
          allow('archivist');
          const { series, zh, en } = input;
          requireThat(
            /^TEST-[A-Z]{2,8}$/.test(series) && en?.trim() && zh?.trim(),
            'Use a TEST series and both names',
          );
          const s =
            (await one(
              'select id from registry.series where code=$1',
              series,
            )) ||
            (await one(
              'insert into registry.series(code) values($1) returning id',
              series,
            ));
          const details = await one(
            'select * from registry.series_details where series_id=$1',
            s.id,
          );
          if (details)
            requireThat(
              details.name_en === en && details.name_zh === zh,
              'Series names differ',
            );
          else {
            const artist =
              (await one('select id from registry.artists limit 1')) ||
              (await one(
                "insert into registry.artists(name_en,name_zh) values('Test artist','测试艺术家') returning id",
              ));
            await rows(
              'insert into registry.series_details(series_id,artist_id,name_en,name_zh) values($1,$2,$3,$4)',
              s.id,
              artist.id,
              en,
              zh,
            );
          }
          const a = await one("select registry.register($1,'O') id", s.id);
          await rows(
            'insert into registry.routes select id,lower(code) from registry.assets where id=$1',
            a.id,
          );
          await log(a.id);
          return a;
        }
        if (action === 'assign') {
          allow('archivist');
          await rows(
            "insert into registry.assignments select user_id,$1 from registry.staff where active and role='photographer' and user_id=$2 on conflict do nothing returning user_id",
            asset,
            input.photographer,
          ).then((r) =>
            requireThat(r.length, 'Invalid or existing assignment'),
          );
          await log(asset);
          return true;
        }
        if (action === 'upload') {
          requireThat(
            has('archivist') ||
              (has('photographer') &&
                (await one(
                  'select 1 from registry.assignments where user_id=$1 and asset_id=$2',
                  userId,
                  asset,
                ))),
          );
          const { bytes, shot, credit, captured } = input;
          requireThat(
            Buffer.isBuffer(bytes) &&
              bytes.length <= 12 * 1024 * 1024 &&
              credit?.trim() &&
              /^(FRONT|LEFT|RIGHT|CAL|BACK|ANGLE|DETAIL|SIGN|MARK|COND|SCALE|INSTALL)$/.test(
                shot,
              ),
            'Invalid photo details',
          );
          const img = sharp(bytes, {
            limitInputPixels: 50000000,
            failOn: 'error',
          });
          const meta = await img.metadata();
          requireThat(
            ['jpeg', 'webp', 'tiff', 'png'].includes(meta.format) &&
              (meta.pages ?? 1) === 1,
            'Unsupported image',
          );
          const save = async (variant, data, source = null) => {
            const key = variant + '/' + randomUUID();
            await mkdir(join(root, variant), { recursive: true, mode: 0o700 });
            await writeFile(join(root, key), data, { flag: 'wx', mode: 0o600 });
            created.push(join(root, key));
            return (
              await one(
                `insert into registry.media(asset_id,object_key,sha256,variant,source_id,shot,credit,captured,uploaded_by)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
                asset,
                key,
                digest(data),
                variant,
                source,
                shot,
                credit,
                captured || null,
                userId,
              )
            ).id;
          };
          const master = await save('master', bytes);
          for (const [variant, size] of [
            ['display', 1800],
            ['client', 2600],
          ]) {
            const data = await img
              .clone()
              .rotate()
              .resize({
                width: size,
                height: size,
                fit: 'inside',
                withoutEnlargement: true,
              })
              .webp({ quality: 88 })
              .toBuffer();
            await save(variant, data, master);
          }
          await log(asset);
          return true;
        }
        if (action === 'photos') {
          requireThat(await canInspect(asset));
          return rows(
            "select id,shot,credit,captured from registry.media where asset_id=$1 and variant='display' order by created_at desc",
            asset,
          );
        }
        if (action === 'save') {
          allow('archivist');
          await one(
            'select id from registry.assets where id=$1 for update',
            asset,
          );
          const photo = await one(
            `select d.id,c.id client from registry.media d join registry.media c on c.source_id=d.source_id
   where d.id=$1 and d.asset_id=$2 and d.variant='display' and c.variant='client'`,
            input.display_id || null,
            asset,
          );
          requireThat(!input.display_id || photo);
          const values = fields.map((k) =>
            k === 'client_image' ? photo?.client || null : input[k] || null,
          );
          const old = await one(
            'select max(version) v from registry.revisions where asset_id=$1',
            asset,
          );
          requireThat(
            Number(input.version || 0) === Number(old.v),
            'Record changed. Refresh first.',
          );
          const record = await one(
            'insert into registry.revisions(asset_id,author,version,' +
              fields.join(',') +
              ') values($1,$2,$3,' +
              fields.map((_, i) => '$' + (i + 4)).join(',') +
              ') returning id',
            asset,
            userId,
            Number(old.v) + 1,
            ...values,
          );
          await log(asset);
          return record;
        }
        if (
          [
            'read',
            'submit',
            'return',
            'confirm',
            'publish',
            'withdraw',
            'invite',
          ].includes(action)
        ) {
          const r = await one(
            'select * from registry.revisions where id=$1 for update',
            id,
          );
          requireThat(r);
          if (action === 'read') {
            requireThat(await canInspect(r.asset_id));
            const photo = await one(
              'select credit,shot from registry.media where id=$1',
              r.display_id,
            );
            const feedback = await one(
              "select note from registry.decisions where revision_id=$1 and action='return'",
              id,
            );
            return { ...r, ...photo, feedback: feedback?.note };
          }
          const state =
            (
              await one(
                'select action from registry.decisions where revision_id=$1 order by id desc limit 1',
                id,
              )
            )?.action || 'draft';
          if (action === 'return') requireThat(await assignedReview(r.asset_id));
          if (action === 'withdraw') {
            allow('admin');
            const current = await one(
              'select revision_id from registry.releases where asset_id=$1 order by id desc limit 1',
              r.asset_id,
            );
            requireThat(current?.revision_id === id, 'Stale release');
          }
          if (action === 'invite') {
            allow('commercial');
            requireThat(
              ['confirm', 'publish'].includes(state) && r.client_image,
            );
            const token = randomBytes(32).toString('hex');
            const grant = await one(
              `insert into registry.invitations(client_id,asset_id,revision_id,token_hash,issued_by,expires)
    values($1,$2,$3,$4,$5,now()+interval '1 day') returning id`,
              input.client,
              r.asset_id,
              id,
              digest(token),
              userId,
            );
            if (input.amount)
              await rows(
                'insert into registry.quotes values($1,$2,$3)',
                grant.id,
                input.amount,
                input.currency,
              );
            await log(r.asset_id);
            return { ...grant, token };
          }
          const [role, from] = {
            submit: ['archivist', ['draft']],
            return: ['reviewer', ['submit']],
            confirm: ['artist', ['submit']],
            publish: ['admin', ['confirm']],
            withdraw: ['admin', ['publish']],
          }[action];
          allow(role);
          if (action === 'publish') {
            requireThat(!(await one('select 1 from registry.media where id=$1 and uploaded_by=$2', r.display_id, userId)));
          }
          requireThat(from.includes(state), 'Invalid transition');
          if (action !== 'withdraw')
            requireThat(
              !(await one(
                'select 1 from registry.revisions where asset_id=$1 and version>$2',
                r.asset_id,
                r.version,
              )),
              'Stale revision',
            );
          if (action === 'submit')
            requireThat(
              r.display_id &&
                r.title_status !== 'pending' &&
                r.body_en?.trim() &&
                r.body_zh?.trim() &&
                r.height_mm &&
                r.width_mm &&
                ['ceramic', 'porcelain', 'oil', 'ink', 'mixed'].includes(
                  r.medium,
                ),
              'Incomplete record',
            );
          if (['confirm', 'return', 'publish'].includes(action))
            requireThat(
              input.note?.trim() && userId !== r.author,
              'Independent approval and note required',
            );
          await rows(
            'insert into registry.decisions(revision_id,action,actor,note) values($1,$2,$3,$4)',
            id,
            action,
            userId,
            input.note || null,
          );
          if (['publish', 'withdraw'].includes(action)) {
            await rows(
              `with x as (insert into registry.releases(asset_id,revision_id,actor,action) values($1,$2,$3,$4) returning id) insert into registry.jobs(release_id) select id from x`,
              r.asset_id,
              id,
              userId,
              action,
            );
          }
          await log(r.asset_id);
          return true;
        }
        if (action === 'redeem') {
          const grant = await one(
            `update registry.invitations i set redeemed_by=$1 where token_hash=$2 and redeemed_by is null and revoked_at is null and expires>now()
   and exists(select 1 from registry.members where user_id=$1 and active and client_id=i.client_id) returning asset_id`,
            userId,
            digest(input.token),
          );
          requireThat(grant);
          await log(grant.asset_id);
          return true;
        }
        if (action === 'revoke') {
          allow('commercial');
          const grant = await one(
            'update registry.invitations set revoked_at=now() where id=$1 and revoked_at is null returning asset_id',
            id,
          );
          requireThat(grant);
          await log(grant.asset_id);
          return true;
        }
        if (action === 'grants') {
          allow('commercial');
          return rows(
            'select id,asset_id,expires,revoked_at from registry.invitations',
          );
        }
        const viewing =
          ` from registry.invitations i join registry.members m on m.client_id=i.client_id and m.user_id=i.redeemed_by
 join registry.revisions r on r.id=i.revision_id ` +
          joins +
          `left join registry.quotes q on q.invitation_id=i.id
 where m.active and m.user_id=$1 and i.revoked_at is null and i.expires>now()
 and not exists(select 1 from registry.decisions where revision_id=r.id and action='withdraw')`;
        if (action === 'view')
          return rows(
            'select ' +
              publicFields +
              ',r.client_image,q.amount,q.currency' +
              viewing,
            userId,
          );
        if (action === 'photo') {
          const file = await one(
            "select * from registry.media where id=$1 and variant in ('display','client')",
            id,
          );
          requireThat(
            file &&
              (file.variant === 'display'
                ? await canInspect(file.asset_id)
                : await one(
                    'select 1' + viewing + ' and r.client_image=$2',
                    userId,
                    id,
                  )),
          );
          const bytes = await readFile(join(root, file.object_key));
          requireThat(digest(bytes) === file.sha256, 'Checksum mismatch');
          await log(file.asset_id);
          return bytes;
        }
        throw Error('Access denied');
      });
    } catch (err) {
      await Promise.allSettled(created.map((f) => unlink(f)));
      throw err;
    }
  };
}
