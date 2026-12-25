import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, DoorClosed, Flame, Globe2, Landmark, Mails, Map as MapIcon, Mountain, Route, Sailboat, ScrollText, Wheat } from "lucide-react";
import { readerLinkForBlock, type ReaderMapLink } from "./navigation.ts";
import { journeys, mainRoutes, type JourneyEntry } from "./liuBeiItinerary";
import { resumeLabel } from "./battleProgress";
import { BattleFlags } from "./BattleEntrances";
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

const storyLeads: Record<number, { zh: string; en: string }> = {
  199: { zh: "刘备夺取下邳，次年曹操东征。沿着下邳城的两次易手，追踪关羽的去向。", en: "Liu Bei took Xiapi. Follow Guan Yu through two changes of control as Cao Cao marched east the next year." },
  200: { zh: "曹操与袁绍在官渡相持。两军营垒相望，谁的粮道先撑不住？", en: "Cao Cao and Yuan Shao face each other at Guandu. Whose supply lines will hold out longer?" },
  208: { zh: "曹操率军南下，孙刘联军在赤壁迎战。沿长江上溯，看战局如何转向江陵。", en: "Cao Cao marched south to face Sun Quan and Liu Bei. Follow the fighting upriver from Red Cliffs to Jiangling." },
  214: { zh: "孙权攻克皖城。城池已经易手，为何不能把整个庐江郡都涂成孙氏的颜色？", en: "Sun Quan took Wancheng. Why is the capture of one city insufficient to assign all of Lujiang to him?" },
  219: { zh: "关羽在前线围攻樊城，后方的公安与江陵却相继易手。荆州的局势就此逆转。", en: "While Guan Yu besieged Fan, he lost Gong’an and Jiangling behind him. Control of Jing Province shifted." },
  222: { zh: "从秭归到猇亭，刘备沿江东进。夷陵一败，蜀军沿着怎样的路线退回鱼复？", en: "Liu Bei advanced along the Yangtze to Xiaoting. Trace the retreat to Yufu after the defeat at Yiling." },
  263: { zh: "钟会受阻于剑阁，邓艾却从阴平绕进蜀地。沿着两路魏军的行程，看成都如何失守。", en: "Zhong Hui stalled at Jiange. Deng Ai took a detour through Yinping. Follow the two armies to the fall of Chengdu." },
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
  return <section className="period-focus" lang={zh ? "zh-CN" : "en"} aria-label={zh ? `${rangeLabel} 年中罗对照` : `China and Rome, ${rangeLabel} CE`}>
    <div className="atlas-panorama">
      <section className="period-focus-entry china">
        <div className="atlas-era">{zh ? "公元 " + rangeLabel + " 年" : rangeLabel + " CE"}</div>
        <h2>{zh ? (year > 280 ? "西晋初年" : "汉末三国") : (year > 280 ? "Western Jin" : "Three Kingdoms")}{zh && <span aria-hidden="true">舆图</span>}</h2>
        <p>{storyLeads[year]?.[locale] ?? chinaSummary}</p>
        <div className="atlas-entrances">
          <button type="button" className="atlas-primary" onClick={() => onOpen("china", year)}><MapIcon />{china}</button>
          <button type="button" aria-label={rome} onClick={() => onOpen("rome", year)}><Landmark />{zh ? "同期罗马" : "Explore Rome"}</button>
        </div>
        <div className="atlas-battles" role="group" aria-label={zh ? "战役推演" : "Battle scenarios"}>
          <button type="button" className="atlas-battle-entry" onClick={() => onJourney("guandu")}
            aria-labelledby="guandu-title" aria-describedby="guandu-hint">
            <Wheat size={22} aria-hidden="true" />
            <span>
              <strong id="guandu-title">{zh ? "官渡 · 曹袁推演" : "Guandu"}</strong>
              <small id="guandu-hint">{resumeLabel("guandu", zh) ?? (zh ? "200 年 · 粮道之争" : "200 CE · Two sides")}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className="atlas-battle-entry" onClick={() => onJourney("red-cliffs")}
            aria-labelledby="red-cliffs-title" aria-describedby="red-cliffs-hint">
            <Sailboat size={22} aria-hidden="true" />
            <span>
              <strong id="red-cliffs-title">{zh ? "赤壁 · 三方推演" : "Red Cliffs"}</strong>
              <small id="red-cliffs-hint">{resumeLabel("red-cliffs", zh) ?? (zh ? "208 年 · 长江攻守" : "208 CE · Three sides")}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className="atlas-battle-entry" onClick={() => onJourney("jingzhou")}
            aria-labelledby="jingzhou-title" aria-describedby="jingzhou-hint">
            <Mails size={22} aria-hidden="true" />
            <span>
              <strong id="jingzhou-title">{zh ? "襄樊 · 三方推演" : "Fancheng"}</strong>
              <small id="jingzhou-hint">{resumeLabel("jingzhou", zh) ?? (zh ? "219 年 · 荆州之争" : "219 CE · Three sides")}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className="atlas-battle-entry" onClick={() => onJourney("yiling")}
            aria-labelledby="yiling-title" aria-describedby="yiling-hint">
            <Flame size={22} aria-hidden="true" />
            <span>
              <strong id="yiling-title">{zh ? "夷陵 · 吴蜀推演" : "Yiling"}</strong>
              <small id="yiling-hint">{resumeLabel("yiling", zh) ?? (zh ? "221—222 年 · 山中相持" : "221–222 CE · Two sides")}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className="atlas-battle-entry" onClick={() => onJourney("gaoping")}
            aria-labelledby="gaoping-title" aria-describedby="gaoping-hint">
            <DoorClosed size={22} aria-hidden="true" />
            <span>
              <strong id="gaoping-title">{zh ? "高平陵 · 两方推演" : "Gaoping Tombs"}</strong>
              <small id="gaoping-hint">{resumeLabel("gaoping", zh) ?? (zh ? "249 年 · 洛阳政变" : "249 CE · Two sides")}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className="atlas-battle-entry" onClick={() => onJourney("shu-fall")}
            aria-labelledby="shu-fall-title" aria-describedby="shu-fall-hint">
            <Mountain size={22} aria-hidden="true" />
            <span>
              <strong id="shu-fall-title">{zh ? "灭蜀之战 · 推演" : "Fall of Shu"}</strong>
              <small id="shu-fall-hint">{resumeLabel("shu-fall", zh) ?? (zh ? "263 年 · 剑阁与阴平" : "263 CE · Two sides")}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="atlas-featured">
          <div className="atlas-walks" role="group" aria-label={zh ? "人物行迹" : "Journeys"}>
            {mainRoutes.map(mode => <button type="button" key={mode} className="atlas-year-story" onClick={() => onJourney(mode)}
              title={zh ? { core: "涿郡到白帝城", "cao-cao": "己吾到洛阳", "sun-quan": "吴县到建业" }[mode]
                : journeys[mode].years[0] + "–" + journeys[mode].years.at(-1) + " CE"}>
              {mode === "core" && <Route size={16} />}
              {zh ? journeys[mode].name + "行迹" : { core: "Liu Bei", "cao-cao": "Cao Cao", "sun-quan": "Sun Quan" }[mode]}
            </button>)}
          </div>
          {featured && <button type="button" className="atlas-year-story" onClick={() => onOpenReading(featured.link)}>
            <BookOpen size={16} />{bookLabel}<ArrowRight size={15} />
          </button>}
        </div>
      </section>
    </div>
    <div className="atlas-rail-band">
      <YearRail year={year} locale={locale} onSelect={onYearChange} />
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
          <span className="atlas-cover-year">{zh ? `公元 ${item.year} 年` : `${item.year} CE`}</span>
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
