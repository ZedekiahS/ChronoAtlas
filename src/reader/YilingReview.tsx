import { ArrowLeft, ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import { journeyEntry, journeys, type YilingSide } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import { BackToYears } from "./BattleBar";
import { parties } from "./redCliffs";
import { Source } from "./CouncilFilm";
import type { Answers } from "./weighing";
import { accounts, acts, ledger, recapRows, restraintRecall, threads, type Move } from "./yiling";
import { yilingSources } from "./yilingSources";
import "./campaign.css";

const powers = { liu: "蜀汉", sun: "孙吴", cao: "曹魏" };
const ordinals = ["第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕", "第七幕"];

export function Party({ side, name = powers[side] }: { side: Move["party"]; name?: string }) {
  return <><i aria-hidden="true" style={{ background: parties[side].color }} />{name}</>;
}

/** The end of the campaign. It opens only after the last act is revealed. */
export function YilingReview({ answers, onVisit, onBack, onRestart, onTravel, onReturn, onFinish }: Pick<JourneyProps, "onTravel" | "onFinish"> & {
  answers: Answers; onVisit: (index: number, side: YilingSide) => void; onBack: () => void; onRestart: () => void; onReturn?: () => void;
}) {
  const rows = recapRows(answers);
  const held = restraintRecall(answers);
  return <article className="journey-story battle-story battle-recap">
    <header aria-live="polite">
      <div className="journey-dateline"><span>221—222 年</span><span>夷陵吴蜀推演</span></div>
      <h2>全局复盘</h2>
    </header>
    <div className="journey-turn">
      <button type="button" onClick={onBack}><ArrowLeft />回到白帝</button>
      <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    </div>
    <section>
      <h3>同一个求和，为什么第二次就答应了？</h3>
      <p>221 年，孙权派人求和，刘备在盛怒中拒绝。222 年，孙权再来求和，刘备答应了。史书没有写他的理由，只留下中间发生的事。</p>
      <p>关羽死了，张飞也死了，大军败在猇亭。魏军这时又打到了江边。两家若再打下去，能得好处的是谁？</p>
      <details><summary>两次求和 · 原文<ChevronDown /></summary>
        <Source of={yilingSources.refused} /><Source of={yilingSources.peace} />
      </details>
    </section>
    <section>
      <h3>各方得了什么，付出了什么</h3>
      {ledger.map(({ side, name, before, gained, paid, sources }) => <section key={side} className="campaign-ledger">
        <h4><Party side={side} name={name} /></h4>
        <dl>
          <dt>开战前</dt><dd>{before}</dd>
          <dt>得到</dt><dd>{gained}</dd>
          <dt>付出</dt><dd>{paid}</dd>
        </dl>
        <details><summary>原文<ChevronDown /></summary>{sources.map((source, i) => <Source key={i} of={source} />)}</details>
      </section>)}
    </section>
    <section>
      <h3>你想的，你做的，后来发生的</h3>
      <p>估计对了，令未必下得好。令下得好，也未必有好结果。这里只把几件事并排放着，不打分。</p>
      {acts.map((act, index) => <section key={act.title} className="campaign-act">
        <h4>{ordinals[index]} · {act.title}</h4>
        {rows.filter(row => row.index === index).map(({ id, side, name, title, order, thought, historical, came }) =>
          <button type="button" className="battle-review-row" key={id} onClick={() => onVisit(index, side)}>
            <strong><span><Party side={side} name={name} /></span>{title}<ArrowRight /></strong>
            {!order ? <span>还没有作抉择 · 回到这一幕</span> : <>
              {thought && <span><b>你估计</b>{thought}</span>}
              <span><b>你下的令</b>{order === "skip" ? "没有下令，直接看了史实" : order}</span>
              {historical ? <><span><b>史实</b>{historical}</span><span><b>后来</b>{came}</span></>
                : <span>另一方还没有作答 · 回到这一幕</span>}
            </>}
          </button>)}
      </section>)}
    </section>
    {held && <section className="chaisang-recall" aria-label="三次要不要动手">
      <h3>诸将催着动手，你动不动？</h3>
      <p>有三次，帐下的将领都要吴军马上出兵。</p>
      <ul>{held.rows.map(({ id, seat, urged, did }) => <li key={id}><b><Party side="sun" name={seat} /></b>　{urged}。你{did}。</li>)}</ul>
      <p>{held.line}</p>
    </section>}
    <section>
      <h3>贯穿七幕的三条线</h3>
      {threads.map(({ name, line, steps }) => <details key={name} className="campaign-thread">
        <summary><span><b>{name}</b>{line}</span><ChevronDown /></summary>
        <ol>{steps.map(({ index, side, text, id }) => <li key={text}>
          <p><b><Party side={side} name={ordinals[index]} /></b>　{text}</p>
          <Source of={yilingSources[id]} />
        </li>)}</ol>
      </details>)}
    </section>
    <section>
      <h3>史书自己，也各说各的</h3>
      <details className="campaign-thread">
        <summary><span>同一场仗，几篇记载怎样写</span><ChevronDown /></summary>
        <ol>{accounts.map(({ text, id }) => <li key={text}><p>{text}</p><Source of={yilingSources[id]} /></li>)}</ol>
      </details>
    </section>
    <BackToYears mode="yiling" onFinish={onFinish} />
    <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    {onReturn ? <button type="button" onClick={onReturn}><ArrowLeft />返回原行迹</button> :
      <section className="battle-walks"><h3>沿着人物行迹读下去</h3>
        {(["core", "sun-quan"] as const).map(mode => <button key={mode} type="button" onClick={() => onTravel(journeyEntry(mode, 222))}>
          {journeys[mode].name}<ArrowRight />
        </button>)}
      </section>}
  </article>;
}
