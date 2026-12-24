// Excerpts follow the library transcription, including its variant characters.
// scripts/check-guandu-sources.mjs compares every battle with the source database.
const volumes = {
  吴主传: 47, 孙策传: 46, 张昭传: 52, 诸葛瑾传: 52, 周瑜传: 54, 鲁肃传: 54, 程普传: 55, 黄盖传: 55, 朱治传: 56, 诸葛亮传: 35,
  武帝纪: 1, 刘表传: 6, 张绣传: 8, 荀彧传: 10, 荀攸传: 10, 贾诩传: 10, 程昱传: 14, 郭嘉传: 14, 张既传: 15, 文聘传: 18, 王粲传: 21, 刘璋传: 31, 先主传: 32, 刘巴传: 39,
  曹仁传: 9, 曹纯传: 9, 乐进传: 17, 李通传: 18, 陈矫传: 22, 满宠传: 26, 蒋济传: 14, 关羽传: 36, 张飞传: 36, 赵云传: 36,
  士燮传: 49, 步骘传: 52, 薛综传: 53, 吕蒙传: 54, 甘宁传: 55,
};

export function cite(title: keyof typeof volumes, passage: number, excerpt: string, layer = "正文") {
  return citeVolume(volumes[title], title, passage, excerpt, layer);
}
/** Later battles keep their own list of volumes. */
export function citeVolume(volume: number, title: string, passage: number, excerpt: string, layer = "正文") {
  return {
    work: "《三国志·" + title + "》",
    layer,
    excerpt,
    url: "https://zh.wikisource.org/wiki/三國志/卷" + String(volume).padStart(2, "0"),
    passageId: "ctext:sgz:sanguozhi-guoxue123-" + String(volume - 1).padStart(3, "0") + ":" + String(passage).padStart(4, "0"),
  };
}
// The library numbers this volume one higher than the printed juan 65.
export function mirror(excerpt: string, passage = 9, layer = "正文") {
  return {
    work: "《资治通鉴》卷六十五",
    layer,
    excerpt,
    url: "https://zh.wikisource.org/wiki/資治通鑑/卷065",
    passageId: "guoxue123:zztj:zizhi-tongjian-guoxue123-066:" + String(passage).padStart(4, "0"),
  };
}
const jiangbiao = "裴注引《江表传》";
const pei = "裴松之案语";

