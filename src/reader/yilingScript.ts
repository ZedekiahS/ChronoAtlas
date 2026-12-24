import type { Card, Figure, Tie } from "./council.ts";
import type { NeedingEntry, Weighing } from "./weighing.ts";
import type { YilingSource } from "./yilingSources.ts";

// The shape of a seat in 夷陵之战. Every film has four shots, and all of its text is data,
// so that the tests can read whatever a player may open before an order.
export type Quoted = { title: string; ids: YilingSource[]; note?: string };
/** One step of a shot. The reader opens the steps one by one. */
export type Step = { text: string[]; speech?: string; voices?: string[]; quotes?: Quoted; note?: string; hush?: string };
export type Camera = [number, number, number];
export type Seat = {
  side: "liu" | "sun"; name: string; self: string; title: string; dateline: string;
  shots: readonly { name: string; title: string }[];
  /** Black screen text, then the document the film opens with. */
  opening: { lines: [string, string, string]; document: { id: YilingSource; who: string }; text: string[]; quotes: Quoted };
  steps: Step[];
  voices: Card<YilingSource>[];
  doubts: { text: string; points: string[] };
  weighing: Weighing<string, YilingSource>;
  /** Shown once a matter has been looked into, before the forecast. */
  lead?: string;
  summons: string;
  freeze: [string, string][];
  order: { id: string; question: string; options: readonly { label: string; reason: string }[]; historical: string; speaker: string; source: YilingSource };
  labels: { next: [string, string, string]; steps: string[]; weigh: string };
  files: NeedingEntry<string, YilingSource>[];
  people: Record<string, Figure>;
  ties: Tie<string, YilingSource>[];
  start: Camera; frames: Camera[];
};
/** A passage of the reveal. With `fold` it waits behind a heading. */
export type Passage = { title?: string; fold?: string; text: string[]; ids?: YilingSource[] };
export type Act = {
  year: number; time: string; title: string; place: string;
  seats: readonly Seat[];
  reveal: Passage[];
  effects: Record<"liu" | "sun", string>;
};
