// Local tactical diagrams, 1200 × 800. Distances are fractions of a drawn lane, never troop estimates.
export type Phase = 0 | 1 | 2;
type Point = [number,number];
export type Lane = {
  name: string;
  side: "shu" | "wei" | "grain";
  d: string;
  progress: [number,number,number];
  unit?: "scout" | "envoy" | "cart";
  // A second leg that starts exactly at the first leg's endpoint.
  turn?: string;
};
type Scheme = {
  reports: [string,string,string];
  lanes: Lane[];
  risk: Point;
  marker: [string,number,number];
};
type Terrain = {
  ground: "bridge" | "fucheng" | "mianzhu" | "chengdu" | "jiange";
  title: string;
  basis: string;
  steps: [string,string,string];
  actions: [string,string];
  sites: Point[];
  plans: Scheme[];
  options: string[];
};

function shu(name: string, d: string, middle: number, end = 1): Lane {
  return { name, d, side: "shu", progress: [0,middle,end] };
}
function wei(name: string, d: string, middle: number, end = 1): Lane {
  return { name, d, side: "wei", progress: [0,middle,end] };
}
function grain(name: string, d: string, middle: number, end = 1): Lane {
  return { name, d, side: "grain", unit: "cart", progress: [0,middle,end] };
}

// The same fork, bridge approach and reverse slope in the two commanders' views.
const valley = "M174 415C132 382 229 344 247 273S355 196 444 173Q488 166 498 144T591 130";
const bank = "Q242 427 272 451T379 471Q456 488 548 482T717 482";
const back = "M591 130Q488 106 488 151C466 188 270 189 247 273S132 382 174 415" + bank;
const crossing = "Q766 483 769 546L777 667Q787 700 766 751";
const behind = "M591 130Q750 56 876 117Q966 129 1067 100";
const guard = "M765 494Q708 482 781 442T897 380C940 348 1009 360 955 291S1100 246 1040 186Q1010 149 1067 100";
const stores = "M1151 47Q1113 105 1060 121C988 178 1106 206 991 246S1032 315 960 362L827 429";
const rear = "M61 503Q103 451 164 439";
const exiting = "M440 58Q350 83 408 111T385 177T345 280";
const gate = "M254 503C325 405 275 409 323 351Q360 300 345 273";
const approach = "M599 112Q543 143 592 219T570 311";
const leave = "M582 441C575 500 542 552 607 581S685 643 780 651Q907 663 1045 736";

