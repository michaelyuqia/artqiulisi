// Content data layer: series (themes), works, and derivatives/editions.
// Source files live in content/*.json (or $CONTENT_DIR). They are written by
// `python3 scripts/intake.py` from the intake spreadsheet, or edited by hand.
// Everything here is plain data; nothing is invented. Records with status "draft" stay private.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PRICE_STATUS = {
  'on-request': { en: 'Price on request', zh: '价格可询' },
  'exhibition-only': { en: 'Exhibition only · not for sale', zh: '仅供展览 · 非售品' },
  'priced-later': { en: 'Price to be announced', zh: '价格待公布' },
  priced: { en: 'Priced', zh: '已定价' },
};
export const DERIVATIVE_TYPES = {
  'flat-ceramic': { en: 'Flat ceramic edition', zh: '平面陶瓷版次' },
  porcelain: { en: 'Porcelain edition', zh: '瓷器版次' },
  other: { en: 'Derivative work', zh: '衍生作品' },
};
export const MEDIA = ['ceramic', 'porcelain', 'oil', 'ink', 'mixed'];
export const STATUSES = ['draft', 'published'];
export const TITLE_STATUS = ['titled', 'untitled', 'pending'];

const dir = process.env.CONTENT_DIR
  ? new URL(process.env.CONTENT_DIR.replace(/\/?$/, '/'), 'file://' + process.cwd() + '/')
  : new URL('../content/', import.meta.url);

const read = name => {
  const file = new URL(name, dir);
  if (!existsSync(file)) return [];
  const data = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(data)) throw new Error(fileURLToPath(file) + ' must contain a JSON array.');
  return data;
};

const bil = value => (value && typeof value === 'object' ? value : null);
const isDraft = item => item.status !== 'published';

export const rawSeries = read('series.json');
export const rawWorks = read('works.json');
export const rawDerivatives = read('derivatives.json');

