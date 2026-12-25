import { ArrowLeft, ArrowRight, ChevronDown, LocateFixed, RotateCcw } from "lucide-react";
import { journeyEntry, journeys, mainRoutes, sides, type BattleSide } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import { BackToYears } from "./BattleBar";
import { parties, recapDecisions, stages } from "./redCliffs";
import { accounts, leftBehind, ledger, threads, viewOf } from "./campaign";
import type { Answers } from "./weighing";
import type { Citation } from "./council";
import { Source } from "./CouncilFilm";
import "./campaign.css";

export function Party({ side, name }: { side: BattleSide; name?: string }) {
  return <><i aria-hidden="true" style={{ background: parties[side].color }} />{name ?? parties[side].name}</>;
}

function Sources({ of }: { of: Citation[] }) {
  return <details>
    <summary>原文<ChevronDown /></summary>
    {of.map((source, i) => <Source key={i} of={source} />)}
  </details>;
}

const aftermath = {
  liu: "追至南郡，后来在公安立营。",
  cao: "北还，留曹仁、徐晃守江陵。",
  sun: "曹仁撤出后，周瑜进驻江陵。",
};
const acts = ["第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕"];

type Visit = (index: number, side: BattleSide) => void;

function Decisions({ answers, onVisit }: { answers: Answers; onVisit: Visit }) {
  const rows = recapDecisions(answers);
  return stages.map((stage, index) => <section key={stage.title} className="campaign-act">
    <h4>{acts[index]} · {stage.title}</h4>
    {rows.filter(row => row.index === index).map(({ id, title, side, name, result }) => {
      const view = result?.historical ? viewOf(id, answers) : null;
      return <button type="button" className="battle-review-row" key={id} onClick={() => onVisit(index, side)}>
        <strong><span><Party side={side} name={name} /></span>{title !== stage.title && title}<ArrowRight /></strong>
        {!result ? <span>还没有作抉择 · 回到这一幕</span> : <>
          {view?.thought && <span><b>{view.label}</b>{view.thought}</span>}
          <span><b>你下的令</b>{result.picked ?? "没有下令，直接看了史实"}</span>
          {result.historical ? <>
            <span><b>史实</b>{result.historical}</span>
            <span><b>后来</b>{view!.record}</span>
          </> : <span>另一方还没有作答 · 回到这一幕</span>}
        </>}
      </button>;
    })}
  </section>);
}

/** The end of the campaign. It opens only after the last act is revealed. */
export function BattleRecap({ answers, side, onSide, onVisit, onBack, onRestart, onTravel, onReturn, onFinish }:
  Pick<JourneyProps, "onTravel" | "onFinish"> & {
    answers: Answers;
    onReturn?: () => void;
    side: BattleSide;
    onSide: (side: BattleSide) => void;
    onVisit: Visit;
    onBack: () => void;
    onRestart: () => void;
  }) {
  const left = leftBehind(answers);
  return <article className="journey-story battle-story battle-recap">
    <header aria-live="polite">
      <div className="journey-dateline"><span>208—209 年</span><span>赤壁三方推演</span></div>
      <h2>战局复盘</h2>
    </header>
    <div className="journey-turn">
      <button type="button" onClick={onBack}><ArrowLeft />回到江陵</button>
      <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    </div>
    <section>
      <h3>赢了赤壁，为什么还要争江陵？</h3>
      <p>第一幕，有人劝刘备赶去守江陵，那里存着大批军需。赤壁一战，曹操退了，江陵的守军却没走。周瑜和曹仁又相持了一年多。</p>
      <div role="group" aria-label="在地图上查看三方去向" className="battle-destinations">
        {sides.map(key => <button key={key} type="button" aria-pressed={key === side} onClick={() => onSide(key)}>
          <b><Party side={key} /></b><span>{aftermath[key]}</span><LocateFixed aria-hidden="true" />
        </button>)}
      </div>
    </section>
    <section>
      <h3>三方各得了什么，付出了什么</h3>
      {ledger.map(({ side: key, before, gained, paid, sources }) => <section key={key} className="campaign-ledger">
        <h4><Party side={key} /></h4>
        <dl>
          <dt>开战前</dt><dd>{before}</dd>
          <dt>得到</dt><dd>{gained}</dd>
          <dt>付出</dt><dd>{paid}</dd>
        </dl>
        <Sources of={sources} />
      </section>)}
    </section>
    <section>
      <h3>你想的，你做的，后来发生的</h3>
      <p>估计对了，令未必下得好。令下得好，也未必有好结果。这里只把几件事并排放着，不打分。</p>
      <Decisions answers={answers} onVisit={onVisit} />
    </section>
    {left && <section className="chaisang-recall" aria-label="三次要不要丢下人">
      <h3>要不要丢下他们？</h3>
      <p>有几次，你都要决定留不留下一群人。</p>
      <ul>{left.rows.map(({ id, side: key, seat, people, did }) => <li key={id}>
        <b><Party side={key} name={seat} /></b>　{people}。你{did}。
      </li>)}</ul>
      <p>{left.line}</p>
    </section>}
    <section>
      <h3>贯穿六幕的三条线</h3>
      {threads.map(({ name, line, steps }) => <details key={name} className="campaign-thread">
        <summary><span><b>{name}</b>{line}</span><ChevronDown /></summary>
        <ol>{steps.map(({ index, side: key, text, source }) => <li key={text}>
          <p><b><Party side={key} name={acts[index]} /></b>　{text}</p>
          <Source of={source} />
        </li>)}</ol>
      </details>)}
    </section>
    <section>
      <h3>史书自己，也各说各的</h3>
      <details className="campaign-thread">
        <summary><span>同一场仗，几篇记载怎样写</span><ChevronDown /></summary>
        <ol>{accounts.map(({ text, source }) => <li key={text}><p>{text}</p><Source of={source} /></li>)}</ol>
      </details>
    </section>
    <BackToYears mode="red-cliffs" onFinish={onFinish} />
    <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    {onReturn ? <button type="button" onClick={onReturn}><ArrowLeft />返回原行迹</button> :
      <section className="battle-walks"><h3>沿着人物行迹读下去</h3>
        {mainRoutes.map(mode => <button key={mode} type="button" onClick={() => onTravel(journeyEntry(mode, 208))}>
          {journeys[mode].name}<ArrowRight />
        </button>)}
      </section>}
  </article>;
}
