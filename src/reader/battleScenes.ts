import type { guanduSituation } from "./guanduMapData";
import type { Scene, SceneLabel, SceneRoute, Sheet } from "./PaintedScene";

// Painted by scripts/paint-battles.mjs. The boxes below are the ones the layers are cut to there.
import riverGround from "../assets/battles/river/ground.webp";
import riverMoored from "../assets/battles/river/moored.webp";
import riverLetter from "../assets/battles/river/letter.webp";
import riverSail from "../assets/battles/river/sail.webp";
import riverBlaze from "../assets/battles/river/blaze.webp";
import siegeGround from "../assets/battles/siege/ground.webp";
import siegeRing from "../assets/battles/siege/ring.webp";
import siegeRide from "../assets/battles/siege/ride.webp";
import campsGround from "../assets/battles/camps/ground.webp";
import campsAssault from "../assets/battles/camps/assault.webp";
import campsBlaze from "../assets/battles/camps/blaze.webp";
import grainGround from "../assets/battles/granaries/ground.webp";
import grainCarts from "../assets/battles/granaries/grain.webp";
import grainMarch from "../assets/battles/granaries/march.webp";
import grainAttack from "../assets/battles/granaries/attack.webp";
import grainRiders from "../assets/battles/granaries/riders.webp";
import grainAssault from "../assets/battles/granaries/assault.webp";
import grainBlaze from "../assets/battles/granaries/blaze.webp";
import floodGround from "../assets/battles/flood/ground.webp";
import floodShips from "../assets/battles/flood/ships.webp";
import floodOath from "../assets/battles/flood/oath.webp";

const moored: Sheet = { src: riverMoored, box: [640, 500, 300, 110] };
const letter: Sheet = { src: riverLetter, box: [560, 390, 110, 80] };
const sail: Sheet = { src: riverSail, box: [300, 280, 620, 220] };
const riverFire: Sheet = { src: riverBlaze, box: [0, 0, 1200, 360] };
const river = { id: "river", kind: "江面图", ground: riverGround };
const banks: SceneLabel[] = [
  { at: [600, 176], text: "北岸 · 曹操", side: "cao" },
  { at: [330, 690], text: "南岸 · 周瑜", side: "sun" },
];

/** 赤壁. The north bank must not see the fire being prepared, nor learn who plans it. */
export const riverScenes = {
  south: (shot: number): Scene => ({
    ...river, title: "隔江对峙", labels: shot ? [...banks, { at: [830, 612], text: "蒙冲斗舰", note: "黄盖备下的船", side: "sun" }] : banks,
    sheets: shot ? [moored] : [], focus: shot ? [640, 470] : [600, 380], zoom: shot ? 1.18 : 1,
    description: "两军隔江相对。曹军的船沿北岸排开，首尾相接，周瑜的船在南岸。" + (shot ? "黄盖的船停在南岸，外面裹着帷幕。" : ""),
    note: "船数和营帐不按图计算",
  }),
  north: (shot: number): Scene => ({
    ...river, title: "一封信过江", labels: banks, sheets: [letter],
    routes: [{ d: "M616 560 V478 M616 398 V344", text: "黄盖的信", at: [712, 430], dashed: true }],
    focus: shot ? [600, 330] : [600, 380], zoom: shot ? 1.18 : 1,
    description: "一只小船带着信，从南岸驶往北岸。", note: "船数和营帐不按图计算",
  }),
  fire: {
    ...river, title: "火船近岸", sheets: [riverFire, sail], light: "dusk", focus: [600, 330],
    labels: [banks[0], banks[1], { at: [612, 520], text: "黄盖 · 十艘船", side: "sun" }],
    routes: [{ d: "M914 540 Q910 488 880 442", text: "东南风", at: [880, 562] }],
    description: "十艘船从南岸驶向北岸，在离曹军二里多处一齐点火。东南风吹向北岸，大火烧了船，又烧到岸上的营寨。",
    note: "十艘船、东南风和二里，依据《江表传》",
  } satisfies Scene,
};

