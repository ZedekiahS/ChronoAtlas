// All positions are on the 1536 × 1024 paintings. Fractions cue a rehearsal,
// not measured distances, troop strengths or travel times.
export type Phase = 0 | 1 | 2;
export type Plan = 0 | 1;
export type Field = "gorge" | "ferry" | "camps" | "assault";
export type Unit = "fleet" | "foot" | "barge" | "porter" | "evac";
export type Lane = {
  name: string;
  unit: Unit;
  path: string;
  at: [number, number, number];
  status: [string, string, string];
};
type Position = [x: number, y: number];
type Scheme = {
  lanes: Lane[];
  risk: Position;
  callout: [label: string, left: number, top: number];
  reports: [string, string, string];
};
type Scenario = {
  title: string;
  basis: string;
  places: Position[];
  steps: [string, string, string];
  actions: [string, string];
  schemes: [Scheme, Scheme];
};

export function fieldFor(index: number, side: string): Field | undefined {
  if (index === 2 && side === "liu") return "gorge";
  if (index === 4 && side === "sun") return "ferry";
  if (index === 4 && side === "liu") return "camps";
  if (index === 5 && side === "sun") return "assault";
}

export function isSupport(unit: Unit) {
  return unit === "barge" || unit === "porter" || unit === "evac";
}

// The supply and launch paths share the same throat. Only the outer basins
// have room for an extra column. Returning boats retrace the launch track.
const water = "M348 707C474 681 534 621 608 599S815 574 870 572S1118 575 1310 562";
const upstream = "M56 508Q215 555 335 624C428 675 534 603 608 599Q681 585 786 579";
const south = "M300 806C341 852 389 889 451 842S549 806 609 822S666 792 733 791Q840 782 733 742Q707 725 787 703C831 689 827 736 977 697Q1059 665 924 638Q893 632 950 604";
const ferryRoad = "M532 256C674 285 803 273 765 356Q751 397 796 432L578 600C500 717 642 660 647 737S742 766 870 826";
const frontBank = "M1439 426Q1230 498 1108 537T796 432";
const toShore = "M1439 426Q1240 506 1090 530C957 545 813 430 578 576";
// The same beach, trail junctions and terraces viewed from opposite sides.
export const tents = [[204,486], [506,493], [677,268]] as const;
const unload = "M230 346C136 400 286 403 142 448Q89 471 203 486C282 501 293 624 386 619C488 615 352 551 466 534L506 493";
const track = "M210 485C323 509 283 640 390 618C488 600 346 548 497 513C608 495 578 557 694 565L869 584Q985 538 1071 534L1326 551";
const coast = "M78 202Q234 247 430 191C594 126 790 134 989 204Q1158 247 1244 321";
const landing = "M1256 335Q1316 389 1275 412C1219 453 1397 461 1369 526L1307 558";
const direct = "M1280 557Q1126 482 954 552C847 602 823 562 711 566Q620 570 564 509";
const flank = "M1211 489Q1066 524 982 497C912 445 835 486 861 382Q868 351 777 333Q752 321 729 284";
const gear = "M1234 332Q1289 389 1253 408C1188 439 1343 475 1325 516L1260 566";
const retreat = "M561 513Q611 572 711 566C853 558 847 600 960 562Q1109 488 1285 565";

