import type { BattleSide } from "./liuBeiItinerary.ts";
import type { Card, Figure, Tie } from "./council.ts";
import type { NeedingEntry, Weighing } from "./weighing.ts";
import type { JingzhouSource as Id } from "./jingzhouSources.ts";

// 襄樊与荆州，219 年。Six acts and ten seats, all told as data.
// JingzhouCouncil.tsx draws every one of them in the same four shots.
export const REVEALED = 4;
export type SeatId = "seal" | "fan" | "capital" | "rear" | "alliance" | "secret" | "arrow" | "gate" | "hat" | "chase";
export type Camera = [lon: number, lat: number, width: number];
export type Passage = { title: string; text: string[]; ids: Id[] };
export type Step = {
  text: string[];
  speech?: string;
  hush?: string;
  quotes?: { title: string; ids: Id[]; note?: string };
};
export type Seat = {
  act: number; side: BattleSide; name: string; title: string; dateline: string;
  /** The order that has to be given first, since this seat opens on its result. */
  after?: SeatId;
  shots: readonly [Shot, Shot, Shot, Shot];
  /** Three lines on the dark screen while the camera moves. */
  caption: readonly string[];
  opening: { text: string[]; letter: Id; from: string; quotes?: Step["quotes"]; then: string[] };
  /** The steps of the second shot. A voice enters at the step its `beat` names. */
  steps: Step[];
  voices: Card<Id>[];
  weigh: { text: string; points: string[]; note: string };
  weighing: Weighing<string, Id>;
  /** Buttons between the shots, then between the steps of the second one. */
  next: readonly [string, string, string];
  paces: string[];
  decide: string;
  question: string;
  options: readonly { label: string; reason: string }[];
  /** The option closest to the record, which is told in full by `historical`. */
  kept: 0 | 1;
  historical: string;
  cite: Id;
  /** What the review of the campaign sets beside the forecast. */
  later: string;
  /** The act at whose reveal each forecast is answered, and the two answers. */
  echo: { act: number; lines: readonly [string, string] };
  files: NeedingEntry<string, Id>[];
  self: string;
  people: Record<string, Figure>;
  ties: Tie<string, Id>[];
  start: Camera; frames: readonly [Camera, Camera, Camera, Camera];
};
type Shot = { name: string; title: string };
