import { chaisangSources, cite } from "./chaisangSources.ts";
import { jianglingSources } from "./jianglingSources.ts";

// Excerpts follow the library transcription, including its variant characters.
// 当阳与长坂两幕都坐在刘备的位子上，共用一份出处。
const jiangbiao = "裴注引《江表传》";
const hanwei = "裴注引孔衍《汉魏春秋》";
const { huangzu } = jianglingSources;

export const retreatSources = {
  // Act one, before the order.
  late: cite("先主传", 3, "今祸至方告我，不亦太剧乎！", hanwei),
  told: cite("先主传", 3, "刘琮乞降，不敢告备。备亦不知，久之乃觉，遣所亲问琮。琮令宋忠诣备宣旨。是时曹公在宛", hanwei),
  spared: cite("先主传", 3, "今断卿头，不足以解忿，亦耻大丈夫临别复杀卿辈！", hanwei),
  sudden: cite("先主传", 3, "先主屯樊，不知曹公卒至，至宛乃闻之，遂将其众去。"),
  seize: cite("先主传", 3, "过襄阳，诸葛亮说先主攻琮，荆州可有。先主曰：\"吾不忍也。\""),
  kidnap: cite("先主传", 3, "或劝备劫将琮及荆州吏士径南到江陵，备答曰：\"刘荆州临亡讬我以孤遗，背信自济，吾所不为，死何面目以见刘荆州乎！\"", hanwei),
  called: cite("先主传", 3, "乃驻马呼琮，琮惧不能起。琮左右及荆州人多归先主。"),
  grave: cite("先主传", 3, "备过辞表墓，遂涕泣而去。", "裴注引《典略》"),
  crowd: cite("先主传", 3, "比到当阳，众十馀万，辎重数千两，日行十馀里，别遣关羽乘船数百艘，使会江陵。"),
  hurry: cite("先主传", 3, "宜速行保江陵，今虽拥大众，被甲者少，若曹公兵至，何以拒之？"),
  stores: cite("先主传", 3, "曹公以江陵有军实"),
  scout: cite("先主传", 2, "备初谓公与大敌连，不得东，而候骑卒至，言曹公自来。备大惊，然犹未信。自将数十骑出望公军，见麾旌，便弃众而走。", "裴注引《魏书》"),
  xiapi: cite("先主传", 1, "吕布乘虚袭下邳。下邳守将曹豹反，间迎布。布虏先主妻子，先主转军海西。"),
  surrendered: cite("先主传", 3, "子琮代立，遣使请降。"),
  guest: jianglingSources.guest,
  water: cite("诸葛亮传", 1, "孤之有孔明，犹鱼之有水也。"),
  heirs: cite("诸葛亮传", 2, "表受后妻之言，爱少子琮，不悦於琦。"),
  qi: cite("诸葛亮传", 2, "会黄祖死，得出，遂为江夏太守。"),
  brothers: cite("张飞传", 2, "少与关羽俱事先主。羽年长数岁，飞兄事之。"),

  // Act one, after the order.
  people: cite("先主传", 3, "夫济大事必以人为本，今人归吾，吾何忍弃去！"),
  light: cite("先主传", 3, "曹公以江陵有军实，恐先主据之，乃释辎重，轻军到襄阳。闻先主已过，曹公将精骑五千急追之，一日一夜行三百馀里，及於当阳之长坂。"),
  praise: cite("先主传", 3, "恋赴义之士，则甘与同败。", "裴注引习凿齿评语"),
  ambush: cite("刘表传", 17, "曹操得将军既降，刘备已走，必解弛无备，轻行单进；若给威奇兵数千，徼之於险，操可获也。", "裴注引《汉晋春秋》"),
  entrusted: cite("先主传", 3, "我儿不才，而诸将并零落，我死之后，卿便摄荆州。", "裴注引《魏书》"),
  doubted: cite("先主传", 3, "表夫妻素爱琮，舍適立庶，情计久定，无缘临终举荆州以授备，此亦不然之言。", "裴松之案语"),

  // Act two, before the order.
  bridge: cite("张飞传", 2, "先主闻曹公卒至，弃妻子走，使飞将二十骑拒后。飞据水断桥，瞋目横矛曰：\"身是张益德也，可来共决死！\"敌皆无敢近者"),
  duel: cite("张飞传", 2, "身是张益德也，可来共决死！"),
  rout: cite("先主传", 3, "先主弃妻子，与诸葛亮、张飞、赵云等数十骑走"),
  zilong: cite("赵云传", 4, "有人言云已北去者，先主以手戟擿之曰：\"子龙不弃我走也。\"顷之，云至。", "裴注引《云别传》"),
  infant: cite("赵云传", 4, "云身抱弱子，即后主也，保护甘夫人，即后主母也，皆得免难。"),
  xushu: cite("诸葛亮传", 2, "本欲与将军共图王霸之业者，以此方寸之地也。今已失老母，方寸乱矣，无益於事，请从此别。"),
  whither: cite("先主传", 3, "豫州今欲何至？", jiangbiao),
  friend: cite("先主传", 3, "吴巨有旧，欲往投之。", jiangbiao),
  counsel: cite("先主传", 3, "孙讨虏聪明仁惠，敬贤礼士，江表英豪，咸归附之，已据有六郡，兵精粮多，足以立事。今为君计，莫若遣腹心使自结於东，崇连和之好，共济世业", jiangbiao),
  ordinary: cite("先主传", 3, "巨是凡人，偏在远郡，行将为人所并，岂足讬乎？", jiangbiao),
  strong: cite("鲁肃传", 4, "肃径迎之，到当阳长阪，与备会，宣腾权旨，及陈江东强固，劝备与权并力。"),
  yours: cite("鲁肃传", 4, "我子瑜友也"),
  appointed: cite("士燮传", 4, "是时苍梧太守史璜死，表又遣吴巨代之，与恭俱至。"),
  ally: cite("诸葛亮传", 1, "孙权据有江东，已历三世，国险而民附，贤能为之用，此可以为援而不可图也。"),
  huangzu,

  // Act two, after the order.
  ford: cite("先主传", 3, "先主斜趋汉津，適与羽船会，得济沔，遇表长子江夏太守琦众万馀人，与俱到夏口。"),
  spoils: cite("曹纯传", 4, "追刘备於长坂，获其二女辎重，收其散卒。"),
  begged: cite("诸葛亮传", 2, "事急矣，请奉命求救於孙将军。"),
  sent: cite("先主传", 3, "备大喜，进住鄂县，即遣诸葛亮随肃诣孙权，结同盟誓。", jiangbiao),
  rough: cite("薛综传", 4, "巨武夫轻悍，不为恭所服，辄相怨恨，逐出恭"),
  slain: cite("步骘传", 7, "刘表所置苍梧太守吴巨阴怀异心，外附内违。骘降意怀诱，请与相见，因斩徇之"),
  hunt: cite("关羽传", 1, "往日猎中，若从羽言，可无今日之困。", "裴注引《蜀记》"),
  excuse: cite("关羽传", 1, "既往之事，故讬为雅言耳。", "裴松之案语"),
  recalled: cite("鲁肃传", 5, "始与豫州观於长阪，豫州之众不当一校，计穷虑极，志势摧弱，图欲远窜", "裴注引《吴书》"),

  // The forecast made at Changban, taken up again after the council at Chaisang.
  mission: cite("鲁肃传", 4, "肃请得奉命吊表二子，并慰劳其军中用事者，及说备使抚表众，同心一意，共治曹操，备必喜而从命。"),
  approved: cite("鲁肃传", 4, "权即遣肃行。"),
  undecided: cite("诸葛亮传", 2, "时权拥军在柴桑，观望成败"),
  origin: cite("鲁肃传", 4, "刘备与权并力，共拒中国，皆肃之本谋。", "裴松之案语"),
} as const;

export type RetreatSource = keyof typeof retreatSources;
