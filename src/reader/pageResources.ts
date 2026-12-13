import type { ChinaMapMode } from "./navigation.ts";

export type Page = "home" | "learning" | "world" | "china" | "rome" | "people" | "person-detail" | "places" | "place-detail" | "age" | "evidence" | "source-library" | "events" | "event-detail" | "evidence-graph" | "compare" | "coverage" | "governance" | "map-debug" | "rag-eval" | "ai-debug" | "ai-history";

// Home uses the period overview, region outlines and (on the topic) the reading index.
// Place and event details can also be opened directly, without first visiting a map.
export function pageResources(page: Page, mode: ChinaMapMode) {
  return {
    needsIndex: page !== "home" && page !== "map-debug" && page !== "coverage" &&
      page !== "governance" && page !== "ai-history" && page !== "rag-eval",
    needsChinaBlocks: page === "china" || page === "places" || page === "place-detail" || page === "event-detail",
    needsPhysical: page === "china" && (mode === "terrain" || mode === "three-d"),
    needsSources: page === "people" || page === "person-detail" || page === "place-detail" ||
      page === "china" || page === "event-detail" || page === "evidence" ||
      page === "evidence-graph" || page === "source-library",
  };
}
