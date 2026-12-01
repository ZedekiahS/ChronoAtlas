import { useState, type ReactNode } from "react";
import { ArrowRight, BookOpen, Globe2 } from "lucide-react";
import { readerLinkForBlock, type ReaderMapLink } from "./navigation.ts";
import { focusRange, focusYears, focusPeriodForYear, type FocusRegion } from "./threeKingdomsPeriod";
import "./three-kingdoms-home.css";

type Props = {
  initialYear: number;
  locale: "zh" | "en";
  geography: ReactNode;
  anchors: Record<FocusRegion, { left: string; top: string }>;
  readingLinks: readonly ReaderMapLink[] | null;
  onOpenReading: (link: ReaderMapLink) => void;
  onOpen: (region: FocusRegion, year: number) => void;
  onBrowseAll: (year: number) => void;
};

const featuredReadings = [
  { year: 214, featureId: "庐江郡", zh: "读皖城", en: "Read the capture of Wancheng" },
  { year: 263, featureId: "汉中郡", zh: "读魏灭蜀", en: "Read the fall of Shu" },
];

export default function ThreeKingdomsHome({ initialYear, locale, geography, anchors, readingLinks, onOpenReading, onOpen, onBrowseAll }: Props) {
  const [selectedYear, setYear] = useState(initialYear);
  const year = Math.min(focusRange.end, Math.max(focusRange.start, selectedYear));
  const rangeLabel = `${focusRange.start}–${focusRange.end}`;
  const reading = featuredReadings.find(item => item.year === year);
  const link = reading && readerLinkForBlock(readingLinks, reading.featureId, year);
  const zh = locale === "zh";
  const regions = ["china", "rome"] as const;
  const names = zh ? { china: "中国", rome: "罗马" } : { china: "China", rome: "Rome" };
  const openLabel = (region: FocusRegion) => zh ? `进入${names[region]}地图` : `Open map of ${names[region]}`;
  return <section className="period-focus" aria-label={zh ? `${rangeLabel} 年中罗对照` : `China and Rome, ${rangeLabel} CE`}>
    <div className="period-focus-atlas">
      <header className="period-focus-mast">
        <h2>{zh ? `公元 ${year} 年` : `${year} CE`}</h2>
        <button type="button" className="back-button" onClick={() => onBrowseAll(year)}><Globe2 size={16} />{zh ? "全部时期" : "All periods"}</button>
      </header>
      <div className="period-focus-map">
        {geography}
        {regions.map(region => <button key={region} className={`period-focus-pin ${region}`} type="button" aria-label={openLabel(region)} style={anchors[region]} onClick={() => onOpen(region, year)}>
          {region === "china" ? (zh ? "洛阳" : "Luoyang") : (zh ? "罗马城" : "Rome")}
        </button>)}
      </div>
      <div className="period-focus-years">
        <label htmlFor="period-focus-year">{zh ? "对照年份" : "Compare year"}</label>
        <span>{rangeLabel} {zh ? "年" : "CE"}</span>
        <input id="period-focus-year" type="range" min={focusRange.start} max={focusRange.end} value={year} onChange={event => setYear(Number(event.currentTarget.value))} />
        <div>{focusYears.map(value => <button type="button" key={value}
          style={{ left: `${100 * (value - focusRange.start) / (focusRange.end - focusRange.start)}%` }}
          aria-pressed={value === year} onClick={() => setYear(value)}>{value}</button>)}</div>
      </div>
    </div>
    <aside className="period-focus-reading" aria-label={zh ? "同年对照" : "In the same year"}>
      {regions.map(region => {
        const [title, summary] = focusPeriodForYear(region, year)![locale];
        return <section key={region} className={`period-focus-entry ${region}`}>
          <h3>{names[region]}<span>{title}</span></h3>
          <p>{summary}</p>
          <div className="period-focus-actions">
            {region === "china" && reading && link && <button type="button" onClick={() => onOpenReading(link)}>
              <BookOpen size={16} aria-hidden="true" />{reading[locale]}
            </button>}
            <button type="button" onClick={() => onOpen(region, year)}>{openLabel(region)}<ArrowRight size={16} /></button>
          </div>
        </section>;
      })}
      <details className="period-focus-note"><summary>{zh ? "四帝共治在什么时候？" : "When did the Tetrarchy begin?"}</summary>
        <p>{zh ? "戴克里先于 284 年即位。286 年马克西米安成为另一位正帝，293 年两人各有一位副帝，四帝共治由此开始，距晋灭吴已有 13 年。" : "Diocletian came to power in 284. Maximian became co-emperor in 286. In 293 two junior emperors joined them, beginning the Tetrarchy thirteen years after Jin conquered Wu."}</p>
        <a href="https://www.metmuseum.org/essays/the-roman-empire-27-b-c-393-a-d" target="_blank" rel="noreferrer">{zh ? "大都会艺术博物馆 · 罗马帝国史" : "The Met · The Roman Empire"}</a>
        <a href="https://penelope.uchicago.edu/encyclopaedia_romana/britannia/ruins/tetrarchy.html" target="_blank" rel="noreferrer">{zh ? "罗马百科 · 四帝共治" : "Encyclopaedia Romana · Tetrarchy"}</a>
      </details>
    </aside>
  </section>;
}
