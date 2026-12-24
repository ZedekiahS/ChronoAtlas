// What the staged councils of the Red Cliffs campaign share. Each council
// keeps its own cast, sources and rules in its own module.
export type Citation = { work: string; layer: string; excerpt: string; url: string; passageId: string };
export type Sources<S extends string> = Record<S, Citation>;

export type Grade = "足" | "紧" | "告急" | "将尽" | "未详";
export const grades: Grade[] = ["足", "紧", "告急", "将尽"];
export const tabs = ["军情", "军需", "人物", "文书"] as const;
export type Tab = typeof tabs[number];

/** `from` is the first shot in which the decision maker could know the entry. */
export type Entry<S extends string> = {
  tab: Exclude<Tab, "人物">; label: string; text: string; from: number; until?: number;
  source?: S; grade?: Grade;
};
export type Figure = { name: string; role: string; x: number; y: number; from: number };
export type Tie<P extends string, S extends string> = {
  pair: readonly [P, P]; label: string; text: string; source: S; from: number;
};
/** One adviser's card. A beat is one step of a shot, opened by the reader. */
export type Card<S extends string> = {
  beat: number; name: string; stance: string; text: string; tie: string; sources: S[]; note?: string;
};

export function entriesAt<S extends string>(entries: Entry<S>[], tab: Tab, stage: number) {
  return entries.filter(item => item.tab === tab && item.from <= stage && stage < (item.until ?? Infinity));
}
export function tiesAt<P extends string, S extends string>(ties: Tie<P, S>[], person: P, stage: number) {
  return ties.filter(({ pair, from }) => from <= stage && pair.includes(person));
}
