#!/usr/bin/env python3
"""Content intake for the Qiuli Si Studio site.

  python3 scripts/intake.py template [outdir]      write the blank XLSX/CSV templates + JSON schemas
  python3 scripts/intake.py import FILE_OR_CSV_DIR [--dry-run]
                                                   replace content/*.json from the filled sheet, then validate
  python3 scripts/intake.py folders [--dry-run]    read content/{works,derivatives,series}/<id>/ folders
                                                   (essay.md, essay.zh.md, images/) into the JSON records

The column spec below is the single source of truth for the sheet, the CSV templates and the JSON schemas.
Rows whose id starts with SAMPLE (case-insensitive) are examples and are never imported.
"""
import csv, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / 'content'
STATUS = ['draft', 'published']
MEDIA = ['ceramic', 'porcelain', 'oil', 'ink', 'mixed']
PRICE = ['on-request', 'exhibition-only', 'priced-later', 'priced']
DTYPES = ['flat-ceramic', 'porcelain', 'other']
TITLE_STATUS = ['titled', 'untitled', 'pending']

# (column, required_to_publish, help_en_zh, allowed_values)
SPEC = {
 'Series': [
  ('id', 'always', 'Permanent slug, lowercase-with-hyphens, e.g. wind-and-snow. Appears in /series/<id>/ · 永久标识，小写加连字符', None),
  ('status', 'always', 'draft = hidden, published = public · draft 不公开，published 公开', STATUS),
  ('title_en', 'publish', 'Series title (English) · 系列名（英文）', None),
  ('title_zh', 'publish', 'Series title (中文) · 系列名（中文）', None),
  ('description_en', 'publish', 'One or two sentences for cards (English) · 卡片简介（英文）', None),
  ('description_zh', 'publish', 'One or two sentences for cards (中文) · 卡片简介（中文）', None),
  ('statement_en', 'optional', 'The artist\'s statement/essay on the theme. Blank line = new paragraph · 系列阐述（英文），空行分段', None),
  ('statement_zh', 'optional', 'Statement (中文) · 系列阐述（中文）', None),
  ('cover_image', 'optional', 'Path like /artworks/xyz.webp, or leave blank and use the folder convention · 封面图路径，可留空', None),
  ('cover_alt_en', 'optional', 'Cover description for screen readers (English) · 封面图说明（英文）', None),
  ('cover_alt_zh', 'optional', 'Cover description (中文) · 封面图说明（中文）', None),
  ('year_start', 'optional', 'First year of the series, e.g. 2018 · 起始年份', None),
  ('year_end', 'optional', 'Last year, blank if ongoing · 结束年份，进行中留空', None),
  ('work_ids', 'optional', 'Ordered list of work IDs separated by ; e.g. qs-c-004;qs-w-0006 · 作品 ID 按展示顺序，用 ; 分隔', None),
  ('notes_internal', 'never published', 'Private notes, never put on the site · 内部备注，不会公开', None),
 ],
 'Works': [
  ('id', 'always', 'Permanent ID, e.g. qs-w-0006 (this is what the QR code points to; never reuse) · 永久编号，二维码指向它', None),
  ('status', 'always', 'draft = hidden, published = public · draft 不公开，published 公开', STATUS),
  ('series_id', 'optional', 'Series this work belongs to (id from the Series sheet) · 所属系列 id', None),
  ('title_status', 'optional', 'titled / untitled (intentionally no title) / pending · 有题名 / 无题 / 待定', TITLE_STATUS),
  ('title_en', 'publish*', 'Title (English). Leave blank if untitled · 作品名（英文），无题则留空', None),
  ('title_zh', 'publish*', 'Title (中文) · 作品名（中文）', None),
  ('year', 'publish', 'Year made, e.g. 2024 · 创作年份', None),
  ('medium', 'publish', 'ceramic / porcelain / oil / ink / mixed · 媒材', MEDIA),
  ('size', 'publish', 'As recorded, e.g. 120 × 240 cm (height × width) · 尺寸，高 × 宽', None),
  ('description_en', 'optional', 'Essay, ideally 100–200 words (English) · 作品介绍（英文）', None),
  ('description_zh', 'optional', 'Essay (中文) · 作品介绍（中文）', None),
  ('image', 'optional', 'Path like /artworks/xyz.webp, or use the folder convention · 图片路径，可留空', None),
  ('image_alt_en', 'optional', 'Image description (English) · 图片说明（英文）', None),
  ('image_alt_zh', 'optional', 'Image description (中文) · 图片说明（中文）', None),
  ('price_status', 'optional', 'on-request (default) / exhibition-only / priced-later · 价格状态', PRICE[:3]),
  ('catalogue_page', 'optional', 'PDF page in the studio brochure, if any · 图册页码', None),
  ('notes_internal', 'never published', 'Private notes · 内部备注', None),
 ],
 'Derivatives': [
  ('id', 'always', 'Permanent ID, e.g. qs-d-0001 (own QR code) · 永久编号，有独立二维码', None),
  ('status', 'always', 'draft = hidden, published = public · draft 不公开，published 公开', STATUS),
  ('parent_id', 'always', 'ID of the ORIGINAL work this derives from (must exist) · 所源自的原作 ID（必须存在）', None),
  ('series_id', 'optional', 'Leave blank to inherit the original\'s series · 留空则继承原作所属系列', None),
  ('type', 'always', 'flat-ceramic / porcelain / other · 类型：平面陶瓷 / 瓷器 / 其他', DTYPES),
  ('title_en', 'publish', 'Title (English) · 名称（英文）', None),
  ('title_zh', 'publish', 'Title (中文) · 名称（中文）', None),
  ('edition_size', 'publish', 'Whole number (e.g. 100) or open · 版数，整数或 open（不限版）', None),
  ('edition_numbers', 'optional', 'Numbers released, e.g. 1–100, or unnumbered · 编号范围或 unnumbered', None),
  ('material_en', 'publish', 'Material (English) · 材质（英文）', None),
  ('material_zh', 'optional', 'Material (中文) · 材质（中文）', None),
  ('size', 'publish', 'Dimensions, e.g. 30 × 60 cm · 尺寸', None),
  ('year', 'optional', 'Year produced · 制作年份', None),
  ('price_status', 'always', 'on-request / exhibition-only / priced-later / priced · 价格状态', PRICE),
  ('price_usd', 'only if priced', 'USD number, ONLY when price_status = priced · 仅当 priced 时填美元数字', None),
  ('description_en', 'optional', 'Short description (English) · 简介（英文）', None),
  ('description_zh', 'optional', 'Short description (中文) · 简介（中文）', None),
  ('image', 'optional', 'Photo of the actual piece, e.g. /artworks/xyz.webp · 实物照片路径', None),
  ('image_alt_en', 'optional', 'Image description (English) · 图片说明（英文）', None),
  ('image_alt_zh', 'optional', 'Image description (中文) · 图片说明（中文）', None),
  ('notes_internal', 'never published', 'Private notes · 内部备注', None),
 ],
}
SAMPLE = {
 'Series': {'id': 'SAMPLE-theme-one', 'status': 'draft', 'title_en': 'SAMPLE theme title', 'title_zh': '示例主题名', 'description_en': 'SAMPLE: one-line summary of the theme.', 'description_zh': '示例：主题的一句话简介。', 'work_ids': 'qs-c-004;qs-w-0006', 'notes_internal': 'SAMPLE row — never imported'},
 'Works': {'id': 'SAMPLE-qs-w-0006', 'status': 'draft', 'series_id': 'SAMPLE-theme-one', 'title_status': 'titled', 'title_en': 'SAMPLE title', 'title_zh': '示例作品名', 'year': 2026, 'medium': 'ceramic', 'size': '100 × 100 cm', 'description_en': 'SAMPLE essay text.', 'description_zh': '示例介绍文字。', 'price_status': 'on-request', 'notes_internal': 'SAMPLE row — never imported'},
 'Derivatives': {'id': 'SAMPLE-qs-d-0001', 'status': 'draft', 'parent_id': 'qs-c-004', 'type': 'flat-ceramic', 'title_en': 'SAMPLE edition title', 'title_zh': '示例版次名', 'edition_size': 100, 'edition_numbers': '1–100', 'material_en': 'SAMPLE glazed ceramic tile', 'material_zh': '示例釉面陶瓷板', 'size': '30 × 60 cm', 'year': 2027, 'price_status': 'priced-later', 'notes_internal': 'SAMPLE row — never imported'},
}
README_LINES = [
 'QIULI SI STUDIO — CONTENT INTAKE  ·  内容录入表',
 '',
 'Fill the three sheets: Series (themes), Works (originals), Derivatives (flat ceramic / porcelain editions).',
 '填写三张表：Series（系列/主题）、Works（原作）、Derivatives（衍生品/版次）。',
 '',
 'Row 1 = column keys (do not rename). Row 2 = hints. Row 3 = a SAMPLE example (grey) — it is ignored on import. Start your own rows at row 4.',
 '第 1 行为字段名（请勿修改），第 2 行为提示，第 3 行为灰色示例（导入时忽略），请从第 4 行开始填写。',
 '',
 'Rules / 规则:',
 '1. Every record needs a permanent id. IDs are never reused or renamed once a QR code is printed. 每条记录有永久 id，二维码印出后不可更改或复用。',
 '2. Leave a cell blank if unknown. Do NOT guess titles, dates, sizes, edition sizes or prices. 不确定就留空，请勿猜测。',
 '3. status = draft keeps a record off the public site; switch to published only when approved. status=draft 不公开。',
 '4. Derivatives must have a parent_id pointing to an existing original (Works sheet, or an existing id such as qs-c-004). 衍生品必须有 parent_id。',
 '5. price_usd only when price_status = priced. 仅当 priced 时填价格。',
 '6. Images: put files in content/works/<id>/images/ (see README.md) or give a path in the image column. 图片放入对应文件夹或在 image 列填路径。',
 '7. To put an existing catalogue work (qs-c-001 … qs-c-026) in a series, list its id in the series\' work_ids. 已有图册作品请在系列的 work_ids 中列出。',
 '',
 'Lists / 取值: status = ' + ' | '.join(STATUS) + '; medium = ' + ' | '.join(MEDIA) + '; price_status = ' + ' | '.join(PRICE) + '; type = ' + ' | '.join(DTYPES) + '; title_status = ' + ' | '.join(TITLE_STATUS),
]

