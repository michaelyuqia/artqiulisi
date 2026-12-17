import { createClient } from '@supabase/supabase-js';
const el = (id) => document.getElementById(id);
const say = (msg) => (el('notice').textContent = msg);
const sections = ['records', 'files', 'team', 'jobs'];
const labels = ['Works', 'Photography · 摄影', 'Staff', 'Publishing'];
let client,
  version = 0;
function reset() {
  version++;
  clearLibrary();
  admin = false;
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
    el(id).querySelector('.results, div').replaceChildren();
  }
}
function table(id, rows, empty) {
  const node = el(id).querySelector('.results, div');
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
let folder = null,
  librarySeq = 0,
  threadSeq = 0,
  thumbs = [],
  observer;
const folderForm = el('folder-form'),
  folderDialog = el('folder-dialog');
function releaseImages() {
  observer?.disconnect();
  for (const url of thumbs) URL.revokeObjectURL(url);
  thumbs = [];
}
function clearLibrary() {
  librarySeq++;
  threadSeq++;
  request++;
  folder = null;
  folderDialog.close();
  folderForm.reset();
  releaseImages();
  for (const id of [
    'folder-grid',
    'folder-pages',
    'thread',
    'folder-title',
    'folder-notes',
    'spec',
    'folder-error',
  ])
    el(id).replaceChildren();
  el('folder-search').reset();
  el('comment').reset();
  el('inside').hidden = true;
  el('folders').hidden = false;
}
function textNode(tag, value) {
  const n = document.createElement(tag);
  n.textContent = value;
  return n;
}
async function listFolders(offset = 0) {
  const seq = ++librarySeq;
  folder = null;
  el('upload').reset();
  request++;
  threadSeq++;
  releaseImages();
  el('inside').hidden = true;
  el('folders').hidden = false;
  const grid = el('folder-grid'),
    bar = el('folder-pages');
  grid.textContent = 'Loading…';
  bar.replaceChildren();
  const { data, error } = await client.rpc('qs_folders', {
    p_query: el('folder-search').elements.q.value.trim(),
    p_offset: offset,
  });
  if (seq !== librarySeq) return;
  if (error) {
    grid.textContent = 'Unable to load folders. Check access.';
    return;
  }
  grid.replaceChildren();
  if (!data.length)
    grid.append(
      textNode(
        'h3',
        offset || el('folder-search').elements.q.value
          ? 'No matches · 暂无匹配'
          : 'Create a folder for your first work · 新建作品文件夹',
      ),
    );
  for (const f of data.slice(0, 24)) {
    const b = button('', () => openFolder(f));
    b.append(
      textNode('i', ''),
      textNode('small', f.card),
      textNode('strong', f.info.title),
      textNode(
        'span',
        [f.info.series, f.info.year].filter(Boolean).join(' · '),
      ),
      textNode('span', f.total + ' photos　 /　' + f.accepted + ' accepted'),
    );
    grid.append(b);
  }
  if (offset || data.length > 24)
    bar.append(
      button('← Previous', () => listFolders(offset - 24), !offset),
      'Page ' + (offset / 24 + 1),
      button('Next →', () => listFolders(offset + 24), data.length <= 24),
    );
}
function showInfo() {
  const i = folder?.info;
  el('folder-title').textContent = i?.title || 'All photos · 全部照片';
  const size = ['height', 'width', 'depth']
    .map((k, j) => (i?.[k] ? 'HWD'[j] + ' ' + i[k] + ' ' + i.unit : ''))
    .filter(Boolean)
    .join(' × ');
  el('spec').textContent = i
    ? [folder.card, i.series, i.year, i.medium, i.technique, size]
        .filter(Boolean)
        .join('  ·  ')
    : 'Find an existing image and assign it to a folder by reference.';
  el('folder-notes').textContent =
    [i?.specs, i?.notes].filter(Boolean).join('\n\n') || 'No notes';
}
function openFolder(f) {
  librarySeq++;
  threadSeq++;
  folder = f;
  el('inside').hidden = false;
  el('folders').hidden = true;
  for (const id of ['edit-folder', 'work-info', 'batch']) el(id).hidden = !f;
  el('files-search').reset();
  el('upload').reset();
  el('comment').reset();
  el('issues').replaceChildren();
  el('progress').textContent = '';
  el('work-info').querySelector('details').open = false;
  showInfo();
  page('files', 0);
  if (f) thread();
}
async function thread(offset = 0) {
  const seq = ++threadSeq,
    node = el('thread');
  node.textContent = 'Loading…';
  const { data, error } = await client.rpc('qs_thread', {
    p_card: folder.card,
    p_offset: offset,
  });
  if (seq !== threadSeq) return;
  node.replaceChildren();
  if (error) {
    node.textContent = 'Unable to load comments.';
    return;
  }
  for (const c of data.slice(0, 20))
    node.append(
      textNode(
        'small',
        (c.author || 'Staff') + ' · ' + new Date(c.posted).toLocaleString(),
      ),
      textNode('p', c.body),
    );
  if (offset) node.append(button('Newer', () => thread(offset - 20)));
  if (data.length > 20) node.append(button('Older', () => thread(offset + 20)));
}
el('comment').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    body = form.elements.body.value.trim(),
    f = folder;
  if (!body || !f) return;
  const b = form.querySelector('button');
  b.disabled = true;
  const { error } = await client.rpc('qs_comment', {
    p_card: f.card,
    p_body: body,
  });
  b.disabled = false;
  if (folder !== f) return;
  if (error) return say('Comment could not be saved.');
  form.reset();
  thread();
};
function editFolder(f) {
  folderForm.reset();
  el('folder-error').textContent = '';
  el('editor-title').textContent = f
    ? 'Edit folder · 编辑资料'
    : 'New folder · 新建文件夹';
  folderForm.elements.card.readOnly = !!f;
  if (f)
    for (const [key, value] of Object.entries({ ...f.info, card: f.card })) {
      const field = folderForm.elements.namedItem(key);
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement ||
        field instanceof HTMLSelectElement
      )
        field.value = value;
    }
  folderDialog.showModal();
}
el('dismiss').onclick = () => folderDialog.close();
el('new-folder').onclick = () => editFolder(null);
el('edit-folder').onclick = () => editFolder(folder);
el('back-folders').onclick = () => listFolders();
el('loose').onclick = () => openFolder(null);
el('folder-search').onsubmit = (e) => {
  e.preventDefault();
  listFolders();
};
folderForm.onsubmit = async (e) => {
  e.preventDefault();
  const { card, ...info } = Object.fromEntries(
    [...new FormData(folderForm)].map(([k, v]) => [k, v.trim()]),
  );
  const rev = folderForm.elements.card.readOnly ? folder.rev : 0,
    b = folderForm.querySelector('button'),
    v = version;
  if (!card || !info.title)
    return (el('folder-error').textContent = 'Enter a name and reference.');
  b.disabled = true;
  const { data, error } = await client.rpc('qs_save_folder', {
    p_card: card,
    p_rev: rev,
    p_info: info,
  });
  b.disabled = false;
  if (v !== version) return;
  if (error)
    return (el('folder-error').textContent =
      error.code === '23505'
        ? 'Reference already used · 编号重复'
        : 'Check dimensions or reopen the folder to refresh.');
  folderDialog.close();
  const f = { card, info, rev: data };
  if (rev) {
    folder = f;
    showInfo();
  } else {
    el('folder-search').reset();
    openFolder(f);
  }
};
function photoGrid(items, offset, seq) {
  const grid = el('files').querySelector('.results');
  grid.replaceChildren();
  if (!items.length)
    grid.textContent = 'No photos in this selection · 暂无照片';
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        entry.target.loadPreview();
      }
  });
  for (const f of items) {
    const b = button('', () => review(f, offset)),
      frame = textNode('span', 'Open preview');
    frame.className = 'thumb';
    const mark =
      f.flag === 'pick' ? '★ Pick' : f.flag === 'reshoot' ? '↻ Reshoot' : '';
    b.append(
      frame,
      textNode('strong', f.label || f.original_name || f.path),
      textNode(
        'span',
        [f.card, views[f.shot], mark].filter(Boolean).join(' · '),
      ),
      textNode('small', f.status),
    );
    b.dataset.state = f.status;
    grid.append(b);
    if (
      /\.(jpg|jpeg|webp|png)$/i.test(f.path) &&
      Number(f.bytes) > 0 &&
      Number(f.bytes) <= 2500000
    ) {
      frame.loadPreview = async () => {
        const { data, error } = await bucket().download(f.path);
        if (error || !data || seq !== request) return;
        const url = URL.createObjectURL(data);
        thumbs.push(url);
        const img = document.createElement('img');
        img.alt = '';
        img.src = url;
        img.onload = () => {
          if (seq === request) frame.replaceChildren(img);
        };
      };
      observer.observe(frame);
    } else
      frame.textContent = /\.tiff?$/i.test(f.path)
        ? 'TIFF · Download'
        : 'View original ↗';
  }
}

