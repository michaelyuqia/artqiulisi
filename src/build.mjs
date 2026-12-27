import { readFile, cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { tier3MaxCm } from '../buyer/model.mjs';
const tier3Inches = (tier3MaxCm / 2.54).toFixed(2);
import { artworkImageInfo } from './webp.mjs';
import { bakerHouseAnnouncement, stories } from './journal.mjs';
import { catalogueSections, spreads, subjectGroups } from './brochure.mjs';
import subjects from './brochure-details.json' with { type: 'json' };
import { bilingual, exhibition as localExhibition, series as localSeries, works as localWorks, exhibitionWorks as localExhibitionWorks } from './catalogue.mjs';

import { loadContent, PRICE_STATUS, DERIVATIVE_TYPES } from './content.mjs';

const root = new URL('../', import.meta.url);
const sandbox = process.env.QS_SANDBOX;
if (sandbox && (process.env.VERCEL || process.env.SUPABASE_URL)) throw Error('Local preview only');
const output = sandbox ? pathToFileURL(sandbox+'/site/') : new URL('dist/', root);
const preview = sandbox ? JSON.parse(await readFile(sandbox+'/snapshot.json','utf8')) : {series:[],works:[]};
const origin = new URL(process.env.SITE_URL || 'https://qiulisistudio.vercel.app').origin;
const inquiriesPath = '/inquiries/';
const studioContact = {
  name:'Michael (Qia) Yu',
  email:'yuqia5888@gmail.com',
  phone:'+17133841169',
  phoneLabel:'+1 (713) 384-1169',
};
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
    if (id(row.slug)) remote.set(row.kind + ':' + row.slug, { ...row.content, id: row.slug, draft: row.content.draft ?? false });
  }
}

