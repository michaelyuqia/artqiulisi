import { bilingual as t } from './catalogue.mjs';

const source = (name, nameZh, url) => ({ name:t(name,nameZh),url });
const picture = (src, en, zh) => ({ src, caption:t(en,zh) });
const part = (en,zh,bodyEn,bodyZh,image) => ({title:t(en,zh),body:t(bodyEn,bodyZh),image});
const catalogue = (image,en,zh) => picture(image,en+' · Studio catalogue',zh+' · 工作室图册');
const cns = source('China News Service · Wang Ji','中国新闻网 · 王笈','https://www.chinanews.com.cn/cul/2026/09-17/10698324.shtml');
const tai = source('Oui Art · Shanghai exhibition listings','Oui Art · 上海展讯','https://weibo.com/2/detail/5346395604390739');
const labanews = source('The Beverly Arts · Award announcement','The Beverly Arts · 奖项报道','https://www.thebeverlyarts.com/post/qiuli-si-named-2024-laba-blue-chip-artist-by-the-laba-biennial-international-art-festival');
const sinaVatican = source('Sina News · Kindheartedness coverage','新浪新闻 · 《仁爱》报道','https://news.sina.com.cn/sx/2023-03-17/detail-imymenky4610406.shtml');
const numista = source('Numista · 2022 Vatican five-euro issue','Numista · 2022年梵蒂冈五欧元纪念币','https://en.numista.com/346316');
const culture = source('Sina Collectibles · Songzhuang festival programme','新浪收藏 · 宋庄文化艺术节展讯','https://collection.sina.cn/yejie/2019-09-30/detail-iicezzrq9336931.d.html');
const jingdezhen = source('Sohu · 2018 interview','搜狐 · 2018年访谈','https://www.sohu.com/a/275299603_100126774');
const expo = source('Sina Collectibles · Beijing Art Expo report','新浪收藏 · 北京艺术博览会报道','https://collection.sina.com.cn/cpsc/2018-09-18/doc-ifxeuwwr5704253.shtml');

