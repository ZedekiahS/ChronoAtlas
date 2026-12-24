import type { Entry, Tab } from "./council.ts";
import { entriesAt } from "./council.ts";

// The weighing before an order: one matter to look into, then one forecast.
// Neither changes events. The matter left aside waits for the reveal.
export type Answers = Record<string, string>;
export type Matter<S extends string> = {
  title: string; points: string[];
  /** How it bears on the order. It cuts both ways, and is conjecture. */
  weighs: string;
  /** Says what the records leave out, and what is our staging. */
  note: string;
  sources: S[];
};
export type Probe<K extends string> = {
  id: string; question: string; options: readonly { label: string; probe: K }[];
};
export type Forecast = {
  id: string; question: string;
  options: readonly { label: string; said: string; reason: string; weighs: string }[];
};
export type Weighing<K extends string, S extends string> = {
  probe: Probe<K>; matters: Record<K, Matter<S>>; forecast: Forecast;
};

export function probed<K extends string>(probe: Probe<K>, answers: Answers): K | null {
  return probe.options.find(option => option.label === answers[probe.id])?.probe ?? null;
}
export function unasked<K extends string>(probe: Probe<K>, answers: Answers): K[] {
  const heard = probed(probe, answers);
  return probe.options.map(option => option.probe).filter(key => key !== heard);
}
export function foreseen(forecast: Forecast, answers: Answers) {
  return forecast.options.find(option => option.label === answers[forecast.id]) ?? null;
}

export type NeedingEntry<K extends string, S extends string> = Entry<S> & { needs?: K };
export function entriesHeard<K extends string, S extends string>(
  entries: NeedingEntry<K, S>[], tab: Tab, stage: number, revealed: number, heard: K | null) {
  return entriesAt(entries, tab, stage)
    .filter(({ needs }: NeedingEntry<K, S>) => !needs || needs === heard || stage === revealed);
}
