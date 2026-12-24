import type { Card, Figure, Tie } from "./council.ts";
import type { ShuSource } from "./shuSources.ts";
import type { NeedingEntry, Weighing } from "./weighing.ts";

// 灭蜀之战 is told from the seats of the people who decided. Every seat is plain
// data, drawn by one film component in ShuFilm.tsx.
export type ShuParty = "wei" | "shu";
export const shuParties = {
  wei: { name: "魏", color: "#ff896a" },
  shu: { name: "蜀", color: "#ffcf60" },
} as const;

/** One line of a scene. A plain string is a paragraph of narration. */
export type Line = string
  | { say: string }
  | { letter: ShuSource; by: string }
  | { points: string[] }
  | { note: string }
  | { hush: string }
  | { cite: ShuSource[]; title: string; note?: string }
  | { voices: true };
/** `open` labels the button that brings this step in. The first step needs none. */
export type Step = { open?: string; lines: Line[] };
export type Shot = { name: string; title: string; steps: Step[]; next: string };
type Camera = [lon: number, lat: number, width: number];

export type Person = string;
export type Seat = {
  act: number; party: ShuParty; name: string; title: string; where: string; dateline: string;
  opening: string[];
  /** An earlier order, taken up again. One text for each of its options. */
  memory?: { of: string; texts: string[] };
  /** 来件, 听议, 掂量. The order is the fourth shot. */
  shots: [Shot, Shot, Shot];
  order: { title: string; lead: string };
  id: string; question: string;
  options: { label: string; reason: string }[];
  chosen: number; historical: string; speaker: string; source: ShuSource;
  voices: Card<ShuSource>[];
  /** Matter keys are "a" and "b" in every seat. */
  weighing: Weighing<"a" | "b", ShuSource>;
  /** Shown beside the forecast in the review. */
  record: string;
  lead?: string;
  freeze: string[][];
  file: NeedingEntry<"a" | "b", ShuSource>[];
  self: Person; people: Record<Person, Figure>; ties: Tie<Person, ShuSource>[];
  start: Camera; frames: Camera[];
};
export const REVEALED = 4;

const me = (name: string): Figure => ({ name, role: "你", x: 50, y: 47, from: 0 });
/** Places on the diagram, clockwise from the top left. The reader sits in the middle. */
const spots = [[15, 9], [50, 9], [85, 9], [85, 47], [72, 88], [28, 88], [15, 47]];
export function cast(self: Person, name: string, others: [Person, string, string, number?][]): Record<Person, Figure> {
  return Object.fromEntries([[self, me(name)], ...others.map(([id, full, role, from = 0], i) =>
    [id, { name: full, role, x: spots[i][0], y: spots[i][1], from }] as const)]);
}
