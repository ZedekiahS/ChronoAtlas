import { useEffect, useEffectEvent } from "react";
import { citation, type Reference } from "./liuBei208";
import type { MapJourney } from "./liuBeiItinerary";
import { normalizeMapView } from "./navigation";

export type JourneyProps = {
  cursor: MapJourney;
  onTravel: (cursor: MapJourney) => void;
  layer: SVGGElement | null;
  panel: HTMLElement | null;
  inspecting: boolean;
  project: (lon: number, lat: number) => [number, number];
  onView: (view: string) => void;
  onResume: () => void;
  onExit: () => void;
  /** Leaves a battle that has been played to its end, for the year in which it ended. */
  onFinish: () => void;
};

export function Evidence({ refs, pack = false }: { refs: Reference[]; pack?: boolean }) {
  return refs.map((ref, i) => {
    const source = citation(ref, pack);
    return <figure key={i}>
      {ref.excerpt && <blockquote>{ref.excerpt}</blockquote>}
      <figcaption><a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
        {ref.locator && !source.name.includes(ref.locator) && <span>{ref.locator}</span>}
      </figcaption>
    </figure>;
  });
}

// Only the SVG moves during a flight. As in mapPan, commit a single view to
// React and the URL, and yield ownership if another control changes the view.
export function fly(svg: SVGSVGElement, to: number[], commit: JourneyProps["onView"], duration = 680) {
  const initial = svg.getAttribute("viewBox")!;
  const from = initial.split(" ").map(Number);
  const target = normalizeMapView(to.join(" "));
  if (target === initial) return;
  if (duration === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches || from[2] > 22 ||
      Math.hypot(to[0] - from[0], to[1] - from[1]) > to[2] * 2) {
    commit(target);
    return;
  }
  let painted = initial;
  let frame: number;
  const start = performance.now();
  const controls = svg.parentElement!;
  function stop() {
    cancelAnimationFrame(frame);
    controls.removeEventListener("pointerdown", interrupt, true);
    controls.removeEventListener("wheel", interrupt, true);
    controls.removeEventListener("keydown", interrupt, true);
  }
  function interrupt() {
    stop();
    if (svg.getAttribute("viewBox") === painted) commit(normalizeMapView(painted));
  }
  function draw(now: number) {
    if (svg.getAttribute("viewBox") !== painted) return stop();
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const ease = t * t * (3 - 2 * t);
    painted = t === 1 ? target : from.map((v, i) => v + (to[i] - v) * ease).join(" ");
    svg.setAttribute("viewBox", painted);
    if (t < 1) frame = requestAnimationFrame(draw);
    else { stop(); commit(target); }
  }
  controls.addEventListener("pointerdown", interrupt, true);
  controls.addEventListener("wheel", interrupt, true);
  controls.addEventListener("keydown", interrupt, true);
  frame = requestAnimationFrame(draw);
  return () => {
    stop();
    if (painted !== target && svg.getAttribute("viewBox") === painted) svg.setAttribute("viewBox", initial);
  };
}

export function useJourneyClock({ inspecting, layer, panel }: JourneyProps, playing: boolean, step: string | number,
  pause: () => void, advance: () => void, intervalMs = 8000) {
  const tick = useEffectEvent(advance);
  useEffect(() => {
    if (!playing) return;
    if (inspecting || !layer || !panel) { pause(); return; }
    const map = layer.ownerSVGElement!.parentElement!;
    const timer = window.setTimeout(() => tick(), intervalMs);
    const hide = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", hide);
    map.addEventListener("pointerdown", pause, true);
    map.addEventListener("wheel", pause, true);
    map.addEventListener("keydown", pause, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hide);
      map.removeEventListener("pointerdown", pause, true);
      map.removeEventListener("wheel", pause, true);
      map.removeEventListener("keydown", pause, true);
    };
  }, [playing, step, inspecting, panel, layer, pause, intervalMs]);
}