export const fields: Record<"return" | "block" | "mouth" | "wings" | "court" | "pass", Terrain> = {
  return: {
    ground: "bridge", title: "阴平桥头 · 隔山调敌",
    basis: "《邓艾传》记桥头已有守军，孔函谷可通北道。山后视线、折返点和后队位置为推想。",
    steps: ["归路被截","绕山或直进","再看桥头"], actions: ["推演进军","看桥头空隙"],
    sites: [[10,35],[30,18],[62,8],[75,73],[10,73]],
    options: ["若守军北调","若守军不动"],
    plans: [
      { reports: ["近路沿河直抵桥头。绕上山背，守桥的人得猜你的目标，后队却要多走一段。","前队已绕到山背。隔着山脊，看不见守军动没动。试着折回河岸。","若守军向北回拦，折返的前队就有机会抢桥。粮队仍在后面，通道要留多久？"],
        lanes: [
          { ...shu("姜维前队",valley,1), turn: back + crossing },
          wei("守桥军",guard,0,.78),
          { ...grain("后队辎重",rear + "Q157 373 242 316",1), turn:"M242 316Q80 413 239 453T507 516" },
        ], risk: [565,132], marker: ["桥头空出",50,73] },
      { reports: ["沿山脚走，能省下爬坡的脚程。桥面容不下全军并进。","前队沿河靠拢，守桥军不用猜来向。后队还在谷口。","若桥头未开，更多兵只能挤在岸上。前队回不来，后队也难往前送粮。"],
        lanes: [shu("姜维前队","M174 415"+bank,.61,.92),wei("守桥军","M766 494L740 482",.6),grain("后队辎重",rear+"Q333 533 533 514",.45,.9)],
        risk: [744,492], marker: ["前后拥在一岸",45,73] },
    ],
  },
  block: {
    ground: "bridge", title: "阴平桥头 · 守桥还是护后",
    basis: "《晋书·文帝纪》记诸葛绪自祁山来。《邓艾传》记北道可出守军之后。运粮线路及姜维下一步均为推想。",
    steps: ["桥在我手","守军调动","试探敌意"], actions: ["部署守军","推想姜维动向"],
    sites: [[75,73],[60,8],[74,24],[29,18],[87,54]],
    options: ["若姜维北进","若姜维折返"],
    plans: [
      { reports: ["从桥头到北道要沿山脚绕行。自己向北截住来兵，桥口便少了一道屏障。","守军离桥，转向山后。北道与来粮的路交在一起。","若姜维继续向北，两军可能在粮道前相遇。桥在身后，已难兼顾。"],
        lanes: [wei("诸葛绪",guard,.44,.86),shu("姜维动向",behind,0,.8),grain("祁山来粮",stores,.07,.18)],
        risk: [763,497], marker: ["回援隔着山路",52,44] },
      { reports: ["占住桥面，归军难从正面过。山后那条路，只能靠探马打听。","守军收紧桥口，粮车却要从北道旁经过。","若姜维直取后方，守军仍在桥上，粮车却可能被拦在山后。"],
        lanes: [wei("诸葛绪","M754 481L769 531",.6),shu("姜维动向",behind,0,1),grain("祁山来粮",stores,.1,.16)],
        risk: [1040,126], marker: ["来粮受威胁",59,40] },
    ],
  },
  mouth: {
    ground: "fucheng", title: "涪县 · 把敌军堵在哪儿",
    basis: "《黄权传》记黄崇劝诸葛瞻速行据险，勿令敌入平地。山口位置、双方脚程和展开方式均为示意。",
    steps: ["江油来路","争抢山口","山口与平地"], actions: ["向山口进发","看魏军能否展开"],
    sites: [[12,72],[13,36],[53,10],[34,91],[69,62]], options: [],
    plans: [
      { reports: ["江油方向的山路在这里收窄。若能先到，少数人就能占住正面。","前锋抢到山口，粮车还没赶到涪县。先头若遇敌，后军来得及接应吗？","假设蜀军先占窄口，魏军只得排成长列。前队受阻，后面的兵暂时用不上。"],
        lanes: [shu("蜀军前锋",gate,.86),wei("魏军纵队",exiting,.35,.69),grain("成都来粮","M389 784Q261 739 233 654L245 573",.33)],
        risk: [349,269], marker: ["只能纵列接近",53,37] },
      { reports: ["先派少量探马查路。主力能在城下整队，山口却还空着。","探马能报信，拦不住整支纵队。若魏军先出山，平地能容多少路兵？","山口一过，来兵就能向两侧展开。蜀军要同时顾着城前和侧面。"],
        lanes: [{...shu("蜀军探马","M263 501Q311 432 266 301",.54),unit:"scout"},
          wei("魏军前列",exiting+"Q342 370 332 443",.56),
          wei("魏军一翼",exiting+"Q438 351 542 433",.35),
          wei("魏军外翼",exiting+"Q523 274 778 332",.08),
          grain("成都来粮","M389 784Q261 739 233 654L245 573",.55)],
        risk: [556,367], marker: ["可从侧面绕行",71,22] },
    ],
  },
  wings: {
    ground: "mianzhu", title: "绵竹 · 两翼能否齐进",
    basis: "《邓艾传》记邓忠出其右、师纂出其左，初战皆退。左右以蜀军面向为准。再攻的配合与先退次序为推想。",
    steps: ["两军列阵","分头调兵","两翼牵制"], actions: ["调动两翼","检验配合"],
    sites: [[73,51],[24,20],[24,85],[88,24],[87,87]],
    options: ["若两翼齐进","若师纂先退","若邓忠先退"],
    plans: [
      { reports: ["平地容得下两路进攻。上路师纂对蜀军左翼，下路邓忠对蜀军右翼。","两队同时向前。若有一翼退却，对手就能把那一侧的兵抽到中间。","若同时压住两翼，蜀军难以调兵互救。两路离粮队更远，也没有余力久攻。"],
        lanes: [wei("师纂","M820 287C707 167 556 180 420 292",.58),wei("邓忠","M820 562C695 686 526 656 420 565",.58),
          grain("随军粮","M1036 618Q919 566 907 477L739 445",.46)],
        risk: [615,425], marker: ["两翼同时受压",49,52] },
      { reports: ["两翼刚退。背后的空地能容军队收拢，却没有山口可借。","师纂、邓忠从两端退向阵后。正面留给谁来掩护？","若能收拢队伍，可以重整战线。只靠带出山的余粮，在这里多停一天就少一天。"],
        lanes: [wei("师纂","M820 287Q936 285 1052 374",.58),wei("邓忠","M820 562Q949 561 1052 463",.58),
          grain("随军粮","M1036 618Q1129 580 1121 466",.59)],
        risk: [1054,591], marker: ["正面让出",49,52] },
    ],
  },
  court: {
    ground: "chengdu", title: "成都 · 四条出路",
    basis: "《谯周传》载奔吴、奔南之议。《后主传》裴注引《汉晋春秋》载背城一战之议。图只示方向，不代表实际行程。",
    steps: ["兵临城外","城门内外","去留的代价"], actions: ["推演部署","看后续接应"],
    sites: [[35,43],[65,11],[14,71],[84,25],[24,56]], options: [],
    plans: [
      { reports: ["只有使者出北门，朝廷与军民仍留城中。谁来守住其余城门？","使者走北路，守军留在城墙以内。此时城内还等不到答复。","使者若能接近魏营，城中也还得等回音。保全城中军民的条件能否谈妥？"],
        lanes: [{...shu("北行使者","M590 368L590 262Q573 214 589 204",.56),unit:"envoy"},grain("城内接应","M415 447L500 411L501 337",.55)],
        risk: [590,167], marker: ["使出，城留",74,54] },
      { reports: ["车驾从南门出城。过水以后是山路，能走多快取决于最后一队人。","前队已出南门，粮队还在城里。过河处越窄，前后越容易拉开。","山能阻敌，也能拖慢随行人马。翻山以后，还得另筹粮食。"],
        lanes: [shu("车驾南行","M581 377L578 463Q574 546 439 577T191 673T63 759",.39),
          grain("随行粮队","M443 447L552 451Q564 538 413 559T247 612",.23,.77)],
        risk: [459,575], marker: ["过水再入山",56,86] },
      { reports: ["东门外有路沿河谷伸向远方。走出成都以后，接应在哪里？","车驾已离城，护卫和粮队要从城防中抽调。","这条路通向盟国。走到接应之处以前，沿途人马都得靠随行粮队。"],
        lanes: [shu("车驾东行","M589 377L755 377C850 349 950 378 1059 327L1166 288",.48),
          grain("随行粮队","M478 449Q594 399 739 404T1035 367",.23,.85)],
        risk: [1080,318], marker: ["前方待接应",70,62] },
      { reports: ["要留在成都，先把城里能调的人送上城墙，粮械也得分到各门。","兵分两侧，先补临敌的北面。南门与东门又能留下多少守军？","若城外迟迟没有援军，城墙越长，轮换与补给就越吃紧。"],
        lanes: [shu("西侧城防","M571 378L424 366L438 270L535 270",.56),shu("东侧城防","M604 378L746 366L727 270L640 270",.56),
          grain("城内粮械","M571 460L636 398L594 301",.58)],
        risk: [585,268], marker: ["四门分兵",53,82] },
    ],
  },
  pass: {
    ground: "jiange", title: "剑阁 · 关内与关外",
    basis: "《姜维传》记列营守险，又记成都去向有数说。钟会能否跟进、营粮转运及道路分岔均为推想。",
    steps: ["从关内北望","守军去留","关口之后"], actions: ["调动守军","看身后变化"],
    sites: [[36,47],[64,14],[83,76],[14,76],[41,89]], options: [],
    plans: [
      { reports: ["关外的兵挤在一条路上。若转向东南寻驾，必须把人从这道门上撤下来。","前队已经离关。辎重还在岔路口，关外的兵若动，后队就要边走边挡。","若钟会乘隙跟进，崖壁会遮住他的前锋。出山前，能否先把粮队送走？"],
        lanes: [shu("守军东撤",leave,.51),wei("钟会若跟进",approach+"Q594 348 583 439L578 517",.38),
          grain("撤营辎重","M417 640L556 593Q663 676 760 684T1001 752",.37,.65)],
        risk: [588,431], marker: ["关道空出",64,52] },
      { reports: ["从关内北望，钟会正受阻于两壁之间。可这道窄门只能拦北面的来兵。","营中人马补入关口。前队顶住窄处，关外的兵便挤不上来。","若继续守住关道，钟会难从两侧绕开。可成都方向仍无确报，谁去寻找车驾？"],
        lanes: [shu("守军轮换","M435 642Q580 584 580 555L582 446",.48),wei("钟会军",approach,.62),
          grain("营中存粮","M353 678L472 641Q608 600 619 515",.5)],
        risk: [267,705], marker: ["关前受阻",65,46] },
    ],
  },
};

