import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, ExternalLink, MapPinned, UserRound } from "lucide-react";
import type releaseData from "../../data/reader-releases/red-cliffs-208-209.v1.json";
import { changeReading, RELEASE_ID } from "./navigation";
import type { Panel } from "./navigation";
import "./map-reading.css";
export type ReaderRelease = typeof releaseData;
type SourceRef = { sourceId: string; locator: string; excerpt?: string };
const factionColors: Record<string, string> = { "cao-cao-force": "#759cc8", "sun-quan-force": "#d98265" };
export function usePublishedRelease(enabled: boolean) {
  const [release, setRelease] = useState<ReaderRelease | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || release) return;
    const controller = new AbortController(); setError(false);
    fetch("/api/reader/releases/" + RELEASE_ID, { signal: controller.signal })
      .then(async response => {
        if (!response.ok || response.headers.get("x-content-release") !== RELEASE_ID) throw new Error("Unavailable release");
        const data = await response.json();
        if (data.releaseId !== RELEASE_ID || data.release?.id !== RELEASE_ID) throw new Error("Unexpected release");
        setRelease(data.release);
      }).catch(e => { if (e.name !== "AbortError") setError(true); });
    return () => controller.abort();
  }, [enabled, attempt, release]);
  return { release, error, retry: () => setAttempt(n => n + 1) };
}
export default function MapReadingPanel({ release, year, placeId, trail, onTrailChange }: {
  release: ReaderRelease; year: number; placeId: string; trail: Panel[]; onTrailChange: (trail: Panel[]) => void;
}) {
  const state = { year, place: placeId, trail: trail.length ? trail : [{ kind: "place" as const, id: placeId }], faction: "" };
  const current = state.trail[state.trail.length - 1];
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const element = useRef<HTMLDivElement>(null);
  const scrollPositions = useRef(new Map<string, number>());
  const key = year + ":" + JSON.stringify(state.trail);
  function navigate(next: Panel[]) {
    const scroll = element.current?.closest<HTMLElement>(".detail-panel");
    if (scroll) scrollPositions.current.set(key, scroll.scrollTop);
    onTrailChange(next);
  }
  const open = (kind: Panel["kind"], id: string) => navigate(changeReading(state.trail, { kind, id }));
  const selectPlace = (id: string) => open("place", id);
  useEffect(() => {
    const scroll = element.current?.closest<HTMLElement>(".detail-panel");
    if (scroll) scroll.scrollTop = scrollPositions.current.get(key) ?? 0;
    panelHeading.current?.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 760px)").matches) element.current?.scrollIntoView({ block: "start" });
  }, [key]);
  const control = release?.controls.find(c => c.year === state.year);
  const factionName = (id: string) => release?.factions.find(f => f.id === id)?.name ?? "";
  const sourceName = (id: string) => { const s = release?.sources.find(s => s.id === id); return s ? `《${s.title}》${s.locator}` : ""; };
  function refs(items: SourceRef[]) {
    return <ul className="reader-sources">{items.map((ref, i) => <li key={`${ref.sourceId}-${i}`}>
      <button onClick={() => open("source", ref.sourceId)}><BookOpen size={16} /><span>{sourceName(ref.sourceId)}<small>{ref.locator}</small></span><ChevronRight size={16} /></button>
    </li>)}</ul>;
  }
  function eventLinks(ids: string[]) {
    const events = release!.events.filter(e => ids.includes(e.id) && e.startYear <= state.year && e.endYear >= state.year);
    return <ul className="reader-event-list">{events.map(e => <li key={e.id}><button onClick={() => open("event", e.id)}><span><small>{e.startYear === e.endYear ? e.startYear : `${e.startYear}—${e.endYear}`} 年</small>{e.title}</span><ArrowRight size={18} /></button></li>)}</ul>;
  }
  function controlSection() {
    return control && <section className="reader-control"><h3>{control.timeLabel}</h3><p className="reader-faction-line"><span className="reader-dot" style={{ background: factionColors[control.factionId] }} />{factionName(control.factionId)} · 江陵驻守</p><p>{control.summary}</p><p className="reader-note">这是年内阶段的记载，不代表全年归属。</p>{refs(control.sourceRefs)}</section>;
  }
  function renderPanel() {
    if (current.kind === "place") {
      const place = release.places.find(p => p.id === current.id);
      if (place) return <><h2 ref={panelHeading} tabIndex={-1}>{place.name}<span>{place.kind === "city" ? "城邑" : "郡域"}</span></h2>
        <p className="reader-intro">{place.id === "nanjun" ? "赤壁战后，江陵的攻防仍在继续。沿着地点、人物与记载，了解南郡一带的局势。" : "赤壁战后的交战并未就此结束。江陵的驻守与易手，是理解南郡局势的一条线索。"}</p>
        <div className="reader-place-switch"><button onClick={() => selectPlace(place.id === "nanjun" ? "jiangling" : "nanjun")}><MapPinned size={16} />{place.id === "nanjun" ? "看江陵" : "回到南郡"}<ArrowRight size={16} /></button></div>
        {controlSection()}
        {place.id === "nanjun" && <p className="reader-note">南郡的具体控制范围尚待核实，势力图不作整郡控制着色。</p>}
        <section><h3>这一年的相关事件</h3>{eventLinks(place.eventIds)}</section>
        <section><h3>人物</h3><button className="reader-person-link" onClick={() => open("person", "zhou-yu")}><UserRound size={20} /><span>周瑜<small>沿生平看赤壁前后</small></span><ArrowRight size={18} /></button></section>
      </>;
    }
    if (current.kind === "event") {
      const event = release.events.find(e => e.id === current.id);
      if (event) return <><h2 ref={panelHeading} tabIndex={-1}>{event.title}</h2><p className="reader-date">{event.startYear} {event.endYear !== event.startYear ? `— ${event.endYear} ` : ""}年</p><p className="reader-intro">{event.summary}</p>
        {event.id === "china-208-red-cliffs" && <p className="reader-note">赤壁获胜不等于控制整个南郡。</p>}
        {event.id === "reading-jiangling-208-209" && <p className="reader-note">任南郡太守与驻守江陵，不能直接推定为对整郡的实际控制。</p>}
        <section><h3>事件前后</h3><nav className="reader-event-neighbors" aria-label="事件前后">{([["此前", event.previousId], ["此后", event.nextId]] as const).map(([label, id]) => { const next = release.events.find(e => e.id === id); return next ? <button key={label} onClick={() => open("event", next.id)}><small>{label}</small><span>{next.title}</span><ArrowRight size={16} /></button> : <p key={label} className="reader-note">{label === "此前" ? "从这件事开始阅读" : "后续事件尚未整理"}</p>; })}</nav></section>
        <section><h3>相关人物与地点</h3><div className="reader-inline-links">{event.personIds.map(id => <button key={id} onClick={() => open("person", id)}>周瑜生平<ArrowRight size={15} /></button>)}{event.placeIds.map(id => <button key={id} onClick={() => selectPlace(id)}>{release.places.find(p => p.id === id)?.name}<MapPinned size={15} /></button>)}</div></section>
        <section><h3>出处依据</h3>{refs(event.sourceRefs)}</section></>;
    }
    if (current.kind === "person") {
      const person = release.people.find(p => p.id === current.id);
      if (person) return <><h2 ref={panelHeading} tabIndex={-1}>{person.name}</h2><p className="reader-intro">生平要点</p><ol className="reader-life">{person.milestones.map(m => <li key={m.id} className={m.year === state.year ? "is-current" : ""}><div className="reader-life-year">{m.year} 年{m.year === state.year && <span>地图当前年份</span>}</div><h3>{m.title}</h3>{m.eventId && <button className="reader-text-link" onClick={() => open("event", m.eventId!)}>读这一事件<ArrowRight size={16} /></button>}{refs(m.sourceRefs)}</li>)}</ol></>;
    }
    if (current.kind === "source") {
      const source = release.sources.find(s => s.id === current.id);
      const previous = state.trail[state.trail.length - 2];
      let references: SourceRef[] = [];
      if (previous?.kind === "event") references = release.events.find(e => e.id === previous.id)?.sourceRefs ?? [];
      else if (previous?.kind === "person") references = release.people.find(p => p.id === previous.id)?.milestones.flatMap(m => m.sourceRefs) ?? [];
      else references = control?.sourceRefs ?? [];
      const relevant = references.filter(r => r.sourceId === current.id);
      if (source) return <><h2 ref={panelHeading} tabIndex={-1}>《{source.title}》</h2><p className="reader-intro">{source.locator}</p><section><h3>本次阅读所据</h3>{relevant.length ? relevant.map((r, i) => <div className="reader-citation" key={i}><p>{r.locator}</p>{r.excerpt && <blockquote>{r.excerpt}</blockquote>}</div>) : <p>{source.locator}</p>}</section>
        <section><h3>版本与阅读提示</h3><p>{source.edition}</p>{source.readingNote && <p className="reader-note">{source.readingNote}</p>}<a className="reader-original" href={source.url} target="_blank" rel="noopener noreferrer">阅读原文<ExternalLink size={16} /><small>新窗口打开</small></a></section></>;
    }
    if (current.kind === "faction") {
      const faction = release.factions.find(f => f.id === current.id);
      if (faction) return <><h2 ref={panelHeading} tabIndex={-1}>{faction.name}</h2><p className="reader-intro">{state.year} 年 · 江陵与南郡</p>{control?.factionId === faction.id ? <>{controlSection()}<button className="reader-text-link" onClick={() => selectPlace("jiangling")}>回到江陵<ArrowRight size={16} /></button></> : <p>这一年在此地尚无已整理的驻守记录。这不表示该势力不存在。</p>}<section><h3>势力范围</h3><p>南郡各处的控制范围尚待核实。当前仅标示有依据的江陵驻守，不据此填满整郡。</p></section></>;
    }
    return <><h2 ref={panelHeading} tabIndex={-1}>这条内容暂不可读</h2><p>可以返回南郡，继续阅读已经整理的记载。</p><button onClick={() => selectPlace(state.place)}>返回地图地点</button></>;
  }

  return <div className="map-reading-panel" ref={element}>
    <nav className="reader-panel-nav" aria-label="阅读位置">
      <button disabled={state.trail.length <= 1} onClick={() => navigate(state.trail.slice(0, -1))}><ArrowLeft size={16} />返回</button>
      <button onClick={() => { navigate([]); document.querySelector(".commandery-puzzle-svg")?.scrollIntoView({ block: "center" }); }}>{year} 年 · 南郡<MapPinned size={15} /></button>
    </nav><div className="reader-panel-body">{renderPanel()}</div>
  </div>;
}