const siege = { id: "siege", kind: "城下图", ground: siegeGround, note: "人数不按图计算" };
const ring: Sheet = { src: siegeRing, box: [380, 400, 520, 270] };
const field: SceneLabel[] = [
  { at: [600, 46], text: "江陵 · 曹仁", side: "cao" },
  { at: [236, 332], text: "壕沟" },
  { at: [640, 592], text: "牛金 · 三百人", side: "cao" },
  { at: [850, 446], text: "周瑜前锋 · 数千人", side: "sun" },
];

/** 江陵, from the wall. */
export const siegeScenes = {
  inside: (shot: number): Scene => ({
    ...siege, title: "江陵城下", sheets: [ring], labels: field,
    focus: shot % 3 ? [640, 470] : [600, 380], zoom: shot % 3 ? 1.22 : 1,
    description: "江陵城外有一道壕沟。沟外，牛金的人被周瑜的前锋围在中间。",
  }),
  ride: {
    ...siege, title: "曹仁冲过壕沟", sheets: [ring, { src: siegeRide, box: [540, 230, 190, 300] }], focus: [620, 400], zoom: 1.08,
    labels: [...field, { at: [752, 300], text: "曹仁 · 数十骑", side: "cao" }],
    description: "曹仁带几十名骑兵从江陵城冲过壕沟，冲进围住牛金的人群。",
  } satisfies Scene,
};

const camps = { id: "camps", kind: "连营图", ground: campsGround };
/** 猇亭, seen from the river. */
export const campScenes = {
  waiting: (shot: number): Scene => ({
    ...camps, title: "蜀军处处扎营", focus: [600, 400], zoom: shot % 3 ? 1.14 : 1,
    labels: [{ at: [600, 286], text: "刘备 · 连营", side: "liu" }, { at: [300, 696], text: "陆逊", side: "sun" }, { at: [760, 566], text: "长江" }],
    description: "蜀军的营寨沿着山连成一线，吴军隔着江望过去。", note: "营数和两军的位置不按图计算",
  }),
  fire: {
    ...camps, title: "火烧连营", light: "dusk", focus: [600, 380],
    sheets: [{ src: campsBlaze, box: [0, 0, 1200, 460] }, { src: campsAssault, box: [20, 380, 1120, 220] }],
    labels: [{ at: [600, 262], text: "刘备 · 连营", side: "liu" }, { at: [480, 556], text: "吴军", note: "每人一把茅草", side: "sun" }, { at: [840, 556], text: "长江" }],
    description: "吴军每人拿着一把茅草，从江边攻上去。山脚的营寨一座接一座烧了起来。", note: "营数和两军的位置不按图计算",
  } satisfies Scene,
};

const flood = { id: "flood", kind: "水围图", ground: floodGround, light: "rain" as const, note: "船数和人数不按图计算" };
const ships: Sheet = { src: floodShips, box: [60, 170, 1100, 440] };
const drowned: SceneLabel[] = [
  { at: [600, 176], text: "樊城 · 曹仁", side: "cao" },
  { at: [590, 588], text: "关羽 · 大船", side: "liu" },
  { at: [210, 604], text: "汉水" },
  { at: [605, 676], text: "襄阳 · 吕常", side: "cao" },
];

// Closer to the wall, the far shore is out of the picture.
const near = drowned.slice(0, 3);

/** 樊城 in the flood of 219. */
export const floodScenes = {
  inside: (shot: number): Scene => ({
    ...flood, title: "水漫樊城", sheets: [ships], labels: shot % 3 ? near : drowned, focus: shot % 3 ? [600, 360] : [600, 400], zoom: shot % 3 ? 1.24 : 1,
    description: "汉水漫过平地，樊城的城墙只剩几板高露在水面上，有几处已经塌了。关羽的大船围在城外，襄阳在南岸。",
  }),
  oath: {
    ...flood, title: "死守樊城", sheets: [ships, { src: floodOath, box: [630, 356, 120, 60] }], focus: [640, 390], zoom: 1.24,
    labels: [...near, { at: [716, 330], text: "满宠 · 沉白马", side: "cao" }],
    description: "樊城泡在水里，关羽的大船围在城外。城头上，满宠把一匹白马沉进水里，和将士盟誓。",
  } satisfies Scene,
};

