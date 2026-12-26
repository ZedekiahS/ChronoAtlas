import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, DoorClosed, Flame, Globe2, Landmark, Mails, Map as MapIcon, Mountain, Route, Sailboat, ScrollText, Swords, Users, Wheat } from "lucide-react";
import { readerLinkForBlock, type ReaderMapLink } from "./navigation.ts";
import { battleActs, journeys, mainRoutes, type JourneyEntry } from "./liuBeiItinerary";
import { resumeLabel } from "./battleProgress";
import { topicCampaigns, topicBattleInYear, hanzhongEntrance } from "./battleSignposts";
import { BattleFlags, LastBattle } from "./BattleEntrances";
import { focusMilestones, focusRange, focusPeriodForYear, romeMilestones, type FocusRegion } from "./threeKingdomsPeriod";
import AtlasOutlines, { type AtlasOutlinesData } from "./AtlasOutlines";
import "./three-kingdoms-home.css";

type Props = {
  initialYear: number;
  locale: "zh" | "en";
  geography: ReactNode;
  outlines?: AtlasOutlinesData;
  anchors: Record<FocusRegion, { left: string; top: string }>;
  readingLinks: readonly ReaderMapLink[] | null;
  onOpenReading: (link: ReaderMapLink) => void;
  onOpen: (region: FocusRegion, year: number) => void;
  onJourney: (mode: JourneyEntry) => void;
  onBrowseAll: (year: number) => void;
  onYearChange: (year: number) => void;
};

const stories = [
  { year: 200, block: "河南尹", zh: "官渡之战", en: "Guandu", image: "guandu" },
  { year: 208, block: "南郡", zh: "赤壁之战", en: "Red Cliffs", image: "red-cliffs" },
  { year: 222, block: "宜都郡", zh: "夷陵之战", en: "Yiling", image: "yiling" },
  { year: 263, block: "汉中郡", zh: "魏灭蜀", en: "The fall of Shu", image: "shu" },
  { year: 199, block: "下邳郡", zh: "下邳易手", en: "Xiapi changes hands" },
  { year: 214, block: "庐江郡", zh: "孙权取皖城", en: "Wancheng" },
  { year: 219, block: "襄阳郡", zh: "樊城与江陵", en: "Fan and Jiangling" },
];

// Only the opening dilemma belongs beside the play button. Historical outcomes
// stay in the readings and in the comparison with Rome below.
const campaignTitles = {
  guandu: { icon: Wheat, title: "官渡之战", theme: "200 年 · 粮道之争", en: "200 CE · Supply lines" },
  "red-cliffs": { icon: Sailboat, title: "赤壁之战", theme: "208 年 · 长江攻守", en: "208 CE · The Yangtze" },
  hanzhong: { icon: Route, title: "汉中之战", theme: "215–219 年 · 粮道与民力", en: "215–219 CE · The supply road" },
  jingzhou: { icon: Mails, title: "襄樊之战", theme: "219 年 · 荆州之争", en: "219 CE · Jing Province" },
  yiling: { icon: Flame, title: "夷陵之战", theme: "221–222 年 · 山中相持", en: "221–222 CE · Standoff" },
  qishan: { icon: ScrollText, title: "第一次北伐", theme: "228 年 · 用人与临阵", en: "228 CE · Choosing a commander" },
  gaoping: { icon: DoorClosed, title: "高平陵之变", theme: "249 年 · 洛阳政变", en: "249 CE · A coup in Luoyang" },
  "shu-fall": { icon: Mountain, title: "灭蜀之战", theme: "263 年 · 剑阁与阴平", en: "263 CE · Mountain passes" },
};
const walkRoutes = {
  core: ["涿郡", "白帝城", "Liu Bei"],
  "cao-cao": ["己吾", "洛阳", "Cao Cao"],
  "sun-quan": ["吴县", "建业", "Sun Quan"],
};
const storyLeads: Record<number, { zh: string; en: string }> = {
  199: { zh: "刘备夺取下邳，次年曹操东征。沿着下邳城的两次易手，追踪关羽的去向。", en: "Liu Bei took Xiapi. Follow Guan Yu through two changes of control as Cao Cao marched east the next year." },
  214: { zh: "孙权攻克皖城。城池已经易手，为何不能把整个庐江郡都涂成孙氏的颜色？", en: "Sun Quan took Wancheng. Why is the capture of one city insufficient to assign all of Lujiang to him?" },
};

