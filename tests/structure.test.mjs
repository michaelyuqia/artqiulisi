import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { works, exhibitionWorks } from '../src/catalogue.mjs';
import { planIntake } from '../studio/intake.mjs';
test('read-only reconciliation plan never registers catalogue references or slots', () => {
  const rows = planIntake(works, exhibitionWorks);
  assert.equal(rows.filter((r) => r.source_type === 'reservation').length, 5);
  assert.equal(rows.length, 31);
  assert.throws(() => planIntake([...works, works[0]], []), /duplicate/);
});
test('empty schema, multiple sources, metadata checks and default denial', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const name of ['registry', 'workflow'])
    await db.exec(readFileSync('db/' + name + '.sql', 'utf8'));
  await db.exec('set search_path=registry,pg_catalog');
  assert.equal((await db.query('select * from assets')).rows.length, 0);
  const id = async (sql, p = []) => (await db.query(sql, p)).rows[0].id;
  const s = await id("insert into series(code) values('TEST-AA') returning id");
  const d = await id("select register($1,'D') id", [s]);
  for (let i = 0; i < 2; i++)
    await db.query(
      "insert into sources(design_id,original_id) values($1,register($2,'O'))",
      [d, s],
    );
  await db.query('insert into sources(design_id,series_id) values($1,$2)', [
    d,
    s,
  ]);
  assert.equal((await db.query('select * from sources')).rows.length, 3);
  await assert.rejects(
    db.query(
      "insert into revisions(asset_id,version,author,title_status,year_from,year_to) values($1,1,gen_random_uuid(),'pending',2020,2019)",
      [d],
    ),
    /check constraint/,
  );
  await db.exec('create role visitor; set role visitor');
  await assert.rejects(
    db.query('select * from registry.assets'),
    /permission denied/,
  );
});