async function page(id, offset) {
  const v = version,
    seq = ++request,
    files = id === 'files';
  const form = new FormData(el(id + '-search')),
    bar = el(id + '-pages');
  if (files) releaseImages();
  bar.replaceChildren();
  table(id, [], 'Loading…');
  const { data, error } = await client.rpc(
    files ? 'qs_folder_images' : 'qs_works',
    {
      ...(files ? { p_card: folder?.card ?? null } : {}),
      p_query: form.get('q').trim(),
      [files ? 'p_status' : 'p_kind']: form.get('filter'),
      p_offset: offset,
    },
  );
  if (v !== version || seq !== request) return;
  if (error) return table(id, [], 'Could not load records. Search again.');
  if (files) photoGrid(data.slice(0, 40), offset, seq);
  else {
    const rows = data
      .slice(0, 40)
      .map((f) => [
        f.code,
        f.series,
        f.title_en || f.title_zh || '—',
        { O: 'Original', D: 'Design', U: 'Unit' }[f.kind],
        f.state + (f.version ? ' · v' + f.version : ''),
      ]);
    table(id, rows, 'No matches · 暂无记录');
  }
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
  fields.caption.value = f.label || f.original_name || '';
  fields.credit.value = f.credit || '';
  fields.flag.value = f.flag;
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
    const { error } = await client.rpc('qs_edit_photo', {
      p_label: fields.caption.value.trim(),
      p_credit: fields.credit.value.trim(),
      p_flag: fields.flag.value,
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
        'Check the folder reference, refresh results and check access.';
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
      if (id === 'files') listFolders();
      else if (id === 'records') page(id, 0);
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
const fileInput = el('upload').elements.file;
let localImages = [];
function discardQueue() {
  for (const url of localImages) URL.revokeObjectURL(url);
  localImages = [];
  el('queue').replaceChildren();
}
el('upload').onreset = discardQueue;
fileInput.onchange = () => {
  discardQueue();
  for (const file of fileInput.files) {
    const line = document.createElement('article');
    if (/\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
      const thumb = document.createElement('img');
      thumb.loading = 'lazy';
      thumb.alt = '';
      thumb.src = URL.createObjectURL(file);
      localImages.push(thumb.src);
      line.append(thumb);
    }
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'View · ' + file.name);
    select.add(new Option('Batch default · 默认角度', ''));
    for (const [key, label] of Object.entries(views))
      select.add(new Option(label, key));
    line.append(
      textNode(
        'span',
        file.name + ' · ' + (file.size / 1000000).toFixed(2) + ' MB',
      ),
      select,
    );
    el('queue').append(line);
  }
};
el('upload').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    b = form.querySelector('button'),
    v = version,
    fields = new FormData(form);
  const credit = fields.get('credit').trim(),
    card = folder?.card,
    angles = [...el('queue').querySelectorAll('select')].map(
      (s) => s.value || fields.get('shot'),
    ),
    files = fields.getAll('file');
  if (!credit || !card)
    return say('Enter the work reference and photo credit.');
  const locks = ['new-folder', 'back-folders', 'edit-folder']
    .map(el)
    .concat([
      ...document.querySelectorAll('nav button, #upload input, #upload select'),
    ]);
  for (const control of locks) control.disabled = true;
  b.disabled = true;
  let done = 0;
  el('issues').replaceChildren();
  try {
    for (const [i, file] of files.entries()) {
      if (v !== version || folder?.card !== card) return;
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
          metadata: {
            original_name: file.name,
            credit,
            card,
            shot: angles[i] || fields.get('shot'),
          },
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
    discardQueue();
    el('files-search').reset();
    page('files', 0);
  } finally {
    for (const control of locks) control.disabled = false;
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
