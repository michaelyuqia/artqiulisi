import { PGlite } from '@electric-sql/pglite';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { studio } from './service.mjs';

export async function sandbox() {
  const db = new PGlite();
  const root = await mkdtemp(join(tmpdir(), 'qs-sandbox-'));
  for (const name of ['registry', 'workflow'])
    await db.exec(
      await readFile(
        new URL('../db/' + name + '.sql', import.meta.url),
        'utf8',
      ),
    );
  const people = {};
  for (const role of [
    'archivist',
    'photographer',
    'artist',
    'reviewer',
    'admin',
    'commercial',
  ]) {
    people[role] = randomUUID();
    await db.query('insert into registry.staff(user_id,role) values($1,$2)', [
      people[role],
      role,
    ]);
  }
  const clients = {};
  for (const name of ['A', 'B']) {
    people[name] = randomUUID();
    clients[name] = randomUUID();
    await db.query('insert into registry.clients values($1,$2)', [
      clients[name],
      name,
    ]);
    await db.query(
      'insert into registry.members(client_id,user_id) values($1,$2)',
      [clients[name], people[name]],
    );
  }
  return {
    db,
    root,
    people,
    clients,
    run: studio(db, root),
    async close() {
      await db.close();
      await rm(root, { recursive: true, force: true });
    },
  };
}
