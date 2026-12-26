import { useRef, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Globe2, Map as MapIcon, ScrollText, Swords } from "lucide-react";
import { focusPeriodForYear, type FocusRegion } from "./threeKingdomsPeriod";
import { getOverviewTimelineEra, tickToYear, yearToTick, type OverviewPeriod, type OverviewRegionTimeline, type OverviewRegionTimelineEra, type OverviewGlobalAnchor } from "./worldTimeline";
import AtlasOutlines, { type AtlasOutlinesData } from "./AtlasOutlines";
import { LastBattle } from "./BattleEntrances";
import { battleEntrances } from "./battleSignposts";
import type { BattleMode } from "./battleProgress";
import { mainRoutes } from "./liuBeiItinerary";
import "./world-overview.css";

type Props = {
  locale: "zh" | "en";
  status: "ready" | "loading" | "error";
  year: number;
  min: number;
  max: number;
  period: OverviewPeriod;
  periods: OverviewPeriod[];
  timelines: OverviewRegionTimeline[];
  anchors: OverviewGlobalAnchor[];
  timelineId: string;
  geography: ReactNode;
  outlines: AtlasOutlinesData;
  position: (timeline: OverviewRegionTimeline) => { left: string; top: string } | null;
  hasMap: (region: string, year: number) => boolean;
  onSelectYear: (year: number) => void;
  onSelectRegion: (id: string) => void;
  onSelectEra: (era: OverviewRegionTimelineEra) => void;
  onMap: (region: FocusRegion) => void;
  onTopic: () => void;
  onBattle: (mode: BattleMode) => void;
  onCompare: (timeline: OverviewRegionTimeline, era: OverviewRegionTimelineEra) => void;
};

function yearText(year: number, zh: boolean) {
  return year < 0 ? (zh ? "前 " + -year : -year + " BCE") : String(year);
}

function WorldYears({ locale, year, min, max, periods, onSelectYear }: Pick<Props, "locale" | "year" | "min" | "max" | "periods" | "onSelectYear">) {
  const zh = locale === "zh";
  const [draft, setDraft] = useState<string | null>(null);
  const start = yearToTick(min), end = yearToTick(max);
  const offset = (value: number) => 100 * (yearToTick(value) - start) / (end - start);
  const marks = [min];
  for (const { startYear } of periods) {
    if (offset(startYear) - offset(marks[marks.length - 1]) >= 12 && offset(startYear) <= 87) marks.push(startYear);
  }
  marks.push(max);
  const applyYear = () => {
    if (draft === null) return;
    const parsed = Number(draft);
    if (Number.isInteger(parsed) && parsed !== 0 && parsed >= min && parsed <= max) onSelectYear(parsed);
    setDraft(null);
  };
  return <section className="world-ruler" aria-label={zh ? "世界时间轴" : "World timeline"}>
    <div className="world-ruler-inner">
      <div className="atlas-rail-date">
        <button type="button" aria-label={zh ? "上一年" : "Previous year"} disabled={year <= min}
          onClick={() => onSelectYear(tickToYear(yearToTick(year) - 1))}><ChevronLeft /></button>
        <label>
          {zh && (year < 0 ? "公元前" : "公元")}
          <input aria-label={zh ? "输入年份，公元前用负数" : "Year, negative for BCE"} type="text"
            title={zh ? "输入年份，公元前用负数" : "Year, negative for BCE"}
            value={draft ?? Math.abs(year)} onChange={e => setDraft(e.target.value)}
            onFocus={e => { setDraft(String(year)); e.currentTarget.select(); }}
            onBlur={applyYear} onKeyDown={e => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") { setDraft(String(year)); e.currentTarget.select(); }
            }} />
          {zh ? "年" : year < 0 ? "BCE" : "CE"}
        </label>
        <button type="button" aria-label={zh ? "下一年" : "Next year"} disabled={year >= max}
          onClick={() => onSelectYear(tickToYear(yearToTick(year) + 1))}><ChevronRight /></button>
      </div>
      <div className="atlas-scrubber">
        <div className="atlas-ruler">
          <div className="atlas-ruler-progress" style={{ width: offset(year) + "%" }} />
          {marks.map(mark => <i key={mark} style={{ left: offset(mark) + "%" }} />)}
          <input type="range" aria-label={zh ? "选择总览年份" : "Select overview year"} aria-valuetext={yearText(year, zh)}
            min={start} max={end} value={yearToTick(year)} onChange={e => onSelectYear(tickToYear(Number(e.currentTarget.value)))} />
        </div>
        <div className="atlas-milestones">
          {marks.map(mark => <button type="button" key={mark} style={{ left: offset(mark) + "%" }}
            aria-pressed={year === mark} onClick={() => onSelectYear(mark)}><b>{yearText(mark, zh)}</b></button>)}
        </div>
      </div>
    </div>
  </section>;
}

