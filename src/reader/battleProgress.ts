import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { battleActs, journeyQuery, journeyYear, readJourney, type JourneyCursor, type JourneyEntry, type MapJourney } from "./liuBeiItinerary.ts";
import type { Answers } from "./weighing.ts";
import type { GuanduAnswers } from "./guandu.ts";

// What a reader has done in a battle outlives a refresh, the Back button and a
// closed tab. It stays in this browser. The map page reads it before any
// narrative is loaded, so nothing here may import the battles themselves.
export type Battle = Exclude<MapJourney, JourneyCursor>;
export type BattleMode = Battle["mode"];
type Kept = Record<string, unknown>;

const KEY = "chronoatlas-battle-";
const records = new Map<JourneyEntry, Kept>();
const modes = Object.keys(battleActs) as BattleMode[];

function recordOf(mode: JourneyEntry): Kept {
  let record = records.get(mode);
  if (!record) {
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY + mode) ?? "{}");
      record = saved && typeof saved === "object" && !Array.isArray(saved) ? saved as Kept : {};
    } catch { record = {}; }
    records.set(mode, record);
  }
  return record;
}

function playOrder(mode: BattleMode) {
  const order = recordOf(mode).playOrder;
  return typeof order === "number" && Number.isSafeInteger(order) && order > 0 ? order : 0;
}

export function keep(mode: BattleMode, part: string, value: unknown) {
  const record = recordOf(mode);
  if (record[part] === value) return;
  record[part] = value;
  // Rank resumes, not opening animations. Store the order beside each save so
  // starting a battle over exposes the previous one without a separate index.
  if (["cursor", "answers", "notes", "reviewing"].includes(part) && leftAt(mode)) {
    record.playOrder = 1 + Math.max(...modes.map(playOrder));
  }
  // Without storage the record still lasts until the page is closed.
  try { window.localStorage.setItem(KEY + mode, JSON.stringify(record)); } catch { /* private mode */ }
}

/** State that a battle picks up again. `restore` fits an older record to this release. */
export function useKept<T>(mode: BattleMode, part: string, initial: T, restore?: (kept: T) => T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState(() => {
    const kept = recordOf(mode)[part] as T | undefined;
    return kept === undefined ? initial : restore ? restore(kept) : kept;
  });
  useEffect(() => keep(mode, part, value), [mode, part, value]);
  return [value, setValue];
}

export type Question = { id: string; options: readonly { label: string }[] };
/** An answer is kept as its label. One that a later release has reworded is asked again. */
export function stillOffered(questions: readonly Question[], answers: Answers): Answers {
  return Object.fromEntries(Object.entries(answers).filter(([id, label]) => questions.some(question =>
    question.id === id && (label === "skip" || question.options.some(option => option.label === label)))));
}
/** Answers that a walk brought along join the record, since the walk itself keeps nothing. */
export function useAnswers(mode: BattleMode, part: "answers" | "notes", questions: readonly Question[], brought: Answers = {}) {
  return useKept<Answers>(mode, part, stillOffered(questions, brought), kept => stillOffered(questions, { ...brought, ...kept }));
}

// pan: 0 holds the first frame, 1 moves, 2 has arrived, 3 is any later visit, 4 was skipped.
export type Staging = { shot: number; pan: 0 | 1 | 2 | 3 | 4; beats: number[] };
export const opening: Staging = { shot: 0, pan: 0, beats: [0, 0, 0, 0] };
export type Stagings<K extends string> = Record<K, Staging>;

/** An opening that was cut off starts again. One that had arrived is not repeated. */
export function resettled<K extends string>(unplayed: Stagings<K>, kept: Stagings<K>): Stagings<K> {
  const seats = Object.entries<Staging>(kept).map(([seat, staging]) =>
    [seat, { ...staging, pan: staging.pan < 2 ? 0 : 3 }]);
  return { ...unplayed, ...Object.fromEntries(seats) };
}
export function useStagings<K extends string>(mode: BattleMode, unplayed: Stagings<K>) {
  return useKept(mode, "stagings", unplayed, kept => resettled(unplayed, kept));
}

/** Remembers the act the reader went to. Back and Forward look around without moving this place. */
export function keepPlace(cursor: MapJourney) {
  if (!("side" in cursor)) return;
  const before = recordOf(cursor.mode).cursor as Battle | undefined;
  // The review of the whole battle belongs to its last act.
  if (before && before.index !== cursor.index) keep(cursor.mode, "reviewing", false);
  keep(cursor.mode, "cursor", cursor);
}
/** The place to take up again, or null when nothing has been answered in the battle yet. A walk keeps nothing. */
export function leftAt(mode: JourneyEntry): { cursor: Battle; reviewing: boolean } | null {
  const { answers, notes, reviewing, cursor: saved } = recordOf(mode);
  const cursor = saved as Battle | undefined;
  if (cursor?.mode !== mode || !Number.isInteger(cursor.index) || typeof cursor.side !== "string") return null;
  if (![answers, notes].some(part => part && typeof part === "object" && Object.keys(part).length)) return null;
  const year = journeyYear(cursor);
  const known = year ? readJourney(new URLSearchParams(journeyQuery(cursor)), { year }) : null;
  return known && "side" in known ? { cursor: known, reviewing: Boolean(reviewing) } : null;
}

/** A single older save is unambiguous. Multiple unranked saves stay on their own cards. */
export function latestBattleProgress() {
  let latest: { mode: BattleMode; cursor: Battle; reviewing: boolean } | null = null;
  let highest = -1;
  for (const mode of modes) {
    const place = leftAt(mode);
    if (!place) continue;
    const order = playOrder(mode);
    if (order < highest) continue;
    latest = order === highest ? null : { mode, ...place };
    highest = order;
  }
  return latest;
}
export function resumeLabel(mode: JourneyEntry, zh = true): string | null {
  const left = leftAt(mode);
  if (!left) return null;
  if (left.reviewing) return zh ? "回到复盘" : "Back to the review";
  return zh ? `接着第 ${left.cursor.index + 1} 幕` : `Continue from act ${left.cursor.index + 1}`;
}

/** The answers given in another battle, for a line that remembers them. */
export function answersIn(mode: "guandu"): GuanduAnswers;
export function answersIn(mode: Exclude<BattleMode, "guandu">): Answers;
export function answersIn(mode: BattleMode): Answers | GuanduAnswers {
  return (recordOf(mode).answers as Answers | GuanduAnswers | undefined) ?? {};
}
