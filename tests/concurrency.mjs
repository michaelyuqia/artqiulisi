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

// Manual release rehearsal only. Reuse this job's temporary PostgreSQL 17
// service, with a fresh database and no hosted configuration or credentials.
const env = process.env;
if (env.GITHUB_ACTIONS === 'true' && env.GITHUB_EVENT_NAME === 'workflow_dispatch' &&
    env.GITHUB_REPOSITORY === 'michaelyuqia/artqiulisi' &&
    env.GITHUB_WORKFLOW === 'Registry checks' && env.RUNNER_ENVIRONMENT === 'github-hosted' &&
    env.GITHUB_REF === 'refs/heads/review/buyer-crm-08') {
  for (const name of ['PGHOST','PGSERVICE','PGOPTIONS','DATABASE_URL','SUPABASE_URL','PGPASSWORD'])
    assert.ok(!env[name], 'Unexpected database configuration for disposable CI');
  const password = 'isolated_test'; // Existing service in registry.yml
  const service = new pg.Client({host:'127.0.0.1', port:5432, user:'postgres',
    password, database:'registry_test', ssl:false, connectionTimeoutMillis:3000});
  await service.connect();
  try {
    const check = await service.query(`select current_database()='registry_test'
      and current_setting('server_version_num')::int between 170000 and 179999
      and not exists(select from pg_roles where rolname in ('anon','authenticated'))
      and not exists(select from pg_database where not datistemplate and datname not in ('postgres','registry_test'))
      and exists(select from registry.series where code='TEST-HF') as ok`);
    assert.equal(check.rows[0].ok, true, 'Requires the fresh registry service');
    await service.query('create database buyer_ci_disposable template template0');
  } finally {
    await service.end();
  }
  const {execFileSync} = await import('node:child_process');
  execFileSync(process.execPath, ['tests/buyer-postgres.mjs'], {
    env:{...env, QS_DISPOSABLE_BUYER_DB:'fresh-postgres-17', PGPASSWORD:password},
    stdio:'inherit', timeout:90000
  });
}