export const stories = [
  {
    id:'shanghai-tai-art-museum', place:'exhibitions', date:'2026-09-16', category:t('Exhibition','展览纪实'),
    title:t('Measuring Fire: Qiuli Si’s monumental ceramics','丈量之火：司秋利的巨幅陶瓷'),
    description:t('At Shanghai’s Tai Art Museum, a survey curated by Du Xiyun followed more than a decade of work with large, high-fired ceramic panels.','由杜曦云策划的上海泰美术馆展览，呈现了司秋利十余年对巨幅高温瓷板的探索。'),
    hero:picture('https://i2.chinanews.com.cn/simg/ypt/2026/260917/ac5b86b1-f1ef-42ba-9dc0-d304d12d262a_zsite.jpg','Installation view at Tai Art Museum, Shanghai. Image supplied by Tai Art Museum to China News Service.','上海泰美术馆《丈量之火》展览现场。泰美术馆供图，中国新闻网刊载。'),
    facts:[
      [t('Venue','展览地点'),t('Tai Art Museum, Shanghai','上海泰美术馆')],
      [t('Curator','策展人'),t('Du Xiyun','杜曦云')],
      [t('Opened','开幕'),t('16 September 2026','2026年9月16日')],
    ],
    sections:[
      part('A room-sized canvas','走进巨幅瓷板',
        'Viewed across the gallery, the panels read as broad fields of colour. Up close, the same surfaces break into ridges, changes in glaze and smaller passages of colour. Du Xiyun organized the exhibition around this shift in distance, making the movement of the viewer part of the experience.',
        '远看，瓷板上的色域和走势构成整体。走近以后，视线才会停在隆起的浮雕、釉色的变化与细碎的色点上。杜曦云以尺度为线索策划展览，让观众的移动成为观看的一部分。'),
      part('What the kiln leaves behind','窑火留下的痕迹',
        'In this practice, firing changes the image. Heat alters the relationship between the relief, the glaze and the ceramic body. The gallery brought together more than a decade of work in which Si brought this material process to the scale of architecture. China News Service reported a panel reaching 8.8 × 2.8 metres.',
        '在司秋利的创作中，烧制也在改变画面。高温让浮雕、釉料与瓷胎发生变化。展览集中呈现了他十余年来将这种材料语言推向建筑尺度的实践。中国新闻网报道，其中巨幅瓷板达8.8 × 2.8米。',
        picture('https://i2.chinanews.com.cn/simg/ypt/2026/260917/47357b3e-3cfe-4334-a87a-7a38fbffe74f_zsite.jpg','A ceramic panel in the Shanghai installation. Photograph by Wang Ji, China News Service.','上海展览现场的一件瓷板作品。中国新闻网记者王笈摄。')),
      part('From the gallery to the catalogue','从现场到作品档案',
        'The studio catalogue takes the same close-looking approach. Its images document how a raised contour or a pool of glaze can change the way a viewer reads a large panel. Explore the series and individual records below for a closer view.',
        '工作室图册提供了另一种近看的方式。随着视线落到局部，凸起的轮廓和釉料形成的色块，会重新组织对整幅瓷板的理解。下方可继续浏览相关系列与单件作品档案。'),
    ],
    links:[['/series/wind-and-snow/',t('Wind and Snow Night Series in Space','太空中的风花雪夜系列')],['/works/qs-c-001/',t('Infinite · work record','无极 · 作品档案')]],
    sources:[cns,tai,source('Half Day Off Ceramics · Exhibition overview','半日闲陶艺 · 展览综述','https://www.halfdayoff-studio.com.tw/tao-yi-news/%E4%B8%8A%E6%B5%B7%E6%B3%B0%E7%BE%8E%E8%A1%93%E9%A4%A8%E5%B1%95%E5%87%BA%E5%8F%B8%E7%A7%8B%E5%88%A9%E5%B7%A8%E5%B9%85%E9%AB%98%E6%BA%AB%E7%93%B7%E6%9D%BF%E7%95%AB%E4%B8%88%E9%87%8F%E4%B9%8B%E7%81%AB%E6%8C%91%E6%88%B0%E6%A5%B5%E9%99%90%E5%B0%BA%E5%BA%A6')],
  },
  {
    id:'laba-biennial-2024', date:'2024-08-14', category:t('Recognition','艺术荣誉'),
    title:t('Qiuli Si receives LABA Biennial recognition','司秋利获LABA双年展艺术荣誉'),
    description:t('The Los Angeles Beverly Arts festival named the ceramic artist a 2024 Blue-Chip Artist at a Beverly Hills ceremony.','洛杉矶比佛利艺术双年展国际艺术节在比佛利山庄举行活动，向陶瓷艺术家司秋利颁发2024年度Blue-Chip Artist荣誉。'),
    hero:picture('https://static.wixstatic.com/media/c11f9d_7fb7e404fe8e46bf88c69925d18ab7f6~mv2.png','Qiuli Si with guests at the Beverly Hills event. John R. Invina / The Beverly Arts.','司秋利与比佛利山庄活动嘉宾。John R. Invina 摄，The Beverly Arts 刊载。'),
    sections:[
      part('The Beverly Hills ceremony','比佛利山庄颁奖现场',
        'The Beverly Arts dates the ceremony to 14 August 2024 at the Beverly Hilton. Its report records an artist talk and a luncheon attended by festival organizers and guests, including festival founder Joey Zhou.',
        '据The Beverly Arts报道，活动于2024年8月14日在比佛利希尔顿酒店举行。报道记录了司秋利的致辞，以及艺术节创办人周正和其他主办方及嘉宾参加的午宴。'),
      part('The practice behind the recognition','荣誉背后的创作',
        'The report places particular emphasis on large-format ceramic work. The studio catalogue offers a way to see that practice up close, from the outline of a panel to the relief across its surface.',
        '报道重点提及大尺幅陶瓷创作。工作室图册则提供了近看的入口，从瓷板的整体轮廓到表面的浮雕细节，都可以逐一浏览。'),
    ],
    links:[['/works/',t('Browse the works archive','浏览作品档案')]],sources:[labanews],
  },
  {
    id:'kindheartedness-vatican-archive', date:'2023-03-17', category:t('From the archive','档案故事'),
    title:t('Kindheartedness in the studio archive','《仁爱》与工作室档案'),
    description:t('A monumental ceramic relief, the artist’s Vatican visit and the papers reproduced in the studio catalogue.','从一件大型陶瓷浮雕出发，重访司秋利的梵蒂冈访问与工作室图册收录的文献。'),
    hero:catalogue('/artworks/kindheartedness.webp','Kindheartedness, 2019','《仁爱》，2019年'),
    sections:[
      part('The catalogue record','图册中的作品',
        'The studio catalogue identifies Kindheartedness as a 2019 ceramic work, measuring 380 × 180 cm. The photograph shows a vertical relief whose warm passages stand out against a deep blue ground.',
        '工作室图册将《仁爱》记录为2019年陶瓷作品，尺寸为380 × 180厘米。图中作品为竖幅浮雕，暖色在深蓝底色上尤为醒目。'),
      part('Photographs and documents','照片与文献',
        'The 2023 Sina News report illustrates the work and reproduces paperwork connected with the Vatican visit. The studio’s digitized archive makes the photographs and documents available individually, with their source-page captions.',
        '新浪新闻2023年的报道刊有作品照片及梵蒂冈访问相关文书。工作室数字档案将相关照片与文献逐项整理，并保留原图册出处。'),
    ],
    links:[['/works/qs-c-007/',t('Kindheartedness · work record','仁爱 · 作品档案')],['/catalogue/vatican-archive/',t('Vatican visit and documents','梵蒂冈访问与文献')]],
    sources:[sinaVatican],
  },
  {
    id:'anima-mundi-coin', date:'2022', category:t('Design and objects','设计与物件'),
    title:t('Anima Mundi and the Vatican’s five-euro issue','Anima Mundi与梵蒂冈五欧元纪念币'),
    description:t('Numismatic sources trace the imagery of a 2022 Vatican commemorative issue to a work by Qiuli Si.','钱币资料将梵蒂冈2022年一枚纪念币的图像灵感追溯至司秋利的作品。'),
    hero:catalogue('/catalogue/details/studio-introduction-02.webp','Medal reproduced in the studio catalogue','工作室图册封面所载纪念章'),
    sections:[
      part('The source of the imagery','图案的灵感来源',
        'Numista and Numismática Visual both identify Qiuli Si’s Anima Mundi as the inspiration for the Vatican City five-euro issue. The design is associated with Laudato Si’ and a theme of harmony in creation.',
        'Numista与Numismática Visual均将司秋利的Anima Mundi列为梵蒂冈五欧元纪念币的图案灵感。相关设计联系到《愿祢受赞颂》所讨论的受造世界及其和谐。'),
      part('Reading the record','查阅图像记录',
        'The studio catalogue reproduces a medal on its cover. For views of the specific five-euro issue and its catalogue specifications, see the linked numismatic record below.',
        '工作室图册封面收录了一枚纪念章图像。五欧元纪念币的双面图像与详细规格可见下方钱币目录。'),
    ],
    links:[['/catalogue/vatican-archive/',t('Explore the studio documents','浏览工作室文献')]],
    sources:[numista,source('Numismática Visual · Issue announcement','Numismática Visual · 发行报道','https://www.numismatica-visual.es/2022/10/emision-sorpresa-de-una-nueva-moneda-euro-de-vaticano/')],
  },
  {
    id:'maryland-cultural-exchange-2020', date:'2020-09', category:t('Cultural exchange','文化交流'),
    title:t('A studio contribution to relief efforts in Maryland','工作室参与马里兰州医疗物资援助'),
    description:t('A community newsletter and the studio archive record a 2020 donation of medical supplies.','社区通讯和工作室档案都记录了2020年的医疗物资捐赠。'),
    hero:catalogue('/catalogue/details/peace-and-medical-donations-03.webp','Photograph from the Maryland donation record','马里兰州捐赠记录照片'),
    sections:[
      part('A collaboration across communities','跨社区协作',
        'The Organization of Chinese American Women’s September 2020 newsletter records the museum’s participation in a medical-supplies donation effort in Maryland alongside community partners. Its issue also includes a short profile of Si and the museum in Songzhuang.',
        '美华妇女会2020年9月通讯记录了司秋利当代陶瓷艺术馆与社区伙伴共同参与马里兰州医疗物资捐赠的情况，同期还刊载了司秋利及宋庄艺术馆的简短介绍。'),
      part('The studio’s photographic record','工作室的影像记录',
        'The studio catalogue brings this episode into its wider record of cultural and charitable activity. Individual photographs and source captions are available in the archive.',
        '工作室图册将这次捐赠编入文化交流和公益活动记录。独立照片及图册图注可在档案页浏览。'),
    ],
    links:[['/catalogue/peace-and-medical-donations/',t('View the photographs','查看档案照片')]],
    sources:[source('Organization of Chinese American Women · September 2020 newsletter','美华妇女会 · 2020年9月通讯','https://www.ocaw-svc.org/docs/ocaw_enewsletter_sep_20.pdf')],
  },
  {
    id:'songzhuang-arts-festival-2019', date:'2019-10-05', category:t('Festival programme','艺术节档案'),
    title:t('Contemporary ceramics at the Songzhuang Arts Festival','宋庄文化艺术节上的当代陶瓷'),
    description:t('The 2019 festival programme listed a Qiuli Si contemporary ceramics exhibition at the artist’s venue in Songzhuang.','2019年宋庄文化艺术节展讯将司秋利当代陶瓷艺术展列入活动安排。'),
    hero:catalogue('/catalogue/details/beijing-museum-09.webp','Aerial view of the Beijing Museum of Contemporary Ceramics','北京当代陶瓷艺术馆鸟瞰'),
    sections:[
      part('A local festival programme','艺术区的展览安排',
        'The published programme gives 5–13 October for the 11th Songzhuang Cultural Arts Festival in Tongzhou, Beijing. It places the ceramics exhibition among presentations at art venues across the district.',
        '公开展讯显示，第十一届宋庄文化艺术节于10月5日至13日在北京通州宋庄举行。司秋利当代陶瓷艺术展与艺术区多家场馆的展览共同列入该届活动安排。'),
      part('The venue in the studio archive','图册里的展馆',
        'The studio catalogue documents the museum grounds, exhibitions rooms and entrance. Those photographs provide context for the venue listed in the festival programme.',
        '工作室图册记录了艺术馆的场地、展厅与入口，为了解展讯所列展馆提供了影像资料。'),
    ],
    links:[['/catalogue/beijing-museum/',t('Explore the Beijing museum archive','浏览北京艺术馆档案')]],
    sources:[culture],
  },
  {
    id:'jingdezhen-ceramics-expo-2018', date:'2018-11-14', category:t('Interview','访谈'),
    title:t('Painting with fire: a 2018 interview from Jingdezhen','以火作画：景德镇的一篇2018年访谈'),
    description:t('At the Jingdezhen International Ceramics Expo, Si reflected on what firing adds to a painted image.','在景德镇国际陶瓷博览会期间，司秋利谈及窑火如何参与绘画创作。'),
    hero:catalogue('/artworks/infinite.webp','Infinite, a large ceramic panel from 2018','《无极》，2018年大尺幅陶瓷作品'),
    sections:[
      part('Ceramics as a painted surface','瓷板作为绘画表面',
        'The interview links Si’s ceramic work to the gestures of ink painting. It also describes the role of high heat in changing colour and texture after the artist has formed and painted the surface.',
        '访谈将司秋利的陶瓷创作与水墨绘画的动作联系起来。艺术家完成塑形与绘制后，高温仍会继续改变色彩和肌理。'),
      part('Scale at the expo','博览会上的尺度',
        'The article describes a large panel shown at the Jingdezhen fair. Infinite, illustrated above, is a separate reference from the studio catalogue and offers an example of Si’s large-format work from the same year.',
        '访谈记载了景德镇陶博会上展出的大幅瓷板。上图《无极》取自工作室图册，作为司秋利同年大尺幅创作的参考。'),
    ],
    links:[['/works/qs-c-001/',t('Read the record for Infinite','查阅《无极》档案')],['/catalogue/jingdezhen-studio/',t('Jingdezhen studio archive','景德镇工作室档案')]],
    sources:[jingdezhen,source('Yidao Academy, via Sohu · On ceramic technique','艺道书院 · 当代陶瓷艺术的创新','https://www.sohu.com/a/257941043_713703')],
  },
  {
    id:'beijing-art-expo-2018', date:'2018-09-18', category:t('Art fair','艺博会'),
    title:t('Ceramic relief at the Beijing Art Expo','北京艺术博览会上的陶瓷浮雕'),
    description:t('A 2018 fair report highlighted Si’s use of porcelain panels as a surface for painting and sculptural relief.','2018年的艺博会报道关注了司秋利如何在瓷板上结合绘画与浮雕。'),
    hero:catalogue('/artworks/dragon-and-phoenix.webp','Dragon and Phoenix, a 2018 studio catalogue reference','《龙凤呈祥》，2018年工作室图册作品'),
    sections:[
      part('Showing porcelain at the fair','艺博会上的瓷板作品',
        'Sina Collectibles reported on Si’s presentation at the 21st Beijing Art Expo, held at the China International Exhibition Center. Its account describes work built up with ceramic slurry, an approach that gives the painted surface added volume.',
        '新浪收藏报道了司秋利在中国国际展览中心举办的第21届北京艺术博览会上的作品。报道提到，他用陶瓷料浆在瓷板上堆叠塑形，为画面增加体积。'),
      part('Looking closely at relief','细看堆雕与釉色',
        'The studio catalogue supplies a close view of other works from the period. In Dragon and Phoenix, the gold-toned ridges are visible against a cobalt field. The image is a catalogue reference for the technique described in the fair report.',
        '工作室图册提供了同期其他作品的近看视角。《龙凤呈祥》的金橙色浮雕在钴蓝釉面上清晰可见，可作为理解报道所述工艺的图册参考。'),
    ],
    links:[['/works/qs-c-004/',t('Dragon and Phoenix · work record','龙凤呈祥 · 作品档案')]],
    sources:[expo],
  },
];
