import { useEffect, useId, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import "./painted-scene.css";

export type SceneSide = "liu" | "cao" | "sun" | "yuan";
type Point = readonly [number, number];
/** A clear picture laid over the ground. `box` is x, y, width, height on the painted sheet. */
export type Sheet = { src: string; box: readonly [number, number, number, number] };
export type SceneLabel = { at: Point; text: string; note?: string; side?: SceneSide };
export type SceneRoute = { d: string; text: string; at: Point; side?: SceneSide; dashed?: boolean };
export type Scene = {
  /** Shots of one painting share it, so the ground stays while the framing changes. */
  id: string;
  /** Says what kind of picture this is. Every scene is drawn without scale. */
  kind: string;
  title: string;
  description: string;
  ground: string;
  sheets?: Sheet[];
  labels: SceneLabel[];
  routes?: SceneRoute[];
  /** The point to keep in view, and how close to stand. */
  focus: Point;
  zoom?: number;
  light?: "dusk" | "night" | "dawn" | "rain";
  note?: string;
};

export const sceneSize = [1200, 760] as const;
const [W, H] = sceneSize;
const sideColors: Record<SceneSide, string> = { liu: "#a8741a", cao: "#a93822", sun: "#1f6f5e", yuan: "#5b3f8f" };
const percent = (part: number, whole: number) => part / whole * 100 + "%";
const alt = ({ title, description }: Scene) => title + "。" + description;

function Art({ scene }: { scene: Scene }) {
  return <>
    <img src={scene.ground} alt="" draggable={false} />
    {scene.sheets?.map(({ src, box: [x, y, w, h] }) => <img key={src} className="painted-sheet" src={src} alt="" draggable={false}
      style={{ left: percent(x, W), top: percent(y, H), width: percent(w, W), height: percent(h, H) }} />)}
    {scene.light && <i className="painted-light" data-light={scene.light} />}
  </>;
}

function Routes({ routes }: { routes: SceneRoute[] }) {
  const id = useId();
  return <svg className="painted-routes" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
    {routes.map(({ d, text, side, dashed }, i) => {
      const color = side ? sideColors[side] : "#3b2c1c";
      return <g key={text} data-action={text} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <marker id={id + i} refX="8" refY="7" markerWidth="17" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0 0 L16 7 L0 14 L4 7Z" fill={color} stroke="#fff6df" strokeWidth="1.4" />
        </marker>
        {/* A dashed line is a person or a letter on the way, a full one is an army. */}
        {dashed ? <>
          <path d={d} stroke="#fff6df" strokeWidth="7" opacity=".45" />
          <path d={d} stroke={color} strokeWidth="3.4" strokeDasharray="9 8" markerEnd={`url(#${id + i})`} />
        </> : <>
          <path d={d} stroke="#fff6df" strokeWidth="9" opacity=".8" pathLength={1} className="painted-draw" />
          <path d={d} stroke={color} strokeWidth="5" pathLength={1} className="painted-draw" markerEnd={`url(#${id + i})`} />
        </>}
      </g>;
    })}
  </svg>;
}

function Slip({ at: [x, y], text, note, side, kind }: SceneLabel & { kind?: "route" }) {
  // The width in characters keeps a slip inside the frame when the picture is cropped.
  const wide = Math.max(text.length, (note?.length ?? 0) * .84);
  return <span className="painted-slip" data-kind={kind} style={{
    "--x": x / W, "--y": y / H, "--wide": wide, "--side": side ? sideColors[side] : undefined,
  } as CSSProperties}><b>{text}</b>{note && <small>{note}</small>}</span>;
}

/** A painted close-up laid over the map. The reader can always go back to the map below. */
export default function PaintedScene({ scene, locate, base = "郡图" }: {
  scene: Scene;
  /** Counts the reader's calls for their place on the map. Each new one puts the picture away. */
  locate?: number;
  base?: string;
}) {
  const [shown, setShown] = useState(true);
  const [seen, setSeen] = useState(locate);
  useEffect(() => {
    if (locate === seen) return;
    setSeen(locate);
    setShown(false);
  }, [locate, seen]);
  const { kind, title, labels, routes = [], focus: [x, y], zoom = 1, note } = scene;
  return <div className="painted-scene" data-map={!shown || undefined}>
    {shown && <>
      <div className="painted-stage" role="img" aria-label={alt(scene)}
        style={{ "--fx": x / W, "--fy": y / H, "--zoom": zoom } as CSSProperties}>
        <div className="painted-ground" key={scene.id}>
          <Art scene={scene} />
          {routes.length > 0 && <Routes key={title} routes={routes} />}
        </div>
        {labels.map(label => <Slip key={label.text} {...label} />)}
        {routes.map(({ text, at, side }) => <Slip key={text} text={text} at={at} side={side} kind="route" />)}
      </div>
      <div className="painted-title"><strong>{title}</strong><small>{kind} 不按比例</small></div>
      {note && <p className="painted-note">{note}</p>}
    </>}
    <button type="button" onClick={() => setShown(!shown)}>{shown ? `查看${base}` : `展开${kind}`}</button>
  </div>;
}

/** Hangs the scene over the map that `layer` belongs to. */
export function SceneOverMap({ layer, ...picture }: { layer: SVGGElement } & Parameters<typeof PaintedScene>[0]) {
  const frame = layer.ownerSVGElement?.parentElement;
  return frame ? createPortal(<PaintedScene {...picture} />, frame) : null;
}

/** The same picture inside the story, for screens where the map has scrolled away. */
export function PaintedFigure({ scene }: { scene: Scene }) {
  return <figure className="painted-figure">
    <div role="img" aria-label={alt(scene)}><Art scene={scene} /></div>
    <figcaption>{scene.kind}，不按比例{scene.note && `。${scene.note}`}</figcaption>
  </figure>;
}
