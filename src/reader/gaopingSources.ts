// Excerpts follow the library transcription, including its variant characters.
// scripts/check-guandu-sources.mjs compares them with the source database.
const volumes = {
  明帝纪: 3, 齐王纪: 4, 郭后传: 5, 曹真传: 9, 曹爽传: 9, 夏侯霸传: 9, 夏侯玄传: 9, 蒋济传: 14, 高柔传: 24, 孙礼传: 24, 王观传: 24,
  辛毗传: 25, 王凌传: 28, 费祎传: 44,
};
function cite(title: keyof typeof volumes, passage: number, excerpt: string, layer = "正文") {
  const volume = volumes[title];
  return {
    work: "《三国志·" + title + "》", layer, excerpt,
    url: "https://zh.wikisource.org/wiki/三國志/卷" + String(volume).padStart(2, "0"),
    passageId: "ctext:sgz:sanguozhi-guoxue123-" + String(volume - 1).padStart(3, "0") + ":" + String(passage).padStart(4, "0"),
  };
}
const jinVolumes = { 宣帝纪: 1, 景帝纪: 2, 五行志: 29, 司马孚传: 37, 杨骏传: 40, 山涛传: 43, 鲁芝传: 90 };
function jin(title: keyof typeof jinVolumes, passage: number, excerpt: string) {
  const volume = String(jinVolumes[title]).padStart(3, "0");
  return {
    work: "《晋书·" + title + "》", layer: "正文", excerpt,
    url: "https://zh.wikisource.org/wiki/晉書/卷" + volume,
    passageId: "guoxue123:jinshu:jinshu-guoxue123-" + volume + ":" + String(passage).padStart(4, "0"),
  };
}
// The library numbers this volume one higher than the printed juan 75.
function mirror(passage: number, excerpt: string, layer: string) {
  return {
    work: "《资治通鉴》卷七十五", layer, excerpt,
    url: "https://zh.wikisource.org/wiki/資治通鑑/卷075",
    passageId: "guoxue123:zztj:zizhi-tongjian-guoxue123-076:" + String(passage).padStart(4, "0"),
  };
}
const shiyu = "裴注引《世语》", weilue = "裴注引《魏略》", weimo = "裴注引《魏末传》";

