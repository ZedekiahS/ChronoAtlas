import { ArrowLeft, ArrowRight, ChevronDown, RotateCcw } from "lucide-react";
import { gaopingSides, type GaopingSide } from "./liuBeiItinerary";
import { BackToYears } from "./BattleBar";
import type { Citation } from "./council";
import type { Answers } from "./weighing";
import { REVEALED, accounts, actFilms, acts, aftermath, contrast, filmIds, films, forecastRecall, ledger, parties, picked, promiseRecall, recalledIn, reveals, threads, viewOf, type FilmId } from "./gaoping";
import { Source } from "./CouncilFilm";
import { LeftAside, Quotes } from "./CouncilWeigh";
import { File, sources } from "./GaopingFilms";
import "./siege.css";
import "./campaign.css";

export function Party({ side, name }: { side: GaopingSide; name?: string }) {
  return <><i aria-hidden="true" style={{ background: parties[side].color }} />{name ?? parties[side].name}</>;
}

/** Only once every seat of the act has ordered. */
export function ActReview({ index, id: own, answers, onReplay }: {
  index: number; id: FilmId; answers: Answers; onReplay: (id: FilmId, shot: number) => void;
}) {
  const ids = actFilms(index);
  const both = contrast(index, answers);
  const recalls = filmIds.filter(id => recalledIn[id] === index).map(id => forecastRecall(id, answers)).filter(Boolean);
  const promise = index === 3 && promiseRecall(answers);
  return <section className="chaisang-review" aria-label={acts[index].title + "复盘"}>
    <h3>{ids.length > 1 ? "两边各下了一道令" : "你的令，和史书里的令"}</h3>
    {both && <section className="chaisang-recall" aria-label="你在两边的选择">
      {both.first && <p>{both.first}</p>}
      {both.second && <p>{both.second}</p>}
      {both.turn && <p>{both.turn}</p>}
    </section>}
    {ids.map(id => {
      const { seat, side, order } = films[id];
      const at = picked(id, answers);
      return <section key={id} className="gaoping-order">
        <h4><Party side={side} name={seat} /></h4>
        {at !== null && <p><b>你选 · {order.options[at].label}</b><br />情境推想　{order.options[at].reason}</p>}
        <p><strong>史料记载</strong>　{order.historical}</p>
        <Quotes title="原文" ids={[order.source]} sources={sources} />
      </section>;
    })}
    {promise && <section className="chaisang-recall" aria-label="洛水边的誓言"><p>{promise}</p></section>}
    {reveals[index].map(({ title, paragraphs, ids: cited }) => <section key={title} className="gaoping-reveal">
      <h3>{title}</h3>
      {paragraphs.map(text => <p key={text}>{text}</p>)}
      <Quotes title="原文" ids={cited} sources={sources} />
    </section>)}
    {recalls.length > 0 && <section className="chaisang-recall" aria-label="你先前的估计">
      <h3>你先前的估计</h3>
      {recalls.map(text => <p key={text as string}>{text}</p>)}
    </section>}
    {index === 1 && <p className="chaisang-note">桓范说的话，曹爽听不听，下一幕再对照。</p>}
    <h3>下令以前，你没有查问的事</h3>
    {ids.map(id => <LeftAside key={id} weighing={films[id].weighing} sources={sources} answers={answers} prefix={films[id].seat + " · "} />)}
    <section className="journey-question">
      <h3>换一件事查问，你会下同一道令吗？</h3>
      {ids.map(id => <button type="button" key={id} onClick={() => onReplay(id, 2)}>再坐一次{films[id].seat}的位子<ArrowRight /></button>)}
    </section>
    <File id={own} stage={REVEALED} answers={answers} />
    <button type="button" className="chaisang-quiet" onClick={() => onReplay(own, 0)}><RotateCcw />回看{films[own].seat}的四个镜头</button>
  </section>;
}

const names = ["第一幕", "第二幕", "第三幕", "第四幕"];

function Cited({ of }: { of: Citation[] }) {
  return <details>
    <summary>原文<ChevronDown /></summary>
    {of.map((source, i) => <Source key={i} of={source} />)}
  </details>;
}

