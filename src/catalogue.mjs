export const bilingual = (en, zh) => ({ en, zh });

export const exhibition = {
  id: 'baker-house',
  title: bilingual('Qiuli Si at Baker House', '司秋利 · Baker House'),
  location: 'Ithaca, New York',
  date: bilingual('Planned for January 2027', '计划于 2027 年 1 月展出'),
  description: bilingual(
    'Five works are planned for this presentation in Ithaca. The checklist and visitor details will follow as the installation is finalized.',
    '本次伊萨卡展览计划呈现五件作品。待布展安排确定后，将公布参展清单与参观信息。',
  ),
};

const work = (id, en, zh, year, size, page, options = {}) => ({
  id: 'qs-c-' + id, title: bilingual(en, zh), titleStatus: 'catalogue', year, size, page,
  medium: 'ceramic', ...options,
});

const artwork = (name, options = {}) => ({ image: '/artworks/' + name + '.webp', ...options });

export const series = [
  {
    id: 'wind-and-snow', title: bilingual('Wind and Snow Night Series in Space', '太空中的风花雪夜系列'),
    description: bilingual('The studio catalogue introduces this series through the imagery of weather and the expanse of space.', '工作室图册借风雪与宇宙空间的意象引出这个系列。'),
    page: 15, year: 2018, size: '420 × 210 cm',
    image: '/artworks/wind-and-snow.webp',
    imageAlt: bilingual('A vertical ceramic relief with washes of blue, pink and red', '蓝、粉、红色相间的竖幅陶瓷浮雕'),
  },
  {
    id: 'roaring-waves', title: bilingual('Roaring Waves Series', '狂澜系列'),
    description: bilingual('Recorded in the studio catalogue as a series of ceramic works.', '工作室图册收录的陶瓷作品系列。'),
    page: 16, year: 2019, size: '240 × 120 cm',
    image: '/artworks/roaring-waves.webp',
    imageAlt: bilingual('A vertical ceramic relief with blue and white waves and orange accents', '蓝白浪纹间带橙色点缀的竖幅陶瓷浮雕'),
  },
  {
    id: 'passion-and-power', title: bilingual('Passion and Power Series', '激情与力量系列'),
    description: bilingual('An ink series documented in the studio catalogue.', '工作室图册收录的水墨作品系列。'),
    page: 21, year: 2018, size: '100 × 100 cm', medium: 'ink',
    image: '/artworks/passion-and-power.webp',
  },
];

