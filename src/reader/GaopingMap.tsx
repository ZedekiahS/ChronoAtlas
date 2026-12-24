import { createPortal } from "react-dom";
import { gaopingSides, type GaopingSide } from "./liuBeiItinerary";
import { parties, plateView, type Mark, type Scene } from "./gaoping";
import type { JourneyProps } from "./journeyShared";
import "./red-cliffs-map.css";

type Point = readonly [number, number];
type Dock = "left" | "right" | "top" | "bottom" | "on";
// The plate is 800 by 640 of its own units, drawn at a hundredth of a map unit each.
const SCALE = .01, WIDTH = 800, HEIGHT = 640;
const [yi, shuang, plain] = [parties.yi.color, parties.shuang.color, "#fff1ce"];

// The party colors are too dark for small letters on the label.
const ink: Record<string, string> = { [yi]: "#a5cbee", [shuang]: "#ffab93" };

/** No source gives a plan to scale. The gates follow the order in 胡三省's note, the house stands south of the arsenal. */
const spots = {
  palace: [385, 105], camp: [385, 200], armory: [500, 85], house: [500, 170],
  firstGate: [290, 270], secondGate: [380, 270], thirdGate: [470, 270],
  bridge: [380, 345], south: [440, 520], tomb: [610, 575],
} satisfies Record<string, Point>;
type Spot = keyof typeof spots;

const wide = {
  luoyang: [112.62, 34.72], xuchang: [113.85, 34.03], changan: [108.94, 34.3], shouchun: [116.78, 32.57],
} as const;

function Label({ x, y, text, color, dock, dot = true }: { x: number; y: number; text: string; color: string; dock: Dock; dot?: boolean }) {
  const w = 14 + text.length * 13;
  const dx = dock === "left" ? -10 - w / 2 : dock === "right" ? 10 + w / 2 : 0;
  const dy = dock === "top" ? -21 : dock === "bottom" ? 21 : 0;
  return <g transform={`translate(${x} ${y})`}>
    <g className="journey-sign">
      {dot && dock !== "on" && <circle r="4.5" fill={color} stroke="#211f19" strokeWidth="1.8" />}
      <g transform={`translate(${dx} ${dy})`}>
        <rect x={-w / 2} y={-11} width={w} height={22} rx="3" fill="#191b16" stroke={color} />
        <text y={.5} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill={ink[color] ?? color}>{text}</text>
      </g>
    </g>
  </g>;
}

function Route({ d, color, dashed = false, tip, tilt }: { d: string; color: string; dashed?: boolean; tip: Point; tilt: number }) {
  return <g className="gaoping-route" fill="none" strokeLinecap="round" strokeDasharray={dashed ? "3 7" : undefined}>
    <path d={d} vectorEffect="non-scaling-stroke" stroke="#2b2417" strokeWidth="7" />
    <path d={d} vectorEffect="non-scaling-stroke" stroke={color} strokeWidth="4" />
    <path d="M0 0L-24 -13L-18 0L-24 13Z" transform={`translate(${tip.join(" ")}) rotate(${tilt})`} fill={color}
      stroke="#2b2417" strokeDasharray="none" vectorEffect="non-scaling-stroke" strokeWidth="1.2" />
  </g>;
}

const routes: Partial<Record<Mark, React.ReactNode>> = {
  tombRoad: <Route color={plain} dashed d="M380 275V350C380 430 500 500 590 560" tip={[596, 564]} tilt={34} />,
  march: <Route color={yi} d="M500 100C450 180 385 200 380 325" tip={[380, 332]} tilt={90} />,
  fan: <Route color={shuang} d="M470 275C500 340 490 430 452 495" tip={[449, 501]} tilt={118} />,
  luzhi: <Route color={shuang} d="M290 275C270 370 330 470 420 510" tip={[426, 512]} tilt={22} />,
  messenger: <Route color={yi} dashed d="M380 360C375 420 395 470 428 502" tip={[432, 506]} tilt={45} />,
  toXuchang: <Route color={shuang} dashed d="M455 525C560 480 660 480 765 520" tip={[771, 523]} tilt={22} />,
};

