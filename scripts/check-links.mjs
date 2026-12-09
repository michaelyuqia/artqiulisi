import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const redirects = new Map((config.redirects || []).map(({ source, destination }) => [source, destination]));
const checked = new Map();
const broken = [];
let pages = 0;

async function isFile(path) {
  try {
    return (await stat(join(root, path))).isFile();
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
    throw error;
  }
}

async function resolves(path, seen = new Set()) {
  if (seen.has(path)) return false;
  seen.add(path);
  const slash = path.replace(/\/?$/, '/');
  const target = redirects.get(path) || (config.trailingSlash && redirects.get(slash));
  if (target) return resolves(target, seen);
  if (await isFile(path) || await isFile(slash + 'index.html')) return true;
  return Boolean(config.cleanUrls && await isFile(slash.slice(0, -1) + '.html'));
}

async function crawl(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    const relative = prefix + entry.name;
    if (entry.isDirectory()) {
      await crawl(file, relative + '/');
    } else if (entry.name.endsWith('.html')) {
      pages += 1;
      const html = await readFile(file, 'utf8');
      for (const match of html.matchAll(/\s(?:href|src)\s*=\s*["'](\/(?!\/)[^"']*)["']/gi)) {
        const path = decodeURIComponent(new URL(match[1], 'https://local.invalid').pathname);
        if (!checked.has(path)) checked.set(path, await resolves(path));
        if (!checked.get(path)) broken.push(relative + ' → ' + match[1]);
      }
    }
  }
}

await crawl(root);
if (broken.length || !pages) {
  process.exitCode = 1;
  console.error(broken.length ? broken.join('\n') : 'No HTML pages found.');
} else {
  console.log('Checked ' + checked.size + ' internal paths across ' + pages + ' HTML files.');
}
