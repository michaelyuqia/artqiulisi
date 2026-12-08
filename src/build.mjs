import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { bilingual, exhibition as localExhibition, series as localSeries, works as localWorks, exhibitionWorks as localExhibitionWorks, articles as localArticles } from './catalogue.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const origin = new URL(process.env.SITE_URL || 'https://artqiulisi.vercel.app').origin;
const t = bilingual;
const esc = (value = '') => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const safeImage = (value) => typeof value === 'string' && (/^https:\/\//.test(value) || /^\/(?!\/)/.test(value)) ? value : '';
const id = (value) => /^[a-z0-9-]+$/.test(value);
const remote = new Map();
if (process.env.SUPABASE_URL || process.env.SUPABASE_PUBLISHABLE_KEY) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) throw new Error('Set both Supabase build settings.');
  const response = await fetch(new URL('/rest/v1/qiuli_catalogue_entries?select=kind,slug,content&order=slug', process.env.SUPABASE_URL), {
    headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Unable to read published catalogue entries: ' + response.status);
  for (const row of await response.json()) {
    if (id(row.slug)) remote.set(row.kind + ':' + row.slug, { ...row.content, id: row.slug, draft: false });
  }
}

const combine = (kind, seed) => {
  const entries = new Map(seed.map(item => [item.id, item]));
  for (const [key, item] of remote) {
    if (key.startsWith(kind + ':')) entries.set(item.id, { ...entries.get(item.id), ...item });
  }
  return [...entries.values()];
};
const series = combine('series', localSeries);
const works = combine('work', [...localWorks, ...localExhibitionWorks]);
const exhibitions = combine('exhibition', [localExhibition]);
const exhibition = exhibitions.find(item => item.id === 'baker-house');
const editions = combine('edition', []);
const articles = localArticles;
const featuredWork = works.find(item => item.id === 'qs-c-004');
const selectedWorks = ['qs-c-001', 'qs-c-003', 'qs-c-002', 'qs-c-005']
  .map(id => works.find(item => item.id === id))
  .filter(item => item && !item.draft && safeImage(item.image));

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(new URL('public/', root), output, { recursive: true });
let pages = 0;
const save = async (path, body) => {
  const dest = new URL(path.replace(/^\//, ''), output);
  await mkdir(dirname(fileURLToPath(dest)), { recursive: true });
  await writeFile(dest, body);
};

const labels = {
  '/series/': t('Series','系列'), '/works/': t('Works','作品'), '/exhibitions/': t('Exhibitions','展览'),
  '/editions/': t('Editions','陶瓷版次'), '/journal/': t('Press','媒体'), '/about/': t('About','关于'),
};
const medium = { ceramic: t('Contemporary ceramic','当代陶瓷'), oil: t('Oil painting','油画'), ink: t('Ink painting','水墨') };
const workPath = (item) => '/works/' + item.id + '/';
const seriesPath = (item) => '/series/' + item.id + '/';
const exhibitPath = (item) => '/exhibitions/' + item.id + '/';
const editionPath = (item) => '/editions/' + item.id + '/';

for (const lang of ['en', 'zh']) {
  const choose = (value) => typeof value === 'object' ? value?.[lang] || value?.en || value?.zh || '' : value || '';
  const l = (en, zh) => lang === 'zh' ? zh : en;
  const link = (path) => (lang === 'zh' ? '/zh' : '') + path;
  const txt = (value) => esc(choose(value));
  const arrow = (path, name, classes = 'arrow') => '<a class="' + classes + '" href="' + link(path) + '">' + esc(name) + ' <span aria-hidden="true">↗</span></a>';
  const heading = (kicker, title, description = '') => '<div class="intro wrap"><p class="kicker">' + esc(kicker) + '</p><h1>' + esc(title) + '</h1>' + (description ? '<p class="deck">' + esc(description) + '</p>' : '') + '</div>';
  const artName = (item) => choose(item.title) || (item.seriesId && series.find(entry => entry.id === item.seriesId) ? choose(series.find(entry => entry.id === item.seriesId).title) + ' · ' : '') + l('Work ', '作品 ') + String(item.sequence || item.id.split('-').at(-1)).padStart(2, '0');
  const workImage = (item, eager = false) => {
    const src = safeImage(item.image);
    if (!src) return '';
    return '<img ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' src="' + esc(src) + '" alt="' + esc(choose(item.imageAlt) || artName(item)) + '">';
  };
  const media = item => safeImage(item.image) ? '<div class="art-image">' + workImage(item) + '</div>' : '';
  const credit = (item) => {
    const credits = Array.isArray(item.credits) ? item.credits.filter(name => typeof name === 'string' && name.trim()) : [];
    const contact = typeof item.contact === 'string' ? item.contact.trim() : '';
    const email = typeof item.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email) ? item.email : '';
    const contactParts = [esc(contact), email ? '<a href="mailto:' + esc(email) + '">' + esc(email) + '</a>' : ''].filter(Boolean);
    const creditRow = credits.length ? '<div><dt>' + l('Exhibition credits','展览署名') + '</dt><dd>' + credits.map(esc).join(' · ') + '</dd></div>' : '';
    const contactRow = contactParts.length ? '<div><dt>' + l('Exhibition contact','展览联系') + '</dt><dd>' + contactParts.join(' · ') + '</dd></div>' : '';
    return creditRow || contactRow ? '<dl class="credits">' + creditRow + contactRow + '</dl>' : '';
  };
  const rows = (items, path, name, meta) => '<div class="records">' + items.map(item => '<a class="record" href="' + link(path(item)) + '">' + media(item) + '<div><h3>' + esc(name(item)) + '</h3><p>' + esc(meta(item)) + '</p></div><span aria-hidden="true">↗</span></a>').join('') + '</div>';
  const sourceRows = (items) => '<div class="records">' + items.map(a => '<article class="record press"><div><p class="kicker">' + esc(l(a.publisher,a.publisherZh)) + ' · ' + esc(a.date) + '</p><h3><a href="' + esc(a.url) + '">' + txt(a.title) + '</a></h3><p>' + txt(a.description) + '</p></div><a class="arrow icon" href="' + esc(a.url) + '" aria-label="' + esc(l('Open article','阅读原文') + ': ' + choose(a.title)) + '">↗</a></article>').join('') + '</div>';
  const layout = (path, title, body, { noindex = false } = {}) => {
    const nav = Object.entries(labels).map(([section,name]) => '<a href="' + link(section) + '"' + (path.startsWith(section) ? ' aria-current="page"' : '') + '>' + txt(name) + '</a>').join('');
    const navLang = (lang === 'en' ? '/zh' : '') + path;
    return '<!doctype html><html lang="' + (lang === 'en' ? 'en' : 'zh-Hans') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(title) + ' · Qiuli Si Studio</title><meta name="description" content="' + l('The work, exhibitions, and archive of contemporary ceramic artist Qiuli Si.','当代陶瓷艺术家司秋利的作品与展览档案。') + '"><link rel="canonical" href="' + origin + link(path) + '"><link rel="alternate" hreflang="en" href="' + origin + path + '"><link rel="alternate" hreflang="zh-Hans" href="' + origin + '/zh' + path + '"><link rel="stylesheet" href="/studio.css">' + (noindex ? '<meta name="robots" content="noindex">' : '') + '</head><body><a class="skip" href="#main">' + l('Skip to content','跳至正文') + '</a><header class="header"><a class="wordmark" href="' + link('/') + '"><strong>QIULI SI</strong><span>司秋利工作室</span></a><nav aria-label="' + l('Main navigation','主导航') + '">' + nav + '</nav><a class="language" href="' + navLang + '" lang="' + (lang === 'en' ? 'zh-Hans">中文' : 'en">EN') + '</a></header><main id="main">' + body + '</main><footer class="footer"><div class="wrap"><a class="wordmark" href="' + link('/') + '"><strong>QIULI SI</strong><span>司秋利工作室</span></a><p>' + l('Contemporary ceramic art','当代陶瓷艺术') + '</p><div class="footer-links">' + arrow('/works/',l('Works archive','作品档案')) + (credit(exhibition) ? arrow('/about/#contact',l('Contact','联系')) : '') + '</div></div></footer></body></html>';
  };
  const page = async (path, title, body, options) => {
    await save(link(path) + 'index.html', layout(path, title, body, options));
    pages++;
  };

  const workFacts = item => [item.year, choose(medium[item.medium]), item.size].filter(Boolean).join(' · ');
  const workCard = item => '<article><a class="art-card" href="' + link(workPath(item)) + '">' + media(item) +
    '<div class="card-caption"><div><h3>' + esc(artName(item)) + '</h3><p>' + esc(workFacts(item)) +
    '</p></div><span aria-hidden="true">↗</span></div></a></article>';
  const seriesCard = item => '<article><a class="series-card" href="' + link(seriesPath(item)) + '">' +
    media(item) + '<div class="card-caption"><div><h3>' + txt(item.title) + '</h3><p>' +
    txt(item.description) + '</p></div><span aria-hidden="true">↗</span></div></a></article>';
  const hero = '<section class="object-hero"><div class="hero-layout wrap">' +
    '<div class="object-hero-copy"><h1>' + l('Qiuli Si','司秋利') + '</h1><p class="hero-deck">' +
    l('Contemporary ceramic art','当代陶瓷艺术') + '</p>' +
    arrow('/works/',l('Explore the works','浏览作品'),'hero-link') + '</div>' +
    '<figure><a href="' + link(workPath(featuredWork)) + '">' + workImage(featuredWork,true) + '</a>' +
    '<figcaption><a href="' + link(workPath(featuredWork)) + '">' + esc(artName(featuredWork)) + '</a><span>' +
    esc(workFacts(featuredWork)) + '</span></figcaption></figure></div></section>';
  const selection = '<section class="wrap section selected"><div class="section-heading"><h2>' + l('Selected works','作品选览') +
    '</h2>' + arrow('/works/',l('View all works','查看全部作品')) + '</div><div class="art-grid">' +
    selectedWorks.map(workCard).join('') + '</div></section>';
  const exhibitionFeature = '<section class="exhibition-band"><div class="wrap feature"><div class="section-heading"><p class="kicker">' +
    l('Upcoming exhibition','展览预告') + '</p><h2>' + txt(exhibition.title) + '</h2></div><div class="feature-note"><p class="exhibition-date">' +
    txt(exhibition.date) + ' · ' + esc(exhibition.location) + '</p><p>' + txt(exhibition.description) + '</p>' +
    arrow(exhibitPath(exhibition),l('View exhibition','查看展览')) + '</div></div></section>';
  const seriesFeature = '<section class="wrap section selected"><div class="section-heading"><h2>' + l('Explore by series','探索系列') +
    '</h2>' + arrow('/series/',l('View all series','查看全部系列')) + '</div><div class="series-grid">' +
    series.map(seriesCard).join('') + '</div></section>';
  const pressFeature = '<section class="wrap section selected"><div class="section-heading"><h2>' + l('From the press','媒体选读') +
    '</h2>' + arrow('/journal/',l('View press archive','查看媒体档案')) + '</div>' + sourceRows(articles.slice(0,2)) + '</section>';
  await page('/', l('Home','首页'), hero + selection + exhibitionFeature + seriesFeature + pressFeature);
  await page('/series/', l('Series','系列'), heading(l('The collection','作品档案'),l('Series','系列'),l('Explore the artist’s work through the series documented in the studio catalogue.','从工作室图册收录的系列了解司秋利的创作。')) + '<section class="wrap section">' + '<div class="series-grid">' + series.map(seriesCard).join('') + '</div>' + '</section>');
  for (const item of series) {
    const related = works.filter(w=>!w.draft && w.seriesId === item.id);
    await page(seriesPath(item),choose(item.title),heading(l('Series','系列'),choose(item.title),choose(item.description)) + '<section class="wrap section">' + media(item) + (related.length ? rows(related,workPath,artName,w=>String(w.year || '')) : '') + (item.page ? '<p class="muted">' + l('Studio catalogue, PDF page ','工作室图册 PDF 页码 ') + esc(item.page) + '</p>' : '') + arrow('/works/',l('Browse the works archive','浏览作品档案')) + '</section>');
  }
  const publicWorks = works.filter(item => !item.draft);
  const illustratedWorks = publicWorks.filter(item => safeImage(item.image));
  const otherWorks = publicWorks.filter(item => !safeImage(item.image));
  await page('/works/',l('Works archive','作品档案'),heading(l('The collection','作品目录'),l('Works archive','作品档案'),l('Selected records from the studio’s contemporary ceramic art catalogue.','选录自工作室的当代陶瓷艺术图册。')) +
    '<section class="wrap section"><div class="art-grid">' + illustratedWorks.map(workCard).join('') + '</div></section>' +
    (otherWorks.length ? '<section class="wrap section"><h2>' + l('Further catalogue records','其他图册作品') +
    '</h2>' + rows(otherWorks,workPath,artName,workFacts) + '</section>' : ''));
  for (const item of works) {
    const shown = exhibitions.filter(e => item.exhibitionId === e.id || (e.workIds || []).includes(item.id));
    const group = series.find(s=>s.id === item.seriesId);
    const related = editions.filter(e=>e.workId === item.id);
    const details = [['Artist','艺术家','Qiuli Si 司秋利'],['Catalogue ID','档案编号',item.id.toUpperCase()],['Year','年份',item.year],['Medium','媒材',choose(medium[item.medium])],['Dimensions','尺寸',item.size]]
      .filter(([,,value])=>value).map(([en,zh,value])=>'<div><dt>' + l(en,zh) + '</dt><dd>' + esc(value) + '</dd></div>').join('');
    await page(workPath(item),artName(item),heading(item.id.toUpperCase(),artName(item),item.draft ? l('Exhibition record in preparation','参展资料正在整理') : '') + '<section class="wrap section object"><div>' + media(item) + (item.description ? '<p class="deck">' + txt(item.description) + '</p>' : '') + (item.page ? '<p class="muted">' + l('Source: studio catalogue, PDF page ','来源：工作室图册，PDF 第 ') + esc(item.page) + l('.',' 页。') + '</p>' : '') + (group ? arrow(seriesPath(group),choose(group.title)) : '') + (item.id === 'qs-c-007' ? '<p><a href="https://news.sina.com.cn/sx/2023-03-17/detail-imymenky4610406.shtml">' + l('Related coverage · Sina News','相关报道 · 新浪新闻') + '</a></p>' : '') + '</div><div><dl class="credits">' + details + '</dl>' + shown.map(e=>'<div class="work-exhibition">' + arrow(exhibitPath(e),choose(e.title)) + credit(e) + '</div>').join('') + (related.length ? rows(related,editionPath,e=>choose(e.title),e=>choose(e.description)) : '') + '</div></section>',{noindex:item.draft});
    const qrPath = '/w/' + item.id + '/';
    await page(qrPath,artName(item),'<div class="intro wrap"><h1>' + esc(artName(item)) + '</h1>' + arrow(workPath(item),l('Open the work record','打开作品档案')) + '</div><script>location.replace(' + JSON.stringify(link(workPath(item))) + ' + location.search + location.hash)</script>',{noindex:true});
  }
  await page('/exhibitions/',l('Exhibitions','展览'),heading(l('The exhibition programme','展览计划'),l('Exhibitions','展览')) + '<section class="wrap section">' + rows(exhibitions,exhibitPath,e=>choose(e.title),e=>choose(e.date)) + '<h2>' + l('From the archive','往期展览报道') + '</h2>' + sourceRows(articles.filter(a=>a.date === '2026-09-17')) + '</section>');
  for (const item of exhibitions) {
    const checklist = works.filter(w=>(w.exhibitionId === item.id || (item.workIds || []).includes(w.id)) && !w.draft);
    await page(exhibitPath(item),choose(item.title),heading(l('Exhibition','展览'),choose(item.title),choose(item.date) + ' · ' + item.location) + '<section class="wrap ' + (credit(item) ? 'feature' : 'section') + '"><div><p class="deck">' + txt(item.description) + '</p>' + (checklist.length ? rows(checklist,workPath,artName,w=>String(w.year || '')) : '') + '</div>' + credit(item) + '</section>');
  }
  await page('/editions/',l('Ceramic editions','陶瓷版次'),heading(l('The studio','工作室'),l('Ceramic editions','陶瓷版次'),l('The studio plans to introduce flat ceramic editions in May 2027.','工作室计划于 2027 年 5 月推出平面陶瓷版次。')) + (editions.length ? '<section class="wrap section">' + rows(editions,editionPath,e=>choose(e.title),e=>choose(e.description)) + '</section>' : ''));
  for (const item of editions) {
    const parent = works.find(w=>!w.draft && w.id === item.workId);
    const group = series.find(s=>s.id === item.seriesId);
    await page(editionPath(item),choose(item.title),heading(l('Ceramic editions','陶瓷版次'),choose(item.title),choose(item.description)) + '<section class="wrap section">' + media(item) + (parent ? arrow(workPath(parent),l('View the original','查看原作')) : group ? arrow(seriesPath(group),choose(group.title)) : '') + '</section>');
  }
  await page('/journal/',l('Press archive','媒体档案'),heading(l('Press and publications','媒体与出版'),l('Press archive','媒体档案'),l('Selected reporting, exhibition coverage, and published references.','汇集精选媒体报道、展览报道及出版资料。')) + '<section class="wrap section">' + sourceRows(articles) + '</section>');
  await page('/about/',l('About Qiuli Si','关于司秋利'),heading(l('The artist','艺术家'),l('Qiuli Si','司秋利'),l('Contemporary ceramic artist · Born in Beijing, 1968','当代陶瓷艺术家 · 1968 年出生于北京')) + '<section class="wrap feature"><div><p class="deck">' + l('Qiuli Si works where painting and sculpture meet. His large ceramic panels combine raised forms, glaze and the changes that appear during firing. Their scale invites the viewer to move between the full composition and the texture of the surface.', '司秋利的创作结合绘画与雕塑。在大尺度瓷板上，浮雕、釉色与窑火留下的痕迹共同构成画面。观众可以在完整构图与表面肌理之间来回观看。') + '</p><p>' + l('The studio catalogue documents exhibition and working spaces in Songzhuang, Beijing, and Jingdezhen. In September 2026, Shanghai’s Tai Art Museum opened an exhibition of his monumental ceramics curated by Du Xiyun.', '工作室图册记录了位于北京宋庄和景德镇的展陈与工作空间。2026 年 9 月，由杜曦云策划的司秋利巨幅陶瓷作品展在上海泰美术馆开幕。') + '</p><p>' + arrow('/journal/',l('Press and published references','媒体与出版资料')) + '</p></div>' + (credit(exhibition) ? '<div id="contact">' + credit(exhibition) + '</div>' : '') + '</section>');
  await page('/404/',l('Page not found','页面未找到'),heading('404',l('Page not found','页面未找到')) + '<section class="wrap section">' + arrow('/',l('Return home','返回首页')) + '</section>',{noindex:true});
}

for (const work of works) {
  await save('/qr/' + work.id + '.svg', await QRCode.toString(origin + '/w/' + work.id + '/', { type:'svg', margin:4, errorCorrectionLevel:'M' }));
}
await cp(new URL('404/index.html', output), new URL('404.html', output));
console.log('Built ' + pages + ' pages and ' + works.length + ' QR images.');
console.log('Supabase published entries loaded: ' + remote.size);
