// Disposable loopback simulator. Never deploy or use with actual records.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { sandbox } from './sandbox.mjs';
import { preview } from './release.mjs';
if (process.env.VERCEL || process.env.NODE_ENV === 'production')
  throw Error('Local sandbox only');
const box = await sandbox();
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
};
let busy = false,
  visible = false;
const server = createServer(async (req, res) => {
  const origin = 'http://127.0.0.1:' + server.address().port;
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const send = (value, status = 200, type = 'application/json') => {
    res.writeHead(status, { 'Content-Type': type });
    res.end(type === 'application/json' ? JSON.stringify(value) : value);
  };
  const landing = req.method === 'GET' && req.url === '/';
  if (
    'http://' + req.headers.host !== origin ||
    (!landing && ((req.headers.origin && req.headers.origin !== origin) ||
    req.headers['sec-fetch-site'] === 'cross-site'))
  )
    return send(null, 403);
  try {
    const url = new URL(req.url, origin);
    const path = url.pathname;
    if (req.method === 'GET') {
      if (['/', '/studio.js', '/studio.css'].includes(path)) {
        const file = path === '/' ? 'index.html' : path.slice(1);
        return send(
          await readFile(new URL(file, import.meta.url)),
          200,
          types[extname(file)],
        );
      }
      if (
        visible &&
        /^\/[a-zA-Z0-9_./-]+$/.test(path) &&
        !path.includes('..')
      ) {
        const file = path.endsWith('/') ? path + 'index.html' : path;
        return send(
          await readFile(join(box.root, 'preview', file)),
          200,
          types[extname(file)] || 'application/octet-stream',
        );
      }
      return send(null, 404);
    }
    if (
      req.method !== 'POST' ||
      path !== '/simulate' ||
      req.headers.origin !== origin ||
      req.headers['content-type'] !== 'application/json'
    )
      return send(null, 403);
    let body = '',
      size = 0;
    req.setEncoding('utf8');
    for await (const chunk of req) {
      size += Buffer.byteLength(chunk);
      if (size > 17000000) return send(null, 413);
      body += chunk;
    }
    const { role, action, input = {} } = JSON.parse(body);
    if (!Object.hasOwn(box.people, role)) return send(null, 403);
    if (action === 'upload') input.bytes = Buffer.from(input.bytes, 'base64');
    if (action === 'assign-reviewer' || action === 'unassign-reviewer') input.reviewer = box.people.reviewer;
    if (action === 'assign') input.photographer = box.people.photographer;
    if (action === 'invite') input.client = box.clients[input.client];
    const changes = ['publish', 'withdraw', 'build'].includes(action);
    if (changes && busy) return send({ error: 'Build in progress' }, 409);
    if (changes) busy = true;
    try {
      if (action === 'build' && (role !== 'admin' || !(await box.run(box.people[role], 'session')).roles.includes('admin'))) return send(null, 403);
      const result =
        action === 'build'
          ? true
          : await box.run(box.people[role], action, input);
      if (changes) {
        visible = false;
        await preview(box);
        visible = true;
      }
      if (action === 'photo') return send(result, 200, 'image/webp');
      send(result);
    } finally {
      if (changes) busy = false;
    }
  } catch (e) {
    if (req.method === 'GET') return send(null, 404);
    send(
      {
        error: e.code
          ? 'Check the record fields and try again.'
          : e.message.slice(0, 160),
      },
      400,
    );
  }
});
server.listen(4181, '127.0.0.1', () =>
  console.log('Disposable studio http://127.0.0.1:4181/'),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () =>
    server.close(async () => {
      await box.close();
      process.exit();
    }),
  );
