import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, ExternalLink, LocateFixed, MapPin, Mountain, Repeat2, ScrollText } from "lucide-react";
import { journeyEntry, qishanAt, type QishanCursor } from "./liuBeiItinerary";
import { useJourneyClock, type JourneyProps } from "./journeyShared";
import { answersIn, useAnswers, useKept } from "./battleProgress";
import BattleBar, { BackToYears, useBattleFrame } from "./BattleBar";
import { acts, appointmentEcho, appointmentTradeoff, candidates, jiangWei, officers, orderKey, pendingSeat, questions, recordOrder } from "./qishan";
import { appointment, criteria, hanzhongEcho } from "./qishanMemory";
import type { Candidate, QishanSide, Source } from "./qishanTypes";
import { groundAt, groundQuestion, type GroundPlace } from "./qishanGround";
import { plansAt } from "./qishanPlans";
import { closeTitles } from "./qishanClose";
import QishanMap, { qishanFrame } from "./QishanMap";
import "./hanzhong.css";
import "./qishan.css";

const titles = acts.map(a => a.title);

function Archive({ sources, title = "史料原文与出处", fact }: { sources: Source[]; title?: string; fact?: string }) {
  return <details className="hz-archive">
    <summary><ScrollText />{title}<ChevronDown /></summary>
    {fact && <p>{fact}</p>}
    {sources.map((s, i) => <figure key={i}>
      <blockquote>{s.excerpt}</blockquote>
      <figcaption><a href={s.url} target="_blank" rel="noreferrer">{s.work} · {s.layer}<ExternalLink /></a></figcaption>
    </figure>)}
  </details>;
}