type Sign = { at: Spot; text: string; color: string; dock: Dock };
function signs(marks: ReadonlySet<Mark>): Sign[] {
  const away = marks.has("southCamp");
  return [
    { at: "palace", text: "宫城", color: plain, dock: "on" },
    marks.has("sima") && { at: "camp", text: "司马师", color: yi, dock: "on" },
    marks.has("guards") && { at: "camp", text: "曹羲营", color: shuang, dock: "on" },
    marks.has("armory") && { at: "armory", text: "武库", color: marks.has("closed") ? yi : plain, dock: "right" },
    marks.has("house") && { at: "house", text: "曹爽府", color: shuang, dock: marks.has("towers") ? "bottom" : "right" },
    marks.has("luzhi") && { at: "firstGate", text: "津门", color: shuang, dock: "left" },
    marks.has("fan") && { at: "thirdGate", text: "平昌门", color: shuang, dock: "right" },
    { at: "bridge", text: marks.has("bridgeCamp") ? "浮桥 · 太傅" : "浮桥", color: marks.has("bridgeCamp") ? yi : plain, dock: "left" },
    away && { at: "south", text: "天子 · 曹爽", color: shuang, dock: "bottom" },
    marks.has("toXuchang") && { at: "tomb", text: "往许昌", color: shuang, dock: "top" },
    !marks.has("toXuchang") && { at: "tomb", text: "高平陵", color: plain, dock: "right" },
  ].filter(item => item !== false) as Sign[];
}

function Plate({ marks: list, project }: { marks: Mark[]; project: JourneyProps["project"] }) {
  const [cx, cy] = project(plateView[0], plateView[1]);
  const [ox, oy] = [cx - WIDTH * SCALE / 2, cy - HEIGHT * SCALE / 2];
  const marks = new Set(list);
  const label = signs(marks);
  return <g className="gaoping-plate">
    <title>{"洛阳城南示意，不按比例。图上有" + label.map(item => item.text).join("、")}</title>
    <g transform={`translate(${ox} ${oy}) scale(${SCALE})`}>
      <rect width={WIDTH} height={HEIGHT} rx="6" fill="#dccba0" stroke="#6b5231" strokeWidth="5" />
      <g fill="none" stroke="#6d94a0" strokeLinecap="round">
        <path strokeWidth="24" d="M12 318C190 296 300 362 440 342S690 382 788 338" />
        <path strokeWidth="16" d="M40 600C170 505 350 480 520 450S740 420 788 368" />
      </g>
      <g fill="#5e7f8a" fontSize="24" fontFamily="var(--journey-song)" fontWeight="700"><text x="60" y="292">洛水</text><text x="130" y="500">伊水</text></g>
      {/* The mountain south of the river, with the tomb below it. */}
      <g fill="#a8925f" stroke="#6b5231" strokeWidth="2">{[[540, 560], [660, 530], [700, 585]].map(([x, y]) =>
        <path key={x} d={`M${x - 34} ${y + 22}L${x - 8} ${y - 26}L${x + 8} ${y - 6}L${x + 20} ${y - 18}L${x + 42} ${y + 22}Z`} />)}</g>
      <rect x="230" y="40" width="340" height="230" fill="#c6ae78" stroke="#4d3b22" strokeWidth="9" />
      <rect x="318" y="62" width="134" height="88" fill="#a98f58" stroke="#4d3b22" strokeWidth="3" />
      {marks.has("armory") && <rect x="482" y="66" width="36" height="36" fill="#8d7545" stroke="#4d3b22" strokeWidth="3" />}
      {marks.has("house") && <rect x="480" y="150" width="40" height="38" fill="#b36a4d" stroke="#4d3b22" strokeWidth="3" />}
      {marks.has("towers") && <g fill={yi} stroke="#2b2417" strokeWidth="2">{[[470, 140], [518, 140], [470, 186], [518, 186]].map(([x, y]) =>
        <rect key={x + "-" + y} x={x} y={y} width="13" height="15" />)}</g>}
      {[spots.firstGate, spots.secondGate, spots.thirdGate].map(([x, y]) =>
        <rect key={x} x={x - 13} y={y - 9} width="26" height="18" fill={marks.has("closed") ? "#8a2c1a" : "#dccba0"} stroke="#4d3b22" strokeWidth="3" />)}
      <path d="M380 325V368" stroke="#4d3b22" strokeWidth="17" />
      <path d="M380 325V368" stroke="#dccba0" strokeWidth="10" strokeDasharray="4 3" />
      {marks.has("southCamp") && <circle cx="440" cy="520" r="31" fill="none" stroke="#5e3324" strokeWidth="7" strokeDasharray="5 6" />}
      {marks.has("bridgeCamp") && <circle cx="380" cy="345" r="32" fill="none" stroke={yi} strokeWidth="5" strokeDasharray="8 5" />}
      {list.map(mark => routes[mark] && <g key={mark}>{routes[mark]}</g>)}
    </g>
    {label.map(({ at, text, ...sign }) => <Label key={text} x={ox + spots[at][0] * SCALE} y={oy + spots[at][1] * SCALE} text={text} {...sign} />)}
    <g transform={`translate(${ox + .12} ${oy + HEIGHT * SCALE - .14})`}>
      <g className="journey-sign"><text fontSize="12" fontWeight="600" fill="#4d3b22">洛阳城南示意，不按比例</text></g>
    </g>
  </g>;
}

