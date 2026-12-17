import { readFileSync } from 'node:fs';
const sql = (name) =>
  readFileSync(new URL('../db/' + name + '.sql', import.meta.url), 'utf8');
export const migration = [
  'begin;',
  sql('registry').replace(/^-- .*/, ''),
  sql('workflow')
    .replace(/^-- .*\nbegin;/, '')
    .replace(/commit;\s*$/, ''),
  'set local search_path=pg_catalog,public;',
  sql('access'),
  'select count(*) as empty_registry from registry.assets;',
  'commit;',
  sql('photo-review'),
  sql('folders'),
  sql('media'),
  sql('covers'),
  sql('preview-details'),
  sql('registration'),
  sql('claims'),
  sql('archive-numbers'),
].join('\n');
if (process.argv[1]?.endsWith('assemble-studio.mjs'))
  process.stdout.write(migration);