/** Validate content. `legacy` = { seriesIds, workIds } already defined in src/catalogue.mjs. */
export function validateContent({ series = rawSeries, works = rawWorks, derivatives = rawDerivatives, legacy = {} } = {}) {
  const errors = [];
  const err = (kind, id, message) => errors.push(kind + ' ' + (id || '(no id)') + ': ' + message);
  const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const seriesIds = new Set(legacy.seriesIds || []);
  const recordIds = new Set(legacy.workIds || []);
  const needBilingual = (kind, id, field, value) => {
    if (!bil(value) || !String(value.en || '').trim() || !String(value.zh || '').trim()) {
      err(kind, id, field + ' needs both English and Chinese text');
    }
  };
  for (const s of series) {
    if (!slug.test(s.id || '')) err('series', s.id, 'id must be lowercase letters, digits and hyphens');
    else if (seriesIds.has(s.id)) err('series', s.id, 'duplicate series id');
    seriesIds.add(s.id);
    if (!STATUSES.includes(s.status)) err('series', s.id, 'status must be draft or published');
    if (s.status === 'published') {
      needBilingual('series', s.id, 'title', s.title);
      needBilingual('series', s.id, 'description', s.description);
    }
  }
  const workList = [];
  for (const w of works) {
    if (!/^qs-[a-z]-\d{3,4}$/.test(w.id || '')) err('work', w.id, 'id must look like qs-w-0006');
    else if (recordIds.has(w.id)) err('work', w.id, 'duplicate id');
    recordIds.add(w.id);
    workList.push(w);
    if (!STATUSES.includes(w.status)) err('work', w.id, 'status must be draft or published');
    if (w.medium && !MEDIA.includes(w.medium)) err('work', w.id, 'medium must be one of ' + MEDIA.join(', '));
    if (w.priceStatus && !PRICE_STATUS[w.priceStatus]) err('work', w.id, 'unknown price status ' + w.priceStatus);
    if (w.titleStatus && !TITLE_STATUS.includes(w.titleStatus)) err('work', w.id, 'title status must be ' + TITLE_STATUS.join('/'));
    if (w.status === 'published') {
      if (w.titleStatus !== 'untitled') needBilingual('work', w.id, 'title', w.title);
      if (!w.year) err('work', w.id, 'published works need a year');
      if (!w.size) err('work', w.id, 'published works need dimensions');
      if (!w.medium) err('work', w.id, 'published works need a medium');
    }
    if (w.seriesId && !seriesIds.has(w.seriesId)) err('work', w.id, 'series ' + w.seriesId + ' does not exist');
    if (w.image && !/^(\/|https:\/\/)/.test(w.image)) err('work', w.id, 'image must start with / or https://');
  }
  for (const d of derivatives) {
    if (!/^qs-d-\d{4}$/.test(d.id || '')) err('derivative', d.id, 'id must look like qs-d-0001');
    else if (recordIds.has(d.id)) err('derivative', d.id, 'duplicate id');
    recordIds.add(d.id);
  }
  const parentOk = new Set([...(legacy.workIds || []), ...works.map(w => w.id)]);
  for (const d of derivatives) {
    if (!d.parentId) err('derivative', d.id, 'parent_id is required');
    else if (!parentOk.has(d.parentId)) err('derivative', d.id, 'parent ' + d.parentId + ' does not exist');
    if (!STATUSES.includes(d.status)) err('derivative', d.id, 'status must be draft or published');
    if (!DERIVATIVE_TYPES[d.type]) err('derivative', d.id, 'type must be one of ' + Object.keys(DERIVATIVE_TYPES).join(', '));
    if (!PRICE_STATUS[d.priceStatus]) err('derivative', d.id, 'price status must be one of ' + Object.keys(PRICE_STATUS).join(', '));
    if (d.priceStatus === 'priced' && !(Number(d.priceUsd) > 0)) err('derivative', d.id, 'price_usd is required when price status is priced');
    if (d.priceStatus !== 'priced' && d.priceUsd) err('derivative', d.id, 'price_usd must be empty unless price status is priced');
    if (d.seriesId && !seriesIds.has(d.seriesId)) err('derivative', d.id, 'series ' + d.seriesId + ' does not exist');
    if (d.editionSize !== 'open' && d.editionSize != null && !(Number.isInteger(d.editionSize) && d.editionSize > 0)) {
      err('derivative', d.id, 'edition size must be a positive whole number or "open"');
    }
    if (d.status === 'published') {
      needBilingual('derivative', d.id, 'title', d.title);
      if (d.editionSize == null) err('derivative', d.id, 'published derivatives need an edition size (or "open")');
      if (!d.size) err('derivative', d.id, 'published derivatives need dimensions');
      if (!bil(d.material) || !d.material.en) err('derivative', d.id, 'published derivatives need a material');
    }
  }
  const parentById = new Map(works.map(w => [w.id, w]));
  for (const s of series) {
    const seen = new Set();
    for (const id of s.workIds || []) {
      if (!parentOk.has(id)) err('series', s.id, 'work ' + id + ' in work_ids does not exist');
      if (seen.has(id)) err('series', s.id, 'work ' + id + ' is listed twice');
      seen.add(id);
      const w = parentById.get(id);
      if (w?.seriesId && w.seriesId !== s.id) err('series', s.id, 'work ' + id + ' belongs to series ' + w.seriesId);
    }
    if (s.status === 'published' && !(s.workIds || []).length && !works.some(w => w.seriesId === s.id)) {
      err('series', s.id, 'published series has no works yet (keep it as draft until it does)');
    }
  }
  return errors;
}

export function loadContent(legacy) {
  const errors = validateContent({ legacy });
  if (errors.length) throw new Error('Content validation failed:\n- ' + errors.join('\n- '));
  const series = rawSeries.map(s => ({ ...s, draft: isDraft(s) }));
  const works = rawWorks.map(w => ({
    medium: 'ceramic', priceStatus: 'on-request', titleStatus: w.titleStatus === 'untitled' ? 'untitled-in-catalogue' : w.titleStatus === 'pending' ? 'pending' : 'catalogue',
    ...w, draft: isDraft(w),
  }));
  const derivatives = rawDerivatives.map(d => ({ medium: 'ceramic', ...d, workId: d.parentId, draft: isDraft(d) }));
  return { series, works, derivatives };
}
