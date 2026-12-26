import { createPortal } from "react-dom";
import { Arrow } from "./RedCliffsMap";
import { parties } from "./redCliffs";
import { plateWidth, usePlatesInView } from "./battlePlates";
import type { JourneyProps } from "./journeyShared";
import { locations, qishanScene, type Detail, type Mark } from "./qishanMapData";
import "./red-cliffs.css";
import "./qishan-map.css";

export { qishanFrame } from "./qishanMapData";
type Project = JourneyProps["project"];
type Props = {
  project: Project; layer: SVGGElement; index: number; step: number; seat: string;
  revealed: boolean; reviewing: boolean; focus: string;
};
const ink = "#132623";
const silk = "#ffedc1";
const wei = parties.cao.color;
const shu = parties.liu.color;

function Sign({ mark, project, active }: { mark: Mark; project: Project; active: boolean }) {
  const { at, dock, label, party, district } = mark;
  const color = party ? parties[party].color : silk;
  const width = plateWidth(label);
  const dx = dock === "left" ? -14 - width / 2 : dock === "right" ? 14 + width / 2 : 0;
  const dy = dock === "top" ? -26 : dock === "bottom" ? 26 : 0;
  return <g transform={`translate(${project(...locations[at])})`} data-battle-place={at}>
    <g className="journey-sign">
      {active && <circle r="13" fill="none" stroke={silk} strokeWidth="1.6" />}
      {district
        ? <g fill={ink} stroke={color} strokeWidth="1.8">
          <circle r="8" /><circle r="4" fill={party ? color : "none"} />
        </g>
        : <g><circle r="6" fill={ink} stroke={color} strokeWidth="1.5" />
          <path d="M0 -4 4 0 0 4 -4 0Z" fill={color} /></g>}
      <g transform={`translate(${dx} ${dy})`}>
        <g className="battle-plate">
          <rect x={-width / 2} y="-12" width={width} height="24" rx={district ? 12 : 3} fill={ink} stroke={color} />
          <text textAnchor="middle" dominantBaseline="central" fontWeight="700" fontSize="13" fill={color}>{label}</text>
        </g>
      </g>
    </g>
  </g>;
}

const water = "M-124 -8 Q-104 -16 -76 -8 T-23 -10 Q-5 -20 28 -13 T77 -13 Q97 -21 124 -15";
const fetchWater = "M15 35 Q31 17 16 10 T13 -12";
const focusPoints: Record<string, [number, number]> = { town: [-88, 14], water: [-34, -9], hill: [14, 39] };

/** 張郃傳 and 王平傳 establish the hill, town and water access, not their
 * precise positions. Keep the tactical drawing distinct from the base map. */
