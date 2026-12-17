import { analyze, groups, terms } from './evidence.mjs';
import { createClient } from '@supabase/supabase-js';
const el = (id) => document.getElementById(id);
const say = (msg) => (el('notice').textContent = msg);
const sections = ['records', 'files', 'team', 'jobs'];
const labels = ['Works', 'Media · 摄影与视频', 'Staff', 'Publishing'];
let client,
  version = 0;
let marker = null, watching = false, lastOffsets = {records:0,files:0};
function reset() {
  marker = null;
  version++;
  clearLibrary();
  admin = false;
  personal = null;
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
// Render only after verifying the stored bytes. Never replace a source object.
async function oriented(blob, turns) {
  if (!turns) return blob;
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    const odd = turns % 2;
    canvas.width = odd ? bitmap.height : bitmap.width;
    canvas.height = odd ? bitmap.width : bitmap.height;
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(turns * Math.PI / 2);
    ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    return await new Promise((resolve) =>
      canvas.toBlob((result) => resolve(result || blob), 'image/webp', 0.95));
  } finally { bitmap.close(); }
}
const bucket = () => client.storage.from('archive-private');
const isVideo = (name) => /\.(mp4|mov|webm)$/i.test(name);
let personal = null;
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
  ledger.close();
  clearEvidence();
  reg.close();
  clearReg();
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
    'work-description',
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
let folderOffset = 0;
const shortcuts = el('groups').querySelectorAll('button');
for (const b of shortcuts) b.onclick = () => {
  el('folder-search').elements.q.value = b.dataset.ref;
  listFolders();
};
async function listFolders(offset = 0) {
  folderOffset = offset;
  const query = el('folder-search').elements.q.value.trim();
  for (const b of shortcuts)
    b.setAttribute('aria-pressed', String(query.toUpperCase() === b.dataset.ref));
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
    p_query: query,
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
  observer = new IntersectionObserver((entries, io) => {
    for (const entry of entries) if (entry.isIntersecting && seq === librarySeq) {
      io.unobserve(entry.target);
      entry.target.loadPreview();
    }
  });
  for (const f of data.slice(0, 24)) {
    const b = button('', () => openFolder(f));
    const frame = textNode('span', '');
    frame.className = 'cover';
    frame.append(textNode('i', ''));
    const path = f.info.coverPath;
    if (f.total && /^[a-f0-9]{64}[.]webp$/.test(path)) {
      frame.loadPreview = async () => {
        const { data, error } = await bucket().download(path);
        if (error || !data || seq !== librarySeq || !frame.isConnected) return;
        const img = document.createElement('img');
        img.alt = '';
        img.onload = () => {
          if (seq === librarySeq) frame.replaceChildren(img);
        };
        const cover = await oriented(data, f.info.coverTurns);
        if (seq !== librarySeq || !frame.isConnected) return;
        img.src = URL.createObjectURL(cover);
        thumbs.push(img.src);
      };
      observer.observe(frame);
    }
    b.append(
      frame,
      textNode('small', f.card),
      textNode('strong', f.info.title),
      textNode(
        'span',
        [f.info.series, f.info.year, f.info.specs?.replace(/\n/g, ' / ')].filter(Boolean).join(' · '),
      ),
      textNode('span', f.total + ' files　 /　' + f.accepted + ' accepted'),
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
  el('folder-title').textContent = i?.title || 'All media · 全部素材';
  const size = ['height', 'width', 'depth']
    .map((k, j) => (i?.[k] ? 'HWD'[j] + ' ' + i[k] + ' ' + i.unit : ''))
    .filter(Boolean)
    .join(' × ');
  el('spec').textContent = i
    ? [folder.card, i.series, i.year, i.medium, i.technique, size || i.specs]
        .filter(Boolean)
        .join('  ·  ')
    : 'Find an existing image and assign it to a folder by reference.';
  el('work-description').textContent = i ? (i.description || 'Description pending · 作品说明待补充') : '';
  el('folder-notes').textContent =
    [size && i?.specs, i?.notes].filter(Boolean).join('\n\n') || 'No notes';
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
el('back-folders').onclick = () => listFolders(folderOffset);
el('inbox').onclick = () => {
  openFolder(null);
  el('files-search').elements.q.value = 'My uploads';
  el('folder-title').textContent = 'Incoming uploads · 待归档素材';
  el('spec').textContent =
    'Enter the destination folder reference during review. · 审核时填写目标文件夹编号。';
  page('files', 0);
};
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
  if (!items.length) grid.textContent = 'No files in this selection · 暂无素材';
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
      textNode('span', f.credit || 'Credit pending · 署名待确认'),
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
        const image = await oriented(data, f.turns);
        if (seq !== request || !frame.isConnected) return;
        const url = URL.createObjectURL(image);
        thumbs.push(url);
        const img = document.createElement('img');
        img.alt = '';
        img.src = url;
        img.onload = () => {
          if (seq === request) frame.replaceChildren(img);
        };
      };
      observer.observe(frame);
    } else if (isVideo(f.path)) {
      frame.textContent =
        '▶  ' + f.path.split('.').pop().toUpperCase() + ' · 播放视频';
      frame.classList.add('clip');
    } else
      frame.textContent = /\.tiff?$/i.test(f.path)
        ? 'TIFF · Download'
        : 'View original ↗';
  }
}