def template(outdir):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.worksheet.datavalidation import DataValidation
    from openpyxl.utils import get_column_letter
    out = Path(outdir); (out / 'csv').mkdir(parents=True, exist_ok=True)
    wb = Workbook(); ws = wb.active; ws.title = 'README'
    for i, line in enumerate(README_LINES, 1):
        ws.cell(i, 1, line).font = Font(bold=(i == 1), size=13 if i == 1 else 11)
    ws.column_dimensions['A'].width = 150
    head = PatternFill('solid', fgColor='141E22'); grey = PatternFill('solid', fgColor='E6E3DA')
    for name, cols in SPEC.items():
        sh = wb.create_sheet(name)
        for c, (key, req, hint, allowed) in enumerate(cols, 1):
            h = sh.cell(1, c, key); h.font = Font(bold=True, color='FFFFFF'); h.fill = head
            t = sh.cell(2, c, '[' + req + '] ' + hint); t.font = Font(italic=True, size=9, color='62645E')
            t.alignment = Alignment(wrap_text=True, vertical='top')
            s = sh.cell(3, c, SAMPLE[name].get(key, '')); s.fill = grey; s.font = Font(color='62645E')
            sh.column_dimensions[get_column_letter(c)].width = 34 if key.startswith(('description', 'statement')) else 20
            if allowed:
                dv = DataValidation(type='list', formula1='"' + ','.join(allowed) + '"', allow_blank=True)
                sh.add_data_validation(dv); dv.add(f'{get_column_letter(c)}4:{get_column_letter(c)}500')
        sh.row_dimensions[2].height = 78
        sh.freeze_panes = 'B4'
        with open(out / 'csv' / (name.lower() + '.csv'), 'w', newline='', encoding='utf-8-sig') as f:
            w = csv.writer(f); w.writerow([k for k, *_ in cols]); w.writerow([SAMPLE[name].get(k, '') for k, *_ in cols])
    wb.save(out / 'qiuli-si-content-intake.xlsx')
    schemas(out / 'schema')
    print('Wrote', out / 'qiuli-si-content-intake.xlsx', 'and csv/ + schema/')