function Jieting({ project, detail, focus }: { project: Project; detail: Detail; focus: string }) {
  const cut = detail === "cut" || detail === "rally";
  const rally = detail === "rally";
  const point = focusPoints[focus];
  const note = {
    survey: "两处驻地待选", camp: "马谡依山", cut: "汲道已断 · 诸营溃散", rally: "王平鸣鼓 · 收合散卒",
  }[detail];
  return <g transform={`translate(${project(...locations.jieting)})`} data-jieting={detail}>
    <g className="journey-sign"><g className="qs-terrain" fill={silk} fontSize="13" fontWeight="700">
      <rect x="-129" y="-91" width="258" height="182" rx="6" fill={ink} fillOpacity=".98" stroke="#e5bb71" />
      <rect x="-125" y="-87" width="250" height="174" rx="3" stroke="#ad9259" strokeOpacity=".7" fill="none" />
      <text x="-113" y="-65" fontSize="15">街亭</text>
      <text x="113" y="-65" textAnchor="end" fill="#d7ceaf" fontSize="12" fontWeight="400">局部示意 · 不按比例</text>
      <path d="M-113 -56H113" stroke="#d7ceaf" strokeOpacity=".4" />
      <g fill="none">
        <path d={water} stroke="#79b3b8" strokeWidth="13" />
        <path d={water} stroke="#2e6471" strokeWidth="10" />
        <path d="M-112 -8 l10 -2 10 1 M-61 -6q10 3 22 0 M34 -13q10 3 22 1 M84 -14q12 -5 24 -3"
          stroke="#b6ebea" strokeLinecap="round" />
        <path d="M-34 -31V-14" stroke="#b6ebea" />
      </g>
      <text x="-34" y="-35" fill="#b6ebea" textAnchor="middle">水源</text>
      <g fill="none" stroke={silk} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M-101 22V8H-96V12H-92V5H-84V12H-80V8H-75V22H-101ZM-92 22V17Q-88 13 -84 17V22" />
      </g>
      <text x="-88" y="41" textAnchor="middle">城</text>
      <path d="M-60 57 -32 31 -21 39 -5 24 14 35 37 25 61 45 76 35 111 57Z" fill="#435743" />
      <path d="M-54 57 -26 43 -14 46 13 28 34 46 43 39 74 57Z" fill="#293b31" stroke="#a8ae7e" />
      <path d="M-35 55 -16 50 -12 51 13 34 27 47 M-14 56 12 40 21 47" stroke="#859468" fill="none" />
      <text x="-57" y="33">南山</text>
      {detail !== "survey" && <g>
        <path d={fetchWater} stroke={ink} strokeWidth="5" fill="none" />
        <path d={fetchWater} stroke={shu} strokeWidth="2.5" fill="none" strokeDasharray="3 3" />
        {!cut && <g stroke={shu} fill={shu}>
          <path d="M3 38 14 23 25 38Z M14 23V10L28 14 14 18" />
          <path d="M11 38 14 32 17 38" stroke="none" fill={ink} />
        </g>}
        {cut && <g strokeLinecap="round" fill="none">
          <path d="M10 -1L25 13M10 13L25 -1" stroke={ink} strokeWidth="6" />
          <path d="M10 -1L25 13M10 13L25 -1" stroke={wei} strokeWidth="3.5" />
        </g>}
        {cut && <g fill={shu} stroke={ink}>
          {(rally ? [[72, 9], [61, 17], [88, 23], [65, 30], [77, 34]] : [[40, 2], [51, 24], [94, 16], [68, 39], [9, 45]])
            .map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.3" />)}
          {rally && <g transform="translate(75 22)">
            <circle className="qs-drum" r="20" fill="none" stroke={shu} />
            <path d="M-8 0Q-8 -6 0 -6T8 0V5Q0 11 -8 5Z" />
            <ellipse rx="8" ry="4" fill={silk} />
          </g>}
        </g>}
      </g>}
      {point && <circle cx={point[0]} cy={point[1]} r="18" fill="none" stroke={silk} strokeWidth="1.6" />}
      <text x="0" y="77" textAnchor="middle" fill={detail === "cut" ? wei : detail === "survey" ? silk : shu}>{note}</text>
    </g></g>
  </g>;
}

export default function QishanMap({ project, index, step, seat, revealed, reviewing, focus, layer }: Props) {
  usePlatesInView(layer);
  const legend = layer.ownerSVGElement?.parentElement?.querySelector(".cmd-legend");
  const { marks, routes, caption, detail } = qishanScene(index, step, seat, revealed, reviewing, focus);
  return <g className="battle-map qs-map" data-campaign="qishan" data-stage={index + 1} data-unsettled>
    {legend && createPortal(<div className="battle-key" role="group" aria-label="第一次北伐战局图例">
      <div><span><i style={{ background: wei }} />曹魏</span><span><i style={{ background: shu }} />蜀汉</span></div>
      <span className={routes.length ? "battle-army" : undefined}>{caption}</span>
    </div>, legend)}
    <mask id="battle-label-space" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300">
      <rect x="-100" y="-100" width="300" height="300" fill={detail ? "black" : "white"} />
      {marks.map(({ at }) => <g key={at} transform={`translate(${project(...locations[at])})`}>
        <rect className="journey-sign" x="-96" y="-49" width="192" height="98" fill="black" />
      </g>)}
    </mask>
    {routes.map(route =>
      <Arrow key={route.to} move={route} at={locations} project={project} active unfold={false} />)}
    {marks.map(mark => <Sign key={mark.at} mark={mark} project={project} active={mark.at === focus} />)}
    {detail && <Jieting project={project} detail={detail} focus={focus} />}
  </g>;
}