async function page(id, offset) {
  lastOffsets[id] = offset;
  const v = version,
    seq = ++request,
    files = id === 'files';
  const form = new FormData(el(id + '-search')),
    bar = el(id + '-pages');
  if (files) releaseImages();
  bar.replaceChildren();
  table(id, [], 'Loading…');
  const { data, error } = await client.rpc(
    files ? (personal ? 'qs_my_uploads' : 'qs_folder_images') : 'qs_works',
    {
      ...(files && !personal ? { p_card: folder?.card ?? null } : {}),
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
        button(f.code, () => workSources(f.code)),
        f.series,
        f.title_en || f.title_zh || '—',
        { O: 'Original', D: 'Design', U: 'Unit' }[f.kind],
        f.state + (f.version ? ' · v' + f.version : ''),
      ]);
    const searching = form.get('q').trim() || form.get('filter') || offset;
    table(id, rows, searching ? 'No registered match · 没有符合条件的已登记作品' :
      'No permanent IDs yet · 尚未分配永久作品编号。请先在摄影档案核对资料。');
    el('find-drafts').textContent = form.get('q').trim()
      ? 'Search this term in Media · 在摄影档案搜索此关键词 →'
      : 'Browse source folders · 浏览摄影档案 →';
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
  el('player').onerror = null;
  el('player').pause();
  el('player').removeAttribute('src');
  el('player').load();
  el('player').hidden = true;
  el('playback').textContent = '';
  URL.revokeObjectURL(previewURL);
  el('preview').removeAttribute('src');
  el('download').removeAttribute('href');
  el('preview').hidden = el('download').hidden = true;
  decision.reset();
  for (const id of ['filename', 'photo-info', 'feedback', 'source-work', 'source-description', 'source-note'])
    el(id).textContent = '';
}
el('close').onclick = clearReview;
dialog.oncancel = clearReview;
async function review(f, offset) {
  clearReview();
  selected = f;
  const previewOnly = /^[a-f0-9]{64}[.]webp$/.test(f.path);
  el('context').hidden = !!personal;
  el('source-work').textContent = [f.card, f.work_title, f.specs].filter(Boolean).join(' · ');
  el('source-description').textContent = f.description || 'Description pending · 作品说明待补充';
  el('source-details').open = false;
  el('source-details').hidden = !f.source_note;
  el('source-note').textContent = f.source_note || '';
  el('filename').textContent = f.original_name || f.label || f.path;
  el('download').textContent = previewOnly
    ? 'Download preview · 下载预览图'
    : 'Download original · 下载原文件';
  el('photo-info').textContent = (f.credit || 'Photographer unconfirmed · 署名待确认') + ' · ' + f.status;
  const fields = decision.elements,
    save = decision.querySelector('button');
  fields.caption.value = f.label || f.original_name || '';
  fields.credit.value = f.credit || '';
  fields.flag.value = f.flag;
  fields.card.value = f.card === 'My uploads' ? '' : f.card;
  fields.shot.value = f.shot;
  fields.note.value = f.note || '';
  fields.status.value = admin ? f.status : 'pending';
  fields.status.disabled = !admin;
  save.disabled = true;
  el('feedback').textContent = 'Verifying file · 校验中…';
  decision.hidden = !!personal;
  el('playback').textContent = 'Checking file · 正在校验';
  dialog.showModal();
  const { data: blob, error } = await bucket().download(f.path);
  if (selected !== f) return;
  if (
    error ||
    !blob ||
    f.path.split('/').pop().split('.')[0] !== (await hash(blob))
  ) {
    if (selected === f)
      el('playback').textContent =
        'Download or checksum failed · 下载或校验失败';
    return;
  }
  if (selected !== f) return;
  const display = await oriented(blob, f.turns);
  if (selected !== f) return;
  previewURL = URL.createObjectURL(display);
  el('download').href = previewURL;
  el('download').download = f.turns ? f.card + '-preview.webp' : f.path.split('/').pop();
  el('download').hidden = false;
  el('feedback').textContent =
    previewOnly
      ? 'Preview only · 仅为参考预览，原片需另行核验。'
      : 'Check the original before accepting. A return requires a note.';
  el('playback').textContent = '';
  if (isVideo(f.path)) {
    const player = el('player');
    player.hidden = false;
    player.onerror = () => {
      if (selected === f)
        el('playback').textContent =
          'Unsupported codec. Download the original · 浏览器无法播放，请下载原片。';
    };
    player.src = previewURL;
  } else if (!/\.tiff?$/i.test(f.path)) {
    el('preview').onerror = () => {
      el('preview').hidden = true;
    };
    el('preview').src = previewURL;
    el('preview').hidden = false;
  }
  if (personal) return;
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
const ledger=el('ledger'), claimForm=el('claim-form'), cf=claimForm.elements;
let evidenceSeq=0;
function clearEvidence() {
  evidenceSeq++;
  claimForm.reset();
  claimForm.onsubmit=null;
  cf.photo.replaceChildren();
  el('evidence-fields').replaceChildren();
  el('evidence-heading').textContent='';
  el('evidence-checks').textContent='';
  el('claim-msg').textContent='';
}
ledger.onclose=clearEvidence;
el('ledger-close').onclick=()=>ledger.close();
for(const [field,label] of Object.entries(terms)) cf.field.add(new Option(label,field));
async function evidenceBook() {
  const f=folder;
  if(!f) return;
  clearEvidence();
  const seq=evidenceSeq;
  const msg=el('claim-msg'), fields=el('evidence-fields');
  claimForm.hidden=true;
  el('evidence-heading').textContent=f.info.title+' · '+f.card;
  ledger.showModal();
  msg.textContent='Loading · 读取中…';
  const {data,error}=await client.rpc('qs_evidence',{p_card:f.card,p_entry:null});
  if(seq!==evidenceSeq || !ledger.open) return;
  if(error){msg.textContent='Unable to read evidence · 暂无法读取';return;}
  function render(r) {
    const result=analyze(f.card,f.info,r.files,r.statements,r.code);
    const approved=r.files.filter(file=>file.status==='accepted' && file.flag!=='reshoot');
    const panel=el('evidence-checks');
    panel.replaceChildren();
    panel.append(textNode('strong',(r.code || 'Candidate · 待登记')+'　/　'+result.claims.filter(c=>c.value).length+' of '+result.claims.length+' fields · 已有资料'));
    const usable=result.checks.find(c=>c.id==='artifact_in_usable_file')?.ok;
    panel.append(textNode('p',[
      r.files.length+' files · '+approved.length+' accepted / 已通过',
      usable?'Usable evidence · 有可用素材':'Review needed · 缺可用素材',
      r.files.filter(x=>!x.credit).length+' credits pending · 署名待核'
    ].join('　/　')));
    panel.append(textNode('p','No rights granted · 本页只记录依据。权属与授权须独立核验，未授权 AI 或交易。'));
    fields.replaceChildren();
    cf.photo.replaceChildren(new Option('Document or reference only · 仅文献或说明',''));
    for(const img of approved) cf.photo.add(new Option(img.label || img.path,img.path));
    let group;
    for(const c of result.claims) {
      if(group!==c.group) {
        group=c.group;
        fields.append(textNode('h3',groups[group] || group));
      }
      const history=r.statements.filter(x=>x.field===c.key);
      const item=document.createElement('article');
      const head=button(terms[c.key]+' ＋',()=>{
        claimForm.reset();
        cf.field.value=c.key;
        cf.value.focus();
      });
      const state=!c.value?'Missing · 待补':c.status==='observed'?'Observed · 图像可见':'Reported · 据资料';
      item.append(head,textNode('small',state));
      if(c.value) item.append(textNode('p',c.value));
      if(c.source) item.append(textNode('span',c.source));
      if(history.length) {
        const log=document.createElement('details');
        log.append(textNode('summary','Source history · 依据记录 ('+history.length+')'));
        for(const h of history) {
          const file=r.files.find(x=>x.path===h.path);
          log.append(textNode('p',[h.value,h.source,h.path && (file?.label || h.path),h.path && 'Review #'+h.review_id,new Date(h.entered).toLocaleString(),h.actor].filter(Boolean).join(' · ')));
        }
        item.append(log);
      }
      fields.append(item);
    }
    claimForm.hidden=false;
    el('claim-save').disabled=false;
    claimForm.onsubmit=async e=>{
      e.preventDefault();
      if(seq!==evidenceSeq || el('claim-save').disabled) return;
      const entry={field:cf.field.value,source:cf.source.value.trim(),value:cf.value.value.trim(),path:cf.photo.value,
        previous:r.statements.find(x=>x.field===cf.field.value)?.id || 0,rev:f.rev};
      el('claim-save').disabled=true;
      const saved=await client.rpc('qs_evidence',{p_card:f.card,p_entry:entry});
      if(seq!==evidenceSeq) return;
      if(saved.error){
        el('claim-save').disabled=false;
        msg.textContent='Check source or refresh changed records · 核对来源。如资料已更新，请复制文字后重新打开。';
        return;
      }
      claimForm.reset();
      render(saved.data);
      msg.textContent='Saved to source history · 已保留新旧依据，未覆盖作品档案。';
    };
  }
  render(data);
  msg.textContent='';
}
el('evidence-open').onclick=evidenceBook;

const reg = el('registration'), regForm = el('reg-form'), rf = regForm.elements;
let regSeq = 0;
function clearReg() {
  regSeq++;
  regForm.reset();
  regForm.hidden = true;
  regForm.onsubmit = null;
  el('reg-body').replaceChildren();
  el('reg-status').textContent = '';
  el('reg-title').textContent = 'Review identity · 核对身份';
}
reg.onclose = clearReg;
el('reg-close').onclick = () => reg.close();
function startReg() {
  clearReg();
  reg.showModal();
  el('reg-status').textContent = 'Loading · 正在核对…';
  return regSeq;
}
function choice() {
  const op = rf.op.value;
  rf.prefix.required = ['O','D'].includes(op);
  rf.target.required = ['D','link'].includes(op);
  el('reg-series').hidden = rf.prefix.disabled = !rf.prefix.required;
  el('reg-target').hidden = rf.target.disabled = !rf.target.required;
  rf.confirmed.checked = false;
  el('reg-save').textContent = { O:'Assign original ID · 分配原作编号', D:'Assign design ID · 分配设计编号', link:'Link folder · 关联文件夹', revise:'Save version · 保存版本' }[op];
}
rf.op.onchange = choice;
async function inspectRegistration(card) {
  const seq = startReg(), body = el('reg-body'), msg = el('reg-status');
  const { data:r, error } = await client.rpc('qs_registration',{p_card:card,p_action:'inspect',p_input:{}});
  if (seq !== regSeq || !reg.open) return;
  if (error) { msg.textContent = 'Cannot read source · 暂时无法读取，请刷新。'; return; }
  const d = r.data;
  el('reg-title').textContent = (r.code || 'Unregistered · 未登记') + ' / ' + card;
  msg.textContent = '';
  const section = (title, value) => body.append(textNode('strong',title),textNode('p',value));
  section([d.title,d.titleEn,d.series,d.year].filter(Boolean).join(' · '),
    [d.medium,d.technique,d.specs,...['height','width','depth'].map(k=>d[k] && k+' '+d[k]+' '+d.unit)].filter(Boolean).join(' · ') || 'Specifications pending · 规格待核');
  section('Studio description · 工作室说明', [d.description,d.descriptionEn].filter(Boolean).join('\n') || 'Pending · 待补充');
  const previews = r.files.filter(f=>!f.path.includes('/')).length;
  section('Evidence · 已内部通过', r.files.length+' files · '+previews+' previews / 预览 · '+r.files.filter(f=>!f.credit).length+' credits pending / 署名待核');
  for (const file of r.files) {
    const details = document.createElement('details');
    details.append(textNode('summary',file.label || file.path),textNode('p',[file.shot,file.credit || '署名待核',file.source,file.path].filter(Boolean).join(' · ')));
    body.append(details);
  }
  section('Title matches · 同名核对',r.matches.map(x=>[x.card,x.title,x.specs,x.code].filter(Boolean).join(' · ')).join('\n') || 'No same-title folder. Check other titles manually. 未发现同名文件夹，请核对异名作品。');
  section('Rights · 权限','Private only · 内部登记不确认权属，不授权发布、AI 使用或许可交易。');
  if (r.code) {
    section('History · 最近登记记录',r.events.map(x=>'v'+x.version+' · '+x.card+' · '+x.operation+' · '+x.photos+' files · '+new Date(x.created_at).toLocaleString()+'\n'+x.reason+' · '+x.actor).join('\n\n'));
    if(!r.primary) body.append(textNode('p','Supplementary folder · 补充素材，不覆盖主档案说明。'));
  }
  if (!admin || !r.files.length) {
    msg.textContent = admin ? 'Accept a file privately first · 请先内部通过至少一份素材。' : 'Only admins can register · 仅管理员可登记。';
    return;
  }
  for (const opt of rf.op.options) opt.disabled = opt.hidden = (opt.value === 'revise') !== !!r.code;
  rf.op.value = r.code ? 'revise' : 'link';
  choice();
  regForm.hidden = false;
  el('reg-save').disabled = false;
  regForm.onsubmit = async e => {
    e.preventDefault();
    if (seq !== regSeq || el('reg-save').disabled) return;
    const op=rf.op.value;
    const input={token:r.token, confirmed:rf.confirmed.checked, reason:rf.reason.value.trim(), kind:op,
      target:rf.target.disabled ? '' : rf.target.value.trim(), series:rf.prefix.disabled ? '' : rf.prefix.value.trim()};
    el('reg-save').disabled = true;
    const result=await client.rpc('qs_registration',{p_card:card,p_action:['O','D'].includes(op)?'create':op,p_input:input});
    if (seq !== regSeq) return;
    if (result.error) {
      const err=result.error.message;
      msg.textContent = err.includes('Stale') ? 'Record changed · 资料已变化，请重新打开核对。' :
        err.includes('Evidence already') ? 'File linked elsewhere · 同一文件已登记到其他作品，请关联已有编号。' :
        err.includes('Unchanged') ? 'No changes · 无需重复保存。' : 'Check the ID, series, rights and reason · 请核对编号、系列、权限和登记依据。';
      el('reg-save').disabled=false;
      return;
    }
    regForm.hidden=true;
    msg.textContent = result.data.code+' · v'+result.data.version+' · Saved privately · 已保存，未公开';
    if (!el('records').hidden) page('records',0);
  };
}
el('register').onclick = () => { if (folder) inspectRegistration(folder.card); };
async function workSources(code) {
  const seq=startReg();
  const {data,error}=await client.rpc('qs_work_sources',{p_code:code});
  if(seq!==regSeq || !reg.open) return;
  el('reg-title').textContent=code;
  el('reg-status').textContent=error?'Access unavailable · 暂时无法读取':data.length?'Primary first · 主档案在前，点击查看证据与记录。':'No linked folder · 暂无关联';
  for(const card of data) el('reg-body').append(button(card+' →',()=>inspectRegistration(card)));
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
    say(
      'Access unavailable. Contact your studio administrator. · 暂无权限，请联系工作室。',
    );
    return;
  }
  el('identity').textContent =
    session.user.email + ' · ' + data.roles.join(' / ');
  admin = data.roles.includes('admin');
  personal =
    data.roles.includes('photographer') && data.archive == null
      ? session.user.id
      : null;
  el('new-folder').hidden = el('back-folders').hidden = !!personal;
  for (const o of el('files-search').elements.filter.options)
    o.hidden = !!personal && ['pick', 'reshoot'].includes(o.value);
  el('media-heading').textContent = personal
    ? 'My uploads · 我的上传'
    : 'Media review · 素材审核';
  if (data.archive != null) {
    const baseline = await client.rpc('qs_change_marker');
    if (version !== v) return;
    marker = baseline.data;
  }
  const nav = document.querySelector('nav');
  nav.replaceChildren();
  sections.forEach((id, i) => {
    if (
      [data.archive, data.archive ?? personal, data.staff, data.jobs][i] == null
    )
      return;
    const b = document.createElement('button');
    b.textContent = labels[i];
    if (id === 'files' && !personal) el('find-drafts').onclick = () => {
      el('folder-search').elements.q.value = el('records-search').elements.q.value.trim();
      b.click();
    };
    b.onclick = () => {
      sections.forEach((k) => (el(k).hidden = k !== id));
      for (const btn of nav.children)
        btn.setAttribute('aria-pressed', String(btn === b));
      if (id === 'files' && personal) {
        openFolder(null);
        el('batch').hidden = false;
        el('folder-title').textContent = 'Media upload · 素材上传';
        el('spec').textContent =
          'Only your own files are visible here. Include the work reference in the filename. · 仅显示本人上传的素材，请在文件名中写明作品编号。';
      } else if (id === 'files') listFolders();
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
  (data.archive != null ? nav.children[1] : nav.firstChild)?.click();
}
const fileInput = el('upload').elements.file;
let queue = [],
  busy = false;
function discardQueue() {
  for (const item of queue) URL.revokeObjectURL(item.url);
  queue = [];
  el('queue').replaceChildren();
  el('meter').hidden = true;
  el('send').disabled = true;
}
el('upload').onreset = discardQueue;
function ready() {
  el('send').disabled = busy || !queue.length || queue.some((x) => x.invalid);
  el('send').textContent = queue.length
    ? 'Upload · 上传 (' + queue.length + ')'
    : 'Upload files · 上传素材';
}
function enqueue(files) {
  if (busy) return;
  el('issues').replaceChildren();
  for (const file of files) {
    if (
      queue.some(
        (x) =>
          x.file.name === file.name &&
          x.file.size === file.size &&
          x.file.lastModified === file.lastModified,
      )
    ) {
      el('issues').append(
        textNode('li', file.name + ' — already queued · 已在列表中'),
      );
      continue;
    }
    const line = document.createElement('article');
    const invalid =
      !file.size ||
      file.size > 50000000 ||
      !/\.(jpg|jpeg|png|webp|tiff?|mov|mp4|webm)$/i.test(file.name);
    const item = { file, line, invalid };
    queue.push(item);
    if (!invalid && !/\.tiff?$/i.test(file.name)) {
      const video = isVideo(file.name),
        thumb = document.createElement(video ? 'video' : 'img');
      if (video) {
        thumb.controls = true;
        thumb.preload = 'metadata';
        thumb.playsInline = true;
      } else {
        thumb.loading = 'lazy';
        thumb.alt = '';
      }
      item.url = URL.createObjectURL(file);
      thumb.src = item.url;
      line.append(thumb);
    }
    const select = document.createElement('select');
    item.select = select;
    select.setAttribute('aria-label', 'View · ' + file.name);
    select.add(new Option('Default · 默认角度', ''));
    for (const [key, label] of Object.entries(views))
      select.add(new Option(label, key));
    const remove = button('Remove · 移除', () => {
      if (busy) return;
      queue = queue.filter((x) => x !== item);
      URL.revokeObjectURL(item.url);
      line.remove();
      ready();
    });
    remove.className = 'ghost';
    item.state = textNode(
      'small',
      invalid ? 'Remove · 文件为空、格式不支持或超过 50 MB' : 'Ready · 待上传',
    );
    line.append(
      textNode(
        'span',
        file.name + ' · ' + (file.size / 1000000).toFixed(2) + ' MB',
      ),
      select,
      item.state,
      remove,
    );
    el('queue').append(line);
  }
  fileInput.value = '';
  ready();
}
fileInput.onchange = () => enqueue([...fileInput.files]);
const drop = el('drop');
for (const name of ['dragover', 'dragleave', 'drop'])
  drop.addEventListener(name, (e) => {
    e.preventDefault();
    drop.classList.toggle('over', name === 'dragover');
    if (name === 'drop') enqueue([...e.dataTransfer.files]);
  });
el('upload').onsubmit = async (e) => {
  e.preventDefault();
  const v = version,
    fields = new FormData(e.target);
  const credit = fields.get('credit').trim(),
    card = personal ? 'My uploads' : folder?.card;
  if (busy || !card || !queue.length || queue.some((x) => x.invalid)) return;
  if (!credit) {
    el('progress').textContent = 'Enter a credit · 请填写署名';
    return;
  }
  const locks = [
    el('new-folder'),
    el('back-folders'),
    el('edit-folder'),
    ...document.querySelectorAll(
      'nav button,#upload input,#upload select,#queue button',
    ),
  ];
  busy = true;
  ready();
  for (const control of locks) control.disabled = true;
  const meter = el('meter');
  meter.max = queue.length;
  meter.value = 0;
  meter.hidden = false;
  el('issues').replaceChildren();
  const total = queue.length;
  try {
    for (const [i, item] of queue.entries()) {
      const { file, state, select } = item;
      if (v !== version) return;
      el('progress').textContent = i + 1 + ' / ' + total + ' · ' + file.name;
      try {
        state.textContent = 'Checking · 校验中';
        const ext = file.name.split('.').pop().toLowerCase();
        const path =
          'intake/' +
          (personal ? personal + '/' : '') +
          (await hash(file)) +
          '.' +
          ext;
        if (v !== version) return;
        state.textContent = 'Uploading · 上传中';
        const { error } = await bucket().upload(path, file, {
          upsert: false,
          metadata: {
            original_name: file.name,
            credit,
            card,
            shot: select.value || fields.get('shot'),
          },
        });
        if (v !== version) return;
        if (error) throw error;
        item.done = true;
        state.textContent = 'Uploaded · 已上传';
      } catch (error) {
        state.textContent =
          String(error?.statusCode) === '409' ||
          /duplicate|already exists/i.test(error?.message || '')
            ? 'Already stored · 已存在，请移除'
            : 'Retry · 上传失败，请重试';
      }
      meter.value = i + 1;
    }
    if (v !== version) return;
    for (const item of queue.filter((x) => x.done)) {
      URL.revokeObjectURL(item.url);
      item.line.remove();
    }
    queue = queue.filter((x) => !x.done);
    el('progress').textContent =
      total -
      queue.length +
      ' / ' +
      total +
      ' uploaded privately · 已私密上传' +
      (queue.length ? ' — Check remaining files · 请检查剩余文件' : '');
    el('files-search').reset();
    page('files', 0);
  } finally {
    busy = false;
    for (const control of locks) control.disabled = false;
    ready();
  }
};
el('login').onsubmit = async (e) => {
  e.preventDefault();
  const b = e.target.querySelector('button');
  if (b.disabled) return;
  const label = b.textContent;
  b.disabled = true;
  b.textContent = 'Sending… · 发送中';
  let delay = 0;
  try {
    const { error } = await client.auth.signInWithOtp({
      email: new FormData(e.target).get('email').trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: location.origin + '/studio/',
      },
    });
    if (error?.status === 429) {
      say(
        'Email limit reached. Check your inbox for an earlier link or try later. · 邮件发送已达上限，请查收之前的登录邮件或稍后再试。',
      );
      delay = 60;
    } else if (error) {
      say(
        'Link unavailable. Confirm your invitation with the studio. · 暂时无法发送，请联系工作室确认邀请。',
      );
    } else {
      say(
        'Check your inbox and spam folder. Open the link on a trusted device. · 请查看收件箱及垃圾邮件，并在可信设备上打开链接。',
      );
      delay = 60;
    }
  } catch {
    say('Connection failed. Please try again. · 连接失败，请稍后再试。');
  } finally {
    const restore = () => {
      b.textContent = label;
      b.disabled = false;
    };
    if (delay) {
      const tick = () => {
        b.textContent = 'Resend · 重新发送 (' + delay + 's)';
      };
      tick();
      const timer = setInterval(() => {
        if (--delay > 0) return tick();
        clearInterval(timer);
        restore();
      }, 1000);
    } else restore();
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
  if (new URLSearchParams(location.search).get('view') === 'provenire') {
    el('entry').querySelector('h1, h2').textContent = 'Provenire · Studio archive';
  }
  const receivedLink = Boolean(location.hash);
  const { data, error } = await client.auth.getSession();
  history.replaceState(null, '', '/studio/');
  el('login').querySelector('button').disabled = false;
  if (error || (!data.session && receivedLink))
    return say(
      'Your link expired. Request another sign-in link. · 链接已失效，请重新申请。',
    );
  await openDesk(data.session);
  client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') reset();
  });
}
start().catch(() =>
  say('Studio connection unavailable. Please try again later.'),
);

// Refresh the same private source from either entrance. Never replace an editor.
function canRefresh() {
  return marker !== null && !document.hidden && !busy && !queue.length &&
    !document.querySelector('dialog[open]') && !el('comment').elements.body.value &&
    !document.activeElement?.matches('input,textarea,select');
}
async function refreshSource() {
  if (watching || !canRefresh()) return;
  const v=version;
  watching=true;
  try {
    const {data,error}=await client.rpc('qs_change_marker');
    if (v!==version || error) return;
    if (data===null) { reset(); return; }
    if (data===marker || !canRefresh()) return;
    if (!el('records').hidden) await page('records',lastOffsets.records);
    else if (!el('files').hidden) {
      if (!el('folders').hidden) await listFolders(folderOffset);
      else {
        if (folder) {
          const prior=folder;
          const {data:r}=await client.rpc('qs_registration',{p_card:prior.card,p_action:'inspect',p_input:{}});
          if (!r || folder!==prior || !canRefresh() || el('files').hidden) return;
          folder={...prior,info:r.data,rev:r.rev};
          showInfo();
          thread();
        }
        await page('files',lastOffsets.files);
      }
    } else return;
    if(v===version) marker=data;
  } finally { watching=false; }
}
setInterval(refreshSource,15000);
document.addEventListener('visibilitychange',refreshSource);