export const gaopingSources = {
  // The two regents, 239 to 248.
  endure: cite("明帝纪", 9, "死乃复可忍，朕忍死待君，君其与爽辅此。", "裴注引《魏氏春秋》"),
  trust: cite("明帝纪", 9, "吾疾甚，以后事属君，君其与爽辅少子。吾得见君，无所恨！"),
  father: cite("曹爽传", 6, "初，爽以宣王年德并高，恒父事之，不敢专行。"),
  tutor: cite("曹爽传", 6, "丁谧画策，使爽白天子，发诏转宣王为太傅，外以名号尊之，内欲令尚书奏事，先来由己，得制其轻重也。"),
  guards: cite("曹爽传", 6, "爽弟羲为中领军，训武卫将军，彦散骑常侍侍讲，其馀诸弟，皆以列侯侍从，出入禁闼，贵宠莫盛焉。"),
  shu: cite("曹爽传", 6, "飏等欲令爽立威名於天下，劝使伐蜀，爽从其言，宣王止之不能禁。"),
  hauling: cite("曹爽传", 6, "是时，关中及氐、羌转输不能供，牛马骡驴多死，民夷号泣道路。"),
  posts: cite("曹爽传", 6, "乃以晏、飏、谧为尚书，晏典选举，轨司隶校尉，胜河南尹，诸事希复由宣王。"),
  illness: cite("曹爽传", 6, "宣王遂称疾避爽。"),
  defer: cite("曹爽传", 6, "初，宣王以爽魏之肺腑，每推先之，爽以宣王名重，亦引身卑下，当时称焉。", "裴注，未题书名"),
  warned: cite("曹爽传", 6, "宣王有大志而甚得民心，不可以推诚委之。", "裴注，未题书名"),
  lavish: cite("曹爽传", 6, "爽饮食车服，拟於乘舆；尚方珍玩，充牣其家"),
  weep: cite("曹爽传", 7, "爽知其为己发也，甚不悦。羲或时以谏喻不纳，涕泣而起。"),
  weak: cite("曹爽传", 7, "宣王称疾困笃，示以羸形。胜不能觉，谓之信然。"),
  scout: cite("曹爽传", 7, "爽等令胜辞宣王，并伺察焉。", weimo),
  gruel: cite("曹爽传", 7, "宣王令两婢侍边，持衣，衣落；复上指口，言渴求饮，婢进粥，宣王持杯饮粥，粥皆流出沾胸。胜愍然，为之涕泣", weimo),
  report: cite("曹爽传", 7, "太傅语言错误，口不摄杯，指南为北。又云吾当作并州，吾答言当还为荆州，非并州也。", weimo),
  pity: cite("曹爽传", 7, "太傅患不可复济，令人怆然。", weimo),
  gate: cite("曹爽传", 7, "总万机，典禁兵，不宜并出，若有闭城门，谁复内入者？", shiyu),
  dare: cite("曹爽传", 7, "爽曰：\"谁敢尔邪！\"由此不复并行。至是乃尽出也。", shiyu),
  camps: jin("宣帝纪", 4, "曹爽毁中垒中坚营，以兵属其弟中领军羲，帝以先帝旧制禁之不可。"),
  retired: jin("宣帝纪", 4, "五月，帝称疾不与政事。"),
  ditty: jin("宣帝纪", 4, "何、邓、丁，乱京城。"),
  corpse: jin("宣帝纪", 5, "司马公尸居余气，形神已离，不足虑矣。"),
  protector: cite("夏侯玄传", 12, "玄既迁，司马景王代为护军。护军总统诸将，任主武官选举", weilue),
  eclipse: cite("蒋济传", 11, "夫为国法度，惟命世大才，乃能张其纲维以垂于后，岂中下之吏所宜改易哉？"),
  confiscate: cite("王观传", 6, "大将军曹爽使材官张达斫家屋材，及诸私用之物，观闻知，皆录夺以没官。"),
  moved: cite("王观传", 6, "爽等奢放，多有干求，惮观守法，乃徙为太仆。"),
  aside: jin("司马孚传", 1, "孚不视庶事，但正身远害而已。"),
  tears: cite("孙礼传", 6, "今社稷将危，天下凶凶，此礼之所以不悦也。"),
  bear: cite("孙礼传", 6, "且止，忍不可忍。"),
  punished: cite("孙礼传", 6, "爽见礼奏，大怒。劾礼怨望，结刑五岁。"),
  joke: cite("夏侯玄传", 12, "宣王与济善，间以问济，济无以解之，因戏曰：\"洛中市买，一钱不足则不行。\"遂相对欢笑。", weilue),
  distance: cite("齐王纪", 3, "高平陵在洛水南大石山，去洛城九十里。", "裴注引《孙盛魏世谱》"),
  visit: cite("齐王纪", 3, "嘉平元年春正月甲午，车驾谒高平陵。"),

  // The first act, once both seats have ordered.
  alone: jin("景帝纪", 1, "宣帝之将诛曹爽，深谋秘策，独与帝潜画，文帝弗之知也。将发夕乃告之，既而使人觇之，帝寝如常，而文帝不能安席。"),
  hidden: jin("景帝纪", 1, "帝阴养死士三千，散在人间，至是一朝而集，众莫知所出也。"),
  wind: jin("五行志", 4, "嘉平元年正月壬辰朔，西北大风，发屋折树木，昏尘蔽天。"),
  shantao: jin("山涛传", 1, "今为何等时而眠邪！知太傅卧何意？"),

  // The gates close.
  armory: cite("曹爽传", 7, "宣王部勒兵马，先据武库，遂出屯洛水浮桥。"),
  house: jin("杨骏传", 5, "时骏居曹爽故府，在武库南"),
  dowager: cite("郭后传", 5, "值三主幼弱，宰辅统政，与夺大事，皆先咨启於太后而后施行。"),
  gaorou: cite("高柔传", 5, "皇太后诏召柔假节行大将军事，据爽营。太傅谓柔曰：\"君为周勃矣。\""),
  sensible: cite("曹爽传", 9, "范前在台阁，号为晓事，及为司农，又以清省称。", weilue),
  kinsman: cite("曹爽传", 9, "爽辅政，以范乡里老宿，於九卿中特敬之，然不甚亲也。", weilue),
  temper: cite("曹爽传", 9, "与徐州刺史郑岐争屋，引节欲斩岐，为岐所奏，不直，坐免还。", weilue),
  grudge: cite("曹爽传", 9, "范出其书以示左右，左右传之示济，济不肯视，范心恨之。", weilue),
  former: cite("曹爽传", 9, "门候司蕃，故范举吏也", weilue),
  stand: jin("景帝纪", 1, "晨会兵司马门，镇静内外，置阵甚整。"),
  summon: cite("曹爽传", 9, "及宣王起兵，闭城门，以范为晓事，乃指召之，欲使领中领军。", weilue),
  son: cite("曹爽传", 9, "范欲应召，而其子谏之，以车驾在外，不如南出。范疑有顷，儿又促之。", weilue),
  clerks: cite("曹爽传", 9, "范欲去而司农丞吏皆止范。", weilue),
  fled: cite("曹爽传", 7, "大司农沛国桓范闻兵起，不应太后召，矫诏开平昌门，拔取剑戟，略将门候，南奔爽。"),
  tablet: cite("曹爽传", 9, "范呼之，举手中版以示之，矫曰：\"有诏召我，卿促开门！\"蕃欲求见诏书，范呵之，言\"卿非我故吏邪，何以敢尔？\"乃开之。", weilue),
  follow: cite("曹爽传", 9, "太傅图逆，卿从我去！\"蕃徒行不能及，遂避侧。", weilue),
  crossbow: cite("曹爽传", 7, "乃上门楼，引弩注箭欲发。将孙谦在后牵止之曰：\"天下事未可知！\"如此者三，宣王遂得过去。", shiyu),
  luzhi: cite("曹爽传", 9, "爽出，司马鲁芝留在府，闻有事，将营骑斫津门出赴爽。", shiyu),
  asks: cite("辛毗传", 2, "天子在外，太傅闭城门，人云将不利国家，於事可得尔乎？", shiyu),
  duty: cite("辛毗传", 2, "职守，人之大义也。凡人在难，犹或恤之；为人执鞭而弃其事，不祥，不可也。", shiyu),
  wangguan: cite("王观传", 6, "使观行中领军，据爽弟羲营"),
  bridgeRoad: mirror(4, "洛城南出西頭第二門曰宣陽門，漢之小苑門也，對閶闔，南直洛水浮桁。", "胡三省注"),
  thirdGate: mirror(5, "平昌門，故平門也，洛城南出西頭第三門。", "胡三省注"),
  firstGate: mirror(6, "津門，洛城南出西頭第一門也", "胡三省注"),

  // The night on the Luo.
  memorial: cite("曹爽传", 7, "今大将军爽背弃顾命，败乱国典，内则僣拟，外专威权；破坏诸营，尽据禁兵，群官要职，皆置所亲"),
  ministers: cite("曹爽传", 7, "太尉臣济、尚书令臣孚等，皆以爽为有无君之心，兄弟不宜典兵宿卫，奏永宁宫。皇太后令敕臣如奏施行。"),
  dismissal: cite("曹爽传", 7, "臣辄敕主者及黄门令罢爽、羲、训吏兵，以侯就第，不得逗留以稽车驾；敢有稽留，便以军法从事。"),
  stunned: cite("曹爽传", 7, "爽得宣王奏事，不通，迫窘不知所为。"),
  antlers: cite("曹爽传", 7, "爽留车驾宿伊水南，伐木为鹿角，发屯甲兵数千人以为卫。", "裴注引《干宝晋纪》"),
  tents: cite("曹爽传", 7, "陛下在外不可露宿，促送帐幔、太官食具诣行在所。", weimo),
  plan: cite("曹爽传", 9, "今诣许昌，不过中宿，许昌别库，足相被假；所忧当在谷食，而大司农印章在我身。", weilue),
  hostage: cite("曹爽传", 7, "且匹夫持质一人，尚欲望活，今卿与天子相随，令於天下，谁敢不应者？"),
  banner: jin("鲁芝传", 1, "若挟天子保许昌，杖大威以羽檄征四方兵，孰敢不从！"),
  silent: cite("曹爽传", 9, "爽疑，羲又无言。", weilue),
  yield: cite("曹爽传", 7, "侍中许允、尚书陈泰说爽，使早自归罪。"),
  feelers: jin("宣帝纪", 5, "夜遣侍中许允、尚书陈泰诣帝，观望风旨。"),
  oath: cite("曹爽传", 7, "宣王使许允、陈泰解语爽，蒋济亦与书达宣王之旨，又使爽所信殿中校尉尹大目谓爽，唯免官而已，以洛水为誓。", shiyu),
  river: jin("宣帝纪", 5, "帝又遣爽所信殿中校尉尹大目谕爽，指洛水为誓"),
  frontier: cite("夏侯玄传", 12, "为征西将军，假节都督雍、凉州诸军事。"),
  cousin: cite("夏侯玄传", 10, "玄，爽之姑子也。"),
  beside: cite("蒋济传", 11, "以随太傅司马宣王屯洛水浮桥"),
  gone: jin("宣帝纪", 5, "蒋济言于帝曰：\"智囊往矣。\"帝曰：\"爽与范内疏而智不及，驽马恋栈豆，必不能用也。\""),
  manger: cite("曹爽传", 7, "宣王谓蒋济曰：\"智囊往矣。\"济曰：\"范则智矣，驽马恋栈豆，爽必不能用也。\"", "裴注引《干宝晋书》"),
  generous: cite("曹真传", 5, "真每征行，与将士同劳苦，军赏不足，辄以家财班赐，士卒皆愿为用。"),

  // Once the night is over.
  dawn: cite("曹爽传", 9, "羲兄弟默然不从，中夜至五鼓，爽乃投刀于地，谓诸从驾群臣曰：\"我度太傅意，亦不过欲令我兄弟向己也。我独有以不合于远近耳！\"", weilue),
  resign: cite("曹爽传", 9, "陛下作诏免臣官，报皇太后令。", weilue),
  rich: cite("曹爽传", 7, "我不失作富家翁。\"范哭曰：\"曹子丹佳人，生汝兄弟，犊耳！何图今日坐汝等族灭矣！", "裴注引《魏氏春秋》"),
  market: cite("曹爽传", 9, "公挟主握权，舍此以至东巿乎？", shiyu),
  kneel: cite("曹爽传", 9, "到洛水浮桥北，望见宣王，下车叩头而无言。宣王呼范姓曰：\"桓大夫何为尔邪！\"", weilue),
  unequal: cite("辛毗传", 2, "爽之才非太傅之偶也。", shiyu),

  // Four days later.
  grain: cite("曹爽传", 8, "贱子爽哀惶恐怖，无状招祸，分受屠灭，前遣家人迎粮，于今未反，数日乏匮，当烦见饷，以继旦夕。", weimo),
  beans: cite("曹爽传", 8, "令致米一百斛，并肉脯、盐豉、大豆。", weimo),
  relieved: cite("曹爽传", 8, "爽兄弟不达变数，即便喜欢，自谓不死。", weimo),
  towers: cite("曹爽传", 7, "敕洛阳县发民八百人，使尉部围爽第四角，角作高楼，令人在上望视爽兄弟举动。", weimo),
  eunuch: cite("曹爽传", 8, "初，张当私以所择才人张、何等与爽。疑其有奸，收当治罪。"),
  confess: cite("曹爽传", 8, "当陈爽与晏等阴谋反逆，并先习兵，须三月中欲发，於是收晏等下狱。"),
  fourth: cite("齐王纪", 3, "戊戌，有司奏收黄门张当付廷尉，考实其辞，爽与谋不轨。"),
  court: cite("曹爽传", 8, "春秋之义，'君亲无将，将而必诛'。爽以支属，世蒙殊宠，亲受先帝握手遗诏，讬以天下，而包藏祸心，蔑弃顾命"),
  merit: jin("宣帝纪", 5, "曹真之勋，不可以不祀。"),
  regents: cite("曹真传", 5, "文帝寝疾，真与陈群、司马宣王等受遗诏辅政。"),
  favored: cite("夏侯霸传", 2, "霸，正始中为讨蜀护军右将军，进封博昌亭侯，素为曹爽所厚。"),

  // The end of the fourth act and the review of the whole.
  verdict: cite("曹爽传", 8, "於是收爽、羲、训、晏、飏、谧、轨、胜、范、当等，皆伏诛，夷三族。"),
  kin: jin("宣帝纪", 6, "诛曹爽之际，支党皆夷及三族，男女无少长，姑姊妹女子之适人者皆杀之"),
  refused: jin("宣帝纪", 5, "蒋济曰：\"曹真之勋，不可以不祀。\"帝不听。"),
  unaware: cite("蒋济传", 11, "今论谋则臣不先知，语战则非臣所率，而上失其制，下受其弊。"),
  broken: cite("蒋济传", 11, "济书与曹爽，言宣王旨\"惟免官而已\"，爽遂诛灭。济病其言之失信，发病卒。", shiyu),
  accused: cite("曹爽传", 9, "会司蕃诣鸿胪自首，具说范前临出所道。宣王乃忿然曰：\"诬人以反，於法何应？\"主者曰：\"科律，反受其罪。\"乃收范於阙下。", weilue),
  spared: cite("曹爽传", 9, "有司奏综导爽反，宣王曰：\"各为其主也。\"宥之", shiyu),
  released: jin("宣帝纪", 5, "有司奏收芝、综科罪，帝赦之，曰：\"以劝事君者。\""),
  jailer: cite("曹爽传", 10, "宣王使晏与治爽等狱。晏穷治党与，冀以获宥。", "裴注引《魏氏春秋》"),
  unlikely: mirror(5, "按宣王方治爽黨，安肯使晏典其獄！", "胡三省注引《考异》"),
  heir: cite("曹爽传", 9, "嘉平中，绍功臣世，封真族孙熙为新昌亭侯，邑三百户，以奉真后。"),
  widow: cite("曹爽传", 10, "曹氏前盛之时，尚欲保终，况今衰亡，何忍弃之！", "裴注引《皇甫谧列女传》"),
  declined: cite("齐王纪", 3, "丁未，以太傅司马宣王为丞相，固让乃止。"),
  gift: jin("宣帝纪", 5, "冬十二月，加九锡之礼，朝会不拜。固让九锡。"),
  exile: cite("夏侯霸传", 2, "霸闻曹爽被诛而玄又徵，以为祸必转相及，心既内恐", weilue),
  recalled: cite("夏侯玄传", 12, "爽诛，徵玄为大鸿胪，数年徙太常。"),
  wangling: cite("王凌传", 1, "凌、愚密协计，谓齐王不任天位，楚王彪长而才，欲迎立彪都许昌。"),
  poison: cite("王凌传", 1, "凌至项，饮药死。"),
  forsaken: cite("王凌传", 1, "同日斩戮，名士减半，而百姓安之，莫或之哀，失民故也。", "裴注引《汉晋春秋》"),
  doubted: cite("王凌传", 1, "如此言之类，皆前史所不载，而犹出习氏。且制言法体不似於昔，疑悉凿齿所自造者也。", "裴松之案语"),
  forJudgment: cite("费祎传", 2, "懿奋诛讨，一朝殄尽，此所以称其任，副士民之望也。", "裴注引《殷基通语》"),
  againstJudgment: cite("费祎传", 2, "若爽信有谋主之心，大逆已构，而发兵之日，更以芳委爽兄弟。", "裴注引《殷基通语》"),
  excess: cite("费祎传", 2, "若懿以爽奢僣，废之刑之可也，灭其尺口，被以不义，绝子丹血食", "裴注引《殷基通语》"),
  emperorTang: jin("宣帝纪", 6, "天子在外，内起甲兵，陵土未乾，遽相诛戮，贞臣之体，宁若此乎！"),
  emperorMing: jin("宣帝纪", 6, "明帝以面覆床曰：\"若如公言，晋祚复安得长远！\""),
} as const;

export type GaopingSource = keyof typeof gaopingSources;
