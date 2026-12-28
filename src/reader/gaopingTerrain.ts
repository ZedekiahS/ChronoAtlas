import { gaopingSources as s } from "./gaopingSources.ts";
import type { Passage, PassageView } from "./passageTypes.ts";

// 坐标沿用洛阳图的画幅，不折算成里数。两岸共用同一机位和道路。
export const cityFrame = [392, 168, 360, 240] as const;
export const riverFrame = [296, 286, 630, 420] as const;
function sites([x, y, w, h]: readonly number[], ...places: [number, number][]): [number, number][] {
  return places.map(([a, b]) => [100 * (a - x) / w, 100 * (b - y) / h]);
}

export const escort = "#006652", guard = "#214c82", envoy = "#ad361c";
const blocked = "#82331c";
const crossing = "V468C540 513 572 536 602 592L612 633";
const xu = "M612 633L602 592C670 596 753 572 808 575";

// 主线、接应线各自的四个停靠点以沿路距离计。橙红色的关卡横在受阻的一侧。
// 传书和车马不能共用一个开关，尤其是使者已过桥、后车未动的情形。
export function gaopingMove({ seat, plan, pressure, phase }: PassageView) {
  const hold = pressure && phase >= 2;
  function march(d: string, positions: number[]) {
    return { d, at: positions[phase] };
  }
  if (seat === "fan") {
    return plan === 0 ? {
      main: march("M575 295H540V210H505V243", [0, 31, 69, hold ? 69 : 100]),
      aid: march("M575 295H605V210H514", [0, 32, 70, hold ? 77 : 100]),
      barrier: hold ? [515, 210] : null, doubt: [509, 237],
    } : {
      main: march("M575 295H605V360Q613 385 622 398", [0, 28, 53, hold ? 53 : 100]),
      aid: march("M575 295H600V334", [0, 24, 78, 100]),
      barrier: hold ? [605, 354] : null, doubt: [605, 352],
    };
  }
  if (seat === "yi") {
    return {
      main: plan === 0
        ? march("M537 382Q580 369 587 387Q587 405 540 405" + crossing, [0, 15, 51, 100])
        : march("M540 382" + crossing, [0, 10, 42, 100]),
      aid: plan === 0
        ? march("M540 353" + crossing, [0, 9, hold ? 16 : 38, hold ? 16 : 76])
        : march("M540 353V388", [0, 45, 100, 100]),
      barrier: hold ? [540, 414] : null, doubt: plan === 0 ? [587, 389] : [612, 642],
    };
  }
  return plan === 0 ? {
    main: march(xu, [0, 14, 52, 100]),
    aid: march("M904 584Q872 578 840 576", [0, 8, hold ? 20 : 41, hold ? 20 : 100]),
    barrier: hold ? [870, 578] : null, doubt: [864, 573],
  } : {
    main: march("M612 633L602 592C572 536 540 513 540 468V350", [0, 24, 43, hold ? 43 : 100]),
    aid: march("M540 350V470C540 491 544 507 554 520", [0, 9, hold ? 26 : 58, hold ? 26 : 100]),
    barrier: hold ? [540, 467] : null, doubt: [540, 416],
  };
}

