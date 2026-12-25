import { useLayoutEffect, useRef, type RefObject } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw, X } from "lucide-react";
import { journeyTitle, journeyYear, type JourneyCursor, type MapJourney } from "./liuBeiItinerary";
import { fly, type JourneyProps } from "./journeyShared";
import { entranceOf } from "./battleSignposts";

export function useBattleFrame({ layer, inspecting, onView, project }: JourneyProps,
  [lon, lat, width]: [number, number, number], index: number, focus: number, duration?: number) {
  useLayoutEffect(() => {
    if (!layer?.ownerSVGElement || inspecting) return;
    const [x, y] = project(lon, lat);
    return fly(layer.ownerSVGElement, [x - width / 2, y - width * .4, width, width * .8], onView, duration);
  }, [layer, inspecting, onView, project, lon, lat, width, index, focus, duration]);
}

type Props = {
  bar: RefObject<HTMLDivElement | null>;
  cursor: Exclude<MapJourney, JourneyCursor>;
  /** Where the map is drawn on another year than the story. */
  year?: string;
  titles: string[];
  playing: boolean;
  modeAction?: React.ReactNode;
  waiting: boolean;
  ready: boolean;
  inspecting: boolean;
  onPlay: () => void;
  onGo: (index: number) => void;
  /** Offered once there is something to clear. */
  onRestart?: () => void;
  onResume: () => void;
  onExit: () => void;
  onReturn?: () => void;
  /** Given once the last act is told. Leaving then goes on to the year in which the battle ended. */
  onFinish?: () => void;
};

/** Closes the review of a whole battle. */
export function BackToYears({ mode, onFinish }: { mode: Props["cursor"]["mode"]; onFinish: () => void }) {
  return <button type="button" className="battle-next" onClick={onFinish}>回到年份地图 · {entranceOf(mode).end} 年<ArrowRight /></button>;
}

export default function BattleBar({ bar, cursor, titles, playing, waiting, ready, inspecting,
  onPlay, onGo, onRestart, onResume, onExit, onReturn, onFinish, modeAction, year }: Props) {
  const notice = useRef<HTMLDialogElement>(null);
  const name = journeyTitle(cursor);
  const last = cursor.index === titles.length - 1;
  return <div className="journey-bar battle-bar" ref={bar}>
    <div className="journey-row">
      <h2><span>{year ?? journeyYear(cursor)} 年</span>{name}</h2>
      <div className="journey-actions">
        {inspecting ? <button className="journey-primary" type="button" onClick={onResume}>返回战局</button>
          : modeAction ?? <button className="journey-primary" type="button" disabled={!ready || waiting}
              title={waiting ? "先作抉择或直接看史实" : "每幕八秒，遇到未作的抉择暂停"} onClick={onPlay}>
            {playing ? <Pause /> : <Play />}{last ? "回放本次" : playing ? "暂停" : "播放战局"}
          </button>}
        {onRestart && !inspecting && <button type="button" className="battle-restart" title="从头开始" aria-label="从头开始"
          aria-haspopup="dialog" onClick={() => notice.current?.showModal()}><RotateCcw /><span>从头开始</span></button>}
        <button type="button" onClick={() => { if (inspecting) onResume(); (onReturn ?? onFinish ?? onExit)(); }}>
          {onReturn ? <><ArrowLeft />返回行迹</> : onFinish ? <><ArrowLeft />回到年份地图</> : <><X />退出推演</>}
        </button>
      </div>
    </div>
    <nav aria-label={`${name.slice(0, -4)}${"四五六七"[titles.length - 4]}幕`} data-acts={titles.length}>{titles.map((title, i) =>
      <button type="button" key={i} aria-current={i === cursor.index ? "step" : undefined}
        className={i < cursor.index ? "passed" : ""} onClick={() => onGo(i)}>{title}</button>)}
    </nav>
    {onRestart && <dialog className="battle-notice" ref={notice} aria-labelledby="battle-restart-title" aria-describedby="battle-restart-text">
      <h3 id="battle-restart-title">从头开始这场推演？</h3>
      <p id="battle-restart-text">你下过的令、查问过的事和估计都会清掉，回到第一幕。</p>
      <form method="dialog">
        <button type="submit">继续推演</button>
        <button type="button" onClick={() => { notice.current?.close(); onRestart(); }}>从头开始</button>
      </form>
    </dialog>}
  </div>;
}
