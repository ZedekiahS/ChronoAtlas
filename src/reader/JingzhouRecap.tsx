import { ArrowLeft, ArrowRight, ChevronDown, LocateFixed, RotateCcw } from "lucide-react";
import { journeyEntry, journeys, mainRoutes, sides, type BattleSide } from "./liuBeiItinerary";
import type { JourneyProps } from "./journeyShared";
import { BackToYears } from "./BattleBar";
import { jingzhouSources } from "./jingzhouSources";
import { acts } from "./jingzhou";
import { accounts, aftermath, heldTowns, ledger, recapRows, threads } from "./jingzhouReview";
import type { Answers } from "./weighing";
import { Party } from "./CampaignReview";
import { Source } from "./CouncilFilm";
import { Quotes } from "./CouncilWeigh";

const ordinals = ["第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕"];
type Visit = (index: number, side: BattleSide) => void;

function Decisions({ answers, onVisit }: { answers: Answers; onVisit: Visit }) {
  const rows = recapRows(answers);
  return acts.map((act, index) => <section key={act.title} className="campaign-act">
    <h4>{ordinals[index]} · {act.title}</h4>
    {rows.filter(row => row.act === index).map(({ id, side, name, title, answered, thought, picked, record }) =>
      <button type="button" className="battle-review-row" key={id} onClick={() => onVisit(index, side)}>
        <strong><span><Party side={side} name={name} /></span>{title}<ArrowRight /></strong>
        {!answered ? <span>还没有作抉择 · 回到这一幕</span> : <>
          {thought && <span><b>你的估计</b>{thought}</span>}
          <span><b>你下的令</b>{picked ?? "没有下令，直接看了史实"}</span>
          {record ? <><span><b>史实</b>{record.historical}</span><span><b>后来</b>{record.later}</span></>
            : <span>这一幕还有人没有下令 · 回到这一幕</span>}
        </>}
      </button>)}
  </section>);
}

/** The end of the campaign. It opens only after the last act is revealed. */
export default function JingzhouRecap({ answers, side, onSide, onVisit, onBack, onRestart, onTravel, onReturn, onFinish }:
  Pick<JourneyProps, "onTravel" | "onFinish"> & {
    answers: Answers; side: BattleSide; onSide: (side: BattleSide) => void; onVisit: Visit;
    onBack: () => void; onRestart: () => void; onReturn?: () => void;
  }) {
  const towns = heldTowns(answers);
  return <article className="journey-story battle-story battle-recap">
    <header aria-live="polite">
      <div className="journey-dateline"><span>219 年</span><span>襄樊荆州三方推演</span></div>
      <h2>战局复盘</h2>
    </header>
    <div className="journey-turn">
      <button type="button" onClick={onBack}><ArrowLeft />回到江陵</button>
      <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    </div>
    <section>
      <h3>打到了樊城，为什么丢了江陵？</h3>
      <p>秋天，关羽的名声震动中原。到了十二月，他只剩十几个骑兵。中间没有哪一道令单独决定了结局。后方缺了守军，守将和他不睦，盟友翻脸，前线又迟迟收不了手，几件事凑到了一起。</p>
      <div role="group" aria-label="在地图上查看三方去向" className="battle-destinations">
        {sides.map(key => <button key={key} type="button" aria-pressed={key === side} onClick={() => onSide(key)}>
          <b><Party side={key} /></b><span>{aftermath[key]}</span><LocateFixed aria-hidden="true" />
        </button>)}
      </div>
    </section>
    <section>
      <h3>三方各得了什么，付出了什么</h3>
      {ledger.map(({ side: key, before, gained, paid, ids }) => <section key={key} className="campaign-ledger">
        <h4><Party side={key} /></h4>
        <dl><dt>开战前</dt><dd>{before}</dd><dt>得到</dt><dd>{gained}</dd><dt>付出</dt><dd>{paid}</dd></dl>
        <Quotes title="原文" ids={ids} sources={jingzhouSources} />
      </section>)}
    </section>
    <section>
      <h3>你想的，你做的，后来发生的</h3>
      <p>估计对了，令未必下得好。令下得好，也未必有好结果。这里只把几件事并排放着，不打分。</p>
      <Decisions answers={answers} onVisit={onVisit} />
    </section>
    {towns && <section className="chaisang-recall" aria-label="两座孤城">
      <h3>两座孤城</h3>
      <ul>{towns.rows.map(({ id, side: key, name, text }) => <li key={id}><b><Party side={key} name={name} /></b>　{text}</li>)}</ul>
      <p>{towns.line}</p>
    </section>}
    <section>
      <h3>贯穿六幕的三条线</h3>
      {threads.map(({ name, line, steps }) => <details key={name} className="campaign-thread">
        <summary><span><b>{name}</b>{line}</span><ChevronDown /></summary>
        <ol>{steps.map(({ act, side: key, text, id }) => <li key={text}>
          <p><b><Party side={key} name={ordinals[act]} /></b>　{text}</p>
          <Source of={jingzhouSources[id]} />
        </li>)}</ol>
      </details>)}
    </section>
    <section>
      <h3>史书自己，也各说各的</h3>
      <details className="campaign-thread">
        <summary><span>同一场仗，几篇记载怎样写</span><ChevronDown /></summary>
        <ol>{accounts.map(({ text, id }) => <li key={id}><p>{text}</p><Source of={jingzhouSources[id]} /></li>)}</ol>
      </details>
      <details className="campaign-thread">
        <summary><span>再往后 · 刘备出兵</span><ChevronDown /></summary>
        <p>221 年七月，刘备恨孙权袭击关羽，领兵东征。守在峡口一带等他的，是陆逊。</p>
        <Source of={jingzhouSources.revenge} />
      </details>
    </section>
    <BackToYears mode="jingzhou" onFinish={onFinish} />
    <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    {onReturn ? <button type="button" onClick={onReturn}><ArrowLeft />返回原行迹</button> :
      <section className="battle-walks"><h3>沿着人物行迹读下去</h3>
        {mainRoutes.map(mode => <button key={mode} type="button" onClick={() => onTravel(journeyEntry(mode, 219))}>
          {journeys[mode].name}<ArrowRight />
        </button>)}
      </section>}
  </article>;
}