const chinaMilestones = focusMilestones.filter(mark => mark.year !== 235)
  .map(mark => mark.year === focusRange.end ? { year: mark.year, zh: "西晋", en: "Jin" } : mark);
const share = (year: number) => (year - focusRange.start) * 100 / (focusRange.end - focusRange.start);
const progress = (year: number) => share(year) + "%";

export function YearRail({ year, locale, region, onSelect, onPause }: {
  year: number;
  locale: Props["locale"];
  region?: FocusRegion;
  onSelect: (year: number) => void;
  onPause?: () => void;
}) {
  const zh = locale === "zh";
  const milestones = region === "rome" ? romeMilestones : region === "china" ? chinaMilestones : focusMilestones;
  const yearLabel = region ? (zh ? "选择年份" : "Select year") : (zh ? "对照年份" : "Compare year");
  return <div className="atlas-year-rail" lang={zh ? "zh-CN" : "en"} onPointerDown={onPause} onFocus={onPause}>
    <div className="atlas-rail-date">
      <button type="button" aria-label={zh ? "上一年" : "Previous year"} disabled={year === focusRange.start} onClick={() => onSelect(year - 1)}><ChevronLeft /></button>
      <label htmlFor="period-focus-year">{zh && "公元"} <strong>{year}</strong> {zh ? "年" : "CE"}</label>
      <button type="button" aria-label={zh ? "下一年" : "Next year"} disabled={year === focusRange.end} onClick={() => onSelect(year + 1)}><ChevronRight /></button>
    </div>
    <div className="atlas-scrubber">
      <div className="atlas-ruler">
        <div className="atlas-ruler-progress" style={{ width: progress(year) }} />
        {milestones.map(mark => <i key={mark.year} style={{ left: progress(mark.year) }} />)}
        <input id="period-focus-year" type="range" aria-label={yearLabel}
          min={focusRange.start} max={focusRange.end} value={year} onChange={event => onSelect(Number(event.currentTarget.value))} />
        {region === "china" && <BattleFlags year={year} locale={locale} range={focusRange} offset={share} onSelect={onSelect} />}
      </div>
      <div className="atlas-milestones">
        {milestones.map(mark => {
          const text = mark[locale];
          return <button key={mark.year} data-year={mark.year} style={{ left: progress(mark.year) }} type="button"
            title={text} aria-pressed={year === mark.year} onClick={() => onSelect(mark.year)}>
            <b>{mark.year}</b><span>{text}</span>
          </button>;
        })}
      </div>
    </div>
  </div>;
}

