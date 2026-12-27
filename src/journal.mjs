import { bilingual as t } from './catalogue.mjs';

const source = (name, nameZh, url, headline, language) => ({ name:t(name,nameZh),url,headline,language });
const annotated = (reference,en,zh) => ({ ...reference,note:t(en,zh) });
const picture = (src, en, zh) => ({ src, caption:t(en,zh) });
const part = (en,zh,bodyEn,bodyZh,image) => ({title:t(en,zh),body:t(bodyEn,bodyZh),image});
const catalogue = (image,en,zh) => picture(image,en+' · Studio catalogue',zh+' · 工作室图册');
const nirvana = (id,en,zh) => picture('/press/nirvana-rebirth-2023/'+id+'.jpg',en+' · Qiuli Si, WeChat',zh+' · 图源：司秋利微信公众号');
const shanghai = (file,en,zh) => {
  const [month,day] = file.split('-');
  return picture('/press/shanghai-2026/'+file+'.jpg',
    en+' · Qiuli Si on WeChat, '+day+(month==='09'?' September':' December')+' 2026',
    zh+' · 图源：司秋利微信公众号，2026年'+Number(month)+'月'+day+'日');
};
const notice = annotated(source('TAM · Exhibition announcement, 10 September 2026','TAM 展讯 · 2026年9月10日',null,'TAM 展览丨《丈量之火——司秋利的巨幅陶瓷》将于泰美术馆开展！','zh-Hans'),'Curatorial essay by Du Xiyun and the illustrated entry for Youjing, preserved in the Qiuli Si WeChat archive.','司秋利微信公众号存档，收录杜曦云策展文章及《幽静》图版。');
const winter = (id,en,zh) => {
  const day = Number(id.slice(0,2));
  return picture('/press/winter-2018/'+id+'.jpg',en+' · Qiuli Si on WeChat, '+day+(day===3?' January 2019':' December 2018'),zh+' · 司秋利微信公众号，'+(day===3?'2019年1月':'2018年12月')+day+'日');
};
const cns = source('China News Service · Wang Ji','中国新闻网 · 王笈','https://www.chinanews.com.cn/cul/2026/09-17/10698324.shtml','司秋利巨幅陶瓷作品在上海展出','zh-Hans');
const tai = source('Oui Art · Shanghai exhibition listings','Oui Art · 上海展讯','https://weibo.com/2/detail/5346395604390739');
const labanews = source('The Beverly Arts · Award announcement','The Beverly Arts · 奖项报道','https://www.thebeverlyarts.com/post/qiuli-si-named-2024-laba-blue-chip-artist-by-the-laba-biennial-international-art-festival','Qiuli Si Named 2024 LABA Blue-Chip Artist by the LABA Biennial International Art Festival','en');
const sinaVatican = source('Sina News · Xin Shixian','新浪新闻 · 新视线','https://news.sina.com.cn/sx/2023-03-17/detail-imymenky4610406.shtml','当代陶瓷艺术家司秋利的陶瓷艺术作品《仁爱》被梵蒂冈博物馆收藏','zh-Hans');
const numista = source('Numista · 2022 Vatican five-euro issue','Numista · 2022年梵蒂冈五欧元纪念币','https://en.numista.com/346316');
const coinAnnouncement = source('Numismática Visual · Issue announcement','Numismática Visual · 发行报道','https://www.numismatica-visual.es/2022/10/emision-sorpresa-de-una-nueva-moneda-euro-de-vaticano/','Emisión sorpresa de una nueva moneda euro de Vaticano','es');
const culture = source('Sina Collectibles · Songzhuang festival programme','新浪收藏 · 宋庄文化艺术节展讯','https://collection.sina.cn/yejie/2019-09-30/detail-iicezzrq9336931.d.html','为国庆献礼：艺术之光十一届中国宋庄艺术节将举行','zh-Hans');
const jingdezhen = source('Huayu Fashion Commentary, via Sohu','华娱时尚点评 · 搜狐','https://www.sohu.com/a/275299603_100126774','陶瓷世界的诗人 ——访著名瓷板画艺术家司秋利','zh-Hans');
const expo = source('Sina Collectibles · Beijing Art Expo report','新浪收藏 · 北京艺术博览会报道','https://collection.sina.com.cn/cpsc/2018-09-18/doc-ifxeuwwr5704253.shtml','当代陶瓷艺术创始人司秋利作品北京艺博会引发关注','zh-Hans');
const sinaVaticanImage = (file,en,zh) => picture('https://n.sinaimg.cn/spider20230317/'+file+'.png',
  en+' · Xin Shixian, via Sina News',zh+' · 新视线，新浪新闻刊载');
const coinImage = (file,en,zh) => picture('https://www.numismatica-visual.es/wp-content/uploads/2022/10/'+file+'.jpg',
  en+' · Numismática Visual',zh+' · Numismática Visual');

const labaImage = (file,en,zh) => picture('https://static.wixstatic.com/media/c11f9d_'+file,
  en+' · John R. Invina / The Beverly Arts',zh+' · John R. Invina 摄，The Beverly Arts 刊载');

export const bakerHouseAnnouncement = {
  url:'https://www.instagram.com/reel/Dgs069PI1dO/',
  title:t('Qiuli Si at Baker House, Cornell University','司秋利陶瓷作品展｜康奈尔大学贝克之家（Baker House）'),
  description:t(
    'Richard Baker introduces a proposal to bring five large ceramic works by Qiuli Si outdoors at Baker House in Ithaca, New York. The exhibition dates have yet to be confirmed.',
    '理查德·贝克在视频中介绍了最初的展览构想，计划将司秋利的五件大型陶瓷原作带到纽约州伊萨卡市康奈尔大学贝克之家的户外空间。具体展期以正式公告为准。',
  ),
  caption:t(
    'Baker House shared this proposal on Instagram.',
    '贝克之家在 Instagram 上分享了这项展览计划。',
  ),
};

const sailing = (id,en,zh) => picture('/press/selected-2019/2019-01-07X'+id+'.jpg',en+' · Qiuli Si, WeChat, 7 January 2019',zh+' · 图源：司秋利微信公众号，2019年1月7日');
const eternity = (id,en,zh) => picture('/press/selected-2019/2019-04-11X'+id+(id<71?'.png':'.jpg'),en+' · Qiuli Si, WeChat, 11 April 2019',zh+' · 图源：司秋利微信公众号，2019年4月11日');

const mountains = (id,en,zh) => picture('/press/selected-2019/2019-04-12X'+id+'.png',en+' · Qiuli Si, WeChat, 12 April 2019',zh+' · 图源：司秋利微信公众号，2019年4月12日');
const tiankeng = (id,en,zh) => picture('/press/selected-2019/2019-04-20X'+id+'.jpg',en+' · Qiuli Si, WeChat, 20 April 2019',zh+' · 图源：司秋利微信公众号，2019年4月20日');
const passion = (id,en,zh) => picture('/press/selected-2019/2019-05-25X'+id+'.jpg',en+' · Qiuli Si, WeChat, 25 May 2019',zh+' · 图源：司秋利微信公众号，2019年5月25日');
const wuji = (id,en,zh) => picture('/press/selected-2019/2019-05-27X'+id+'.jpg',en+' · Qiuli Si, WeChat, 27 May 2019',zh+' · 图源：司秋利微信公众号，2019年5月27日');
const feastJune = (id,en,zh) => picture('/press/selected-2019/2019-06-05X'+id+'.jpg',en+' · Qiuli Si, WeChat, 5 June 2019',zh+' · 图源：司秋利微信公众号，2019年6月5日');
const wingJune = (id,en,zh) => picture('/press/selected-2019/2019-06-07X'+id+'.jpg',en+' · Qiuli Si, WeChat, 7 June 2019',zh+' · 图源：司秋利微信公众号，2019年6月7日');
const junePlate = (day,id,en,zh,creditDay=day) => picture(
  '/press/selected-2019/2019-06-'+day+'X'+id+(day===13 && [81,109].includes(id)?'.png':'.jpg'),
  en+' · Qiuli Si, WeChat, '+creditDay+' June 2019',zh+' · 图源：司秋利微信公众号，2019年6月'+creditDay+'日');
const dragonJune = (id,en,zh) => junePlate(13,id,en,zh);
const flightJune = (id,en,zh) => junePlate(16,id,en,zh);
// Both source PDFs contain the identical team photograph.
const expoJune = day => junePlate(13,109,'Archive photograph. The team at the Jingdezhen Porcelain Expo, reproduced in both June portfolios.','资料照片，景德镇瓷博会团队合影。6月13日与16日两篇图文均收录此照。',day);
const fortunePlate = (id,en,zh) => junePlate(22,id,en,zh);
const lovePlate = (id,en,zh) => picture(
  '/press/selected-2019/2019-10-19X'+id+([55,130].includes(id)?'.png':'.jpg'),
  en+' · Qiuli Si, WeChat, 19 October 2019',zh+' · 图源：司秋利微信公众号，2019年10月19日');
// The November and January posts reproduce the October Expo photograph pixel for pixel.
const expoTeam = '/press/selected-2019/2019-10-19X130.png';
const novemberPlate = (id,en,zh) => picture(
  id===88 ? expoTeam : '/press/selected-2019/2019-11-09X'+id+(id===48?'.jpg':'.png'),
  en+' · Qiuli Si, WeChat, 9 November 2019',zh+' · 图源：司秋利微信公众号，2019年11月9日');