export const gaoping: Record<string, Passage> = {
  fan: {
    title: "洛阳城南 · 两道关口",
    steps: ["接召", "分路", "验令", "接应"],
    sites: sites(cityFrame, [574, 249], [487, 191], [445, 241], [658, 352], [674, 388]),
    condition: "营门与城门", options: ["若肯配合", "若坚持查验"],
    legend: [[envoy, "桓范"], [escort, "属吏与印信"], [blocked, "横杠 · 受阻"]],
    sources: [s.summon, s.thirdGate, s.former, s.bridgeRoad],
    note: "平昌门是南面自西数第三门。住宅、营地落点与街巷是示意，验令经过为推想。",
    brief: ({plan, pressure, phase}) => (plan === 0 ? [
      "太后召你接掌禁兵。召令能带你进宫，能让营中旧部听命吗？",
      "从宅前转上北街。属吏可另走东街，先替你通报。",
      "宫门前向西便是营地。拿到任命，下一步还要交接兵权。",
      pressure ? "营门仍在查验。人和召令都到了门外，兵还调不动。" : "若旧部接令，营中便有人听调。城南的车驾却隔着紧闭的门。",
    ] : [
      "车驾在外。大司农印能带在身上，却不能替你打开城门。",
      "出宅向东折南。这里正对平昌门，西边才是直通浮桥的宣阳门。",
      "门候司蕃是你举荐的旧吏。眼前要过的是他的关，身后还有随员。",
      pressure ? "若要逐一查验，印信和随员都留在城内，南路再近也无用。" : "若门候放行，人和印才有机会出城。出了城也还没见到车驾。",
    ])[phase],
  },
  yi: {
    title: "洛水浮桥 · 使者与辎重",
    steps: ["桥头", "传命", "过桥", "抵营"],
    sites: sites(riverFrame, [465, 327], [458, 390], [656, 386], [644, 445], [746, 650]),
    condition: "浮桥通行", options: ["若车马可过", "若只通使者"],
    legend: [[guard, "传令使者"], [escort, "城中接应"], [blocked, "横杠 · 限车"]],
    sources: [s.armory, s.beside, s.bridgeRoad, s.tents],
    note: "宣阳门南对浮桥。送帐幔见裴注，是否同使者一道走、桥上能过多少车马均无确数。",
    brief: ({plan, pressure, phase}) => [
      "太傅军守着洛水北岸。出了宣阳门，送往行在的车马与使者都得挤过桥口。",
      plan === 0 ? "使者先绕到蒋济处。若太尉肯一道作保，这句话便要两人担着。" : "由军前直下浮桥，只传奏章。城里的人马留在北岸守桥。",
      plan === 1 ? "使者独自过桥。无论车马能否通行，接应的人都留在北岸。"
        : pressure ? "先让使者单独过桥。话能传到南岸，车马仍得在北岸等。" : "使者过洛水，前方还隔着伊水。桥头畅通，车马也得跟在后面。",
      plan === 1 ? "使者带去的是交权的要求。守住了桥，不等于能让对方带车驾回来。"
        : pressure ? "使者能带去口信，帐幔食具却还在桥北。对岸凭什么信你？" : "使者先到，帐幔食具随后。能照应车驾，日后能否守诺仍要另算。",
    ][phase],
  },
  shuang: {
    title: "伊水南营 · 车驾的去路",
    steps: ["营中", "起行", "候援", "交接"],
    sites: sites(riverFrame, [463, 650], [831, 636], [465, 327], [451, 507], [855, 512]),
    condition: "沿途接应", options: ["若如约而至", "若迟迟不到"],
    legend: [[envoy, "车驾与随行"], [escort, "接应方向"], [blocked, "横杠 · 受阻"]],
    sources: [s.antlers, s.plan, s.dismissal],
    note: "营在伊水南。赴许是桓范的提议，图中只画出发方向，外军方位、接应与渡水均为推想。",
    brief: ({plan, pressure, phase}) => (plan === 0 ? [
      "鹿角护着车驾，也把车队圈在营里。往许昌，先得把人马引上东路。",
      "在伊水南折向东，不必走太傅军驻守的洛水浮桥。",
      "桓范说许昌有武库。兵器有人储备，路上的粮要等谁来送？",
      pressure ? "若外军迟迟不动，车驾仍在赴许路上，印信却不能充饥。" : "若外军带粮赶上，车队能接着东行。武库还在远处，路并没走完。",
    ] : [
      "离营北归，要把车驾从鹿角后送到太傅军把守的桥口。",
      "先过伊水，再向西北转。车队拉长，最前面的人已看不清营中。",
      "队伍抵近洛水南岸。传话的人能过桥，车驾还要等对岸接应。",
      pressure ? "接应未到，队首停在南岸，后队仍在两水之间。" : "若桥北接应，车驾便能依次过桥。进城后还有谁护得住你？",
    ])[phase],
  },
};