export const chaisangSources = {
  letter: cite("吴主传", 1, "近者奉辞伐罪，旄麾南指，刘琮束手。今治水军八十万众，方与将军会猎於吴。", jiangbiao),
  shown: cite("吴主传", 1, "权得书以示群臣，莫不向震失色。", jiangbiao),
  fleet: cite("周瑜传", 1, "其年九月，曹公入荆州，刘琮举众降，曹公得其水军，船步兵数十万，将士闻之皆恐。"),
  court: cite("周瑜传", 1, "讬名汉相，挟天子以征四方，动以朝廷为辞，今日拒之，事更不顺。"),
  ships: cite("周瑜传", 1, "今操得荆州，奄有其地，刘表治水军，蒙冲斗舰，乃以千数，操悉浮以沿江，兼有步兵，水陆俱下，此为长江之险，已与我共之矣。"),
  odds: cite("周瑜传", 1, "而势力众寡，又不可论。愚谓大计不如迎之。"),
  zhang: mirror("長史張昭等曰：「曹公，豺虎也，挾天子以征四方，動以朝廷為辭；今日拒之，事更不順。"),
  entrust: cite("张昭传", 1, "策临亡，以弟权讬昭，昭率群僚立而辅之。"),
  horse: cite("张昭传", 1, "乃身自扶权上马，陈兵而出，然后众心知有所归。"),
  silent: cite("鲁肃传", 4, "会权得曹公欲东之问，与诸将议，皆劝权迎之，而肃独不言。"),
  granary: cite("鲁肃传", 3, "肃家有两囷米，各三千斛，肃乃指一囷与周瑜，瑜益知其奇也，遂相亲结，定侨、札之分。"),
  tripod: cite("鲁肃传", 4, "为将军计，惟有鼎足江东，以观天下之衅。"),
  recommend: cite("鲁肃传", 4, "瑜因荐肃才宜佐时，当广求其比，以成功业，不可令去也。"),
  slight: cite("鲁肃传", 4, "张昭非肃谦下不足，颇訾毁之，云肃年少粗疏，未可用。"),
  friend: cite("鲁肃传", 4, '时诸葛亮与备相随，肃谓亮曰"我子瑜友也"，即共定交。'),
  jin: cite("诸葛瑾传", 5, "值孙策卒，孙权姊婿曲阿弘咨见而异之，荐之於权，与鲁肃等并见宾待"),
  brother: mirror("子瑜者，亮兄瑾也", 8),
  envoy: cite("诸葛亮传", 2, "事急矣，请奉命求救於孙将军。"),
  allies: cite("诸葛亮传", 2, "今战士还者及关羽水军精甲万人，刘琦合江夏战士亦不下万人。"),
  weary: cite("诸葛亮传", 2, "曹操之众，远来疲弊，闻追豫州，轻骑一日一夜行三百馀里"),
  unwilling: cite("诸葛亮传", 2, "且北方之人，不习水战；又荆州之民附操者，偪兵势耳，非心服也。"),
  together: cite("诸葛亮传", 2, "今将军诚能命猛将统兵数万，与豫州协规同力，破操军必矣。"),
  comrade: cite("周瑜传", 1, "坚子策与瑜同年，独相友善，瑜推道南大宅以舍策，升堂拜母，有无通共。"),
  elder: cite("周瑜传", 3, "太妃又使权以兄奉之。"),
  hostage: cite("周瑜传", 1, "建安七年，下书责权质任子。权召群臣会议，张昭、秦松等犹豫不能决，权意不欲遣质，乃独将瑜诣母前定议", jiangbiao),
  marriage: cite("孙策传", 6, "乃以弟女配策小弟匡，又为子章取贲女"),
  ben: cite("朱治传", 1, "权从兄豫章太守贲，女为曹公子妇"),
  eaves: cite("鲁肃传", 4, "权起更衣，肃追於宇下，权知其意"),
  lusu: cite("鲁肃传", 4, "今肃可迎操耳，如将军，不可也。"),
  office: cite("鲁肃传", 4, "今肃迎操，操当以肃还付乡党，品其名位，犹不失下曹从事，乘犊车，从吏卒，交游士林，累官故不失州郡也。"),
  whither: cite("鲁肃传", 4, "将军迎操，欲安所归？"),
  poyang: cite("鲁肃传", 4, "时周瑜受使至鄱阳"),
  recall: cite("鲁肃传", 4, "时周瑜受使至鄱阳，肃劝追召瑜还。"),
  rear: cite("周瑜传", 1, "今北土既未平安，加马超、韩遂尚在关西，为操后患。"),
  boats: cite("周瑜传", 1, "且舍鞍马，仗舟楫，与吴越争衡，本非中国所长。"),
  fodder: cite("周瑜传", 1, "又今盛寒，马无藁草"),
  illness: cite("周瑜传", 1, "驱中国士众远涉江湖之间，不习水土，必生疾病。"),
  request: cite("周瑜传", 2, "瑜请得精兵三万人，进住夏口，保为将军破之。"),
  desk: cite("周瑜传", 2, '权拔刀斫前奏案曰："诸将吏敢复有言当迎操者，与此案同！"', jiangbiao),
  count: cite("周瑜传", 2, "今以实校之，彼所将中国人，不过十五六万，且军已久疲，所得表众，亦极七八万耳，尚怀狐疑。", jiangbiao),
  ready: cite("周瑜传", 2, "五万兵难卒合，已选三万人，船粮战具俱办，卿与子敬、程公便在前发，孤当续发人众，多载资粮，为卿后援。", jiangbiao),
  selfish: cite("周瑜传", 2, "子布、文表诸人，各顾妻子，挟持私虑，深失所望", jiangbiao),
  beggar: cite("张昭传", 1, "如张公之计，今已乞食矣。", jiangbiao),
  west: cite("张昭传", 1, "正复不克捷，缓步西归，亦无所虑。", "裴注引《吴历》"),
  loyal: cite("张昭传", 2, "然则昭为人谋，岂不忠且正乎！", pei),
  wavering: cite("朱治传", 1, "及曹公破荆州，威震南土，贲畏惧，欲遣子入质。治闻之，求往见贲，为陈安危"),
  discord: cite("周瑜传", 3, "惟与程普不睦。"),
  oldest: cite("程普传", 1, "先出诸将，普最年长，时人皆呼程公。"),
  absent: cite("周瑜传", 2, "于时周瑜使鄱阳，肃劝权呼瑜，瑜使鄱阳还，但与肃闇同，故能共成大勋。", pei),
  origin: cite("鲁肃传", 4, "刘备与权并力，共拒中国，皆肃之本谋。", pei),
  sent: cite("诸葛亮传", 2, "权大悦，即遣周瑜、程普、鲁肃等水军三万，随亮诣先主，并力拒曹公。"),
  sequence: mirror("權大悅，與其群下謀之。是時，曹操遺權書曰"),
  goad: cite("鲁肃传", 4, "彼曹公者，实严敌也，新并袁绍，兵马甚精，乘战胜之威，伐丧乱之国，克可必也。", "裴注引《魏书及九州春秋》"),
} as const;

export type ChaisangSource = keyof typeof chaisangSources;
