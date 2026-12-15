// Run only against the disposable PostgreSQL service in registry.yml.
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
if (process.env.CI !== 'true') throw Error('Requires disposable CI database');
const clients = [];
try {
  for (let i = 0; i < 5; i++) {
    const c = new pg.Client({
      host: '127.0.0.1',
      database: 'registry_test',
      user: 'postgres',
      password: 'isolated_test',
    });
    await c.connect();
    clients.push(c);
  }
  const [a] = clients;
  await a.query(readFileSync('db/registry.sql', 'utf8'));
  const id = async (sql, ...p) => (await a.query(sql, p)).rows[0].id;
  const s = await id(
    "insert into registry.series(code) values('TEST-HF') returning id",
  );
  const d = await id("select registry.register($1,'D',200) id", s);
  const b = await id(
    'insert into registry.batches(design_id,batch_no) values($1,1) returning id',
    d,
  );
  const keys = clients.map(() => randomUUID());
  keys[4] = keys[0];
  const issue = (c, i) =>
    c.query('select id from registry.issue($1,50,$2)', [b, keys[i]]);
  const results = await Promise.all(clients.map(issue));
  assert.deepEqual(results[0].rows, results[4].rows);
  assert.equal(
    new Set(results.flatMap((r) => r.rows.map((x) => x.id))).size,
    200,
  );
  await assert.rejects(
    a.query('select * from registry.issue($1,1,$2)', [b, randomUUID()]),
    /Edition limit/,
  );
  console.log(
    'PASS 5 sessions, one duplicate request, 200 unique units, overrun blocked',
  );
} finally {
  await Promise.all(clients.map((c) => c.end()));
}
