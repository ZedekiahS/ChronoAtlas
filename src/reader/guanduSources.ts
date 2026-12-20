// Excerpts follow the library transcription. The public reading links use
// one-based juan numbers, while the Guoxue123 transcription starts at 000.
const volumes = { 武帝纪: 1, 袁绍传: 6, 荀彧传: 10, 荀攸传: 10, 张郃传: 17, 先主传: 32, 关羽传: 36 };

function cite(title: keyof typeof volumes, passage: number, excerpt: string, layer = "正文") {
  const volume = volumes[title];
  return {
    work: "《三国志·" + title + "》",
    layer,
    excerpt,
    url: "https://zh.wikisource.org/wiki/三國志/卷" + String(volume).padStart(2, "0"),
    passageId: "ctext:sgz:sanguozhi-guoxue123-" + String(volume - 1).padStart(3, "0") + ":" + String(passage).padStart(4, "0"),
  };
}

export const guanduSources = {
  xu: cite("袁绍传", 10, "建安五年，太祖自东征备。"),
  tian: cite("袁绍传", 10, "田丰说绍袭太祖后，绍辞以子疾，不许"),
  refuge: cite("袁绍传", 10, "太祖至，击破备；备奔绍。"),
  baima: cite("武帝纪", 6, "公到延津，若将渡兵向其后者，绍必西应之，然后轻兵袭白马，掩其不备"),
  yanliang: cite("关羽传", 1, "羽望见良麾盖，策马刺良於万众之中，斩其首还"),
  west: cite("武帝纪", 6, "遂解白马围，徙其民，循河而西。"),
  cross: cite("袁绍传", 11, "今宜留屯延津，分兵官渡，若其克获，还迎不晚，设其有难，众弗可还。", "裴注引《献帝传》"),
  wenchou: cite("袁绍传", 11, "绍渡河，壁延津南，使刘备、文丑挑战。太祖击破之，斩丑"),
  wait: cite("袁绍传", 11, "南利在於急战，北利在於缓搏。宜徐持久，旷以日月。"),
  withdraw: cite("荀彧传", 3, "太祖军粮方尽，书与彧，议欲还许以引绍。"),
  xun: cite("荀彧传", 3, "情见势竭，必将有变，此用奇之时，不可失也。"),
  runan: cite("先主传", 2, "汝南黄巾刘辟等叛曹公应绍。绍遣先主将兵与辟等略许下。"),

  arrival: cite("荀攸传", 7, "会许攸来降，言绍遣淳于琼等将万馀兵迎运粮，将骄卒惰，可要击也。"),
  doubt: cite("武帝纪", 7, "来奔，因说公击琼等。左右疑之，荀攸、贾诩劝公。"),
  depot: cite("武帝纪", 7, "绍遣车运谷，使淳于琼等五人将兵万馀人送之，宿绍营北四十里。"),
  wuchao: cite("张郃传", 3, "绍遣将淳于琼等督运屯乌巢"),
  report: cite("武帝纪", 7, "在故市、乌巢，屯军无严备", "裴注引《曹瞒传》"),
  raid: cite("武帝纪", 7, "公乃留曹洪守，自将步骑五千人夜往，会明至。"),
  rescue: cite("张郃传", 3, "曹公兵精，往必破琼等；琼等破，则将军事去矣，宜急引兵救之。"),
  attack: cite("张郃传", 3, "不如攻其本营，势必还，此为不救而自解也。"),
  motive: cite("武帝纪", 7, "就彼攻琼等，吾攻拔其营，彼固无所归矣！"),
  split: cite("张郃传", 3, "绍但遣轻骑救琼，而以重兵攻太祖营，不能下。"),
  collapse: cite("张郃传", 3, "是则缘郃等降而后绍军坏也。至如此传，为绍军先溃，惧郭图之谮，然后归太祖，为参错不同矣。", "裴松之案语"),
  escape: cite("武帝纪", 7, "绍众大溃，绍及谭弃军走，渡河。"),
  regroup: cite("武帝纪", 7, "绍归，复收散卒，攻定诸叛郡县。"),
  ye: cite("武帝纪", 8, "八月，审配兄子荣夜开所守城东门内兵。配逆战，败，生禽配，斩之，邺定。"),
};