def schemas(dest):
    dest.mkdir(parents=True, exist_ok=True)
    bil = {'type': 'object', 'properties': {'en': {'type': 'string'}, 'zh': {'type': 'string'}}, 'additionalProperties': False}
    common = {'id': {'type': 'string'}, 'status': {'enum': STATUS}, 'image': {'type': 'string', 'pattern': '^(/|https://)'}, 'imageAlt': bil}
    defs = {
     'series': ({**common, 'title': bil, 'description': bil, 'statement': bil, 'yearStart': {'type': 'integer'}, 'yearEnd': {'type': 'integer'}, 'workIds': {'type': 'array', 'items': {'type': 'string'}, 'uniqueItems': True}}, ['id', 'status']),
     'work': ({**common, 'seriesId': {'type': 'string'}, 'titleStatus': {'enum': TITLE_STATUS}, 'title': bil, 'year': {'type': 'integer'}, 'medium': {'enum': MEDIA}, 'size': {'type': 'string'}, 'description': bil, 'priceStatus': {'enum': PRICE[:3]}, 'page': {'type': 'integer'}, 'gallery': {'type': 'array', 'items': {'type': 'string'}}}, ['id', 'status']),
     'derivative': ({**common, 'parentId': {'type': 'string'}, 'seriesId': {'type': 'string'}, 'type': {'enum': DTYPES}, 'title': bil, 'editionSize': {'oneOf': [{'type': 'integer', 'minimum': 1}, {'const': 'open'}]}, 'editionNumbers': {'type': 'string'}, 'material': bil, 'size': {'type': 'string'}, 'year': {'type': 'integer'}, 'priceStatus': {'enum': PRICE}, 'priceUsd': {'type': 'number', 'exclusiveMinimum': 0}, 'description': bil, 'gallery': {'type': 'array', 'items': {'type': 'string'}}}, ['id', 'status', 'parentId', 'type', 'priceStatus']),
    }
    for k, (props, req) in defs.items():
        (dest / f'{k}.schema.json').write_text(json.dumps({'$schema': 'https://json-schema.org/draft/2020-12/schema', 'title': k.capitalize() + ' record', 'type': 'object', 'required': req, 'properties': props}, indent=2, ensure_ascii=False) + '\n')

