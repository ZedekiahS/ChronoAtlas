/** Same anchors as china-places and Liu Bei's stops 54–56. A town stands for its
 * vicinity. A letter, army or convoy line is a direction, never a GPS track. */
export const locations = {
  chengdu: [104.06, 30.66],
  yangping: [106.62, 33.17],
  nanzheng: [107.02, 33.07],
  changan: [108.88, 34.30],
  dingjun: [106.68, 33.10],
  mianyang: [106.75, 33.17],
  jiangling: [112.19, 30.35],
} satisfies Record<string, [number, number]>;
type Place = keyof typeof locations;
type Frame = [number, number, number];
type Side = "liu" | "cao";
export type Town = {
  at: Place; label: string; dock: "left" | "right" | "top" | "bottom"; party?: Side;
};
export type Route = {
  from: Place; to: Place; bend: number;
  kind: "army" | "plan" | "letter" | "relay" | "link"; party: Side;
};
type Scene = {
  frame: Frame; marks: Town[]; routes: Route[]; caption: string; detail?: boolean;
};

const rear: Town = { at: "chengdu", label: "成都", party: "liu", dock: "bottom" };
const capital: Town = { at: "changan", label: "长安", party: "cao", dock: "top" };
const center: Town = { at: "nanzheng", label: "南郑", party: "cao", dock: "bottom" };
const front: Town = { at: "yangping", label: "阳平", dock: "top" };
const altar: Town = { at: "mianyang", label: "沔阳", party: "liu", dock: "top" };
const jing: Town = { at: "jiangling", label: "江陵", party: "liu", dock: "bottom" };
const approach: Route = { from: "chengdu", to: "yangping", kind: "army", party: "liu", bend: 1.3 };
const north: Route = { from: "yangping", to: "changan", kind: "army", party: "cao", bend: -1.9 };
const east: Route = { from: "mianyang", to: "jiangling", kind: "link", party: "liu", bend: .82 };

// The annual pattern starts with Zhang Lu in 215 and Cao Cao in 219.
// The first shot is already after Cao's entry. Winning the hill in spring
// is not the transfer of the commandery, which follows the withdrawal.
export function hanzhongHolder(index: number, revealed: boolean) {
  return index > 4 || (index === 4 && revealed) ? "蜀汉" : "曹操";
}

/** Reveal controls historical outcomes, independently of the interface step.
 * Only the review draws the three longer axes together. */
function shot(index: number, step: number, revealed: boolean, reviewing: boolean): Scene {
  if (reviewing) return {
    frame: [108.1, 32.31, 22],
    marks: [rear, { ...altar, label: "汉中" }, capital, jing],
    routes: [{ ...approach, to: "mianyang" }, { ...north, from: "mianyang" }, east],
    caption: "北进、北还与荆州联络示意",
  };
  const opening = step === 0 && !revealed;
  switch (index) {
    case 0: // 武帝纪，建安二十年。入南郑后是否继续南进尚未决定。
      if (opening) return {
        frame: [106.85, 33.1, 8],
        marks: [{ ...front, label: "阳平关", party: "cao" }, center],
        routes: [{ from: "yangping", to: "nanzheng", kind: "army", party: "cao", bend: -.08 }],
        caption: "破关至南郑 · 方向示意",
      };
      return {
        frame: [105.65, 31.9, 11.5],
        marks: [rear, { ...center, dock: "top", label: revealed ? "汉中 · 留守" : "南郑" }],
        routes: revealed ? [] : [{ from: "nanzheng", to: "chengdu", kind: "plan", party: "cao", bend: -1.3 }],
        caption: revealed ? "留兵守汉中 · 方位示意" : "若取蜀 · 情境推想",
      };
    case 1: // 法正传、先主传。不指定法正献策地点或行军实线。
      return {
        frame: opening ? [105, 31.65, 10.65] : [105.34, 31.92, 11],
        marks: [rear, revealed ? front : { ...front, label: "汉中 · 阳平", party: "cao" }],
        routes: opening ? [] : [revealed ? approach : { ...approach, kind: "plan" }],
        caption: opening ? "由蜀望汉中 · 方位示意" : revealed ? "进兵汉中 · 方向示意" : "若北进 · 情境推想",
      };
    case 2: // 杨洪传记急书及动员主张，未记投递、调运的具体行程。
      return {
        frame: opening ? [105.36, 31.94, 10.35] : [105.42, 31.93, 11.5],
        marks: [{ ...rear, label: "成都 · 后方" }, { ...front, label: "阳平 · 前线" }],
        routes: [
          { from: "yangping", to: "chengdu", kind: "letter", party: "liu", bend: 1.7 },
          ...(!opening ? [{ ...approach, kind: "relay" as const, bend: 1.7 }] : []),
        ],
        caption: opening ? "急书南下 · 起讫推想" : "急书南下、转运北上 · 情境推想",
      };
    case 3: // 先主传，建安二十四年春。两地相距太近，切换到不按比例的局部示意。
      return {
        frame: [106.65, 33.14, 8], marks: [], routes: [], detail: true,
        caption: revealed ? "乘高出击 · 方位示意" : "南渡沔水 · 方位示意",
      };
    case 4: // 武帝纪，建安二十四年三月出斜谷，五月还长安。回程道路未详。
      return {
        frame: opening ? [107.95, 33.81, 9.15] : [107.65, 33.74, 8.25],
        marks: [capital, { ...front, dock: "bottom", label: revealed ? "阳平" : "阳平 · 对峙" }],
        routes: [revealed ? north : { ...north, from: "changan", to: "yangping", bend: 1.9 }],
        caption: revealed ? "还长安 · 回程示意" : "出斜谷至阳平 · 方向示意",
      };
    default: // 先主传、费诗传。江陵只作荆州转场，不推定授职地点。
      return {
        frame: opening ? [106.77, 33.16, 8] : [109.47, 31.76, 16.5],
        marks: opening ? [altar] : [altar, { ...jing, label: "荆州 · 江陵" }],
        routes: revealed ? [east] : [],
        caption: opening ? "沔阳设坛 · 方位示意" : revealed ? "联络荆州 · 非使者实走路线" : "隔望荆州 · 方位示意",
      };
  }
}

// A report can take us back to a previous scene, e.g. away from the local
// crossing to the households supplying the army. Closing it restores the shot.
export function hanzhongScene(index: number, step: number, revealed: boolean, reviewing: boolean, focus = ""): Scene {
  if (index === 3 && focus === "chengdu" && !reviewing) return {
    frame: [105.27, 31.83, 11.6],
    marks: [rear, { at: "dingjun", label: "定军山", dock: "top", party: "liu" }],
    routes: [{ ...approach, kind: "relay", to: "dingjun" }],
    caption: "从后方运至山前 · 情境推想",
  };
  if (index === 0 && focus === "yangping" && !reviewing) return shot(0, 0, false, false);
  if (index === 5 && focus === "dingjun" && !reviewing) return shot(3, 3, true, false);
  const scene = shot(index, step, revealed, reviewing);
  if (!Object.hasOwn(locations, focus) || scene.detail) return scene;
  if (index === 1 && focus === "nanzheng") {
    scene.marks = [rear, { ...center, dock: "top" }];
    scene.routes = [];
    scene.caption = "汉中郡治 · 方位示意";
  }
  if (scene.marks.some(t => t.at === focus)) scene.frame = [...locations[focus as Place], 8];
  return scene;
}

export function hanzhongFrame(index: number, step: number, revealed: boolean, reviewing: boolean, focus: string): Frame {
  return hanzhongScene(index, step, revealed, reviewing, focus).frame;
}
