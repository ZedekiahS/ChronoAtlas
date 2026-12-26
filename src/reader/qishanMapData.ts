/** See docs/qishan-geography.md. The three commanderies use the map's own
 * label anchors. They are not three concentrations of troops or city sites. */
export const locations = {
  hanzhong: [107.02, 33.07], // 南郑
  changan: [108.88, 34.30],
  qishan: [105.35, 34.22],
  jigu: [107.32, 33.96],
  mei: [107.76, 34.28],
  jieting: [106.00, 35.00], // 陇城附近一说
  nanan: [104.44, 35.43],
  tianshui: [105.42, 34.72],
  anding: [106.91, 35.36],
} satisfies Record<string, [number, number]>;
type Place = keyof typeof locations;
type Frame = [number, number, number];
// Color keys shared with the other campaigns. The key in this map reads 魏 / 蜀.
type Side = "liu" | "cao";
export type Mark = {
  at: Place; label: string; dock: "left" | "right" | "top" | "bottom"; party?: Side;
  district?: boolean;
};
type Route = { from: Place; to: Place; bend: number; party: Side };
export type Detail = "survey" | "camp" | "cut" | "rally";
type Scene = {
  frame: Frame; marks: Mark[]; routes: Route[]; caption: string; detail?: Detail;
};

const base: Mark = { at: "hanzhong", label: "汉中", dock: "bottom", party: "liu" };
const city: Mark = { at: "changan", label: "长安", dock: "top", party: "cao" };
const west: Mark = { at: "qishan", label: "祁山", dock: "left" };
const east: Mark = { at: "jigu", label: "箕谷", dock: "right" };
const mei: Mark = { at: "mei", label: "郿县", dock: "top", party: "cao" };
const pass: Mark = { at: "jieting", label: "街亭约址", dock: "top" };
const advance: Route = { from: "hanzhong", to: "qishan", bend: .45, party: "liu" };
const diversion: Route = { ...advance, to: "jigu", bend: .26 };
const retreat: Route = { from: "qishan", to: "hanzhong", bend: -.45, party: "liu" };

function districts(restored: boolean): Mark[] {
  const status = { district: true, party: restored ? "cao" as const : undefined };
  return [
    { at: "nanan", label: "南安", dock: "top", ...status },
    { at: "tianshui", label: "天水", dock: "left", ...status },
    { at: "anding", label: "安定", dock: "top", ...status },
  ];
}

/** The dispatches never change who won. In act five Wang Ping takes over
 * after Zhang He's attack. Even then, rallying the men is still a choice. */
function shot(index: number, step: number, seat: string, revealed: boolean, reviewing: boolean): Scene {
  if (reviewing) return {
    frame: [106.15, 34.3, 11.2], marks: [base, west, east, pass, ...districts(true)],
    routes: [advance, diversion, { ...retreat, bend: 1.15 }],
    caption: "两路出兵与西线退军示意 · 三郡复归魏",
  };
  const opening = step === 0 && !revealed;
  switch (index) {
    case 0:
      if (revealed) return {
        frame: [107.1, 33.78, 10.6], marks: [base, { ...west, label: "祁山 · 主力", dock: "top", party: "liu" },
          { ...east, label: "箕谷 · 疑军", party: "liu" }, mei, city],
        routes: [advance, diversion], caption: "主力攻祁山，疑军据箕谷 · 方向示意",
      };
      return {
        frame: opening ? [107.04, 33.70, 10.8] : [107.08, 33.83, 10.9],
        marks: [base, city, { ...west, dock: "top" }, east, mei], routes: [], caption: "自汉中北望 · 地名示意",
      };
    case 1:
      return {
        frame: seat === "rui" ? [106.66, 34.78, 12.45] : [106.32, 34.74, 10.6], marks: [
          { ...west, dock: "bottom", party: "liu" }, { ...east, dock: "left" },
          revealed ? { ...mei, label: "郿 · 曹真" } : mei, ...districts(false),
          ...(seat === "rui" ? [city] : []),
        ],
        routes: [], caption: revealed ? "曹真军郿，张郃迎击 · 圆环示三郡" : "圆环示三郡响应 · 不代表全郡易手",
      };
    case 2:
      return {
        frame: opening ? [106.4, 34.5, 9.8] : [106.48, 34.24, 8],
        marks: [{ ...west, party: "liu", label: "祁山 · 主力", dock: "bottom" }, mei, base,
          { ...pass, label: revealed ? "街亭 · 马谡" : "街亭 · 前军", party: "liu" } ],
        routes: revealed ? [{ from: "qishan", to: "jieting", party: "liu", bend: .34 }] : [],
        caption: revealed ? "前军出迎 · 方向与街亭位置示意" : "前军与主力 · 街亭位置存疑",
      };
    case 3:
    case 4: {
      const detail = index === 3 ? (revealed ? "camp" : "survey")
        : revealed ? "rally" : seat === "ping" ? "cut" : "camp";
      return {
        frame: [...locations.jieting, 8], marks: [], routes: [], detail,
        caption: "街亭约址 · 城、水、营位为情境推想",
      };
    }
    default:
      return {
        frame: revealed ? [106.11, 34.25, 11.3] : [106.55, 34.02, 9.1],
        marks: [base, west, east, pass, ...(revealed ? districts(true) : [])],
        routes: [retreat], caption: revealed ? "三郡复归魏 · 退军方向示意" : "诸葛亮还汉中 · 方向示意",
      };
  }
}

export function qishanScene(index: number, step: number, seat: string, revealed: boolean, reviewing: boolean, focus = "", overview = false): Scene {
  const scene = shot(index, step, seat, revealed, reviewing);
  if (scene.detail && overview) {
    return {
      frame: [106.55, 34.12, 9.6],
      marks: [base, { ...west, party: "liu" }, { ...east, party: "liu" }, mei, pass],
      routes: [advance, diversion],
      caption: "出师两路示意 · 街亭取陇城附近一说",
    };
  }
  if (!reviewing && !scene.detail && scene.marks.some(mark => mark.at === focus)) {
    scene.frame = [...locations[focus as Place], 8];
  }
  return scene;
}

export function qishanFrame(index: number, step: number, seat: string, revealed: boolean, reviewing: boolean, focus: string, overview = false): Frame {
  return qishanScene(index, step, seat, revealed, reviewing, focus, overview).frame;
}
