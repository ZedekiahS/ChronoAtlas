import { createPortal } from "react-dom";
import { gaopingSides, type GaopingSide } from "./liuBeiItinerary";
import { parties, plan, type Mark, type Scene } from "./gaoping";
import type { JourneyProps } from "./journeyShared";
import ground from "../assets/luoyang/ground.webp";
import closed from "../assets/luoyang/closed.webp";
import armory from "../assets/luoyang/armory.webp";
import campXi from "../assets/luoyang/camp-xi.webp";
import shi from "../assets/luoyang/shi.webp";
import bridge from "../assets/luoyang/bridge.webp";
import camp from "../assets/luoyang/camp.webp";
import procession from "../assets/luoyang/procession.webp";
import towers from "../assets/luoyang/towers.webp";
import "./red-cliffs-map.css";

type Point = readonly [number, number];
type Dock = "left" | "right" | "top" | "bottom" | "on";
const [yi, shuang, plain] = ["yi", "shuang", "plain"] as const;
type Tone = GaopingSide | "plain";

/** No source gives a plan to scale. The gates follow the order in 胡三省's note, the house stands south of the arsenal. */
const spots = {
  palace: [541, 100], ground: [508, 256], gate: [541, 246], armory: [692, 133], house: [692, 187], guarded: [664, 224],
  firstGate: [466, 374], thirdGate: [614, 374],
  bridge: [524, 441], south: [612, 684], tomb: [830, 640], east: [800, 578],
} satisfies Record<string, Point>;

/** Blank paper around the painting. */
const margin = 260;
/** Clear sheets over the ground, each cut to the box it was painted in. */
const sheets: { mark: Mark; also?: Mark; href: string; box: readonly [number, number, number, number] }[] = [
  { mark: "closed", href: closed, box: [455, 330, 236, 40] },
  { mark: "guards", href: campXi, box: [480, 212, 60, 52] },
  { mark: "armory", also: "closed", href: armory, box: [624, 100, 80, 70] },
  { mark: "towers", href: towers, box: [622, 136, 84, 90] },
  { mark: "sima", href: shi, box: [480, 206, 130, 54] },
  { mark: "bridgeCamp", href: bridge, box: [480, 374, 124, 58] },
  { mark: "southCamp", href: camp, box: [536, 596, 150, 92] },
  { mark: "train", href: procession, box: [530, 360, 290, 320] },
];
/** Fires and lamps, seen after dark. */
const glows: { mark?: Mark; at: Point; r: number }[] = [
  { at: [541, 150], r: 52 }, { at: [664, 186], r: 24 }, { at: [520, 330], r: 34 }, { at: [650, 320], r: 34 },
  { mark: "bridgeCamp", at: [520, 418], r: 36 }, { mark: "bridgeCamp", at: [562, 418], r: 36 },
  { mark: "southCamp", at: [571, 659], r: 34 }, { mark: "southCamp", at: [653, 659], r: 34 }, { mark: "southCamp", at: [612, 652], r: 58 },
];

const wide = {
  luoyang: [112.62, 34.72], xuchang: [113.85, 34.03], changan: [108.94, 34.3], shouchun: [116.78, 32.57],
} as const;

/** A paper slip. The colored ones belong to a party. */
function Label({ x, y, text, tone, dock, dot = false }: { x: number; y: number; text: string; tone: Tone; dock: Dock; dot?: boolean }) {
  const w = 18 + [...text].reduce((sum, c) => sum + (c === " " || c === "·" ? 5 : 14), 0);
  const gap = dot ? 10 : 4;
  const dx = dock === "left" ? -gap - w / 2 : dock === "right" ? gap + w / 2 : 0;
  const dy = dock === "top" ? -12 - gap : dock === "bottom" ? 12 + gap : 0;
  return <g transform={`translate(${x} ${y})`} className="gaoping-label" data-tone={tone}>
    <g className="journey-sign">
      {dot && <circle r="4.5" strokeWidth="1.8" />}
      <g transform={`translate(${dx} ${dy})`}>
        <rect className="gaoping-slip-shade" x={-w / 2 + 1.5} y={-10} width={w} height={23} rx="2" />
        <rect x={-w / 2} y={-12} width={w} height={23} rx="2" />
        <path d={`M${-w / 2 + 2.5} -9.5H${w / 2 - 2.5}V8.5H${-w / 2 + 2.5}Z`} />
        <text y="0" textAnchor="middle" dominantBaseline="central">{text}</text>
      </g>
    </g>
  </g>;
}

