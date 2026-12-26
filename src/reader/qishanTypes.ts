import type { HanzhongSource } from "./hanzhongTypes.ts";

export type Source = HanzhongSource;
export type QishanSide = "liang" | "rui" | "su" | "ping" | "he";

export type Dispatch = {
  title: string;
  body: string;
  kind: "史料记载" | "史料异说" | "情境推想";
  sources: Source[];
  focus?: string;
};

export type QishanOption = { label: string; cost: string; feedback: string };

export type QishanSeat = {
  side: QishanSide;
  place: string;
  opening: string;
  reports: Dispatch[];
  unknown: string;
  question: string;
  options: QishanOption[];
};

export type QishanAct = {
  id: string;
  title: string;
  date: string;
  seats: QishanSeat[];
  outcome: string;
  why: string;
  limit: string;
  proof: Source[];
};

export type Candidate = {
  name: "马谡" | "魏延" | "吴壹";
  title: string;
  record: string;
  strength: string;
  doubt: string;
  sources: Source[];
};