function Wide({ marks, project, after }: { marks: Mark[]; project: JourneyProps["project"]; after: boolean }) {
  const [x, y] = project(...wide.luoyang), [u, v] = project(...wide.xuchang);
  const places: [keyof typeof wide, string, string, Dock][] = [
    ["luoyang", "洛阳", yi, "top"],
    ["xuchang", "许昌", plain, "bottom"],
    ["changan", after ? "关中" : "关中 · 夏侯玄", after ? plain : shuang, "right"],
    ...after ? [["shouchun", "寿春 · 王凌", plain, "left"] as [keyof typeof wide, string, string, Dock]] : [],
  ];
  return <g>
    {marks.includes("toXuchang") && <g className="gaoping-route" fill="none" strokeLinecap="round" strokeDasharray="3 7">
      <path d={`M${x} ${y}L${u} ${v}`} vectorEffect="non-scaling-stroke" stroke="#2b2417" strokeWidth="7" />
      <path d={`M${x} ${y}L${u} ${v}`} vectorEffect="non-scaling-stroke" stroke={shuang} strokeWidth="4" />
    </g>}
    {places.map(([id, text, color, dock]) => {
      const [lon, lat] = wide[id];
      const [px, py] = project(lon, lat);
      return <Label key={id} x={px} y={py} text={text} color={color} dock={dock} />;
    })}
  </g>;
}

export default function GaopingMap({ scene, side, layer, project, arrived, after }: {
  /** `after` is the last reveal, when the general in the west has been called back. */
  scene: Scene; side: GaopingSide; layer: SVGGElement; project: JourneyProps["project"]; arrived: boolean; after: boolean;
}) {
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const plate = !scene.wide && arrived;
  const [cx, cy] = project(plateView[0], plateView[1]);
  return <g className="battle-map gaoping-map">
    {legend && createPortal(<div className="battle-key" role="group" aria-label="图例">
      <div>{gaopingSides.map(id => <span key={id} aria-current={side === id ? "true" : undefined}>
        <i style={{ background: parties[id].color }} />{parties[id].name}
      </span>)}</div>
      <div><span className="battle-army">行军</span><span className="battle-envoy">使者或去向</span></div>
    </div>, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill="white" />
      {plate && <rect x={cx - 4} y={cy - 3.2} width="8" height="6.4" fill="black" />}
      {scene.wide && Object.values(wide).map(([lon, lat]) => <g key={lon} transform={`translate(${project(lon, lat)})`}>
        <rect className="journey-sign" x="-77" y="-34" width="154" height="68" fill="black" />
      </g>)}
    </mask>
    {plate && <Plate marks={scene.marks} project={project} />}
    {scene.wide && <Wide marks={scene.marks} project={project} after={after} />}
  </g>;
}
