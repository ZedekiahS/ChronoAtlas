import { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import type { GuanduPick, GuanduSource } from "./guandu";
import { guanduColors } from "./guanduMapData";
import Source from "./GuanduEvidence";

type Report = {
  label: string; text: string; source: GuanduSource; also?: GuanduSource;
  stance?: string; note?: string;
};

const reports: Report[] = [
  { label: "阵线", text: "八月，袁军连营数十里，曹军交锋不利。", source: "line", also: "setback" },
  { label: "营防", text: "袁军筑土山、挖地道。营中一度箭如雨下，士卒举盾而行。", source: "siege", also: "arrows" },
  { label: "反击", text: "曹军造出发石车，击毁袁军高橹。", source: "stoneCart",
    note: "高橹是射箭用的高台。袁军把发石车叫作霹雳车。" },
  { label: "后方", text: "相持期间，汝南刘辟等响应袁绍，与刘备袭扰许县一带。", source: "runan",
    note: "此事与曹操致书荀彧的先后未详。地图箭头只示刘备南下的大致方向。" },
  { label: "军粮", text: "存粮将尽，余量不明。", source: "withdraw",
    note: "史书未详还剩几天的口粮。" },
];

const advice: Report[] = [
  { label: "曹操致书", stance: "退兵诱敌", text: "粮快尽了。你写信给荀彧，商议退回许县，引袁军来追。", source: "withdraw" },
  { label: "荀彧回信", stance: "先退者失势", text: "守住官渡，等对手露出破绽再出奇兵。", source: "stand", also: "xun" },
  { label: "贾诩答问", stance: "不必事事求全", text: "论识见、胆略、用人、决断，你都胜过袁绍。看准战机就该决断。", source: "jia" },
];

export function Dispatch({ label, text, source, also, stance, note }: Report) {
  return <details>
    <summary><b>{label}</b><span>{stance && <strong>{stance}</strong>}{text}</span><ChevronDown aria-hidden="true" /></summary>
    {note && <p>{note}</p>}
    <Source id={source} />
    {also && <Source id={also} />}
  </details>;
}

export function YuanCounsel() {
  return <div className="council-sheet">
    <small>史料记载 · 两次议策分属不同阶段</small>
    <Dispatch label="南征前" stance="审配、郭图 · 趁强进兵" source="earlyAttack"
      text="河北兵强，眼下不取，往后恐怕更难。" />
    <Dispatch label="进逼前" stance="沮授 · 以粮力拖住曹军" source="wait" also="yangwu"
      text="曹军退回官渡后，沮授指出曹军更善战，袁军却有更多粮财，耗得起。" />
    <small>本幕在曹营下令，袁营供对照。</small>
  </div>;
}

// Optional player reflection. Only the forecast changes, never the order or the map.
export const uncertainties = {
  food: {
    question: "余粮还能撑几天？",
    answers: ["撤军途中也要吃粮，若队伍被拖住，军粮未必够走到许县。", "若战机迟迟不来，缺粮可能迫使你在更不利的时候撤退。"],
  },
  pursuit: {
    question: "我军退走，袁军会追到许县吗？",
    answers: ["若袁军只占官渡却不追，你就让出了阵地，又没能把敌军引到许县。", "留下可以避免拔营时被追击。可一旦许县求援，你能从官渡抽走多少人？"],
  },
  opening: {
    question: "袁军何时会露出破绽？",
    answers: ["若袁军急着追击，队伍可能脱节。你能否回头迎击，取决于撤退时能否保持阵形。", "坚守让你有机会观察袁军调动。若对方也耐心等待，军粮可能先耗尽。"],
  },
} as const;

export type Concern = keyof typeof uncertainties;
const pages = ["军报", "谋士进言", "未知情报"] as const;

export function CouncilBriefing({ concern, onConcern }: {
  concern: Concern | null; onConcern: (key: Concern | null) => void;
}) {
  const [page, setPage] = useState<typeof pages[number]>("军报");
  return <section className="guandu-council" aria-label="曹营军议">
    <div role="group" aria-label="查阅军议材料">
      {pages.map(name => <button key={name} type="button" aria-pressed={name === page}
        onClick={() => setPage(name)}>{name}</button>)}
    </div>
    <div className="council-sheet" key={page}>
      {page === "未知情报" ? <>
        <small>情境推想 · 哪件事最让你担心？可选一项，复盘时再看。</small>
        {(Object.keys(uncertainties) as Concern[]).map(key =>
          <button key={key} type="button" aria-pressed={key === concern}
            onClick={() => onConcern(key === concern ? null : key)}>
            {uncertainties[key].question}{key === concern && <Check aria-hidden="true" />}
          </button>)}
      </> : <>
        <small>史料记载 · {page === "军报" ? "相持期间的战况，点开可读原文" : "粮将尽时的书信与问答，进言先后未详"}</small>
        {(page === "军报" ? reports : advice).map(item => <Dispatch key={item.source} {...item} />)}
      </>}
    </div>
  </section>;
}

export function CouncilReview({ concern, pick }: {
  concern: Concern | null; pick: GuanduPick | undefined;
}) {
  return <section className="council-review" aria-label="官渡相持双视角复盘">
    {concern && typeof pick === "number" && <div className="council-concern">
      <small>你的顾虑 · 情境推想</small>
      <h4>{uncertainties[concern].question}</h4>
      <p>{uncertainties[concern].answers[pick]}</p>
    </div>}
    <h3>双视角复盘</h3>
    <p className="council-prompt">荀彧和沮授都说等，等的是同一件事吗？</p>
    <div className="council-side" style={{ borderColor: guanduColors.cao }}>
      <h4>曹营 · 等一个战机</h4>
      <p>荀彧怕先退失势，劝曹操守住阵地，伺机出奇。贾诩则担心他一味求稳，会错过战机。</p>
      <Source id="xun" />
    </div>
    <div className="council-side" style={{ borderColor: guanduColors.yuan }}>
      <h4>袁营 · 等粮财优势显现</h4>
      <p>更早时，沮授劝袁绍避开决战，让粮少的曹军先撑不住。袁绍没有采纳，继续进逼官渡。</p>
      <Source id="wait" />
    </div>
    <details>
      <summary>袁绍为何不等？<ChevronDown aria-hidden="true" /></summary>
      <p>《袁绍传》没写他拒绝沮授的理由。南征前，审配、郭图担心错过出兵的时机。</p>
      <Source id="earlyAttack" />
      <p>八月交锋后，裴注另记袁绍回应改道迎天子的提议，表示要先围取曹军。这是他后来的表态。</p>
      <Source id="surround" />
    </details>
    <details>
      <summary>史料异说 · 曹军真不足万人吗？<ChevronDown aria-hidden="true" /></summary>
      <p>《武帝纪》记载曹军不足万人。裴松之后来提出质疑，不能据此断定双方兵力比。</p>
      <Source id="size" /><Source id="sizeNote" />
    </details>
  </section>;
}