export default function ThreeKingdomsHome({ initialYear, locale, geography, outlines, anchors, readingLinks, onOpenReading, onOpen, onJourney, onBrowseAll, onYearChange }: Props) {
  const [expanded, setExpanded] = useState(false);
  const year = Math.min(focusRange.end, Math.max(focusRange.start, initialYear));
  const rangeLabel = `${focusRange.start}–${focusRange.end}`;
  const zh = locale === "zh";
  const [chinaTitle, chinaSummary] = focusPeriodForYear("china", year)![locale];
  const [romeTitle, romeSummary] = focusPeriodForYear("rome", year)![locale];
  const readings = stories.flatMap(story => {
    const link = readerLinkForBlock(readingLinks, story.block, story.year);
    return link ? [{ ...story, link }] : [];
  });
  const featured = readings.find(item => item.year === year);
  const bookLabel = year === 214 ? (zh ? "读皖城" : "Read the capture of Wancheng")
    : zh ? "读" + featured?.zh : "Read " + featured?.en.replace(/^The /, "the ");
  const china = zh ? "进入中国地图" : "Open map of China";
  const rome = zh ? "进入罗马地图" : "Open map of Rome";
  const current = topicBattleInYear(year);
  const resume = current && resumeLabel(current.mode, zh);
  // A story can start before the battle or run through the following year's aftermath.
  const connection = current?.year === year ? (zh ? "当年战役" : "Battle of the year") : (zh ? "相关战役" : "Related battle");
  const periodName = year > 280 ? (zh ? "西晋初年" : "Western Jin") : (zh ? "汉末三国" : "Three Kingdoms");
  const heading = current ? (zh ? campaignTitles[current.mode].title : current.name.en)
    : featured?.[locale] ?? chinaTitle;
  return <section className="period-focus" lang={zh ? "zh-CN" : "en"} aria-label={zh ? `${rangeLabel} 年中罗对照` : `China and Rome, ${rangeLabel} CE`}>
    <div className="atlas-topic-head">
      <div className="atlas-topic-name">{periodName}<small>{zh ? `公元 ${rangeLabel} 年` : `${rangeLabel} CE`}</small></div>
      <LastBattle locale={locale} onResume={onJourney} />
      <div className="atlas-map-links">
        <button type="button" aria-label={china} onClick={() => onOpen("china", year)}><MapIcon />{zh ? "中国地图" : "China"}</button>
        <button type="button" aria-label={rome} onClick={() => onOpen("rome", year)}><Landmark />{zh ? "同期罗马" : "Rome"}</button>
      </div>
    </div>
    <div className="atlas-panorama" data-battle={current?.mode}>
      <section className="period-focus-entry china">
        <div className="atlas-era">
          {zh ? `公元 ${year} 年` : `${year} CE`}
          {current && (zh ? ` · ${connection} · 共 ${battleActs[current.mode]} 幕` : ` · ${connection} · ${battleActs[current.mode]} acts`)}
        </div>
        <h2>{heading}{zh && <span aria-hidden="true">{current ? "推演" : "舆图"}</span>}</h2>
        <p>{current?.question[locale] ?? storyLeads[year]?.[locale] ?? chinaSummary}</p>
        {current && <div className="atlas-seats"><Users size={16} aria-hidden="true" />
          {current.seats.map(person => person[locale]).join(zh ? "、" : ", ")}
        </div>}
        <div className="atlas-entrances">
          {current
            ? <button type="button" className="atlas-primary" onClick={() => onJourney(current.mode)}>
                <Swords />{resume ?? (zh ? "进入推演" : "Play battle")}
              </button>
            : <button type="button" className="atlas-primary" onClick={() => onOpen("china", year)}>
                <MapIcon />{zh ? `看 ${year} 年地图` : `Map of ${year} CE`}
              </button>}
          {year === hanzhongEntrance.end && <button type="button" onClick={() => onJourney("hanzhong")}>
            <Route />{zh ? "同年 · 汉中之战" : "Also in 219 · Hanzhong"}
          </button>}
          {featured && <button type="button" onClick={() => onOpenReading(featured.link)}><BookOpen />{bookLabel}</button>}
        </div>
      </section>
    </div>
    <div className="atlas-rail-band">
      <YearRail year={year} locale={locale} onSelect={onYearChange} />
    </div>
    <div className="atlas-play">
      <section aria-labelledby="battle-list-title">
        <div className="atlas-section-title"><h2 id="battle-list-title"><Swords />{zh ? "战役推演" : "Battles"}</h2>
          <span>{zh ? "换位思考，亲自下令" : "Weigh the choices and give orders"}</span>
        </div>
        <div className="atlas-battles">
          {topicCampaigns.map(battle => {
            const { mode } = battle;
            const { icon: Icon, title, theme, en } = campaignTitles[mode];
            const label = resumeLabel(mode, zh);
            return <button key={mode} type="button" className="atlas-battle-entry"
              aria-current={current === battle || undefined} aria-label={battle.title[locale]}
              aria-describedby={mode + "-hint"} onClick={() => onJourney(mode)}>
              <Icon size={23} aria-hidden="true" />
              <span>
                <strong className="battle-title">{zh ? title : battle.name.en}</strong>
                {label && <time>{battle.year}{zh ? " 年" : " CE"}</time>}
                <small id={mode + "-hint"}>{label ?? (zh ? theme : en)}</small>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>;
          })}
        </div>
      </section>
      <section aria-labelledby="walk-list-title">
        <div className="atlas-section-title"><h2 id="walk-list-title"><Route />{zh ? "人物行迹" : "Journeys"}</h2>
          <span>{zh ? "跟随人物，逐站探索" : "Follow a life across the map"}</span>
        </div>
        <div className="atlas-walks">
          {mainRoutes.map(mode => {
            const { name, years } = journeys[mode];
            const [from, to, english] = walkRoutes[mode];
            return <button key={mode} type="button" onClick={() => onJourney(mode)} aria-label={zh ? name + "行迹" : english}>
              <strong>{zh ? name : english}</strong>
              <span>{zh ? `${from} 至 ${to}` : `${years.length} stops`}<small>{years[0]}–{years.at(-1)}{zh ? " 年" : " CE"}</small></span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>;
          })}
        </div>
      </section>
    </div>

    {readings.length > 0 && <section className="atlas-stories">
      <div className="atlas-section-title">
        <h2><ScrollText />{zh ? "地图故事" : "Stories on the map"}</h2>
        {readings.some(item => !item.image) && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {zh ? (expanded ? "收起" : "全部故事") : (expanded ? "Show less" : "All stories")}<ChevronDown size={16} />
        </button>}
      </div>
      <div className="atlas-covers">
        {readings.filter(item => item.image).map(item => <button type="button" key={item.block}
          className={`atlas-cover ${item.image}`} onClick={() => onOpenReading(item.link)}>
          <span className="atlas-cover-year"><BookOpen size={15} />{zh ? `阅读 · ${item.year} 年` : `Read · ${item.year} CE`}</span>
          <strong>{item[locale]}</strong><ArrowUpRight size={19} />
        </button>)}
      </div>
      {expanded && <div className="atlas-more-stories">
        {readings.filter(item => !item.image).map(item => <button type="button" key={item.block} onClick={() => onOpenReading(item.link)}>
          <span>{item.year} {zh ? "年" : "CE"}</span>{item[locale]}<ArrowRight size={16} />
        </button>)}
      </div>}
    </section>}

    <section className="atlas-parallel">
      <div className="atlas-section-title">
        <h2><Globe2 />{zh ? `${year} 年的中国和罗马` : `China and Rome in ${year} CE`}</h2>
        <button type="button" onClick={() => onBrowseAll(year)}>{zh ? "全部时期" : "All periods"}<ArrowRight size={16} /></button>
      </div>
      <div className="atlas-parallel-body">
        <div className="period-focus-map">
          {geography}
          {outlines && <AtlasOutlines geometry={outlines} label={zh ? "点选中罗轮廓" : "Explore China and Rome"}
            destinations={[
              { id: "china", label: zh ? `进入 ${year} 年中国地图` : `Open map of China in ${year}`, open: () => onOpen("china", year) },
              { id: "rome", label: zh ? `进入 ${year} 年罗马地图` : `Open map of Rome in ${year}`, open: () => onOpen("rome", year) },
            ]} />}
          <button type="button" className="period-focus-pin" style={anchors.china} onClick={() => onOpen("china", year)}>{zh ? "洛阳" : "Luoyang"}</button>
          <button type="button" className="period-focus-pin" style={anchors.rome} onClick={() => onOpen("rome", year)}>{zh ? "罗马城" : "Rome"}</button>
        </div>
        <div className="atlas-regions">
          <h3><button type="button" onClick={() => onOpen("china", year)}>{chinaTitle}<ArrowUpRight /></button></h3>
          <p>{chinaSummary}</p>
          <h3><button type="button" onClick={() => onOpen("rome", year)}>{romeTitle}<ArrowUpRight /></button></h3>
          <p>{romeSummary}</p>
          <details><summary>{zh ? "四帝共治在什么时候？" : "When did the Tetrarchy begin?"}</summary>
            <p>{zh ? "戴克里先于 284 年即位。286 年马克西米安成为另一位正帝，293 年两人各有一位副帝，四帝共治由此开始，距晋灭吴已有 13 年。" : "Diocletian came to power in 284. Maximian became co-emperor in 286. In 293 two junior emperors joined them, beginning the Tetrarchy thirteen years after Jin conquered Wu."}</p>
            <a href="https://www.metmuseum.org/essays/the-roman-empire-27-b-c-393-a-d" target="_blank" rel="noreferrer">{zh ? "大都会艺术博物馆 · 罗马帝国史" : "The Met · The Roman Empire"}</a>
            <a href="https://penelope.uchicago.edu/encyclopaedia_romana/britannia/ruins/tetrarchy.html" target="_blank" rel="noreferrer">{zh ? "罗马百科 · 四帝共治" : "Encyclopaedia Romana · Tetrarchy"}</a>
          </details>
        </div>
      </div>
    </section>
  </section>;
}