/** The line is drawn once in its own direction. A mask does the drawing, so that dashes stay dashes. */
function Route({ id, d, tone, dashed = false, tip, tilt }: { id: string; d: string; tone: Tone; dashed?: boolean; tip: Point; tilt: number }) {
  return <g className="gaoping-route" data-tone={tone} data-dashed={dashed || undefined}>
    <mask id={"gaoping-route-" + id} maskUnits="userSpaceOnUse" x="0" y="0" width={plan.width} height={plan.height}>
      <path className="gaoping-draw" d={d} pathLength="1" />
    </mask>
    <g mask={`url(#gaoping-route-${id})`}><path className="gaoping-under" d={d} /><path className="gaoping-line" d={d} /></g>
    <g className="gaoping-tip" transform={`translate(${tip.join(" ")}) rotate(${tilt}) scale(${1 / plan.scale})`}>
      <g className="journey-sign"><path d="M9 0L-9 -9L-4.5 0L-9 9Z" /></g>
    </g>
  </g>;
}

const routes: Partial<Record<Mark, React.ReactNode>> = {
  tombRoad: <Route id="tomb" tone={plain} dashed d="M540 372V468C543 515 575 560 606 592C645 622 715 645 778 666" tip={[782, 667]} tilt={18} />,
  march: <Route id="march" tone={yi} d="M632 160C622 190 610 209 590 210H552Q541 210 541 224V402" tip={[541, 404]} tilt={90} />,
  fan: <Route id="fan" tone={shuang} d="M605 374C632 440 640 520 626 592" tip={[625, 596]} tilt={101} />,
  luzhi: <Route id="luzhi" tone={shuang} d="M475 374C446 460 474 570 542 622" tip={[545, 624]} tilt={36} />,
  messenger: <Route id="messenger" tone={yi} dashed d="M541 470C545 520 566 560 592 592" tip={[595, 595]} tilt={50} />,
  toXuchang: <Route id="xuchang" tone={shuang} dashed d="M682 632C750 594 850 574 962 590" tip={[966, 591]} tilt={8} />,
};

type Sign = { at: keyof typeof spots; text: string; tone: Tone; dock: Dock };
function signs(marks: ReadonlySet<Mark>): Sign[] {
  const list: (Sign | false)[] = [
    { at: "palace", text: "宫城", tone: plain, dock: "top" },
    marks.has("sima") && { at: "gate", text: "司马师", tone: yi, dock: "bottom" },
    marks.has("guards") && { at: "ground", text: "曹羲营", tone: shuang, dock: "bottom" },
    marks.has("armory") && { at: "armory", text: "武库", tone: marks.has("closed") ? yi : plain, dock: "right" },
    marks.has("house") && { at: marks.has("towers") ? "guarded" : "house", text: "曹爽府", tone: shuang, dock: marks.has("towers") ? "bottom" : "right" },
    marks.has("luzhi") && { at: "firstGate", text: "津门", tone: shuang, dock: "left" },
    marks.has("fan") && { at: "thirdGate", text: "平昌门", tone: shuang, dock: "right" },
    marks.has("bridgeCamp") ? { at: "bridge", text: "太傅 · 浮桥", tone: yi, dock: "left" } : { at: "bridge", text: "浮桥", tone: plain, dock: "left" },
    marks.has("southCamp") && { at: "south", text: "天子 · 曹爽", tone: shuang, dock: "bottom" },
    marks.has("toXuchang") && { at: "east", text: "往许昌", tone: shuang, dock: "top" },
    { at: "tomb", text: "高平陵", tone: plain, dock: "top" },
  ];
  return list.filter(item => item !== false);
}
const names: [string, number, number][] = [["邙山", 330, 92], ["洛水", 330, 438], ["伊水", 455, 632], ["大石山", 960, 652]];

