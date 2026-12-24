import { bilingual as t } from './catalogue.mjs';

const source = (name, nameZh, url, headline, language) => ({ name:t(name,nameZh),url,headline,language });
const annotated = (reference,en,zh) => ({ ...reference,note:t(en,zh) });
const picture = (src, en, zh) => ({ src, caption:t(en,zh) });
const part = (en,zh,bodyEn,bodyZh,image) => ({title:t(en,zh),body:t(bodyEn,bodyZh),image});
const catalogue = (image,en,zh) => picture(image,en+' · Studio catalogue',zh+' · 工作室图册');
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
    'Five large-scale original ceramic works by Qiuli Si are planned for an outdoor exhibition at Baker House in Ithaca, New York, in January 2027. In the video, Richard Baker introduces the project.',
    '2027 年 1 月，司秋利的五件大型陶瓷原作计划在纽约州伊萨卡市康奈尔大学贝克之家户外展出。理查德·贝克在视频中介绍了此次展览计划。',
  ),
  caption:t(
    'Baker House described the planned presentation in its Instagram post as bringing $25 million worth of art from China.',
    'Baker House 在 Instagram 帖文中表示，计划展出的中国艺术作品价值共计2,500万美元。',
  ),
};

export const stories = [
  {
    id:'youjing-shanghai-jiahe-2026', date:'2026-12-17', category:t('Auction diary · Shanghai','拍卖纪事 · 上海'),
    title:t('Qiuli Si’s Youjing at Shanghai Jiahe’s evening sale','司秋利《幽静》亮相上海嘉禾当代艺术夜场'),
    description:t('Three months after its exhibition at Tai Art Museum, Qiuli Si’s 2022 ceramic work appeared as Lot 0732 in Shanghai Jiahe’s autumn auction.','继9月在上海泰美术馆展出后，司秋利于2022年创作的《幽静》以第0732号拍品亮相上海嘉禾秋拍。'),
    hero:picture('/press/jiahe-2026.webp','The auction room at Shanghai Jiahe’s 2026 autumn sale. Photograph courtesy of Qiuli Si Studio.','上海嘉禾2026秋季艺术品拍卖会现场。图片由司秋利工作室提供。'),
    facts:[
      [t('Work','作品'),t('Youjing (幽静), 2022','《幽静》，2022年')],
      [t('Medium','材质'),t('Ceramic and mixed media','陶瓷、综合材料')],
      [t('Dimensions','尺寸'),t('190 × 280 cm','190 × 280 厘米')],
      [t('Lot','拍品编号'),t('0732','0732')]
    ],
    sections:[
      part('From the museum to the saleroom','从泰美术馆到嘉禾夜场',
        'Shanghai Jiahe presented Youjing on 17 December 2026 in Jiahe Times, its evening sale of 20th-century and contemporary art. The catalogue traces the work back to Measuring Fire, Qiuli Si’s exhibition at Tai Art Museum in Shanghai, which opened on 16 September.',
        '2026年12月17日，《幽静》登上上海嘉禾《Jiahe Times》二十世纪及当代艺术夜场。翻开拍卖图录，作品的展览记录指向同年9月16日在上海泰美术馆开幕的「丈量之火」。'),
      part('A change of distance','走近《幽静》',
        'From across the room, blue and violet run into one another along the uneven outline of the ceramic panel. Closer up, the eye settles on a patch of ochre at the centre. Fine lines thread between raised dots. A passage that looked like a wash of colour from a few steps away begins to read as relief.',
        '隔着几步看，蓝与紫沿着瓷板不规则的边缘洇开。走近一些，视线会落在画面中央的黄褐色上。细线穿过一颗颗凸起的圆点，远看连成一片的色泽，在眼前有了高低。')
    ],
    links:[['/exhibitions/shanghai-tai-art-museum/',t('Measuring Fire at Tai Art Museum','回看泰美术馆「丈量之火」展览')]],
    sources:[source('Artron · Lot 0732','雅昌拍卖图录 · 第0732号拍品','https://auction.artron.net/paimai-art5271870732?platform=tulu&os=android','司秋利 2022年作 幽静','zh-Hans'),
      source('Shanghai Jiahe · Evening sale on Artron','上海嘉禾 · 雅昌夜场图录','https://auction.artron.net/special_detail/PZ2101056'),cns]
  },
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
      part('The moment the exhibition opened','开幕那一刻',
        'In the opening photograph, eight people stand across a stage, each reaching back towards the exhibition title. The characters stretch almost the full width of the group. Behind them, red and blue sweep past the lettering. Qiuli Si’s account published the photograph on 19 September 2026, three days after the opening. The accompanying report looks back over more than ten years of work on the panels.',
        '开幕照里，八个人在台上一字排开，各自伸手触向身后的展览题字。红与蓝从字间穿过，「丈量之火」四个字几乎横跨整排人。9月16日开幕后第三天，司秋利在微信公众号发表《丈量之火｜司秋利巨幅陶瓷艺术展上海泰美术馆启幕》，刊出这张照片，也提到这批巨幅瓷板背后十余年的创作。'),
      part('A room-sized canvas','走进巨幅瓷板',
        'Viewed across the gallery, the panels read as broad fields of colour. Up close, the same surfaces break into ridges, changes in glaze and smaller passages of colour. Du Xiyun organized the exhibition around this shift in distance, making the movement of the viewer part of the experience.',
        '远看，瓷板上的色域和走势构成整体。走近以后，视线才会停在隆起的浮雕、釉色的变化与细碎的色点上。杜曦云以尺度为线索策划展览，让观众的移动成为观看的一部分。'),
      part('Weight and scale in the gallery','展厅中的重量与尺度',
        'In Wang Ji’s report for China News Service, curator Du Xiyun contrasted the ease of resizing digital images with the physical presence of a ceramic panel. He emphasized its weight and the irreversibility of firing, alongside the chance effects that make individual surfaces difficult to reproduce.',
        '在中国新闻网记者王笈的报道中，策展人杜曦云将屏幕图像的随意缩放与瓷板的实体感相对照。他谈到作品的重量、烧制的不可逆，以及窑变带来的偶然效果，这些都使作品表面难以被原样复制。'),
      part('What the kiln leaves behind','窑火留下的痕迹',
        'In this practice, firing changes the image. Heat alters the relationship between the relief, the glaze and the ceramic body. The report describes temperature, firing time, shrinkage and cracking as contributors to the finished surface. China News Service reported a panel reaching 8.8 × 2.8 metres.',
        '在司秋利的创作中，烧制也在改变画面。高温让浮雕、釉料与瓷胎发生变化。报道介绍了温度、烧制时长、收缩与裂隙如何共同塑造最终的表面。中国新闻网报道，其中巨幅瓷板达8.8 × 2.8米。',
        picture('https://i2.chinanews.com.cn/simg/ypt/2026/260917/47357b3e-3cfe-4334-a87a-7a38fbffe74f_zsite.jpg','A ceramic panel in the Shanghai installation. Photograph by Wang Ji, China News Service.','上海展览现场的一件瓷板作品。中国新闻网记者王笈摄。')),
      part('From the gallery to the catalogue','从现场到作品档案',
        'The studio catalogue takes the same close-looking approach. Its images document how a raised contour or a pool of glaze can change the way a viewer reads a large panel. Explore the series and individual records below for a closer view.',
        '工作室图册提供了另一种近看的方式。随着视线落到局部，凸起的轮廓和釉料形成的色块，会重新组织对整幅瓷板的理解。下方可继续浏览相关系列与单件作品档案。'),
      part("Five metres of colour, a single ridge of glaze",
        "从五米长卷到一道釉脊",
        "A screen gives a photograph of a whole panel and a photograph of a few centimetres of glaze the same width. Try reading these two images from page 7 of the studio catalogue in succession. In Infinite, the eye travels along 5.30 metres of ceramic. Patches of orange interrupt the broad sweep of cobalt. Choose one of those interruptions before moving closer.",
        "屏幕上，整幅瓷板和一小块釉面的照片可以一样宽。试着依次看工作室图册第7页的两张图。在横跨5.30米的《无极》上，目光沿钴蓝色的走势移动，几处橙色将它截断。先选定一处，再靠近看。",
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
    links:[['/works/qs-c-008/',t('Stone from Space · compare both views','《天坑》· 对照两种视图')],['/journal/youjing-shanghai-jiahe-2026/',t('Youjing · from Tai Art Museum to Shanghai Jiahe','《幽静》· 从泰美术馆到上海嘉禾')],['/series/wind-and-snow/',t('Wind and Snow Night Series in Space','太空中的风花雪夜系列')],['/works/qs-c-001/',t('Infinite · work record','无极 · 作品档案')]],
    sources:[
      annotated(cns,'Wang Ji’s opening report covers the panels’ scale and Du Xiyun’s account of viewing them in person.','王笈的开幕报道介绍瓷板尺度及杜曦云对现场观看的解读。'),
      annotated(source('China News Service · Reprint on Sohu','中国新闻网 · 搜狐转载','https://www.sohu.com/a/1077373416_123753'),'A second place to read the same report in Chinese and see its two installation photographs.','可阅读同一报道的中文转载及两张展览照片。'),
      annotated(tai,'A listing for the exhibition at Tai Art Museum.','上海泰美术馆本次展览的展讯。'),
      annotated(source('Half Day Off Ceramics · Exhibition overview','半日闲陶艺 · 展览综述','https://www.halfdayoff-studio.com.tw/tao-yi-news/%E4%B8%8A%E6%B5%B7%E6%B3%B0%E7%BE%8E%E8%A1%93%E9%A4%A8%E5%B1%95%E5%87%BA%E5%8F%B8%E7%A7%8B%E5%88%A9%E5%B7%A8%E5%B9%85%E9%AB%98%E6%BA%AB%E7%93%B7%E6%9D%BF%E7%95%AB%E4%B8%88%E9%87%8F%E4%B9%8B%E7%81%AB%E6%8C%91%E6%88%B0%E6%A5%B5%E9%99%90%E5%B0%BA%E5%BA%A6'),'A ceramics studio’s overview focusing on the challenges of large-format porcelain.','陶艺工作室对展览及巨幅瓷板工艺难点的综述。'),
    ],
  },
  {
    id:'laba-biennial-2024', date:'2024-08-14', category:t('Recognition','艺术荣誉'),
    title:t('Qiuli Si receives LABA Biennial recognition','司秋利获LABA双年展艺术荣誉'),
    description:t('The Los Angeles Beverly Arts festival named the ceramic artist a 2024 Blue-Chip Artist at a Beverly Hills ceremony.','洛杉矶比佛利艺术双年展国际艺术节在比佛利山庄举行活动，向陶瓷艺术家司秋利颁发2024年度Blue-Chip Artist荣誉。'),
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
        'The Beverly Arts reports that LABA honoured Si at a luncheon at Circa 55, the restaurant at The Beverly Hilton. Karen Cantrell, Todd Williamson and Joey Zhou hosted the event. The report says more than 20 judges approved the award. Si presented examples of his work and thanked the organizers and guests.',
        '据The Beverly Arts报道，LABA在比佛利希尔顿酒店的Circa 55餐厅举行午宴及颁奖活动，由Karen Cantrell、Todd Williamson和周正共同主持。报道称，奖项获20余名评委表决通过。司秋利展示作品，并向主办方与来宾致谢。',
        labaImage('85f111242ba546cba96a9eb86c997942~mv2.png','Qiuli Si presents his work to the luncheon guests','司秋利向午宴嘉宾展示作品')),
      part('From Jingdezhen to the Vatican','从景德镇到梵蒂冈',
        'The award coverage traces Si’s ceramic research back to 2015 and highlights a porcelain panel measuring 8.7 × 2.8 metres and just 16 mm thick. It recalls his 2018 exhibition in Jingdezhen and the Vatican collection of the work the report calls Benevolence, listed as Kindheartedness in the studio catalogue.',
        '获奖报道回顾司秋利自2015年以来的陶瓷研发，提到一块长8.7米、宽2.8米、厚仅16毫米的瓷板。报道也回顾其2018年景德镇展出及作品《仁爱》入藏梵蒂冈的经过，并以Benevolence指称这件作品。',
        labaImage('cb1bc958f20f448792f281a5464f521f~mv2.png','A display at the luncheon showing Si’s Vatican visit and artwork','午宴现场展板上的梵蒂冈访问及作品图像')),
      part('Guests and organizers','到场嘉宾与主办方',
        'The photographs also record guests from art, film and music, including collector Homeria Goldstein, filmmaker Harrison Engle, curator Issa Ababseh and singer Chris Mann. The Beverly Arts credits the announcement to a release prepared by Monica Matulich of PR Hollywood.',
        '照片还记录了来自艺术、电影和音乐领域的嘉宾，包括收藏家Homeria Goldstein、电影人Harrison Engle、策展人Issa Ababseh及歌手Chris Mann。The Beverly Arts注明，文章依据PR Hollywood的Monica Matulich撰写的新闻稿。'),
    ],
    links:[['/journal/kindheartedness-vatican-archive/',t('Kindheartedness and the Vatican Museums','《仁爱》与梵蒂冈博物馆')],['/journal/jingdezhen-ceramics-expo-2018/',t('The Jingdezhen interview','景德镇访谈')]],
    sources:[annotated(labanews,'The award announcement includes the hosts and guests, a profile of the artist and eight photographs by John R. Invina.','获奖报道介绍了主办方、到场嘉宾及艺术家的创作，并刊有John R. Invina拍摄的八张照片。')],
  },
  {
    id:'kindheartedness-vatican-archive', date:'2023-03-17', category:t('From the archive','档案故事'),
    title:t('Kindheartedness and the Vatican Museums collection','《仁爱》与梵蒂冈博物馆收藏'),
    description:t('Sina News reported that the Vatican Museums added Qiuli Si’s ceramic relief Kindheartedness to its permanent collection in 2019. Its coverage also documents the artist’s 2022 visit.','新浪新闻报道，梵蒂冈博物馆于2019年将司秋利的陶瓷浮雕《仁爱》纳入永久收藏。报道还记录了艺术家2022年的梵蒂冈之行。'),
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
        'The March 2023 report, credited by Sina News to Xin Shixian, relates the acquisition to the wider attention Si’s ceramic panels received following the 2018 Jingdezhen expo. It dates the collection decision to 2019 and shows Si in Italy in 2022 signing paperwork related to the collection. The accompanying images include a collection certificate, a letter of thanks and an interview with Vatican media in the Sistine Chapel.',
        '这篇由新浪新闻刊载、署名来源为新视线的2023年3月报道，将作品入藏置于司秋利瓷板画在2018年景德镇陶博会受到关注的背景下。报道称，《仁爱》于2019年入藏，并刊有司秋利2022年在意大利签署相关文件的照片。随文图像还包括收藏证书、感谢信，以及他在西斯廷教堂接受梵蒂冈媒体采访的画面。'),
      part('The catalogue record','图册中的作品',
        'The studio catalogue identifies Kindheartedness as a 2019 ceramic work, measuring 380 × 180 cm. The photograph shows a vertical relief whose warm passages stand out against a deep blue ground.',
        '工作室图册将《仁爱》记录为2019年陶瓷作品，尺寸为380 × 180厘米。图中作品为竖幅浮雕，暖色在深蓝底色上尤为醒目。'),
      part('The work’s theme','作品主题',
        'The report describes the relief as an appeal to solidarity and peace through compassion. It situates the work within Si’s effort to bring sculpted forms, painted colour and ceramic surface texture together on a single panel.',
        '报道将这件浮雕的主题概括为用仁爱促进团结与和平，也将作品放在司秋利探索瓷板语言的背景下，介绍他如何在同一块瓷板上结合立体塑形、绘画色彩与陶瓷肌理。'),
      part('From painting to large-scale ceramics','从绘画到巨幅陶瓷',
        'Sina’s profile traces Si’s background as a painter in Beijing and the ceramic research team he formed in 2015. It describes the team’s experiments with materials and shaping methods, including a panel measuring 8.7 × 2.8 metres and 16 mm thick. The report also connects Kindheartedness with a 2022 Vatican commemorative release and reproduces an image of the issue.',
        '新浪刊文回顾了司秋利在北京从事绘画以及2015年组建陶瓷研发团队的经历，并介绍团队对材料和塑形方法的探索，其中包括一块长8.7米、宽2.8米、厚16毫米的瓷板。报道也将《仁爱》与梵蒂冈2022年的纪念发行联系起来，并刊载相关图像。'),
    ],
    links:[['/works/qs-c-007/',t('Kindheartedness · work record','仁爱 · 作品档案')],['/catalogue/vatican-archive/',t('Vatican visit and documents','梵蒂冈访问与文献')]],
    sources:[annotated(sinaVatican,'The report covers the 2019 collection, the 2022 visit and the documents and photographs reproduced on this page.','原文报道2019年作品入藏、2022年的访问，以及本页所载相关文献与照片。')],
  },
  {
    id:'anima-mundi-coin', date:'2022', category:t('Design and objects','设计与物件'),
    title:t('Anima Mundi and the Vatican’s five-euro issue','Anima Mundi与梵蒂冈五欧元纪念币'),
    description:t('Numismatic sources trace the imagery of a 2022 Vatican commemorative issue to a work by Qiuli Si.','钱币资料将梵蒂冈2022年一枚纪念币的图像灵感追溯至司秋利的作品。'),
    hero:coinImage('va5','Reverse of the 2022 Vatican five-euro coin','2022年梵蒂冈五欧元纪念币背面'),
    gallery:[coinImage('va52','Obverse showing the coat of arms of Pope Francis','纪念币正面的教宗方济各纹章')],
    sections:[
      part('The source of the imagery','图案的灵感来源',
        'Numista and Numismática Visual both identify Qiuli Si’s Anima Mundi as the inspiration for the Vatican City five-euro issue. The design is associated with Laudato Si’ and a theme of harmony in creation.',
        'Numista与Numismática Visual均将司秋利的Anima Mundi列为梵蒂冈五欧元纪念币的图案灵感。相关设计联系到《愿祢受赞颂》所讨论的受造世界及其和谐。'),
      part('Reading the record','查阅图像记录',
        'Numista lists the collector’s coin as 32 mm across, with 18 g of .925 silver and a proof mintage of 4,300. Its obverse carries Pope Francis’s coat of arms. Numismática Visual notes that the reverse includes the opening words of the Canticle of the Creatures.',
        'Numista记载，这枚精制纪念币直径32毫米，以925银制成，重18克，发行量4,300枚。正面为教宗方济各的纹章。Numismática Visual指出，背面刻有《受造物颂歌》的起首语。'),
    ],
    links:[['/catalogue/vatican-archive/',t('Explore the studio documents','浏览工作室文献')]],
    sources:[
      annotated(coinAnnouncement,'Spanish-language announcement with the release schedule, design and images of both faces.','西班牙语发行报道，含发行时间、设计说明及正反面图像。'),
      annotated(numista,'Catalogue record with the coin’s metal, size, weight, inscriptions and mintage.','钱币目录条目，记载材质、尺寸、重量、铭文及发行量。'),
    ],
  },
  {
    id:'maryland-cultural-exchange-2020', date:'2020-09', category:t('Cultural exchange','文化交流'),
    title:t('A studio contribution to relief efforts in Maryland','工作室参与马里兰州医疗物资援助'),
    description:t('Qiuli Si worked with Karina Hou and community groups on a July 2020 donation of 100,000 KN95 masks and 3,000 bottles of hand sanitizer to Maryland and Montgomery County.','2020年7月，司秋利与Karina Hou及当地社团合作，向马里兰州和蒙哥马利县捐赠10万只KN95口罩及3,000瓶免洗手消毒液。'),
    hero:catalogue('/catalogue/details/peace-and-medical-donations-03.webp','Photograph from the Maryland donation record','马里兰州捐赠记录照片'),
    sections:[
      part('A collaboration across communities','跨社区协作',
        'The Organization of Chinese American Women’s September newsletter records that Hou and local community leaders presented the supplies on July 10 for frontline pandemic response. It names the museum among the participating organizations and describes their work to source and ship supplies. NextShark’s coverage also records the involvement of local health officials and community organizations.',
        '美华妇女会2020年9月通讯记载，Karina Hou与当地社区代表于7月10日交接物资，用于疫情一线防护。通讯将司秋利当代陶瓷艺术馆列为参与机构之一，并回顾物资的采购及跨境运输。NextShark的报道也记录了当地卫生部门及社区机构的参与。'),
      part('The studio’s photographic record','工作室的影像记录',
        'The studio catalogue brings this episode into its wider record of cultural and charitable activity. Individual photographs and source captions are available in the archive.',
        '工作室图册将这次捐赠编入文化交流和公益活动记录。独立照片及图册图注可在档案页浏览。'),
    ],
    links:[['/catalogue/peace-and-medical-donations/',t('View the photographs','查看档案照片')]],
    sources:[annotated(source('NextShark · Ryan General','NextShark · Ryan General','https://nextshark.com/chinese-american-community-aryland-ppe-donation','Chinese American Community Provides 100,000 Face Masks in One of Maryland’s Largest Donations','en'),
      'Ryan General’s reporting names the community partners and reproduces the governor’s statement about the donation.','Ryan General的报道列出参与社团，并刊载马里兰州州长办公室对捐赠的声明。')],
  },
  {
    id:'songzhuang-arts-festival-2019', date:'2019-10-05', category:t('Festival programme','艺术节档案'),
    title:t('Contemporary ceramics at the Songzhuang Arts Festival','宋庄文化艺术节上的当代陶瓷'),
    description:t('The 2019 festival programme listed a Qiuli Si contemporary ceramics exhibition at the artist’s venue in Songzhuang.','2019年宋庄文化艺术节展讯将司秋利当代陶瓷艺术展列入活动安排。'),
    hero:catalogue('/catalogue/details/beijing-museum-09.webp','Aerial view of the Beijing Museum of Contemporary Ceramics','北京当代陶瓷艺术馆鸟瞰'),
    gallery:[picture('https://k.sinaimg.cn/n/collect/transform/492/w550h742/20190930/80be-ifffquq2932810.jpg/w700d1q75cms.jpg?by=cms_fixed_width','Poster for the 2019 Songzhuang Cultural Arts Festival · Sina Collectibles','2019年宋庄文化艺术节海报 · 新浪收藏')],
    sections:[
      part('A local festival programme','艺术区的展览安排',
        'The published programme gives 5–13 October for the 11th Songzhuang Cultural Arts Festival in Tongzhou, Beijing. The organizers drew together 14 institutions for a programme about art’s role in society. Sina’s listing names Si’s own contemporary ceramics museum as the host of his exhibition, alongside ink painting, regional artists’ exhibitions and documentary displays elsewhere in the district.',
        '公开展讯显示，第十一届宋庄文化艺术节于10月5日至13日在北京通州宋庄举行。本届艺术节围绕艺术参与社会建设展开，共有14家艺术机构参与。新浪展讯列明，司秋利当代陶瓷艺术展由其当代陶瓷馆呈现，同期其他场馆也安排了水墨、本土艺术家作品及文献展。'),
      part('Reading a circular relief','沿着《轮回》的边缘',
        'The festival programme names the ceramics exhibition at Si’s museum. For a closer look at his work that year, consider Reincarnation, dated 2019 in the studio catalogue. Its edge bends in and out around the blue field. Start with the red ridge at the top, then follow the darker rim down either side. A fleck of yellow draws the eye back towards a burst of red at the centre.',
        '艺术节展讯列出了司秋利当代陶瓷馆的展览。要细看他这一年的创作，可以从工作室图册中标为2019年的《轮回》入手。蓝色釉面四周，轮廓时而收进，时而向外鼓起。从上方一道红色的隆起出发，沿两侧深色边缘往下看，一抹黄色又把目光引向中央绽开的红色。',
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
    id:'jingdezhen-ceramics-expo-2018', date:'2018-11-14', category:t('Interview','访谈'),
    title:t('Painting with fire: a 2018 interview from Jingdezhen','以火作画：景德镇的一篇2018年访谈'),
    description:t('At the Jingdezhen International Ceramics Expo, Si reflected on what firing adds to a painted image.','在景德镇国际陶瓷博览会期间，司秋利谈及窑火如何参与绘画创作。'),
    hero:catalogue('/artworks/infinite.webp','Infinite, a large ceramic panel from 2018','《无极》，2018年大尺幅陶瓷作品'),
    gallery:[picture('https://i2.chinanews.com/simg/2018/181018/89910600.jpg','Opening of the 2018 Jingdezhen International Ceramics Expo · Jiang Tao / China News Service','2018年景德镇国际陶瓷博览会开幕 · 姜涛 摄，中国新闻网刊载')],
    sections:[
      part('Ceramics as a painted surface','瓷板作为绘画表面',
        'In the interview published on Sohu, Si discusses how he adapted brushwork and splashed ink to ceramic panels. He describes high-temperature firing as part of the act of painting, with molten material introducing variations in colour and surface. The interview traces his shift toward ceramics to his desire for a more durable medium and recounts the trial and error of developing large panels.',
        '在搜狐刊载的访谈中，司秋利谈到自己如何在陶瓷表面运用水墨的用笔与泼墨手法。他将高温烧制视为绘画过程的一部分，熔融材料会在窑内改变色彩及表面肌理。报道将他转向陶瓷与追求更长久的绘画媒材相联系，也回顾了研发大幅瓷板时的反复试验。'),
      part('Scale at the expo','博览会上的尺度',
        'The article singles out a 5.2 × 2.6 metre panel at the Jingdezhen International Convention and Exhibition Center. Infinite, illustrated above, is a separate reference from the studio catalogue and offers an example of Si’s large-format work from the same year.',
        '报道特别提到在景德镇国际会展中心展出的一幅5.2 × 2.6米瓷板。上图《无极》取自工作室图册，作为司秋利同年大尺幅创作的参考。'),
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
    description:t('A 2018 fair report highlighted Si’s use of porcelain panels as a surface for painting and sculptural relief.','2018年的艺博会报道关注了司秋利如何在瓷板上结合绘画与浮雕。'),
    hero:catalogue('/artworks/dragon-and-phoenix.webp','Dragon and Phoenix, a 2018 studio catalogue reference','《龙凤呈祥》，2018年工作室图册作品'),
    gallery:[
      picture('https://n.sinaimg.cn/collect/transform/483/w550h733/20180918/qR1A-hiixpup0701367.jpg','An interview with the artist’s representative at the fair · Sina Collectibles','记者在艺博会现场采访艺术家经纪人 · 新浪收藏'),
      picture('https://n.sinaimg.cn/collect/transform/300/w550h550/20180918/xHey-hikxxna2417677.jpg','The ceramic panel blossoming rose, 50 × 50 cm · Sina Collectibles','瓷板画《绽放的玫瑰》，50 × 50 厘米 · 新浪收藏'),
      picture('https://n.sinaimg.cn/collect/transform/300/w550h550/20180918/bwSc-hikxxna2417697.jpg','The ceramic panel transformation into a butterfly, 100 × 100 cm · Sina Collectibles','瓷板画《化茧成蝶》，100 × 100 厘米 · 新浪收藏'),
    ],
    sections:[
      part('Showing porcelain at the fair','艺博会上的瓷板作品',
        'Sina Collectibles reported on Si’s presentation at the 21st Beijing Art Expo, held at the China International Exhibition Center. The report singles out the panel 福寿齐天, in which Si used ceramic slurry to write the character 寿, meaning longevity. It also reports that one American collector acquired two original works and five ceramic-panel derivatives for a combined RMB 1.673 million at the fair.',
        '新浪收藏报道了司秋利在中国国际展览中心举办的第21届北京艺术博览会上的作品。报道特别介绍了《福寿齐天》，司秋利以陶瓷料浆书写“寿”字，将书法与立体塑形结合起来。报道还称，一位美国藏家在展会上以合计167.3万元人民币购藏了两件原作和五件瓷板衍生作品。'),
      part('Looking closely at relief','细看堆雕与釉色',
        'The studio catalogue supplies a close view of other works from the period. In Dragon and Phoenix, the gold-toned ridges are visible against a cobalt field. The image is a catalogue reference for the technique described in the fair report.',
        '工作室图册提供了同期其他作品的近看视角。《龙凤呈祥》的金橙色浮雕在钴蓝釉面上清晰可见，可作为理解报道所述工艺的图册参考。'),
    ],
    links:[['/works/qs-c-004/',t('Dragon and Phoenix · work record','龙凤呈祥 · 作品档案')]],
    sources:[annotated(expo,'Fair coverage with works shown, a reported sale and photographs of several ceramic panels.','艺博会报道，包含参展作品、成交报道及多件瓷板画照片。')],
  },
];