function Ground({ sites, current, question, select, toggle, overview, role, near }: {
  sites: GroundPlace[]; current: GroundPlace; question: string; select: (id: string) => void;
  toggle?: () => void; overview: boolean; role: string; near: string;
}) {
  return <section className="qi-ground" aria-label="地势与争夺">
    <div className="qi-ground-title"><b><Mountain />{overview ? "战略地图" : near}<span>· {role}</span></b>
      {toggle && <button type="button" onClick={toggle}><Repeat2 />{overview ? "看" + near : "看战略地图"}</button>}
    </div>
    <h3>{question}</h3>
    <div className="qi-pins" role="group" aria-label="察看要地">
      {sites.map(site => <button key={site.id} type="button" aria-pressed={site === current}
        onClick={() => select(site.id)}>{site.name}</button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      <p><strong>情境推想</strong>{current.value}{current.risk}</p>
      {current.fact && <Archive key={current.id} sources={current.sources} title={"史料记载 · " + current.name} fact={current.fact} />}
    </div>
  </section>;
}

function Dossier({ person }: { person: Candidate }) {
  return <section className="qi-file">
    <header><span aria-hidden="true">{person.name[0]}</span>
      <div><h3>{person.name}</h3><small>{person.title}</small></div>
    </header>
    <div><b>履历 · 史料记载</b><p>{person.record}</p></div>
    <div><b>可托之处 · 情境推想</b><p>{person.strength}</p></div>
    <div><b>仍需权衡 · 情境推想</b><p>{person.doubt}</p></div>
    <Archive sources={person.sources} title={person.name + "传记摘录"} />
  </section>;
}

function Roster({ frame, folded, fold }: { frame: Element | null; folded: boolean; fold: (value: boolean) => void }) {
  const [file, setFile] = useState(candidates[0]);
  return <>
    {frame && !folded && createPortal(<section className="qi-book journey-story hz-story" aria-label="前军将领合册">
      <div className="qi-binding">
        <header><div><small>蜀汉　建兴六年　春</small><h2>前军将领合册</h2></div>
          <button type="button" onClick={() => fold(true)}><LocateFixed />看战场</button></header>
        <div className="qi-columns">{candidates.map(c => <Dossier key={c.name} person={c} />)}</div>
      </div>
    </section>, frame)}
    {folded && <button type="button" className="qi-unfold" onClick={() => fold(false)}><BookOpen />展开三人合册</button>}
    <section className="qi-portable" aria-label="前军将领档案">
      <div>{candidates.map(c => <button key={c.name} type="button" aria-pressed={c === file} onClick={() => setFile(c)}>
        {c.name}</button>)}</div>
      <Dossier key={file.name} person={file} />
    </section>
  </>;
}

type Props = JourneyProps & { cursor: QishanCursor };

export default function QishanBattle(props: Props) {
  const { cursor, layer, panel, inspecting, onResume, onTravel, onFinish, onExit } = props;
  const { index } = cursor;
  const act = acts[index];
  const [saved, setSaved] = useAnswers("qishan", "answers", questions);
  const [recap, setRecap] = useKept("qishan", "reviewing", false);
  const [stage, setStage] = useState(0);
  const [editing, setEditing] = useState(false);
  const [criterion, weigh] = useState("");
  const [folded, fold] = useState(false);
  const [focus, setFocus] = useState("");
  const [selection, setSelection] = useState("");
  const [wide, setWide] = useState(false);
  const [locate, setLocate] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [plan, setPlan] = useState(0);
  const [lens, setLens] = useState<"march" | "supply" | "trial">("march");
  const bar = useRef<HTMLDivElement>(null);
  const pause = useCallback(() => setPlaying(false), []);
  const last = index === acts.length - 1;
  const picking = act.id === "vanguard";
  const pending = pendingSeat(index, cursor.side, saved);
  const revealed = !editing && !pending;
  const reviewing = last && revealed && recap;
  const step = revealed ? 3 : stage;
  const seat = (!editing && pending) || act.seats.find(s => s.side === cursor.side)!;
  const { side } = seat;
  const choices = plansAt(index, side);
  const battlefield = index === 3 || index === 4;
  const overview = reviewing || wide;
  const sites = groundAt(index, side, revealed, overview);
  const activeSite = focus || selection || (!revealed && choices[plan]?.site);
  const current = sites.find(p => p.id === activeSite) ?? sites[0];
  const officer = officers[side];
  const other = act.seats.find(s => s.side !== side);
  const otherDone = other && saved[orderKey(index, other.side)];
  const picked = appointment(saved);
  const memory = last ? appointmentEcho(saved) : hanzhongEcho(index, side, answersIn("hanzhong"));
  const reports = seat.reports.flatMap(r => r.sources);
  const basis = criteria.find(c => c.label === criterion);

  function seeMap(next = "") {
    setFocus(next);
    setLocate(v => v + 1);
    if (bar.current && bar.current.getBoundingClientRect().top < -30) bar.current.scrollIntoView({ block: "start" });
  }
  function chooseSite(id: string, fromPanel = false) {
    pause();
    if (picking && step) fold(true);
    setSelection(id);
    if (focus || fromPanel) seeMap();
    if (panel) panel.scrollTop = 0;
  }
  function rehearse(next: number, trial = false) {
    pause();
    setPlan(next);
    setLens(trial ? "trial" : lens === "supply" ? "supply" : "march");
    if (picking && step) fold(true);
    if (battlefield && overview) setWide(false);
    setSelection(choices[next].site);
    seeMap();
  }
  function switchScale() {
    pause();
    setWide(!overview);
    if (picking && step) fold(true);
    setSelection(battlefield ? "" : current.id);
    seeMap();
  }
  function go(i: number, to = qishanAt(i).side, edit = false, auto = false) {
    setPlan(0);
    setLens("march");
    setPlaying(auto);
    setRecap(false);
    setEditing(edit);
    weigh("");
    fold(false);
    setSelection("");
    setWide(false);
    setStage(0);
    seeMap();
    onTravel(qishanAt(i, to));
  }
  function stageAt(n: number) {
    pause();
    setStage(n);
    setFocus("");
    fold(n === 2);
    if (!picking || n !== 1) seeMap();
  }
  function order(label: string) {
    const next = recordOrder(saved, index, side, label, criterion);
    setSaved(next);
    const waiting = pendingSeat(index, side, next);
    if (waiting) go(index, waiting.side);
    else {
      setPlan(0);
      setLens("march");
      setEditing(false);
      setWide(false);
      setSelection("");
      seeMap();
    }
  }

  useLayoutEffect(() => {
    if (panel) panel.scrollTop = 0;
  }, [panel, index, step, side, reviewing]);
  useEffect(() => {
    if (last || !revealed) pause();
  }, [last, revealed, pause]);
  useJourneyClock(props, playing && revealed && !last, index, pause, () => go(index + 1, undefined, false, true));
  useBattleFrame(props, qishanFrame(index, step, side, revealed, reviewing, focus, overview), index, locate, 1050);

  const ground = <Ground sites={sites} current={current} select={id => chooseSite(id, true)} overview={overview}
    role={reviewing ? "复盘" : revealed ? "揭晓" : officer.name}
    near={closeTitles[index]} toggle={reviewing ? undefined : switchScale}
    question={battlefield && overview ? "街亭一战，为什么牵动祁山？" : groundQuestion(index, side)} />;

  const review = <article className="journey-story battle-story hz-story qi-story" key="review">
    <header><div className="journey-dateline"><span>228 年</span><span>第一次北伐 · 战局复盘</span></div>
      <h2>谁能独当一面？</h2></header>
    {ground}
    <section className="hz-intro">
      <h3>从点将到问责</h3>
      <p>{appointmentEcho(saved) ?? "诸葛亮选择了马谡。前军一败，主帅、前将、部将，三人各应承担什么？"}</p>
      <p>回看街亭。马谡没听进劝谏，王平没能改变主将的决定，却在败局里把散卒带了回来。诸葛亮也为用人失当请罪。</p>
    </section>
    {acts.map((a, i) => <section className="hz-roll" key={a.id}>
      <h3>{i + 1}　{a.title}</h3>
      {a.seats.map(s => {
        const own = s.options.find(o => o.label === saved[orderKey(i, s.side)]);
        return <p key={s.side}><b>{officers[s.side].name} · </b>{own
          ? (i === 2 && picked ? "看重" + picked.basis + "，选" : "") + own.label
          : saved[orderKey(i, s.side)] === "skip" ? "直接看史实" : "未下令"}</p>;
      })}
      <p><b>史料记载　</b>{a.outcome}</p>
      <button type="button" onClick={() => go(i)}>回看本幕<ArrowRight /></button>
    </section>)}
    <section className="hz-result">
      <h3>随军南归的天水人</h3>
      <p>《姜维传》记，诸葛亮退军，带走了西县千余户和姜维等人。姜维从此与母亲失散。</p>
      <Archive sources={[jiangWei]} />
      <button type="button" className="battle-next" onClick={() => { seeMap(); onTravel(journeyEntry("shu-fall")); }}>
        三十五年后 · 姜维上表<ArrowRight /></button>
      <BackToYears mode="qishan" onFinish={onFinish} />
    </section>
    <button type="button" onClick={() => { setRecap(false); seeMap(); }}><ArrowLeft />返回第六幕</button>
  </article>;

  return <>
    <BattleBar bar={bar} cursor={cursor} titles={titles} playing={playing} waiting={!revealed}
      ready={Boolean(layer && panel)} inspecting={inspecting} onGo={i => go(i)}
      onPlay={() => last ? go(0, undefined, false, true) : setPlaying(!playing)}
      onRestart={Object.keys(saved).length ? () => { setSaved({}); go(0); } : undefined}
      onResume={onResume} onExit={onExit} onFinish={last && revealed ? onFinish : undefined} />
    {layer && !inspecting && <QishanMap key={index + side + revealed} layer={layer} index={index}
      step={step} seat={side} revealed={revealed} reviewing={reviewing} focus={focus} overview={overview}
      plan={plan} probe={lens === "trial"} change={rehearse} test={() => rehearse(plan, lens !== "trial")}
      stores={lens === "supply"} toggleStores={() => setLens(lens === "supply" ? "march" : "supply")}
      toggle={reviewing ? undefined : switchScale} locate={locate}
      places={sites.map(s => s.id)} selected={current.id} onSelect={chooseSite} />}
    {panel && !inspecting && createPortal(reviewing ? review :
      <article className="journey-story battle-story hz-story qi-story" key={index + "-" + side + "-" + (picking && step === 2 ? 1 : step)} onClickCapture={pause}>
        <header aria-live="polite">
          <div className="journey-dateline"><span>{act.date} · {seat.place}</span><span>第 {index + 1} 幕 / 共六幕</span></div>
          <h2>{act.title}<span>{revealed ? "揭晓" : officer.name}</span></h2>
        </header>
        {!revealed ? <div className="hz-stages">
          {(picking ? ["入局", "阅档", "点将"] : ["入局", "军报", "下令"]).map((label, n) =>
            <button type="button" key={label} aria-current={stage === n ? "step" : undefined}
              disabled={n === 2 && picking && !basis} onClick={() => stageAt(n)}>{label}</button>)}
        </div> : <div className="journey-turn">
          <button type="button" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />上一幕</button>
          <button type="button" onClick={() => seeMap()}><LocateFixed />定位</button>
          <button type="button" onClick={() => go(index, act.seats[0].side, true)}><Repeat2 />重新抉择</button>
        </div>}
        {ground}
        {step === 0 && <>
          {memory && <p className="hz-memory">{last ? "回想点将" : "汉中旧事"}　{memory}</p>}
          <section className="hz-intro">
            <h3>你是{officer.name}</h3>
            <p>{seat.opening}</p>
            <details className="hz-archive">
              <summary><BookOpen />{officer.name} · {officer.post}<ChevronDown /></summary>
              <p>{officer.past}</p>
              <figure><blockquote>{officer.source.excerpt}</blockquote>
                <figcaption><a href={officer.source.url} target="_blank" rel="noreferrer">{officer.source.work} · 正文<ExternalLink /></a></figcaption></figure>
            </details>
          </section>
          <h3>{seat.question}</h3>
          {other && !editing && <small>{otherDone ? "另一席已结束。这一席结束后，两方对照揭晓。"
            : act.id === "response" ? "两边各听一份军报，分别下令后揭晓。" : "下令后，按史实转到王平一席。两道军令分别记录。"}</small>}
          <button type="button" className="battle-next" onClick={() => stageAt(1)}>
            <ScrollText />{picking ? "查阅三人档案" : "查阅军报"}<ArrowRight /></button>
          {other && !otherDone && act.id === "response" && <button type="button" onClick={() => go(index, other.side)}>
            <Repeat2 />先看{officers[other.side].name}一席</button>}
        </>}
        {picking && (step === 1 || step === 2) &&
          <Roster frame={layer?.ownerSVGElement?.parentElement ?? null} folded={folded} fold={fold} />}
        {step === 1 && <>
          <section className="hz-reports" aria-label="军报">
            {seat.reports.map(r => <section key={r.title}>
              <div>{r.focus ? <button type="button" aria-pressed={focus === r.focus} onClick={() => {
                if (picking) fold(true);
                if (battlefield) setWide(r.focus === "jieting");
                setSelection("");
                seeMap(focus === r.focus ? "" : r.focus);
              }}>
                <MapPin />{r.title}</button> : <strong>{r.title}</strong>}<small>{r.kind}</small></div>
              <p>{r.body}</p>
            </section>)}
          </section>
          <Archive sources={reports} title="核对军报原文" />
          {picking && <section className="hz-result">
            <h3>选将，先看哪一条？</h3>
            <div className="hz-ledger">
              {criteria.map(c => <button type="button" key={c.label} aria-pressed={criterion === c.label} onClick={() => weigh(c.label)}>
                <b>{c.label}</b><span>{c.question}</span></button>)}
            </div>
          </section>}
          <button type="button" className="battle-next" disabled={picking && !basis} onClick={() => stageAt(2)}>
            {picking ? "执印点将" : "权衡后下令"}<ArrowRight /></button>
        </>}
        {step === 2 && <>
          <section className="hz-note"><h3>尚未知晓</h3><p>{seat.unknown}</p></section>
          <section className="journey-question">
            {basis && <p className="hz-memory">你看重{basis.label}。{basis.question}</p>}
            <h3>{seat.question}</h3>
            <small>点选军令，在沙盘上比较。确认后才记录，后续按史实推进。</small>
            {seat.options.map((o, i) => <button type="button" key={o.label} className="hz-order" aria-pressed={plan === i} onClick={() => rehearse(i)}>
              <span><b>{o.label}</b><small>{o.cost}</small></span><LocateFixed /></button>)}
            <button type="button" className="battle-next" onClick={() => order(seat.options[plan].label)}>
              确认{picking ? "点将" : "下令"} · {choices[plan].name}<ArrowRight /></button>
          </section>
          <Archive sources={reports} title="核对军报原文" />
        </>}
        {!revealed && <div className="hz-foot">
          {editing ? <button type="button" onClick={() => go(index, side)}>保留原令</button> :
            <button type="button" onClick={() => { if (picking && step) fold(true); seeMap(); }}><LocateFixed />定位</button>}
          <button type="button" onClick={() => order("skip")}>{other && !otherDone ? "跳过这一席" : "直接看史实"}</button>
        </div>}
        {revealed && <>
          {act.seats.map(s => {
            const own = s.options.find(o => o.label === saved[orderKey(index, s.side)]);
            return <section key={s.side} className="hz-note">
              <small>{officers[s.side].name}一席 · {own ? "你的军令与权衡 · 情境推想" : "未下令"}</small>
              {own && <><h3>{picking && picked && "看重" + picked.basis + "，选"}{own.label}</h3>
                <p>{picking ? appointmentTradeoff(saved) : own.feedback}</p></>}
              {other && <button type="button" onClick={() => go(index, s.side, true)}>重选{officers[s.side].name}一席<Repeat2 /></button>}
            </section>;
          })}
          <section className="hz-result">
            <h3>史料记载</h3><p>{act.outcome}</p><p>{act.why}</p>
            <small>记载与编排 · {act.limit}</small>
            <Archive sources={[...act.seats.flatMap(s => s.reports.flatMap(r => r.sources)), ...act.proof]} />
          </section>
          <button type="button" className="battle-next" onClick={() => {
            if (last) { setRecap(true); seeMap(); }
            else go(index + 1);
          }}>{last ? "战局复盘" : "下一幕 · " + titles[index + 1]}<ArrowRight /></button>
        </>}
        <details className="hz-archive qi-how">
          <summary><Mountain />沙盘读法与地形来源<ChevronDown /></summary>
          <p>切换方案或试探条件均为情境推想。带问号的地方是本席还无法核实的消息。下令后按记载揭晓，回看时可重新抉择。</p>
          <p>近景是根据史料绘制的示意图，地物位置、山路和营位属于情境推想，车马和旗帜不表示数量。街亭取陇城附近一说。</p>
          <p>战略全图按现代高程分色，低处麦黄，山地青绿，高峰灰白。箭头只示方向，不能据此推算古道、里程或粮期。</p>
          <small>Mapzen Terrain Tiles · USGS SRTM / GMTED2010 · NOAA ETOPO1 · Natural Earth 河流与项目示意河道</small>
        </details>
      </article>, panel)}
  </>;
}
