// The library numbers the first volume 000, the linked edition calls it 卷01.
export function hzSource(volume: number, title: string, passage: number, excerpt: string, layer = "正文") {
  return {
    work: "《三国志·" + title + "》", layer, excerpt,
    url: "https://zh.wikisource.org/wiki/三國志/卷" + String(volume).padStart(2, "0"),
    passageId: "ctext:sgz:sanguozhi-guoxue123-" + String(volume - 1).padStart(3, "0") + ":" + String(passage).padStart(4, "0"),
  };
}
export type HanzhongSource = ReturnType<typeof hzSource>;
export type HanzhongOption = { label: string; cost: string; feedback: string };
export type HanzhongAct = {
  id: string;
  title: string;
  date: string;
  role: string;
  place: string;
  focus: string;
  opening: string;
  reports: {
    title: string;
    body: string;
    kind: "史料记载" | "史料异说" | "情境推想";
    focus: string;
    source?: HanzhongSource;
  }[];
  unknown: string;
  question: string;
  options: [HanzhongOption, HanzhongOption];
  outcome: string;
  why: string;
  proof: HanzhongSource[];
  limit: string;
  burden: { front: string; road: string; homes: string };
};