const soulPlate = (id,en,zh) => picture(
  id===77 ? expoTeam : '/press/selected-2019/2020-01-07X'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 7 January 2020',zh+' · 图源：司秋利微信公众号，2020年1月7日');
const snowPlate = (id,en,zh) => picture(
  id===79 ? expoTeam : '/press/archive-2020-2023/2020-01-09X'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 9 January 2020',zh+' · 图源：司秋利微信公众号，2020年1月9日');
const decPlate = (id,en,zh) => {
  const day=Number(id.slice(0,2));
  const ext=day===11 && Number(id.slice(3))>=75 ? 'jpg' : 'png';
  return picture('/press/portfolio-2018/'+id+'.'+ext,en+' · Qiuli Si, WeChat, '+day+' December 2018',zh+' · 司秋利微信公众号，2018年12月'+day+'日');
};
const viewpoint = (n,en,zh) => picture('/press/gallery-views/view-'+n+'.jpg',
  en+' · Studio archive, 3 December 2026',zh+' · 工作室影像档案，2026年12月3日');
const decemberView = (id,en,zh) => {
  const day = id.startsWith('c') ? 23 : 21;
  const ext = id.startsWith('b') || id==='aX66' ? 'png' : 'jpg';
  return picture('/press/december-2018/'+id+'.'+ext,en+' · Qiuli Si, WeChat, '+day+' December 2018',zh+' · 司秋利微信公众号，2018年12月'+day+'日');
};
const januaryDetail = (id,en,zh) => picture('/press/portfolios-2019/aX'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 5 January 2019',zh+' · 司秋利微信公众号，2019年1月5日');
const marchView = (id,en,zh) => picture('/press/portfolios-2019/bX'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 8 March 2019',zh+' · 司秋利微信公众号，2019年3月8日');
const pairedView = (original,id,turned=false) => ({ ...original,
  alternate:marchView(id,turned?'See the same detail turned in the March edition':'Open the March edition of this detail',
    turned?'查看三月原图中的另一朝向':'查看三月刊出的同一局部') });
const blueRings = (id,en,zh) => picture('/press/spring-2019/aX'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 13 March 2019',zh+' · 司秋利微信公众号，2019年3月13日');
const wavesMay = (id,en,zh) => picture('/press/spring-2019/bX'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 18 May 2019',zh+' · 司秋利微信公众号，2019年5月18日');
const roarMay = (id,en,zh) => picture('/press/kuanglan-2019/0522-'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 22 May 2019',zh+' · 司秋利微信公众号，2019年5月22日');
const roarAugust = (id,en,zh) => picture('/press/kuanglan-2019/0822-'+id+(id===70?'.jpg':'.png'),
  en+' · Qiuli Si, WeChat, 22 August 2019',zh+' · 司秋利微信公众号，2019年8月22日');
const roarSeptember = (id,en,zh) => picture('/press/kuanglan-2019/0924-'+id+'.jpg',
  en+' · Qiuli Si, WeChat, 24 September 2019',zh+' · 司秋利微信公众号，2019年9月24日');
export const stories = [
  {
    id:'youjing-shanghai-jiahe-2026', date:'2026-12-17', category:t('Auction diary · Shanghai','拍卖纪事 · 上海'),
    title:t('Youjing, from Tai Art Museum to Shanghai Jiahe','《幽静》从泰美术馆走向上海嘉禾夜场'),
    description:t('In September, visitors to Shanghai’s Tai Art Museum could walk the length of Qiuli Si’s blue ceramic relief. Three months later, the same work appeared in the auction catalogue as Lot 0732.','9月，在上海泰美术馆，观众可以沿着《幽静》横向舒展的蓝色缓步走过。三个月后，这件作品出现在上海嘉禾的拍卖图录里，编号0732。'),
    hero:picture('/press/jiahe-2026.webp','The auction room at Shanghai Jiahe’s 2026 autumn sale. Photograph courtesy of Qiuli Si Studio.','上海嘉禾2026秋季艺术品拍卖会现场。图片由司秋利工作室提供。'),
    facts:[
      [t('Work','作品'),t('Youjing (幽静), 2022','《幽静》，2022年')],
      [t('Medium','材质'),t('Ceramic and mixed media','陶瓷、综合材料')],
      [t('Dimensions','尺寸'),t('190 × 280 cm','190 × 280 厘米')],
      [t('Lot','拍品编号'),t('0732','0732')]
    ],
    sections:[
      part('From the museum to the saleroom','从泰美术馆到嘉禾夜场',
        'The entry for Lot 0732 tells a short exhibition history. Qiuli Si made Youjing in 2022, combining ceramic with other materials. On 16 September 2026, Measuring Fire opened in Shanghai with the work on view. On 17 December, Shanghai Jiahe presented it in Jiahe Times, the evening sale devoted to 20th-century and contemporary art.',
        '翻开上海嘉禾图录，第0732号拍品的展览记录把人带回三个月前。司秋利于2022年以陶瓷和综合材料创作《幽静》。2026年9月16日，作品随「丈量之火」在上海泰美术馆展出。12月17日，《幽静》亮相上海嘉禾「Jiahe Times」二十世纪及当代艺术夜场。',
        shanghai('12-18-room','The audience faces the rostrum at Shanghai Jiahe.','上海嘉禾秋拍现场。')),
      part('A bench, a rug and a span of blue','长凳、红毯与一片蓝',
        'A wooden bench offers a useful measure of Youjing. In the installation photograph published the day after the sale, the eye travels along the seat and then follows the much longer sweep of blue above it. Smaller works on either side draw attention to the irregular edge of the ceramic. At its widest, the panel spans 2.8 metres.',
        '拍卖次日刊出的陈列照里，红毯上摆着一张木凳。目光沿凳面横移，再抬头看《幽静》，那片蓝色向两边舒展，远远超出凳子的两端。左右的小幅作品衬出瓷板参差的轮廓。整件作品横跨2.8米。',
        shanghai('12-18-installation','Youjing, flanked by smaller works.','《幽静》与两侧的小幅作品。')),
      part('The ochre at the centre','蓝紫之间的一抹赭黄',
        'From across the room, blue and violet run into one another along the uneven outline of the ceramic panel. Closer up, the eye settles on a patch of ochre at the centre. Fine lines thread between raised dots. A passage that looked like a wash of colour from a few steps away begins to read as relief.',
        '隔着几步看，蓝与紫沿着瓷板不规则的边缘洇开。走近一些，视线会落在画面中央的黄褐色上。细线穿过一颗颗凸起的圆点，远看连成一片的色泽，在眼前有了高低。',
        shanghai('09-10-youjing','Qiuli Si, Youjing (幽静), 2022, 190 × 280 cm. Plate from the Tai Art Museum announcement.','司秋利《幽静》，2022年，190 × 280厘米。泰美术馆展讯图版。'))
    ],
    links:[['/exhibitions/shanghai-tai-art-museum/',t('Measuring Fire at Tai Art Museum','回看泰美术馆「丈量之火」展览')]],
    sources:[source('Artron · Lot 0732','雅昌拍卖图录 · 第0732号拍品','https://auction.artron.net/paimai-art5271870732?platform=tulu&os=android','司秋利 2022年作 幽静','zh-Hans'),
      annotated(source('Qiuli Si · WeChat, 18 December 2026','司秋利微信公众号 · 2026年12月18日',null,'落槌！司秋利当代陶瓷艺术作品《幽静》于上海嘉禾2026秋拍一锤定音','zh-Hans'),'Saleroom and installation photographs, with dimensions of the work.','拍卖现场、作品陈列照及尺寸。'),notice,
      source('Shanghai Jiahe · Evening sale on Artron','上海嘉禾 · 雅昌夜场图录','https://auction.artron.net/special_detail/PZ2101056'),cns]
  },
  {
    id:'gallery-sightlines',date:'2026-12-03',category:t('Gallery walk · Four viewpoints','展厅漫步 · 四个视点'),
    title:t('Between the panels','瓷板之间'),
    description:t('Stand beside the red relief and look down the aisle. Move a little to the right and a blue panel comes into view. Four photographs trace how one work leads the eye to the next.','站在红色浮雕旁，沿通道望去。视线稍向右移，另一幅蓝色竖板便露了出来。跟着四张现场照片，看看作品之间怎样彼此引路。'),
    hero:viewpoint(1,'01 · Across the aisle, a yellow diagonal beyond the red relief.','01 · 隔着通道，红色浮雕的远处是一道斜向的黄。'),
    viewpoints:['aisle','edge','turn','opening'],
    sections:[
      part('Along the frame','沿着框边',
        'Keep the red folds on your left. Their frame now hides most of the blue around them. The rows of tiles lead towards a long band of colour at the far end of the room. Halfway there, a second frame comes into sight, its base casting a dark line across the floor.',
        '把红色褶皱留在左手边。换个角度，厚实的外框挡住了大片蓝色。地砖的接缝向里延伸，尽头是一道横向的彩带。目光行至半途，另一座展架显露出来，底座在地面投下一线暗影。',
        viewpoint(2,'02 · The side of the first frame and the tiled passage.','02 · 第一座展架的侧面与铺砖通道。')),
      part('Around the corner','转过展架',
        'The tall blue panel fills the left side of this view. A much narrower gap on the right reveals a red line looping down a pale surface. Notice the two outlines. One follows the straight edge of its frame. The other swells and narrows with each bend.',
        '蓝色竖板占据视野左侧。右侧的窄隙里，一道红线沿着浅色表面盘旋而下。两件作品的外缘尤其耐看，一边顺着画框笔直落下，一边随着转折时宽时窄。',
        viewpoint(3,'03 · Blue panel in the foreground, looping red form beyond.','03 · 近处的蓝色竖板与远处回旋的红色。')),
      part('The opening widens','视野打开',
        'Find the same red curve again. With more of the back wall visible, a second irregular outline appears beside it. The space between the two foreground frames now holds a small exhibition of its own.',
        '再找一找刚才那道红色曲线。后墙露出更多，旁边又出现一件轮廓不规则的作品。透过前方两座展架之间的空隙望去，恰好框出一场小展览。',
        viewpoint(4,'04 · A wider view towards the curtained wall.','04 · 从两座展架之间望向帷幕。'))
    ],
    links:[['/journal/two-blue-panels-2018/',t('Look closer at relief in the 2018 portfolio','近看2018年图志里的浮雕细节')]],
    sources:[annotated(source('Studio photographic archive','工作室摄影档案',null,'Gallery views · 展厅现场','en'),'Four photographs dated 3 December 2026. The sequence follows sightlines through the room.','四张照片拍摄于2026年12月3日，依展厅中的视线变化编排。')]
  },
  {
    id:'shanghai-tai-art-museum', place:'exhibitions', date:'2026-09-16', category:t('Exhibition','展览纪实'),
    title:t('Measuring Fire: Qiuli Si’s monumental ceramics','丈量之火：司秋利的巨幅陶瓷'),
    description:t('How do you take in a ceramic painting seven metres tall? At Tai Art Museum in Shanghai, a staircase offered one answer. Curator Du Xiyun brought together more than a decade of Qiuli Si’s experiments with porcelain and fire.','一幅七米高的瓷板画，怎样才能看清它的细部？在上海泰美术馆，一段楼梯给出了答案。策展人杜曦云以尺度为线索，串起司秋利十余年来对瓷与火的探索。'),
    hero:picture('https://i2.chinanews.com.cn/simg/ypt/2026/260917/ac5b86b1-f1ef-42ba-9dc0-d304d12d262a_zsite.jpg','Installation view at Tai Art Museum, Shanghai. Image supplied by Tai Art Museum to China News Service.','上海泰美术馆《丈量之火》展览现场。泰美术馆供图，中国新闻网刊载。'),
    facts:[
      [t('Venue','展览地点'),t('Tai Art Museum, Shanghai','上海泰美术馆')],
      [t('Curator','策展人'),t('Du Xiyun','杜曦云')],
      [t('Opened','开幕'),t('16 September 2026','2026年9月16日')],
    ],
    sections:[
      part('The moment the exhibition opened','开幕那一刻',
        'In the opening photograph, eight people stand across a stage, each reaching back towards the exhibition title. The characters stretch almost the full width of the group. Behind them, red and blue sweep past the lettering. Qiuli Si’s account published the photograph on 19 September 2026, three days after the opening. The accompanying report looks back over more than ten years of work on the panels.',
        '开幕照里，八个人在台上一字排开，各自伸手触向身后的展览题字。红与蓝从字间穿过，「丈量之火」四个字几乎横跨整排人。9月16日开幕后第三天，司秋利在微信公众号发表《丈量之火｜司秋利巨幅陶瓷艺术展上海泰美术馆启幕》，刊出这张照片，也提到这批巨幅瓷板背后十余年的创作。',
        shanghai('09-19-opening','Opening of Measuring Fire, Tai Art Museum, 16 September 2026.','2026年9月16日，「丈量之火」开幕现场。')),
      part('Seven metres above the stairs','沿楼梯读《沧游》',
        'From the foot of the stairs, Cangyou seems to continue below the floor. A faint reflection picks up the blue at the lower edge of the work. Follow the panel upwards and the staircase becomes a ruler, each step marking off a fraction of its seven metres. A visitor climbing the stairs can look straight into passages of colour that were overhead a moment earlier.',
        '从楼梯下望去，《沧游》仿佛还在向地面以下延伸。深色地面映出了瓷板下缘的一抹蓝。视线向上，一级级台阶恰好成了量尺。沿楼梯缓步上行，方才还要仰头才能看见的色块，渐渐来到眼前。',
        shanghai('09-19-cangyou','Qiuli Si, Cangyou (沧游), 2023, 700 × 260 cm.','司秋利《沧游》，2023年，700 × 260厘米。')),
      part('A motorcycle for scale','以摩托车为参照',
        'Elsewhere a motorcycle stands beneath a framed ceramic work from 2018. Its wheels give the eye a familiar unit of measurement. In the exhibition announcement, curator Du Xiyun writes about the distance between a gesture in the studio and the mark that emerges from the kiln. Here a viewer can trace that mark across a surface five metres high.',
        '另一幅展厅照片里，一辆摩托车停在带框的《太空中的风花雪月》下方。看看车轮，再看上方的瓷板，五米的高度便有了实感。杜曦云在展览预告的策展文章中谈到，艺术家落笔的动作，经过窑火，如何化为釉面的痕迹。在这里，观众可以仰头追随这道笔势。',
        shanghai('09-19-space','Qiuli Si, Taikong zhong de Feng Hua Xue Yue (太空中的风花雪月), 2018, 500 × 265 cm.','司秋利《太空中的风花雪月》，2018年，500 × 265厘米。')),
      part('A painting you walk beside','沿着一幅画行走',
        'Viewed across the gallery, the panels read as broad fields of colour. Up close, the same surfaces break into ridges, changes in glaze and smaller passages of colour. Du Xiyun organized the exhibition around this shift in distance, making the movement of the viewer part of the experience.',
        '远看，瓷板上的色域和走势构成整体。走近以后，视线才会停在隆起的浮雕、釉色的变化与细碎的色点上。杜曦云以尺度为线索策划展览，让观众的移动成为观看的一部分。',
        shanghai('09-19-shengteng','Qiuli Si, Shengteng (升腾), 270 × 130 cm. Red streaks cross the blue surface.','司秋利《升腾》，270 × 130厘米。红色线迹穿过蓝色釉面。')),
      part('Weight and scale in the gallery','展厅中的重量与尺度',
        'In Wang Ji’s report for China News Service, curator Du Xiyun contrasted the ease of resizing digital images with the physical presence of a ceramic panel. He emphasized its weight and the irreversibility of firing, alongside the chance effects that make individual surfaces difficult to reproduce.',
        '在中国新闻网记者王笈的报道中，策展人杜曦云将屏幕图像的随意缩放与瓷板的实体感相对照。他谈到作品的重量、烧制的不可逆，以及窑变带来的偶然效果，这些都使作品表面难以被原样复制。'),
      part('What the kiln leaves behind','窑火留下的痕迹',
        'In this practice, firing changes the image. Heat alters the relationship between the relief, the glaze and the ceramic body. The report describes temperature, firing time, shrinkage and cracking as contributors to the finished surface. China News Service reported a panel reaching 8.8 × 2.8 metres.',
        '在司秋利的创作中，烧制也在改变画面。高温让浮雕、釉料与瓷胎发生变化。报道介绍了温度、烧制时长、收缩与裂隙如何共同塑造最终的表面。中国新闻网报道，其中巨幅瓷板达8.8 × 2.8米。',
        picture('https://i2.chinanews.com.cn/simg/ypt/2026/260917/47357b3e-3cfe-4334-a87a-7a38fbffe74f_zsite.jpg','A ceramic panel in the Shanghai installation. Photograph by Wang Ji, China News Service.','上海展览现场的一件瓷板作品。中国新闻网记者王笈摄。')),
      part('From the gallery to the catalogue','从现场到作品档案',
        'A photograph can perform a trick that a gallery cannot. Turn to page seven of the studio catalogue and a whole painting and a detail sit side by side. The next two images show how this change of scale works in Infinite. They come from the catalogue, separate from the photographs of the Shanghai installation.',
        '图册第7页把整幅瓷画与一处细节并排放在一起。在展厅里，要看到这两种景象，得来回走上几步。接下来这组《无极》的图版取自工作室图册，供读者对照观看，与前面的上海展览现场照片分列。'),
      part("Five metres of colour, a single ridge of glaze",
        "从五米长卷到一道釉脊",
        "Across the 5.3 metres of Infinite, cobalt sweeps past patches of orange. Choose one of those interruptions and hold its shape in mind as you turn to the detail.",
        "在横跨5.3米的《无极》上，一片钴蓝被几处橙色截断。选定其中一处，记住它的形状，再看下一张局部。",
        catalogue("/artworks/infinite.webp","Infinite, 2018, 270 × 530 cm. Catalogue comparison, page 7.","《无极》，2018年，270 × 530厘米。图册第7页，供对照观看。")),
      part("Where the light catches",
        "光落在何处",
        "In the close view, follow the edge of the glaze. A line has a lit side and a shaded side. The photograph holds that light still. In a gallery, walking past the relief changes which edges catch the light. This small act of looking gives a physical measure to Du Xiyun’s question about what a screen can convey.",
        "看局部时，沿着釉色的边缘走一遍。一条线有了迎光的一面和背光的一面。照片把光定在一处，在展厅里，人沿着浮雕走，亮起来的边缘也随之改变。杜曦云谈到的屏幕与现场的差别，在这一步之间就能体会。",
        catalogue("/catalogue/details/infinite-detail-01.webp","Infinite, glaze and relief. Detail paired with the full work on page 7.","《无极》釉色与浮雕局部，与全图同载于第7页。")),
      part("The edge of the work",
        "作品的边界",
        "Another pair in the studio archive shows Stone from Space (天坑) alone and in its frame. At 120 × 240 cm, the ceramic has a two-to-one span. The frame introduces a second boundary. Compare the space between those edges with the space around the panels in the museum photographs above. These catalogue comparisons are separate from the installation record.",
        "工作室另为《天坑》保留了瓷板和带框两种视图。瓷板尺寸为120 × 240厘米，长边是短边的两倍。画框在瓷板之外又划出一道边界。可以把两者间的留白与上方展厅照片中的墙面空间对照来看。《天坑》与《无极》在此作为图册对照，参展情况以现场文献为准。",
        catalogue("/artworks/tiankeng-frame.webp","Stone from Space (天坑), 2018, framed view. Dimensions refer to the ceramic.","《天坑》，2018年，带框视图。尺寸指瓷板本身。")),
    ],
    gallery:[shanghai('09-19-gallery','A change of scale in the galleries at Tai Art Museum.','上海泰美术馆展厅中的小幅作品。')],
    links:[['/works/qs-c-008/',t('Stone from Space · compare both views','《天坑》· 对照两种视图')],['/journal/youjing-shanghai-jiahe-2026/',t('Youjing · from Tai Art Museum to Shanghai Jiahe','《幽静》· 从泰美术馆到上海嘉禾')],['/series/wind-and-snow/',t('Wind and Snow Night Series in Space','太空中的风花雪夜系列')],['/works/qs-c-001/',t('Infinite · work record','无极 · 作品档案')]],
    sources:[
      annotated(cns,'Wang Ji’s opening report covers the panels’ scale and Du Xiyun’s account of viewing them in person.','王笈的开幕报道介绍瓷板尺度及杜曦云对现场观看的解读。'),
      annotated(source('China News Service · Reprint on Sohu','中国新闻网 · 搜狐转载','https://www.sohu.com/a/1077373416_123753'),'A second place to read the same report in Chinese and see its two installation photographs.','可阅读同一报道的中文转载及两张展览照片。'),
      notice,
      annotated(source('Qiuli Si · WeChat, 19 September 2026','司秋利微信公众号 · 2026年9月19日',null,'丈量之火｜司秋利巨幅陶瓷艺术展上海泰美术馆启幕','zh-Hans'),'Opening and installation photographs with captions for three large ceramics.','开幕与布展现场照片，附三件巨幅陶瓷作品图注。'),
      annotated(tai,'A listing for the exhibition at Tai Art Museum.','上海泰美术馆本次展览的展讯。'),
      annotated(source('Half Day Off Ceramics · Exhibition overview','半日闲陶艺 · 展览综述','https://www.halfdayoff-studio.com.tw/tao-yi-news/%E4%B8%8A%E6%B5%B7%E6%B3%B0%E7%BE%8E%E8%A1%93%E9%A4%A8%E5%B1%95%E5%87%BA%E5%8F%B8%E7%A7%8B%E5%88%A9%E5%B7%A8%E5%B9%85%E9%AB%98%E6%BA%AB%E7%93%B7%E6%9D%BF%E7%95%AB%E4%B8%88%E9%87%8F%E4%B9%8B%E7%81%AB%E6%8C%91%E6%88%B0%E6%A5%B5%E9%99%90%E5%B0%BA%E5%BA%A6'),'A ceramics studio’s overview focusing on the challenges of large-format porcelain.','陶艺工作室对展览及巨幅瓷板工艺难点的综述。'),
    ],
  },
  {
    id:'laba-biennial-2024', date:'2024-08-14', category:t('Recognition','艺术荣誉'),
    title:t('Qiuli Si receives LABA’s 2024 Blue-Chip Artist Award','司秋利获颁 LABA 2024 年度 Blue-Chip Artist 奖'),
    description:t('At the Beverly Hilton, Qiuli Si showed guests the work behind the award. Among the photographs on display was a record of his visit to the Vatican.','在比佛利希尔顿酒店的颁奖午宴上，司秋利向来宾介绍了自己的陶瓷创作。现场展板上，还有他到访梵蒂冈的影像。'),
    hero:labaImage('7fb7e404fe8e46bf88c69925d18ab7f6~mv2.png','Qiuli Si with hosts and guests at The Beverly Hilton','司秋利与主办方及嘉宾在比佛利希尔顿酒店合影'),
    facts:[
      [t('Award','奖项'),t('2024 LABA Blue-Chip Artist','2024年度LABA Blue-Chip Artist')],
      [t('Venue','地点'),t('The Beverly Hilton, Beverly Hills','比佛利山庄比佛利希尔顿酒店')],
      [t('Ceremony','颁奖日期'),t('14 August 2024','2024年8月14日')],
    ],
    gallery:[
      labaImage('4d8526845bb947169a8a3e85abf78e70~mv2.jpg','Festival co-chair Karen Cantrell addresses the room','艺术节联合主席Karen Cantrell在现场发言'),
      labaImage('7e0b9110eb6542349059ef6893c2644e~mv2.png','Festival founder Joey Zhou speaks about Si’s work','艺术节创办人周正介绍司秋利的创作'),
      labaImage('db62fb4e2eaf4121a3cc2e72c7cb827e~mv2.jpg','Joey Zhou, musician Chris Mann and Qiuli Si','周正、音乐人Chris Mann与司秋利'),
      labaImage('6388397f71634c268ec855895ee68a35~mv2.png','Si with Douglas Ivanovich, Harrison Engle, Issa Ababseh, Chris Gialanella and Todd Williamson','司秋利与Douglas Ivanovich、Harrison Engle、Issa Ababseh、Chris Gialanella及Todd Williamson'),
      labaImage('c3e8f3b216044a6d88fd88741cbfb2e9~mv2.png','Si with members of the festival organizing committee','司秋利与艺术节组委会成员合影'),
    ],
    sections:[
      part('The award ceremony','颁奖现场',
        'On 14 August 2024, the Los Angeles Beverly Arts Biennial International Art Festival honoured Qiuli Si at Circa 55, the rooftop restaurant at the Beverly Hilton. Festival co-chair Karen Cantrell, LABA chairman Todd Williamson and founder Joey Zhou hosted the luncheon. According to The Beverly Arts, more than 20 festival judges voted to approve the award.',
        '据 The Beverly Arts 报道，2024年8月14日，洛杉矶比佛利艺术双年展国际艺术节在比佛利希尔顿酒店顶楼的 Circa 55 餐厅举行午宴，向司秋利颁发年度 Blue-Chip Artist 奖。午宴由艺术节联合主席 Karen Cantrell、LABA 主席 Todd Williamson 和创办人周正主持。报道记载，20余位评委投票通过了这一奖项。',
        labaImage('85f111242ba546cba96a9eb86c997942~mv2.png','Qiuli Si presents his work to the luncheon guests','司秋利向午宴嘉宾展示作品')),
      part('From Jingdezhen to the Vatican','从景德镇到梵蒂冈',
        'One measurement in the award announcement puts the technical challenge in perspective. A panel 8.7 metres long and 2.8 metres wide was just 16 millimetres thick. The festival traced Si’s research with a team of ceramic specialists back to 2015, then followed his work to Jingdezhen in 2018 and on to the Vatican. The work called Benevolence in the announcement appears in the studio catalogue as Kindheartedness (仁爱).',
        '颁奖报道中有一组数字，足以让人想见制作的难度。一块长8.7米、宽2.8米的瓷板，厚度只有16毫米。报道从司秋利与陶瓷专家团队2015年开始的研究写起，继而提到2018年的景德镇瓷博会和《仁爱》入藏梵蒂冈的经历。报道将《仁爱》译作 Benevolence，工作室图册采用的英文名为 Kindheartedness。',
        labaImage('cb1bc958f20f448792f281a5464f521f~mv2.png','A display at the luncheon showing Si’s Vatican visit and artwork','午宴现场展板上的梵蒂冈访问及作品图像')),
      part('The luncheon in photographs','摄影师镜头里的午宴',
        'John R. Invina photographed Si presenting his work and the hosts addressing the room. Among the guests were filmmaker Harrison Engle, curator Issa Ababseh and singer Chris Mann. The Beverly Arts credits Monica Matulich of PR Hollywood with the original release.',
        '摄影师 John R. Invina 记录了司秋利展示作品和主持人致辞的场景。在场来宾包括电影人 Harrison Engle、策展人 Issa Ababseh 和歌手 Chris Mann。The Beverly Arts 注明，原新闻稿由 PR Hollywood 的 Monica Matulich 撰写。'),
    ],
    links:[['/journal/kindheartedness-vatican-archive/',t('Kindheartedness and the Vatican Museums','《仁爱》与梵蒂冈博物馆')],['/journal/jingdezhen-ceramics-expo-2018/',t('The Jingdezhen interview','景德镇访谈')]],
    sources:[annotated(labanews,'The award announcement includes the hosts and guests, a profile of the artist and eight photographs by John R. Invina.','获奖报道介绍了主办方、到场嘉宾及艺术家的创作，并刊有John R. Invina拍摄的八张照片。')],
  },
  {
    id:'kindheartedness-vatican-archive', date:'2023-03-17', category:t('From the archive','档案故事'),
    title:t('Kindheartedness and the Vatican Museums collection','《仁爱》与梵蒂冈博物馆收藏'),
    description:t('A collection certificate, a letter of thanks and photographs of a signing in Italy tell different parts of the story of Kindheartedness. A 2023 report in Sina News dates the relief’s entry into the Vatican Museums to 2019.','一张收藏证书、一封感谢信，以及几幅在意大利签署文件的照片，串起《仁爱》的入藏经过。据新浪新闻2023年刊载的报道，梵蒂冈博物馆于2019年收藏了这件陶瓷浮雕。'),
    hero:sinaVaticanImage('679/w633h846/20230317/993e-16e9dcbce599b26e70c71898e23396e0','Kindheartedness, 380 × 180 cm, as pictured in the original article','新浪原文所载《仁爱》，380 × 180 厘米'),
    excerpt:{language:'zh-Hans',text:'作品《仁爱》希望传达的元素理念是将人们团结起来、带来和平',translation:'The report describes unity and peace as the work’s central idea.'},
    gallery:[
      sinaVaticanImage('365/w699h466/20230317/3374-ddf732a4efc5998d7904b68bb301d9ba','The artist’s 2022 visit to sign collection paperwork','2022年赴梵蒂冈签署收藏文件'),
      sinaVaticanImage('408/w715h493/20230317/544c-05a04a4cd5e3ae533902c2f941025854','Collection certificate reproduced in the report','报道所刊收藏证书'),
      sinaVaticanImage('690/w612h878/20230317/d66a-189f94ea52a92fd74536d7c1603b62ad','Letter of thanks reproduced in the report','报道所刊感谢信'),
      sinaVaticanImage('654/w622h832/20230317/48a6-3a14089ba76d68ad03b008c79dcab02c','Si’s interview with Vatican media in the Sistine Chapel','司秋利在西斯廷教堂接受梵蒂冈媒体采访'),
      sinaVaticanImage('418/w696h522/20230317/c542-cd2eaa5a318630c66435c10604c15c67','Qiuli Si signs collection paperwork in Italy','司秋利在意大利签署收藏文件'),
      sinaVaticanImage('419/w695h524/20230317/157f-af19f3d748d5e1f46dce34de2e693b73','Signing with the Vatican Museums delegation, as described in the report','报道称，司秋利与梵蒂冈博物馆代表共同签署文件'),
      sinaVaticanImage('664/w633h831/20230317/ecd1-96e8f61832fecdaed7ab93d0499712b9','The 2022 commemorative issue illustrated in the report','报道所刊2022年纪念币图像'),
      sinaVaticanImage('418/w697h521/20230317/28cf-6a2c13a8f0a6ac6dc45008698b746cb2','Qiuli Si with Paolo Nicolini, as identified by the report','报道标注为司秋利与Paolo Nicolini的合影'),
      sinaVaticanImage('422/w698h524/20230317/feb7-98bf2b5f724d945e9191d2d390850ad7','Qiuli Si with the founder of EDI, as identified by the report','报道标注为司秋利与EDI创办人的合影'),
    ],
    sections:[
      part('The collection and the Vatican visit','入藏与梵蒂冈之行',
        'Three years separate two events in the account published by Sina News on 17 March 2023. Xin Shixian dates the acquisition to 2019. The photographs of Qiuli Si signing the paperwork in Italy belong to his visit in 2022. Another photograph shows him speaking to Vatican media in the Sistine Chapel.',
        '新浪新闻于2023年3月17日刊载的新视线报道中，有两个相隔三年的时刻。报道记载，《仁爱》于2019年入藏。照片里司秋利在意大利签署相关文件，则是2022年到访时的情景。另一张照片记录了他在西斯廷教堂接受梵蒂冈媒体采访的现场。'),
      part('The catalogue record','图册中的作品',
        'The studio catalogue identifies Kindheartedness as a 2019 ceramic work, measuring 380 × 180 cm. The photograph shows a vertical relief whose warm passages stand out against a deep blue ground.',
        '工作室图册将《仁爱》记录为2019年陶瓷作品，尺寸为380 × 180厘米。图中作品为竖幅浮雕，暖色在深蓝底色上尤为醒目。'),
      part('The work’s theme','作品主题',
        'The report describes the relief as an appeal to solidarity and peace through compassion. It situates the work within Si’s effort to bring sculpted forms, painted colour and ceramic surface texture together on a single panel.',
        '报道将这件浮雕的主题概括为用仁爱促进团结与和平，也将作品放在司秋利探索瓷板语言的背景下，介绍他如何在同一块瓷板上结合立体塑形、绘画色彩与陶瓷肌理。'),
      part('From painting to large-scale ceramics','从绘画到巨幅陶瓷',
        'The profile follows Si from painting in Beijing to the ceramics team he formed in 2015. It describes a process of building up the surface and painting across it. The team’s experiments included a panel 8.7 metres long, 2.8 metres wide and 16 millimetres thick.',
        '报道从司秋利在北京的绘画经历写到他在2015年组建的陶瓷研究团队。塑形、堆雕、绘画，几种手法在同一块瓷板上展开。团队的试验中，有一块瓷板长8.7米、宽2.8米，厚度为16毫米。'),
    ],
    links:[['/journal/love-2019/',t('Compare the October portfolio titled Love','对照10月题为《爱》的图文')],['/journal/anima-mundi-coin/',t('The coin record and the title Anima Mundi','纪念币资料中的 Anima Mundi')],['/works/qs-c-007/',t('Kindheartedness · work record','仁爱 · 作品档案')],['/catalogue/vatican-archive/',t('Vatican visit and documents','梵蒂冈访问与文献')]],
    sources:[annotated(sinaVatican,'The report covers the 2019 collection, the 2022 visit and the documents and photographs reproduced on this page.','原文报道2019年作品入藏、2022年的访问，以及本页所载相关文献与照片。')],
  },
  {
    id:'nirvana-rebirth-2023', date:'2023-02-28', category:t('Looking closely · Ceramics','作品细读 · 陶瓷'),
    title:t('Nirvana Rebirth, in five photographs','五幅影像中的《涅槃重生》'),
    description:t('A thin line at the edge of the blue casts a shadow. In five photographs of one ceramic relief, Qiuli Si takes us from that small clue to the burst of red at its centre.','蓝色边缘的一道细线，竟能投下阴影。从这一线暗影到画心迸发的红色，五张照片带我们走近司秋利的陶瓷浮雕《涅槃重生》。'),
    hero:nirvana(88,'Qiuli Si, Nirvana Rebirth. The widest of the five photographs','司秋利《涅槃重生》，五幅照片中取景最广的一幅'),
    sections:[
      part('At the edge of the blue','从蓝色边缘看起',
        'The sequence Qiuli Si published on 28 February 2023 opens away from the red. Here, at the left of the composition, blue gathers in small pools against a field of ivory. A fine dark line curves across it, almost as lightly as a stroke of ink. Only the narrow shadow along its edge gives away its height.',
        '司秋利在2023年2月28日发布的这组照片，第一幅避开了最醒目的红色。画面左侧，蓝色在象牙白的底子上聚成一个个小小的水洼。一道深色弧线轻如墨痕，贴着边缘的一线阴影，才让人看出它高出瓷面的分量。',
        nirvana(54,'Left detail. A fine arc above scattered pools of blue','左侧局部，细弧下方散落着点点蓝色')),
      part('A line casts a shadow','有了阴影的线条',
        'In the next photograph, a dark ridge enters from the lower left, rises sharply and turns back on itself. The blue beyond it breaks into islands. Look along the crest and a glint of light picks out each turn, tracing a second, much finer line.',
        '第二幅中，一道深色的棱从左下方伸入，忽然隆起，又向回弯折。远处的蓝色碎成岛屿。顺着棱脊看，亮光在每一个转折处闪现，勾出另一条细得多的线。',
        nirvana(82,'A raised contour against blue and white','蓝白之间，一道折起的轮廓')),
      part('The weight of red','红色的重量',
        'At the centre, red resolves into a mass of separate flecks. Some catch the light, others recede into the deep folds between them. The eye can read the whole passage as a single upward rush, yet the close view makes it possible to linger over each small projection.',
        '到了中心，远看连成一片的红，近看却是密密的颗粒。有的迎光发亮，有的隐入深深的褶皱。那股向上迸发的力量，在近距离的凝视中，落到了每一处细小的凸起上。',
        nirvana(83,'Central detail. Red projections and dark recesses','中心局部，红色凸起与深暗的凹处')),
      part('Returning to the whole','再看全貌',
        'On the threshold between red and blue, a few bright fragments seem to have broken free. In the wider photograph that closes the original sequence, those same specks draw the eye outwards from the dense centre. One way to read the title is to follow that movement, from a tightly gathered form into open space.',
        '红与蓝交接的地方，几粒鲜亮的红仿佛刚刚挣脱出来。原文收尾的那幅照片把视野拉开，正是这些红点，把目光从密实的中心带向四周。从凝聚到舒展，或许也是读《涅槃重生》这个题目的一条路径。',
        nirvana(87,'Scattered red and yellow flecks beside a dark ridge','深色棱线旁散落的红点与黄点')),
    ],
    sources:[annotated(source('Qiuli Si · WeChat archive','司秋利 · 微信公众号存档',null,'司秋利当代陶瓷艺术《涅槃重生》','zh-Hans'),
      'The date records publication. The five photographs show one work. The archived PDF preserves only a still from the 1 minute 40 second video.','日期为原文发布日期。五幅照片均为同一件作品。存档中仅保留了时长1分40秒的视频封面。')],
  },
  {
    id:'anima-mundi-coin', date:'2022', category:t('Design and objects','设计与物件'),
    title:t('Anima Mundi on a Vatican five-euro coin','一枚梵蒂冈五欧元纪念币上的 Anima Mundi'),
    description:t('At just 32 millimetres across, a silver coin carries the words ANIMA MUNDI. What connects this small object to the work of a ceramic artist in Beijing?','直径仅32毫米的银币上，刻着 ANIMA MUNDI。这枚小小的纪念币，与北京陶瓷艺术家司秋利的作品有怎样的联系？'),
    hero:coinImage('va5','Reverse of the 2022 Vatican five-euro coin','2022年梵蒂冈五欧元纪念币背面'),
    gallery:[coinImage('va52','Obverse showing the coat of arms of Pope Francis','纪念币正面的教宗方济各纹章')],
    sections:[
      part('The name on the reverse','币背上的题名',
        'Vatican City issued the coin in 2022, seven years after Pope Francis published Laudato Si’, his letter on care for the natural world. Numista and Numismática Visual trace the design to a work by Qiuli Si that both call Anima Mundi. The name appears on the reverse alongside the opening words of the Canticle of the Creatures.',
        '2022年，教宗方济各发表关怀自然环境的通谕《愿祢受赞颂》七周年之际，梵蒂冈发行了这枚纪念币。Numista 与 Numismática Visual 均将设计灵感追溯到司秋利的一件作品，题名为 Anima Mundi。币背除了这行字，还刻有《受造物颂歌》的开篇词句。'),
      part('The designer and the engraver','设计者与雕刻师',
        'Turn the coin over and a circular band frames the papal coat of arms. Numista credits Loredana Pancotto with the design and Annalisa Masini with the engraving. The catalogue records 4,300 proof coins, each struck in 18 grams of sterling silver.',
        '翻到正面，一圈环带围住教宗纹章。据 Numista 目录记载，纪念币由 Loredana Pancotto 设计，Annalisa Masini 雕刻，以925银铸造，每枚重18克，精制币发行量为4,300枚。'),
    ],
    links:[['/journal/kindheartedness-vatican-archive/',t('The collection record for Kindheartedness','《仁爱》的入藏记录')],['/catalogue/vatican-archive/',t('Explore the studio documents','浏览工作室文献')]],
    sources:[
      annotated(coinAnnouncement,'Spanish-language announcement with the release schedule, design and images of both faces.','西班牙语发行报道，含发行时间、设计说明及正反面图像。'),
      annotated(sinaVatican,'Sina links the coin to Kindheartedness. The numismatic sources use Anima Mundi. The relationship between these titles remains unconfirmed.','新浪刊文将纪念币与《仁爱》联系起来。钱币资料使用 Anima Mundi，两种题名之间的关系尚待核实。'),
      annotated(numista,'Catalogue record with the coin’s metal, size, weight, inscriptions and mintage.','钱币目录条目，记载材质、尺寸、重量、铭文及发行量。'),
    ],
  },
  {
    id:'rivers-and-mountains-2023',date:'2023-02-18',category:t('Selected works · Porcelain painting','单件与组作 · 瓷板画'),
    title:t('Scenic View of Rivers and Mountains, from ridge to riverbank','《江山胜景图》：8.7米瓷板上的山河'),
    description:t('A small red sun hangs above a green ridge. Down to the right, a waterfall slips between two cliffs. The distance between them is easier to judge once a figure steps into the picture.','一轮红日悬在青绿的山脊上方，右下方一道瀑布从两崖之间落下。两处相隔多远？看过画前站着人的那张照片，心里才有了尺度。'),
    hero:picture('/press/archive-2020-2023/2023-02-18X74.png','Scenic View of Rivers and Mountains (江山胜景图), 2022. A partial view of the porcelain panel as published by Qiuli Si on WeChat, 18 February 2023.','《江山胜景图》，2022年，瓷板画。原图所见为画面局部。图源：司秋利微信公众号，2023年2月18日。'),
    sections:[
      part('Reading from the water’s edge','从水边看起',
        'At the lower edge of the landscape, dark trees lean over a reach of blue water. Beyond them the banks begin to dissolve in mist. Follow the pale gaps between the mountains and the eye travels back into the picture, ridge by ridge, until it reaches the sun.',
        '画面下沿，几株浓墨般的树探向一片蓝色水面。隔水望去，对岸渐渐隐入雾中。循着山间一段段浅色的空隙，目光越过重重山脊，一直走到那轮红日下。'),
      part('A change of scale','站到画前',
        'The studio catalogue takes us several steps back. A person stands at the foot of the frame in the Great Hall of the People in Beijing. The landscape spans 8.7 metres and stands 2.8 metres high. The studio’s February account adds a measurement that neither photograph can show from the front. The porcelain is 16 millimetres thick.',
        '翻到工作室图册里的陈列照，视线往后退了几步。北京人民大会堂里，画框前站着一个人。画面横跨8.7米，高2.8米。2月的图文还记下一个从正面看不到的尺寸：瓷板厚16毫米。',
        catalogue('/artworks/river-and-mountains.webp','Scenic View of Rivers and Mountains, installation in the Great Hall of the People, Beijing. 870 × 280 cm. Catalogue page 14.','《江山胜景图》在北京人民大会堂的陈列现场，870 × 280厘米。图册第14页。')),
      part('The Jingdezhen commission','来自景德镇的委托',
        'The studio records that the Jingdezhen government commissioned the work in 2022 for the 20th National Congress of the Communist Party of China. Its account credits Qiuli Si working with four collaborators. A report on a July 2023 visit by a Jingdezhen delegation places the painting in the Great Hall by name.',
        '据工作室记载，2022年司秋利受景德镇政府委托，与四位合作者共同创作这幅瓷板画，献礼党的二十大。2023年7月，景德镇代表团赴京的报道也提到人民大会堂内陈列的《江山胜景图》。')
    ],
    links:[['/works/qs-c-016/',t('View the work record and scale diagram','查看作品档案与尺寸示意图')],['/catalogue/page-14/',t('Open the studio catalogue at page 14','翻阅工作室图册第14页')]],
    sources:[
      annotated(source('Qiuli Si · WeChat · 18 February 2023','司秋利微信公众号 · 2023年2月18日',null,'2022年受景德镇政府委托配合四位老师创作的巨型瓷板画《江山胜景图》','zh-Hans'),
        'The studio gives the commission, collaboration and dimensions, including thickness. It does not name the four collaborators.','委托、合作及尺寸（含厚度）依工作室图文，原文未列出四位合作者的姓名。'),
      annotated(source('Dongnan Yanhai Xiaoxitong on Sohu · 19 July 2023','东南沿海消息通 · 搜狐 · 2023年7月19日','https://www.sohu.com/a/704290330_121106994','胡雪梅率队赴国家部委有关单位拜访对接','zh-Hans'),
        'The account identifies the panel on display in the Great Hall. It gives no list of artists.','报道记述人民大会堂内陈列的同名瓷板画，未列作者名单。')
    ]
  },
  {
    id:'snow-2020',date:'2020-01-09',category:t('Museum grounds · Photo essay','艺术馆园景 · 影像随笔'),
    title:t('Snow on the grounds of the ceramics museum','《雪》：陶瓷艺术馆的冬日'),
    description:t('From across the lake, the first thing to catch the eye is a bright line of silver. In five winter photographs from Qiuli Si’s studio, snow brings the outlines of outdoor sculptures into focus.','隔湖望去，最先映入眼帘的是一道银亮的曲线。司秋利工作室的五张冬日照片里，一场雪勾出了园中雕塑的轮廓。'),
    hero:snowPlate(56,'Snow (雪). The museum façade and a reflective sculpture seen across the snow.','《雪》，隔着雪地望向艺术馆立面与泛着银光的雕塑。'),
    sections:[
      part('Two lines across the white','雪地里的两道线',
        'In the opening photograph a trail of footprints leads towards the building. Turn to the next picture and the sky has gone grey. A loose line of birds stretches across the white, framed by two slender stems close to the camera.',
        '第一张照片里，一行脚印朝着远处的建筑延伸。翻到下一张，天空已是一片灰白。镜头前垂下两根细枝，枝条之间，一群鸟在雪地里疏疏地排成一行。',
        snowPlate(58,'Birds below the tree line, seen between two stems.','隔着两根细枝看林前的鸟群。')),
      part('Where the snow settles','雪落在哪里',
        'Snow gathers along the back of a red camel, softening the outlines of its two humps against the sky. In another photograph, a thin cap of white picks out the fingers of a monumental hand. The studio’s winter note invokes 瑞雪丰年, the hope that a good snowfall promises a plentiful harvest.',
        '一匹红色骆驼背上落满了雪，两座驼峰的弧线几乎融进天色。再看另一张，薄雪却把一只巨手的手指一根根勾了出来。工作室在随图短文里写下“瑞雪丰年”，借这场雪寄托对丰收的期盼。',
        snowPlate(63,'A red camel sculpture under fresh snow.','新雪覆盖着红色骆驼雕塑。')),
      part('From the reeds to the treetops','从芦苇到树梢',
        'By the water, small clumps of snow bend the heads of the reeds. From above, the trees surrounding the lake draw a nearly continuous ring. The same sweep of shoreline is easy to recognise in the green of the museum catalogue’s aerial view.',
        '水边的芦苇被一小团一小团的雪压弯了穗头。从空中俯瞰，湖边的树连成一道近乎完整的圆环。翻看艺术馆图册里的航拍照，在一片浓绿中，仍能认出这道弧形的湖岸。',
        snowPlate(64,'Reeds along the water’s edge.','水边的芦苇。'))
    ],
    gallery:[
      snowPlate(68,'A hand holding a tool, with bare trees behind it.','手握工具的雕塑与身后落尽叶子的树木。'),
      snowPlate(73,'The lake from above. A still preserved in the WeChat player. No footage is available in the archive.','俯瞰湖面。微信视频封面静帧，存档未保留动态影像。'),
      snowPlate(79,'Jingdezhen Porcelain Expo team photograph appended to the post, taken separately from the winter views.','原文另附的景德镇瓷博会团队合影，与园中雪景分列。')
    ],
    links:[['/catalogue/beijing-museum/',t('Compare the grounds in the museum catalogue','对照图册中的北京艺术馆园景')],['/journal/songzhuang-arts-festival-2019/',t('The museum at the Songzhuang Arts Festival','宋庄文化艺术节中的艺术馆')]],
    sources:[annotated(source('Qiuli Si · WeChat · 9 January 2020','司秋利微信公众号 · 2020年1月9日',null,'司秋利当代陶瓷艺术《雪》','zh-Hans'),
      'Snow is the title of the photographic sequence. The façade and lake match the Beijing museum catalogue. The post gives no titles, materials or artists for the outdoor sculptures.','《雪》为图文题名。建筑立面与湖岸形态可与北京艺术馆图册对照。原文未注明户外雕塑的题名、材质或作者。')]
  },
  {
    id:'maryland-cultural-exchange-2020', date:'2020-09', category:t('Cultural exchange','文化交流'),
    title:t('How 100,000 masks reached Maryland','十万只口罩如何送抵马里兰'),
    description:t('In March 2020, Qiuli Si and artist and educator Karina Hou began looking for protective supplies. Four months later, community leaders handed over 100,000 KN95 masks and 3,000 bottles of hand sanitiser.','2020年3月，司秋利与艺术家、教育工作者 Karina Hou 开始寻找防护物资。四个月后，社区代表交接了10万只KN95口罩和3,000瓶免洗消毒液。'),
    hero:catalogue('/catalogue/details/peace-and-medical-donations-03.webp','Photograph from the Maryland donation record','马里兰州捐赠记录照片'),
    sections:[
      part('From factory searches to the July handover','从寻找货源到七月交接',
        'Finding a factory was only the beginning. In his July report for NextShark, Ryan General describes the difficulty of arranging production, transport and certification. Si and Hou worked with Olivia Zhang and Tony Jia to gather supplies. On 10 July, community leaders presented the masks to the state of Maryland and Montgomery County for frontline health workers.',
        '找到生产厂家只是第一步。Ryan General 在 NextShark 7月的报道中写到，生产、运输和认证各有难处。司秋利和 Karina Hou 与 Olivia Zhang、Tony Jia 一同筹措物资。7月10日，社区代表向马里兰州和蒙哥马利县交接了这批供一线医护人员使用的口罩。'),
      part('The studio’s photographic record','工作室的影像记录',
        'The September newsletter of the Organization of Chinese American Women lists Si’s museum among the participating institutions. The studio kept a photographic record of the handover alongside its other community projects. The catalogue preserves the individual photographs with their original captions.',
        '美华妇女会9月的通讯将司秋利当代陶瓷艺术馆列为参与机构之一。工作室把交接现场的影像与历次公益活动一同收入图册，保留了每张照片和原有图注。'),
    ],
    links:[['/catalogue/peace-and-medical-donations/',t('View the photographs','查看档案照片')]],
    sources:[annotated(source('NextShark · Ryan General','NextShark · Ryan General','https://nextshark.com/chinese-american-community-aryland-ppe-donation','Chinese American Community Provides 100,000 Face Masks in One of Maryland’s Largest Donations','en'),
      'Ryan General’s reporting names the community partners and reproduces the governor’s statement about the donation.','Ryan General的报道列出参与社团，并刊载马里兰州州长办公室对捐赠的声明。')],
  },
  {
    id:'songzhuang-arts-festival-2019', date:'2019-10-05', category:t('Festival programme','艺术节档案'),
    title:t('Contemporary ceramics at the Songzhuang Arts Festival','宋庄文化艺术节上的当代陶瓷'),
    description:t('For nine days in October 2019, fourteen institutions across Songzhuang shared a festival programme. One stop was Qiuli Si’s ceramics museum in Beijing’s Tongzhou district.','2019年10月，宋庄的14家艺术机构共同参与了一场为期九天的艺术节。在北京通州，司秋利当代陶瓷艺术馆也是其中一站。'),
    hero:catalogue('/catalogue/details/beijing-museum-09.webp','Aerial view of the Beijing Museum of Contemporary Ceramics','北京当代陶瓷艺术馆鸟瞰'),
    gallery:[picture('https://k.sinaimg.cn/n/collect/transform/492/w550h742/20190930/80be-ifffquq2932810.jpg/w700d1q75cms.jpg?by=cms_fixed_width','Poster for the 2019 Songzhuang Cultural Arts Festival · Sina Collectibles','2019年宋庄文化艺术节海报 · 新浪收藏')],
    sections:[
      part('A local festival programme','艺术区的展览安排',
        'A visitor to Songzhuang between 5 and 13 October could move from exhibitions of ink painting to documentary displays and a survey of local artists. The programme for the eleventh festival, published by Sina Collectibles, placed Si’s exhibition of contemporary ceramics at his own museum. Together the venues took up a question about the role of art in society.',
        '10月5日至13日，在宋庄可以从水墨展走到文献展，再去看本地艺术家的作品。据新浪收藏刊载的第十一届宋庄文化艺术节展讯，司秋利当代陶瓷艺术展设在艺术家本人的陶瓷馆。分布在各处的展览，共同回应艺术如何参与社会建设这一主题。'),
      part('Reading a circular relief','沿着《轮回》的边缘',
        'The programme names the exhibition but gives no checklist. A work from that same year, Reincarnation, offers a point of comparison in the studio catalogue. Its edge bends in and out around the blue field. Start with the red ridge at the top, then follow the darker rim down either side. A fleck of yellow draws the eye back towards a burst of red at the centre.',
        '展讯列有展名，未附作品清单。若想看看司秋利这一年的创作，可以对照工作室图册中的同期作品《轮回》。蓝色釉面四周，轮廓时而收进，时而向外鼓起。从上方一道红色的隆起出发，沿两侧深色边缘往下看，一抹黄色又把目光引向中央绽开的红色。',
        catalogue('/artworks/reincarnation.webp','Reincarnation, 2019, 230 × 230 cm. A work from the festival year. Its inclusion in the exhibition is unconfirmed.','《轮回》，2019年，230 × 230厘米。同期作品，尚未确认是否参展。')),
      part('The venue in the studio archive','图册里的展馆',
        'The studio catalogue documents the museum grounds, exhibition rooms and entrance. Those photographs provide context for the venue listed in the festival programme.',
        '工作室图册记录了艺术馆的场地、展厅与入口，为了解展讯所列展馆提供了影像资料。'),
      part("From the grounds to the gallery",
        "从院落走向展厅",
        "The aerial photograph at the beginning shows how the buildings sit together. The corridor brings the view down to walking height. Seen together, the two photographs give a sense of the route a visitor might take between rooms. Both belong to the venue archive.",
        "篇首的鸟瞰图呈现建筑之间的关系。走廊照片把视线带回步行的高度。把两张图连起来看，便能想象观众如何从一个展厅走向另一个展厅。两张照片均为场馆档案。",
        catalogue("/catalogue/details/beijing-museum-03.webp","Exhibition corridor, Beijing museum. Festival installation unconfirmed.","北京艺术馆展览走廊，未确认是否为艺术节现场。")),
    ],
    links:[['/works/qs-c-002/',t('Reincarnation','查阅《轮回》档案')],['/catalogue/beijing-museum/',t('Explore the Beijing museum archive','浏览北京艺术馆档案')]],
    sources:[annotated(culture,'The complete festival programme and its list of participating venues and exhibitions.','完整艺术节展讯，列出各参展场馆与展览。')],
  },
  {
    id:'guangzhou-art-fair-2018', date:'2018-11-30', category:t('Art fair · Opening day','艺术博览会 · 开幕日'),
    title:t('From a butterfly to a dragon at the Guangzhou Art Fair','从蝶影到龙凤，司秋利在广州艺博会'),
    description:t('At the 23rd Guangzhou International Art Fair in Pazhou, a butterfly occupied a square just 60 centimetres across. At 2.4 metres wide, Qiuli Si’s Dragon and Phoenix spanned four times that distance.','第23届广州国际艺术博览会在琶洲开幕。司秋利带来的《扑花蝴蝶若知人》是一幅边长60厘米的方形瓷板画。《龙凤呈祥》则横跨2.4米，恰好是前者的四倍。'),
    hero:catalogue('/artworks/dragon-and-phoenix.webp','Dragon and Phoenix (龙凤呈祥), 2018, 120 × 240 cm. Studio view.','《龙凤呈祥》，2018年，120 × 240厘米。作品图。'),
    sections:[
      part('Nine days before the opening','开幕前九天',
        'On 21 November 2018, Qiuli Si invited readers of his WeChat account to the 23rd Guangzhou International Art Fair. Alongside a portrait of the artist, the invitation directed visitors to four halls in Area C of the Canton Fair Complex. The invitation also posed a question of scale for the home. What place could a monumental panel have in an ordinary room? Si explained that the cost of an original put it beyond the reach of many admirers. His team had begun developing related pieces, imagining them in homes, offices and hotels.',
        '2018年11月21日，司秋利在微信公众号发出《司秋利当代陶瓷艺术邀请您一起看艺博》。邀请函配有艺术家肖像，列出第23届广州国际艺术博览会所在的中国进出口商品交易会展馆C区四个展厅。展厅之外，这些巨幅瓷板画又如何走进日常生活？司秋利在邀请函中谈到，原作的价格让许多喜爱瓷板画的人望而却步。团队为此开发了衍生品，设想它们挂在家中、办公室或酒店里的样子。',
        picture('/press/Qiuli-Si-official-portrait-2018.jpeg','Qiuli Si · Portrait from the artist’s invitation, 21 November 2018','司秋利 · 2018年11月21日艺术家微信邀请函肖像')),
      part('Four days before the fair','开幕前四天',
        'On 26 November, a separate studio dispatch, 《司秋利当代陶瓷艺术--新作品欣赏》, opened with a photograph of a tall ceramic relief hanging from two chains. A curl of orange lifts away from the blue on the left. Near the centre, light picks out a scatter of pale fragments against a seam of yellow. Si’s account traces the surface back through three stages of work, from painting and modelling to the firing. The same photograph opens the 6 December instalment of the series. The November post leaves the panel unnamed and gives no indication that it travelled to Guangzhou.',
        '11月26日，公众号另发《司秋利当代陶瓷艺术--新作品欣赏》。开篇照片里，两条链子吊起一幅竖长的带框瓷板。左侧，一抹橙色从深蓝中翻卷而出。往画心看，淡黄色的一线亮处，零星凸起的浅色碎片接住了光。文中写到，这样的表面经过长时间的绘画、雕塑与烧制才得以成形。12月6日，同题推文再次以这张照片开篇。11月的原文没有标明作品名称，也未说明这件作品是否赴广州参展。'),
      part('A line of gold','循着金色看去',
        'Begin with the gold in Dragon and Phoenix. Against a deep blue ground it gathers in knots, breaks into flecks and picks up again further along the panel. From a distance the eye joins these marks in a single sweep. Come closer and the brightest passages separate into tiny, uneven peaks.',
        '看《龙凤呈祥》，不妨先循着金色走。在深蓝的底色上，金色时而聚成一团，时而散为细点，隔了一段又重新接续。远看，目光自然把这些痕迹连成一笔。走近了，最亮的地方才分出高低错落的小峰。'),
      part('Two ways of looking at blue','同一片蓝，两种走向',
        'The first title in Si’s account of the fair is 天坑, known in the Studio catalogue as Stone from Space. Here the blue draws the eye inwards. Pale threads cross a hollow ringed with broken ridges. In the catalogue photograph even the upper edge rises above the rectangle, a reminder that the silhouette of the porcelain is part of the image.',
        '司秋利在展后记录中列出的第一件作品是《天坑》。同样是蓝，这一次目光却往里走。浅色的线穿过凹处，四周的棱脊断断续续地围拢。看图册中的照片，瓷板上沿有一处隆起，越出了矩形。瓷板自身的轮廓也参与了构图。',
        catalogue('/artworks/tiankeng-panel.webp','Stone from Space (天坑), 2018. The long side measures 240 cm. Catalogue view.','《天坑》，2018年，长边240厘米。图册作品照。')),
      part('The smaller square','回到小幅方板',
        'The list moves from six works with a long side of 240 cm to a more intimate group. The title 扑花蝴蝶若知人 appears twice, each time with the same dimensions, 60 × 60 cm. The repeated caption leaves an intriguing question open. Were there two variations on a theme, or two views of one work?',
        '展后记录开头连续列出六件长边为240厘米的作品，随后尺幅渐小。《扑花蝴蝶若知人》这一题名接连出现两次，尺寸都写作60 × 60厘米。是同一题材的两件变奏，还是同一件作品的两张照片？仅凭图注，还不能下定论。'),
      part('The blue of a book cover','画册上的一抹蓝',
        'In the opening photograph of Si’s 6 December report, six women in white stand in two groups of three. The gap between them gives a clear view of a long blue panel. Each holds a catalogue upright, its blue cover echoing the tall works on the wall. For a moment the whole arrangement seems to hinge on those small rectangles. The photograph bears the mark of Dadi Art Center.',
        '12月6日，司秋利的展后报道以一张带有“大地艺术中心”水印的照片开篇。六位身着白裙的女士，三人一组，分立两旁。视线从两组人之间穿过，正好落在一幅蓝色横板上。她们手中竖着的画册，封面也是蓝的，遥遥呼应着墙上的竖幅。展位的布局，仿佛也缩进了这几本画册里。'),
      part('A record from Pazhou','琶洲现场的记录',
        'In his WeChat report 司秋利当代陶瓷艺术广州艺博会圆满成功, Si also records an interview with local broadcaster 广视网. The report closes its selection of works with 海熔花, followed by a group portrait of the fair staff. The images here come from the Studio catalogue. The date above marks the opening of the fair.',
        '司秋利微信公众号刊发的《司秋利当代陶瓷艺术广州艺博会圆满成功》还记下了广视网的现场采访。参展作品的最后一条图注是《海熔花》，紧接着是艺博会工作人员的合影。本文配图来自工作室图册，篇首日期为展会开幕日。'),
    ],
    links:[['/about/',t('Qiuli Si · the invitation portrait','司秋利 · 邀请函中的肖像')],['/works/qs-c-004/',t('Dragon and Phoenix','龙凤呈祥')],['/works/qs-c-008/',t('Stone from Space','天坑')]],
    sources:[annotated(source('Guangzhou Daily · News archive','广州日报大洋网 · 新闻报道','https://news.dayoo.com/guangzhou/157046_3.shtml','广州文交会昨日开幕 秋季艺博会同步登场','zh-Hans'),'The 1 December 2018 listing records the opening in Pazhou the previous day. The artwork list comes from the separate WeChat report cited above.','2018年12月1日的新闻摘要记录了前一天在琶洲举行的开幕活动。作品清单另据上文所引司秋利微信公众号报道。')],
  },
  {
    id:'call-of-the-soul-2020',date:'2020-01-07',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('A second look at The Call of the Soul','再看《灵魂的呼唤》'),
    description:t('Qiuli Si’s January portfolio begins and ends with a view of the whole relief. Between the two, four photographs bring us close enough to follow a line over the crest of a fold and down into shadow.','司秋利1月的图文以《灵魂的呼唤》全景开篇，又以全景收尾。其间的四张局部照片，让人得以循着一道线越过高起的褶面，走进暗处。'),
    hero:soulPlate(59,'Qiuli Si, The Call of the Soul (灵魂的呼唤), horizontal ceramic relief in its display frame. The studio caption gives 270 × 200 cm.','司秋利《灵魂的呼唤》，横幅陶瓷浮雕，带框陈列。原图注为270 × 200厘米。'),
    sections:[
      part('The view from the room','隔着一段距离看',
        'A broad black frame stands in front of pale curtains. Inside it, a loose oval of red marks surrounds a dark shape that seems to run in a single sweep from left to right. The first close view takes us to one end of that sweep. A thick ridge rises to a point, turns sharply and trails away across the red.',
        '浅色帘幕前立着一座宽厚的黑框。框内，红色散点围成一个疏朗的椭圆，一道深色的形体仿佛一气贯穿左右。第一张局部把人带到它的一端。粗壮的棱脊耸起一个尖角，急转而下，从红色上方掠过。',
        soulPlate(62,'The Call of the Soul, detail. A dark ridge turns above broken patches of red and white.','《灵魂的呼唤》局部，深色棱脊在斑驳的红白色块上方转折。')),
      part('Three lines in the light','三道弧线',
        'Look along the tops of the folds. Three narrow glints pick out three separate curves. They rise together, then draw apart. In the gaps between them the blue deepens almost to black. A few grains of yellow catch the light on the highest curve.',
        '沿着褶面的高处看，三道细细的亮光勾出三条弧线。它们一同拱起，渐渐分开，缝隙里的蓝色深得近乎黑色。最高的一道弧线上，几点黄色格外明亮。',
        soulPlate(67,'The Call of the Soul, detail. Light traces the crests of parallel folds.','《灵魂的呼唤》局部，亮光沿并行的褶脊起伏。')),
      part('A pause at the centre','在中央停留',
        'At the centre, the curves meet a succession of short, blunt forms arranged in rings. The studio’s accompanying note speaks of how much we notice only in retrospect, urging us to cherish the people and things before us. Look back at the opening photograph and those small intervals between the rings are suddenly easy to find.',
        '到了中央，弧线与一圈圈短而厚实的块面相接。随图短文写道，有些感受往往等到事过境迁才涌上心头，因而更要珍惜眼前的人和事。回看开篇那张全景，环与环之间细小的空隙，此时也看得分明了。',
        soulPlate(68,'The Call of the Soul, central detail. Gold-coloured flecks pick out the edges of the rings.','《灵魂的呼唤》中央局部，金色斑点勾出环形边缘。'))
    ],
    gallery:[
      soulPlate(72,'The Call of the Soul, detail. Deep blue gives way to a fine network of red, grey and white.','《灵魂的呼唤》局部，深蓝色旁交织着红、灰、白三色细纹。'),
      soulPlate(73,'The Call of the Soul, the studio’s closing view of the composition.','《灵魂的呼唤》，原文末尾的作品全景。'),
      soulPlate(77,'Jingdezhen Porcelain Expo team photograph accompanying the post.','原文所附景德镇瓷博会团队合影。')
    ],
    links:[['/journal/blue-rings-2019/',t('Compare the untitled March portfolio and its different dimensions','参看尺寸标注不同的三月无题名图志')],['/journal/eternity-november-2019/',t('Another horizontal relief · Eternity in November','另一幅横向浮雕 · 11月的《永恒》')]],
    sources:[annotated(source('Qiuli Si · WeChat · 7 January 2020','司秋利微信公众号 · 2020年1月7日',null,'司秋利当代陶瓷艺术《灵魂的呼唤》','zh-Hans'),
      'The title and measurements follow the January post. Its opening note uses 心灵 in the text and 灵魂 in the title. The publication date does not establish when the relief was made.',
      '题名与尺寸依1月图文。正文用“心灵的呼唤”，标题作《灵魂的呼唤》，此处沿用原题。发布日期并非创作年代的依据。')]
  },
  {
    id:'eternity-november-2019',date:'2019-11-09',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('A seam of yellow in Eternity','《永恒》里的一线明黄'),
    description:t('A yellow seam runs across the lower half of Qiuli Si’s Eternity. In the November photographs it is a useful guide to the relief, disappearing beneath a dark fold and emerging a little brighter on the other side.','司秋利11月刊出的《永恒》里，一线明黄横过画面下半部。循着它看，便能读出浮雕的高低。它在一道深色褶面下隐去，又从另一侧亮了起来。'),
    hero:novemberPlate(42,'Qiuli Si, Eternity (永恒), horizontal ceramic relief. The caption published on 9 November gives 310 × 150 cm.','司秋利《永恒》，横幅陶瓷浮雕。11月9日原图注为310 × 150厘米。'),
    sections:[
      part('Where the line widens','黄线铺开的地方',
        'From across the room, the yellow looks thin enough to draw with a brush. Up close it spreads into a broad shelf of colour. A dark fold comes down almost vertically to meet it. Along the join, a few small points of light give away the unevenness of the surface.',
        '隔着一段距离看，这缕黄色细得像是一笔画出来的。镜头拉近，黄色却铺展成一片宽阔的台面。一道深色的褶几乎垂直落下，与它相接。交界处几点细碎的反光，把表面的高低起伏显了出来。',
        novemberPlate(83,'Eternity, November detail. A dark fold meets the yellow glaze.','11月《永恒》局部，深色褶面与黄釉相接。')),
      part('A different pace','线条慢了下来',
        'The studio describes the interlacing lines as a wish for life to flourish. In a pale passage, the eye can follow one of those lines almost without interruption. It forks, narrows and ends in two dark pools, each with a small patch of brown at its centre.',
        '工作室借纵横交错、连绵不断的线条，寄托生生不息的愿望。在一片浅色里，目光几乎可以一口气走完这样一条线。深蓝色分岔、收细，末端又聚成两汪深色，中央各有一小块褐色。',
        novemberPlate(74,'Eternity, November detail. Branching blue on a pale ground.','11月《永恒》局部，浅色底上分岔的蓝线。')),
      part('Two photographs, one title','两次刊出的《永恒》',
        'In April the studio published an Eternity with a band of red and a sequence of upright folds. In November, red spreads out above the yellow in broad, slanting arcs. The captions give different measurements. The two portfolios share a title and a wish for continuity, but the photographs reward looking at each in turn.',
        '4月刊出的《永恒》，一道红色横贯一排竖起的褶面。到了11月这组照片里，红色在明黄上方展开，画出宽阔的斜弧。两篇图文题名相同，也都写到对长久的期盼，图注所记尺寸却不同。不妨将两幅全景对照着看。',
        novemberPlate(76,'Eternity, November detail. Red gathers around small islands of blue.','11月《永恒》局部，红色环绕着一簇簇蓝点。'))
    ],
    gallery:[
      novemberPlate(75,'Eternity, November detail. A pale fan opens between red and deep blue.','11月《永恒》局部，红与深蓝之间展开一片浅色扇形。'),
      novemberPlate(84,'Eternity, November detail. Blue ridges radiate from a narrow central channel.','11月《永恒》局部，深蓝的棱线从中央细槽向两边伸展。'),
      novemberPlate(48,'Eternity in its setting. Still from the WeChat player. The archive preserves no moving footage.','《永恒》陈列现场，微信视频封面静帧。存档未保留动态影像。'),
      novemberPlate(88,'Jingdezhen Porcelain Expo team photograph accompanying the post.','原文所附景德镇瓷博会团队合影。')
    ],
    links:[['/journal/eternity-2019/',t('Compare Eternity in April · 330 × 120 cm','对照4月的《永恒》 · 330 × 120厘米')],['/journal/call-of-the-soul-2020/',t('Follow the folds in The Call of the Soul','循着《灵魂的呼唤》的褶面看去')]],
    sources:[annotated(source('Qiuli Si · WeChat · 9 November 2019','司秋利微信公众号 · 2019年11月9日',null,'司秋利当代陶瓷艺术《永恒》','zh-Hans'),
      'The November caption reads 310 × 150 cm. The 11 April post gives 330 × 120 cm for a different composition under the same title. The studio posts do not explain the relationship between the two.',
      '11月图注为310 × 150厘米。4月11日的同名图文构图不同，标注为330 × 120厘米。两篇图文均未说明二者的关系。')]
  },
  {
    id:'love-2019',date:'2019-10-19',category:t('Selected works · Ceramic art','单件与组作 · 陶瓷艺术'),
    title:t('Love, from a band of gold to the edge of the panel','《爱》：从一道金黄看到瓷板边缘'),
    description:t('Above a visitor’s head, a streak of gold runs almost the width of Qiuli Si’s Love. Seven close views follow the colour into the folds and hollows of the relief.','参观者抬头望去，一道金黄几乎横贯《爱》的上部。沿着七张局部照片，目光从这道亮色移向起伏的陶瓷表面。'),
    hero:lovePlate(55,'Qiuli Si, Love (爱), vertical ceramic relief with a viewer. The October caption reads 380 × 180 cm.','司秋利《爱》，竖幅陶瓷浮雕与观者。10月原图注为380 × 180厘米。'),
    sections:[
      part('At the crossing','两道亮色相遇处',
        'A second line of gold runs down the centre. From where the visitor stands, the two bands seem to meet. Move closer and a ridge of red comes between them. A narrow blue seam follows its edge, cutting into the yellow like a pen stroke.',
        '顺着横向的金黄往下看，画面中间还有一束金色直落而下。远看两道亮色交会，走近才发现，一脊红色从中穿过。紧贴红色边缘的一线深蓝，像落笔时划进了黄色里。',
        lovePlate(114,'Love, detail. A red ridge interrupts the yellow band.','《爱》局部，横向的黄色被隆起的红色截断。')),
      part('Three lines beginning with love','三个“爱”字',
        'The studio’s October text opens with a thought about giving love. Then the word returns at the beginning of three short lines, each time followed by a pause. There is a similar pleasure in looking for a shape as it recurs. Here a fine line curls back on itself. In another view the curve closes around a patch of blue.',
        '10月的图文从给予他人以爱写起。接下来的三行短诗，每一行都以“爱”字开头，逗号处稍作停顿，再接下去。翻看局部照片，也能遇见这样似曾相识的起笔。一根细线回转过来，另一个局部中，弧线已将一片蓝围在其中。',
        lovePlate(86,'Love, detail. A long curve doubles back above a wash of red.','《爱》局部，红色上方，一道长弧折回。'),
        ),
      part('The outer contour','轮廓之外',
        'At the bottom of the photograph a sliver of the dark mount comes into view. Only here does the scale of the close-up become clear. What looked like a line drawn across the blue is the very edge of the ceramic, dipping and rising again.',
        '照片下方露出一小片深色背板，到这里才看清镜头离作品有多近。那道看似画在蓝色上的曲线，原来就是陶瓷本身的边缘，一路低下去，又缓缓抬起。',
        lovePlate(126,'Love, detail. The curved edge against the dark backing.','《爱》局部，深色背板衬出弯曲的边缘。'))
    ],
    gallery:[
      lovePlate(106,'Love, detail. An oval enclosing blue and violet.','《爱》局部，椭圆形线条内的蓝与紫。'),
      lovePlate(110,'Love, detail. Thin strands meet a small knot of red.','《爱》局部，细线在一小团红色处聚拢。'),
      lovePlate(118,'Love, detail. A red fold meets the outer edge.','《爱》局部，红色褶面延伸到边缘。'),
      lovePlate(122,'Love, detail. A fleck of yellow beside a dark diagonal.','《爱》局部，深色斜线旁的一点黄色。'),
      lovePlate(130,'Jingdezhen Porcelain Expo team photograph reproduced with the portfolio.','图文所附景德镇瓷博会团队合影。')
    ],
    links:[['/catalogue/page-02/',t('Compare the photograph on catalogue page 2','对照图册第2页的照片')],['/works/qs-c-007/',t('Kindheartedness in the Works archive','作品档案中的《仁爱》')],['/journal/kindheartedness-vatican-archive/',t('The collection history of Kindheartedness','《仁爱》的入藏记录')]],
    sources:[annotated(source('Qiuli Si · WeChat · 19 October 2019','司秋利微信公众号 · 2019年10月19日',null,'司秋利当代陶瓷艺术《爱》 SiQiuLi Contemporary Ceramic Art 〈love〉','zh-Hans'),
      'The October portfolio calls the work Love. Catalogue page 2 shows the same composition and viewer with a different framing, with the same dimensions, under the title Kindheartedness (仁爱). The relationship between the two titles remains undocumented. This portfolio follows the October caption.',
      '10月图文题作《爱》。图册第2页题作《仁爱》，尺寸相同，构图与观者也相符，照片取景范围略有不同。两种题名的关系尚无明确说明，本文沿用10月原题。')]
  },
  {
    id:'happiness-and-longevity-2019',date:'2019-06-22',category:t('Selected works · Ceramic art','单件与组作 · 陶瓷艺术'),
    title:t('Writing longevity in liquid clay','《福寿齐天》：用瓷浆写一个“寿”字'),
    description:t('In Qiuli Si’s Happiness and Longevity, a pale line sweeps across a field of crimson and violet. To find the Chinese character at its heart, start with the long horizontal stroke.','司秋利的《福寿齐天》里，一道浅色的线掠过绛红与紫色。要从纵横交错的线条间读出一个“寿”字，不妨从那一长横看起。'),
    hero:fortunePlate(41,'Qiuli Si, Happiness and Longevity (福寿齐天, Fushou Qitian). Framed vertical panel, captioned 120 × 240 cm.','司秋利《福寿齐天》，竖幅带框全景，原图注为120 × 240厘米。'),
    sections:[
      part('A stroke with a shadow','横画下的影子',
        'Look just below the long stroke. A fine dark line runs alongside it, disappearing as the stroke narrows. Si wrote 寿 (shou, longevity) in ceramic slurry. Where the liquid gathered, the line stands proud of the glaze and casts its own shadow.',
        '长横下面，贴着笔画走向有一线暗影，到了笔画收细处便渐渐隐去。司秋利用陶瓷料浆书写“寿”字。料浆积得厚的地方，笔画高出釉面，落下自己的影子。',
        fortunePlate(67,'Happiness and Longevity, detail. The pale horizontal stroke tapers to the right.','《福寿齐天》局部，浅色长横向右渐细。')),
      part('A wish in pictures','字里有画',
        'The studio points out two more ways to read the wish in the title. Shouxing, the star god of longevity, appears alongside peaches associated with long life. Seen in a tall, narrow detail, the strokes that describe a figure and those that form a character share the same restless rhythm.',
        '工作室在图文里还点出了寿星和寿桃。同一个祝愿，既可以读出来，也可以从画中认出来。顺着这张狭长的局部往下看，勾勒人物的线条和构成文字的笔画，时而疾走，时而停驻。',
        fortunePlate(98,'Happiness and Longevity, detail. Long upward sweeps above a cluster of shorter strokes.','《福寿齐天》局部，长线从密集的短笔间向上挑起。')),
      part('Between the strokes','笔画之间',
        'The last photographs turn away from the writing. In one, an orange centre has a pale rim and a halo of fine pink dots. Back in the full view, hundreds of such small shifts in colour give the violet ground its cloudy depth.',
        '图文快到末尾时，镜头移开了笔画。一点橙色，外面围着浅色的边，再往外是一圈细密的粉红颗粒。回到全景里看，这样细小的色泽变化连成一片，紫色底子也就有了云雾般的深浅。',
        fortunePlate(118,'Happiness and Longevity, detail. An orange centre ringed in white.','《福寿齐天》局部，白色环绕的橙色斑点。'))
    ],
    gallery:[
      fortunePlate(49,'Happiness and Longevity. Still from the WeChat video player. Footage unavailable.','《福寿齐天》，微信视频封面静帧，未收录视频。'),
      fortunePlate(90,'Happiness and Longevity, detail. Overlapping loops and scattered dots.','《福寿齐天》局部，环线与飞点交叠。'),
      fortunePlate(94,'Happiness and Longevity, detail. A small loop within a larger curve.','《福寿齐天》局部，大弧线中的小圆圈。'),
      fortunePlate(108,'Happiness and Longevity, detail. A pale oval against purple.','《福寿齐天》局部，紫色上的浅色椭圆。'),
      fortunePlate(109,'Happiness and Longevity, detail. A stroke broadens around a blue spot.','《福寿齐天》局部，蓝点旁铺宽的笔画。'),
      fortunePlate(113,'Happiness and Longevity, detail. A diagonal tipped with blue.','《福寿齐天》局部，斜线末端的一点蓝。'),
      fortunePlate(117,'Happiness and Longevity, detail. Crimson dissolves into pale pink.','《福寿齐天》局部，绛红晕入淡粉。'),
      fortunePlate(122,'Happiness and Longevity, detail. Blue and yellow marks on raised lines.','《福寿齐天》局部，隆起的线条上散落蓝黄两色。'),
      picture('/press/selected-2019/2019-06-13X109.png','Jingdezhen Porcelain Expo team photograph · Qiuli Si, WeChat, 22 June 2019','景德镇瓷博会团队合影 · 图源：司秋利微信公众号，2019年6月22日')
    ],
    links:[['/journal/beijing-art-expo-2018/',t('Fushou Qitian at the Beijing Art Expo','北京艺术博览会上的《福寿齐天》')]],
    sources:[annotated(source('Qiuli Si · WeChat · 22 June 2019','司秋利微信公众号 · 2019年6月22日',null,'司秋利当代陶瓷艺术 《福寿齐天》 SiQiuli Contemporary ceramic art','zh-Hans'),
      'The title, measurements and account of the imagery follow the June portfolio. The 2018 Beijing fair report discusses the work under its Chinese title. The photograph of Dragon and Phoenix on that page is a catalogue comparison.',
      '题名、尺寸和图像释读依据6月图文。2018年北京艺博会报道提及《福寿齐天》，该报道页面的首图《龙凤呈祥》为图册参照。')]
  },
  {
    id:'flying-apsaras-2019',date:'2019-06-16',category:t('Selected works · Porcelain painting','单件与组作 · 瓷板画'),
    title:t('Flying Apsaras and the path of a white line','《飞天》里的一道白线'),
    description:t('A trail of orange rises through the blue of Qiuli Si’s Flying Apsaras. Follow it up the panel and a second, quieter line comes into view, doubling back on itself.','橙色的光点沿着《飞天》的蓝色瓷面斜斜升起。循着它们往上看，旁边还有一条细白的线，走到半途，又折了回来。'),
    hero:flightJune(41,'Qiuli Si, Flying Apsaras (飞天), framed vertical panel. The caption reads 120 × 240 cm.','司秋利《飞天》，竖幅带框全景，原图注为120 × 240厘米。'),
    sections:[
      part('A figure beside the frame','画框旁的人',
        'The woman in white stands just to the left of the frame. Her head is level with the lower reaches of the painting, where a dark blue fold turns upwards. From there, a scattering of orange and yellow leads the eye almost to the top. The higher it goes, the more room there is between the flecks.',
        '画框左侧站着一位白衣女子。与她头部齐高的地方，一道深蓝色的褶面向上翻起。从这里出发，橙黄的光点一路引着视线，几乎抵达画面顶端。越往上，点与点之间的空隙越大。',
        flightJune(60,'Flying Apsaras, detail. A curl of deep blue beneath a cluster of yellow.','《飞天》局部，黄色颗粒下方翻起的深蓝色褶面。')),
      part('A turn in the blue','蓝色深处的回转',
        'In the June essay, Si describes porcelain painting as a collaboration between the painter and the heat of the kiln. One photograph makes the distinction hard to draw. A white line bends into an S. Its outer edge is so crisp that it looks cut into the blue. On the inside of the curve, white breaks into a fine spray.',
        '在6月的图文中，司秋利把瓷板画的形成归于人的创作与火的力量。看到这道弯成S形的白线，很难说清两者的分界在哪里。弧线外沿利落，像是从蓝色里刻出来的，内侧的白却散成一片细点。',
        flightJune(81,'Flying Apsaras, detail. The white curve widens as it turns.','《飞天》局部，白线在转弯处渐宽。')),
      part('Where the colour thins','目光停在橙色之间',
        'The last close view brings a handful of orange marks into focus. Between them, pale blue spreads in fine branching lines. Seen again from across the room, these intervals give the orange its lift. The eye has to leap from one mark to the next.',
        '最后一幅局部里，几颗橙色清晰可辨。它们之间，浅蓝色分出细密的枝杈。退远再看，正是这些间隔让橙色有了向上的动势，目光从一点跃向下一点。',
        flightJune(95,'Flying Apsaras, detail. Orange accents on either side of a pale passage.','《飞天》局部，浅蓝色两侧的橙色亮点。'))
    ],
    gallery:[
      flightJune(61,'Flying Apsaras, detail. A loop traced in blue against a speckled white ground.','《飞天》局部，斑驳白底上的蓝色环线。'),
      flightJune(85,'Flying Apsaras, detail. Blue rises to a narrow lip tipped with yellow.','《飞天》局部，蓝色卷边末端的一抹黄。'),
      flightJune(86,'Flying Apsaras, detail. Parallel folds cast a deep shadow to the left.','《飞天》局部，并排的褶面在左侧投下浓影。'),
      flightJune(90,'Flying Apsaras, detail. Fine blue streaks radiate from a dark patch.','《飞天》局部，细蓝纹从暗斑向外散开。'),
      flightJune(91,'Flying Apsaras, detail. Small facets in violet, ochre and blue.','《飞天》局部，紫、赭、蓝交错的小块面。'),
      expoJune(16)
    ],
    links:[['/journal/roaring-waves-may-2019/',t('Compare the May portfolio titled Roaring Waves Series','对照五月刊出的《狂澜系列》')],['/journal/mountains-and-flight-2019/',t('The January photographs of Feitian','1月图志中的《飞天》')],['/catalogue/page-16/',t('Compare the catalogue spread for Roaring Waves and Reinvent Yourself as a Butterfly','对照图册中的《狂澜系列》与《化茧成蝶》')]],
    sources:[annotated(source('Qiuli Si · WeChat · 16 June 2019','司秋利微信公众号 · 2019年6月16日',null,'司秋利当代陶瓷艺术《飞天》 SiQiuli Contemporary ceramic art','zh-Hans'),
      'The June caption on page 2 gives Flying Apsaras and 120 × 240 cm. The 3 January post gives 300 × 150 cm for 飞天. The studio catalogue labels a similar vertical composition Roaring Waves Series. These records do not establish a single set of measurements or a shared identity.',
      '6月图文第2页标注《飞天》、Flying Apsaras、120 × 240厘米。1月3日同名图文标注300 × 150厘米。工作室图册中构图相近的竖幅题为《狂澜系列》。几份资料尚不足以确认是否为同一件作品，尺寸各依原注。')]
  },
  {
    id:'dragon-and-phoenix-2019',date:'2019-06-13',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('Dragon and Phoenix, a rhythm in gold','《龙凤呈祥》中的金色节奏'),
    description:t('At one end of Qiuli Si’s blue panel, a band of gold doubles back on itself. At the other, a small knot of red holds the eye. Eleven details show what lies between.','蓝色瓷板的一端，金色回旋成环。另一端，一小团红色牵住目光。十一幅局部照片，带人走过《龙凤呈祥》两端之间的距离。'),
    hero:dragonJune(41,'Qiuli Si, Dragon and Phoenix (龙凤呈祥), framed horizontal panel. The June caption reads 240 × 120 cm.','司秋利《龙凤呈祥》，横幅带框全景，6月原图注为240 × 120厘米。'),
    sections:[
      part('Two creatures, two movements','一边回旋，一边舒展',
        'The studio closed its New Year greetings with Dragon and Phoenix. Six months later, Si returned to the pair in a portfolio of their own. In the accompanying text, the flight of the dragon and the dance of the phoenix herald peace. In the photograph, two very different movements meet against the blue.',
        '在工作室的两封新年贺词里，压轴的都是《龙凤呈祥》。近半年后，司秋利专门为这幅瓷板画编发了一组照片。文中写龙飞凤舞，寄托天下祥和的心愿。看画时，可以先从蓝色中两股不同的动势看起。',
        dragonJune(85,'Dragon and Phoenix, detail. Gold-coloured folds circle a dark opening on the left.','《龙凤呈祥》局部，左侧金色褶面绕着深色空隙回旋。')),
      part('What looks like a brushstroke','一笔金色，几层薄边',
        'On the left, the gold curls round a pool of almost black blue. Farther right it runs out in long, parallel strokes. A close view reveals a narrow strip of shadow beneath each one. What seemed at first to be the sweep of a loaded brush is a succession of raised edges.',
        '左边，金色绕着一汪近黑的深蓝打转。往右看，金色拉长，几笔并排舒展开去。镜头凑近，每一笔下方都压着一道窄窄的阴影。远处看似饱蘸颜料的一笔，到了眼前，分出好几层凸起的薄边。',
        dragonJune(60,'Dragon and Phoenix, detail. A row of slender ridges converges at the right.','《龙凤呈祥》局部，细长的棱线向右收拢。')),
      part('A small accent of red','再看右上角',
        'A photograph first seen in the December portfolio returns here. A red fold with a deep hollow at its centre fills the frame. Find it again in the upper right of the full view. A wide reach of blue separates it from the gold, and a few much smaller red marks lead back across that distance.',
        '去年12月图志里的一幅特写在这里再次出现。红色向内翻卷，中心凹下去，几乎占满整张照片。回到全景，在右上角才能找到这一小团红。它与金色之间隔着大片蓝，沿途几颗更小的红点，又把视线引了回来。',
        dragonJune(81,'Dragon and Phoenix, detail. The red curl also appears in the portfolio of 25 December 2018.','《龙凤呈祥》局部，这处红色卷边也见于2018年12月25日的图志。'))
    ],
    gallery:[
      dragonJune(89,'Dragon and Phoenix, detail. A sharp orange lip over deep blue.','《龙凤呈祥》局部，深蓝之上橙色的薄边。'),
      dragonJune(90,'Dragon and Phoenix, detail. Cream folds flecked with orange.','《龙凤呈祥》局部，乳白褶面上的橙色斑点。'),
      dragonJune(94,'Dragon and Phoenix, detail. A striped arch over a dark recess.','《龙凤呈祥》局部，带条纹的拱形下方是一处暗凹。'),
      dragonJune(95,'Dragon and Phoenix, detail. Red gathers inside a yellow fold.','《龙凤呈祥》局部，金黄色折边里的红。'),
      dragonJune(99,'Dragon and Phoenix, detail. Openings between the amber-coloured edges.','《龙凤呈祥》局部，琥珀色边缘之间的空隙。'),
      dragonJune(103,'Dragon and Phoenix, detail. Angular fragments beneath a pale ridge.','《龙凤呈祥》局部，浅色棱线下散落的小块面。'),
      dragonJune(104,'Dragon and Phoenix, detail. White dots punctuate ripples of blue.','《龙凤呈祥》局部，蓝色波纹之间的白点。'),
      dragonJune(108,'Dragon and Phoenix, detail. Small red marks against streaks of pale blue.','《龙凤呈祥》局部，淡蓝色纹路间的几点红。'),
      expoJune(13)
    ],
    links:[['/works/qs-c-004/',t('Dragon and Phoenix in the Works catalogue','《龙凤呈祥》作品档案')],['/journal/guangzhou-art-fair-2018/',t('At the Guangzhou Art Fair','广州艺博会现场')],['/journal/new-year-panels-2018/',t('The New Year greetings','两封新年贺词')],['/journal/porcelain-up-close-2018/',t('The red fold in December','12月图志中的红色卷边')]],
    sources:[annotated(source('Qiuli Si · WeChat · 13 June 2019','司秋利微信公众号 · 2019年6月13日',null,'司秋利当代陶瓷艺术《龙凤呈祥》 SiQiuli Contemporary Ceramic Art','zh-Hans'),
      'Page 1 gives 240 × 120 cm. The studio catalogue (pp. 18–19) and Works record QS-C-004 give 120 × 240 cm for the horizontal painting dated 2018. The December photographs carry a different caption, 300 × 150 cm. Each source’s order and dimensions are retained.',
      '第1页标注240 × 120厘米。工作室图册第18至19页及作品档案 QS-C-004 将2018年的横幅记为120 × 240厘米。12月照片另标300 × 150厘米。尺寸及排列顺序均按各自来源保留。')]
  },
  {
    id:'butterfly-2019',date:'2019-06-07',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('Reinvent Yourself as a Butterfly, a wing in the making','《化茧成蝶》：一翼初展'),
    description:t('Where does a wing begin? In Qiuli Si’s ceramic relief, a fan of white lines opens just above a folded edge. Seven close views trace the passage from line to wing.','蝶翼从哪里展开？在司秋利的《化茧成蝶》中，几道白线从一道翻卷的边缘向上散开。七幅局部照片，循着线条看蝶翼渐渐成形。'),
    hero:wingJune(63,'Qiuli Si, Reinvent Yourself as a Butterfly (化茧成蝶). The June caption gives 120 × 240 cm.','司秋利《化茧成蝶》带框全景，6月推文标注120 × 240厘米。'),
    sections:[
      part('The first glimpse of a wing','初见蝶翼',
        'Look just below the centre of the panel. A dark diagonal cuts across the blue, with a glint of orange along its upper edge. From a distance it suggests the lower margin of a wing. Move closer and the line divides into a succession of overlapping folds, each with a shadow of its own.',
        '从画面中心稍稍往下看，一道深色斜线切过蓝色，上沿闪着橙光。远看像是蝶翼的下缘。走近了，斜线分成几层彼此叠压的褶面，每一层都投下各自的影子。',
        wingJune(116,'Reinvent Yourself as a Butterfly, detail. Blue folds overlap beneath flecks of orange.','《化茧成蝶》局部，橙色斑点下相叠的蓝色褶面。')),
      part('Two ways of drawing a line','两种线条',
        'The studio’s account pairs traditional painting with yaobian, the changes that occur in a glaze during firing. Here the eye can trace two quite different lines. One is the crisp edge of a raised form. The other travels much farther, a pale thread that crosses the dark blue and breaks into beads of white.',
        '工作室在文中谈到传统绘画与陶瓷窑变如何相遇。画面里有两种线条尤其耐看。一种是瓷面隆起处清晰的棱边，另一种走得更远，细细的浅色线条掠过深蓝，时而断开，化作一串白点。',
        wingJune(102,'Reinvent Yourself as a Butterfly, detail. Fine white arcs cross a spray of yellow.','《化茧成蝶》局部，细白弧线穿过四散的黄色斑点。')),
      part('An invitation in the title','英文题名里的邀请',
        'The Chinese title names the passage from cocoon to butterfly. In the English caption the studio turns to the reader with an invitation to reinvent yourself. The last photograph brings that shift in scale home. A few fine red lines and a streak of yellow occupy almost the entire view. The outline of the butterfly has slipped beyond the frame.',
        '中文题名写的是破茧成蝶的过程，工作室所配的英文题名却把话说给了观者，邀你也经历一次蜕变。翻到最后一张局部，几缕红丝、一抹亮黄就占去了大半画面。此时，蝶的轮廓已在镜头之外。',
        wingJune(122,'Reinvent Yourself as a Butterfly, detail. Red threads on a pale blue fold.','《化茧成蝶》局部，浅蓝褶面上的红色细线。'))
    ],
    gallery:[
      wingJune(101,'Reinvent Yourself as a Butterfly, detail. White specks in a blue haze.','《化茧成蝶》局部，蓝色烟霭中的白点。'),
      wingJune(112,'Reinvent Yourself as a Butterfly, detail. Orange gathered along a curling edge.','《化茧成蝶》局部，卷边处聚集的橙色。'),
      wingJune(117,'Reinvent Yourself as a Butterfly, detail. Pale spots against midnight blue.','《化茧成蝶》局部，深蓝底上的浅色斑点。'),
      wingJune(121,'Reinvent Yourself as a Butterfly, detail. A pale loop encloses a patch of blue.','《化茧成蝶》局部，浅色环线围住一片蓝。')
    ],
    links:[['/works/qs-c-018/',t('Compare the Studio catalogue entry for this title','对照工作室图册中的同名条目')]],
    sources:[annotated(source('Qiuli Si · WeChat · 7 June 2019','司秋利微信公众号 · 2019年6月7日',null,'司秋利当代陶瓷艺术《化茧成蝶》 SiQiuli Contemporary ceramic art','zh-Hans'),
      'Studio archive, pages 1–7. The English title and dimensions follow the caption for the vertical panel on page 2. The Studio catalogue leaves the measurements open.',
      '工作室存档第1至7页。英文题名与尺寸取自第2页竖幅作品的图注。工作室图册中的尺寸尚待核实。')]
  },
  {
    id:'feast-2018',date:'2019-06-05',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('Feast 2018, a gathering in red','《圣宴2018》：一席朱红'),
    description:t('What brings the scattered reds of Feast 2018 together? From one end of the 5.2-metre panel, the eye can follow a procession of folds. Up close, each has a different face.','《圣宴2018》中，散落的红色是怎样连成一片的？从这幅长5.2米的瓷板一端望去，褶面次第起伏。走到近处，才能看清每一折不同的模样。'),
    hero:feastJune(42,'Qiuli Si, Feast 2018 (圣宴2018), 520 × 260 cm. A viewer stands at the right edge.','司秋利《圣宴2018》，520 × 260厘米。画幅右侧可见一位观者。'),
    sections:[
      part('At the far end of the picture','从画幅一端看起',
        'At the right of the opening photograph, a figure looks up at the panel. Follow the red from that end towards the left. It dips almost to the bottom of the frame, scatters into small islands and gathers again in a great crest. In the space above, streaks of white and blue climb in the opposite direction.',
        '开篇照片里，一位观者站在右侧，仰头望向瓷画。从这一端循着红色往左看，它先低到几乎触及画框下沿，散成几座小岛，又聚成一道高高的浪头。上方的白与蓝则朝着另一个方向斜斜升起。',
        feastJune(77,'Feast 2018, detail. Red folds below a broad sweep of blue and cream.','《圣宴2018》局部，蓝白色带下方起伏的红色。')),
      part('A fold with two faces','褶皱的正反面',
        'One of the most revealing photographs catches a fold as it turns. A narrow white lip separates the red face from a pale underside. A little farther along, small rounded beads cling to the surface. The light picks them out one by one, breaking a broad passage of colour into points.',
        '有一张照片恰好拍到褶面翻转的地方。一线白边隔开了朱红的正面与浅色的背面。再往里看，细小的圆珠附着在瓷面上，光逐一点亮它们，一大片红色便有了点点明暗。',
        feastJune(78,'Feast 2018, detail. A red ridge turns to show its pale underside.','《圣宴2018》局部，红色凸棱翻出浅色背面。')),
      part('Why a feast?','何以为宴',
        'In its June text the studio begins with the meeting of earth and fire. It imagines a feast at which people might gather across borders in the hope of peace. Return to the full panel after looking at the scattered red fragments below. The distance between them is part of the pleasure of the picture. The eye has to cross each interval to bring them together.',
        '六月的推文从火与土的交融写起，想象艺术跨越国界，人们为和平共赴一席。看过下图散落的红色碎片，再回望全幅，才发觉片与片之间的空隙也是画里的趣味。目光要越过这一段段距离，才能将它们连在一起。',
        feastJune(94,'Feast 2018, detail. Isolated red forms beside a thin, winding ridge.','《圣宴2018》局部，一道蜿蜒的细棱旁散落着红色块面。'))
    ],
    gallery:[
      feastJune(79,'Feast 2018, detail. Beaded red surface and a dark crease.','《圣宴2018》局部，红色表面的珠点与暗褶。'),
      feastJune(83,'Feast 2018, detail. A cluster of sharp red folds.','《圣宴2018》局部，棱角分明的一簇红褶。'),
      feastJune(84,'Feast 2018, detail. Red marks on a twisting pale form.','《圣宴2018》局部，浅色转折处的红痕。'),
      feastJune(88,'Feast 2018, detail. A passage of soft pink and yellow.','《圣宴2018》局部，淡粉与浅黄相融。'),
      feastJune(89,'Feast 2018, detail. Cream markings branch across blue.','《圣宴2018》局部，蓝底上枝杈般的乳白纹路。'),
      feastJune(93,'Feast 2018, detail. Scattered red points in a blue field.','《圣宴2018》局部，蓝色间散落的红点。'),
      feastJune(101,'Feast 2018, detail. Blue and white streaks above the red relief.','《圣宴2018》局部，红色浮雕上方的蓝白线迹。')
    ],
    links:[['/journal/new-year-panels-2018/',t('The three panels in the New Year greetings','新年贺词里的三幅瓷画')]],
    sources:[annotated(source('Qiuli Si · WeChat · 5 June 2019','司秋利微信公众号 · 2019年6月5日',null,'司秋利当代陶瓷艺术《圣宴2018》 SiQiuli Contemporary ceramic art (Feast 2018)','zh-Hans'),
      'Studio archive, pages 1–7. The June caption gives the English title Feast 2018. The earlier New Year feature uses the transliteration Shengyan 2018.',
      '工作室存档第1至7页。六月推文将《圣宴2018》英译为 Feast 2018，早前的新年贺词专题采用音译 Shengyan 2018。')]
  },
  {
    id:'infinite-2019',date:'2019-05-27',category:t('Selected works · Porcelain','单件与组作 · 瓷板画'),
    title:t('Infinite, from five metres to a single fold','《无极》：从五米长卷到一处折痕'),
    description:t('From a distance, a red arc carries the eye across 5.3 metres of porcelain. A curl of yellow, easy to miss in the full view of Infinite, reveals how far the surface rises.','远看《无极》，一道红弧掠过宽5.3米的瓷板。走近时，一小片几乎被忽略的明黄翻卷起来，显出瓷面的深度。'),
    hero:wuji(42,'Qiuli Si, Infinite (无极), photographed outdoors. The studio gives 530 × 270 cm.','司秋利《无极》室外全景，原文标注530 × 270厘米。'),
    sections:[
      part('Sunlight over mountains and sea','山海之间',
        'Look first at the patch of orange high on the right. To its left, streaks of red bend down towards the blue. The studio’s English text evokes sunlight falling on mountains and sea. Its Chinese companion speaks of awe and affection for the natural world. The photographs leave us free to find the horizon for ourselves.',
        '先看画面右上方那片橙色。往左，几道红色向下弯，落入深蓝。工作室的英文短文写阳光洒在山海之间，中文原文则点出人对自然的敬畏与热爱。至于海天在哪里交接，不妨循着色彩自己去找。',
        wuji(98,'Infinite, detail. Long bands of yellow and white descend between red and blue.','《无极》局部，红蓝之间垂落的黄白色带。')),
      part('Where the light catches','光停在凸起处',
        'The studio pairs two images in its account of firing, a painting and a flow of lava. The comparison comes into focus low in the composition. A pale, finely streaked passage seems to run past a bank of dark folds. The folds catch the light along their rims, and for a moment the direction of the light is as legible as the direction of the painted line.',
        '谈及烧制，工作室把绘画与熔岩并置。看画面下部，便能体会这个比喻。浅色细纹仿佛沿着深色褶皱流过，一道道凸棱的边缘映着光。顺着这些亮边看去，既能读出线条的走向，也能看出光从哪里来。',
        wuji(103,'Infinite, detail. Small yellow projections above fine grey lines.','《无极》局部，灰色细纹上方点点隆起的黄色。')),
      part('A small turn of yellow','一抹黄的转折',
        'In the full view it is easy to follow the great sweep of the composition and miss its smallest turns. In the penultimate photograph a yellow edge curls back on itself. The shadow inside that fold gives us a measure of depth that the dimensions of the panel alone cannot convey.',
        '看全图时，目光容易跟着大弧线走，错过极小的转折。原图组倒数第二幅里，一片明黄向内翻卷。折痕里的一道阴影，让人看见长宽尺寸之外的深度。',
        wuji(123,'Infinite, detail. A yellow curl among scattered points of red.','《无极》局部，红点间卷起的一抹黄。'))
    ],
    gallery:[
      wuji(99,'Infinite, detail. White breaks through a band of red.','《无极》局部，红色间透出的白。'),
      wuji(107,'Infinite, detail. An orange field edged in blue and white.','《无极》局部，蓝白围合的橙色。'),
      wuji(111,'Infinite, detail. Pale striations spread across a dark ground.','《无极》局部，深色底上散开的浅色细纹。'),
      wuji(115,'Infinite, detail. Light along the edges of dark folds.','《无极》局部，深色褶皱边缘的反光。'),
      wuji(119,'Infinite, detail. Yellow flecks against deep violet.','《无极》局部，深紫色中的黄点。'),
      wuji(127,'Infinite, detail. Orange and black sweep down towards blue.','《无极》局部，橙黑色弧线向下转入蓝色。')
    ],
    links:[['/works/qs-c-001/',t('Infinite in the Studio catalogue','工作室图册中的《无极》')],['/journal/yellow-in-blue-2018/',t('The earlier December photograph','12月较早刊出的全景照')],['/journal/new-year-panels-2018/',t('Infinite in the New Year greetings','新年贺词中的《无极》')]],
    sources:[annotated(source('Qiuli Si · WeChat · 27 May 2019','司秋利微信公众号 · 2019年5月27日',null,'司秋利当代陶瓷艺术《无极》 SiQiuli Contemporary Ceramic Art 《 Infinite 》','zh-Hans'),
      'Studio archive, pages 1–10. The May portfolio presents Infinite on its own, with nine details. The December 2018 greetings paired it with two other panels.',
      '工作室存档第1至10页。5月专篇收录《无极》全景与九幅局部。2018年12月的贺词则将它与另两幅瓷画并列。')]
  },
  {
    id:'passion-and-power-2019',date:'2019-05-25',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('Passion and Power, a diagonal in yellow','《激情与力量》：一道斜上的明黄'),
    description:t('A figure beside the frame gives Passion and Power its scale. Look into the rising band of yellow and slivers of blue appear between the folds.','画框旁的身影让人初识《激情与力量》的尺度。再看那道斜升的黄色，褶面之间还透出细细的蓝。'),
    hero:passion(58,'Qiuli Si, Passion and Power (激情与力量). The caption of 25 May gives 150 × 300 cm.','司秋利《激情与力量》全景，5月25日原文标注150 × 300厘米。'),
    sections:[
      part('Against the vertical','竖线之间',
        'Behind the frame, a row of upright bars divides the daylight into narrow strips. They make a quiet foil for the movement inside the frame. Yellow gathers at the lower left, then climbs towards the upper right, thinning to a few isolated marks as it goes.',
        '画框后，一排竖杆把日光分成细长的条带。衬着这些笔直的线，框内的动势格外鲜明。黄色从左下方聚起，斜向右上，越往高处越疏，最后只剩零星几笔。',
        passion(98,'Passion and Power, detail. The diagonal opens out into blue.','《激情与力量》局部，斜向上方渐渐散入蓝色的黄。')),
      part('Inside a stroke','一笔之内',
        'The short text that opens the portfolio traces passion from a dream to an act. The first close photograph offers a way to see that passage. What reads from across the room as a stroke of yellow has rims, openings and deep pockets of shade. Through one opening the blue of the surrounding field comes back into view.',
        '推文开篇从梦想写到行动。回看第一幅局部，远处看似一笔的黄，近处有了翻起的边沿、大小不一的孔洞和深浅各异的阴影。透过其中一处孔洞，又能望见周围的蓝。',
        passion(77,'Passion and Power, detail. Openings in the raised yellow surface.','《激情与力量》局部，黄色凸面上的孔洞。')),
      part('The quieter half','蓝白深处',
        'Away from the yellow, the spaces between marks become almost as interesting as the marks themselves. In one photograph a pale band threads its way through blue. In the next close views the blue breaks into dots, some so fine that the white seems to be gathering them up as it moves.',
        '离开明黄，点与点之间的空隙也耐人寻味。一条浅色带从蓝色中蜿蜒穿过。再靠近，蓝色散成密密疏疏的细点，仿佛被流动的白色一路卷起。',
        passion(110,'Passion and Power, detail. Blue dots and fine streaks on a pale ground.','《激情与力量》局部，浅底上的蓝点与细纹。'))
    ],
    gallery:[
      passion(78,'Passion and Power, detail. Dark blue spreading into white.','《激情与力量》局部，晕入白色的深蓝。'),
      passion(102,'Passion and Power, detail. A pale band across the blue.','《激情与力量》局部，横穿蓝色的浅色带。'),
      passion(106,'Passion and Power, detail. Red accents beside a block of yellow.','《激情与力量》局部，黄色块面旁的几点红。'),
      passion(114,'Passion and Power, detail. A raised yellow edge casts a shadow.','《激情与力量》局部，黄色翘边投下的阴影。')
    ],
    links:[],
    sources:[annotated(source('Qiuli Si · WeChat · 25 May 2019','司秋利微信公众号 · 2019年5月25日',null,'司秋利当代陶瓷艺术馆《激情与力量》','zh-Hans'),
      'Studio archive, pages 1–8. The dimensions refer only to the vertical panel pictured in this portfolio.',
      '工作室存档第1至8页。此处尺寸仅指本篇所示的竖幅作品。')]
  },
  {
    id:'tiankeng-2019',date:'2019-04-20',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('Stone from Space and the line that disappears','《天坑》：断而不断的线'),
    description:t('A pale thread disappears behind a ridge of blue. Where will it surface again? Ten close views follow the line across Qiuli Si’s Stone from Space.','一道浅色的线隐入蓝釉隆起处，又会从哪里浮现？循着十幅局部照片，细看司秋利《天坑》中时隐时现的线条。'),
    hero:tiankeng(39,'Qiuli Si, Stone from Space (天坑), framed view. The April caption gives 240 × 120 cm.','司秋利《天坑》带框全景，4月原文标注240 × 120厘米。'),
    sections:[
      part('Above the frame’s inner edge','越过画面上沿',
        'Start at the top of the photograph, where the blue rises to a peak against the pale surround. Just below it, a cluster of small hollows casts a patch of deep shadow. A few hold a glint of red or yellow. From a distance those points of light are easier to see than the rims around them.',
        '从照片上方看起。蓝色在浅色衬底上隆起一个尖峰。稍往下，一簇小小的凹穴聚成一片深影，几处穴心闪着红光或黄光。退远来看，先看见的是这几点亮色，随后才辨得出四周起伏的边缘。',
        tiankeng(96,'Stone from Space, detail of the upper edge against the mount.','《天坑》局部，衬底前起伏的上沿。')),
      part('Following a broken line','从一段线到下一段',
        'The studio’s April text draws attention to a particular quality of the line. The eye can follow it even where it breaks. Look at the pale loops on the right of the full view, then at the detail below. What looked like a single quick stroke broadens into a pool of cream, narrows to a filament and doubles back.',
        '4月的推文用“断而不断”形容《天坑》里的线。先看全景右侧的浅色回环，再看下方局部。远看像是一笔带过的地方，近看却铺开了一片乳白，渐渐收成细丝，又折了回来。',
        tiankeng(88,'Stone from Space, detail. Loops of pale glaze on deep blue.','《天坑》局部，深蓝底色上回旋的浅色釉线。')),
      part('A change of scale','夜色深处',
        'The writer likens the colours to the night sky and finds in them a sense of the mysteries of the universe. The photographs offer a way into that reading. In one view, a mesh of white stretches across dark folds. In the last, a single pale swirl fills almost the entire photograph. The frame has disappeared, along with any easy measure of distance.',
        '原文由画中的夜色联想到宇宙的奥秘。翻看这组照片，起初还能看见白线织成的网横跨深色褶面。到了最后一幅，一团浅色的回旋几乎占满镜头。画框退出了视野，远近也变得难以衡量。',
        tiankeng(114,'Stone from Space, the final detail in the April sequence.','《天坑》局部，4月图组最后一幅。'))
    ],
    gallery:[
      tiankeng(67,'Stone from Space, fine lines crossing violet ridges.','《天坑》局部，越过紫色凸棱的细线。'),
      tiankeng(92,'Stone from Space, a pale loop beside a dark fold.','《天坑》局部，深色褶面旁的浅色回环。'),
      tiankeng(97,'Stone from Space, red and yellow among the white threads.','《天坑》局部，白线间的红点与黄点。'),
      tiankeng(101,'Stone from Space, a violet edge above blue glaze.','《天坑》局部，蓝釉上方的紫色边缘。'),
      tiankeng(105,'Stone from Space, intersecting trails of white.','《天坑》局部，交叠的白色线迹。'),
      tiankeng(109,'Stone from Space, dark flecks in a lighter blue passage.','《天坑》局部，浅蓝釉面上的深色斑点。'),
      tiankeng(113,'Stone from Space, white glaze edged in blue.','《天坑》局部，白釉边缘的一线蓝。')
    ],
    links:[['/works/qs-c-008/',t('Stone from Space in the Studio catalogue','工作室图册中的《天坑》')]],
    sources:[annotated(source('Qiuli Si · WeChat · 20 April 2019','司秋利微信公众号 · 2019年4月20日',null,'司秋利当代陶瓷艺术馆--作品欣赏','zh-Hans'),
      'Studio archive, pp. 1–9. The post gives the English title as “Stone from the Space” and the dimensions as 240 × 120 cm. The Studio catalogue uses Stone from Space and lists 120 × 240 cm.',
      '工作室存档第1至9页。推文英文题名为“Stone from the Space”，尺寸标为240 × 120厘米。工作室图册采用“Stone from Space”，尺寸顺序为120 × 240厘米。')]
  },
  {
    id:'mountains-and-seas-2019',date:'2019-04-12',category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('Legends of the Mountains and Seas, in seven details','《山海经的传说》：七幅局部里的山海'),
    description:t('The studio opens its account of Legends of the Mountains and Seas with the myth of Pangu separating heaven and earth. In the photographs, even the hollow under a fold can look as deep as a valley.','工作室从盘古开天辟地讲起，引出司秋利的《山海经的传说》。镜头移近，瓷面上一道折边下的空隙也有了山谷的纵深。'),
    hero:mountains(62,'Qiuli Si, Legends of the Mountains and Seas (山海经的传说). The April portfolio records 240 × 120 cm.','司秋利《山海经的传说》，4月推文标注240 × 120厘米。'),
    sections:[
      part('Where a world begins','混沌初开',
        'The studio opens with Pangu, the giant who separates heaven and earth in Chinese creation myth. Mountains, rivers, strange valleys and unfamiliar beasts follow in quick succession. The title invokes the Shanhaijing, the Classic of Mountains and Seas. The photographs leave the reader to find a landscape in the ceramic itself.',
        '推文从盘古开天、混沌初开写起，山川河流、奇谷异兽接连出现。题名点出《山海经》，照片却把目光引向瓷面本身。顺着那些明暗交错的起伏看去，山谷在何处，水又流向哪里？',
        mountains(98,'Legends of the Mountains and Seas, a long sweep of blue beside the raised forms.','《山海经的传说》局部，凸起的形体旁，一抹蓝色横向铺开。')),
      part('The weight of a fold','折边之下',
        'In the full view, the right half of the panel seems to carry most of its weight. The first two details show how much open space lies within that mass. Dark strips turn outwards. Light catches their edges, picking out a succession of narrow openings between them.',
        '看全景，分量似乎都落在画面右半边。开头两幅局部却让人看到，这片稠密的深色里藏着许多空隙。几道暗色的薄边向外翻起，亮光沿着边缘走，照出其间一道又一道狭长的开口。',
        mountains(85,'Legends of the Mountains and Seas, overlapping folds seen from the side.','《山海经的传说》局部，斜看层叠的褶面。')),
      part('A line turns back','绕行的白线',
        'Farther into the sequence, a white line winds twice around a dark oval. One turn is broad and milky, the next almost transparent. Compare that small circuit with the great arc of blue on the left of the panel. A movement that spans much of the composition fits here into a single detail.',
        '再往后翻，一道白线绕着深色的椭圆形回旋。其间一段宽厚如乳，另一段薄得近乎透明。回看全景左侧那一大弧蓝色，原本横跨大半画面的动势，在这一小处也能看见。',
        mountains(94,'Legends of the Mountains and Seas, pale loops around a dark centre.','《山海经的传说》局部，绕着深色中心的浅色线圈。'))
    ],
    gallery:[
      mountains(64,'Legends of the Mountains and Seas, the first close view in the portfolio.','《山海经的传说》局部，原文第一幅近景。'),
      mountains(86,'Legends of the Mountains and Seas, ochre and red on a projecting ridge.','《山海经的传说》局部，凸棱上的赭黄与红色。'),
      mountains(90,'Legends of the Mountains and Seas, a pale opening between darker forms.','《山海经的传说》局部，深色形体间的一片亮色。'),
      mountains(102,'Legends of the Mountains and Seas, two curled edges against blue.','《山海经的传说》局部，蓝色背景前的两道卷边。')
    ],
    links:[['/journal/mountains-and-flight-2019/',t('The January portfolio · Mountains and flight','1月图志 · 从《山海经的传说》到《飞天》')]],
    sources:[annotated(source('Qiuli Si · WeChat · 12 April 2019','司秋利微信公众号 · 2019年4月12日',null,'司秋利当代陶瓷艺术作品欣赏','zh-Hans'),
      'Studio archive, pp. 1–7. The 2 January post lists 300 × 150 cm under the same Chinese title. Whether the two posts show the same panel remains unconfirmed.',
      '工作室存档第1至7页。1月2日推文中的同名作品标注为300 × 150厘米。两次刊载的是否为同一件作品，尚待核实。')]
  },
  {
    id:'eternity-2019', date:'2019-04-11', category:t('Selected works · Ceramic relief','单件与组作 · 陶瓷浮雕'),
    title:t('Eternity, seen from two angles','《永恒》：从正面到侧面'),
    description:t('Seen head on, a single band of red stretches across Eternity. Step to one side and it breaks into folds, each casting a shadow on the next.','正面看《永恒》，一抹红色横贯画面。移步侧看，红色分成一道道起伏，前一折的阴影落在后一折上。'),
    hero:eternity(38,'Qiuli Si, Eternity (永恒), 330 × 120 cm as captioned. Frontal view.','司秋利《永恒》，原文标注330 × 120厘米。正面。'),
    sections:[
      part('Across the frame','横贯画框',
        'Seen head-on, the red band holds the composition together. Its narrow ends lead the eye towards a broad, bright centre. Above and below it, the blue edges rise and fall against the dark mount. The straight edges of the frame make that irregular silhouette especially clear.',
        '迎面看去，红色从两端细窄处向中间铺开，到了画心，色泽愈加明亮。红带上下，蓝色的边缘在深色衬底上高低错落。外框横平竖直，越发衬出作品轮廓的起伏。',
        eternity(40,'Eternity, viewed along the relief from the left.','《永恒》，从左侧斜看浮雕的起伏。')),
      part('A thread of colour','循着一线颜色',
        'In the oblique photograph the nearest ridge hides part of the one behind it. The red seems to disappear and then resume a little further along. In the studio’s April account, the interweaving lines stand for continuity, a wish for good fortune and for life to flourish.',
        '从侧面看，近处的凸棱遮住了后面的一部分，红色也随之时隐时现。司秋利在4月的推文中，以纵横交错、连绵不断的画面寄托吉祥长久、生生不息的愿望。',
        eternity(67,'Eternity, detail. A diagonal streak of orange crosses the blue below the red.','《永恒》局部。红色下方，一道橙色斜穿蓝釉。')),
      part('What the close views reveal','近看蓝釉',
        'In the last two photographs, the long band slips out of view. A plume of blue opens into a scattering of gold-coloured flecks. In the next image the flecks gather again, where a fine dark line threads its way across the folds.',
        '最后两幅局部里，横贯全幅的红带退到视野之外。一抹蓝向上散开，尽头是细碎的金色斑点。下一幅中，金色又在褶面之间聚拢，一道细细的深色线条从中穿过。',
        eternity(71,'Eternity, detail of the blue glaze and gold-coloured specks.','《永恒》局部，蓝釉与金色斑点。'))
    ],
    gallery:[eternity(75,'Eternity, detail of the intersecting lines.','《永恒》局部，交错的线条。')],
    links:[['/journal/eternity-november-2019/',t('Compare the November portfolio titled Eternity · 310 × 150 cm','对照11月的同名图文《永恒》 · 310 × 150厘米')]],
    sources:[annotated(source('Qiuli Si · WeChat · 11 April 2019','司秋利微信公众号 · 2019年4月11日',null,'司秋利当代陶瓷艺术作品欣赏--永恒','zh-Hans'),'Studio archive, pp. 1–4. Two views of the panel and three details.','工作室存档第1至4页，作品全景两幅，局部三幅。')]
  },
  {
    id:'smooth-sailing-2019', date:'2019-01-07', category:t('Selected works · Porcelain painting','单件与组作 · 瓷板画'),
    title:t('Smooth Sailing, a New Year wish in porcelain','《一帆风顺》：瓷板上的新年祝愿'),
    description:t('In Chinese, a sail filled by a favourable wind is a wish for an easy passage. Qiuli Si sent that wish to friends in the opening days of 2019, painted on porcelain.','新年伊始，一句祝福如何入画？2019年初，司秋利将《一帆风顺》送到朋友们眼前，蓝釉中一道红色向上翻卷，渐渐隐入白色。'),
    hero:sailing(48,'Qiuli Si, Smooth Sailing (一帆风顺), porcelain painting, 50 × 100 cm as captioned.','司秋利《一帆风顺》，瓷板画，原文标注50 × 100厘米。'),
    sections:[
      part('A wish for the year ahead','新年寄语',
        'The Chinese title, Yifan fengshun, evokes a sail filled by a favourable wind. It is a familiar way to wish someone an easy passage through the year. In the studio’s opening photograph, the upright panel hangs against a wall of pale brick. A curling line of red rises through the blue and fades into white.',
        '“一帆风顺”，是司秋利在1月7日送给朋友们的新年祝福，也是这幅瓷板画的题名。开篇的照片里，竖幅挂在浅色砖墙上。视线顺着蓝色间蜿蜒的一线红向上走，渐渐进入一片白。',
        sailing(80,'Smooth Sailing, detail. White trails across a dark patch of glaze.','《一帆风顺》局部，深色釉面上的白色线迹。')),
      part('Colour in the kiln','入窑一色，出窑万彩',
        'The studio introduces the details with a potter’s saying about a single colour entering the kiln and a multitude emerging. In one photograph a pink lip curls over a pool of red. In another, a white loop encloses a blue so deep it looks almost black at the centre.',
        '原文以“入窑一色，出窑万彩”引出局部。镜头贴近，一道粉红的边缘从浓红处翻起。再换一处，乳白色围起一汪深蓝，到了中心，蓝得近乎墨色。',
        sailing(81,'Smooth Sailing, detail of a raised pink edge.','《一帆风顺》局部，微微翘起的粉红色边缘。')),
      part('A second drawing','釉面上的另一幅画',
        'Look through the colour and a finer drawing comes into focus. The studio compares the crackle to crab claws and fractured ice. Some lines run almost straight across the glaze. Others branch and turn, dividing the amber surface into small, uneven shapes.',
        '透过釉色，还有一层更细的线条。原文把这些开片比作蟹爪和冰裂。细看琥珀色的釉面，有的线近乎笔直，有的在半途分岔、转弯，把一片颜色分成大小不一的小块。',
        sailing(114,'Smooth Sailing, detail of the crackle in the glaze.','《一帆风顺》局部，釉面开片。'))
    ],
    gallery:[
      sailing(85,'Smooth Sailing, a white loop around deep blue.','《一帆风顺》局部，白色环绕深蓝。'),
      sailing(101,'Smooth Sailing, red and blue meeting along a violet edge.','《一帆风顺》局部，红蓝交界的一抹紫。'),
      sailing(105,'Smooth Sailing, a wider view of the pink fold.','《一帆风顺》局部，粉色褶面的周围。'),
      sailing(109,'Smooth Sailing, a curl of white above pink.','《一帆风顺》局部，粉色之上翻卷的白线。'),
      sailing(113,'Smooth Sailing, pale lines crossing the darker glaze.','《一帆风顺》局部，浅色线条穿过深色釉面。')
    ],
    sources:[annotated(source('Qiuli Si · WeChat · 7 January 2019','司秋利微信公众号 · 2019年1月7日',null,'司秋利当代陶瓷艺术','zh-Hans'),'Studio archive, pp. 1–8. One framed view and eight details.','工作室存档第1至8页，带框全景一幅，局部八幅。')]
  },
  {
    id:'roar-series-september-2019', date:'2019-09-24', category:t('Kuanglan · Ceramic relief','狂澜系列 · 陶瓷浮雕'),
    title:t('A curl of red above the arch','《狂澜系列》里越过拱顶的一抹红'),
    description:t('In Qiuli Si’s September photographs, a strip of red curls over the arched edge of a blue ceramic panel. Seven close-ups follow the changes in the surface below.','九月的《狂澜系列》图志里，一道红色的卷边探出蓝色瓷板的拱顶。沿着这道红往下看，七张近照展现了瓷面上细微的起伏。'),
    hero:roarSeptember(74,'Qiuli Si, Roar Series (狂澜系列), 88 × 117 cm. The upright panel in its rectangular frame.','司秋利《狂澜系列》，88 × 117厘米。竖幅作品带框全景。'),
    sections:[
      part('Two outlines','两道轮廓',
        'The frame gives the eye a straight line to measure against. Inside it, the blue of the panel rises to a shallow arch. Just as the curve reaches its highest point, a red fold breaks through. Follow it down and to the right, and the narrow strip opens into a broad ridge pierced by dark hollows.',
        '外框的上沿平直，衬出框内蓝色瓷板微微隆起的弧线。弧线到了最高处，一道红色褶边越出轮廓。视线顺着红色往右下方移，窄窄的一线逐渐铺成一片隆起的红，其间露出深暗的孔隙。',
        roarSeptember(124,'Detail of the red ridge. Small openings let the blue show through.','红色隆起处的局部，孔隙间透出蓝色。')),
      part('The depth of a fold','卷边有多深',
        'In the text that accompanied the photographs, the studio likened the relief to the uneven face of a rock. A turn of the camera brings that comparison into focus. Light catches a thin brown rim. Just inside its shadow, a spot of yellow gives a glimpse of the depth of the fold.',
        '随图刊出的短文写到岩石表面的深浅起伏。镜头靠近，一道棕褐色的薄边迎着光卷起，内侧落下一片浓影。暗处露出的一点黄，让人看出这道卷边有多深。',
        roarSeptember(89,'Detail of a hollow fold with a glint of yellow inside.','卷边局部，内侧亮着一点黄。')),
      part('Where the blue thins','蓝色渐淡处',
        'The studio also drew on the language of Chinese ink painting. Look just below the fold, where white threads divide and rejoin in the blue. In the closest view, the threads run past a small yellow square. Its crisp shadow brings the eye back to the physical surface of the ceramic.',
        '原文也谈到中国水墨的笔法。卷边下方，蓝色由浓转淡，白色细纹在其间时分时合。再看近处，几缕白纹从一小块方形的黄色旁流过。黄块下方一道清晰的影子，又把目光带回瓷面的起伏。',
        roarSeptember(111,'White tracery and a raised yellow square against blue.','蓝地上的白色细纹与凸起的黄色方块。'))
    ],
    gallery:[
      roarSeptember(88,'A fine web of white spreads above a dark oblong form.','深色长条形块面上方，白色细纹铺成一片网。'),
      roarSeptember(115,'Side view of the angular folds along the right edge.','从侧面看右缘棱角分明的褶皱。'),
      roarSeptember(119,'Small yellow projections cast short shadows over the pale blue.','浅蓝色上，几处黄色突起投下短短的影子。'),
      roarSeptember(123,'A violet edge catches the light beside a cluster of yellow.','几块黄色旁，一道泛紫的边缘映着光。'),
      roarSeptember(81,'Archival video still. The framed work seen between vertical slats.','原文视频静帧。竖向格栅之间的带框作品。')
    ],
    links:[['/series/roaring-waves/',t('Roaring Waves Series in the studio catalogue','工作室图册中的《狂澜系列》')],['/journal/flying-apsaras-2019/#story-images',t('The Jingdezhen Porcelain Expo team photograph shared by the June and September portfolios','六月与九月图志共同收录的景德镇瓷博会团队合影')]],
    sources:[annotated(source('Qiuli Si · WeChat · 24 September 2019, 03:30','司秋利微信公众号 · 2019年9月24日 03:30',null,'司秋利当代陶瓷艺术馆 SiQiuLi Contemporary Ceramic ART','zh-Hans'),
      'The September caption gives Roar Series and 88 × 117 cm. The May and August photographs show other compositions in the series. The archive preserves only a still from the video.',
      '九月原图注为《狂澜系列》、Roar Series、88 × 117厘米。五月与八月的图志呈现了系列中的其他构图。存档中的视频仅留静帧。')]
  },
  {
    id:'roar-series-august-2019', date:'2019-08-22', category:t('Kuanglan · Porcelain painting','狂澜系列 · 瓷板画'),
    title:t('Roar Series and the line of pale circles','《狂澜系列》里的一串浅色圆斑'),
    description:t('A string of pale circles climbs through the blue of Qiuli Si’s porcelain panel. To find its beginning, look just below the picture.','一串浅色圆斑从司秋利的蓝色瓷板上升起。要找它的起点，目光得先越过画面的下沿。'),
    hero:roarAugust(61,'Qiuli Si, Roar Series (狂澜系列), 147 × 215 cm. The full vertical composition in its frame.','司秋利《狂澜系列》，147 × 215厘米。竖幅，带框全景。'),
    sections:[
      part('Where the painting begins','画面从哪里开始',
        'A dark point dips into the gold of the surround, a little to the left of centre. In the close view, the straight edge of the picture runs behind it. Follow the point back up and the first pale shapes come into focus, each with a thick, irregular rim.',
        '画面下方偏左，一角深色的瓷探入金色衬边。靠近看，笔直的画边从它背后斜穿而过。沿着尖角往上，最初几块浅色渐渐看清了，四周各有一圈厚薄不匀的深色轮廓。',
        roarAugust(115,'Detail at the lower edge. The dark point extends over the surround.','下沿局部。深色尖角伸到衬边上。')),
      part('The space between circles','圆与圆之间',
        'Some of the circles touch. Others have a sliver of blue between them, just wide enough for a fleck of red or yellow. Seen together, their dark rims draw a single wavering line. Seen close up, each encloses its own little patch of mottled blue.',
        '有的圆斑彼此相接，有的只隔着一线蓝，恰好容下一点红或黄。退远看，深色边缘连成一道摇曳的线。凑近了，每一圈里又各有一小片深浅不一的蓝。',
        roarAugust(111,'Detail of the cluster, with scattered red and yellow accents.','圆斑聚集处的局部，红黄两色散落其间。')),
      part('Blue in the manner of ink','蓝色里的墨韵',
        'The studio’s August essay draws a parallel between Chinese ink painting and work on porcelain. Look at the blue beside the dark forms. A broad, pale wash narrows into fine threads as it meets the deeper colour. In the full view, that soft passage gives the eye a way out of the dense cluster and into the open blue above.',
        '八月的图文谈到中国水墨与瓷板画的关系。看深色块面旁的蓝，一大片淡色晕开，与浓蓝相接时又分出丝丝细纹。回到全景，目光正是顺着这片柔和的过渡，离开密集的圆斑，移向上方开阔的蓝。',
        roarAugust(80,'Detail of a pale wash meeting deep blue.','局部，淡色与浓蓝交汇。'))
    ],
    gallery:[
      roarAugust(81,'A pale line doubles back on itself beside a row of dark marks.','浅色线条在一列深色斑点旁回折。'),
      roarAugust(103,'A loop of white and grey with small red accents.','灰白色线条盘成一环，其间点着红色。'),
      roarAugust(107,'Deep blue, a dark branching edge and a few yellow flecks.','深蓝处，枝杈状的暗边与几点黄。'),
      roarAugust(116,'Two bright touches of yellow and red in an expanse of blue.','大片蓝色中，两处明亮的黄与红。'),
      roarAugust(120,'Dark angular forms frame a passage of white.','棱角分明的深色块面围出一片白。'),
      roarAugust(124,'Fine blue curls at the edge of a nearly black pool.','近黑的色块边缘，蓝色细纹打着旋。'),
      roarAugust(128,'A bright blue band across a darker field.','一带亮蓝横过暗色底面。'),
      roarAugust(70,'Archival video still. A pale loop beside a white disc.','原文视频静帧。浅色环线与一块白色圆斑。')
    ],
    links:[['/series/roaring-waves/',t('The studio catalogue’s Roaring Waves Series','工作室图册中的《狂澜系列》')],['/journal/flying-apsaras-2019/#story-images',t('The Jingdezhen Porcelain Expo team photograph also printed in August','八月图文亦收录的景德镇瓷博会团队合影')]],
    sources:[annotated(source('Qiuli Si · WeChat · 22 August 2019, 20:14','司秋利微信公众号 · 2019年8月22日 20:14',null,'司秋利当代陶瓷艺术 SiQiuli Contemporary ceramic art','zh-Hans'),
      'The August caption gives Roar Series and 147 × 215 cm. The May portfolios show different compositions. The archive preserves a still from the video.',
      '八月原图注为《狂澜系列》、Roar Series、147 × 215厘米。五月两篇图志所示构图各异。存档中的视频仅留静帧。')]
  },
  {
    id:'roar-may-2019', date:'2019-05-22', category:t('Kuanglan · Ceramic relief','狂澜系列 · 陶瓷浮雕'),
    title:t('The violet folds of Roar','《狂澜》下沿的紫色褶皱'),
    description:t('From a distance, the darkest blue in Qiuli Si’s Roar seems to gather at the bottom of the panel. A closer look reveals a succession of folds, each catching light along its crest.','远看司秋利的《狂澜》，最浓的蓝仿佛都沉到了画面下方。走近才看清，那里叠起一道道褶皱，每一道棱上都接住了一线光。'),
    hero:roarMay(43,'Qiuli Si, Roar (狂澜), 120 × 240 cm. Full view with a figure beside the frame.','司秋利《狂澜》，120 × 240厘米。带框全景，画框旁有人站立。'),
    sections:[
      part('A turn at the edge','下沿的一折',
        'The straight lower edge is easy to follow from the left. Just past the centre, it disappears behind a violet fold. In the close view, one lip curls towards us and another turns away. Between them, a narrow pocket of shadow gives a measure of the relief.',
        '从左向右看，画面下沿原是一条直线。刚过中点，直线便隐入紫色的褶皱背后。局部照片里，一道卷边朝向观者，另一道向里折去。两层之间那一小片阴影，让人看出浮雕的深浅。',
        roarMay(93,'Detail of Roar. Points of yellow rise between violet ridges.','《狂澜》局部。紫色棱脊之间，几点黄凸出瓷面。')),
      part('The quiet around a fold','褶皱周围的静处',
        'The studio’s account of the title speaks of the freedom of painting and of awe at the energy of the natural world. One of the most animated passages fits into a small stretch of blue. A silver-white form bends sharply back and forth. Around it the colour moves in much longer, gentler curves.',
        '谈到“狂澜”，原文写下作画时无拘无束的心境，也写对宇宙万物能量的敬畏。画里动势最鲜明的一处，只占了一小片蓝。银白色的形体接连急转，周围的蓝却绕出悠长、舒缓的弧线。',
        roarMay(69,'Detail of Roar. Silver-white folds against bands of blue.','《狂澜》局部。层层蓝色衬出银白的褶面。')),
      part('Two views, four days apart','相隔四天的两幅画面',
        'The studio published a panel of the same stated dimensions on 18 May. Compare the lower edges. In that photograph, a raised form crosses the border on the left. Here it falls to the right, beneath a widening fan of blue.',
        '5月18日的图志也标注了相同的尺寸。把两幅全景放在一起看，差别就在下沿。前一幅越出画边的部分偏左，这一幅则偏右，向上展开一片扇形的蓝。')
    ],
    gallery:[
      roarMay(70,'A hollow curl of red and cream against pale blue.','浅蓝底上，红与乳白相间的卷边围出一处空隙。'),
      roarMay(97,'A white curve and a pointed fold on the blue ground.','蓝底上的白色弧线与尖角状褶面。'),
      roarMay(98,'Circular detail as published, with orange and blue along the ridges.','原文所刊圆形局部，棱脊上橙蓝交错。'),
      roarMay(75,'Archival video still showing the fold across the lower border.','原文视频静帧，褶皱越过画面下沿。')
    ],
    links:[['/series/roaring-waves/',t('The Roaring Waves Series in the catalogue','图册中的《狂澜系列》')],['/journal/two-blue-panels-2018/#story-images',t('The Jingdezhen Porcelain Expo team photograph shared with the December portfolio','与十二月图志共用的景德镇瓷博会团队合影')]],
    sources:[annotated(source('Qiuli Si · WeChat · 22 May 2019, 01:32','司秋利微信公众号 · 2019年5月22日 01:32',null,'司秋利当代陶瓷艺术馆作品欣赏','zh-Hans'),
      'The caption on the first page gives the title Roar and the dimensions 120 × 240 cm. The circular view is a detail. The archive preserves a video still only.',
      '首页图注为《狂澜》、Roar、120 × 240厘米。圆形图为作品局部。存档中的视频仅留静帧。')]
  },
  {
    id:'roaring-waves-may-2019', date:'2019-05-18', category:t('Kuanglan · Ceramic relief','狂澜系列 · 陶瓷浮雕'),
    title:t('Roaring Waves, from the foot of the panel','从画面下沿看《狂澜系列》'),
    description:t('At the foot of Qiuli Si’s tall blue panel, a fold of ceramic slips across the lower edge. Look up from there and a broken trail of orange leads almost to the top.','司秋利这幅蓝色竖屏的下沿，一片卷曲的陶瓷探出了画面。从这里往上看，断续的橙色几乎一路引到顶端。'),
    hero:wavesMay(39,'Qiuli Si, Roaring Waves Series (狂澜系列). The May caption gives 120 × 240 cm. Frontal view with a woman beside the frame.','司秋利《狂澜系列》，五月图注为120 × 240厘米。正面全景，画框旁有人站立。'),
    sections:[
      part('A change of position','移步侧看',
        'In the first photograph, a woman stands to the left of the frame. Beside her, a cluster of blue and amber forms reaches down onto the pale surround. Move to the side, as the photographer does in the next view, and the edge of the frame narrows. Small points of light still pick out those folds against the blue.',
        '第一张照片里，一位女士站在画框左侧。就在她身旁，蓝色与琥珀色交叠成团，向下伸到浅色衬边上。跟着摄影者移到一侧，画框在视野中收窄，几处细小的反光仍把褶皱从蓝色中勾了出来。',
        wavesMay(74,'The framed work seen obliquely against the vertical slats.','竖向格栅前，侧看带框作品。')),
      part('What the title asks us to see','“狂澜”二字',
        'The studio’s text gives the series its English name, Roaring Waves. Its account of the Chinese title, Kuanglan, turns to the act of painting. It speaks of a passion for the work, the freedom to follow it and a sense of awe at the energy of the natural world. In the photographs, movement is easiest to follow in the quietest passages, where fine white strands bend around a few raised points of orange.',
        '原文把《狂澜系列》译作 Roaring Waves。说起“狂澜”，文字落笔在作画时的心境，写对绘画的热爱、无拘无束的自由，也写对宇宙万物能量的敬畏。照片里，动势反倒在清淡处最容易看清。几缕白色遇到凸起的橙点，便顺势绕出一道弧。',
        wavesMay(110,'A narrow vertical view of the pale currents and scattered orange accents.','竖向局部，浅色细纹间散落着橙色。')),
      part('The gap beneath the fold','褶皱下的空隙',
        'Seen close up, one blue fold has a bright amber rim. A sliver of darkness separates it from the panel behind it. Return to the opening photograph and look just above the lower frame. That small interval of shadow is enough to tell us how far the ceramic has come forward.',
        '贴近看，一处蓝色褶皱镶着明亮的琥珀色边缘。褶皱与背后的瓷板之间，留着一道暗隙。再看开篇全景，把目光落在下框的上方，便能从这一线阴影里辨出陶瓷向前探出的深度。',
        wavesMay(126,'A blue projection and the shadow between the two surfaces.','向外探出的蓝色折面与两层之间的暗影。'))
    ],
    gallery:[
      wavesMay(79,'Still from the one-minute video preview in the May post. A fold extends over the lower border.','五月原文所附一分钟视频的预览静帧。卷起的折面越过下沿。'),
      wavesMay(98,'Dark folds edged with amber and violet.','深色褶皱的边缘泛着琥珀色与紫色。'),
      wavesMay(102,'A fringe of white above a deep blue hollow.','深蓝凹处上方，白色散成细丝。'),
      wavesMay(106,'An oval of blue picked out with orange.','蓝色椭圆间点着橙色。'),
      wavesMay(117,'Fine, pale lines fan out across a mottled blue ground.','浅色细线在斑驳的蓝底上散开。'),
      wavesMay(118,'White streaks gathering beside a cluster of orange.','一簇橙色旁聚拢的白纹。'),
      wavesMay(122,'An isolated orange mark beside a pale vertical band.','浅色竖带旁，单独一点橙色。'),
      wavesMay(130,'The orange mark seen alongside the darker mass of relief.','稍退一步，橙点与深色浮雕一同入画。')
    ],
    links:[['/catalogue/page-16/',t('Roaring Waves Series on catalogue page 16','工作室图册第16页的《狂澜系列》')],['/journal/flying-apsaras-2019/',t('A separate June portfolio titled Flying Apsaras','另见六月图志《飞天》')],['/journal/two-blue-panels-2018/',t('The Jingdezhen team photograph shared with earlier portfolios','较早图志中收录的景德镇团队合影')]],
    sources:[annotated(source('Qiuli Si · WeChat · 18 May 2019, 00:50','司秋利微信公众号 · 2019年5月18日 00:50',null,'司秋利当代陶瓷艺术馆--《狂澜系列》','zh-Hans'),
      'The photograph shows a vertical panel. The May post prints 120 × 240 cm. Page 16 of the studio catalogue lists Roaring Waves Series at 240 × 120 cm. Both orders are preserved. The archived post retains a video still only.',
      '照片中为竖幅。五月原文标注120 × 240厘米，工作室图册第16页《狂澜系列》标注240 × 120厘米，尺寸顺序各依原载。存档仅保留视频预览静帧。')]
  },
  {
    id:'blue-rings-2019', date:'2019-03-13', category:t('Portfolio · Ceramic relief','作品图志 · 陶瓷浮雕'),
    title:t('A ring of blue, a scattering of yellow','蓝色的环，散落的黄'),
    description:t('At a distance, the dark centre of Qiuli Si’s horizontal panel seems to hold together in a single knot. Seven close views show where the blue opens up and light gets in.','远看，司秋利这件横幅瓷板画的深蓝色在中央绾成一个结。移近看，七幅局部一一展开，蓝色的缝隙里透进了光。'),
    hero:blueRings(55,'Qiuli Si, horizontal ceramic panel, 240 × 180 cm as published. Full view.','司秋利，横幅瓷板画，原文标注240 × 180厘米。全景。'),
    sections:[
      part('At the centre','从中心看起',
        'Follow the yellow. There is very little of it beside the red and blue, yet it draws a path around the centre. Up close, that path breaks into short bars and flecks. Some rest on the crests of the blue ridges. Others have settled in the spaces between them.',
        '不妨沿着黄色看。比起大片红蓝，黄只占了很小的地方，却在画面中央围出一条路。镜头一近，这条路便断成短线和小点。有的停在蓝色棱脊上，有的落在棱与棱之间。',
        blueRings(81,'The central rings, with yellow caught between the raised edges.','中央的环形结构，隆起的边缘间散着黄色。')),
      part('The colour of a hollow','一处凹面的颜色',
        'The March text associates blue with courage and justice, red with celebration and yellow with ease and joy. One photograph gives blue a remarkable range of its own. A rolled edge darkens almost to black at the lip, then turns pale and luminous inside the curve.',
        '三月的图文把蓝与勇敢、正义相连，把红写作喜庆，以黄点出轻松与快乐。再看一处翻卷的边缘，单是蓝就有许多层次。卷口浓得近乎墨黑，转到弧面内侧，却透出一汪明亮的浅蓝。',
        blueRings(77,'A blue lip curves over a lighter hollow.','深蓝的卷边下，凹面泛出浅蓝。')),
      part('Beyond the rings','环形之外',
        'At the outer edge, red spreads into the pale ground in branching streaks. From here, look back at the centre. Its outline is surprisingly hard to trace. A dark ridge runs out towards the red, turns and disappears beneath the next fold.',
        '到了外围，红色分出细细的枝杈，伸进浅色底子里。从这里回望中央，才发现很难一笔勾出那个结的轮廓。一道深色的棱伸向红色，转了个弯，又没入下一层褶皱。')
    ],
    gallery:[
      blueRings(71,'Red channels beneath a dark curved ridge.','深色弧形棱脊下的红色细流。'),
      blueRings(76,'A narrow fold trailing across blue and red.','一道窄褶横过蓝与红。'),
      blueRings(85,'Branches of red against pale blue and white.','浅蓝与白之间分岔的红。'),
      blueRings(86,'The transition from the raised centre to the paler edge.','从隆起的中央过渡到浅色边缘。'),
      blueRings(90,'A low view along parallel blue ridges.','低处望去，几道蓝色棱脊并行。')
    ],
    links:[['/journal/call-of-the-soul-2020/',t('Compare the composition in The Call of the Soul','对照《灵魂的呼唤》的构图')],['/journal/two-blue-panels-2018/',t('Another view of blue relief and the Jingdezhen team photograph','另看蓝色浮雕与景德镇团队合影')]],
    sources:[annotated(source('Qiuli Si · WeChat · 13 March 2019, 01:55','司秋利微信公众号 · 2019年3月13日 01:55',null,'司秋利当代陶瓷艺术馆--作品欣赏','zh-Hans'),
      'The March post gives no title. The January 2020 portfolio for The Call of the Soul shows a similar arrangement of rings but gives 270 × 200 cm. The two records do not establish whether this is the same object.',
      '三月原文未列作品名。2020年1月的《灵魂的呼唤》有相近的环形构图，所标尺寸为270 × 200厘米。仅据这两篇图文，尚不能确定是否为同一件作品。')]
  },
  {
    id:'red-through-blue-2019', date:'2019-01-05', category:t('Portfolio · Porcelain','作品图志 · 瓷板画'),
    title:t('A thread of white through red and blue','红与蓝之间的一线白'),
    description:t('Along the left edge of Qiuli Si’s tall porcelain panel, a white line doubles back on itself. It is fine enough to disappear when you step away. The studio’s photographs let us follow it into the relief.','司秋利这幅竖向瓷板画的左侧，一根白线来回盘绕。稍退几步，它就隐进了浓重的红蓝之间。循着工作室的镜头走近，线条有了起伏。'),
    hero:januaryDetail(54,'Qiuli Si, porcelain panel, 240 × 120 cm. Full framed view.','司秋利，瓷板画，240 × 120厘米。带框全景。'),
    sections:[
      part('An opening in the blue','蓝色里的一处空隙',
        'Start with the small patch of white near the upper left. Dark strokes cross it, then run into a broad sweep of red. Below them, a much finer line makes a long loop in the blue. For a moment the eye can follow a single mark without meeting another.',
        '先看左上方那一小片白。几道深色笔触从中穿过，没入大片鲜红。再往下，一根细得多的线在蓝底上绕了一个长圈。满幅交错的笔触到了这里，终于留出一点空隙，目光可以顺着一根线慢慢走。',
        januaryDetail(87,'The upper left, with a pale loop below the patch of white.','左上局部，白斑下方有一道浅色回环。')),
      part('A second kind of line','折边也能画出一条线',
        'Farther down, a dark fold projects from the surface. Light catches its narrow lip and draws a bright contour along it. Just inside that contour is a strip of shadow. Together they describe the thickness of the porcelain more clearly than the frontal view can.',
        '视线下移，深色的褶皱从瓷面上探出来。光沿着薄薄的折边勾出一道亮线，紧挨着它的内侧却是一带暗影。一明一暗之间，全景中难以分辨的厚度显了出来。',
        januaryDetail(109,'A raised fold seen along its narrow, illuminated edge.','侧看隆起的褶皱，薄边迎光。')),
      part('The colour at the edge','再看红蓝交界处',
        'In the last photograph a pale drop hangs in a field of red. A narrow white border winds down beside it, separating red from blue. Go back to the full panel and that border is almost invisible again. What remains is the impression of two colours pressing against one another.',
        '最后一幅局部里，一滴浅色悬在红中，旁边一道白边蜿蜒而下，将红与蓝隔开。回到全幅，那道边又几乎看不见了，只觉两种颜色紧紧相抵。',
        januaryDetail(149,'The last detail in the sequence. A pale teardrop beside a winding white edge.','图组末幅局部，蜿蜒的白边旁是一滴浅色。'))
    ],
    gallery:[
      januaryDetail(83,'A vertical passage from deep blue to a dark projecting form.','纵向局部，从深蓝看到深色凸起。'),
      januaryDetail(91,'Two narrow strokes above a pool of blue.','蓝色深处上方的两道细痕。'),
      januaryDetail(95,'A long, narrow view following the loops down the panel.','狭长的局部视图，沿着回环的线条向下看。'),
      januaryDetail(105,'Small red flecks on the inside of a dark fold.','深色折面内侧散落着红点。'),
      januaryDetail(113,'A dark pattern within the red.','红色里的深色纹理。'),
      januaryDetail(117,'A low view beneath an overhanging edge.','低处望向翻起的边沿下方。'),
      januaryDetail(118,'A yellow glint among dark ridges.','暗色起伏间闪出一点黄。'),
      januaryDetail(122,'A pale triangular fold beneath a band of red.','红带下方的浅色三角形折面。'),
      januaryDetail(123,'Dark lines crossing a silver-grey curve.','深色细纹穿过银灰色弧面。'),
      januaryDetail(127,'A pale crescent in red.','红色中一弯浅色月牙。'),
      januaryDetail(131,'Yellow flecks on a broad grey surface.','宽阔的灰色面上散着黄点。'),
      januaryDetail(135,'A pale ridge between red and deep blue.','红与深蓝之间的一道浅色棱脊。'),
      januaryDetail(136,'Two pale edges separated by shadow.','阴影隔开的两道浅色边缘。'),
      januaryDetail(140,'Bright fragments against finely mottled red.','细密斑驳的红底上散着亮色小块。'),
      januaryDetail(144,'Blue shadows between pale facets.','浅色折面之间的蓝色阴影。'),
      januaryDetail(148,'Touches of yellow along the red and blue boundary.','红蓝交界处的点点黄。')
    ],
    links:[['/journal/mountains-and-flight-2019/',t('Two other panels from the first week of January','一月初另两幅瓷板画')],['/journal/two-blue-panels-2018/',t('Blue relief and the Jingdezhen team photograph','蓝色浮雕与景德镇团队合影')]],
    sources:[annotated(source('Qiuli Si · WeChat · 5 January 2019, 01:01','司秋利微信公众号 · 2019年1月5日 01:01',null,'司秋利当代陶瓷艺术--作品欣赏','zh-Hans'),'The studio gives the dimensions in this order, without a title or year of creation. Its portfolio opens with a full view followed by nineteen details.','原文按此顺序标注画幅，未注明作品名与创作年份。全景之后附十九幅局部。')]
  },
  {
    id:'mountains-and-flight-2019', date:'2019-01-03', category:t('2–3 January · Studio portfolios','1月2日至3日 · 工作室图志'),
    title:t('From mountain ranges to a dragon in flight','从《山海经的传说》到《飞天》'),
    description:t('One blue panel draws the eye across a distant mountain range. The other sends it up a trail of gold. Two January portfolios find their starting points in the story of Pangu and the Book of Changes.','一幅引人横览山海，一幅让目光沿着金色的轨迹逐级而上。一月的两组蓝色瓷板画，分别从盘古开天的神话和《易经》中的飞龙说起。'),
    legacySections:[14, 15],
    hero:winter('03X53','Feitian (飞天), 300 × 150 cm according to the January portfolio.','《飞天》，1月3日图文标注300 × 150厘米。'),
    sections:[
      part('A landscape seen at arm’s length','近看山海',
        'The studio’s 2 January 2019 portfolio opens with Pangu, the giant who separates heaven and earth in Chinese myth. In the photograph of 《山海经的传说》, a dark mass gathers on the right of a long blue panel. It might be a mountain range seen across water. The next photograph brings us close enough to look into the hollow of a curled strip of ceramic. Its lip casts a shadow on the blue beneath it.',
        '2019年1月2日的《作品欣赏》从盘古开天讲起。《山海经的传说》横向展开，蓝色深处，暗色向右聚拢，远看像隔水相望的一带山峦。翻到下一张局部，目光竟能探进一道卷起的陶片里。卷边下方，蓝色的釉面上落着一道影子。'),
      part('The direction of flight','向上看',
        'On 3 January, the studio invoked the image of a dragon in flight from the Book of Changes to introduce Feitian (飞天). Here the photograph turns the eye upwards. A broken trail of gold rises through blue, thinning as it approaches a patch of white. In close view, small beads of blue stand out against a yellow-green fold. The movement of the whole picture depends on a succession of such small interruptions.',
        '1月3日，公众号借《易经》里“飞龙在天”的意象引出《飞天》。这一次，视线随着竖幅向上走。金色断断续续地穿过蓝色，越靠近上方那片白，越是疏落。局部照片中，黄绿色的褶面上凸起一颗颗蓝色小珠。远看一路上升的动势，近看却处处有停顿。'),
    ],
    gallery:[winter('03X66','Feitian, detail of the blue and yellow-green surface.','《飞天》，蓝与黄绿色釉面局部。')],
    sources:[
      annotated(source('Qiuli Si · WeChat · 3 January 2019','司秋利微信公众号 · 2019年1月3日',null,'司秋利当代陶瓷艺术--作品欣赏','zh-Hans'),'Feitian, full view and details.','《飞天》全景及局部。'),
    ],
  },
  {
    id:'new-year-panels-2018', date:'2018-12-31', category:t('30–31 December · Studio portfolios','12月30日至31日 · 工作室图志'),
    title:t('A New Year greeting in three panels','三幅瓷画贺新年'),
    description:t('In the closing days of 2018, the studio sent out two greetings. Both ended with the same auspicious pairing, a dragon and a phoenix in flight.','2018年最后两天，工作室接连发出两封贺词。从《无极》到《圣宴2018》，最后都以《龙凤呈祥》寄托新年的祝愿。'),
    legacySections:[12, 13, 17],
    hero:winter('30X90','Infinite (无极), 530 × 270 cm as captioned in the first greeting.','《无极》，首篇贺词标注530 × 270厘米。'),
    sections:[
      part('Why the dragon and phoenix come last','为何以《龙凤呈祥》压轴',
        'On 30 and 31 December 2018, Qiuli Si’s WeChat account sent out two New Year greetings. Both follow the same three paintings. The eye travels from the dark eddies of Infinite (无极) to a ridge of fiery red in Shengyan 2018 (圣宴2018), photographed behind a low barrier against pleated curtains. Dragon and Phoenix closes the sequence. The second greeting makes the choice clear. In Chinese tradition, the pairing of dragon and phoenix augurs good fortune.',
        '2018年12月30日和31日，司秋利微信公众号接连两次送上新年祝福。两篇都按同样的次序排了三幅瓷画。从《无极》深色的涡流移向《圣宴2018》，一脉火红沿着画面下方起伏。照片里，幕布垂落，画前横着一道矮栏。收尾的是《龙凤呈祥》。第二篇特意点出龙凤相伴的吉祥寓意，也道出了选这幅画压轴的用意。'),
      part('Where the blue breaks','蓝色的断处',
        'Across the five-metre span of Infinite, a passage of blue reads like a single sweep of the brush. Look again at the detail the studio paired with the painting on page 7 of its catalogue. Light catches the raised edges in small, separate flashes. The eye has to put that long stroke back together.',
        '横看五米多宽的《无极》，一片蓝仿佛一笔挥就。再看工作室图册第7页与全图并排的局部，光落在凸起的棱边上，一点一点，彼此分开。退远了看，目光才把这些亮处重新接成一笔。',
        catalogue('/catalogue/details/infinite-detail-01.webp','Infinite, detail of the glazed relief · Catalogue, p. 7','《无极》釉面浮雕局部，图册第7页')),
      part('The same panel, a day apart','同一幅《无极》，两种距离',
        'The second greeting takes a step back. A patch of sunlight falls across the ground in front of Infinite. The slant of the frame gives a sense of how far one might walk to follow the sweep of red from one end to the other.',
        '第二封贺词里的《无极》，镜头往后退了几步。阳光照在画前的地面上。顺着斜向远处的画框望去，仿佛能估量出，要从这片红色的一头走到另一头，得迈出几步。',
        winter('31X58','Infinite, an oblique view in the second greeting.','第二封贺词中的《无极》侧景。')),
    ],
    gallery:[winter('30X112','Shengyan 2018 (圣宴2018), 520 × 260 cm, photographed behind a low barrier.','《圣宴2018》，520 × 260厘米，画前可见矮栏。')],
    sources:[
      annotated(source('Qiuli Si · WeChat · 30 December 2018','司秋利微信公众号 · 2018年12月30日',null,'司秋利当代陶瓷艺术','zh-Hans'),'The first New Year greeting.','第一封新年贺词。'),
      annotated(source('Qiuli Si · WeChat · 31 December 2018','司秋利微信公众号 · 2018年12月31日',null,'司秋利当代陶瓷艺术','zh-Hans'),'A second view of Infinite.','另一视角的《无极》。'),
    ],
  },
  {
    id:'red-line-2018', date:'2018-12-21', category:t('21–23 December · Studio portfolios','12月21日至23日 · 工作室图志'),
    title:t('When a red line lifts off the porcelain','当一根红线离开瓷面'),
    description:t('Follow a fine red line across the white ground of Qiuli Si’s panel. It crosses another, doubles back, then stands tall enough to cast a shadow of its own.','循着瓷板上的一根红线看去，它与另一根线交错，折回，渐渐从白底上立起来，在身下投出一道影子。'),
    hero:decemberView('bX62','Qiuli Si, red and white porcelain panel suspended against a brick wall. Photograph marked 大地艺术中心.','司秋利，砖墙前悬挂的红白瓷板画。照片保留“大地艺术中心”水印。'),
    sections:[
      part('Where the white opens up','红线疏处',
        'Most of the weight of this wide composition rests low in the frame. Loops of red crowd together along the bottom, leaving an expanse of white above them on the right. Look into that opening. The fine diagonal strokes there carry the eye farther across the panel than the largest of the loops.',
        '这幅横向瓷板画的重心落得很低。下方，一圈圈红彼此挤靠，右上方却留出大片白。目光移到这片空处，几根细线斜斜穿过，比下方最大的圆环伸得还远。',
        decemberView('bX88','Fine lines crossing the white ground.','白底上斜向交错的细线。')),
      part('Inside a stroke','笔画里侧',
        'In the close-ups, a single stroke can have an inside and an outside. A bright rim runs round a small cylinder. Its inner wall darkens to crimson, while a faint wash of pink falls across the white beside it. The change in colour tells us how far the edge rises from the porcelain.',
        '移近看，一笔红竟有了里外之分。亮光沿着小小的筒口绕了一圈，内壁转入暗红，旁边的白地上又映出淡粉。顺着这一明一暗，便能看出这道边缘高出瓷面多少。',
        decemberView('bX66','An open cylinder with a narrow highlight on the rim.','敞开的筒口，边缘有一道细窄的亮光。')),
      part('A second look','同一幅画的另一个镜头',
        'Two days later the studio published a closer view of the frame. The open ring at lower left and the letters SQL at lower right make it easy to find our bearings again. This time the introduction pairs the warmth of red with the calm of a creamy white. The same sixteen details follow, from the first hollow curl to a pair of overlapping rings.',
        '两天后，工作室刊出另一张全景，画框占满画面。左下方的圆环、右下方的“SQL”依然清楚，循着它们，又能回到熟悉的位置。这一次，文字写到热烈的红与淡雅的奶白。随后仍是那十六幅局部，从中空的卷边，一直看到彼此相叠的圆环。',
        decemberView('cX71','Second framed view. The 23 December post gives 215 × 140 cm. Photograph marked 大地艺术中心.','另一张带框全景。12月23日原文标注画幅215 × 140厘米。照片水印为“大地艺术中心”。'))
    ],
    gallery:[
      decemberView('bX71','Two red folds meet beneath a diagonal band.','斜带下，两道红褶相接。'),
      decemberView('bX75','Red edges emerging from a milky white surface.','乳白色中露出红色的边。'),
      decemberView('bX76','A long arc enclosing a second stroke.','长弧围住另一道笔画。'),
      decemberView('bX80','A loop turns back towards its narrow end.','一圈红折回细窄的一端。'),
      decemberView('bX84','A small curl between two pools of white.','两片乳白之间的小卷。'),
      decemberView('bX92','Several bands cross in a tight cluster.','几道红带密密交叠。'),
      decemberView('bX96','Looking down into a red ring.','俯看红色圆环内侧。'),
      decemberView('bX100','Two slender loops among scattered drops.','点滴之间，两道细长的回环。'),
      decemberView('bX104','A folded edge narrowing to a point.','折边收成一个尖角。'),
      decemberView('bX108','Drops of red beside a twisted band.','扭转的红带旁散落着红点。'),
      decemberView('bX112','An opening between broad glossy folds.','光亮的宽褶之间留出一道空隙。'),
      decemberView('bX116','A thin line passing through a broad loop.','细线穿过宽大的圆环。'),
      decemberView('bX120','Highlights along the ridges of a red fold.','红色折面棱线上的高光。'),
      decemberView('bX121','Overlapping rings at the end of both sequences.','两篇图志都以交叠的圆环收尾。')
    ],
    links:[['/journal/yellow-in-blue-2018/',t('The morning’s blue and yellow portfolio','同日早晨的蓝与黄')],['/journal/porcelain-up-close-2018/',t('The porcelain surface, up close','走近瓷面')]],
    sources:[
      annotated(source('Qiuli Si · WeChat · 21 December 2018, 10:00','司秋利微信公众号 · 2018年12月21日 10:00',null,'司秋利当代陶瓷艺术--作品欣赏','zh-Hans'),'The article header reads 21 December, although the account index lists 23 December. The opening view shows the brick wall. All sixteen details are reproduced once across this essay and gallery.','正文页首为12月21日，账号列表显示12月23日。首图可见砖墙。两篇共用十六幅局部，本文不重复刊图。'),
      annotated(source('Qiuli Si · WeChat · 23 December 2018, 10:00','司秋利微信公众号 · 2018年12月23日 10:00',null,'司秋利当代陶瓷艺术--作品欣赏','zh-Hans'),'The second post supplies the measurement and a different framed view. Neither post names the work.','此篇另附画幅与不同的带框全景。两篇均未列作品名。')
    ]
  },
  {
    id:'yellow-in-blue-2018', date:'2018-12-21', category:t('Studio portfolio · Relief','工作室图志 · 浮雕'),
    title:t('A fold of yellow in a field of blue','一片蓝里，一折黄'),
    description:t('In the first photograph, a small patch of yellow holds the centre of a blue spiral. By the end of Qiuli Si’s sequence, you can see beneath its edge.','第一张照片里，一点黄落在蓝色旋涡的中心。翻到后面，连那一折黄底下的暗影也看得清了。'),
    hero:decemberView('aX66','A first close look at the yellow fold and the arc of blue around it.','镜头移近，蓝色弧线环抱着一折黄。'),
    sections:[
      part('Finding the fold','从全幅中找那一点黄',
        'Start at the left of the long panel. The blue curls inwards, tight around a spot of yellow. To the right, a band of white runs through red and opens into orange. Nine days after this photograph appeared, the studio used it again in a New Year greeting, this time with the title Infinite (无极).',
        '从横幅左边看起。蓝色越卷越紧，裹住中心的一点黄。往右，白线穿过大片的红，到了橙色处豁然舒展。这张全景照初刊时没有题名。九天后，工作室在新年贺词中再次刊出这张照片，图下注明《无极》。',
        picture('/press/december-2018/aX61.png','Full view, identified as Infinite in the greeting of 30 December. Qiuli Si, WeChat, 21 and 30 December 2018.','全景。12月30日贺词题作《无极》。司秋利微信公众号，2018年12月21日、30日。')),
      part('At the height of the surface','贴着瓷面看',
        'Lower the camera and the blue breaks into ridges. A streak of white narrows as it runs away from us. The dark form behind it stands high enough to hide part of the surface. Here the studio’s account of painting, modelling and firing comes into focus. Even the thinnest edge can interrupt a line of colour.',
        '视线一低，铺开的蓝便有了高低。一道白痕向远处收窄，后方深色的凸起遮住了部分瓷面。原文写到绘画、塑形与烧制，贴近看才明白，哪怕薄薄一道折边，也能让一笔颜色在眼前断开。',
        decemberView('aX71','A low view across the blue ridges.','低处望去，蓝色瓷面起伏成棱。')),
      part('Back to yellow','再看这一折',
        'The studio likens the meeting of paint and heat to molten rock. The photographs offer a quieter way to see what firing has fixed in place. Look at the narrow shadow between two yellow lips. Follow it back to the wider view and the little spot at the centre now has depth.',
        '原文借熔岩来写绘画与窑火的相遇。照片里，烧成后凝住的形态藏在更细微的地方。两层黄色薄边之间，夹着一道窄窄的阴影。循着它回看全幅，旋涡中心的那一点黄便有了深浅。',
        decemberView('aX102','The yellow edges seen from above, with flecks of orange below.','俯看黄色折边，下方散落着橙色斑点。'))
    ],
    gallery:[
      decemberView('aX72','A dark hollow bordered by red and amber.','红色与琥珀色之间的暗穴。'),
      decemberView('aX76','A pale blue streak below a broken ridge.','断续的凸棱下，一道浅蓝掠过。'),
      decemberView('aX80','Rectangles of light reflected in deep blue.','深蓝中映出几块方形亮光。'),
      decemberView('aX84','Gold glints along an upright fold.','立起的褶边闪着金光。'),
      decemberView('aX88','White channels winding through red.','白色细流在红色间蜿蜒。'),
      decemberView('aX92','A dark ribbon rises where orange meets blue.','橙蓝交界处，一条深色带子向上翻起。'),
      decemberView('aX93','A wider view of the bend from red into blue.','稍退一步看红色转入蓝色的弧线。'),
      decemberView('aX97','A pale pool inside a blue rim.','蓝色圈沿内的一汪乳白。'),
      decemberView('aX98','A long dark edge lifted above the blue.','深色长边悬在蓝色之上。'),
      decemberView('aX103','Interlocking folds seen against pale blue.','浅蓝色上交错的褶皱。')
    ],
    links:[['/journal/new-year-panels-2018/',t('The photograph in the New Year greeting','新年贺词里的全景照')],['/journal/infinite-2019/',t('Infinite in May 2019','2019年5月的《无极》')],['/journal/two-blue-panels-2018/',t('The team photograph shared with the earlier portfolio','两篇图志共用的团队合影')],['/journal/red-line-2018/',t('Red and white later that morning','当天稍后刊出的红与白')]],
    sources:[annotated(source('Qiuli Si · WeChat · 21 December 2018, 07:41','司秋利微信公众号 · 2018年12月21日 07:41',null,'司秋利当代陶瓷艺术--新作品欣赏','zh-Hans'),'One full view and thirteen details. The post gives no title or dimensions. The later identification applies to the opening photograph.','全景一张，局部十三张。此篇未标作品名或尺寸，后来的题名仅据全景照核对。')]
  },
  {
    id:'porcelain-up-close-2018', date:'2018-12-11', category:t('11–25 December · Studio portfolios','12月11日至25日 · 工作室图志'),
    title:t('The porcelain surface, up close','走近瓷面'),
    description:t('A strip of ceramic curls back on itself. The shadow beneath it is almost black. In December 2018 the studio brought the camera level with the surface of a newly fired panel.','一片薄瓷向内翻卷，下方的阴影近乎墨黑。2018年12月，工作室将镜头移到几乎与新出窑的瓷板齐平的位置。'),
    legacySections:[8, 9, 10, 11, 16],
    hero:winter('25X72','Dragon and Phoenix, detail of the red relief.','《龙凤呈祥》，红色浮雕局部。'),
    sections:[
      part('After the fair, a change of distance','展后，镜头走近瓷面',
        'On 11 December, Si’s WeChat account turned back to the kiln. The post 《司秋利当代陶瓷艺术——新作品》 gives the dimensions of a newly fired panel as 150 × 300 cm. In the photograph of the framed work, small rings gather at the left and a pale sweep rises at the right. A close-up brings the eye almost level with the surface. A thin edge doubles back on itself and casts a shadow deep enough to disappear into.',
        '12月11日，公众号《司秋利当代陶瓷艺术——新作品》把目光带回窑边。这件刚出炉的作品，画幅为150 × 300厘米。看带框的全景，左侧聚着一串串小小的圆环，右侧一道浅色向上扬起。再看标作“局部细节”的特写，视线几乎贴着瓷面，一道薄边翻折回来，底下投出一道深影。',
        decPlate('11X64','Qiuli Si, newly fired ceramic panel, 150 × 300 cm. Framed view.','司秋利，新出炉的陶瓷作品，150 × 300厘米，带框全景。')),
      part('A turn of orange','一抹翻卷的橙色',
        'The next morning, the portfolio 《司秋利当代陶瓷艺术》 opened with a vertical image. Si’s name runs down the margin. Against the blue, an orange curl catches the eye first. Follow the little flecks above it and the movement changes direction, fanning out into a pale arc that draws the eye back up the page.',
        '12月12日上午，《司秋利当代陶瓷艺术》以一张竖版图页开篇，右侧竖排着艺术家的名字。蓝色之中，最先映入眼帘的是一抹向内翻卷的橙色。顺着上方零星的亮点看去，目光又从卷曲处散开，沿着一道浅色弧线回到页首。'),
      part('A fold of yellow','蓝色深处的一折黄',
        'A small fold of yellow catches the eye at the heart of a deep blue swirl. Across the long panel, white threads wind through red towards a sweep of orange. In the studio’s WeChat portfolio of 21 December, Si likens the meeting of colour and fire to painting with molten rock. The introduction lingers on the time it takes to paint, model and fire a single piece.',
        '12月21日，司秋利微信公众号刊出的《新作品欣赏》中，横幅左侧一片深蓝回旋，中心折出小小一抹黄。几缕白线穿过红色，向右侧铺开的橙色游去。文中以绘画与熔岩的相遇形容创作，也写到一件作品从绘制、塑形到烧成所需的漫长时间。'),
      part('Red against porcelain','白瓷上的红线',
        'In another December portfolio, chains suspend a wide frame against a brick wall. On the white porcelain, thick red lines loop back on themselves. At the edges of these loops, the line breaks into fine sprays of colour. How long might such a fleeting gesture last? In the introduction to the 25 December portfolio, Si turns to that question, reflecting on the wish to give a painting a long life in porcelain.',
        '同月另一篇《作品欣赏》的照片里，砖墙前的链条悬着一副宽框。白瓷板上，粗重的红线回环交叠，到了圈沿，又散作飞溅的细点。落笔时的一瞬，能留存多久？12月25日的《作品欣赏》在开篇谈起了以瓷板留住画意的心愿。',
        winter('25X58','Dragon and Phoenix (龙凤呈祥). All three December posts caption this photograph 300 × 150 cm. The studio catalogue lists a work of the same title at 120 × 240 cm.','《龙凤呈祥》。12月25日、30日和31日所用的这张照片均标为300 × 150厘米。工作室图册另有同名记录，尺寸为120 × 240厘米。')),
      part('The rim of a fold','一道折边',
        'In the December photograph of Dragon and Phoenix, a red curl is easy to miss against the expanse of blue. The close-up gives it the proportions of a vessel. A bright lip catches the light, then disappears into the shadow of the next fold.',
        '在《龙凤呈祥》的全景中，一点红很容易隐没在大片蓝色里。镜头贴近，那道卷起的红边竟有了器皿口沿的样子。光落在凸起的薄边上，又消失在下一道褶皱的阴影中。'),
    ],
    galleryTitle:t('11 December · Sixteen details of the 150 × 300 cm panel','12月11日 · 150 × 300厘米瓷板的十六幅局部'),
    gallery:[
      decPlate('11X66','Detail of the 150 × 300 cm panel. A pale fold beside two blue rings.','150 × 300厘米瓷板局部。浅色褶皱旁的两枚蓝环。'),
      decPlate('11X71','A dark ridge seen at a low angle.','低处斜望一道深色凸棱。'),
      decPlate('11X75','A rounded form shifts from amber to blue.','圆弧表面由琥珀色转入蓝色。'),
      decPlate('11X79','A red edge curls into a tight spiral.','红色薄边向内紧卷。'),
      decPlate('11X83','Dark lines cross a pale, folded surface.','深色线条横穿浅色的折面。'),
      decPlate('11X87','Small open rings cluster on the blue ground.','一簇小环散落在蓝底上。'),
      decPlate('11X91','Yellow and blue meet along a broken edge.','黄与蓝在参差的边缘交汇。'),
      decPlate('11X92','A red fold rises behind dark ridges.','深色凸棱后方立起一片红。'),
      decPlate('11X96','Orange traces the crest of a low fold.','一线橙色勾出低矮的褶脊。'),
      decPlate('11X100','An oblique view across the broken surface.','斜望高低起伏的瓷面。'),
      decPlate('11X101','A banded ridge tapers towards the right.','带有条纹的凸棱向右收细。'),
      decPlate('11X105','A dark line curves around a pale pool.','深色线条绕过一片浅色。'),
      decPlate('11X106','Two adjacent folds seen from above.','俯看两片相邻的褶皱。'),
      decPlate('11X110','Fine lines cross an angular patch of white.','细线穿过一块棱角分明的白。'),
      decPlate('11X111','The shadow under a lifted edge.','翘起的薄边下方投出深影。'),
      decPlate('11X115','A final view along the ridges of the panel.','沿着瓷面起伏的棱线望去。')
    ],
    links:[['/journal/yellow-in-blue-2018/',t('The yellow fold in thirteen details','细看一折黄的十三幅局部')],['/journal/red-line-2018/',t('Both red and white portfolios','两篇红白瓷板图志')],['/journal/two-blue-panels-2018/',t('Two vertical panels and the shared Jingdezhen team photograph','两幅竖版瓷板与两篇推文共用的景德镇团队合影')]],
    sources:[
      annotated(source('Qiuli Si · WeChat · 11 December 2018','司秋利微信公众号 · 2018年12月11日',null,'司秋利当代陶瓷艺术——新作品','zh-Hans'),'One framed view and sixteen details. The studio gives the dimensions in this order and supplies no title.','原文按150 × 300厘米标注画幅，未列作品名。全景一张，局部十六张。'),
      annotated(source('Qiuli Si · WeChat · 25 December 2018','司秋利微信公众号 · 2018年12月25日',null,'司秋利当代陶瓷艺术--作品欣赏','zh-Hans'),'Dragon and Phoenix, full view and details.','《龙凤呈祥》全景及局部。'),
    ],
  },
  {
    id:'two-blue-panels-2018', date:'2018-12-06', category:t('Portfolio · Ceramic relief','作品图志 · 陶瓷浮雕'),
    title:t('Where blue ends and relief begins','两幅蓝色瓷板，越过边界的两种方式'),
    description:t('Look first at the lower edge. On one of Qiuli Si’s panels a dark fold dips below the blue rectangle. On the other, a flash of yellow breaks through at the left.','不妨先看下沿。一幅蓝色瓷板的深色褶皱探出底边，另一幅的明黄则从左侧跃出。'),
    hero:decPlate('06X60','First panel, full view. A pale streak descends between two blues.','第一幅全貌。两片深浅不同的蓝之间，垂下一道亮色。'),
    sections:[
      part('Where the light stops','光线止住的地方',
        'From a few steps away the bright passage down the first panel looks almost continuous. Up close it breaks into separate edges. One curls over like the lip of a shell. Its upper rim takes the light, while the hollow just below it falls into shadow.',
        '隔着几步看，第一幅画面中央的亮色几乎连成一片。走近了，才分得出一道道错落的边缘。其中一处像贝壳的唇口，薄边翻起，迎光的一线很亮，下面的凹处却隐入暗影。',
        pairedView(decPlate('06X76','Detail. A striped edge turns back above a dark recess.','局部。带有条纹的边缘翻折，露出下方的暗部。'),85)),
      part('A diagonal in yellow','循着斜线看',
        'In the second photograph of a complete panel, the eye travels the other way. Follow the yellow from the lower left towards the top right. What seems at first to be a single brushstroke is a succession of upright ridges, each casting a small shadow of its own.',
        '再看第二幅全景，视线转了方向。沿着左下角的黄色向右上方望去，远看像一笔扫过，近看却是一道道立起的棱，每一道都有自己的投影。',
        decPlate('06X88','Second panel, full view. The diagonal crosses the left edge of the blue field.','第二幅全貌。斜向的黄色越过蓝色画面的左缘。')),
      part('From colour to relief','从色彩到浮雕',
        'The studio describes a long sequence of painting, sculpting and firing. A photograph taken almost level with the yellow makes the sculpting especially clear. A thin wall rises from a pool of colour. Seen from the front again, it all but disappears into the diagonal.',
        '工作室写到从绘画、塑形到烧成所经历的漫长过程。镜头几乎贴着黄色的表面时，塑形的痕迹格外清楚。一片薄壁从色块间立起，退回正面再看，又几乎融进那道斜线。',
        decPlate('06X96','Detail. Light catches the tip of a raised yellow plane.','局部。黄色薄壁的尖端接住了光。')),
      part('The first panel, three months later','三个月后，再看第一幅',
        'In March the studio photographed the first panel more tightly within its frame. The orange curl at the left and the dark tip that dips below the blue are still there. The caption gives the dimensions for the first time in this pair of portfolios, 300 × 150 cm.',
        '三月再刊时，第一幅的画框几乎占满了照片。左侧那道橙色的卷边还在，底部的深色尖角依然探出蓝色之外。这次图注写明画幅为300 × 150厘米。',
        marchView(55,'The first panel in the March portfolio, 300 × 150 cm. Full framed view.','三月图志中的第一幅瓷板画，画幅300 × 150厘米。带框全景。')),
      part('Following the orange','循着橙色走近',
        'The March text draws attention to kiln effects, the changes in colour and surface that occur during firing. Look at the orange on the folded edge. In one photograph it runs in thin streaks across a broad curve. In the next, a little upright catches so much light that its tip appears almost white.',
        '三月的推文谈到窑变，也就是烧制过程中色泽与表面发生的变化。细看卷边上的橙色，一幅里，细细的橙纹横过宽阔的弧面。换个角度，一小片竖起的薄边迎着光，尖端亮得近乎白色。',
        marchView(84,'Orange streaks across a pale, curving surface.','浅色弧面上的橙色条纹。'))
    ],
    gallery:[
      marchView(94,'A small upright form framed by curving ridges.','弧形棱脊围住一处小小的凸起。'),
      pairedView(decPlate('06X63','Pale folds tipped with orange against deep blue.','深蓝衬出褶皱边缘的橙色。'),93),
      pairedView(decPlate('06X68','Two dark ledges seen from above.','从上方看两道深色的凸棱。'),98),
      pairedView(decPlate('06X72','A passage of orange dissolves into small flecks.','橙色在边缘散成细点。'),106,true),
      pairedView(decPlate('06X80','Blue lines follow the bends of a pale ridge.','蓝线沿浅色凸起转折。'),102,true),
      pairedView(decPlate('06X84','A broken line of pale beads against blue.','蓝底上断续排列的浅色珠点。'),89,true),
      decPlate('06X92','Yellow edges enclose small pockets of blue.','黄色的边缘围出一小块一小块蓝。'),
      decPlate('06X100','A pale line curls beneath two projecting forms.','两处凸起下方，一根浅色线条回旋。'),
      decPlate('06X104','The team at the Jingdezhen ceramics expo. A photograph shared by both December posts.','景德镇瓷博会团队合影。两篇十二月图志均刊有这张照片。')
    ],
    links:[['/journal/porcelain-up-close-2018/',t('Look across the horizontal panel of 11 December','再看12月11日的横幅瓷板')],['/journal/guangzhou-art-fair-2018/',t('The earlier appearance of the opening photograph','首图在11月的刊载记录')]],
    sources:[annotated(source('Qiuli Si · WeChat · 6 December 2018','司秋利微信公众号 · 2018年12月6日',null,'司秋利当代陶瓷艺术--新作品欣赏','zh-Hans'),'The 10 am portfolio gives no individual titles or dimensions. The opening view also appeared on 26 November.','上午10时发布。原文未列两幅作品的名称和尺寸，开篇照片亦见于11月26日的推文。'),
      annotated(source('Qiuli Si · WeChat · 8 March 2019, 19:34','司秋利微信公众号 · 2019年3月8日 19:34',null,'司秋利当代陶瓷艺术馆--作品欣赏','zh-Hans'),'The March caption gives 300 × 150 cm for the first panel only. The six details shared with December have links to the March photographs in their original orientations.','三月图注所标的300 × 150厘米仅对应第一幅。两篇共用的六幅局部，可从图注打开三月原图，保留当时的朝向。')]
  },
  {
    id:'jingdezhen-ceramics-expo-2018', date:'2018-11-14', category:t('Interview','访谈'),
    title:t('Painting with fire: a 2018 interview from Jingdezhen','以火作画：景德镇的一篇2018年访谈'),
    description:t('What happens to a painter’s brushstroke in a kiln? At the Jingdezhen International Ceramics Expo, Qiuli Si discussed the journey from splashed ink to porcelain.','一笔落下，入窑后会有怎样的变化？在景德镇国际陶瓷博览会期间，司秋利谈起从泼墨到瓷板画的探索。'),
    hero:catalogue('/artworks/infinite.webp','Infinite, a large ceramic panel from 2018','《无极》，2018年大尺幅陶瓷作品'),
    gallery:[picture('https://i2.chinanews.com/simg/2018/181018/89910600.jpg','Opening of the 2018 Jingdezhen International Ceramics Expo · Jiang Tao / China News Service','2018年景德镇国际陶瓷博览会开幕 · 姜涛 摄，中国新闻网刊载')],
    sections:[
      part('Ceramics as a painted surface','瓷板作为绘画表面',
        'In the interview published on Sohu, Si discusses how he adapted brushwork and splashed ink to ceramic panels. He describes high-temperature firing as part of the act of painting, with molten material introducing variations in colour and surface. The interview traces his shift toward ceramics to his desire for a more durable medium and recounts the trial and error of developing large panels.',
        '在搜狐刊载的访谈中，司秋利谈到自己如何在陶瓷表面运用水墨的用笔与泼墨手法。他将高温烧制视为绘画过程的一部分，熔融材料会在窑内改变色彩及表面肌理。报道将他转向陶瓷与追求更长久的绘画媒材相联系，也回顾了研发大幅瓷板时的反复试验。'),
      part('Scale at the expo','博览会上的尺度',
        'The article singles out a 5.2 × 2.6 metre panel at the Jingdezhen International Convention and Exhibition Center. Infinite, illustrated above, is a separate reference from the studio catalogue and offers an example of Si’s large-format work from the same year.',
        '报道特别提到在景德镇国际会展中心展出的一幅5.2 × 2.6米瓷板。上图《无极》取自工作室图册，作为司秋利同年大尺幅创作的参考。'),
      part('A butterfly and a crater','一只蝴蝶与一座天坑',
        'Four times the width of a small square painting, the long edge of Stone from Space (天坑) stretches to 240 cm. Both works appear in Qiuli Si’s 14 November 2018 WeChat report on the expo. The square, 《扑花蝴蝶若知人》, measures just 60 cm on each side. In the portfolio published on 18 November 2018, Si identifies both as works shown at Jingdezhen. Look across the blue of the larger panel and the eye keeps catching on little ridges of white.',
        '《扑花蝴蝶若知人》是幅边长60厘米的小方画。《天坑》的长边恰好能排下四幅这样的方画。司秋利在2018年11月14日的微信公众号瓷博会报道中刊出两件作品，又在2018年11月18日的作品选中逐一注明它们曾在景德镇展出。目光沿着《天坑》的蓝色移去，不时会被一道道白色的凸棱牵住。',
        catalogue('/artworks/tiankeng-panel.webp','Stone from Space (天坑), 2018. Studio catalogue photograph. The expo report gives the dimensions as 240 × 120 cm.','《天坑》，2018年。工作室图册作品照，瓷博会报道标注尺寸为240 × 120厘米。')),
      part('Where the surface rises','画面隆起处',
        'In the expo report, a second look at 《太空中的风花雪夜》 takes us close enough to see the surface rise. The caption asks how a painter might achieve that depth in oils or on paper. Si’s 16 November portfolio makes the same shift in scale with Feast 2018 (圣宴2018). First comes the full sweep of a panel measuring 520 × 260 cm, then a detail in which the relief itself becomes the subject.',
        '瓷博会报道刊出《太空中的风花雪夜》全貌后，又把镜头推近，借局部的起伏追问，油画或纸上绘画如何表现这样的厚度？11月16日，司秋利在《司秋利当代陶瓷艺术》中也这样安排了《圣宴2018》的图版。先看一幅520 × 260厘米的大画，再看局部，浮雕般的肌理成了主角。'),
      part('Before a panel stands upright','瓷板立起来以前',
        'On 18 October 2018, Jiang Tao photographed the opening of the Jingdezhen fair for China News Service. A quieter photograph from Si’s studio changes the angle of view. Large panels lie flat on low platforms, with space to walk between them. In the foreground a cluster of dark, raised forms catches the overhead light. Imagine standing at the opposite edge of that panel. What looks like a horizon from here would be at your feet.',
        '2018年10月18日，中新社记者姜涛拍下景德镇瓷博会开幕的场景。换到司秋利的制作间，观看瓷板的角度也变了。几块大板平放在低矮的台面上，板与板之间留着过道。近处，一簇深色的凸起映着顶光。试着想象自己绕到瓷板对面，眼前那条像地平线一样的远边，就到了脚下。',
        catalogue('/catalogue/details/jingdezhen-studio-08.webp','Production room, Jingdezhen. Studio photograph, date unknown.','景德镇制作间。工作室档案照，拍摄日期未详。')),
      part("Inside the studio",
        "走进工作室",
        "The fair report gives the dimensions of a finished panel. The studio archive offers a different starting point. Its sequence ends with the production room and the kiln, two places where the scale of a painting becomes a question of making, moving and firing clay.",
        "展会报道给出了一件成品的尺寸。工作室图册的最后两幅照片让人从另一个角度看这个数字。在制作间与窑炉之间，一幅画的大小关系到泥坯如何成形、搬运和烧制。",
        catalogue("/catalogue/details/jingdezhen-studio-09.webp","Kiln at the Jingdezhen studio.","景德镇工作室窑炉。")),
    ],
    links:[['/works/qs-c-001/',t('Read the record for Infinite','查阅《无极》档案')],['/catalogue/jingdezhen-studio/',t('Jingdezhen studio archive','景德镇工作室档案')]],
    sources:[
      annotated(jingdezhen,'The original interview includes Si’s remarks about high-temperature firing and the 5.2 × 2.6 metre panel at the fair.','原访谈收录司秋利对高温烧制的看法，并介绍陶博会上的5.2 × 2.6米瓷板。'),
      annotated(source('Yidao Academy, via Sohu · On ceramic technique','艺道书院 · 当代陶瓷艺术的创新','https://www.sohu.com/a/257941043_713703'),'A separate profile about the development of his ceramic techniques.','另一篇介绍其陶瓷技法发展经过的报道。'),
      annotated(source('China News Service · Jingdezhen expo photo report','中国新闻网 · 景德镇陶博会图集','https://www.chinanews.com/tp/2018/10-18/8653386.shtml'),'Jiang Tao’s photographs of the opening and other booths at the same fair.','姜涛拍摄的同届陶博会开幕及其他展位。'),
    ],
  },
  {
    id:'beijing-art-expo-2018', date:'2018-09-18', category:t('Art fair','艺博会'),
    title:t('Ceramic relief at the Beijing Art Expo','北京艺术博览会上的陶瓷浮雕'),
    description:t('Visitors to the 21st Beijing Art Expo could read a wish for longevity in Qiuli Si’s porcelain. The artist wrote the character 寿 in liquid clay, giving the brushstroke a physical presence.','在第21届北京艺术博览会上，司秋利以瓷浆写下一个“寿”字。走近《福寿齐天》，可以看到笔画如何在瓷面上隆起。'),
    hero:catalogue('/artworks/dragon-and-phoenix.webp','Dragon and Phoenix, a 2018 studio catalogue reference','《龙凤呈祥》，2018年工作室图册作品'),
    gallery:[
      picture('https://n.sinaimg.cn/collect/transform/483/w550h733/20180918/qR1A-hiixpup0701367.jpg','An interview with the artist’s representative at the fair · Sina Collectibles','记者在艺博会现场采访艺术家经纪人 · 新浪收藏'),
      picture('https://n.sinaimg.cn/collect/transform/300/w550h550/20180918/xHey-hikxxna2417677.jpg','Blossoming Rose, ceramic panel, 50 × 50 cm · Sina Collectibles','瓷板画《绽放的玫瑰》，50 × 50 厘米 · 新浪收藏'),
      picture('https://n.sinaimg.cn/collect/transform/300/w550h550/20180918/bwSc-hikxxna2417697.jpg','Transformation into a Butterfly, ceramic panel, 100 × 100 cm · Sina Collectibles','瓷板画《化茧成蝶》，100 × 100 厘米 · 新浪收藏'),
    ],
    sections:[
      part('Showing porcelain at the fair','艺博会上的瓷板作品',
        'Over four days the Beijing Art Expo drew some 38,000 visits to the China International Exhibition Center, according to Sina Collectibles. Its account of Qiuli Si’s display singles out Fushou Qitian (福寿齐天). To write the character for longevity, Si used a slurry of clay. The stroke stands proud of the panel, so that light and shadow help to shape the writing.',
        '据新浪收藏报道，为期四天的北京艺术博览会在中国国际展览中心迎来约3.8万人次。报道特别提到司秋利的《福寿齐天》。他用瓷浆书写“寿”字，笔画高出瓷面，光影也就参与了字形的变化。'),
      part('Looking closely at relief','细看堆雕与釉色',
        'Look at the gold-coloured ridges against cobalt in Dragon and Phoenix. The studio catalogue photograph of this work from the same period helps explain how a raised stroke can catch light along one edge and cast a shadow along the other.',
        '在同期作品《龙凤呈祥》中，金橙色的棱线从钴蓝釉面上浮起。借工作室图册里的这张照片，可以细看凸起的一笔如何一侧迎光，另一侧留下阴影。'),
      part('One purchase, seven pieces','一笔交易中的七件作品',
        'Sina Collectibles reports that an American collector acquired two original works and five ceramic panel derivatives at the fair. The reported RMB 1.673 million covers all seven pieces. The report gives no individual price for either original.',
        '据新浪收藏报道，一位美国藏家在展会上购入两件原作和五件瓷板衍生品。报道所列167.3万元人民币为七件合计金额，未单列两件原作各自的价格。'),
    ],
    links:[['/journal/happiness-and-longevity-2019/',t('Look closely at Happiness and Longevity','细看《福寿齐天》')],['/works/qs-c-004/',t('Dragon and Phoenix · work record','龙凤呈祥 · 作品档案')]],
    sources:[annotated(expo,'Fair coverage with works shown, a reported sale and photographs of several ceramic panels.','艺博会报道，包含参展作品、成交报道及多件瓷板画照片。')],
  },
];
