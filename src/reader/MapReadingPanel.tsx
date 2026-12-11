import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, ExternalLink, MapPinned, UserRound } from "lucide-react";
import type releaseData from "../../data/reader-releases/red-cliffs-208-209.v2.json";
import { factionForReaderId } from "./factions";
import { changeReading } from "./navigation";
import type { Panel, ReaderMapLink } from "./navigation";
import "./map-reading.css";
export type ReaderRelease = typeof releaseData;
type SourceRef = { sourceId: string; locator: string; excerpt?: string };
/** Small list of which blocks and years have published readings; loaded once with the map. */
export function useReaderMapLinks(enabled: boolean) {
  const [links, setLinks] = useState<ReaderMapLink[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || links) return;
    const controller = new AbortController();
    fetch("/api/reader/map-links", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unavailable map links");
        const data = await response.json();
        if (!Array.isArray(data.links)) throw new Error("Unexpected map links");
        setLinks(data.links);
      }).catch(e => { if (e.name !== "AbortError") window.setTimeout(() => setAttempt(n => n + 1), 5000); });
    return () => controller.abort();
  }, [enabled, attempt, links]);
  return links;
}

// Each release is fetched only when a reader opens a block that links to it, then kept.
const loadedReleases = new Map<string, ReaderRelease>();
export function usePublishedRelease(releaseId: string | null) {
  const [release, setRelease] = useState<ReaderRelease | null>(() => releaseId ? loadedReleases.get(releaseId) ?? null : null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!releaseId) { setRelease(null); return; }
    const cached = loadedReleases.get(releaseId);
    if (cached) { setRelease(cached); setError(false); return; }
    setRelease(null);
    const controller = new AbortController(); setError(false);
    fetch("/api/reader/releases/" + encodeURIComponent(releaseId), { signal: controller.signal })
      .then(async response => {
        if (!response.ok || response.headers.get("x-content-release") !== releaseId) throw new Error("Unavailable release");
        const data = await response.json();
        if (data.releaseId !== releaseId || data.release?.id !== releaseId) throw new Error("Unexpected release");
        loadedReleases.set(releaseId, data.release);
        setRelease(data.release);
      }).catch(e => { if (e.name !== "AbortError") setError(true); });
    return () => controller.abort();
  }, [releaseId, attempt]);
  return { release: release?.id === releaseId ? release : null, error, retry: () => setAttempt(n => n + 1) };
}
export default function MapReadingPanel({ release, year, placeId, trail, onTrailChange, onOpenReading, onReturnToMap, routeNavigation, yearChange }: {
  release: ReaderRelease; year: number; placeId: string; trail: Panel[]; onTrailChange: (trail: Panel[]) => void;
  onOpenReading: () => void;
  onReturnToMap: () => void;
  routeNavigation?: ReactNode;
  /** Change since last year for the map block; shown under the place name and its garrison records. */
  yearChange?: ReactNode;
}) {
  const panels = trail.length ? trail : [{ kind: "place" as const, id: placeId }];
  const current = panels[panels.length - 1];
  const mapPlace = release.places.find(place => place.id === placeId)!;
  const contextId = [...panels].reverse().find(panel => panel.kind === "place")?.id ?? placeId;
  const contextPlace = release.places.find(place => place.id === contextId) ?? mapPlace;
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const element = useRef<HTMLDivElement>(null);
  const scrollPositions = useRef(new Map<string, number>());
  const returningToMap = useRef(false);
  const key = JSON.stringify([release.id, placeId, year, trail]);
  function navigate(next: Panel[]) {
    const scroll = element.current?.closest<HTMLElement>(".detail-panel");
    if (scroll) scrollPositions.current.set(key, scroll.scrollTop);
    onTrailChange(next);
  }
  function open(kind: Panel["kind"], id: string, locator?: string) {
    if (kind === "event" || kind === "person" || kind === "source") onOpenReading();
    navigate(changeReading(panels, kind === "source" ? { kind, id, locator } : { kind, id }));
  }
  const selectPlace = (id: string) => open("place", id);
  function returnToMap() {
    if (trail.length) {
      returningToMap.current = true;
      navigate([]);
    }
    onReturnToMap();
  }
  useEffect(() => {
    // Clearing the reading trail also renders the root panel. Leave focus on the map.
    if (returningToMap.current) {
      returningToMap.current = false;
      return;
    }
    // Keep the playback button ready for a second Enter/Space as the year changes.
    if (document.activeElement?.closest(".map-playback")) return;
    const scroll = element.current?.closest<HTMLElement>(".detail-panel");
    if (scroll) scroll.scrollTop = scrollPositions.current.get(key) ?? 0;
    panelHeading.current?.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 760px)").matches) element.current?.scrollIntoView({ block: "start" });
  }, [key]);
  const factionName = (id: string) => release.factions.find(f => f.id === id)?.name ?? id;
  const placeName = (id: string) => release.places.find(place => place.id === id)!.name;
  const sourceName = (id: string) => { const s = release.sources.find(s => s.id === id); return s ? `《${s.title}》${s.locator}` : ""; };
  function phasesForPlace(id: string) {
    const children = release.places.filter(place => place.parentId === id);
    return release.controls.filter(c => c.placeId === id || children.some(place => place.id === c.placeId)).sort((a, b) => a.year - b.year);
  }
  function peopleById(ids: string[]) {
    return ids.flatMap(id => release.people.filter(person => person.id === id));
  }
  const localPhases = phasesForPlace(contextPlace.id);
  const currentPhases = localPhases.filter(phase => phase.year === year);
  const annualEvents = release.events.filter(event => event.startYear <= year && event.endYear >= year);
  const annualAppointments = release.appointments.filter(item => item.year === year);
  function refs(items: SourceRef[]) {
    return <ul className="reader-sources">{items.map((ref, i) => <li key={`${ref.sourceId}-${i}`}>
      <button onClick={() => open("source", ref.sourceId, ref.locator)}><BookOpen size={16} /><span>{sourceName(ref.sourceId)}<small>{ref.locator}</small></span><ChevronRight size={16} /></button>
    </li>)}</ul>;
  }
  function phaseList(phases: ReaderRelease["controls"]) {
    return <ol className="reader-life">{phases.map(phase => <li key={phase.id} className={phase.year === year ? "is-current" : ""}>
      <div className="reader-life-year">{phase.year} 年{phase.year === year && <span>地图当前年份</span>}</div>
      <p className="reader-faction-line"><span className="reader-dot" style={{ background: factionForReaderId(phase.factionId)?.color }} />
        {phase.year === year ? <button className="reader-text-link" onClick={() => open("faction", phase.factionId)}>{factionName(phase.factionId)}</button> : factionName(phase.factionId)}
        {" · "}{placeName(phase.placeId)} · {phase.timeLabel}</p>
      <p>{phase.summary}</p>
      <details><summary>查看 {phase.year} 年的出处</summary>{refs(phase.sourceRefs)}</details>
    </li>)}</ol>;
  }
  function renderPanel() {
    if (current.kind === "place") {
      const place = release.places.find(p => p.id === current.id);
      const parent = release.places.find(p => p.id === place?.parentId);
      const children = release.places.filter(child => child.parentId === current.id && (
        annualEvents.some(event => child.eventIds.includes(event.id))
        || currentPhases.some(phase => phase.placeId === child.id)
        || annualAppointments.some(item => item.placeId === child.id)
      ));
      if (place) {
        const events = annualEvents.filter(event => place.eventIds.includes(event.id));
        const appointments = annualAppointments.filter(item => item.placeId === place.id);
        const eventPeople = new Set(events.flatMap(e => e.personIds));
        const people = peopleById(place.personIds).filter(p => eventPeople.has(p.id)
          || p.milestones.some(m => m.year === year && m.eventId && place.eventIds.includes(m.eventId)));
        const otherPhases = localPhases.filter(phase => phase.year !== year);
        return <><h2 ref={panelHeading} tabIndex={-1}>{place.name}<span>{place.kind === "city" ? "城邑" : place.kind === "site" ? "地点" : "郡域"}</span></h2>
          <p className="reader-intro">{release.scope.description || release.title}</p>
          <div className="reader-place-switch">
            {parent && <button onClick={() => selectPlace(parent.id)}><MapPinned size={16} />回到{parent.name}<ArrowRight size={16} /></button>}
            {children.map(child => <button key={child.id} onClick={() => selectPlace(child.id)}><MapPinned size={16} />看{child.name}<ArrowRight size={16} /></button>)}
          </div>
          {localPhases.length > 0 && <section><h3>驻守记载</h3>
            {currentPhases.length > 0 ? phaseList(currentPhases) : <p>这一年在此地尚无已整理的驻守记录。</p>}
            {otherPhases.length > 0 && <details key={year}><summary>其他年份的驻守记载</summary>{phaseList(otherPhases)}</details>}
            <p className="reader-note">{release.map.timeNote}</p></section>}
          {current.id === placeId && yearChange}
          {place.kind === "commandery" && <p className="reader-note">{release.map.coverageNote}</p>}
          {appointments.length > 0 && <section><h3>这一年的任官记载</h3>{appointments.map(item => <div key={item.id}>
            <button className="reader-text-link" onClick={() => open("person", item.personId)}>{peopleById([item.personId])[0].name} · {item.title}<ArrowRight size={16} /></button>
            <p>{item.summary}</p>{refs(item.sourceRefs)}
          </div>)}</section>}
          {events.length > 0 && <section><h3>这一年的相关事件</h3><ul className="reader-event-list">{events.map(e => <li key={e.id}><button onClick={() => open("event", e.id)}><span><small>{e.startYear === e.endYear ? e.startYear : `${e.startYear}—${e.endYear}`} 年</small>{e.title}</span><ArrowRight size={18} /></button></li>)}</ul></section>}
          {people.length > 0 && <section><h3>{place.name}相关人物</h3>{people.map(person =>
            <button key={person.id} className="reader-person-link" onClick={() => open("person", person.id)}><UserRound size={20} /><span>{person.name}<small>{person.title}</small></span><ArrowRight size={18} /></button>
          )}</section>}
        </>;
      }
    }
    if (current.kind === "event") {
      const event = release.events.find(e => e.id === current.id);
      if (event) return <><h2 ref={panelHeading} tabIndex={-1}>{event.title}</h2><p className="reader-date">{event.startYear} {event.endYear !== event.startYear ? `— ${event.endYear} ` : ""}年</p><p className="reader-intro">{event.summary}</p>
        {event.placeIds.some(id => id === contextPlace.id) && <p className="reader-note">{release.map.coverageNote}</p>}
        <section><h3>事件前后</h3><nav className="reader-event-neighbors" aria-label="事件前后">{([["此前", event.previousId], ["此后", event.nextId]] as const).map(([label, id]) => { const next = release.events.find(e => e.id === id); return next ? <button key={label} onClick={() => open("event", next.id)}><small>{label}</small><span>{next.title}</span><ArrowRight size={16} /></button> : <p key={label} className="reader-note">{label === "此前" ? "从这件事开始阅读" : "后续事件尚未整理"}</p>; })}</nav></section>
        <section><h3>相关人物与地点</h3><div className="reader-inline-links">{peopleById(event.personIds).map(person => <button key={person.id} onClick={() => open("person", person.id)}>{person.name}<ArrowRight size={15} /></button>)}{event.placeIds.map(id => <button key={id} onClick={() => selectPlace(id)}>{release.places.find(p => p.id === id)?.name}<MapPinned size={15} /></button>)}</div></section>
        <section><h3>出处依据</h3>{refs(event.sourceRefs)}</section></>;
    }
    if (current.kind === "person") {
      const person = release.people.find(p => p.id === current.id);
      if (person) return <><h2 ref={panelHeading} tabIndex={-1}>{person.name}</h2><p className="reader-intro">{person.title}</p><ol className="reader-life">{person.milestones.map(m => <li key={m.id} className={m.year === year ? "is-current" : ""}><div className="reader-life-year">{m.year} 年{m.year === year && <span>地图当前年份</span>}</div><h3>{m.title}</h3>{m.eventId && <button className="reader-text-link" onClick={() => open("event", m.eventId!)}>读这一事件<ArrowRight size={16} /></button>}{refs(m.sourceRefs)}</li>)}</ol></>;
    }
    if (current.kind === "source") {
      const source = release.sources.find(s => s.id === current.id);
      const previous = panels[panels.length - 2];
      let references: SourceRef[] = [];
      if (previous?.kind === "event") references = release.events.find(e => e.id === previous.id)?.sourceRefs ?? [];
      else if (previous?.kind === "person") references = release.people.find(p => p.id === previous.id)?.milestones.flatMap(m => m.sourceRefs) ?? [];
      else if (previous?.kind === "faction") references = currentPhases.filter(c => c.factionId === previous.id).flatMap(c => c.sourceRefs);
      else references = [...localPhases.flatMap(c => c.sourceRefs), ...annualAppointments.filter(item => item.placeId === contextPlace.id).flatMap(item => item.sourceRefs)];
      const relevant = references.filter(r => r.sourceId === current.id && (!current.locator || r.locator === current.locator));
      if (source) return <><h2 ref={panelHeading} tabIndex={-1}>《{source.title}》</h2><p className="reader-intro">{source.locator}</p><section><h3>本次阅读所据</h3>{relevant.length ? relevant.map((r, i) => <div className="reader-citation" key={i}><p>{r.locator}</p>{r.excerpt && <blockquote>{r.excerpt}</blockquote>}</div>) : <p>{source.locator}</p>}</section>
        <section><h3>版本与阅读提示</h3><p>{source.edition}</p>{source.readingNote && <p className="reader-note">{source.readingNote}</p>}<a className="reader-original" href={source.url} target="_blank" rel="noopener noreferrer">阅读原文<ExternalLink size={16} /><small>新窗口打开</small></a></section></>;
    }
    if (current.kind === "faction") {
      const faction = release.factions.find(f => f.id === current.id);
      const phases = currentPhases.filter(phase => phase.factionId === faction?.id);
      if (faction) return <><h2 ref={panelHeading} tabIndex={-1}>{faction.name}</h2><p className="reader-intro">{year} 年 · {contextPlace.name}</p>
        {phases.length ? phases.map(phase => <section key={phase.id} className="reader-control">
          <h3>{placeName(phase.placeId)} · {phase.timeLabel}</h3><p>{phase.summary}</p>{refs(phase.sourceRefs)}
          <button className="reader-text-link" onClick={() => selectPlace(phase.placeId)}>看{placeName(phase.placeId)}<ArrowRight size={16} /></button>
        </section>) : <p>这一年在此地尚无已整理的驻守记录。</p>}
        <section><h3>势力范围</h3><p>{release.map.coverageNote}</p></section></>;
    }
    return <><h2 ref={panelHeading} tabIndex={-1}>这条内容暂不可读</h2><button onClick={() => navigate([])}>返回{mapPlace.name}</button></>;
  }

  return <div className="map-reading-panel" ref={element}>
    <nav className="reader-panel-nav" aria-label="阅读位置">
      <button disabled={panels.length <= 1} onClick={() => navigate(panels.slice(0, -1))}><ArrowLeft size={16} />返回</button>
      <button type="button" onClick={returnToMap}>回到地图 · {year} 年 · {mapPlace.name}<MapPinned size={15} /></button>
    </nav><div className="reader-panel-body">{renderPanel()}{routeNavigation}</div>
  </div>;
}