export type Field = keyof typeof fields;
export function fieldFor(index: number, side: string): Field | undefined {
  if (index === 1) return side === "jiang-wei" ? "return" : side === "zhuge-xu" ? "block" : undefined;
  if (index === 3) return side === "zhuge-zhan" ? "mouth" : side === "deng-ai-mianzhu" ? "wings" : undefined;
  if (index === 4) return side === "liu-shan-court" ? "court" : side === "jiang-wei-jiange" ? "pass" : undefined;
}

export function preview(field: Field, plan: number, variation: number): Scheme {
  const base = fields[field].plans[plan];
  if (!variation) return base;
  const [first, second, supply] = base.lanes;
  const [start, mid] = base.reports;
  if (field === "return" && plan === 0) return {
    ...base, lanes: [{...first, turn: back}, {...second, progress:[0,0,0]}, supply],
    reports: [start, mid, "若守军按兵不动，折回河岸仍会撞上桥头守军。前队多走一段，后队更难脱身。"],
    risk: [759,488], marker: ["折返仍受阻",48,73],
  };
  if (field === "block") return {
    ...base, lanes: [first, {...second, d: back + (plan ? "" : crossing), progress: [0,0,1]}, supply],
    reports: [start, mid, plan ? "若姜维回头，正撞上守桥军。但北面虚实仍要靠探马打听。" : "若姜维此时折返，守军与桥头隔着整段山路。归军可能抢到空隙。"],
    risk: [758,489], marker: [plan ? "桥头仍有守军" : "桥口可能失守",46,73],
  };
  if (field === "wings" && plan === 0) {
    const upper = variation === 1;
    const pull = upper ? first : second;
    const other = upper ? second : first;
    const retreat = {...pull, turn:upper ? "M420 292Q588 129 820 287" : "M420 565Q602 730 820 562", progress:[0,1,1] as Lane["progress"]};
    return {
      ...base, lanes: [upper ? retreat : other, upper ? other : retreat, supply,
        shu("蜀军若转向",upper ? "M368 308Q534 322 497 507" : "M368 549Q534 548 497 350",0)],
      reports: [start, mid, "若" + pull.name + "先退，蜀军就可能从这一翼抽兵，侧击仍在进攻的" + other.name + "。"],
      risk: [474,upper ? 543 : 299], marker: [other.name+"侧面暴露",56,51],
    };
  }
  return base;
}
