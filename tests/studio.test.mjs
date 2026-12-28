import test from 'node:test';
import assert from 'node:assert/strict';
import { preview } from '../studio/release.mjs';
import { readFile, access } from 'node:fs/promises';
import sharp from 'sharp';
import { sandbox } from '../studio/sandbox.mjs';
test('staff, private storage, signed revision, publication and two-client access', async (t) => {
  const box = await sandbox();
  t.after(() => box.close());
  const call = (role, action, input) =>
    box.run(box.people[role], action, input);
  const { id: asset } = await call('archivist', 'register', {
    series: 'TEST-AB',
    zh: '测试',
    en: 'Sample',
  });
  const bytes = await sharp({
    create: { width: 50, height: 50, channels: 3, background: 'blue' },
  })
    .jpeg()
    .withMetadata()
    .toBuffer();
  const file = { asset, bytes, credit: 'Test', shot: 'FRONT' };
  await assert.rejects(call('photographer', 'upload', file));
  await call('archivist', 'assign', {
    asset,
    photographer: box.people.photographer,
  });
  await assert.rejects(
    call('photographer', 'upload', { ...file, bytes: Buffer.from('invalid') }),
  );
  await call('photographer', 'upload', file);
  const [{ id: display_id }] = await call('archivist', 'photos', { asset });
  const assignment = { asset, reviewer: box.people.reviewer };
  await assert.rejects(call('reviewer', 'photo', { id: display_id }));
  await assert.rejects(call('reviewer', 'assign-reviewer', assignment));
  await call('admin', 'assign-reviewer', assignment);
  const clean = await call('reviewer', 'photo', { id: display_id });
  assert.equal((await sharp(clean).metadata()).exif, undefined);
  const master = (
    await box.db.query("select id from registry.media where variant='master'")
  ).rows[0];
  await assert.rejects(call('reviewer', 'photo', master));
  const info = {
    asset,
    display_id,
    title_status: 'untitled',
    height_mm: 10,
    width_mm: 20,
    medium: 'ceramic',
    body_en: 'Sample',
    body_zh: '测试',
  };
  await assert.rejects(call('commercial', 'save', info));
  const { id } = await call('archivist', 'save', info);
  await assert.rejects(call('archivist', 'save', info));
  await assert.rejects(call('reviewer', 'publish', { id, note: 'test' }));
  await call('archivist', 'submit', { id });
  await assert.rejects(call('archivist', 'confirm', { id, note: 'test' }));
  await call('artist', 'confirm', { id, note: 'synthetic confirmation' });
  await assert.rejects(call('reviewer', 'publish', { id, note: 'test display rights' }));
  await call('admin', 'publish', { id, note: 'test display rights' });
  await call('admin', 'unassign-reviewer', assignment);
  await assert.rejects(call('reviewer', 'read', { id }));
  await assert.rejects(call('reviewer', 'photo', { id: display_id }));
  const invite = await call('commercial', 'invite', {
    id,
    client: box.clients.A,
    amount: '125',
    currency: 'USD',
  });
  await assert.rejects(call('B', 'redeem', invite));
  await call('A', 'redeem', invite);
  await assert.rejects(call('A', 'redeem', invite));
  const [view] = await call('A', 'view');
  assert.equal(Number(view.amount), 125);
  assert.deepEqual(await call('B', 'view'), []);
  const privatePhoto = { id: view.client_image };
  await call('A', 'photo', privatePhoto);
  await assert.rejects(call('B', 'photo', privatePhoto));
  await assert.rejects(call('A', 'photo', { id: display_id }));
  await assert.rejects(call('photographer', 'grants'));
  await call('commercial', 'revoke', invite);
  await assert.rejects(call('A', 'photo', privatePhoto));
  assert.deepEqual(await call('A', 'view'), []);
  const dir = await preview(box);
  const path = dir + '/works/test-ab-o-001/index.html';
  const html = await readFile(path, 'utf8');
  assert.match(html, /Sample · Work 001/);
  assert.doesNotMatch(
    html,
    /synthetic confirmation|test display rights|125.00|token_hash/,
  );
  await assert.rejects(call('reviewer', 'withdraw', { id }));
  await call('admin', 'withdraw', { id });
  await preview(box);
  await assert.rejects(access(path));
  await assert.rejects(access(dir + '/studio-images/test-ab-o-001.webp'));
  assert.equal(
    (await box.db.query('select * from registry.jobs')).rows.length,
    2,
  );
});
