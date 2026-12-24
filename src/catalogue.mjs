export const bilingual = (en, zh) => ({ en, zh });

export const exhibition = {
  id: 'baker-house',
  title: bilingual('Qiuli Si at Baker House, Cornell University', '司秋利陶瓷作品展｜康奈尔大学贝克之家（Baker House）'),
  location: bilingual('Baker House, Cornell University, Ithaca, New York', '美国纽约州伊萨卡市，康奈尔大学贝克之家'),
  date: bilingual('Planned for January 2027', '计划于 2027 年 1 月展出'),
  description: bilingual(
    'The studio is preparing five large-scale original ceramic works by Qiuli Si for an outdoor exhibition at Baker House. Visiting hours and directions will follow once installation plans are final.',
    '工作室计划在贝克之家户外展出司秋利的五件大型陶瓷原作。布展方案确定后，将公布参观时间和路线。',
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
    description: bilingual('Blue and white sweep up the tall panel on page 16 of the studio catalogue. In a WeChat essay, Qiuli Si draws a connection between ink painting and ceramics, moving from a view of the whole work to a sequence of close-ups. The essay uses the English title Roar Series and gives a size of 147 × 215 cm. The catalogue image shown here is listed at 240 × 120 cm.', '工作室图册第16页的竖幅瓷板上，蓝白浪纹向上翻涌。司秋利在公众号文章《司秋利当代陶瓷艺术》中，从水墨与陶瓷的关系谈起，先呈现《狂澜系列》全貌，再用一组局部照片引人细看。文中英文题名为 Roar Series，标注尺寸为147 × 215厘米。本页所示作品沿用图册记录的240 × 120厘米。'),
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
  work('008', 'Stone from Space', '天坑', 2018, '120 × 240 cm', 10, artwork('tiankeng-panel', { gallery: ['/artworks/tiankeng-frame.webp'] })),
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
