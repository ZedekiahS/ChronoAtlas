import { ArrowLeft, ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import type { ShuSeat } from "./liuBeiItinerary";
import { BackToYears } from "./BattleBar";
import { acts, forecastRecall, ordered, seats, waitingFor } from "./shuFall";
import { accounts, aftermath, haste, ledger, threads } from "./shuRecapData";
import { shuSources, type ShuSource } from "./shuSources";
import type { Answers } from "./weighing";
import { Source } from "./CouncilFilm";
import { Side } from "./ShuFilm";
import "./campaign.css";

const ordinal = ["第一幕", "第二幕", "第三幕", "第四幕", "第五幕", "第六幕", "第七幕"];
type Visit = (index: number, seat?: ShuSeat) => void;

function Quoted({ of }: { of: ShuSource[] }) {
  return <details>
    <summary>原文<ChevronDown /></summary>
    {of.map(id => <Source key={id} of={shuSources[id]} />)}
  </details>;
}

function Decisions({ answers, onVisit }: { answers: Answers; onVisit: Visit }) {
  return acts.map(({ title, seats: keys }, index) => {
    // An act keeps its record closed until every seat has ordered.
    const open = !waitingFor(index, answers).length;
    return <section key={title} className="campaign-act">
      <h4>{ordinal[index]} · {title}</h4>
      {keys.map(key => {
        const seat = seats[key];
        const at = ordered(key, answers);
        const recall = open && forecastRecall(key, answers);
        return <button type="button" className="battle-review-row" key={key} onClick={() => onVisit(index, key)}>
          <strong><span><Side party={seat.party} name={seat.name} /></span>{seat.title !== title && seat.title}<ArrowRight /></strong>
          {!answers[seat.id] ? <span>还没有作抉择 · 回到这一幕</span> : <>
            {recall && <span><b>你估计</b>{recall.thought.replace(/^.*你估计/, "")}</span>}
            <span><b>你下的令</b>{at === null ? "没有下令，直接看了史实" : seat.options[at].label}</span>
            {open ? <>
              <span><b>史实</b>{seat.historical}</span>
              <span><b>实际情形</b>{seat.record}</span>
            </> : <span>另一方还没有作答 · 回到这一幕</span>}
          </>}
        </button>;
      })}
    </section>;
  });
}

/** The end of the campaign. It opens only after the last act is revealed. */
export default function ShuRecap({ answers, onVisit, onBack, onRestart, onFinish }: {
  answers: Answers; onVisit: Visit; onBack: () => void; onRestart: () => void; onFinish: () => void;
}) {
  const pauses = haste(answers);
  return <article className="journey-story battle-story battle-recap">
    <header aria-live="polite">
      <div className="journey-dateline"><span>263—264 年</span><span>灭蜀之战推演</span></div>
      <h2>战局复盘</h2>
    </header>
    <div className="journey-turn">
      <button type="button" onClick={onBack}><ArrowLeft />回到成都之乱</button>
      <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    </div>
    <section>
      <h3>剑阁没有丢，蜀国为什么亡了？</h3>
      <p>姜维守住了剑阁，钟会一直没能攻下来。邓艾从没有人走的山路绕到背后，打赢绵竹一仗，成都就降了。灭蜀的两个主将，一个也没有活着离开蜀地。</p>
    </section>
    <section>
      <h3>两方各得了什么，付出了什么</h3>
      {ledger.map(({ party, before, gained, paid, sources }) => <section key={party} className="campaign-ledger">
        <h4><Side party={party} /></h4>
        <dl>
          <dt>开战前</dt><dd>{before}</dd>
          <dt>得到</dt><dd>{gained}</dd>
          <dt>付出</dt><dd>{paid}</dd>
        </dl>
        <Quoted of={sources} />
      </section>)}
    </section>
    <section>
      <h3>你想的，你做的，后来发生的</h3>
      <p>估计对了，令未必下得好。令下得好，也未必有好结果。这里只把几件事并排放着，不打分。</p>
      <Decisions answers={answers} onVisit={onVisit} />
    </section>
    {pauses && <section className="chaisang-recall" aria-label="动手还是再等">
      <h3>动手，还是再等等？</h3>
      <p>有几次，你都要决定要不要马上动手。</p>
      <ul>{pauses.rows.map(({ key, moment, did }) => <li key={key}>
        <b><Side party={seats[key].party} name={seats[key].name} /></b>　{moment}。你选了{did}。
      </li>)}</ul>
      <p>{pauses.line}</p>
    </section>}
    <section>
      <h3>贯穿七幕的三条线</h3>
      {threads.map(({ name, line, steps }) => <details key={name} className="campaign-thread">
        <summary><span><b>{name}</b>{line}</span><ChevronDown /></summary>
        <ol>{steps.map(({ index, party, text, source }) => <li key={text}>
          <p><b><Side party={party} name={ordinal[index]} /></b>　{text}</p>
          <Source of={shuSources[source]} />
        </li>)}</ol>
      </details>)}
    </section>
    <section>
      <h3>史书自己，也各说各的</h3>
      <details className="campaign-thread">
        <summary><span>同一场仗，几篇记载怎样写</span><ChevronDown /></summary>
        <ol>{accounts.map(({ text, source }) => <li key={text}><p>{text}</p><Source of={shuSources[source]} /></li>)}</ol>
      </details>
    </section>
    <section>
      <h3>仗打完以后</h3>
      <details className="campaign-thread">
        <summary><span>刘禅和蜀地后来怎样</span><ChevronDown /></summary>
        <ol>{aftermath.map(({ text, source }) => <li key={text}><p>{text}</p><Source of={shuSources[source]} /></li>)}</ol>
      </details>
    </section>
    <BackToYears mode="shu-fall" onFinish={onFinish} />
    <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
  </article>;
}
