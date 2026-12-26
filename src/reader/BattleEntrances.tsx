import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Bookmark, Flag, MapPinned, RotateCcw } from "lucide-react";
import { battleEntrances, entranceOf, type BattleEntrance } from "./battleSignposts";
import { latestBattleProgress, leftAt, resumeLabel, type BattleMode } from "./battleProgress";
import { battleActs } from "./liuBeiItinerary";
import "./battle-entrances.css";

type Locale = "zh" | "en";

export function LastBattle({ locale, onResume }: { locale: Locale; onResume: (mode: BattleMode) => void }) {
  const latest = latestBattleProgress();
  if (!latest) return null;
  const zh = locale === "zh";
  const { mode, cursor, reviewing } = latest;
  const act = cursor.index + 1;
  return <button className="last-battle" type="button" onClick={() => onResume(mode)}>
    <Bookmark size={16} aria-hidden="true" />
    {zh ? "上次推演" : "Last played"}
    <strong>{entranceOf(mode).name[locale]}</strong>
    <span>{reviewing ? (zh ? "回到复盘" : "Review") : zh
      ? `继续第 ${act} 幕 / 共 ${battleActs[mode]} 幕` : `Resume act ${act} of ${battleActs[mode]}`}</span>
    <ArrowRight size={15} aria-hidden="true" />
  </button>;
}

/** The tick sits at the exact year. Its button gets its own space even when two years are close. */
export function BattleFlags({ year, locale, offset, range, onSelect }: {
  year: number; locale: Locale; range: { start: number; end: number };
  /** The distance from the left end of the rail, in percent. */
  offset: (year: number) => number;
  onSelect: (year: number) => void;
}) {
  const battles = battleEntrances.filter(battle => range.start <= battle.year && battle.year <= range.end);
  if (!battles.length) return null;
  return <div className="battle-flags" lang={locale} role="group" aria-label={locale === "zh" ? "可以推演的战役" : "Battles to play"}>
    {battles.map(battle => {
      const label = locale === "zh" ? `${battle.year} 年 · ${battle.name.zh}，可以推演` : `${battle.year} CE · ${battle.name.en}, playable`;
      return <button type="button" key={battle.mode} title={label} aria-label={label}
        aria-current={battle.from <= year && year <= battle.end || undefined} onClick={() => onSelect(battle.year)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 23V2" /><path d="M6 3h14l-4 5 4 5H6z" /></svg>
        <span>{battle.year}</span>
        <strong>{battle.name[locale]}</strong>
        <span className="battle-tick" aria-hidden="true" style={{ left: offset(battle.year) + "%" }} />
      </button>;
    })}
  </div>;
}

/** Offered beside the year map in the years of a battle. It asks a question and never tells the end. */
export function BattleCard({ battle, year, locale, onEnter, onLocate }: {
  battle: BattleEntrance; year: number; locale: Locale; onEnter: () => void; onLocate?: () => void;
}) {
  const zh = locale === "zh";
  const resume = resumeLabel(battle.mode, zh);
  return <section className="battle-card" aria-label={battle.title[locale]}>
    <small>{zh ? `${year} 年 · 这一年可以坐进去` : `${year} CE · Take a seat in this year`}</small>
    <h3>{battle.title[locale]}</h3>
    <p>{battle.question[locale]}</p>
    <ul aria-label={zh ? "可以坐的位子" : "Seats"}>{battle.seats.map(seat => <li key={seat.zh}>{seat[locale]}</li>)}</ul>
    <div>
      <button type="button" className="battle-enter" onClick={onEnter}>{resume ?? (zh ? "进入推演" : "Enter")}<ArrowRight /></button>
      {onLocate && <button type="button" onClick={onLocate}><MapPinned />{zh ? "在地图上看战场" : "Show the battlefield"}</button>}
    </div>
  </section>;
}

/** The same offer in one line, below a reading that already tells the story. */
export function BattleLine({ battle, locale, onEnter }: { battle: BattleEntrance; locale: Locale; onEnter: () => void }) {
  return <button type="button" className="battle-line" onClick={onEnter}>
    <Flag /><span>{battle.title[locale]}</span>
    {resumeLabel(battle.mode, locale === "zh") ?? (locale === "zh" ? "进入推演" : "Enter")}<ArrowRight />
  </button>;
}

/** Where a finished battle hands the reader back to the year map. */
export function BattleLanding({ battle, locale, onNext, onReview, onPlace }: {
  battle: BattleEntrance; locale: Locale; onNext: () => void; onReview: () => void; onPlace: (block: string) => void;
}) {
  const zh = locale === "zh";
  // 官渡 can also be watched to its end without a single order. Then there is no review to go back to.
  const played = leftAt(battle.mode)?.reviewing;
  const band = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!band.current) return;
    band.current.focus({ preventScroll: true });
    if (!window.matchMedia("(max-width: 720px)").matches) return;
    // On a phone the controls above would leave the map, with what changed hands, below the first screen.
    // The topic and full maps use different sticky year rails.
    const rail = document.querySelector<HTMLElement>(".atlas-map-rail, .map-timeline-dock");
    const covered = rail ? (parseFloat(getComputedStyle(rail).top) || 0) + rail.offsetHeight : 0;
    window.scrollBy(0, band.current.getBoundingClientRect().top - covered - 10);
  }, [battle]);
  return <section className="battle-landing" ref={band} tabIndex={-1} aria-label={zh ? battle.name.zh + "到此结束" : battle.name.en + " is over"}>
    <div>
      <h3>{zh ? battle.name.zh + (played ? "推演打完了" : "演完了") : `${battle.name.en} is over`}</h3>
      <p>{zh ? `现在是 ${battle.end} 年。` : `The year is ${battle.end}. `}{battle.closing[locale]}</p>
      {battle.changes.length > 0 && <p className="battle-changes">
        <span>{zh ? "地图上描金边的，是这一仗里换了手的地方。" : "Gold outlines mark what changed hands."}</span>
        {battle.changes.map(({ blocks, place, to }) => <button type="button" key={place.zh} onClick={() => onPlace(blocks[0])}>
          <b>{place[locale]}</b>{to[locale]}
        </button>)}
      </p>}
    </div>
    <div className="battle-landing-actions">
      <button type="button" className="battle-enter" onClick={onNext}>{zh ? `接着看 ${battle.end + 1} 年` : `Go on to ${battle.end + 1}`}<ArrowRight /></button>
      <button type="button" onClick={onReview}><RotateCcw />{played ? (zh ? "重看复盘" : "Review again") : resumeLabel(battle.mode, zh) ?? (zh ? "自己来下令" : "Play it yourself")}</button>
    </div>
  </section>;
}