def blank(v): return v is None or (isinstance(v, str) and not v.strip())
def clean(v):
    if isinstance(v, float) and v.is_integer(): v = int(v)
    return v.strip() if isinstance(v, str) else v
def bilingual(row, base):
    en, zh = clean(row.get(base + '_en')), clean(row.get(base + '_zh'))
    d = {}
    if not blank(en): d['en'] = str(en)
    if not blank(zh): d['zh'] = str(zh)
    return d or None
def put(rec, key, val):
    if val is not None and not blank(val): rec[key] = val
def intval(v, where):
    v = clean(v)
    if blank(v): return None
    try: return int(v)
    except (TypeError, ValueError): raise SystemExit(f'{where}: "{v}" must be a whole number')

def read_rows(source, name):
    """Return list of dict rows (data starts at row 4 in the XLSX; in CSV, rows after header, SAMPLE skipped)."""
    p = Path(source)
    if p.is_dir() or p.suffix.lower() == '.csv':
        f = (p / (name.lower() + '.csv')) if p.is_dir() else p
        if not f.exists(): return []
        with open(f, newline='', encoding='utf-8-sig') as fh:
            return list(csv.DictReader(fh))
    from openpyxl import load_workbook
    wb = load_workbook(p, data_only=True)
    if name not in wb.sheetnames: raise SystemExit(f'Sheet "{name}" is missing from {p}')
    sh = wb[name]; keys = [c.value for c in sh[1]]
    known = {k for k, *_ in SPEC[name]}
    unknown = [k for k in keys if k and k not in known]
    if unknown: raise SystemExit(f'Sheet {name}: unknown column(s) {unknown}. Do not rename row-1 headers.')
    rows = []
    for r in sh.iter_rows(min_row=3, values_only=True):
        rows.append({k: v for k, v in zip(keys, r) if k})
    return rows