/** The review of the whole. It opens only after the last act is revealed. */
export function GaopingRecap({ answers, onVisit, onBack, onRestart, onReturn, onFinish }: {
  answers: Answers; onVisit: (index: number, side: GaopingSide) => void;
  onBack: () => void; onRestart: () => void; onReturn?: () => void; onFinish: () => void;
}) {
  const promise = promiseRecall(answers);
  return <article className="journey-story battle-story battle-recap">
    <header aria-live="polite">
      <div className="journey-dateline"><span>248—249 年</span><span>高平陵两方推演</span></div>
      <h2>全剧复盘</h2>
    </header>
    <div className="journey-turn">
      <button type="button" onClick={onBack}><ArrowLeft />回到第四幕</button>
      <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    </div>
    <section>
      <h3>天子在手，为什么还是交出了兵权？</h3>
      <p>曹爽有天子，有几千兵，也有人替他谋划。司马懿有城门、武库和太后的令。《世语》说，曹爽信了那句「只免官」，才放下兵权。四天以后，这句话没有算数。</p>
    </section>
    <section>
      <h3>两方各得了什么，付出了什么</h3>
      {gaopingSides.map(side => {
        const { before, gained, paid, sources: cited } = ledger.find(row => row.side === side)!;
        return <section key={side} className="campaign-ledger">
          <h4><Party side={side} /></h4>
          <dl><dt>起兵前</dt><dd>{before}</dd><dt>得到</dt><dd>{gained}</dd><dt>付出</dt><dd>{paid}</dd></dl>
          <Cited of={cited} />
        </section>;
      })}
    </section>
    <section>
      <h3>你想的，你做的，后来发生的</h3>
      <p>估计对了，令未必下得好。这里只把几件事并排放着，不打分。</p>
      {acts.map(({ title }, index) => <section key={title} className="campaign-act">
        <h4>{names[index]} · {title}</h4>
        {actFilms(index).map(id => {
          const { side, seat, order } = films[id];
          const at = picked(id, answers);
          const { thought, record } = viewOf(id, answers);
          return <button type="button" className="battle-review-row" key={id} onClick={() => onVisit(index, side)}>
            <strong><span><Party side={side} name={seat} /></span><ArrowRight /></strong>
            {/* An act can be left unplayed. Its answer stays closed even here. */}
            {!answers[order.id] ? <span>还没有作抉择 · 回到这一幕</span> : <>
              {thought && <span><b>你估计</b>{thought}</span>}
              <span><b>你下的令</b>{at === null ? "没有下令，直接看了史实" : order.options[at].label}</span>
              <span><b>史实</b>{order.historical}</span>
              <span><b>后来</b>{record}</span>
            </>}
          </button>;
        })}
      </section>)}
    </section>
    {promise && <section className="chaisang-recall" aria-label="洛水边的誓言">
      <h3>洛水边的那句话</h3><p>{promise}</p>
    </section>}
    <section>
      <h3>贯穿四幕的三条线</h3>
      {threads.map(({ name, line, steps }) => <details key={name} className="campaign-thread">
        <summary><span><b>{name}</b>{line}</span><ChevronDown /></summary>
        <ol>{steps.map(({ index, side, text, source }) => <li key={text}>
          <p><b><Party side={side} name={names[index]} /></b>　{text}</p>
          <Source of={source} />
        </li>)}</ol>
      </details>)}
    </section>
    <section>
      <h3>事情还没有完</h3>
      <details className="campaign-thread">
        <summary><span>249 年到 251 年<small>夏侯玄、夏侯霸和王凌</small></span><ChevronDown /></summary>
        <ol>{aftermath.map(({ text, source }) => <li key={text}><p>{text}</p><Source of={sources[source]} /></li>)}</ol>
      </details>
    </section>
    <section>
      <h3>该不该这样对曹爽，古人也吵过</h3>
      <details className="campaign-thread">
        <summary><span>同一件事，几篇记载怎样评说</span><ChevronDown /></summary>
        <ol>{accounts.map(({ text, source }) => <li key={text}><p>{text}</p><Source of={source} /></li>)}</ol>
      </details>
    </section>
    <BackToYears mode="gaoping" onFinish={onFinish} />
    <button type="button" onClick={onRestart}><RotateCcw />重新抉择</button>
    {onReturn && <button type="button" onClick={onReturn}><ArrowLeft />返回原行迹</button>}
  </article>;
}