export default function WorldOverview(props: Props) {
  const { locale, status, year, min, max, period, periods, timelines, anchors, timelineId, geography,
    position, hasMap, onSelectYear, onSelectRegion, onSelectEra, onMap, onTopic, onCompare } = props;
  const zh = locale === "zh";
  const details = useRef<HTMLElement>(null);
  const notes = useRef<HTMLElement>(null);
  const hero = useRef<HTMLElement>(null);
  const shortName = (t: OverviewRegionTimeline) => {
    if (t.id === "rome") return zh ? "地中海" : "Mediterranean";
    if (t.id === "china") return zh ? "中国" : "China";
    if (t.id === "central-asia") return zh ? "中亚" : "Central Asia";
    return t.label;
  };
  const regions = timelines.map(timeline => {
    const era = getOverviewTimelineEra(timeline, year);
    const phase = timeline.id === "china" || timeline.id === "rome" ? focusPeriodForYear(timeline.id, year)?.[locale] : undefined;
    return { timeline, era, phase, pin: position(timeline) };
  });
  const active = regions.find(r => r.timeline.id === timelineId) ?? regions[0];
  const ready = status === "ready" && periods.length > 0 && !!active;
  const mapRegion = ready && hasMap(active.timeline.id, year) && (active.timeline.id === "china" || active.timeline.id === "rome")
    ? active.timeline.id : null;
  const { outlines } = props;
  const inThreeKingdoms = mapRegion === "china" && year >= 184 && year <= 280;
  const battle = inThreeKingdoms ? battleEntrances.find(item => item.year === year) : undefined;
  const destinations = ready ? regions.flatMap(({ timeline, era, pin }) => {
    if (!era) return [];
    const id = timeline.id;
    const map = (id === "china" || id === "rome") && hasMap(id, year) ? id : null;
    const name = map === "rome" ? (zh ? "罗马" : "Rome") : shortName(timeline);
    const date = yearText(year, zh);
    const label = map
      ? (zh ? `进入 ${date} 年${name}地图` : `Open map of ${name} in ${date}`)
      : (zh ? `查看 ${date} 年${name} · ${era.title}` : `Explore ${name} in ${date} · ${era.title}`);
    const open = () => {
      onSelectRegion(id);
      if (map) return onMap(map);
      notes.current?.focus({ preventScroll: true });
      notes.current?.scrollIntoView({ block: "start" });
    };
    return [{ id, name, pin, label, open }];
  }) : [];
  const noRegion = zh ? "该地区在这一年暂无记录" : "No entry for this region in this year";
  const years = period.snapshotYears.filter(y => y >= min && y <= max);
  const range = (from: number, to: number) => yearText(from, zh) + "–" + yearText(to, zh) + (zh ? " 年" : "");
  const selectFromList = (id: string) => {
    onSelectRegion(id);
    hero.current?.scrollIntoView({ block: "start" });
  };

  return <div className="world-home" lang={zh ? "zh-CN" : "en"}>
    <section ref={hero} className="world-banner" aria-label={zh ? "世界历史总览" : "World history overview"}>
      <div className="world-banner-inner">
        <div className="world-intro">
          <div className="world-dates">{zh ? `公元${yearText(min, true)} 年至 ${max} 年` : range(min, max) + " CE"}</div>
          <h2>{zh ? "世界总览" : "World atlas"}</h2>
          {ready ? <>
            <div className="world-chapter">
              <span>{shortName(active.timeline)}</span>
              <strong>{active.era?.title ?? noRegion}{battle && (zh ? ` · ${year} 年${battle.name.zh}` : ` · ${battle.name.en}, ${year} CE`)}</strong>
            </div>
            <p>{battle?.question[locale] ?? active.phase?.[1] ?? active.era?.summary ?? period.title}</p>
            <div className="world-actions">
              {mapRegion && <button type="button" onClick={() => onMap(mapRegion)}>
                <MapIcon size={17} />{mapRegion === "china" ? (zh ? "进入中国地图" : "Map of China") : (zh ? "进入罗马地图" : "Map of Rome")}
              </button>}
              <button type="button" onClick={() => details.current?.scrollIntoView({ block: "start" })}>
                {zh ? "同年各地" : "Compare regions"}<ArrowRight size={16} />
              </button>
            </div>
            {inThreeKingdoms && <div className="world-play">
              <button type="button" onClick={onTopic}><Swords size={16} aria-hidden="true" />
                {zh ? `${battleEntrances.length} 场战役推演 · ${mainRoutes.length} 条人物行迹` : `${battleEntrances.length} battles · ${mainRoutes.length} journeys`}<ArrowRight size={15} />
              </button>
              <LastBattle locale={locale} onResume={props.onBattle} />
            </div>}
          </> : <p role="status">{status === "loading" ? (zh ? "正在读取世界时间轴…" : "Loading the world timeline…")
            : (zh ? "世界时间轴暂不可用，请刷新重试。" : "Timeline unavailable. Refresh to try again.")}</p>}
        </div>
        <div className="world-figure">
          <div className="world-plate">
            {geography}
            <AtlasOutlines geometry={outlines} destinations={destinations}
              label={zh ? "世界地图，选择地区" : "World map, choose a region"} />
            {destinations.map(({ id, pin, name, label, open }) => pin &&
              <button key={id} className="world-pin" type="button" style={pin} data-region={id}
                title={label} onClick={open}>{name}</button>)}
          </div>
          {destinations.length > 0 && <p className="world-map-hint">{zh
            ? "点选彩色轮廓进入各地 · 范围仅作导航"
            : "Select a colored outline to explore. Shapes are for navigation only."}</p>}
        </div>
      </div>
    </section>
    {ready && <WorldYears {...{ locale, year, min, max, periods, onSelectYear }} />}
    <div className="world-desk">
      {ready && <section className="world-timelines" ref={details} aria-label={zh ? "同年各地" : "Regions in this year"}>
        <div className="world-desk-title">
          <h2><Globe2 />{zh ? yearText(year, true) + " 年的世界" : "The world in " + yearText(year, false)}</h2>
          <label className="world-selector">
            <CalendarDays size={16} />{zh ? "选择时期" : "Choose period"}<ChevronDown size={14} />
            <select aria-label={zh ? "选择时期" : "Choose period"} value={active.era?.id ?? ""} onChange={e => {
              for (const timeline of timelines) {
                const era = timeline.eras.find(item => item.id === e.target.value);
                if (era) { selectFromList(timeline.id); onSelectEra(era); break; }
              }
            }}>
              <option disabled value="">{zh ? "选择时期" : "Choose period"}</option>
              {timelines.map(timeline => <optgroup label={timeline.label} key={timeline.id}>
                {timeline.eras.filter(era => era.endYear >= min && era.startYear <= max).map(era =>
                  <option key={era.id} value={era.id}>{era.title} · {range(era.startYear, era.endYear)}</option>)}
              </optgroup>)}
            </select>
          </label>
        </div>
        <div className="world-rows">
          {regions.map(({ timeline, era }) => <button type="button" key={timeline.id} aria-pressed={active.timeline.id === timeline.id}
            onClick={() => selectFromList(timeline.id)}>
            <span>{shortName(timeline)}</span>
            <strong>{era?.title ?? noRegion}</strong>
            <small>{era && range(era.startYear, era.endYear)}</small>
            <ArrowUpRight size={16} />
          </button>)}
        </div>
      </section>}
      <button className="world-topic" type="button" onClick={onTopic}>
        <span><ScrollText size={16} />{zh ? "精选专题" : "Featured"}</span>
        <strong>{zh ? "汉末三国" : "Three Kingdoms"}</strong>
        <span>{zh ? "进入专题" : "Explore"}<ArrowRight size={17} /></span>
      </button>
    </div>
    {ready && <section className="world-notes" ref={notes} tabIndex={-1} aria-label={zh ? "地区概览" : "Regional overview"}>
      <div className="world-note-head">
        <h2>{period.title}</h2>
        <small>{range(period.startYear, period.endYear)}</small>
      </div>
      {!!years.length && <div className="world-snapshots">
        {years.map(y => <button key={y} type="button" title={anchors.find(a => a.year === y)?.title}
          aria-pressed={year === y} onClick={() => onSelectYear(y)}>{yearText(y, zh)}</button>)}
      </div>}
      {active.era && <div className="world-annotation">
        <h3>{shortName(active.timeline)} · {active.era.title} · {range(active.era.startYear, active.era.endYear)}</h3>
        <p>{active.era.summary}</p>
        {active.era.formalStartYear !== undefined && active.era.formalEndYear !== undefined &&
          <p>{zh ? "政权起讫 " : "Political dates "}{range(active.era.formalStartYear, active.era.formalEndYear)}</p>}
        {active.era.sources?.length ? <p>{active.era.sources.join(" · ")}</p> : null}
        {(active.timeline.id === "china" || active.timeline.id === "rome") &&
          <button type="button" onClick={() => onCompare(active.timeline, active.era!)}>
            {zh ? "查看时期对照" : "Compare this period"}<ArrowRight size={16} />
          </button>}
      </div>}
      <p>{period.context.join(" · ")}</p>
      <button type="button" className="world-back" onClick={() => hero.current?.scrollIntoView({ block: "start" })}>
        <Globe2 size={16} />{zh ? "返回世界地图" : "Back to world map"}
      </button>
    </section>}
  </div>;
}