export const works = [
  work('001', 'Infinite', '无极', 2018, '270 × 530 cm', 7, {
    image: '/artworks/infinite.webp',
    imageAlt: bilingual('Infinite, a wide framed ceramic panel with cobalt blue, red and orange glazes', '《无极》，一件带框的宽幅瓷板作品，釉色以钴蓝、红色和橙色为主'),
    description: bilingual(
      'At more than five metres wide, Infinite asks to be taken in from a distance and then revisited at close range. The studio catalogue describes the work in terms of wonder at the natural world and the expanse of the universe.',
      '《无极》宽逾五米。远观可读整体，走近则能看见瓷板表面的起伏。工作室图册将这件作品与对自然的敬畏及对宇宙的想象联系起来。',
    ),
  }),
  work('002', 'Reincarnation', '轮回', 2019, '230 × 230 cm', 8, { image: '/artworks/reincarnation.webp', imageAlt: bilingual('Reincarnation, a round blue ceramic relief with red and yellow forms', '《轮回》，蓝色圆形陶瓷浮雕，带有红色和黄色形体') }),
  work('003', 'Spirit', '灵', 2022, '237 × 187 cm', 8, { image: '/artworks/spirit.webp', imageAlt: bilingual('Spirit, a ceramic panel with raised red curves over a purple and metallic surface', '《灵》，紫色与金属色肌理上有红色弧形浮雕') }),
  work('004', 'Dragon and Phoenix', '龙凤呈祥', 2018, '120 × 240 cm', 11, {
    image: '/artworks/dragon-and-phoenix.webp',
    imageAlt: bilingual('Gold and orange relief forms spread across a deep blue ceramic panel', '深蓝色瓷板上铺展的金色与橙色浮雕'),
    description: bilingual(
      'Gold and orange relief rises from a deep blue glaze. The studio catalogue records the ceramic panel at 120 × 240 cm and dates it to 2018.',
      '金橙色浮雕从深蓝釉面上隆起。工作室图册记载，这件瓷板作品创作于 2018 年，尺寸为 120 × 240 厘米。',
    ),
  }),
  work('005', 'Colorful', '缤纷', 2018, '400 × 250 cm', 13, { image: '/artworks/colorful.webp', imageAlt: bilingual('Colorful, a vertically oriented ceramic panel with copper tones, cream and blue glaze', '《缤纷》，由铜色、乳白色与蓝色釉面组成的竖幅瓷板') }),
  work('006', 'Heaven and Earth', '天地玄黄', 2017, '100 × 100 cm', 15, artwork('heaven-and-earth', {
    description: bilingual('The catalogue relates heaven and earth to the cycles of yin and yang.', '天地玄黄，阴阳之变，天地之道。'),
  })),
  work('007', 'Kindheartedness', '仁爱', 2019, '380 × 180 cm', 2, artwork('kindheartedness')),
  work('008', 'Stone from Space', '天坑', 2018, '120 × 240 cm', 10, artwork('stone-from-space')),
  work('009', 'Hot Love', '火热的爱情', 2014, '200 × 200 cm', 17, artwork('hot-love', { medium: 'oil' })),
  work('010', 'Buddha Light', '佛光普照', 2017, '136 × 60 cm', 19, artwork('buddha-light', { medium: 'ink' })),
  work('011', 'Jiao', '蛟', 2019, '300 × 150 cm', 9, artwork('jiao')),
  work('012', 'Rong', '容', 2019, '300 × 150 cm', 9, artwork('rong')),
  work('013', null, null, 2023, '141 × 220 cm', 12, artwork('ceramic-2023-large', { titleStatus: 'untitled-in-catalogue' })),
  work('014', null, null, 2023, '56 × 95 cm', 13, artwork('ceramic-2023-upper', { titleStatus: 'untitled-in-catalogue' })),
  work('015', null, null, 2023, '56 × 95 cm', 13, artwork('ceramic-2023-lower', { titleStatus: 'untitled-in-catalogue' })),
  work('016', 'Scenic View of Rivers and Mountains', '江山胜景图', 2022, '870 × 280 cm', 14, artwork('river-and-mountains', {
    artistCredit: bilingual('Qiuli Si and four collaborators, as credited in the studio catalogue', '司秋利与四位合作者，据工作室图册'),
    description: bilingual(
      'The studio catalogue records this monumental panel as a commission from the Jingdezhen government, made by Qiuli Si with four collaborators. It depicts the work installed in the Great Hall of the People.',
      '据工作室图册，司秋利受景德镇政府委托，与四位合作者共同创作巨型瓷板画《江山胜景图》。图册记录了作品在人民大会堂的陈列。',
    ),
  })),
  work('017', 'Heaven and Earth Are Moved', '天地动容', 2017, '100 × 100 cm', 15, artwork('heaven-and-earth-moved', {
    description: bilingual('In the catalogue, the artist connects the feeling of love with the response of heaven and earth.', '爱之情意，天地动容。'),
  })),
  work('018', 'Reinvent Yourself as a Butterfly', '化茧成蝶', 2019, null, 16, artwork('butterfly', {
    description: bilingual('The printed dimensions contain inconsistent units and are available on the source page.', '图册所列尺寸单位不一致，原始标注见对应图册页。'),
  })),
  work('019', 'Respect for Life', '尊重生命', 2014, '200 × 300 cm', 17, artwork('respect-for-life', { medium: 'oil' })),
  work('020', 'Impression', '印像', 2018, '100 × 50 cm', 18, artwork('impression', { medium: 'oil' })),
  work('021', 'Magic Love', '魔恋', 2010, '100 × 80 cm', 18, artwork('magic-love', { medium: 'oil' })),
  work('022', 'Human Origins', '人类起猿', 2017, '136 × 60 cm', 19, artwork('human-origins', { medium: 'ink' })),
  work('023', 'Asking the Way', '问道', 2017, '136 × 68 cm', 20, artwork('asking-the-way', {
    medium: 'ink',
    description: bilingual('The catalogue describes the work as a reflection on the way of nature, expressed between black and white.', '黑白之间，天地有道，道法自然。'),
  })),
  work('024', 'Emei', '峨嵋宝光', 2017, '136 × 60 cm', 20, artwork('emei', { medium: 'ink' })),
  work('025', 'Devil’s Kiss', '魔鬼的吻', 2017, '65 × 65 cm', 21, artwork('devils-kiss', { medium: 'ink' })),
  work('026', 'Space and Time', '时空之象', 2017, '136 × 60 cm', 21, artwork('space-and-time', { medium: 'ink' })),
];

