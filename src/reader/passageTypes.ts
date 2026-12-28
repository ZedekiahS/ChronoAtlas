// One pre-order view. Both plans share the same terrain, time and hypothesis.
export type PassageView = {
  seat: string;
  plan: 0 | 1;
  phase: 0 | 1 | 2 | 3;
  pressure: boolean;
  reserve?: boolean;
  layer: "move" | "supply" | "risk";
};

export type Passage = {
  title: string;
  steps: string[];
  sites: [number, number][];
  condition: string;
  options: [string, string];
  reserve?: [string, string];
  reserveTitle?: string;
  sources: { work: string; layer: string; excerpt: string; url: string }[];
  note: string;
  legend: [string, string][];
  brief: (v: PassageView) => string;
};
