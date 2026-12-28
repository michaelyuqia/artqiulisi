const app = document.querySelector('#app'),
  role = document.querySelector('#role'),
  statusLine = document.querySelector('#status');
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';');
const field = (name, label, type = 'text', value = '') =>
  '<label>' +
  label +
  '<input name="' +
  name +
  '" type="' +
  type +
  '" value="' +
  esc(value) +
  '"></label>';
const select = (name, label, items, current) =>
  '<label>' +
  label +
  '<select name="' +
  name +
  '">' +
  items
    .map(
      ([key, name]) =>
        '<option value="' +
        esc(key) +
        '" ' +
        (key === current ? 'selected' : '') +
        '>' +
        esc(name) +
        '</option>',
    )
    .join('') +
  '</select></label>';
const options = (...keys) => keys.map((k) => [k, k]);
const form = (action, label, content = '', asset = '', id = '') =>
  '<form data-action="' +
  action +
  '" data-asset="' +
  asset +
  '" data-id="' +
  id +
  '">' +
  content +
  '<button>' +
  label +
  '</button></form>';
const photo = (id) =>
  id ? '<img alt="Study photograph" data-photo="' + esc(id) + '">' : '';
let urls = [];
async function call(action, input = {}) {
  const response = await fetch('/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: role.value, action, input }),
  });
  if (!response.ok)
    throw Error((await response.json())?.error || 'Request blocked');
  if (action === 'photo') {
    const url = URL.createObjectURL(await response.blob());
    urls.push(url);
    return url;
  }
  return response.json();
}
async function panel(item) {
  const { id: asset, revision: id, state } = item;
  const who = role.value;
  let html =
    '<article><strong>' +
    esc(item.code) +
    '</strong><p>' +
    esc(state) +
    ' · v' +
    (item.version || 0) +
    '</p>';
  if (['archivist', 'photographer'].includes(who)) {
    html += form(
      'upload',
      'Upload test photo',
      field('file', 'Photograph · 影像', 'file') +
        select(
          'shot',
          'View · 角度',
          options(
            'FRONT',
            'CAL',
            'LEFT',
            'RIGHT',
            'BACK',
            'ANGLE',
            'DETAIL',
            'SIGN',
            'MARK',
            'COND',
            'SCALE',
            'INSTALL',
          ),
        ) +
        field('credit', 'Photo credit · 摄影') +
        field('captured', 'Date · 日期', 'date'),
      asset,
    );
  }
  if (who === 'archivist')
    html += form('assign', 'Assign test photographer', '', asset);
  if (who === 'admin') {
    html += form('assign-reviewer', 'Assign reviewer · 分配审核员', '', asset);
    html += form('unassign-reviewer', 'Remove reviewer · 移除审核员', '', asset);
  }
  if (['archivist', 'artist', 'reviewer', 'admin'].includes(who)) {
    const r = id ? await call('read', { id }) : {};
    html += photo(r.display_id);
    if (r.credit) html += '<p>' + esc(r.shot) + ' · ' + esc(r.credit) + '</p>';
    if (r.feedback) html += '<p>Review · ' + esc(r.feedback) + '</p>';
    if (who === 'archivist') {
      const photos = await call('photos', { asset });
      html +=
        '<details ' +
        (!id || state === 'return' ? 'open' : '') +
        '><summary>Catalogue entry · 档案资料</summary>' +
        form(
          'save',
          'Save new revision',
          field('version', '', 'hidden', item.version || 0) +
            select(
              'title_status',
              'Title status',
              options('pending', 'titled', 'untitled'),
              r.title_status,
            ) +
            field('title_en', 'Title', 'text', r.title_en) +
            field('title_zh', '中文标题', 'text', r.title_zh) +
            select(
              'medium',
              'Medium',
              options('', 'ceramic', 'porcelain', 'oil', 'ink', 'mixed'),
              r.medium,
            ) +
            field('technique', 'Technique', 'text', r.technique) +
            ['year_from', 'year_to', 'height_mm', 'width_mm', 'depth_mm']
              .map((k) => field(k, k.replace('_', ' '), 'number', r[k]))
              .join('') +
            '<label>Description<textarea name="body_en">' +
            esc(r.body_en) +
            '</textarea></label><label>中文简介<textarea name="body_zh">' +
            esc(r.body_zh) +
            '</textarea></label>' +
            select(
              'display_id',
              'Lead photograph',
              [
                ['', 'Choose a photograph'],
                ...photos.map((p) => [
                  p.id,
                  p.shot + ' · ' + p.credit + ' · ' + p.id.slice(0, 6),
                ]),
              ],
              r.display_id,
            ),
          asset,
        ) +
        '</details>';
      if (id && state === 'draft')
        html += form('submit', 'Submit for review', '', asset, id);
    } else if (id) {
      html +=
        '<h2>' +
        esc(r.title_en || r.title_status) +
        ' ' +
        esc(r.title_zh) +
        '</h2><p>' +
        esc(
          [r.medium, r.technique, r.year_from, r.year_to]
            .filter(Boolean)
            .join(' · '),
        ) +
        ' · ' +
        esc([r.height_mm, r.width_mm, r.depth_mm].filter(Boolean).join(' × ')) +
        ' mm</p><p>' +
        esc(r.body_en) +
        '</p><p>' +
        esc(r.body_zh) +
        '</p>';
      if (who === 'artist' && state === 'submit')
        html += form(
          'confirm',
          'Confirm test revision',
          field('note', 'Confirmation reference'),
          asset,
          id,
        );
      if (who === 'reviewer') {
        if (state === 'submit')
          html += form(
            'return',
            'Return for edits',
            field('note', 'Reason'),
            asset,
            id,
          );
      }
      if (who === 'admin') {
        if (state === 'confirm')
          html += form(
            'publish',
            'Build local preview',
            field('note', 'Display rights review'),
            asset,
            id,
          );
      }
    }
  }
  if (who === 'commercial' && ['publish', 'confirm'].includes(state))
    html += form(
      'invite',
      'Create one-use invitation',
      select('client', 'Collector', options('A', 'B')) +
        field('amount', 'Optional quote', 'number') +
        select('currency', 'Currency', options('USD', 'CNY', 'EUR')),
      asset,
      id,
    );
  return html + '</article>';
}
async function render() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
  const who = role.value;
  let html = '';
  if (['A', 'B'].includes(who)) {
    html =
      '<h1>Private viewing · 私人鉴赏</h1>' +
      form(
        'redeem',
        'Open invitation',
        field('token', 'One-time invitation code'),
      );
    const items = await call('view');
    if (!items.length) html += '<p>No active invitations · 暂无可见作品</p>';
    for (const r of items)
      html +=
        '<article>' +
        photo(r.client_image) +
        '<h2>' +
        esc(r.title_en || r.name_en) +
        ' · ' +
        esc(r.title_zh || r.name_zh) +
        '</h2><p>' +
        esc(r.code) +
        '</p><p>' +
        esc(r.body_en) +
        '</p><p>' +
        esc(r.body_zh) +
        '</p><strong>' +
        esc([r.currency, r.amount].filter(Boolean).join(' ')) +
        '</strong></article>';
  } else {
    html = '<h1>Studio archive · 工作室档案</h1>';
    if (who === 'archivist')
      html +=
        '<section><h2>Register a test original</h2>' +
        form(
          'register',
          'Create draft',
          field('series', 'Test series code · TEST-XX') +
            field('en', 'Series name') +
            field('zh', '系列名'),
        ) +
        '</section>';
    if (who === 'admin') {
      html += form('build', 'Rebuild local preview');
      for (const live of await call('live'))
        html += form(
          'withdraw',
          'Withdraw preview',
          '<a href="/works/' +
            live.code.toLowerCase() +
            '/">' +
            esc(live.code) +
            '</a><a href="/zh/works/' +
            live.code.toLowerCase() +
            '/">中文</a>',
          '',
          live.revision_id,
        );
    }
    const items = await call('list');
    html += '<section><h2>Records · ' + items.length + '</h2>';
    if (!items.length)
      html += '<p>No records in this workspace. · 暂无档案</p>';
    for (const item of items) html += await panel(item);
    if (who === 'commercial')
      for (const grant of await call('grants'))
        if (!grant.revoked_at)
          html += form(
            'revoke',
            'Revoke invitation',
            '<span>' +
              esc(items.find((i) => i.id === grant.asset_id)?.code) +
              ' · ' +
              esc(grant.id.slice(0, 6)) +
              '</span>',
            '',
            grant.id,
          );
    html += '</section>';
  }
  app.innerHTML = html;
  for (const img of app.querySelectorAll('[data-photo]'))
    img.src = await call('photo', { id: img.dataset.photo });
}
async function refresh(f) {
  role.disabled = true;
  document.body.classList.add('busy');
  statusLine.textContent = 'Loading…';
  if (!f) app.replaceChildren();
  try {
    let message = '';
    if (f) {
      const { action, asset, id } = f.dataset;
      const data = Object.fromEntries(new FormData(f));
      if (data.file) {
        if (!data.file.size || data.file.size > 12582912)
          throw Error('Select an image up to 12 MB');
        data.bytes = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(data.file);
        });
        delete data.file;
      }
      const result = await call(action, { ...data, id, asset });
      message = result.token
        ? 'Copy before switching roles · ' +
          result.id.slice(0, 6) +
          '\n' +
          result.token
        : 'Saved in this rehearsal.';
    }
    await render();
    statusLine.textContent = message;
  } catch (e) {
    statusLine.textContent = e.message;
    if (!f) app.replaceChildren();
  } finally {
    role.disabled = false;
    document.body.classList.remove('busy');
  }
}
app.addEventListener('submit', (e) => {
  e.preventDefault();
  refresh(e.target);
});
role.onchange = () => refresh();
refresh();