def active(rows):
    for r in rows:
        i = clean(r.get('id'))
        if blank(i) or str(i).upper().startswith('SAMPLE'): continue
        yield r

def convert(source):
    series, works, derivs = [], [], []
    for r in active(read_rows(source, 'Series')):
        rec = {'id': clean(r['id']), 'status': clean(r.get('status')) or 'draft'}
        put(rec, 'title', bilingual(r, 'title')); put(rec, 'description', bilingual(r, 'description'))
        put(rec, 'statement', bilingual(r, 'statement')); put(rec, 'image', clean(r.get('cover_image')))
        put(rec, 'imageAlt', bilingual(r, 'cover_alt'))
        put(rec, 'yearStart', intval(r.get('year_start'), rec['id'])); put(rec, 'yearEnd', intval(r.get('year_end'), rec['id']))
        ids = [x.strip() for x in str(clean(r.get('work_ids')) or '').replace('\n', ';').split(';') if x.strip()]
        rec['workIds'] = ids; series.append(rec)
    for r in active(read_rows(source, 'Works')):
        rec = {'id': clean(r['id']), 'status': clean(r.get('status')) or 'draft'}
        put(rec, 'seriesId', clean(r.get('series_id'))); put(rec, 'titleStatus', clean(r.get('title_status')))
        put(rec, 'title', bilingual(r, 'title')); put(rec, 'year', intval(r.get('year'), rec['id']))
        put(rec, 'medium', clean(r.get('medium'))); put(rec, 'size', clean(r.get('size')))
        put(rec, 'description', bilingual(r, 'description')); put(rec, 'image', clean(r.get('image')))
        put(rec, 'imageAlt', bilingual(r, 'image_alt')); put(rec, 'priceStatus', clean(r.get('price_status')))
        put(rec, 'page', intval(r.get('catalogue_page'), rec['id'])); works.append(rec)
    for r in active(read_rows(source, 'Derivatives')):
        rec = {'id': clean(r['id']), 'status': clean(r.get('status')) or 'draft', 'parentId': clean(r.get('parent_id')),
               'type': clean(r.get('type')), 'priceStatus': clean(r.get('price_status')) or 'on-request'}
        put(rec, 'seriesId', clean(r.get('series_id'))); put(rec, 'title', bilingual(r, 'title'))
        es = clean(r.get('edition_size'))
        if not blank(es):
            es = str(es).lower() if str(es).lower() == 'open' else es
            try: rec['editionSize'] = es if es == 'open' else int(es)
            except (TypeError, ValueError): rec['editionSize'] = str(es)  # validator reports it
        en = clean(r.get('edition_numbers')); put(rec, 'editionNumbers', None if blank(en) else str(en))
        put(rec, 'material', bilingual(r, 'material')); put(rec, 'size', clean(r.get('size')))
        put(rec, 'year', intval(r.get('year'), rec['id'])); pu = clean(r.get('price_usd'))
        if not blank(pu): rec['priceUsd'] = float(pu)
        put(rec, 'description', bilingual(r, 'description')); put(rec, 'image', clean(r.get('image')))
        put(rec, 'imageAlt', bilingual(r, 'image_alt')); derivs.append(rec)
    # Series without an explicit work_ids list: use the Works sheet's order (row order).
    for s in series:
        if not s['workIds']: s['workIds'] = [w['id'] for w in works if w.get('seriesId') == s['id']]
    return series, works, derivs

def write_json(series, works, derivs):
    CONTENT.mkdir(exist_ok=True)
    for name, data in (('series', series), ('works', works), ('derivatives', derivs)):
        (CONTENT / f'{name}.json').write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')

