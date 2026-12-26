import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, House, LocateFixed, MapPin, Repeat2, ScrollText, Swords, Wheat } from "lucide-react";
import { hanzhongAt, journeyEntry, type HanzhongCursor } from "./liuBeiItinerary";
import { useJourneyClock, type JourneyProps } from "./journeyShared";
import { answersIn, useAnswers, useKept } from "./battleProgress";
import BattleBar, { BackToYears, useBattleFrame } from "./BattleBar";
import { acts, concerns, levyTradeoff, memoryAt, questions, recordOrder, type Concern } from "./hanzhong";
import type { HanzhongAct, HanzhongSource } from "./hanzhongTypes";
import HanzhongMap, { hanzhongFrame } from "./HanzhongMap";
import "./hanzhong.css";

const titles = acts.map(a => a.title);
const icons = { front: Swords, road: Wheat, homes: House };
const steps = ["入局", "军报", "下令"];
const leads = ["越过阳平", "北望汉中", "兵与粮", "沔水南岸", "秦岭两侧", "汉中与荆州"];

function Quote({ source }: { source: HanzhongSource }) {
  return <figure>
    <blockquote>{source.excerpt}</blockquote>
    <figcaption><a href={source.url} target="_blank" rel="noreferrer">{source.work} · {source.layer}<ExternalLink /></a></figcaption>
  </figure>;
}

function Archive({ act, withResult = false }: { act: HanzhongAct; withResult?: boolean }) {
  return <details className="hz-archive">
    <summary><ScrollText />{withResult ? "史料原文与出处" : "核对军报原文"}<ChevronDown /></summary>
    {act.reports.map(r => r.source && <Quote key={r.title} source={r.source} />)}
    {withResult && act.proof.map((s, i) => <Quote key={i} source={s} />)}
  </details>;
}

type Props = JourneyProps & { cursor: HanzhongCursor; onReturn?: () => void };