type Sketch = NonNullable<ReturnType<typeof guanduSituation>["sketch"]>;
export const campTitles = {
  grain: "袁军运粮", report: "乌巢粮营", raid: "夜袭乌巢", alarm: "乌巢告急",
  riders: "援骑逼近", split: "分兵救援", fall: "乌巢失守",
} satisfies Record<Sketch, string>;

/** 官渡 and 乌巢. Only the moves already reported may show, and in play the grain camp stays out of the picture until 许攸 tells of it.
 *  `watching` is the spectator's film, which names more than a seat may know. */
export function guanduScene(sketch: Sketch, watching = false): Scene {
  const split = sketch === "split" || sketch === "fall";
  const attack = split || sketch === "alarm" || sketch === "riders";
  const fallen = sketch === "fall";
  const raid = attack || sketch === "raid";
  const secret = sketch === "grain" && !watching;
  const depot = { at: [790, 62], text: "乌巢粮营", note: fallen ? "曹军破营" : attack ? "淳于琼退守" : watching ? "淳于琼接粮" : "淳于琼看守", side: "yuan" } satisfies SceneLabel;
  const labels: SceneLabel[] = [
    ...(secret ? [] : [depot]),
    { at: [480, 306], text: "袁军大营", note: split ? "兵分两路" : attack ? "粮营告急" : "袁绍", side: "yuan" },
    { at: [470, 704], text: "曹军大营", note: split ? "曹营未下" : raid ? "曹洪留守" : "曹操", side: "cao" },
  ];
  const routes: SceneRoute[] = [
    ...(sketch === "grain" ? [secret
      ? { d: "M752 236 Q700 300 628 336", text: "接应粮车", at: [806, 292], side: "yuan" } satisfies SceneRoute
      : { d: "M1160 60 Q1010 62 930 108", text: "接应粮车", at: [1040, 100], side: "yuan" } satisfies SceneRoute] : []),
    ...(sketch === "report" ? [{ d: "M232 420 C150 480 150 580 232 632", text: "许攸来投", at: [150, 526], dashed: true } satisfies SceneRoute] : []),
    ...(raid ? [{ d: "M712 676 C930 640 1040 500 1000 400 C980 320 950 270 892 224", text: attack ? "猛攻粮营" : "轻兵夜行", at: [1010, 420], side: "cao" } satisfies SceneRoute] : []),
    ...(split || sketch === "riders" ? [{ d: "M616 338 Q660 262 716 216", text: split ? "轻骑救粮" : "援骑逼近", at: [612, 238], side: "yuan" } satisfies SceneRoute] : []),
    ...(split ? [{ d: "M380 470 V566", text: "重兵攻营", at: [300, 530], side: "yuan" } satisfies SceneRoute] : []),
  ];
  const sheets: Sheet[] = [
    ...(sketch === "grain" && watching ? [{ src: grainCarts, box: [850, 0, 350, 120] } satisfies Sheet] : []),
    ...(fallen ? [{ src: grainBlaze, box: [540, 0, 460, 220] } satisfies Sheet] : []),
    ...(sketch === "raid" ? [{ src: grainMarch, box: [680, 210, 380, 470] } satisfies Sheet] : []),
    ...(attack ? [{ src: grainAttack, box: [640, 60, 340, 220] } satisfies Sheet] : []),
    ...(split || sketch === "riders" ? [{ src: grainRiders, box: [600, 200, 180, 140] } satisfies Sheet] : []),
    ...(split ? [{ src: grainAssault, box: [270, 500, 460, 100] } satisfies Sheet] : []),
  ];
  return {
    id: "granaries", kind: "近营示意", title: campTitles[sketch], ground: grainGround, sheets, labels, routes,
    focus: secret ? [500, 520] : [610, 380], zoom: secret ? 1.5 : 1,
    light: fallen ? "dawn" : raid ? "night" : undefined,
    description: [...routes.map(route => route.text), ...labels.map(({ text, note }) => text + " · " + note)].join("，"),
    note: "箭头只示行动方向，兵数不按图计算",
  };
}
