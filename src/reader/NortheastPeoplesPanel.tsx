import { useEffect, useRef } from "react";
import { ArrowLeft, ChevronRight, ExternalLink } from "lucide-react";
import { northeastPeoples, northeastSources } from "./northeastPeoples";
import "./northeast-peoples.css";

type People = (typeof northeastPeoples)[number];
type Account = People["events"][number];

function Passages({ refs }: { refs: People["sourceRefs"] }) {
  return <details className="northeast-passages">
    <summary>史料出处</summary>
    <ul>{refs.map(ref => {
      const source = northeastSources.find(item => item.id === ref.sourceId)!;
      return <li key={ref.sourceId + ref.locator}>
        <a href={source.url} target="_blank" rel="noopener noreferrer">
          {source.title} · {ref.locator} <ExternalLink size={13} aria-hidden="true" />
        </a>
        {ref.excerpt && <blockquote>{ref.excerpt}</blockquote>}
      </li>;
    })}</ul>
  </details>;
}

function YearAccount({ account, showYear = false }: { account: Account; showYear?: boolean }) {
  return <article className="northeast-account">
    <small>{showYear && `${account.year} 年 · `}{account.kind}</small>
    <h4>{account.title}</h4>
    <p>{account.summary}</p>
    <Passages refs={account.sourceRefs} />
  </article>;
}

export default function NortheastPeoplesPanel({ year, selectedId, onSelect }: {
  year: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLElement>(null);
  const focusAfterClick = useRef<string | null>(null);
  const people = northeastPeoples.find(item => item.id === selectedId);

  // Move focus only on sidebar navigation, so playback keeps keyboard focus as the year changes.
  useEffect(() => {
    const destination = focusAfterClick.current;
    if (destination === null) return;
    focusAfterClick.current = null;
    if (selectedId) heading.current?.focus();
    else list.current?.querySelector<HTMLButtonElement>(`button[data-people-id="${destination}"]`)?.focus();
  }, [selectedId]);

  if (year < 184 || year > 280) return null;

  if (!people) return <section className="map-reading-panel northeast-peoples" aria-label="东北合绘区">
    <h2>{northeastPeoples.map(item => item.name).join("、")}</h2>
    <p>图上用三种底色示意史书记载的相对方位：高句丽在扶余以南，挹娄在扶余东北。颜色外缘渐淡，各年的辖界仍待考。</p>
    <nav ref={list} className="northeast-choices" aria-label={`${year} 年东北地区阅读`}>
      {northeastPeoples.map(item => {
        const events = item.events.filter(event => event.year === year);
        return <button type="button" key={item.id} data-people-id={item.id} onClick={() => {
          focusAfterClick.current = item.id;
          onSelect(item.id);
        }}>
          <span className="northeast-swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />
          <span>{item.name}{events.length > 0 &&
            <small>{year} 年 · {events.map(event => event.title).join("、")}</small>}</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>;
      })}
    </nav>
  </section>;

  const current = people.events.filter(event => event.year === year);
  const otherYears = people.events.filter(event => event.year !== year);
  return <section className="map-reading-panel northeast-peoples" aria-label={people.name}>
    <button type="button" className="northeast-back" onClick={() => {
      focusAfterClick.current = people.id;
      onSelect(null);
    }}><ArrowLeft size={15} aria-hidden="true" />返回合绘区</button>
    <h2 ref={heading} tabIndex={-1}>
      <i className="northeast-swatch" style={{ backgroundColor: people.color }} aria-hidden="true" />{people.name}
    </h2>
    <section key={year + people.id} aria-label={`${year} 年纪事`}>
      <h3>{year} 年纪事</h3>
      {current.length ? current.map(event => <YearAccount key={event.title} account={event} />)
        : <p className="reader-note">本条目尚未收录可确认为 {year} 年的纪事。</p>}
    </section>
    <section key={people.id} aria-label="史书记述">
      <h3>史书记述</h3>
      <p>{people.summary}</p>
      <p>{people.geography}</p>
      <p className="reader-note">地块底色示意活动地域，逐年辖界待考。</p>
      <Passages refs={people.sourceRefs} />
    </section>
    {otherYears.length > 0 && <details key={people.id + "-others"} className="northeast-other-years">
      <summary>其他年份的纪事</summary>
      {otherYears.map(event => <YearAccount key={event.year + event.title} account={event} showYear />)}
    </details>}
  </section>;
}