export default function HanzhongBattle(props: Props) {
  const { cursor, layer, panel, project, inspecting, onResume, onTravel, onFinish, onReturn, onExit } = props;
  const { index } = cursor;
  const act = acts[index];
  const [saved, setSaved] = useAnswers("hanzhong", "answers", questions);
  const [recap, setRecap] = useKept("hanzhong", "reviewing", false);
  const [stage, setStage] = useState(0);
  const [editing, setEditing] = useState(false);
  const [concern, setConcern] = useState<Concern | null>(null);
  const [focus, setFocus] = useState("");
  const [locate, setLocate] = useState(0);
  const [playing, setPlaying] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const pause = useCallback(() => setPlaying(false), []);
  const last = index === acts.length - 1;
  const choice = act.options.find(o => o.label === saved[act.id]);
  const revealed = !editing && (!!choice || saved[act.id] === "skip");
  const reviewing = last && revealed && recap;
  const step = revealed ? 3 : stage;
  const memory = memoryAt(index, saved, answersIn("red-cliffs"), answersIn("guandu"));
  const levy = act.id === "levy";
  const cost = levyTradeoff(saved);

  function seeMap(next = "") {
    setFocus(next);
    setLocate(v => v + 1);
    if (bar.current && bar.current.getBoundingClientRect().top < -30) bar.current.scrollIntoView({ block: "start" });
  }
  function go(to: number, auto = false) {
    setPlaying(auto);
    setRecap(false);
    setEditing(false);
    setConcern(null);
    setStage(0);
    seeMap();
    onTravel(hanzhongAt(to));
  }
  function stageAt(to: number) {
    pause();
    setStage(to);
    if (to === 0) setConcern(null);
    seeMap();
  }
  function order(label: string) {
    setSaved(recordOrder(saved, index, label, concern));
    setEditing(false);
    seeMap();
  }
  function restart() {
    setSaved({});
    go(0);
  }

  useLayoutEffect(() => {
    if (panel) panel.scrollTop = 0;
  }, [panel, index, step, reviewing]);
  useEffect(() => {
    if (last || !revealed) pause();
  }, [last, revealed, pause]);
  useJourneyClock(props, playing && revealed && !last, index, pause, () => go(index + 1, true));
  useBattleFrame(props, hanzhongFrame(index, step, revealed, reviewing, focus), index, locate, 1050);

  const ledger = <div className="hz-ledger">
    {concerns.map(({ key, label }) => {
      const Icon = icons[key];
      const entry = <><Icon /><b>{label}</b><span>{act.burden[key]}</span></>;
      return levy && step === 1
        ? <button type="button" key={key} aria-pressed={concern === key} onClick={() => {
            setConcern(key);
            setFocus(key === "front" ? "yangping" : key === "homes" ? "chengdu" : "");
          }}>{entry}</button>
        : <div key={key}>{entry}</div>;
    })}
  </div>;
  const history = <section className="hz-result">
    <h3>史料记载</h3>
    <p>{act.outcome}</p>
    <p>{act.why}</p>
    <small>{index === 3 ? "分传对读 · " : "记载与编排 · "}{act.limit}</small>
    <Archive act={act} withResult />
  </section>;
  const onward = <button type="button" className="battle-next" onClick={() => {
    pause();
    if (last) { setRecap(true); seeMap(); }
    else go(index + 1);
  }}>{last ? "战局复盘" : "下一幕 · " + titles[index + 1]}<ArrowRight /></button>;
  const review = <article className="journey-story battle-story hz-story" key="review">
    <header><div className="journey-dateline"><span>215–219 年</span><span>汉中之战 · 战局复盘</span></div>
      <h2>一道山关，三条路</h2></header>
    <p>从成都往北，送去的是兵和粮。从阳平回长安，曹操带走了主力。再看向荆州，费诗带去的是一纸任命。</p>
    {cost && <section className="hz-note">
      <h3>你在成都的取舍 · 情境推想</h3>
      <p>你挂心{saved["levy-burden"]}，下令「{saved.levy}」。{cost}</p>
      <small>杨洪力主发兵。实际征调多少人、兵粮谁先出发，记载未详。</small>
    </section>}
    <section className="hz-roll">
      <h3>你的六幕</h3>
      {acts.map((a, i) => <details key={a.id}>
        <summary>{i + 1}　{a.title} · {a.role}<ChevronDown /></summary>
        <p>{a.options.some(o => o.label === saved[a.id]) ? "你的军令 · " + saved[a.id] : saved[a.id] === "skip" ? "直接看史实，未下令" : "尚未推演"}</p>
        <p><b>史实</b>　{a.outcome}</p>
        <button type="button" onClick={() => go(i)}>回到第 {i + 1} 幕<ArrowRight /></button>
      </details>)}
    </section>
    <section className="hz-result">
      <h3>同年，换到关羽一边</h3>
      {choice && <p>你替刘备选了「{choice.label}」。史实中黄忠已受封后将军，远在荆州的关羽会怎样看这件事？</p>}
      <button type="button" className="battle-next" onClick={() => { seeMap(); onTravel(journeyEntry("jingzhou")); }}>
        接着去襄樊 · 关羽接印<ArrowRight /></button>
      <BackToYears mode="hanzhong" onFinish={onFinish} />
    </section>
    <button type="button" onClick={() => { setRecap(false); seeMap(); }}><ArrowLeft />返回第六幕</button>
  </article>;

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={titles} playing={playing} waiting={!revealed}
      tableSeat={!reviewing && { side: cursor.side, name: act.role }}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={i => go(i)}
      onPlay={() => last ? go(0, true) : setPlaying(!playing)}
      onRestart={Object.keys(saved).length ? restart : undefined} onResume={onResume} onExit={onExit}
      onReturn={onReturn} onFinish={last && revealed ? onFinish : undefined} />
    {layer && !inspecting && createPortal(<HanzhongMap project={project} layer={layer} index={index} step={step}
      revealed={revealed} reviewing={reviewing} focus={focus} />, layer)}
    {panel && !inspecting && createPortal(reviewing ? review :
      <article className="journey-story battle-story hz-story" key={index + "-" + step} onClickCapture={pause}>
        <header aria-live="polite">
          <div className="journey-dateline"><span>{act.date} · {act.place}</span><span>第 {index + 1} 幕 / 共六幕</span></div>
          <h2>{act.title}<span>{act.role}</span></h2>
        </header>
        {!revealed ? <div className="hz-stages">
          {steps.map((s, i) => <button type="button" key={s} aria-current={stage === i ? "step" : undefined}
            disabled={i === 2 && levy && !concern} onClick={() => stageAt(i)}>{s}</button>)}
        </div> : <div className="journey-turn">
          <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
          <button type="button" onClick={() => seeMap()}><LocateFixed />定位</button>
          <button type="button" onClick={() => { setEditing(true); stageAt(0); }}><Repeat2 />重新抉择</button>
        </div>}
        {step === 0 && <>
          {memory && <p className="hz-memory">回想前令　{memory}</p>}
          <section className="hz-intro">
            <h3>你是{act.role}</h3>
            <p>{act.opening}</p>
            {index === 5 && <small>沔阳设坛见《先主传》。议封的时地未详，接在这里是叙事编排。</small>}
          </section>
          {ledger}
          <h3>{act.question}</h3>
          <button type="button" className="battle-next" onClick={() => stageAt(1)}>
            <ScrollText />查阅军报 · {leads[index]}<ArrowRight /></button>
        </>}
        {step === 1 && <>
          <section className="hz-reports" aria-label="军报">
            {act.reports.map(r => <section key={r.title}>
              <div>{r.focus ? <button type="button" aria-pressed={focus === r.focus} onClick={() => seeMap(focus === r.focus ? "" : r.focus)}>
                <MapPin />{r.title}</button> : <strong>{r.title}</strong>}<small>{r.kind}</small></div>
              <p>{r.body}</p>
            </section>)}
            {index === 4 && <small>武都的问计提前放在这次军议中，史书记载的时点留到揭晓后对照。</small>}
          </section>
          <Archive act={act} />
          {levy && <section className="hz-result">
            <h3>这封急书里，你最挂心哪一头？</h3>
            <small>点选一项。下令后再看，代价落在谁身上。</small>
            {ledger}
          </section>}
          <button type="button" className="battle-next" disabled={levy && !concern} onClick={() => stageAt(2)}>权衡后下令<ArrowRight /></button>
        </>}
        {step === 2 && <>
          <section className="hz-note"><h3>尚未知晓</h3><p>{act.unknown}</p></section>
          <section className="journey-question">
            <h3>{act.question}</h3>
            <small>{concern && "你最挂心" + concerns.find(c => c.key === concern)?.label + " · "}军令与代价为情境推想，揭晓后按史实推进。</small>
            {act.options.map(o => <button type="button" key={o.label} className="hz-order" onClick={() => order(o.label)}>
              <span><b>{o.label}</b><small>{o.cost}</small></span><ArrowRight /></button>)}
          </section>
          <Archive act={act} />
        </>}
        {!revealed && <div className="hz-foot">
          <button type="button" onClick={() => seeMap()}><LocateFixed />看全局</button>
          <button type="button" onClick={() => order("skip")}>直接看史实</button>
        </div>}
        {revealed && <>
          {choice ? <section className="hz-note">
            <small>你的军令 · 情境推想</small>
            <h3>{choice.label}</h3>
            <p>{levy && cost ? "你最挂心" + saved["levy-burden"] + "。" + cost : choice.feedback}</p>
          </section> : <small>本幕直接看史实，未下令。</small>}
          {history}
          {onward}
        </>}
      </article>, panel)}
  </>;
}
