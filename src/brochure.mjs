import pages from './brochure-pages.json' with { type: 'json' };
import { bilingual as t } from './catalogue.mjs';

const titles = [
  t('Cover and studio introduction','封面与工作室简介'),
  t('Kindheartedness','仁爱'),
  t('Artist biography','艺术家简介'),
  t('Vatican visit and documents','梵蒂冈访问与文献'),
  t('Beijing Museum of Contemporary Ceramics','北京当代陶瓷艺术馆'),
  t('Jingdezhen Ceramic Art Studio','景德镇陶瓷艺术工作室'),
  t('Infinite','无极'),
  t('Spirit and Reincarnation','灵与轮回'),
  t('Jiao and Rong','蛟与容'),
  t('Stone from Space','天坑'),
  t('Dragon and Phoenix','龙凤呈祥'),
  t('Ceramic work, 2023','2023 年陶瓷作品'),
  t('Ceramics from 2023 and Colorful','2023 年陶瓷作品与缤纷'),
  t('Scenic View of Rivers and Mountains','江山胜景图'),
  t('Wind and Snow and two ceramic works','太空中的风花雪夜、天地玄黄与天地动容'),
  t('Roaring Waves and Butterfly','狂澜系列与化茧成蝶'),
  t('Oil paintings: Hot Love and Respect for Life','油画 · 火热的爱情与尊重生命'),
  t('Oil paintings: Impression and Magic Love','油画 · 印像与魔恋'),
  t('Ink paintings: Human Origins and Buddha Light','水墨 · 人类起猿与佛光普照'),
  t('Ink paintings: Asking the Way and Emei','水墨 · 问道与峨嵋宝光'),
  t('Passion and Power and two ink paintings','激情与力量系列及水墨作品'),
  t('World Peace and Friendship Forest','世界和平友谊林'),
  t('First Action for Peace event','第一届为和平付诸行动'),
  t('Second Action for Peace event','第二届为和平付诸行动'),
  t('Third Action for Peace event','第三届为和平付诸行动'),
  t('Fourth Action for Peace event','第四届为和平付诸行动'),
  t('Selected past activities','历届活动剪影'),
  t('Peace initiatives and medical donations','和平活动与医疗物资捐赠'),
];

export const spreads = pages.map(item => {
  const slug = 'page-' + String(item.number).padStart(2,'0');
  return { ...item, slug, title: titles[item.number - 1], image: '/catalogue/' + slug + '.webp' };
});

export const catalogueSections = [
  { title:t('Artist and studios','艺术家与工作室'), from:1, to:6, cover:3 },
  { title:t('Ceramics','当代陶瓷'), from:7, to:16, cover:11 },
  { title:t('Oil and ink paintings','油画与水墨'), from:17, to:21, cover:19 },
  { title:t('Peace and cultural exchange','和平与文化交流'), from:22, to:28, cover:22 },
];

export const subjectGroups = [
  { title:t('Artist and archives','艺术家与档案'), subjects:['artist-biography','studio-introduction','vatican-archive'] },
  { title:t('Museum and studio','艺术馆与工作室'), subjects:['beijing-museum','jingdezhen-studio'] },
  { title:t('Peace and cultural exchange','和平与文化交流'), subjects:['friendship-forest','action-for-peace-1','action-for-peace-2','action-for-peace-3','action-for-peace-4','past-cultural-events','peace-and-medical-donations'] },
];
