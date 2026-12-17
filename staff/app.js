import { createClient } from '@supabase/supabase-js';
const el = (id) => document.getElementById(id);
const say = (msg) => (el('notice').textContent = msg);
const sections = ['records', 'files', 'team', 'jobs'];
const labels = ['Works', 'Private files', 'Staff', 'Publishing'];
let client,
  version = 0;
function reset() {
  version++;
  clearReview();
  for (const id of ['files', 'records']) {
    el(id + '-search').reset();
    el(id + '-pages').replaceChildren();
  }
  el('progress').textContent = '';
  el('issues').replaceChildren();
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
let admin = false,
  previewURL,
  request = 0,
  selected;
const views = {
  front: 'Front · 正面',
  back: 'Back · 背面',
  side: 'Side · 侧面',
  detail: 'Detail · 局部',
  signature: 'Signature · 签名',
  condition: 'Condition · 品相',
  scale: 'Scale · 比例',
  installation: 'Installation · 展陈',
  other: 'Other · 其他',
};
for (const id of ['angle', 'shot'])
  for (const [key, label] of Object.entries(views))
    el(id).add(new Option(label, key));
function button(label, action, disabled = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.onclick = action;
  b.disabled = disabled;
  return b;
}
async function page(id, offset) {
  const v = version,
    seq = ++request,
    files = id === 'files';
  const form = new FormData(el(id + '-search')),
    bar = el(id + '-pages');
  bar.replaceChildren();
  table(id, [], 'Loading…');
  const { data, error } = await client.rpc(files ? 'qs_photos' : 'qs_works', {
    p_query: form.get('q').trim(),
    [files ? 'p_status' : 'p_kind']: form.get('filter'),
    p_offset: offset,
  });
  if (v !== version || seq !== request) return;
  if (error) return table(id, [], 'Could not load records. Search again.');
  const rows = data
    .slice(0, 40)
    .map((f) =>
      files
        ? [
            f.original_name || f.path,
            f.card || 'Unassigned',
            views[f.shot] || 'Other',
            f.status,
            button('Review · 查看', () => review(f, offset)),
          ]
        : [
            f.code,
            f.series,
            f.title_en || f.title_zh || '—',
            { O: 'Original', D: 'Design', U: 'Unit' }[f.kind],
            f.state + (f.version ? ' · v' + f.version : ''),
          ],
    );
  table(id, rows, 'No matches · 暂无记录');
  bar.append(
    button('← Previous', () => page(id, offset - 40), !offset),
    'Page ' + (1 + offset / 40),
    button('Next →', () => page(id, offset + 40), data.length <= 40),
  );
}
for (const id of ['files', 'records'])
  el(id + '-search').onsubmit = (e) => {
    e.preventDefault();
    page(id, 0);
  };
const dialog = el('review'),
  decision = el('decision');
function clearReview() {
  selected = null;
  dialog.close();
  URL.revokeObjectURL(previewURL);
  el('preview').removeAttribute('src');
  el('download').removeAttribute('href');
  el('preview').hidden = el('download').hidden = true;
  decision.reset();
  for (const id of ['filename', 'photo-info', 'feedback'])
    el(id).textContent = '';
}
el('close').onclick = clearReview;
dialog.oncancel = clearReview;
async function review(f, offset) {
  clearReview();
  selected = f;
  el('filename').textContent = f.original_name || f.path;
  el('photo-info').textContent = (f.credit || 'No credit') + ' · ' + f.status;
  const fields = decision.elements,
    save = decision.querySelector('button');
  fields.card.value = f.card;
  fields.shot.value = f.shot;
  fields.note.value = f.note || '';
  fields.status.value = admin ? f.status : 'pending';
  fields.status.disabled = !admin;
  save.disabled = true;
  el('feedback').textContent = 'Verifying original…';
  dialog.showModal();
  const { data: blob, error } = await bucket().download(f.path);
  if (selected !== f) return;
  if (
    error ||
    !blob ||
    !f.path.startsWith('intake/' + (await hash(blob)) + '.')
  ) {
    if (selected === f)
      el('feedback').textContent = 'Download or checksum failed.';
    return;
  }
  if (selected !== f) return;
  previewURL = URL.createObjectURL(blob);
  el('download').href = previewURL;
  el('download').download = f.path.split('/').pop();
  el('download').hidden = false;
  el('feedback').textContent =
    'Check the original before accepting. A return requires a note.';
  if (!/\.tiff?$/i.test(f.path)) {
    el('preview').onerror = () => {
      el('preview').hidden = true;
    };
    el('preview').src = previewURL;
    el('preview').hidden = false;
  }
  save.disabled = !admin && f.status === 'accepted';
  decision.onsubmit = async (e) => {
    e.preventDefault();
    if (selected !== f || save.disabled) return;
    if (
      !fields.card.value.trim() ||
      (fields.status.value === 'returned' && !fields.note.value.trim())
    )
      return (el('feedback').textContent =
        'Enter a reference and a reason for returns.');
    save.disabled = true;
    const { error } = await client.rpc('qs_check_photo', {
      p_path: f.path,
      p_previous: f.revision,
      p_card: fields.card.value.trim(),
      p_shot: fields.shot.value,
      p_status: fields.status.value,
      p_note: fields.note.value.trim(),
    });
    if (selected !== f) return;
    if (error) {
      save.disabled = false;
      el('feedback').textContent =
        'Unable to save. Refresh results and check access.';
      return;
    }
    clearReview();
    page('files', offset);
  };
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
  admin = data.roles.includes('admin');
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
      if (id === 'files' || id === 'records') page(id, 0);
    };
    nav.append(b);
  });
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
    v = version,
    fields = new FormData(form);
  const credit = fields.get('credit').trim(),
    card = fields.get('card').trim(),
    shot = fields.get('shot'),
    files = fields.getAll('file');
  if (!credit || !card)
    return say('Enter the work reference and photo credit.');
  b.disabled = true;
  let done = 0;
  el('issues').replaceChildren();
  try {
    for (const [i, file] of files.entries()) {
      if (v !== version) return;
      el('progress').textContent =
        'Uploading ' + (i + 1) + ' / ' + files.length;
      try {
        const ext = file.name.toLowerCase().split('.').pop();
        if (
          !file.size ||
          file.size > 50000000 ||
          !['jpg', 'jpeg', 'png', 'tif', 'tiff', 'webp'].includes(ext)
        )
          throw Error();
        const path = 'intake/' + (await hash(file)) + '.' + ext;
        if (v !== version) return;
        const { error } = await bucket().upload(path, file, {
          upsert: false,
          metadata: { original_name: file.name, credit, card, shot },
        });
        if (error) throw error;
        done++;
      } catch {
        if (v !== version) return;
        const item = document.createElement('li');
        item.textContent =
          file.name +
          ' — skipped. Check duplicate, size, format or connection.';
        el('issues').append(item);
      }
    }
    if (v !== version) return;
    el('progress').textContent =
      done + ' / ' + files.length + ' uploaded privately · 已上传';
    form.elements.file.value = '';
    el('files-search').reset();
    page('files', 0);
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