def validate():
    r = subprocess.run(['node', 'scripts/validate-content.mjs'], cwd=ROOT, capture_output=True, text=True)
    print((r.stdout + r.stderr).strip()); return r.returncode == 0

def cmd_import(args):
    dry = '--dry-run' in args; args = [a for a in args if a != '--dry-run']
    if not args: raise SystemExit('usage: intake.py import FILE.xlsx|CSV_DIR [--dry-run]')
    series, works, derivs = convert(args[0])
    print(f'Read {len(series)} series, {len(works)} works, {len(derivs)} derivatives (SAMPLE rows skipped).')
    if dry:
        old = {n: (CONTENT / f'{n}.json').read_text() if (CONTENT / f'{n}.json').exists() else '' for n in ('series', 'works', 'derivatives')}
        write_json(series, works, derivs); ok = validate()
        for n, t in old.items(): (CONTENT / f'{n}.json').write_text(t or '[]\n')
        print('Dry run: content/*.json restored.'); sys.exit(0 if ok else 1)
    write_json(series, works, derivs)
    if not validate(): print('Imported, but validation failed — fix the sheet and re-import.'); sys.exit(1)
    print('Imported into content/*.json. Next: python3 scripts/intake.py folders (optional), npm run build.')

def cmd_folders(args):
    """content/<works|derivatives|series>/<id>/{essay.md,essay.zh.md,images/*} -> JSON records."""
    from PIL import Image
    dry = '--dry-run' in args
    files = {'works': CONTENT / 'works.json', 'derivatives': CONTENT / 'derivatives.json', 'series': CONTENT / 'series.json'}
    data = {k: json.loads(f.read_text()) if f.exists() else [] for k, f in files.items()}
    for kind, recs in data.items():
        by_id = {r['id']: r for r in recs}
        base = CONTENT / kind
        if not base.is_dir(): continue
        for folder in sorted(p for p in base.iterdir() if p.is_dir() and not p.name.startswith('_')):
            rec = by_id.get(folder.name)
            if rec is None: print(f'WARN {kind}/{folder.name}: no record with this id in the sheet/JSON — skipped'); continue
            field = 'statement' if kind == 'series' else 'description'
            for fn, lang in (('essay.md', 'en'), ('essay.zh.md', 'zh')):
                f = folder / fn
                if f.exists() and f.read_text().strip():
                    cur = rec.get(field) or {}
                    if not cur.get(lang):
                        cur[lang] = f.read_text().strip(); rec[field] = cur; print(f'  {folder.name}: {field}.{lang} <- {fn}')
            imgs = sorted(p for p in (folder / 'images').glob('*') if p.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff')) if (folder / 'images').is_dir() else []
            out_dir = ROOT / 'public' / 'artworks'
            gallery = []
            for n, src in enumerate(imgs):
                name = folder.name if n == 0 else f'{folder.name}-{n + 1}'
                dest = out_dir / f'{name}.webp'
                if not dry:
                    im = Image.open(src).convert('RGB'); im.thumbnail((2200, 2200))
                    im.save(dest, 'WEBP', quality=85, method=6)
                if n == 0:
                    if not rec.get('image'): rec['image'] = f'/artworks/{name}.webp'; print(f'  {folder.name}: image <- {src.name}')
                else: gallery.append(f'/artworks/{name}.webp')
            if gallery: rec['gallery'] = gallery
            for extra in ('press', 'notes.md'):
                if (folder / extra).exists(): print(f'  {folder.name}: {extra} kept as private archive (not published)')
    if not dry:
        for k, f in files.items(): f.write_text(json.dumps(data[k], indent=2, ensure_ascii=False) + '\n')
        subprocess.run([sys.executable, 'scripts/make-variants.py'], cwd=ROOT)
    validate()

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(1)
    if a[0] == 'template': template(a[1] if len(a) > 1 else ROOT / 'content-intake')
    elif a[0] == 'import': cmd_import(a[1:])
    elif a[0] == 'folders': cmd_folders(a[1:])
    else: print(__doc__); sys.exit(1)