export type MapBattle = { label: string; lon: number; lat: number; onEnter: () => void };
/** The mark on the battlefield. One unit of its drawing is one screen pixel at any zoom. */
export function BattleMark({ battle, project, unit, bounds: [left, top, width, height] }: {
  battle: MapBattle; project: (lon: number, lat: number) => [number, number]; unit: number; bounds: [number, number, number, number];
}): ReactNode {
  const [x, y] = project(battle.lon, battle.lat);
  // Fonts differ in width from one system to the next, so the sign is cut to the text as drawn.
  const [length, setLength] = useState(0);
  const measure = useCallback((text: SVGTextElement | null) => { if (text) setLength(text.getComputedTextLength()); }, [battle.label]);
  const wide = 46 + length;
  if (x < left || x > left + width || y < top || y > top + height) return null;
  // The sign stands clear of the towns around the field, and slides along to stay inside the picture.
  // On a phone it hangs below the field, away from the compass.
  const clear = width / unit < 480 ? -wide / 2 : 52;
  const right = Math.max((left - x) / unit + 8, Math.min(clear, (left + width - x) / unit - wide - 8));
  const down = y + 104 * unit < top + height ? 66 : -96;
  return <g className="map-battle" role="button" tabIndex={0} aria-label={battle.label} transform={`translate(${x} ${y}) scale(${unit})`}
    onClick={event => { event.stopPropagation(); battle.onEnter(); }}
    onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); battle.onEnter(); } }}>
    <circle className="field" r="17" /><circle className="ring" r="10" /><circle className="spot" r="4.5" />
    <path className="lead" d={`M0 0L${Math.max(right, Math.min(0, right + wide))} ${down > 0 ? down : down + 30}`} />
    <g transform={`translate(${right} ${down})`}>
      <rect width={wide} height="30" rx="4" />
      <path className="flag" d="M14 23V7M15 8h11l-3 3.5 3 3.5H15z" />
      <text ref={measure} x="34" y="20">{battle.label}</text>
    </g>
  </g>;
}