export const fields: Record<Field, Scenario> = {
  gorge: {
    title: "秭归出峡 · 进易退难",
    basis: "《先主传》记吴班、陈式水军已屯夷陵。《黄权传》记黄权担心顺流进易退难。",
    places: [[12,35],[17,89],[56,37],[86,32],[56,88]],
    steps: ["后军在秭归", "顺流出峡", "若前队折返"],
    actions: ["推船出峡", "试让前队回船"],
    schemes: [{
      lanes: [
        { name: "先锋船", unit: "fleet", path: water, at: [.04,.95,.25], status: ["秭归待发","先到下游","已过窄口"] },
        { name: "粮船", unit: "barge", path: upstream, at: [.08,.32,.32], status: ["从巫县来","暂泊宽水","让出峡口"] },
      ],
      risk: [1284,553],
      callout: ["回船已过峡",35,44],
      reports: [
        "让先锋探路。主力守住秭归，先把运粮船留在上游宽水处。",
        "先锋已经出峡。后军能接应回船，可若前面急需增援，还得再过一次窄口。",
        "粮船在宽处候着，回船能单独过峡。让出了水路，留在下游的人就得多等一程粮。",
      ],
    },{
      lanes: [
        { name: "前船", unit: "fleet", path: water, at: [.04,.95,.67], status: ["秭归待发","先到下游","逆流等候"] },
        { name: "主力", unit: "foot", path: south, at: [.04,.58,.81], status: ["南岸集结","山路行军","隔岭等船"] },
        { name: "粮船", unit: "barge", path: upstream, at: [.08,.77,.95], status: ["从巫县来","跟进峡口","迎面来船"] },
      ],
      risk: [875,569],
      callout: ["两船相向",74,43],
      reports: [
        "主力沿南岸走，船队随行。山路得绕过几道弯，水上却要趁流赶路。",
        "前船先出了峡，主力还在翻岭。粮船跟得越近，留给逆水回船的空隙越小。",
        "若前船此刻回头，两队就在狭口两头相望。哪一队先让？山路上的人还得等船送粮。",
      ],
    }],
  },
  ferry: {
    title: "夷道求救 · 一渡两用",
    basis: "《陆逊传》记孙桓在夷道被围，向陆逊求救。援军从哪里抽、走哪处渡口，原文未载。",
    places: [[30,9],[13,70],[39,38],[70,92],[87,29]],
    steps: ["两线待援", "兵船调动", "若渡船迟到"],
    actions: ["调动援军", "试让船迟到"],
    schemes: [{
      lanes: [
        { name: "援军", unit: "foot", path: ferryRoad, at: [.12,.31,.66], status: ["夷陵待发","到北滩","先队过江"] },
        { name: "分运粮船", unit: "barge", path: toShore, at: [.05,.57,.79], status: ["下游来船","向渡口靠","仍在江心"] },
      ],
      risk: [458,246],
      callout: ["先队等粮",25,86],
      reports: [
        "从夷陵抽一队，先过江再穿过山口。城外还有围军，渡过江只走了一半。",
        "援军在北滩等船。下游若分船送他们过江，夷陵正面能接到的粮就少了。",
        "假定先队已经过江，后船却迟迟不到。山口前的人等粮，原来守在夷陵的队伍也少了一支。",
      ],
    },{
      lanes: [
        { name: "机动兵", unit: "foot", path: "M527 256Q397 216 317 253Q222 287 148 186", at: [.04,.73,.95], status: ["夷陵待发","守住隘口","仍在正面"] },
        { name: "粮船", unit: "barge", path: frontBank, at: [.06,.62,.84], status: ["下游来船","集中北岸","未到北滩"] },
      ],
      risk: [1080,762],
      callout: ["城内待援",72,59],
      reports: [
        "机动兵留在北岸，守住通向夷陵的隘口。江对岸的孙桓暂时只能靠城内储备。",
        "把粮船都引向夷陵。守正面的兵不必排队过江，可要改派援军，得先把人从隘口调回来。",
        "即便船来得迟，正面还有整队人马。若城中又来催援，调兵、渡江、穿谷，哪一步也省不了。",
      ],
    }],
  },
  camps: {
    title: "猇亭驻军 · 粮到哪一营",
    basis: "《先主传》记刘备沿山越岭进至猇亭。《陆逊传》记蜀军沿途设营。取水、运粮方式为推演。",
    places: [[11,8],[28,31],[39,71],[83,9],[83,71]],
    steps: ["船粮在上游", "水陆分行", "再送一程"],
    actions: ["送出一批粮", "试送到前队"],
    schemes: [{
      lanes: [
        { name: "前队", unit: "foot", path: track, at: [.04,.46,.66], status: ["留在山脚","翻过山肩","分守谷口"] },
        { name: "粮船", unit: "barge", path: "M78 202Q234 247 230 346", at: [.09,.78,.78], status: ["驶向猇亭","卸粮滩停船","泊在山脚"] },
        { name: "背粮队", unit: "porter", path: unload, at: [.12,.12,.78], status: ["在滩头等船","从滩头接粮","仍在陡坡"] },
      ],
      risk: [342,598],
      callout: ["粮在后坡",17,78],
      reports: [
        "山肩能遮住营地。试把船粮卸在左边的滩头，看背粮队要绕几道弯才能赶上前队。",
        "船靠了滩，粮才走完水路。山营之间隔着深沟，背粮队得先下到鞍部，再爬另一面坡。",
        "前队守住谷口时，粮还在后坡。若山上缺水，取水的人也要下山，来回挤在同一条窄路上。",
      ],
    },{
      lanes: [
        { name: "前队", unit: "foot", path: track, at: [.04,.53,.98], status: ["留在山脚","越过山肩","到前滩下方"] },
        { name: "粮船", unit: "barge", path: coast, at: [.02,.84,.97], status: ["沿江待发","绕过山嘴","前滩卸粮"] },
        { name: "接粮队", unit: "porter", path: landing, at: [.92,.92,.24], status: ["在前方待命","在前方候船","到滩头接粮"] },
      ],
      risk: [767,154],
      callout: ["前滩交粮",68,35],
      reports: [
        "让粮多走一段水路。陆军沿山道前出，约在右侧江滩接船，省下背粮翻岭的脚力。",
        "船已绕过山嘴，岸上的前队还在过岭。山脊挡住双方视线，船要等人，还是继续往前？",
        "粮在前滩交接，只需再走一段缓坡。若江上被截，这条短路的尽头却没有别的粮可接。",
      ],
    }],
  },
  assault: {
    title: "猇亭诸营 · 隔岭能否齐进",
    basis: "《陆逊传》记刘备舍船就步，处处结营。两路能否同时抵达，留给你推演。",
    places: [[14,61],[36,67],[58,13],[87,71],[84,18]],
    steps: ["本营待命", "按约行动", "若山路受阻"],
    actions: ["同时推演", "改试山路受阻"],
    schemes: [{
      lanes: [
        { name: "正面", unit: "foot", path: direct, at: [.1,.95,.95], status: ["沿谷集结","到中营前","独对中营"] },
        { name: "山侧", unit: "foot", path: flank, at: [.22,.92,.61], status: ["山脚集结","到高营前","受阻半坡"] },
        { name: "军械", unit: "porter", path: gear, at: [.06,.92,.92], status: ["江滩卸载","接近本营","仍在后方"] },
      ],
      risk: [848,398],
      callout: ["侧队受阻",71,32],
      reports: [
        "正面走谷底，侧队绕上山脊。两条路在山脚分开，越往前，越难看见另一队的旗。",
        "假定两队如约抵达，各牵住一座营。试让绕山的一队慢下来，看正面还剩多少接应。",
        "换一种走法再看。正面已到营前，侧队却被山弯挡在半坡。高营若能抽人，先到的这队该不该等？",
      ],
    },{
      lanes: [
        { name: "试攻队", unit: "foot", path: retreat, at: [.03,.88,.88], status: ["正面营外","回到本营","在谷口整队"] },
        { name: "后送", unit: "evac", path: "M1307 556Q1430 500 1277 432Q1261 421 1290 395L1256 334", at: [.07,.9,.9], status: ["营前集结","送往江滩","江边候船"] },
      ],
      risk: [633,421],
      callout: ["伤兵候船",69,32],
      reports: [
        "先把正面的人接回来，沿另一条路后送伤兵。收队能让人喘口气，也给山上的守军留出时间。",
        "队伍回到谷口，伤兵沿缓坡往江边走。山上各营之间还有没有空隙，营里看不见。",
        "若山路一时难走，收回的兵不用孤身等援。可等到下一次出兵，山上的缺口还在吗？",
      ],
    }],
  },
};
