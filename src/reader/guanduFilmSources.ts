import { cite, guanduSources } from "./guanduSources.ts";

// 官渡前三幕五席的出处。Excerpts follow the library transcription.
const xiandi = "裴注引《献帝传》";
const weishu = "裴注引《魏书》";

// 袁绍's biography is juan 74上, stored as file 080. Li Xian's notes run on
// inside this transcription, so excerpts must stay within Fan Ye's own text.
function later(excerpt: string) {
  return {
    work: "《后汉书·袁绍传》",
    layer: "正文",
    excerpt,
    url: "https://zh.wikisource.org/wiki/後漢書/卷74上",
    passageId: "guoxue123:hhs:houhanshu-guoxue123-080:0006",
  };
}

export const ownSources = {
  // 第一幕，曹操。
  dare: cite("武帝纪", 6, "使汝百人来，其无如我何；曹公自来，未可知耳！", "裴注引《献帝春秋》"),
  plot: cite("武帝纪", 6, "五年春正月，董承等谋泄，皆伏诛。"),
  revolt: cite("武帝纪", 6, "备之未东也，阴与董承等谋反，至下邳，遂杀徐州刺史车胄，举兵屯沛。遣刘岱、王忠击之，不克。"),
  released: cite("武帝纪", 6, '程昱、郭嘉闻公遣备，言於公曰："刘备不可纵。"公悔，追之不及。'),
  generals: cite("武帝纪", 6, "与公争天下者，袁绍也。今绍方来而弃之东，绍乘人后，若何？"),
  stranded: cite("郭嘉传", 3, "议者惧军出，袁绍击其后，进不得战而退失所据。", "裴注引《傅子》"),
  guojia: cite("郭嘉传", 3, "绍性迟而多疑，来必不速。备新起，众心未附，急击之必败。此存亡之机，不可失也。", "裴注引《傅子》"),
  leftYuan: cite("郭嘉传", 3, "多端寡要，好谋无决，欲与共济天下大难，定霸王之业，难矣！"),
  delay: cite("荀彧传", 3, "绍迟重少决，失在后机，公能断大事，应变无方，此谋胜也。"),
  host: cite("武帝纪", 6, "是时袁绍既并公孙瓒，兼四州之地，众十馀万，将进军攻许，诸将以为不可敌"),
  guard: cite("于禁传", 2, "太祖壮之，乃遣步卒二千人，使禁将，守延津以拒绍，太祖引军还官渡。"),
  join: cite("先主传", 2, "东海昌霸反，郡县多叛曹公为先主，众数万人，遣孙乾与袁绍连和"),
  honored: cite("先主传", 2, "表先主为左将军，礼之愈重，出则同舆，坐则同席。"),
  granary: cite("武帝纪", 5, "是岁乃募民屯田许下，得谷百万斛。", weishu),
  // 揭晓以后。
  hero: cite("武帝纪", 6, "夫刘备，人杰也，今不击，必为后患。"),
  slow: cite("武帝纪", 6, "袁绍虽有大志，而见事迟，必不动也。"),
  credit: cite("郭嘉传", 3, "决计征备，量绍不出，皆出自太祖。此云用嘉计，则为不同。", "裴松之案语"),
  fled: cite("先主传", 2, "备大惊，然犹未信。自将数十骑出望公军，见麾旌，便弃众而走。", weishu),
  captured: cite("先主传", 2, "曹公尽收其众，虏先主妻子，并禽关羽以归。"),
  still: cite("武帝纪", 6, "公还官渡，绍卒不出。"),
  held: cite("于禁传", 2, "刘备以徐州叛，太祖东征之。绍攻禁，禁坚守，绍不能拔。"),

  // 第一幕，袁绍。
  strike: later("与公争天下者，曹操也。操今东击刘备，兵连未可卒解，今举军而袭其后，可一往而定。"),
  cane: cite("袁绍传", 10, '丰举杖击地曰："夫遭难遇之机，而以婴儿之病失其会，惜哉！"'),
  angry: later("绍闻而怒之，从此遂疏焉。"),
  weary: cite("袁绍传", 10, "师出历年，百姓疲弊，仓庾无积，赋役方殷，此国之深忧也。", xiandi),
  patient: cite("袁绍传", 10, "然后进屯黎阳，渐营河南，益作舟船，缮治器械，分遣精骑，钞其边鄙，令彼不得安，我取其逸。三年之中，事可坐定也。", xiandi),
  slandered: cite("袁绍传", 10, "监统内外，威震三军，若其浸盛，何以制之？", xiandi),
  threefold: cite("袁绍传", 10, "绍疑焉。乃分监军为三都督，使授及郭图、淳于琼各典一军，遂合而南。", xiandi),
  helpers: cite("袁绍传", 10, "绍遣骑佐之。太祖遣刘岱、王忠击之，不克。"),
  disliked: cite("袁绍传", 12, "逢纪惮丰亮直，数谗之於绍，绍遂忌丰。", "裴注引《先贤行状》"),
  beaten: cite("先主传", 2, "吕布恶之，自出兵攻先主，先主败走归曹公。"),
  camped: cite("先主传", 2, "公方有急於官渡，乃分留诸将屯官渡，自勒精兵征备。", weishu),
  select: cite("袁绍传", 10, "简精卒十万，骑万匹，将攻许。"),
  numbers: cite("袁绍传", 10, "绍步卒五万，骑八千。", "裴注引《世语》"),

  // 第二幕，曹操。
  besieged: cite("武帝纪", 6, "二月，绍遣郭图、淳于琼、颜良攻东郡太守刘延于白马，绍引兵至黎阳，将渡河。夏四月，公北救延。"),
  edict: cite("袁绍传", 11, "幕府奉汉威灵，折冲宇宙，长戟百万，胡骑千群，奋中黄、育、获之材，骋良弓劲弩之势", "裴注引《魏氏春秋》"),
  few: cite("武帝纪", 6, "今兵少不敌，分其势乃可。"),
  flood: cite("武帝纪", 5, "用荀攸、郭嘉计，遂决泗、沂水以灌城。"),
  chengyu: cite("程昱传", 2, "今见昱兵少，必轻易不来攻。若益昱兵，过则不可不攻，攻之必克，徒两损其势。"),
  received: cite("关羽传", 1, "曹公禽羽以归，拜为偏将军，礼之甚厚。"),
  repay: cite("关羽传", 1, "吾终不留，吾要当立效以报曹公乃去。"),
  zhangliao: cite("关羽传", 1, '曹公壮羽为人，而察其心神无久留之意，谓张辽曰："卿试以情问之。"'),
  vanguard: cite("武帝纪", 6, "未至十馀里，良大惊，来逆战。使张辽、关羽前登，击破，斩良。"),
  left: cite("关羽传", 1, "羽尽封其所赐，拜书告辞，而奔先主於袁军。"),
  passed: cite("程昱传", 2, "绍闻昱兵少，果不往。"),
  burned: cite("于禁传", 2, "击绍别营，从延津西南缘河至汲、获嘉二县，焚烧保聚三十馀屯"),

  // 第三幕，袁绍。
  narrow: cite("袁绍传", 11, "良性促狭，虽骁勇不可独任。"),
  welcomed: cite("先主传", 2, "备归绍，绍父子倾心敬重。", weishu),
  cautious: cite("袁绍传", 10, "监军之计，计在持牢，而非见时知机之变也。", xiandi),
  sigh: cite("袁绍传", 11, "上盈其志，下务其功，悠悠黄河，吾其不反乎！", xiandi),
  resigned: cite("袁绍传", 11, "遂以疾辞。绍恨之，乃省其所部兵属郭图。", xiandi),
  foresaw: cite("袁绍传", 11, "我虽克公孙，众实疲弊，而将骄主忲，军之破败，在此举也。", xiandi),

  // 第三幕，曹操。
  lookout: cite("武帝纪", 6, '公勒兵驻营南阪下，使登垒望之，曰；"可五六百骑。"有顷，复白："骑稍多，步兵不可胜数。"'),
  enough: cite("武帝纪", 6, "勿复白。"),
  fallback: cite("武帝纪", 6, "诸将以为敌骑多，不如还保营。"),
  bait: cite("武帝纪", 6, "此所以饵敌，如何去之！"),
  sixhundred: cite("武帝纪", 6, "时骑不满六百"),
  disorder: cite("武帝纪", 6, "兵多而分画不明，将骄而政令不一"),
  unsaddle: cite("武帝纪", 6, "乃令骑解鞍放马。是时，白马辎重就道。"),
  pursuers: cite("武帝纪", 6, "绍骑将文丑与刘备将五六千骑前后至。"),
  notYet: cite("武帝纪", 6, '诸将复白："可上马。"公曰："未也。"'),
  charge: cite("武帝纪", 6, "遂纵兵击，大破之，斩丑。"),
  shaken: cite("武帝纪", 6, "良、丑皆绍名将也，再战，悉禽，绍军大震。"),
  smile: cite("荀攸传", 7, "太祖目攸而笑。遂以辎重饵贼，贼竞奔之，陈乱。"),
  met: cite("荀攸传", 7, "袁绍渡河追，卒与太祖遇。诸将皆恐，说太祖还保营"),
};

export const filmSources = { ...guanduSources, ...ownSources };
export type FilmSource = keyof typeof filmSources;
