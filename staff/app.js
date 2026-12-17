import { createClient } from '@supabase/supabase-js';
const el = (id) => document.getElementById(id);
const say = (msg) => (el('notice').textContent = msg);
const sections = ['records', 'files', 'team', 'jobs'];
const labels = ['Works', 'Private files', 'Staff', 'Publishing'];
let client,
  version = 0;
function reset() {
  version++;
  el('desk').hidden = true;
  el('entry').hidden = false;
  el('exit').hidden = true;
  el('identity').textContent = '';
  el('upload').reset();
  for (const id of sections) {
    el(id).hidden = true;
    el(id).querySelector('div').replaceChildren();
  }
}
function table(id, rows, empty) {
  const node = el(id).querySelector('div');
  node.replaceChildren();
  if (!rows.length) node.textContent = empty;
  for (const cells of rows) {
    const row = document.createElement('div');
    row.className = 'row';
    for (const value of cells) {
      if (value instanceof HTMLElement) {
        row.append(value);
        continue;
      }
      const span = document.createElement('span');
      span.textContent = value;
      row.append(span);
    }
    node.append(row);
  }
}
const hash = async (file) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', await file.arrayBuffer()),
    ),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('');
const bucket = () => client.storage.from('archive-private');
async function loadFiles(v) {
  const { data, error } = await client.rpc('qs_archive_files');
  if (v !== version) return;
  if (error) throw error;
  table(
    'files',
    data.map((f) => {
      const b = document.createElement('button');
      b.textContent = 'Download';
      b.onclick = async () => {
        const { data: blob, error } = await bucket().download(f.path);
        if (
          error ||
          !blob ||
          !f.path.startsWith('intake/' + (await hash(blob)) + '.')
        )
          return say('Access denied or checksum mismatch.');
        if (v !== version) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = f.path.split('/').pop();
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
      return [
        f.original_name || f.path,
        f.credit,
        new Date(f.uploaded).toLocaleDateString(),
        b,
      ];
    }),
    'No files uploaded · 暂无资料',
  );
}
async function openDesk(session) {
  reset();
  if (!session) {
    say('');
    return;
  }
  const v = version;
  el('exit').hidden = false;
  const { data, error } = await client.rpc('qs_staff_workspace');
  if (v !== version) return;
  if (error || !data?.roles?.length) {
    say('Staff access unavailable. Contact your studio administrator.');
    return;
  }
  el('identity').textContent =
    session.user.email + ' · ' + data.roles.join(' / ');
  const nav = document.querySelector('nav');
  nav.replaceChildren();
  sections.forEach((id, i) => {
    if ([data.archive, data.archive, data.staff, data.jobs][i] == null) return;
    const b = document.createElement('button');
    b.textContent = labels[i];
    b.onclick = () => {
      sections.forEach((k) => (el(k).hidden = k !== id));
      for (const btn of nav.children)
        btn.setAttribute('aria-pressed', String(btn === b));
      if (id === 'files')
        loadFiles(v).catch(() => say('Unable to load files.'));
    };
    nav.append(b);
  });
  table(
    'records',
    (data.archive || []).map((a) => [
      a.code,
      a.kind,
      a.state,
      a.version ? 'v' + a.version : '',
    ]),
    'No registered works · 暂无登记作品',
  );
  table(
    'team',
    (data.staff || []).map((a) => [
      a.email,
      a.role,
      a.active ? 'Active' : 'Disabled',
    ]),
    'No staff',
  );
  table(
    'jobs',
    (data.jobs || []).map((j) => [j.id, j.state, j.deployment || '']),
    'No publication requests · 暂无发布任务',
  );
  el('entry').hidden = true;
  el('desk').hidden = false;
  say(nav.children.length ? '' : 'No workspace assigned.');
  nav.firstChild?.click();
}
el('upload').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    b = form.querySelector('button'),
    f = new FormData(form),
    file = f.get('file'),
    credit = f.get('credit').trim();
  const ext = file.name.toLowerCase().split('.').pop();
  if (
    !credit ||
    !file.size ||
    file.size > 50000000 ||
    !['jpg', 'jpeg', 'png', 'tif', 'tiff', 'webp'].includes(ext)
  )
    return say('Check file type, size and credit.');
  b.disabled = true;
  const v = version;
  try {
    say('Checking file…');
    const path = 'intake/' + (await hash(file)) + '.' + ext;
    if (v !== version) return;
    say('Uploading…');
    const { error } = await bucket().upload(path, file, {
      upsert: false,
      metadata: { original_name: file.name, credit },
    });
    if (error) throw error;
    form.reset();
    await loadFiles(v);
    say('Private upload complete.');
  } catch {
    say('Upload failed. Check for a duplicate file or expired access.');
  } finally {
    b.disabled = false;
  }
};
el('login').onsubmit = async (e) => {
  e.preventDefault();
  const b = e.target.querySelector('button');
  b.disabled = true;
  try {
    const { error } = await client.auth.signInWithOtp({
      email: new FormData(e.target).get('email').trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: location.origin + '/studio/',
      },
    });
    say(
      error
        ? 'Could not request a link. Check your invitation or try later.'
        : 'Check your email. Open the link on a trusted device.',
    );
  } finally {
    b.disabled = false;
  }
};
el('exit').onclick = async () => {
  reset();
  const { error } = await client.auth.signOut({ scope: 'local' });
  say(error ? 'Unable to sign out. Close this tab.' : 'Signed out.');
};
async function start() {
  const { url, key } = await (
    await fetch('/studio/config.json', { cache: 'no-store' })
  ).json();
  if (!key || !url || location.origin !== 'https://qiulisistudio.vercel.app') {
    say('Sign in at qiulisistudio.vercel.app/studio/');
    return;
  }
  client = createClient(url, key, {
    auth: {
      storage: sessionStorage,
      detectSessionInUrl: true,
      flowType: 'implicit',
    },
  });
  const receivedLink = Boolean(location.hash);
  const { data, error } = await client.auth.getSession();
  history.replaceState(null, '', '/studio/');
  el('login').querySelector('button').disabled = false;
  if (error || (!data.session && receivedLink))
    return say('Your link expired. Request another sign-in link.');
  await openDesk(data.session);
  client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') reset();
  });
}
start().catch(() =>
  say('Studio connection unavailable. Please try again later.'),
);
