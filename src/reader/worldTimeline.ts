type PeriodStatus = "complete" | "planned" | "background";

export type OverviewFocusRegion = {
  id: string;
  label: string;
  tier: "core" | "secondary" | "context";
  summary: string;
  coordinates?: [number, number];
};

export type OverviewPeriod = {
  id: string;
  title: string;
  startYear: number;
  endYear: number;
  color: string;
  status: PeriodStatus;
  focusRegions: OverviewFocusRegion[];
  context: string[];
  snapshotYears: number[];
  summary: string;
  detailEntryYear?: number;
};

export type OverviewRegionTimelineEra = {
  id: string;
  title: string;
  startYear: number;
  endYear: number;
  color: string;
  status?: PeriodStatus;
  summary?: string;
  detailPeriodId?: string;
  detailEntryYear?: number;
  formalStartYear?: number;
  formalEndYear?: number;
  sourceStartYear?: number;
  keyCause?: string;
  keyClimax?: string;
  keyResult?: string;
  sources?: string[];
};

export type OverviewRegionTimeline = {
  id: string;
  label: string;
  color: string;
  eras: OverviewRegionTimelineEra[];
};

export type OverviewGlobalAnchor = {
  id: string;
  title: string;
  year: number;
  regionId?: string;
  importance?: "major" | "context";
};

export function getOverviewTimelineEra(timeline: OverviewRegionTimeline | null, year: number) {
  if (!timeline) {
    return null;
  }

  return (
    timeline.eras
      .filter((era) => era.startYear <= year && era.endYear >= year)
      .sort((left, right) => right.startYear - left.startYear)[0] ?? null
  );
}

export function overviewMapAvailable(region: string, year: number, chinaYears: readonly number[], romeYears: readonly number[]) {
  const range = region === "china" ? chinaYears : region === "rome" ? romeYears : null;
  return !!range && year >= range[0] && year <= range[1];
}

// Keep the two years on either side of the era boundary adjacent on the ruler.
export function yearToTick(year: number) {
  return year < 0 ? year + 1 : year;
}

export function tickToYear(tick: number) {
  return tick <= 0 ? tick - 1 : tick;
}