export const exhibitionWorks = Array.from({ length: 5 }, (_, i) => ({
  id: 'qs-w-' + String(i + 1).padStart(4, '0'), title: null, titleStatus: 'pending',
  sequence: i + 1, exhibitionId: exhibition.id, medium: 'ceramic', draft: true,
}));

export const articles = [
  {
    date: '2026-09-17', publisher: 'China News Service', publisherZh: '中国新闻网', type: 'Exhibition coverage', typeZh: '展览报道',
    title: bilingual('Qiuli Si’s monumental ceramics in Shanghai', '司秋利巨幅陶瓷作品在上海展出'),
    description: bilingual('Coverage of the exhibition at Shanghai’s Tai Art Museum, curated by Du Xiyun, and the relationship between scale, firing and surface.', '报道上海泰美术馆展览《丈量之火》，由杜曦云策划，聚焦作品尺度、烧制与表面肌理。'),
    url: 'https://www.chinanews.com.cn/cul/2026/09-17/10698324.shtml',
  },
  {
    date: '2024', publisher: 'The Beverly Arts', publisherZh: 'The Beverly Arts', type: 'Recognition', typeZh: '艺术荣誉',
    title: bilingual('LABA Biennial recognition', 'LABA 双年展相关报道'),
    description: bilingual('The Beverly Arts reports the artist’s 2024 recognition by the LABA Biennial International Art Festival.', 'The Beverly Arts 记录司秋利获得 2024 年 LABA 双年展国际艺术节的相关荣誉。'),
    url: 'https://www.thebeverlyarts.com/post/qiuli-si-named-2024-laba-blue-chip-artist-by-the-laba-biennial-international-art-festival',
  },
  {
    date: '2023-03-17', publisher: 'Sina News', publisherZh: '新浪新闻', type: 'Media coverage', typeZh: '媒体报道',
    title: bilingual('A report on Kindheartedness', '《仁爱》相关报道'),
    description: bilingual('This report includes images of the work and reproductions of documents concerning the Vatican visit. The studio archive records the work under its Chinese catalogue title.', '报道附有作品图及梵蒂冈访问相关文书影像。工作室档案按图册中的中文原名编录该作品。'),
    url: 'https://news.sina.com.cn/sx/2023-03-17/detail-imymenky4610406.shtml',
  },
  {
    date: '2022', publisher: 'Numista', publisherZh: 'Numista 钱币目录', type: 'Numismatic reference', typeZh: '钱币目录',
    title: bilingual('The Anima Mundi commemorative issue', 'Anima Mundi 纪念币资料'),
    description: bilingual('The numismatic catalogue identifies Si’s Anima Mundi as the inspiration for a Vatican City five-euro commemorative issue.', '该钱币目录将司秋利的 Anima Mundi 列为梵蒂冈五欧元纪念币的图案灵感来源。'),
    url: 'https://en.numista.com/346316',
  },
  {
    date: '2018-09-18', publisher: 'Sina Collectibles', publisherZh: '新浪收藏', type: 'Art fair coverage', typeZh: '艺博会报道',
    title: bilingual('Ceramic work at the Beijing Art Expo', '司秋利作品亮相北京艺术博览会'),
    description: bilingual('An early report on Si’s porcelain panels at the 21st Beijing Art Expo and his use of sculptural relief on the ceramic surface.', '记录司秋利在第 21 届北京艺术博览会展出的瓷板作品，以及作品的陶瓷浮雕与塑形手法。'),
    url: 'https://collection.sina.com.cn/cpsc/2018-09-18/doc-ifxeuwwr5704253.shtml',
  },
];