function Plan({ scene, project, shown }: { scene: Scene; project: JourneyProps["project"]; shown: boolean }) {
  const [cx, cy] = project(...plan.anchor);
  const { scale, width, height } = plan;
  const [ox, oy] = [cx - width * scale / 2, cy - height * scale / 2];
  const marks = new Set(scene.marks);
  const label = signs(marks);
  const light = scene.light ?? "day";
  return <g className="gaoping-plan" data-shown={shown || undefined} data-light={light}>
    <title>{"洛阳城南示意图，不按比例。图上有" + label.map(item => item.text).join("、")}</title>
    <g transform={`translate(${ox} ${oy}) scale(${scale})`}>
      {/* The painting fades into its own paper, never into the map behind it. */}
      <rect className="gaoping-paper" x={-margin} y={-margin} width={width + margin * 2} height={height + margin * 2} />
      <image href={ground} width={width} height={height} />
      {sheets.filter(({ mark, also }) => marks.has(mark) && (!also || marks.has(also))).map(({ mark, href, box: [x, y, w, h] }) =>
        <image key={mark} className="gaoping-sheet" href={href} x={x} y={y} width={w} height={h} />)}
      {/* The light falls on the whole map, paper included. */}
      <rect className="gaoping-light" x={-margin} y={-margin} width={width + margin * 2} height={height + margin * 2} />
      <radialGradient id="gaoping-glow"><stop offset="0" stopColor="#ffc163" stopOpacity=".95" /><stop offset=".4" stopColor="#f08a35" stopOpacity=".45" /><stop offset="1" stopColor="#c04e14" stopOpacity="0" /></radialGradient>
      <g className="gaoping-glows">{glows.filter(({ mark }) => !mark || marks.has(mark)).map(({ at: [x, y], r }, i) =>
        <circle key={x + "-" + y} cx={x} cy={y} r={r} fill="url(#gaoping-glow)" style={{ animationDelay: i * -.37 + "s" }} />)}</g>
      {scene.marks.map(mark => routes[mark] && <g key={mark}>{routes[mark]}</g>)}
    </g>
    {names.map(([text, x, y]) => <g key={text} transform={`translate(${ox + x * scale} ${oy + y * scale})`}>
      <g className="journey-sign"><text className="gaoping-name" textAnchor="middle" dominantBaseline="central">{text}</text></g>
    </g>)}
    {label.map(({ at, ...sign }) => <Label key={sign.text} x={ox + spots[at][0] * scale} y={oy + spots[at][1] * scale} {...sign} />)}
  </g>;
}

function Wide({ marks, project, after }: { marks: Mark[]; project: JourneyProps["project"]; after: boolean }) {
  const [x, y] = project(...wide.luoyang), [u, v] = project(...wide.xuchang);
  const places: [keyof typeof wide, string, Tone, Dock][] = [
    ["luoyang", "洛阳", yi, "top"],
    ["xuchang", "许昌", plain, "bottom"],
    ["changan", after ? "关中" : "关中 · 夏侯玄", after ? plain : shuang, "right"],
  ];
  if (after) places.push(["shouchun", "寿春 · 王凌", plain, "left"]);
  return <g>
    {marks.includes("toXuchang") && <g fill="none" strokeLinecap="round" strokeDasharray="3 7">
      <path d={`M${x} ${y}L${u} ${v}`} vectorEffect="non-scaling-stroke" stroke="#2b2417" strokeWidth="7" />
      <path d={`M${x} ${y}L${u} ${v}`} vectorEffect="non-scaling-stroke" stroke={parties.shuang.color} strokeWidth="4" />
    </g>}
    {places.map(([id, text, tone, dock]) => {
      const [lon, lat] = wide[id];
      const [px, py] = project(lon, lat);
      return <Label key={id} x={px} y={py} text={text} tone={tone} dock={dock} dot />;
    })}
  </g>;
}

export default function GaopingMap({ scene, side, layer, project, arrived, after }: {
  /** `after` is the last reveal, when the general in the west has been called back. */
  scene: Scene; side: GaopingSide; layer: SVGGElement; project: JourneyProps["project"]; arrived: boolean; after: boolean;
}) {
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const [cx, cy] = project(...plan.anchor);
  const [w, h] = [(plan.width + margin * 2) * plan.scale, (plan.height + margin * 2) * plan.scale];
  return <g className="battle-map gaoping-map">
    {legend && createPortal(<div className="battle-key" role="group" aria-label="图例">
      <div>{gaopingSides.map(id => <span key={id} aria-current={side === id ? "true" : undefined}>
        <i style={{ background: parties[id].color }} />{parties[id].name}
      </span>)}</div>
      <div><span className="battle-army">行军</span><span className="battle-envoy">使者或去向</span></div>
      {!scene.wide && <span className="battle-territory">城南示意，不按比例</span>}
    </div>, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill="white" />
      {!scene.wide && arrived && <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="black" />}
      {scene.wide && Object.values(wide).map(([lon, lat]) => <g key={lon} transform={`translate(${project(lon, lat)})`}>
        <rect className="journey-sign" x="-77" y="-34" width="154" height="68" fill="black" />
      </g>)}
    </mask>
    {/* Kept in place while the camera is still on its way, so that the pictures have loaded when it arrives. */}
    {!scene.wide && <Plan scene={scene} project={project} shown={arrived} />}
    {scene.wide && <Wide marks={scene.marks} project={project} after={after} />}
  </g>;
}