const combine = (kind, seed) => {
  const entries = new Map(seed.map(item => [item.id, item]));
  for (const [key, item] of remote) {
    if (!key.startsWith(kind + ':')) continue;
    const seedRecord = entries.get(item.id);
    // A published row must never inherit photos or text from a local draft.
    entries.set(item.id, { ...(seedRecord?.draft ? {} : seedRecord), ...item });
  }
  // Filter before resolving any links, neighbours, metadata or QR files.
  return [...entries.values()].filter(item => !item.draft &&
    (item.status === undefined || item.status === 'published'));
};
const legacyWorks = [...localWorks, ...localExhibitionWorks];
const content = loadContent({
  seriesIds: localSeries.map(item => item.id),
  workIds: legacyWorks.map(item => item.id),
});
const series = combine('series', [...localSeries, ...content.series, ...preview.series]);
const publicSeries = series;
const publicSeriesById = new Map(publicSeries.map(item => [item.id, item]));
const works = combine('work', [...legacyWorks, ...content.works, ...preview.works]).map(item => ({ ...item }));
const worksById = new Map(works.map(item => [item.id, item]));
const publicWorks = works;
const membersBySeries = new Map(series.map(item => {
  const ordered = (item.workIds || []).map(workId => worksById.get(workId)).filter(Boolean);
  const listedIds = new Set(ordered.map(work => work.id));
  const remaining = works.filter(work => work.seriesId === item.id && !listedIds.has(work.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  return [item.id, [...ordered, ...remaining]];
}));
for (const group of publicSeries) {
  for (const work of membersBySeries.get(group.id)) work.seriesId ||= group.id;
}
const publicMembersBySeries = new Map(publicSeries.map(item =>
  [item.id, membersBySeries.get(item.id).filter(work => !work.draft)]));
const seriesMembers = item => publicMembersBySeries.get(item.id);
const exhibitions = combine('exhibition', [localExhibition]);
const exhibition = exhibitions.find(item => item.id === 'baker-house');
const editions = combine('edition', content.derivatives).map(item => {
  const parentId = item.parentId || item.workId;
  return { ...item, parentId, seriesId: item.seriesId || worksById.get(parentId)?.seriesId };
});
const editionRecords = new Set(editions);
const publicEditions = editions;
const seriesEditions = new Map(publicSeries.map(item => {
  const memberIds = new Set(seriesMembers(item).map(work => work.id));
  return [item.id, publicEditions.filter(edition => memberIds.has(edition.parentId))];
}));
const lots = [...works, ...editions];
const journalFeatures = stories;
const shanghai = stories.find(story => story.id === 'shanghai-tai-art-museum');
const featuredWork = works.find(item => item.id === 'qs-c-004');
const selectedWorks = ['qs-c-001', 'qs-c-003', 'qs-c-002', 'qs-c-005']
  .map(id => works.find(item => item.id === id))
  .filter(item => item && !item.draft && safeImage(item.image));

if (!sandbox) await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(new URL('public/', root), output, { recursive: true });
if (sandbox) await cp(sandbox+'/photos', new URL('studio-images/',output),{recursive:true});
let pages = 0;
const sitemapPaths = new Set();
const save = async (path, body) => {
  const dest = new URL(path.replace(/^\//, ''), output);
  await mkdir(dirname(fileURLToPath(dest)), { recursive: true });
  await writeFile(dest, body);
};

const labels = {
  '/works/': t('Works','作品'), '/exhibitions/': t('Exhibitions','展览'),
  '/journal/': t('Journal & Press','故事与媒体'), '/catalogue/': t('Catalogue','图册'), '/about/': t('About','关于'),
  [inquiriesPath]: t('Inquiries','联系咨询'),
};
const medium = { ceramic: t('Contemporary ceramic','当代陶瓷'), oil: t('Oil painting','油画'), ink: t('Ink painting','水墨'), porcelain: t('Porcelain','瓷器'), mixed: t('Mixed media','综合媒材') };
const workPath = item => item.parentId || editionRecords.has(item) ? editionPath(item) : '/works/' + item.id + '/';
const seriesPath = (item) => '/series/' + item.id + '/';
const exhibitPath = (item) => '/exhibitions/' + item.id + '/';
const storyPath = item => '/' + (item.place || 'journal') + '/' + item.id + '/';
const editionPath = (item) => '/editions/' + item.id + '/';
const spreadPath = (item) => '/catalogue/' + item.slug + '/';
const spreadFor = (number) => spreads.find(spread => spread.number === number);
const subjectPath = subject => '/catalogue/' + subject.slug + '/';
const infiniteDetail = subjects.find(subject => subject.slug === 'infinite-detail');
const exhibitionWorksFor = item => works.filter(work =>
  work.exhibitionId === item.id || (item.workIds || []).includes(work.id));
const jsonScript = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const detailPath = (subject, item) => subjectPath(subject) + item.slug + '/';

for (const lang of ['en', 'zh']) {
  const choose = (value) => typeof value === 'object' ? value?.[lang] || value?.en || value?.zh || '' : value || '';
  const l = (en, zh) => lang === 'zh' ? zh : en;
  const link = (path) => (lang === 'zh' ? '/zh' : '') + path;
  const txt = (value) => esc(choose(value));
  const arrow = (path, name, classes = 'arrow') => '<a class="' + classes + '" href="' + link(path) + '">' + esc(name) + ' <span aria-hidden="true">↗</span></a>';
  const inquiryEmail = (subject = '') => 'mailto:' + studioContact.email +
    (subject ? '?subject=' + encodeURIComponent(subject) : '');
  const inquiryLink = () => arrow(inquiriesPath,l('Contact the studio','联系工作室'));
  const heading = (kicker, title, description = '') => '<div class="intro wrap"><p class="kicker">' + esc(kicker) + '</p><h1>' + esc(title) + '</h1>' + (description ? '<p class="deck">' + esc(description) + '</p>' : '') + '</div>';
  const announcementPath = '/journal/baker-house-announcement/';
  const announcementLabel = l('Project announcement · Video','展览计划 · 视频');
  const announcementLink = () => arrow(announcementPath,l('Watch the Baker House announcement','观看 Baker House 公告'));
  const announcementPlayer = () => '<iframe src="' + esc(bakerHouseAnnouncement.url + 'embed/') +
    '" title="' + esc(announcementLabel) + '" loading="lazy" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>';
  const announcementMedia = (showTitle = true) =>
    '<section id="baker-house-video" class="wrap section partner-video"><div class="partner-video-copy">' +
    (showTitle ? '<p class="kicker">' + esc(announcementLabel) + '</p><h2>' + txt(bakerHouseAnnouncement.title) + '</h2>' : '') +
    '<p>' + txt(bakerHouseAnnouncement.caption) + '</p><a class="arrow" href="' + esc(bakerHouseAnnouncement.url) + '">' +
    l('Watch on Instagram · @baker_house1921','在 Instagram 观看 · @baker_house1921') +
    ' <span aria-hidden="true">↗</span></a></div>' + announcementPlayer() + '</section>';
  const artName = (item, language = lang) => {
    if (item.titleStatus === 'untitled-in-catalogue') {
      return language === 'zh' ? '图册未题名陶瓷作品' : 'Untitled ceramic work';
    }
    if (item.titleStatus === 'untitled') return language === 'zh' ? '未题名' : 'Untitled';
    const title = item.title?.[language] || choose(item.title);
    if (title) return title;
    const group = publicSeriesById.get(item.seriesId);
    const seriesTitle = group?.title?.[language] || choose(group?.title);
    const number = String(item.sequence || item.id.split('-').at(-1)).padStart(2, '0');
    return (seriesTitle ? seriesTitle + ' · ' : '') + (language === 'zh' ? '作品 ' : 'Work ') + number;
  };
  const cardSizes = '(max-width: 760px) 50vw, 25vw';
  const stageSizes = '(max-width: 760px) 100vw, 60vw';
  const imageTag = (src, alt, { eager = false, sizes = cardSizes, width, height, credit = alt } = {}) => {
    const artwork = artworkImageInfo(src);
    const dimensions = artwork || { width, height };
    return '<img ' + (eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" decoding="async"') +
      ' src="' + esc(src) + '" alt="' + esc(alt) + '"' +
      (dimensions.width && dimensions.height ? ' width="' + dimensions.width + '" height="' + dimensions.height + '"' : '') +
      (artwork ? ' srcset="' + esc(artwork.srcset) + '" sizes="' + esc(sizes) + '"' : '') +
      (src.startsWith('https://') ? ' data-image-credit="' + esc(credit) + '"' : '') + '>';
  };
  const workImage = (item, options) => {
    const src = safeImage(item.image);
    return src ? imageTag(src, choose(item.imageAlt) || artName(item), options) : '';
  };
  const media = (item, options) => safeImage(item.image) ?
    '<div class="art-image">' + workImage(item, options) + '</div>' : '';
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
  const storyDate = value => {
    if (value.length === 4) return value;
    const date = new Date(value.length === 7 ? value + '-01T00:00:00Z' : value + 'T00:00:00Z');
    return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-Hans' : 'en-GB',
      { year:'numeric',month:'long',...(value.length === 10 ? {day:'numeric'} : {}),timeZone:'UTC' }).format(date);
  };
  const storyImage = (picture, eager = false) =>
    imageTag(safeImage(picture.src), choose(picture.caption), { eager, sizes: eager ? stageSizes : cardSizes });
  const storyCard = (item,lead=false) => '<article><a class="story-card" href="' + link(storyPath(item)) + '">' +
    '<div class="story-card-image">' + storyImage(item.hero,lead===true) + '</div><div class="story-card-copy"><p class="kicker">' +
    txt(item.category) + '</p><h3>' + txt(item.title) + '</h3><p>' + txt(item.description) +
    '</p><time datetime="' + esc(item.date) + '">' + esc(storyDate(item.date)) + '</time></div></a></article>';
  const storyCards = items => '<div class="story-grid">' + items.map(item=>storyCard(item)).join('') + '</div>';
  const families = {
    selected:[l('Selected works','单件与组作'),'nirvana-rebirth-2023','mountains-and-flight-2019','new-year-panels-2018','smooth-sailing-2019','eternity-2019','mountains-and-seas-2019','tiankeng-2019','infinite-2019','passion-and-power-2019','feast-2018','butterfly-2019','dragon-and-phoenix-2019','flying-apsaras-2019','happiness-and-longevity-2019','love-2019','eternity-november-2019','call-of-the-soul-2020','rivers-and-mountains-2023'],
    portfolios:[l('Portfolios & details','作品欣赏与细节'),'studio-booklet-2018','blue-rings-2019','red-through-blue-2019','two-blue-panels-2018','porcelain-up-close-2018','yellow-in-blue-2018','red-line-2018'],
    kuanglan:[l('Kuanglan','狂澜系列'),'roar-series-september-2019','roar-series-august-2019','roar-may-2019','roaring-waves-may-2019'],
    space:[l('Space','太空中的风花雪夜系列'),'space-june-2019','space-july-2019','space-july-25-2019'],
    kindheartedness:[l('Kindheartedness','世界仁爱系列'),'world-kindheartedness-2019']
  };
  const familyOf = id => Object.keys(families).find(key=>families[key].slice(1).includes(id));
  const topics = {
    works:[l('Works','陶瓷作品'),...Object.values(families).flatMap(group=>group.slice(1))],
    shows:[l('Exhibitions & Fairs','展览与艺博会'),'miami-art-week-2025','shanghai-tai-art-museum','guangzhou-art-fair-2018','beijing-art-expo-2018'],
    sales:[l('Auctions','拍卖'),'totem-xiamen-2026','youjing-shanghai-jiahe-2026'],
    collections:[l('Collections & Coins','馆藏与纪念币'),'kindheartedness-vatican-archive','anima-mundi-coin'],
    news:[l('Artist & Media','艺术家与媒体'),'credit-china-2019','jingdezhen-ceramics-expo-2018','laba-biennial-2024'],
    process:[l('Process','工艺与创作'),'porcelain-as-paper-2019','colour-in-the-kiln-2019','seven-metre-panel-2019'],
    interiors:[l('Interiors & Editions','空间与衍生品'),'ceramics-in-interiors-2019'],
    museum:[l('Museum & Events','艺术馆与活动'),'songzhuang-museum','ceramics-visits-songzhuang-2019','gallery-sightlines','songzhuang-arts-festival-2019','maryland-cultural-exchange-2020','snow-2020','baker-house-announcement']
  };
  const topicPath = key => key ? '/journal/topics/'+key+'/' : '/journal/';
  const topicOf = new Map();
  const announcement = {...bakerHouseAnnouncement,id:'baker-house-announcement',date:''};
  const archive = [announcement,...stories].sort((a,b)=>b.date.localeCompare(a.date));
  for(const [key,[, ...ids]] of Object.entries(topics)) for(const id of ids){
    if(topicOf.has(id)||!archive.some(s=>s.id===id)) throw Error('Duplicate or unknown story '+id);
    topicOf.set(id,key);
  }
  for(const item of archive) if(!topicOf.has(item.id)) throw Error('Missing category '+item.id);
  const familyPath = key => topicPath('works')+key+'/';
  // Secondary listing preserves the former Process route without a second story.
  const processLinks = ['porcelain-up-close-2018'];
  const journalArchive = (active,family) => {
    const subnav = active==='works' ? '<nav class="work-families" aria-label="'+l('Works sections','陶瓷作品分类')+'">'+
      Object.entries(families).map(([key,[name,...ids]],i)=>'<a href="'+link(familyPath(key))+'"'+(family===key?' aria-current="page"':'')+
        '><small>0'+(i+1)+'</small><span>'+name+'</span><small>'+ids.length+'</small></a>').join('')+'</nav>' : '';
    const lead = 'nirvana-rebirth-2023';
    const news = new Set(['sales','shows','collections','news','museum']);
    const isReport = item => item!==announcement && !item.viewpoints && news.has(topicOf.get(item.id));
    const entries = active ? archive.filter(item=>(topicOf.get(item.id)===active || (active==='process' && processLinks.includes(item.id)))&&(!family||familyOf(item.id)===family)) : archive;
    const tabs = Object.entries(topics).map(([key,[name,...ids]],i)=>
      '<a href="'+link(topicPath(key))+'"'+(active===key?' aria-current="page"':'')+'><small>0'+(i+1)+'</small>'+
      '<span>'+name+'</span><small>'+(ids.length+(key==='process'?processLinks.length:0))+'</small></a>').join('');
    const years = [...new Set(entries.map(item=>item.date.slice(0,4)).filter(Boolean))];
    const latest = entries.filter(isReport).slice(0,3);
    const featured = entries.find(item=>item.id===lead);
    const front = !active && featured && latest.length;
    const ordered = front ? [featured,...latest,...entries.filter(x=>x!==featured&&!latest.includes(x))] : entries;
    const cards = ordered.map(item=>{
      const search=[item.title,item.description,item.hero?.caption,...(item.sections||[]).flatMap(x=>[x.title,x.image?.caption].filter(Boolean))].filter(Boolean).flatMap(x=>[x.en,x.zh]).join(' ');
      const card=item===announcement?'<article class="journal-notice"><p class="kicker">'+announcementLabel+'</p><h3><a href="'+link(announcementPath)+'">'+txt(item.title)+'</a></h3><p>'+txt(item.description)+'</p>'+announcementLink()+'</article>':storyCard(item,front&&item===featured);
      const slot = front ? (item===featured?'lead':latest.includes(item)?'news':'') : '';
      const divider = front && item===ordered[latest.length+1] ? '<h2 class="journal-break">'+l('From the archive','档案选读')+'</h2>' : '';
      return divider+'<div data-archive-item data-slot="'+slot+'" data-rank="'+entries.indexOf(item)+'" data-report="'+Number(isReport(item))+'" data-year="'+item.date.slice(0,4)+'" data-search="'+esc(search)+'">'+card+'</div>';
    });
    const title=family?families[family][0]:active?topics[active][0]:l('Journal & Press','故事与媒体');
    return '<section class="wrap journal-archive"><div class="journal-heading">'+
      '<h1>'+title+'</h1>'+(family?arrow(topicPath('works'),l('All works stories','全部作品专题')):active?arrow('/journal/',l('Journal & Press','故事与媒体')):'<a class="arrow" href="#browse">'+l('Browse by topic','按主题浏览')+' ↓</a>')+'</div>'+
      (active?'<nav id="browse" class="journal-topics" aria-label="'+l('Journal topics','专题分类')+'">'+tabs+'</nav>':'')+subnav+
      (entries.length?'<form hidden id="archive-tools" role="search"><label>'+ (active?l('Search this section','搜索本分类'):l('Search all sections','搜索全部分类'))+
      '<input name="q" type="search" maxlength="100" placeholder="'+l('Title, artwork or subject','标题、作品或主题')+'"></label>'+
      '<label>'+l('Year','年份')+'<select name="year"><option value="">'+l('All years','全部年份')+'</option>'+years.map(y=>'<option>'+y+'</option>').join('')+'</select></label>'+
      '<label>'+l('Order','排序')+'<select name="order">'+(!active?'<option value="">'+l('Editor’s picks','编辑精选')+'</option>':'')+'<option value="new">'+l('Newest first','从新到旧')+'</option><option value="old">'+l('Oldest first','从旧到新')+'</option></select></label>'+
      (!active?'<label>'+l('Coverage','内容')+'<select name="view"><option value="">'+l('All stories','全部文章')+'</option><option value="news">'+l('News & press','新闻与报道')+'</option></select></label>':'')+
      '<button type="reset">'+l('Reset','重置')+'</button><output aria-live="polite"></output></form>'+
      '<div id="journal-list" class="story-grid'+(front?' front-page':'')+'">'+(front?'<h2 class="journal-bulletin">'+l('In the news','近期报道')+'</h2>':'')+cards.join('')+'</div>'+
      '<button hidden type="button" class="journal-next" aria-controls="journal-list">'+l('Show more stories','查看更多文章')+' ↓</button>':
      '<p>'+l('No articles in this section yet.','本栏目暂无文章。')+'</p>'+(family?
        (family==='kindheartedness'?arrow('/journal/kindheartedness-vatican-archive/',l('Related reading · The Vatican Museums collection','延伸阅读 · 梵蒂冈博物馆馆藏')):arrow('/works/',l('Visit the Works catalogue','浏览作品目录'))):
        arrow('/editions/',l('Explore editions','浏览衍生品与版次'))))+
      (!active?'<nav id="browse" class="journal-topics" aria-label="'+l('Journal topics','专题分类')+'">'+tabs+'</nav>':'')+
      '<script defer src="/journal-filter.js"></script></section>';
  };
  const storyFeature = item => '<article class="story-feature"><a href="' + link(storyPath(item)) + '" class="story-feature-image">' +
    storyImage(item.hero,true) + '</a><div><p class="kicker">' + txt(item.category) + '</p><h2><a href="' +
    link(storyPath(item)) + '">' + txt(item.title) + '</a></h2><p>' + txt(item.description) + '</p><time datetime="' +
    esc(item.date) + '">' + esc(storyDate(item.date)) + '</time><p>' +
    arrow(storyPath(item),l('Read the story','阅读专题')) + '</p></div></article>';
  const navLink = path => '<a href="' + link(path) + '">' + txt(labels[path]) + '</a>';
  const layout = (path, title, body, { noindex = false, description, artwork } = {}) => {
    const nav = Object.entries(labels).map(([section,name]) => '<a href="' + link(section) + '"' +
      (path === section ? ' aria-current="page"' : path.startsWith(section) ? ' aria-current="location"' : '') + '>' + txt(name) + '</a>').join('');
    const staffLink = sandbox ? '' : '<a class="staff-login" href="https://qiulisistudio.vercel.app/studio/">' + l('Sign in','登录') + '</a>';
    const navLang = (lang === 'en' ? '/zh' : '') + path;
    const language = '<a class="language" href="' + navLang + '" lang="' +
      (lang === 'en' ? 'zh-Hans">中文' : 'en">EN') + '</a>';
    const wordmark = '<a class="wordmark" href="' + link('/') +
      '"><strong>QIULI SI</strong><span>司秋利工作室</span></a>';
    const url = origin + link(path);
    const summary = description || l('The work, exhibitions, and archive of contemporary ceramic artist Qiuli Si.',
      '当代陶瓷艺术家司秋利的作品与展览档案。');
    const openGraph = artwork ? Object.entries({
      title: title + ' · Qiuli Si Studio', description: summary, image: artwork.image, url,
    }).filter(([,value]) => value).map(([key,value]) =>
      '<meta property="og:' + key + '" content="' + esc(value) + '">').join('') : '';
    const schema = artwork ? '<script type="application/ld+json">' + jsonScript(artwork) + '</script>' : '';
    const mobileMenu = '<button class="menu-toggle" type="button" aria-haspopup="dialog" aria-controls="site-menu" hidden>' +
      l('Menu','菜单') + '</button><dialog class="site-menu" id="site-menu" aria-label="' + l('Menu','菜单') +
      '"><form method="dialog"><button type="submit">' + l('Close menu','关闭菜单') + '</button></form><nav aria-label="' +
      l('Main navigation','主导航') + '">' + nav + staffLink + language + '</nav></dialog>';
    const footer = '<footer class="footer"><div class="wrap footer-columns"><div>' + wordmark + '<p>' +
      l('Contemporary ceramic art','当代陶瓷艺术') + '</p></div><div><h2 class="kicker">' + l('Explore','探索') +
      '</h2>' + navLink('/works/') + navLink('/exhibitions/') + navLink('/journal/') + navLink('/catalogue/') +
      '</div><div><h2 class="kicker">' + l('Studio','工作室') + '</h2>' + navLink('/about/') +
      '<a href="' + link('/series/') + '">' + l('Series','系列') + '</a><a href="' + link('/editions/') + '">' +
      l('Editions','陶瓷版次') + '</a>' + (sandbox ? '' : '<a href="/collect/'+(lang==='zh'?'?lang=zh':'')+'">'+l('The Collector’s Salon','藏家雅集')+'</a>') + staffLink + '</div><div><h2 class="kicker">' + navLink(inquiriesPath) +
      '</h2><p>' + esc(studioContact.name) + '</p><a href="' + esc(inquiryEmail()) + '">' + esc(studioContact.email) +
      '</a><a href="tel:' + esc(studioContact.phone) + '">' + esc(studioContact.phoneLabel) +
      '</a></div>' + language + '</div><p class="wrap copyright">© ' + new Date().getUTCFullYear() + ' ' +
      l('Qiuli Si Studio','司秋利工作室') + '</p></footer>';
    return '<!doctype html><html lang="' + (lang === 'en' ? 'en' : 'zh-Hans') +
      '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
      esc(title) + ' · Qiuli Si Studio</title><meta name="description" content="' + esc(summary) + '">' +
      openGraph + schema + '<link rel="canonical" href="' + esc(url) + '"><link rel="alternate" hreflang="en" href="' +
      esc(origin + path) + '"><link rel="alternate" hreflang="zh-Hans" href="' + esc(origin + '/zh' + path) +
      '"><link rel="alternate" hreflang="x-default" href="' + esc(origin + path) +
      '"><link rel="preload" href="/fonts/eb-garamond-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>' +
      '<link rel="stylesheet" href="/studio.css"><script src="/studio.js" defer></script>' +
      (noindex ? '<meta name="robots" content="noindex">' : '') + '</head><body><a class="skip" href="#main">' +
      l('Skip to content','跳至正文') + '</a><header class="header">' + wordmark + '<nav class="desktop-nav" aria-label="' +
      l('Main navigation','主导航') + '">' + nav + '</nav>' + '<span class="header-access">' + staffLink + language + '</span>' + mobileMenu +
      '</header><main id="main" tabindex="-1">' + body + '</main>' + footer + '</body></html>';
  };
  const page = async (path, title, body, options) => {
    await save(link(path) + 'index.html', layout(path, title, body, options));
    if (!options?.noindex) sitemapPaths.add(link(path));
    pages++;
  };

  for(let i=1;i<=5;i++){
    const card='BH-0'+i
    const path='/baker-story/'+card.toLowerCase()+'/'
    await page(path,l('Studio interview','工作室访谈'),'<article class="wrap section"><p class="kicker">QIULI SI STUDIO / BAKER HOUSE, CORNELL UNIVERSITY</p><div data-story-page data-interview="'+card+'">'+l('Loading…','正在加载…')+'</div><a class="arrow" href="'+(lang==='zh'?path:'/zh'+path)+'">'+l('中文','English')+'</a></article><script src="/baker-story.js" defer></script>',{noindex:true})
    if(lang==='en')await save('/qr/'+card.toLowerCase()+'.svg',await QRCode.toString(origin+path,{type:'svg',margin:4,errorCorrectionLevel:'M'}))
  }
  const sourcePage = number => {
    const spread = spreadFor(number);
    return spread ? '<p class="source-page">' + arrow(spreadPath(spread),l('Studio catalogue · PDF page ','工作室图册 · PDF 第 ') + number + l('',' 页')) + '</p>' : '';
  };
  const photo = (item, eager = false) =>
    imageTag(item.image, choose(item.title), { eager, width: item.width, height: item.height, sizes: eager ? stageSizes : cardSizes });
  const workFacts = item => [item.year, choose(medium[item.medium]), item.size].filter(Boolean).join(' · ');
  const pending = l('Exhibition record in preparation','参展资料正在整理');
  const placeholder = (caption = '') => '<div class="art-image placeholder"><span class="kicker">' +
    l('Placeholder','占位图') + '</span><p>Image forthcoming · 图片待补</p>' + caption + '</div>';
  const bakerWorks = new Set(exhibitionWorksFor(exhibition));
  const isBakerWork = item => bakerWorks.has(item);
  const workCard = (item, anchor = '', position = 0) => '<article' + (anchor ? ' id="' + anchor + '"' : '') +
    ' data-work-card data-medium="' + esc(item.medium) + '"' + (isBakerWork(item) ? ' data-baker' : '') +
    (item.draft ? ' data-reserved' : '') + '><a class="art-card" href="' + link(workPath(item)) + '">' +
    (media(item) || placeholder()) + '<div class="card-caption">' +
    (position ? '<p class="series-number kicker">' + l('No. ','第 ') + String(position).padStart(2, '0') + l('',' 件') + '</p>' : '') +
    '<p class="kicker">' +
    esc(item.id.toUpperCase()) + '</p><h3>' + esc(artName(item)) + '</h3><p>' +
    esc(item.draft ? [workFacts(item), pending].filter(Boolean).join(' · ') : workFacts(item)) + '</p></div></a></article>';
  const seriesCover = item => safeImage(item.image) ? item : seriesMembers(item)[0] || item;
  const seriesCard = item => {
    const worksCount = seriesMembers(item).length;
    const editionsCount = seriesEditions.get(item.id).length;
    const meta = [
      worksCount && l(worksCount + (worksCount === 1 ? ' work' : ' works'), worksCount + ' 件作品'),
      editionsCount && l(editionsCount + ' derivatives & editions',
        editionsCount + ' 件衍生品与版次'),
    ].filter(Boolean).join(' · ');
    return '<article><a class="series-card" href="' + link(seriesPath(item)) + '">' +
      (media(seriesCover(item),{ sizes:stageSizes }) || placeholder()) +
      '<div class="card-caption"><div><h3>' + txt(item.title) + '</h3><p class="series-description">' +
      txt(item.description) + '</p>' + (meta ? '<p class="series-meta">' + esc(meta) + '</p>' : '') +
      '</div><span aria-hidden="true">↗</span></div></a></article>';
  };
  const priceStatus = item => item.priceStatus === 'priced' && Number(item.priceUsd) > 0
    ? 'US$' + Number(item.priceUsd).toLocaleString('en-US')
    : choose(PRICE_STATUS[item.priceStatus]);
  const editionType = item => choose(DERIVATIVE_TYPES[item.type]) || l('Edition','版次');
  const editionLine = item => {
    const size = item.editionSize === 'open' ? l('Open edition','不限版数') :
      item.editionSize ? l('Edition of ' + item.editionSize, '限量 ' + item.editionSize + ' 件') : '';
    const numbers = choose(item.editionNumbers);
    const numbering = /^\d+(?:\s*[-–—]\s*\d+)?$/.test(numbers)
      ? l((/^\d+$/.test(numbers) ? 'No. ' : 'Nos. ') + numbers, '编号 ' + numbers)
      : numbers === 'unnumbered' ? l('Unnumbered','无编号') : numbers;
    return [size, numbering].filter(Boolean).join(' · ');
  };
  const derivativeCard = item => '<article><a class="art-card derivative-card" href="' + link(editionPath(item)) + '">' +
    (media(item) || placeholder()) + '<div class="card-caption"><div><p class="kicker">' + esc(editionType(item)) +
    '</p><h3>' + esc(artName(item)) + '</h3>' +
    (editionLine(item) ? '<p class="edition-line">' + esc(editionLine(item)) + '</p>' : '') +
    (item.size ? '<p>' + esc(item.size) + '</p>' : '') +
    (priceStatus(item) ? '<p>' + esc(priceStatus(item)) + '</p>' : '') +
    '</div><span aria-hidden="true">↗</span></div></a></article>';
  const derivativeGrid = items => '<div class="art-grid">' + items.map(derivativeCard).join('') + '</div>';
  const derivativesHeading = l('Derivatives & editions','衍生品与版次');
  const derivativeSection = (items, classes) => items.length ?
    '<section class="' + classes + '"><h2>' + esc(derivativesHeading) + '</h2>' + derivativeGrid(items) + '</section>' : '';
  const neighborLink = (record, label, path, name) => record ?
    '<a href="' + link(path(record)) + '"><span class="kicker">' + esc(label) +
    '</span><span>' + esc(name(record)) + '</span></a>' : '<span></span>';
  const homeFeatures = [
    {
      id:'work', name:l('Selected work','作品精选'), title:artName(featuredWork),
      deck:l('Gold-toned relief rises from a field of cobalt glaze in this wide ceramic panel by Qiuli Si.','司秋利的这幅宽幅瓷板上，金色浮雕从钴蓝釉面中隆起。'),
      meta:workFacts(featuredWork), path:workPath(featuredWork), action:l('View the work','查看作品'),
      image:safeImage(featuredWork.image), alt:choose(featuredWork.imageAlt) || artName(featuredWork),
      film:featuredWork.image === '/artworks/dragon-and-phoenix.webp' ? '/films/dragon-and-phoenix.mp4' : '',
      caption:l('Motion study from the studio catalogue photograph','据工作室图册照片制作的动态影像'),
    },
    {
      id:'exhibition', name:l('Shanghai exhibition','上海展览'), title:l('Measuring Fire','丈量之火'),
      deck:l('Inside the Tai Art Museum exhibition of Qiuli Si’s monumental ceramic panels.','走进上海泰美术馆，近观司秋利的巨幅瓷板作品。'),
      meta:l('Tai Art Museum, Shanghai · 2026','上海泰美术馆 · 2026'),
      path:storyPath(shanghai), action:l('Read the exhibition story','阅读展览专题'),
      image:shanghai.hero.src, alt:choose(shanghai.hero.caption),
      caption:l('Installation view · Tai Art Museum / China News Service','展览现场 · 泰美术馆供图，中国新闻网刊载'),
    },
    {
      id:'archive', name:l('Studio catalogue','工作室图册'), title:l('The studio archive','工作室档案'),
      deck:l('Browse the studio catalogue, from ceramic reliefs and paintings to photographs of the artist’s museum.','浏览工作室图册，从陶瓷浮雕与绘画作品，到艺术馆的现场影像。'),
      path:'/catalogue/', action:l('Browse the catalogue','浏览图册'),
      image:'/catalogue/details/beijing-museum-09.webp',
      alt:l('Aerial view of the Beijing Museum of Contemporary Ceramics','北京当代陶瓷艺术馆鸟瞰'),
      caption:l('Beijing Museum of Contemporary Ceramics · Studio catalogue','北京当代陶瓷艺术馆 · 工作室图册'),
    },
  ];
  const homeSlide = (item,index) => {
    const eager = index === 0;
    const image = imageTag(item.image, item.alt, { eager, sizes: '100vw', credit: item.caption });
    const film = item.film ? '<video aria-hidden="true" muted loop playsinline preload="metadata" poster="' +
      esc(item.image) + '" data-film="' + esc(item.film) + '"></video>' : '';
    return '<article class="home-slide home-slide--' + item.id + '" id="home-feature-' + item.id +
      '" aria-labelledby="home-title-' + item.id + '"' + (eager ? '' : ' hidden') + '>' +
      '<div class="home-slide-copy"><p class="home-kicker">' + esc(item.name) + '</p><h2 id="home-title-' + item.id +
      '">' + esc(item.title) + '</h2><p class="home-deck">' + esc(item.deck) + '</p>' +
      (item.meta ? '<p class="home-facts">' + esc(item.meta) + '</p>' : '') +
      arrow(item.path,item.action,'home-action') + '</div><figure class="home-media">' + image + film +
      '<figcaption>' + esc(item.caption) + '</figcaption></figure></article>';
  };
  const hero = '<section class="home-showcase" aria-label="' + l('Featured at Qiuli Si Studio','司秋利工作室精选') +
    '" data-showcase><h1 class="visually-hidden">' + l('Qiuli Si Studio','司秋利工作室') +
    '</h1><div class="home-stage" id="home-stage">' + homeFeatures.map(homeSlide).join('') + '</div>' +
    '<div class="home-controls" hidden><div class="home-feature-buttons" role="group" aria-label="' +
    l('Choose a feature','选择专题') + '">' + homeFeatures.map((item,index) =>
      '<button type="button" data-feature="' + index + '" aria-controls="home-feature-' + item.id + '"' +
      ' aria-pressed="' + (index === 0) + '"><span class="home-track" aria-hidden="true"></span>' + esc(item.name) + '</button>').join('') +
    '</div><div class="home-transport" role="group" aria-label="' + l('Showcase controls','轮播控制') + '">' +
    '<button type="button" data-previous aria-controls="home-stage" aria-label="' + l('Previous feature','上一个专题') +
    '"><span aria-hidden="true">←</span></button>' +
    '<button type="button" data-playback aria-controls="home-stage" data-play-label="' + l('Play showcase','播放轮播') +
    '" data-pause-label="' + l('Pause showcase','暂停轮播') + '" aria-label="' + l('Pause showcase','暂停轮播') +
    '"><span aria-hidden="true"></span></button>' +
    '<button type="button" data-next aria-controls="home-stage" aria-label="' + l('Next feature','下一个专题') +
    '"><span aria-hidden="true">→</span></button></div></div></section><script src="/home-showcase.js" defer></script>';
  const selection = '<section class="wrap section selected"><div class="section-heading"><h2>' + l('Selected works','作品选览') +
    '</h2>' + arrow('/works/',l('View all works','查看全部作品')) + '</div><div class="art-grid">' +
    selectedWorks.map(item => workCard(item)).join('') + '</div></section>';
  const exhibitionFeature = '<section class="exhibition-band"><div class="wrap feature"><div class="section-heading"><p class="kicker">' +
    l('Upcoming exhibition','展览预告') + '</p><h2>' + txt(exhibition.title) + '</h2></div><div class="feature-note"><p class="exhibition-date">' +
    txt(exhibition.date) + ' · ' + txt(exhibition.location) + '</p><p>' + txt(exhibition.description) + '</p>' +
    '<div class="exhibition-actions">' + arrow(exhibitPath(exhibition),l('View exhibition','查看展览')) +
    announcementLink() + inquiryLink() + '</div></div></div></section>';
  const seriesFeature = '<section class="wrap section selected home-series"><div class="section-heading"><h2>' + l('Explore by series','探索系列') +
    '</h2>' + arrow('/series/',l('View all series','查看全部系列')) + '</div><div class="series-grid">' +
    publicSeries.map(seriesCard).join('') + '</div></section>';
  const pressFeature = '<section class="wrap section selected"><div class="section-heading"><h2>' + l('From the journal','故事与媒体') +
    '</h2>' + arrow('/journal/',l('View all stories','查看全部专题')) + '</div>' + storyCards(stories.slice(0,3)) + '</section>';
  const catalogueFeature = '<section class="catalogue-intro"><div class="wrap feature"><div class="section-heading"><h2>' +
    l('Studio catalogue','工作室图册') + '</h2><p>' +
    l('Ceramics, oil and ink paintings, the artist’s studios, and photographs of cultural exchanges.','收录陶瓷、油画与水墨作品，以及艺术馆、工作室和文化交流活动的影像。') +
    '</p>' + arrow('/catalogue/',l('Explore the studio catalogue','浏览工作室图册')) +
    '</div><div class="catalogue-feature-image">' + photo(spreadFor(1)) + '</div></div></section>';
  await page('/', l('Home','首页'), '<div class="home-page">' +
    '<link rel="stylesheet" href="/curation.css"><script defer src="/curation.js"></script>' + hero + '<nav class="atelier-links wrap"><a href="'+link('/editions/')+'"><span>01</span>'+l('Collecting Qiuli Si','收藏司秋利')+' ↗</a><a href="'+link('/editions/')+'#atelier"><span>02</span>'+l('View art in a room','空间模拟')+' ↗</a></nav>' + exhibitionFeature + selection + pressFeature + seriesFeature + catalogueFeature + '</div>');
  await page('/series/', l('Series','系列'), heading(l('The collection','作品档案'),l('Series','系列'),l('Explore the artist’s work through the series documented in the studio catalogue.','从工作室图册收录的系列了解司秋利的创作。')) + '<section class="wrap section">' + '<div class="series-grid">' + publicSeries.map(seriesCard).join('') + '</div>' + '</section>');
  for (const [index, item] of publicSeries.entries()) {
    const related = seriesMembers(item);
    const details = item.page || item.size ? [
      ['Year','年份',item.year], ['Medium','媒材',choose(medium[item.medium || 'ceramic'])], ['Dimensions','尺寸',item.size],
    ].filter(([,,value]) => value).map(([en,zh,value]) =>
      '<div><dt>' + l(en,zh) + '</dt><dd>' + esc(value) + '</dd></div>').join('') : '';
    const years = [...new Set([item.yearStart, item.yearEnd].filter(Boolean))].join('–');
    const statement = choose(item.statement).trim();
    const title = choose(item.title);
    const cover = seriesCover(item);
    const path = seriesPath(item);
    await page(path,title,
      '<div class="wrap"><nav class="lot-breadcrumb" aria-label="' + l('Breadcrumb','面包屑导航') +
      '"><a href="' + link('/series/') + '">' + l('Series','系列') + '</a><span aria-current="page">' +
      esc(title) + '</span></nav><section class="series-hero">' +
      (media(cover,{ eager:true, sizes:stageSizes }) || placeholder()) +
      '<div class="series-notes"><p class="kicker">' + l('Series','系列') + '</p><h1>' + esc(title) + '</h1>' +
      (years ? '<p class="series-years">' + esc(years) + '</p>' : '') +
      '<p class="deck">' + txt(item.description) + '</p>' +
      (details ? '<dl class="credits">' + details + '</dl>' : '') + sourcePage(item.page) + '</div></section>' +
      (statement ? '<section class="section series-statement"><h2>' + l('Statement','系列阐述') + '</h2>' +
        statement.split(/\r?\n\s*\r?\n/).map(paragraph => '<p>' + esc(paragraph.trim()) + '</p>').join('') + '</section>' : '') +
      (related.length ? '<section class="section"><h2>' + l('Works in this series','系列作品') + '</h2>' +
        '<ol class="art-grid series-numbered" role="list">' + related.map((work, position) =>
          '<li>' + workCard(work,'',position + 1) + '</li>').join('') + '</ol></section>' : '') +
      derivativeSection(seriesEditions.get(item.id),'section') +
      '<nav class="lot-neighbors" aria-label="' + l('Browse series','按系列浏览') + '">' +
      neighborLink(publicSeries[index - 1],l('Previous series','上一系列'),seriesPath,group => choose(group.title)) +
      neighborLink(publicSeries[index + 1],l('Next series','下一系列'),seriesPath,group => choose(group.title)) +
      '</nav></div>', {
        description: choose(item.description),
        artwork: {
          '@context':'https://schema.org', '@type':'CollectionPage', name:title, url:origin + link(path),
          image:safeImage(cover.image) ? new URL(cover.image,origin).href : undefined,
        },
      });
  }
  const filters = [
    ['all',l('All','全部')], ['ceramic',l('Ceramics','陶瓷')], ['oil',l('Oil','油画')],
    ['ink',l('Ink','水墨')], ['baker-house','Baker House'],
  ];
  const mediaFilters = new Set(['ceramic','oil','ink']);
  const records = publicWorks;
  const anchors = new Map();
  for (const work of publicWorks) {
    const key = mediaFilters.has(work.medium) ? work.medium : 'other';
    if (!anchors.has(key)) anchors.set(key, work);
  }
  const matchesFilter = (item, key) => key === 'baker-house' ? isBakerWork(item) :
    !item.draft && (key === 'all' || item.medium === key);
  const filterPath = key => key === 'all' ? '/works/' : '/works/medium/' + key + '/';
  const resultCount = count => lang === 'zh' ? count + ' 件作品' : count + (count === 1 ? ' work' : ' works');
  for (const [key] of filters) {
    const matching = records.filter(item => matchesFilter(item,key));
    const chips = filters.filter(([filter]) => filter !== 'baker-house' || bakerWorks.size || key === filter).map(([filter, label]) => '<a data-filter="' + filter + '" href="' +
      link(filterPath(filter)) + '" role="button" aria-pressed="' + (filter === key) + '"' +
      (filter === key ? ' aria-current="page"' : '') + '>' + esc(label) + '</a>').join('');
    const cards = records.map(item => {
      const fragment = mediaFilters.has(item.medium) ? item.medium : 'other';
      const card = workCard(item,anchors.get(fragment) === item ? fragment : '');
      return matchesFilter(item,key) ? card : card.replace('<article', '<article hidden');
    }).join('');
    const title = l('Works archive','作品档案');
    await page(filterPath(key),title,heading(l('The collection','作品目录'),title,
      l('Works documented in the studio catalogue.','收录工作室图册中的作品。')) +
      '<div class="filter-bar" data-work-filters><nav class="wrap" aria-label="' +
      l('Works by medium','按媒材浏览') + '">' + chips + '<span class="filter-count" aria-live="polite" data-count-one="' +
      resultCount(1).replace('1','{count}') + '" data-count-many="' + resultCount(0).replace('0','{count}') + '">' +
      resultCount(matching.length) + '</span></nav></div><section class="wrap section work-index"><a href="' +
      link('/series/') + '">' + l('Browse series','按系列浏览') + '</a><div class="art-grid">' + cards + '</div></section>');
  }

  const onRequest = l('Details available on request from the studio','详情可向工作室咨询');
  const factList = fields => '<dl class="credits">' + fields.map(([en,zh,value,linkedValue]) =>
    '<div><dt>' + l(en,zh) + '</dt><dd>' + (linkedValue || esc(value)) + '</dd></div>').join('') + '</dl>';
  const disclosure = (en,zh,body,open = false) => '<details' + (open ? ' open' : '') +
    '><summary>' + l(en,zh) + '</summary><div>' + body + '</div></details>';
  const scaleDiagram = (dimensions, widthFirst) => {
    if (dimensions?.[3] !== 'cm') return '';
    const height = Number(dimensions[widthFirst ? 2 : 1]);
    const width = Number(dimensions[widthFirst ? 1 : 2]);
    if (![height,width].every(value => Number.isFinite(value) && value > 0)) return '';
    const baseline = Math.max(height,175) + 8;
    const diagramWidth = width + 100;
    return '<figure class="lot-scale" data-width="' + width + '" data-height="' + height + '"><svg viewBox="0 0 ' + diagramWidth + ' ' + (baseline + 8) +
      '" aria-hidden="true" focusable="false"><path class="scale-ground" d="M0 ' + baseline + 'H' + diagramWidth +
      '"/><rect class="scale-work" x="8" y="' + (baseline - height) + '" width="' + width + '" height="' + height +
      '"/><g class="scale-person" transform="translate(' + (width + 34) + ' ' + (baseline - 175) + ')">' +
      '<circle cx="24" cy="12" r="12"/><path d="M24 28C10 28 6 35 5 49L0 94Q0 100 6 99L14 62L13 110L11 175H21L24 113L28 175H38L35 110L34 62L42 99Q48 100 48 94L43 49C42 35 38 28 24 28Z"/>' +
      '</g></svg><figcaption>' + l('Shown to scale with a 175 cm figure','按 175 厘米人物比例示意') + '</figcaption></figure>';
  };
  const workNeighbors = publicWorks;
  for (const item of lots) {
    const derivative = editionRecords.has(item);
    const shown = derivative ? [] : exhibitions.filter(e => exhibitionWorksFor(e).includes(item));
    const group = publicSeriesById.get(item.seriesId);
    const related = publicEditions.filter(e => e.parentId === item.id);
    const original = worksById.get(item.parentId);
    const parent = original?.draft && !item.draft ? undefined : original;
    const parentName = parent ? artName(parent) + ' · ' + parent.id.toUpperCase() : '';
    const parentLink = parent ? '<a href="' + link(workPath(parent)) + '">' + esc(parentName) + '</a>' : '';
    const seriesLink = group ? '<a href="' + link(seriesPath(group)) + '">' + txt(group.title) + '</a>' : '';
    const artist = choose(item.artistCredit) || (derivative ? '' : 'Qiuli Si 司秋利');
    const edition = derivative ? editionLine(item) : '';
    const fields = [['Catalogue ID','档案编号',item.id.toUpperCase()], ['Year','年份',item.year]];
    if (artist) fields.unshift(['Artist','艺术家',artist]);
    if (derivative) {
      fields.push(['Type','类型',editionType(item)], ['Material','材质',choose(item.material)],
        ['Edition','版次',edition], ['Derived from','源自',parentName,parentLink]);
    } else {
      fields.push(['Medium','媒材',choose(medium[item.medium])]);
    }
    fields.push(['Dimensions','尺寸',item.size]);
    if (item.photoCredit) fields.push(['Photography','摄影',item.photoCredit]);
    const details = factList(fields.map(([en,zh,value,linkedValue]) => [en,zh,value || onRequest,linkedValue]));
    const lotMeta = derivative ? [item.year, choose(item.material), item.size].filter(Boolean).join(' · ') : workFacts(item);
    const title = artName(item);
    const secondaryTitle = artName(item,l('zh','en'));
    const titleLanguage = title => /\p{Script=Han}/u.test(title) ? 'zh-Hans' : 'en';
    const titlePair = (subtitleClass = '') => '<h1 lang="' + titleLanguage(title) + '">' + esc(title) + '</h1>' +
      (secondaryTitle === title ? '' : '<p' + subtitleClass + ' lang="' + titleLanguage(secondaryTitle) + '">' + esc(secondaryTitle) + '</p>');
    const image = safeImage(item.image);
    const alt = choose(item.imageAlt) || title;
    const extraImages = [...(item.id === 'qs-c-001' ? infiniteDetail.items : []),
      ...(Array.isArray(item.gallery) ? item.gallery.filter(src => safeImage(src)).map((src,n) => ({ image:src, title:item.id==='qs-c-008'?bilingual('Framed installation','含框现场照'):bilingual('Image ' + (n + 2),'图 ' + (n + 2)) })) : [])];
    const thumb = (src, description, label, current = false) => '<a href="' + esc(src) +
      '" data-lot-thumb aria-label="' + esc(label) + '" data-alt="' + esc(description) + '"' +
      (current ? ' aria-current="true"' : '') + '>' + imageTag(src,'',{ sizes:'64px' }) + '</a>';
    const stage = image ? '<a class="lot-image" href="' + esc(image) + '" data-lot-image aria-label="' +
      l('Zoom artwork image','放大作品图像') + '">' + workImage(item,{ eager:true, sizes:stageSizes }) + '</a>' +
      (extraImages.length ? '<div class="lot-thumbs" role="group" aria-label="' + l('Artwork images','作品图像') + '">' +
        thumb(image,alt,l('Full artwork','作品全图'),true) + extraImages.map(detail =>
          thumb(detail.image,choose(detail.title),choose(detail.title))).join('') + '</div>' : '') :
      placeholder();
    const breadcrumb = group ? [seriesPath(group),choose(group.title)] : derivative ?
      [null,editionType(item)] : isBakerWork(item) ?
      [filterPath('baker-house'),'Baker House'] : mediaFilters.has(item.medium) ?
      [filterPath(item.medium),choose(medium[item.medium])] : ['/works/',l('Collection','作品目录')];
    const reservedBaker = item.draft && !image && isBakerWork(item);
    const draftLabel = isBakerWork(item) ? pending : l('Draft record','草稿档案');
    const essay = reservedBaker ? l('Description forthcoming','作品介绍待补') :
      item.description ? txt(item.description) : esc(onRequest);
    const inquiryLabel = reservedBaker ? l('Exhibition inquiries','展览咨询') :
      priceStatus(item) || l('Price on request','价格可询');
    const inquire = l('Inquire','咨询');
    const mailto = esc(inquiryEmail((derivative ? l('Edition inquiry: ','版次咨询：') : l('Artwork inquiry: ','作品咨询：')) + title + ' (' + item.id.toUpperCase() + ')'));
    const qr = '/qr/' + item.id + '.svg';
    const factSheet = '<section class="lot-factsheet"><p class="kicker">QIULI SI STUDIO · 司秋利工作室</p>' + titlePair() +
      (item.draft ? '<p>' + draftLabel + '</p>' : '') + '<div class="print-art">' +
      (image ? imageTag(image,alt,{ sizes:'100vw' }) : placeholder()) +
      '</div>' + factList(fields.filter(([,,value]) => value)) + '<p class="print-essay">' + essay +
      '</p><div class="print-contact"><img width="96" height="96" loading="lazy" decoding="async" src="' + qr +
      '" alt="' + (derivative ? l('QR code for this edition','版次二维码') : l('QR code for this work','作品二维码')) + '"><p>' + esc(studioContact.email) +
      '<br>' + esc(studioContact.phoneLabel) + '</p></div></section>';
    const shareAction = '<button type="button" data-share data-copied="' + l('Link copied','链接已复制') +
      '" data-copy-label="' + l('Copy this link','复制此链接') + '">' + l('Share','分享') + '</button>';
    const controls = '<div class="lot-actions" hidden>' + shareAction + '<button type="button" data-print>' +
      (derivative ? l('Print fact sheet','打印版次资料') : l('Print fact sheet','打印作品资料')) + '</button><span data-share-status role="status"></span></div>';
    const lightbox = image ? '<dialog class="lot-lightbox" aria-label="' + l('Artwork image','作品图像') +
      '"><form method="dialog"><button type="submit" autofocus>' + l('Close image','关闭图像') +
      '</button></form><img alt=""></dialog>' : '';
    const neighbors = derivative ? publicEditions : workNeighbors;
    const index = neighbors.indexOf(item);
    const more = (derivative ? publicEditions : publicWorks).filter(record => record !== item);
    const affinity = record => {
      const sameSeries = item.seriesId && record.seriesId === item.seriesId;
      if (derivative) return item.parentId && record.parentId === item.parentId ? 2 : Number(Boolean(sameSeries));
      return (sameSeries ? 2 : 0) + (record.medium === item.medium ? 1 : 0);
    };
    more.sort((a,b) => affinity(b) - affinity(a));
    const siblings = derivative ? more.filter(record => affinity(record) > 0) : [];
    const moreItems = (siblings.length ? siblings : more).slice(0,4);
    const originalWork = parent ? disclosure('Original work','原作',
      '<div class="original-work">' +
      (safeImage(parent.image) ? '<a href="' + link(workPath(parent)) + '">' +
        workImage(parent,{ sizes:'96px' }) + '</a>' : '') + parentLink + '</div>') : '';
    const dimensions = item.size?.trim().match(/^(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*(\S+)$/i);
    // Most checked-in sizes are height × width. This panoramic commission is printed width first.
    const widthFirst = item.id === 'qs-c-016';
    const artwork = {
      '@context':'https://schema.org', '@type':'VisualArtwork', name:title,
      creator:derivative ? (artist || undefined) : {
        '@type':'Person', name:'Qiuli Si', alternateName:'司秋利',
        ...(item.artistCredit ? { description:choose(item.artistCredit) } : {}),
      },
      dateCreated:item.year ? String(item.year) : undefined, artMedium:(derivative ? choose(item.material) : choose(medium[item.medium])) || undefined,
      ...(parent ? { isBasedOn:origin + link(workPath(parent)) } : {}),
      ...(dimensions ? {width: dimensions[widthFirst ? 1 : 2] + ' ' + dimensions[3],
        height: dimensions[widthFirst ? 2 : 1] + ' ' + dimensions[3]} : {}),
      image:image ? new URL(image,origin).href : undefined, url:origin + link(workPath(item)),
    };
    const description = choose(item.description) || [title, artist, lotMeta, item.draft ? draftLabel : '']
      .filter(Boolean).join(' · ');
    await page(workPath(item),title,
      '<article class="wrap lot"><nav class="lot-breadcrumb" aria-label="' + l('Breadcrumb','面包屑导航') +
      '"><a href="' + link(derivative ? '/editions/' : '/works/') + '">' +
      (derivative ? l('Editions','版次') : txt(labels['/works/'])) + '</a>' +
      (breadcrumb[0] ? '<a href="' + link(breadcrumb[0]) + '">' + esc(breadcrumb[1]) + '</a>' :
        '<span>' + esc(breadcrumb[1]) + '</span>') +
      '<span aria-current="page">' + esc(item.id.toUpperCase()) +
      '</span></nav><div class="lot-layout"><div class="lot-stage">' + stage +
      '</div><div class="lot-panel"><p class="kicker">' + (derivative ? esc(editionType(item)) : 'QIULI SI 司秋利') + '</p>' +
      (!derivative && group ? '<p class="part-of-series">' + l('Part of series','所属系列') + ' ' + seriesLink + '</p>' : '') +
      titlePair(' class="lot-subtitle"') +
      (parent ? '<p class="part-of-series">' + l('Derived from','源自') + ' ' + parentLink + '</p>' : '') +
      '<p class="lot-meta">' + esc(lotMeta || onRequest) + '</p>' +
      (edition ? '<p class="edition-line">' + esc(edition) + '</p>' : '') +
      (item.draft ? '<p class="lot-status">' + draftLabel + '</p>' : '') +
      '<div class="lot-inquiry"><p>' + esc(inquiryLabel) + '</p><div class="lot-buttons"><a class="button primary" data-lot-inquire href="' +
      mailto + '">' + inquire + '</a><a class="button" href="' + link(inquiriesPath) +
      '?work=' + encodeURIComponent(item.id.toUpperCase()) + '#form">' +
      l('Contact the studio','联系工作室') + '</a></div></div>' + controls + '</div>' +
      (item.id==='qs-c-008'?'<p class="panel-size">'+l('Artwork (W × H) 240 × 120 cm. Outer frame approximately 310 × 168 cm, estimated from the photograph without the pedestal.','画芯（宽 × 高）240 × 120 cm。含框约 310 × 168 cm，按照片估算，不含底座。')+'</p>':'') +
      scaleDiagram(dimensions,widthFirst) + '<div class="lot-disclosures">' + disclosure('Details','作品详情',details) +
      disclosure('Essay','作品赏析','<p>' + essay + '</p>' + (item.id === 'qs-c-001' ?
        '<p class="source-page">' + arrow(subjectPath(infiniteDetail),l('View the glaze and relief detail','查看釉色与浮雕局部')) +
        '</p>' : '') + (item.id === 'qs-c-016' ? '<p class="source-page">' +
        arrow('/journal/rivers-and-mountains-2023/',l('See the landscape up close','近看《江山胜景图》')) + '</p>' : '') + (item.id === 'qs-c-007' ? '<p class="source-page">' +
        arrow('/journal/kindheartedness-vatican-archive/',l('Read the archive story','阅读档案专题')) + '</p>' : ''),true) +
      (item.draft ? '' : disclosure('Digital record & QR code','数字档案与二维码',
        '<p class="kicker">' + l('Catalogue reference','图录编号') + ' · ' + esc(item.id.toUpperCase()) + '</p>' +
        '<p>' + esc(title) + (edition ? ' · ' + esc(edition) : '') + '</p>' +
        (parent ? '<p>' + l('Original work','原作') + ' · ' + parentLink + '</p>' : '') +
        related.filter(e=>!e.draft).map(e=>'<p>'+arrow(workPath(e),artName(e)+' · '+e.id.toUpperCase())+'</p>').join('') +
        '<img width="156" height="156" loading="lazy" src="' + qr + '" alt="' + l('Scan to open the catalogue record','扫码打开图录档案') + '">' +
        '<p><a download="' + esc(item.id) + '.svg" href="' + qr + '">' + l('Download QR code (SVG)','下载二维码（SVG）') + '</a></p>' +
        '<p>' + l('This code identifies the catalogue entry. It does not authenticate an individual object or establish ownership.','二维码指向图录条目，不能作为单件实物的鉴定或权属证明。') + '</p>')) +
      originalWork + (derivative ? '' : disclosure('Exhibited','展览记录',shown.length ? shown.map(e =>
        '<div class="work-exhibition">' + arrow(exhibitPath(e),choose(e.title)) + credit(e) + '</div>').join('') :
        '<p>' + l('Details available on request','详情可询') + '</p>') +
      disclosure('Literature','出版资料',sourcePage(item.page) || '<p>' + esc(onRequest) + '</p>') +
      disclosure('Provenance','来源','<p>' + l('Available on request','可向工作室查询') + '</p>') +
      disclosure('Condition','作品状况','<p>' + l('Condition report available on request','可向工作室索取状况报告') + '</p>')) +
      '</div></div>' + lightbox +
      (['qs-c-001','qs-c-008'].includes(item.id)?'<section hidden class="section" data-interview="'+(item.id==='qs-c-008'?'BH-01':'BH-02')+'"></section><script src="/baker-story.js" defer></script>':'')+
      derivativeSection(related,'section lot-derivatives') +
      '<nav class="lot-neighbors" aria-label="' + (derivative ? l('Browse editions','浏览版次') : l('Browse works','浏览作品')) + '">' +
      neighborLink(index >= 0 ? neighbors[index - 1] : null,
        derivative ? l('Previous edition','上一件版次') : l('Previous work','上一件作品'),workPath,artName) +
      neighborLink(index >= 0 ? neighbors[index + 1] : null,
        derivative ? l('Next edition','下一件版次') : l('Next work','下一件作品'),workPath,artName) + '</nav>' +
      (moreItems.length ? '<section class="section lot-more"><h2>' +
        (derivative ? l('More editions','更多版次') : l('More from the collection','更多作品')) + '</h2>' +
        (derivative ? derivativeGrid(moreItems) : '<div class="art-grid">' +
          moreItems.map(work => workCard(work)).join('') + '</div>') + '</section>' : '') +
      '<div class="lot-sticky lot-buttons" hidden><span lang="' + titleLanguage(title) + '">' + esc(title) +
      '</span><a class="button primary" href="' + mailto + '">' + inquire + '</a></div></article>' + factSheet,
      {noindex:item.draft,description,artwork});
    const qrPath = '/w/' + item.id + '/';
    await page(qrPath,artName(item),'<div class="intro wrap"><h1>' + esc(artName(item)) + '</h1>' + arrow(workPath(item),derivative ? l('Open the edition record','打开版次档案') : l('Open the work record','打开作品档案')) + '</div><script>location.replace(' + JSON.stringify(link(workPath(item))) + ' + location.search + location.hash)</script>',{noindex:true});
  }
  const spreadMenu = catalogueSections.map(section => {
    const cover = spreadFor(section.cover);
    const sectionPages = spreads.filter(item => item.number >= section.from && item.number <= section.to);
    return '<section class="catalogue-chapter"><a class="chapter-cover" href="' + link(spreadPath(cover)) +
      '">' + photo(cover) + '</a><div><h2>' + txt(section.title) +
      '</h2><ol class="page-index">' + sectionPages.map(item => '<li><a href="' + link(spreadPath(item)) +
      '"><span>' + String(item.number).padStart(2,'0') + '</span>' + txt(item.title) + '<span aria-hidden="true">↗</span></a></li>').join('') +
      '</ol></div></section>';
  }).join('');
  await page('/catalogue/source/',l('Original brochure','图册原页'),
    heading(l('Studio publication','工作室出版物'),l('Contemporary Ceramic Art','司秋利 · 当代陶瓷艺术'),
      l('Browse the original illustrated catalogue, with its photographs, artwork captions and bilingual text.','浏览原始图册中的照片、作品图注和中英文字。')) +
    '<div class="wrap catalogue-index">' + spreadMenu + '</div>');
  const subjectIndex = new Map(subjects.map(subject => [subject.slug,subject]));
  const subjectCard = subject => {
    const cover = subject.items[0];
    return '<article><a class="archive-card" href="' + link(subjectPath(subject)) + '"><div class="archive-card-photo">' +
      photo(cover) + '</div><div class="card-caption"><div><h3>' + txt(subject.title) + '</h3><p>' +
      esc(subject.items.length) + l(' entries',' 条档案') + '</p></div><span aria-hidden="true">↗</span></div></a></article>';
  };
  const artworkSections = '<section class="wrap section selected"><div class="section-heading"><h2>' +
    l('Works and series','作品与系列') + '</h2>' + arrow('/works/',l('View all works','查看全部作品')) +
    '</div><div class="series-grid">' + publicSeries.map(seriesCard).join('') + '</div></section>';
  const chapters = subjectGroups.map(group => '<section class="wrap section selected"><h2>' + txt(group.title) +
    '</h2><div class="archive-grid">' + group.subjects.map(slug=>subjectCard(subjectIndex.get(slug))).join('') +
    '</div></section>').join('');
  await page('/catalogue/',l('Studio catalogue','工作室图册'),
    heading(l('Qiuli Si Studio','司秋利工作室'),l('Studio catalogue','工作室图册'),
      l('Explore individual works, the artist’s studios and photographs from the archive.','浏览独立作品、艺术馆与工作室，以及文化交流活动档案。')) +
    artworkSections + chapters + '<section class="wrap section">' +
    arrow('/catalogue/source/',l('Browse original brochure pages','浏览图册原页')) + '</section>');
  for (const subject of subjects) {
    const spread = spreadFor(subject.page);
    const subjectCards = subject.items.map(item => '<article><a class="archive-card" href="' + link(detailPath(subject,item)) +
      '"><div class="archive-card-photo">' + photo(item) + '</div><div class="card-caption"><h3>' + txt(item.title) +
      '</h3><span aria-hidden="true">↗</span></div></a></article>').join('');
    const related = works.filter(work => !work.draft && work.page === subject.page);
    const originalText = ['artist-biography','beijing-museum','jingdezhen-studio'].includes(subject.slug) ?
      '<section class="native-brochure-text"><h2>' + l('From the brochure','图册文字') + '</h2>' +
      spread.blocks.filter(block => block.length > 37 && (/\p{Script=Han}/u.test(block) === (lang === 'zh') ||
        subject.slug === 'jingdezhen-studio')).map(block => '<p>' + esc(block.replaceAll('\n',lang === 'zh' ? '' : ' ')) + '</p>').join('') + '</section>' : '';
    await page(subjectPath(subject),choose(subject.title),
      heading(l('Studio archive','工作室档案'),choose(subject.title),choose(subject.description)) +
      '<section class="wrap section">' + originalText + '<div class="archive-grid">' + subjectCards + '</div>' +
      (related.length ? '<div class="reader-related"><h2>' + l('Related works','相关作品') + '</h2>' + rows(related,workPath,artName,workFacts) + '</div>' : '') +
      sourcePage(subject.page) + '</section>');
    for (const [position,item] of subject.items.entries()) {
      const caption = choose(item.printedCaption);
      const prev = subject.items[position - 1];
      const next = subject.items[position + 1];
      const navigation = '<nav class="catalogue-pages" aria-label="' + l('Archive items','档案浏览') + '">' +
        (prev ? arrow(detailPath(subject,prev),l('Previous item','上一项')) : '<span></span>') +
        arrow(subjectPath(subject),l('All entries','查看本组')) +
        (next ? arrow(detailPath(subject,next),l('Next item','下一项')) : '<span></span>') + '</nav>';
      await page(detailPath(subject,item),choose(item.title),heading(choose(subject.title),choose(item.title)) +
        '<section class="wrap archive-item"><figure><a href="' + esc(item.image) + '" aria-label="' +
        l('Open full-size image','打开大图') + '">' + photo(item,true) + '</a></figure>' +
        '<div class="archive-item-copy">' +
        (caption && caption !== choose(item.title) ? '<p class="deck">' + esc(caption) + '</p>' : '') +
        (item.description ? '<p>' + txt(item.description) + '</p>' : '') +
        '<p class="source-page">' + arrow(subjectPath(subject),choose(subject.title)) + '</p>' + sourcePage(subject.page) +
        '</div>' + navigation + '</section>');
    }
  }
  for (const [index, item] of spreads.entries()) {
    const previous = spreads[index - 1];
    const next = spreads[index + 1];
    const objects = works.filter(work => !work.draft && work.page === item.number);
    const chapterSeries = publicSeries.filter(group => group.page === item.number);
    const nativeSubject = subjects.find(subject => subject.page === item.number);
    const navigation = '<nav class="catalogue-pages" aria-label="' + l('Catalogue pages','图册翻页') + '">' +
      (previous ? arrow(spreadPath(previous),l('Previous page','上一页')) : '<span></span>') +
      arrow('/catalogue/source/',l('Contents','目录')) + (next ? arrow(spreadPath(next),l('Next page','下一页')) : '<span></span>') + '</nav>';
    const text = item.blocks.map(block => '<p lang="' + (/\p{Script=Han}/u.test(block) ? 'zh-Hans' : 'en') + '">' + esc(block) + '</p>').join('');
    await page(spreadPath(item),choose(item.title),
      heading(l('Studio catalogue · PDF page ','工作室图册 · PDF 第 ') + item.number + l('',' 页'),choose(item.title)) +
      '<section class="wrap catalogue-reader">' + navigation +
      '<figure><a href="' + item.image + '" aria-label="' + l('Open full-size catalogue page','打开大图') + '">' +
      photo(item,true) + '</a><figcaption><a href="' + item.image + '">' + l('Open full-size image','打开大图') + '</a></figcaption></figure>' +
      (text ? '<details class="catalogue-text"><summary>' + l('Text and captions as printed','图册原文与图注') +
      '</summary><div>' + text + '</div></details>' : '') +
      (nativeSubject ?
        '<p class="source-page">' + arrow(subjectPath(nativeSubject),
          l('Explore the individual archive entries','查看独立档案')) + '</p>' : '') +
      (objects.length ? '<div class="reader-related"><h2>' + l('Works on this page','本页作品') + '</h2>' +
      rows(objects,workPath,artName,workFacts) + '</div>' : '') +
      (chapterSeries.length ? '<div class="reader-related"><h2>' + l('Series on this page','本页系列') + '</h2>' +
      rows(chapterSeries,seriesPath,group=>choose(group.title),group=>choose(group.description)) + '</div>' : '') +
      navigation + '</section>');
  }
  await page('/exhibitions/',l('Exhibitions','展览'),
    heading(l('The exhibition programme','展览计划'),l('Exhibitions','展览')) +
    '<section class="wrap section exhibition-archive">' + storyFeature(shanghai) + '</section>' +
    '<section class="wrap section"><h2>' + l('Upcoming','展览预告') + '</h2>' +
    rows(exhibitions,exhibitPath,e=>choose(e.title),e=>[choose(e.date),choose(e.location)].filter(Boolean).join(' · ')) +
    '</section><section class="wrap section"><h2>' + l('Exhibition and fair stories','展览与艺博会故事') + '</h2>' +
    storyCards(journalFeatures.filter(item=>['songzhuang-arts-festival-2019','jingdezhen-ceramics-expo-2018','beijing-art-expo-2018'].includes(item.id))) +
    '</section>');
  for (const item of exhibitions) {
    const checklist = exhibitionWorksFor(item);
    const heroImage = safeImage(item.image);
    const video = item.id === 'baker-house';
    const heroMedia = heroImage ? '<div class="exhibition-image">' + workImage(item,{ eager:true, sizes:stageSizes }) + '</div>' : '';
    const facts = [
      [l('Dates','展览日期'),choose(item.date)], [l('Location','地点'),choose(item.location)],
    ];
    await page(exhibitPath(item),choose(item.title),
      '<article class="exhibition-page"><header class="exhibition-hero"><div class="wrap">' +
      heading(l('Exhibition','展览'),choose(item.title),choose(item.description)) + heroMedia +
      '</div></header><div class="wrap"><dl class="exhibition-facts">' + facts.map(([label,value]) =>
      '<div><dt class="kicker">' + esc(label) + '</dt><dd>' + esc(value || onRequest) + '</dd></div>').join('') +
      '</dl>' + credit(item) + '<p class="source-page">' + inquiryLink() +
      '</p></div><section class="wrap section exhibition-checklist"><h2>' +
      l('Exhibition checklist','参展作品') + '</h2>' + (checklist.length ? '<div class="art-grid">' +
      checklist.map(work => workCard(work)).join('') + '</div>' : '<p>' + l('The studio will announce the works once the selection is confirmed.','参展作品确认后将在此公布。') + '</p>') + '</section>' +
      (video ? announcementMedia() : '') + '</article>');
  }
  const editionsBySeries = Map.groupBy(publicEditions, item => publicSeriesById.get(item.seriesId));
  const editionGroups = [...publicSeries, undefined].map(group => {
    const items = editionsBySeries.get(group);
    if (!items) return '';
    const title = group ? '<a href="' + link(seriesPath(group)) + '">' + txt(group.title) + '</a>' :
      l('Other editions','其他版次');
    return '<section class="wrap section edition-group"><h2>' + title + '</h2>' + derivativeGrid(items) + '</section>';
  }).join('');
  const galleryChoices=publicWorks.flatMap(item=>{
    const dims=item.size?.trim().match(/^(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*cm$/i);
    const image=safeImage(item.image);
    if(!dims||!image||item.draft||!Number(dims[1])||!Number(dims[2]))return [];
    const wide=item.id==='qs-c-016';
    return ['<option '+(item.id==='qs-c-004'?'selected ':'')+'data-art="'+esc(image)+'" data-height="'+dims[wide?2:1]+'" data-width="'+dims[wide?1:2]+'" value="'+link(workPath(item))+'">'+esc(artName(item))+'</option>'];
  }).join('');
  const atelier=galleryChoices?'<section id="atelier" class="atelier"><div class="wrap"><div class="atelier-heading"><div><p class="kicker">'+l('Spatial study','陈设研究')+'</p><h2>'+l('In the room','置于空间')+'</h2></div>'+
    '<label>'+l('Choose a work','选择作品')+'<select data-room-works>'+galleryChoices+'</select></label></div><div data-room-scene></div></div></section>':'';
  await page('/editions/',l('Collecting Qiuli Si','收藏司秋利'),
    '<div class="wrap tier-heading"><div><p class="kicker">'+l('The studio · Editions','工作室 · 版次')+'</p><h1>'+l('Collecting <em>Qiuli Si</em>','收藏<em>司秋利</em>')+'</h1></div><a href="#atelier">'+l('Try the room simulator','体验空间模拟')+' ↓</a></div>'+
    '<section class="wrap collecting" aria-label="'+l('Collecting guide','收藏指南')+'"><div><p class="kicker">'+l('Collecting guide','收藏指南')+'</p>'+
    [
      [l('Original works','原作'),l('Explore the unique ceramic works and see their dimensions in a gallery setting.','浏览独立原作，在模拟展墙中感受作品的实际尺度。'),'infinite','/works/qs-c-001/'],
      [l('Collector Atelier','私人定制'),l('Tier 2 commissions can be made in a single panel up to 2 m on the longest side. Larger works, including 7 m installations, use joined panels. The studio reviews each design.','第二档定制可制作长边不超过 2 米的单片。更大的作品可分片拼接，包括 7 米的大型陈设。具体尺寸和拼接方案由工作室确认。'),'dragon-and-phoenix',inquiriesPath],
      [l('Studio editions','限量收藏'),l(
        `Tier 3 works measure up to ${tier3MaxCm} cm (${tier3Inches} in) on the longest side, excluding the frame. Some works have a lower limit. The Studio confirms the frame and overall dimensions.`,
        `第三档限量作品的画面长边最长为 ${tier3MaxCm} 厘米（约 ${tier3Inches} 英寸），不含外框。部分作品可选尺寸更小。装框方案及成品外径由工作室确认。`),'river-and-mountains',inquiriesPath],
      [l('Art in everyday life','日用艺术'),l('Explore how a ceramic motif might translate to a smaller object or a gift.','了解陶瓷作品中的图案如何走进日用器物和礼品。'),'spirit',inquiriesPath]
    ].map(([name,copy,img,target],i)=>'<details name="collecting"'+(i?'':' open')+'><summary><small>0'+(i+1)+'</small>'+name+'</summary><p>'+copy+'</p><a href="'+link(target)+'">'+(i?l('Contact the studio','联系工作室'):l('View work','查看作品'))+' ↗</a><figure><img loading="lazy" src="/artworks/'+img+'-960.webp" alt=""><figcaption>'+l('Artwork detail · For illustration','作品局部 · 示意图')+'</figcaption></figure></details>').join('')+'</div></section>'+
    atelier+'<p class="wrap edition-intro">'+l('The studio plans to introduce flat ceramic editions in May 2027.','工作室计划于 2027 年 5 月推出平面陶瓷版次。')+'</p>'+
    (publicEditions.length ? '<p class="wrap edition-intro">' +
      l('Browse derivatives and editions by series.','按系列浏览衍生品与版次。') + '</p>' + editionGroups : ''));

  for(const key of ['',...Object.keys(topics)]) {
    const title=l('Journal & Press','故事与媒体');
    await page(topicPath(key),key?topics[key][0]+' · '+title:title,
      journalArchive(key));
  }
  for(const [key,[name, ...ids]] of Object.entries(families)){
    const title=l('Journal & Press','故事与媒体');
    await page(familyPath(key),name+' · '+title,journalArchive('works',key),{noindex:!ids.length});
  }
  await page(announcementPath,choose(bakerHouseAnnouncement.title),
    heading(announcementLabel,choose(bakerHouseAnnouncement.title),choose(bakerHouseAnnouncement.description)) +
    announcementMedia(false) + '<section class="wrap section">' +
    arrow(exhibitPath(exhibition),l('Explore the Baker House exhibition','查看 Baker House 展览')) + '</section>',
    {description:choose(bakerHouseAnnouncement.description)});
  const figure = (picture, eager = false) => '<figure class="editorial-figure' + (eager ? ' editorial-lead' : '') + '"><a href="' +
    esc(safeImage(picture.src)) + '">' + storyImage(picture,eager) + '</a><figcaption>' +
    txt(picture.caption) + (picture.alternate ? '<br><a href="' + esc(safeImage(picture.alternate.src)) +
      '"><u>' + txt(picture.alternate.caption) + '</u></a>' : '') + '</figcaption></figure>';
  for (const item of stories) {
    const parent = item.place === 'exhibitions' ? '/exhibitions/' : '/journal/';
    const parentLabel = item.place === 'exhibitions' ? l('Exhibitions','展览') : l('Journal & Press','故事与媒体');
    const facts = item.facts ? '<dl class="story-facts">' + item.facts.map(([key,value]) =>
      '<div><dt>' + txt(key) + '</dt><dd>' + txt(value) + '</dd></div>').join('') + '</dl>' : '';
    const report = item.galleryReport;
    const hasGallery = Boolean(item.gallery?.length || report);
    const sectionId = index => 'story-section-' + (index + 1);
    const walk = item.viewpoints ? '<nav class="editorial-prose editorial-contents" aria-label="'+l('Viewpoints','视点')+'"><p>'+l('Choose a viewpoint','选择视点')+'</p><ul>'+
      item.viewpoints.map((key,i)=>'<li><a href="#view-'+key+'">0'+(i+1)+' · '+(i?txt(item.sections[i-1].title):l('Across the aisle','隔着通道'))+'</a></li>').join('')+
      '<li><a href="#story-sources">'+l('Original sources','原文与参考来源')+'</a></li></ul></nav>' : '';
    const contents = '<nav class="editorial-prose editorial-contents" aria-label="' +
      l('In this article','本文目录') + '"><p>' + l('In this article','本文目录') + '</p><ul>' +
      item.sections.map((section,index) => '<li><a href="#' + sectionId(index) + '">' + txt(section.title) + '</a></li>').join('') +
      (hasGallery ? '<li><a href="#story-images">' + l('Photo gallery','图片集') + '</a></li>' : '') +
      '<li><a href="#story-sources">' + l('Original sources','原文与参考来源') + '</a></li></ul></nav>';
    const body = item.sections.map((section,index) => '<section class="editorial-section" id="' + sectionId(index) +
      '"><div class="editorial-prose"><h2>' +
      txt(section.title) + '</h2><p>' + txt(section.body) + '</p></div>' +
      (item.viewpoints ? '<div id="view-'+item.viewpoints[index+1]+'" style="scroll-margin-top:6rem">'+figure(section.image)+'<p class="editorial-prose"><a href="#views">'+l('Choose another viewpoint','切换视点')+' ↑</a></p></div>' : section.image ? figure(section.image) : '') + '</section>').join('');
    const excerpt = item.excerpt ? '<figure class="editorial-prose editorial-excerpt"><blockquote lang="' +
      esc(item.excerpt.language) + '">' + esc(item.excerpt.text) + '</blockquote><figcaption>' +
      (lang === 'en' && item.excerpt.translation ? esc(item.excerpt.translation) + ' · ' : '') +
      '<a href="' + esc(item.sources[0].url) + '">' + txt(item.sources[0].name) + '</a></figcaption></figure>' : '';
    const gallery = report ? '<section id="story-images" class="editorial-prose editorial-section"><h2>' +
      txt(report.title) + '</h2><p>' + txt(report.caption) + '</p><a href="' + esc(report.source.url) + '"><u>' +
      txt(report.label) + '</u> <span aria-hidden="true">↗</span></a></section>' : hasGallery ? '<section id="story-images" class="editorial-gallery"><h2 class="editorial-prose">' +
      (item.galleryTitle ? txt(item.galleryTitle) : l('In photographs','影像选辑')) + '</h2><div class="editorial-gallery-grid">' +
      item.gallery.map(picture => figure(picture)).join('') + '</div></section>' : '';
    const links = item.links?.length ? '<section class="editorial-prose editorial-links"><h2>' +
      l('Explore the studio archive','浏览工作室档案') + '</h2><ul>' + item.links.map(([path,label]) =>
      '<li>' + arrow(path,choose(label)) + '</li>').join('') + '</ul></section>' : '';
    const headline = source => source.headline ?
      '<cite lang="' + esc(source.language) + '">' + esc(source.headline) + '</cite>' : '';
    const sources = '<section id="story-sources" class="editorial-prose editorial-sources"><h2>' +
      l('Original sources','原文与参考来源') + '</h2><ul>' +
      item.sources.map(source => '<li>' + (source.url ? '<a href="' + esc(source.url) + '">' + txt(source.name) +
        ' <span aria-hidden="true">↗</span></a>' : '<strong>' + txt(source.name) + '</strong>') + headline(source) +
        (source.note ? '<p>' + txt(source.note) + '</p>' : '') + '</li>').join('') + '</ul></section>';
    const original = item.sources[0];
    const originalCoverage = '<div class="editorial-original"><time datetime="' + esc(item.date) + '">' +
      esc(storyDate(item.date)) + '</time><a class="arrow" href="' + esc(original.url || '#story-sources') + '">' +
      (!original.url ? l('Source note','来源说明') : item.id==='youjing-shanghai-jiahe-2026'?l('View catalogue entry','查看拍品图录'):l('Read the original','阅读原文')) + ' <span aria-hidden="true">' + (original.url ? '↗' : '↓') + '</span></a><span>' +
      txt(original.name) + '</span></div>';
    const topic = topicOf.get(item.id);
    const family = familyOf(item.id);
    const trail = family ? ' / <a href="'+link(familyPath(family))+'">'+families[family][0]+'</a>' : '';
    const companions = {
      'space-june-2019':['space-july-2019', 'space-july-25-2019', 'guangzhou-art-fair-2018'],
      'space-july-2019':['space-june-2019', 'space-july-25-2019', 'red-through-blue-2019'],
      'space-july-25-2019':['space-june-2019', 'space-july-2019', 'porcelain-as-paper-2019'],
      'world-kindheartedness-2019':['love-2019', 'kindheartedness-vatican-archive', 'anima-mundi-coin'],
      'miami-art-week-2025':['infinite-2019', 'tiankeng-2019', 'shanghai-tai-art-museum'],
      'totem-xiamen-2026':['youjing-shanghai-jiahe-2026', 'shanghai-tai-art-museum', 'tiankeng-2019'],
      'studio-booklet-2018':['guangzhou-art-fair-2018', 'butterfly-2019', 'porcelain-up-close-2018'],
      'ceramics-in-interiors-2019':['porcelain-as-paper-2019', 'colour-in-the-kiln-2019', 'songzhuang-museum'],
      'credit-china-2019':['seven-metre-panel-2019', 'porcelain-as-paper-2019', 'colour-in-the-kiln-2019'],
      'songzhuang-museum':['ceramics-visits-songzhuang-2019', 'snow-2020', 'songzhuang-arts-festival-2019'],

      'roar-series-september-2019':['roar-series-august-2019','roar-may-2019','roaring-waves-may-2019'],
      'roaring-waves-may-2019':['roar-may-2019','roar-series-august-2019','roar-series-september-2019'],
      'roar-may-2019':['roaring-waves-may-2019','roar-series-august-2019','roar-series-september-2019'],
      'roar-series-august-2019':['roar-may-2019','roaring-waves-may-2019','roar-series-september-2019'],
      'youjing-shanghai-jiahe-2026':['shanghai-tai-art-museum','tiankeng-2019','nirvana-rebirth-2023'],
      'shanghai-tai-art-museum':['youjing-shanghai-jiahe-2026','infinite-2019','tiankeng-2019'],
      'anima-mundi-coin':['kindheartedness-vatican-archive','laba-biennial-2024'],
      'kindheartedness-vatican-archive':['anima-mundi-coin','laba-biennial-2024','jingdezhen-ceramics-expo-2018'],
      'laba-biennial-2024':['kindheartedness-vatican-archive','jingdezhen-ceramics-expo-2018'],
      'new-year-panels-2018':['feast-2018','infinite-2019','porcelain-up-close-2018'],
      'guangzhou-art-fair-2018':['tiankeng-2019','porcelain-up-close-2018','jingdezhen-ceramics-expo-2018'],
      'jingdezhen-ceramics-expo-2018':['feast-2018','tiankeng-2019','porcelain-up-close-2018'],
      'mountains-and-seas-2019':['mountains-and-flight-2019','tiankeng-2019'],
      'nirvana-rebirth-2023':['eternity-2019','porcelain-up-close-2018','passion-and-power-2019'],
      'smooth-sailing-2019':['new-year-panels-2018','porcelain-up-close-2018'],
      'beijing-art-expo-2018':['jingdezhen-ceramics-expo-2018','guangzhou-art-fair-2018'],
      'songzhuang-arts-festival-2019':['jingdezhen-ceramics-expo-2018','shanghai-tai-art-museum']
    };
    const score = other => {
      const pos=companions[item.id]?.indexOf(other.id)??-1;
      if(pos>=0)return 10-pos;
      if(companions[other.id]?.includes(item.id))return 5;
      return Number(topicOf.get(other.id)===topic);
    };
    const relatedStories = stories.filter(story => story.id !== item.id)
      .sort((a,b)=>score(b)-score(a)).slice(0,3);
    const moved = item.id==='guangzhou-art-fair-2018' ?
      '<nav class="editorial-prose editorial-links"><h2>'+l('Winter portfolios','冬季图志')+'</h2>'+
      stories.filter(s=>s.legacySections).map(s=>'<p>'+s.legacySections.map((n,i)=>
        '<a data-moved id="story-section-'+n+'" href="'+link(storyPath(s))+'#'+sectionId(i)+'" hidden></a>').join('')+
        arrow(storyPath(s),choose(s.title))+'</p>').join('')+'</nav><script defer src="/journal-filter.js"></script>' : '';
    await page(storyPath(item),choose(item.title),
      '<article class="editorial-story"><div class="wrap journal-opening"><header class="editorial-prose editorial-header"><nav aria-label="' +
      l('Breadcrumb','面包屑导航') + '"><a href="' + link(parent) + '">' + parentLabel + '</a> / <a href="'+link(topicPath(topic))+'">'+topics[topic][0]+'</a>'+trail+'</nav><p class="kicker">' +
      txt(item.category) + '</p><h1>' + txt(item.title) + '</h1><p class="deck">' + txt(item.description) +
      '</p>' + originalCoverage + '</header>' +
      (walk ? '<div id="view-aisle" style="scroll-margin-top:6rem;min-width:0">'+figure(item.hero,true)+'</div>' : figure(item.hero,true)) + '</div><div class="wrap">' + facts + (walk ? '<div id="views" style="scroll-margin-top:6rem">'+walk+'</div>' : contents) + body + excerpt + gallery + links + sources + moved +
      '</div></article>' +
      '<section class="wrap section editorial-more"><h2>' + l('More from the journal','更多专题') + '</h2>' +
      storyCards(relatedStories) + '</section>',{description:choose(item.description)});
  }
  await page('/about/',l('About Qiuli Si','关于司秋利'),heading(l('The artist','艺术家'),l('Qiuli Si','司秋利'),l('Contemporary ceramic artist · Born in Beijing, 1968','当代陶瓷艺术家 · 1968 年出生于北京')) + '<section class="wrap feature"><div><p class="deck">' + l('Qiuli Si works where painting and sculpture meet. His large ceramic panels combine raised forms, glaze and the changes that appear during firing. Their scale invites the viewer to move between the full composition and the texture of the surface.', '司秋利的创作结合绘画与雕塑。在大尺度瓷板上，浮雕、釉色与窑火留下的痕迹共同构成画面。观众可以在完整构图与表面肌理之间来回观看。') + '</p><p>' + l('The studio catalogue documents exhibition and working spaces in Songzhuang, Beijing, and Jingdezhen. In September 2026, Shanghai’s Tai Art Museum opened an exhibition of his monumental ceramics curated by Du Xiyun.', '工作室图册记录了位于北京宋庄和景德镇的展陈与工作空间。2026 年 9 月，由杜曦云策划的司秋利巨幅陶瓷作品展在上海泰美术馆开幕。') + '</p><p>' + arrow('/catalogue/artist-biography/',l('Read the studio biography','阅读图册艺术家简介')) + '</p><p>' +
    arrow('/journal/',l('Press and published references','媒体与出版资料')) + '</p><p id="contact">' + inquiryLink() + '</p></div>' +
    '<div><figure class="artist-portrait"><img src="/press/Qiuli-Si-official-portrait-2018.jpeg" width="591" height="1052" alt="' +
    l('Qiuli Si beneath the calligraphic sign for his contemporary ceramic art studio','司秋利站在写有“司秋利·当代陶瓷艺术”的匾额下') + '"><figcaption>' +
    l('Qiuli Si · From the Studio’s invitation of 21 November 2018 · 大地艺术中心','司秋利 · 选自2018年11月21日工作室邀请函 · 大地艺术中心') +
    '</figcaption></figure>' + credit(exhibition) + '</div></section>');
  const inquiryTopics = [
    [l('Artwork and editions','作品与版次'),l('Ask about a work, availability or ceramic editions.','咨询作品、收藏机会或陶瓷版次。')],
    [l('Exhibitions and institutions','展览与机构合作'),l('Discuss exhibitions, loans or institutional collaborations.','洽谈展览、借展或机构合作。')],
    [l('Press and interviews','媒体与访谈'),l('Request an interview, press information or images.','联系采访、媒体资料或图片使用。')],
  ];
  const inquiryFields = [
    ['name',l('Name','姓名'),'text','name'],
    ['email',l('Email','电子邮件'),'email','email'],
    ['catalogue',l('Catalogue ID (optional)','档案编号（选填）'),'text','off'],
  ];
  const inquiryField = ([name,label,type,autocomplete]) => '<label>' + esc(label) +
    '<input name="' + name + '" type="' + type + '" autocomplete="' + autocomplete +
    '" data-mail-label="' + esc(name === 'catalogue' ? l('Catalogue ID','档案编号') : label) + '"' +
    (name === 'catalogue' ? '' : ' required') + '></label>';
  const formTitle = l('Open email draft','起草邮件');
  const trackedInquiry = sandbox ? '' :
    '<section class="salon-inquiry" aria-labelledby="track-title"><p class="kicker">' +
    l('The Collector’s Salon','藏家雅集') + '</p><h2 id="track-title">' +
    l('A private conversation','与工作室私信交流') + '</h2><p>' +
    l('Sign in to ask about works available to you. After you submit, you can follow your receipt and read Studio replies in the Salon.',
      '登录后可就向您开放的作品发起咨询。提交后，您可在藏家雅集中凭回执跟进进度，查看工作室的回复。') +
    '</p><a class="arrow" href="/studio/?entry=collector' + (lang==='zh'?'&amp;lang=zh':'') + '">' +
    l('Track an inquiry in the Salon','进入藏家雅集，提交并跟进咨询') + ' <span aria-hidden="true">↗</span></a></section>';
  const inquiryForm = '<form class="inquiry-form" id="form" action="' + esc(inquiryEmail()) +
    '" method="post" enctype="text/plain" aria-labelledby="form-title" aria-describedby="form-note"><h2 id="form-title">' +
    l('Send an email','邮件咨询') + '</h2>' + inquiryFields.slice(0,2).map(inquiryField).join('') +
    '<label>' + l('Topic','咨询事项') + '<select name="topic" data-mail-label="' + l('Topic','咨询事项') + '">' +
    [l('Artwork','作品'),l('Exhibitions & institutions','展览与机构合作'),l('Press','媒体')].map(topic =>
      '<option>' + esc(topic) + '</option>').join('') + '</select></label>' + inquiryField(inquiryFields[2]) +
    '<label>' + l('Message','留言') + '<textarea name="message" rows="6" required data-mail-label="' + l('Message','留言') +
    '"></textarea></label><p id="form-note" class="muted">' +
    l('Send the draft in your email app. This site saves no copy and issues no tracking number.','请在邮件应用中发送草稿。本网站不保存邮件，也不生成咨询回执。') +
    '</p><button type="submit">' + formTitle + '</button></form>';
  await page(inquiriesPath,l('Inquiries','联系咨询'),
    heading(l('Qiuli Si Studio','司秋利工作室'),l('Inquiries','联系咨询'),
      l('Reach out about artworks, exhibitions, institutional collaborations, or press.','欢迎联系工作室，咨询作品、展览、机构合作或媒体事宜。')) +
    '<section class="wrap section inquiry-layout"><div>' + trackedInquiry + '<div class="inquiry-contact"><p class="kicker">' +
    l('Studio contact','工作室联系人') + '</p><h2>' + esc(studioContact.name) + '</h2><dl>' +
    '<div><dt>' + l('Email','电子邮件') + '</dt><dd><a href="' + esc(inquiryEmail()) + '">' + esc(studioContact.email) +
    '</a></dd></div><div><dt>' + l('Phone','电话') + '</dt><dd><a href="tel:' + esc(studioContact.phone) + '">' +
    esc(studioContact.phoneLabel) + '</a></dd></div></dl></div></div><div>' + inquiryForm + '<div class="inquiry-topics"><h2>' +
    l('What can we help with?','请选择咨询事项') + '</h2><ul>' +
    inquiryTopics.map(([topic,description]) => '<li><a href="' + esc(inquiryEmail(topic)) + '"><span><strong>' +
      esc(topic) + '</strong><span>' + esc(description) + '</span></span><span aria-hidden="true">↗</span></a></li>').join('') +
    '</ul></div></div></section>');
  const notFound = l('Page not found','页面未找到');
  await page('/404/',notFound,heading('404',notFound) + '<nav class="wrap section error-links">' +
    arrow('/works/',l('Works','作品')) + arrow('/journal/',l('Journal','故事与媒体')) +
    arrow(inquiriesPath,l('Inquiries','联系咨询')) + '</nav>',{noindex:true});
}

for (const work of lots) {
  await save('/qr/' + work.id + '.svg', await QRCode.toString(origin + '/w/' + work.id + '/', { type:'svg', margin:4, errorCorrectionLevel:'M' }));
}
await cp(new URL('404/index.html', output), new URL('404.html', output));
await save('/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  [...sitemapPaths].sort().map(path => '  <url><loc>' + esc(origin + path) + '</loc></url>\n').join('') +
  '</urlset>\n');
await save('/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');
console.log('Built ' + pages + ' pages and ' + (lots.length+5) + ' QR images.');
console.log('Supabase published entries loaded: ' + remote.size);
if (!sandbox) await (await import('../scripts/build-staff.mjs')).buildStaff();
