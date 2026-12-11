export type TimelineTick = {
  year: number;
  label: string;
};

export type TimelinePeriod = {
  id: string;
  label: string;
  startYear: number;
  endYear: number;
  ticks: TimelineTick[];
};

// The China map keeps one continuous 184–317 timeline. The slider only shows
// one period at a time so each year has room; 280 belongs to both periods so
// the hand-over year is visible on either side.
export const chinaMapTimelinePeriods: TimelinePeriod[] = [
  {
    id: "late-han-three-kingdoms",
    label: "汉末三国",
    startYear: 184,
    endYear: 280,
    ticks: [
      { year: 184, label: "黄巾" },
      { year: 208, label: "赤壁" },
      { year: 220, label: "魏立" },
      { year: 263, label: "蜀亡" },
      { year: 280, label: "吴亡" },
    ],
  },
  {
    id: "western-jin",
    label: "西晋",
    startYear: 280,
    endYear: 317,
    ticks: [
      { year: 280, label: "平吴" },
      { year: 291, label: "八王之乱" },
      { year: 304, label: "刘渊起兵" },
      { year: 311, label: "永嘉之乱" },
      { year: 316, label: "长安陷" },
    ],
  },
];

export function timelineRange(periods: TimelinePeriod[]): [number, number] {
  return [
    Math.min(...periods.map(period => period.startYear)),
    Math.max(...periods.map(period => period.endYear)),
  ];
}

export function periodContainsYear(period: TimelinePeriod, year: number) {
  return year >= period.startYear && year <= period.endYear;
}

// Keeps the preferred period while it still contains the year (so 280 stays
// where the reader is), otherwise moves to the period holding the year. Years
// outside every period fall back to the nearest end.
export function timelinePeriodForYear(periods: TimelinePeriod[], year: number, preferredId?: string | null) {
  const preferred = periods.find(period => period.id === preferredId);
  if (preferred && periodContainsYear(preferred, year)) return preferred;
  const containing = periods.find(period => periodContainsYear(period, year));
  if (containing) return containing;
  return year < periods[0].startYear ? periods[0] : periods[periods.length - 1];
}

// Arrow steps walk the whole timeline one year at a time and cross period
// boundaries; the slider itself is bounded by the active period.
export function stepTimelineYear(periods: TimelinePeriod[], year: number, direction: -1 | 1) {
  const [min, max] = timelineRange(periods);
  return Math.min(max, Math.max(min, year + direction));
}

export function timelineTickOffset(period: TimelinePeriod, year: number) {
  const span = period.endYear - period.startYear;
  return span > 0 ? ((year - period.startYear) / span) * 100 : 0;
}
