type Dated = { startYear: number; endYear: number };

/** What happened in this year, and then the events around it, the nearest first. */
export function yearFirst<T extends Dated>(events: T[], year: number): { inYear: T[]; around: T[] } {
  const away = ({ startYear, endYear }: T) => Math.max(startYear - year, year - endYear, 0);
  return {
    inYear: events.filter(event => away(event) === 0),
    around: events.filter(event => away(event) > 0).sort((a, b) => away(a) - away(b) || a.startYear - b.startYear),
  };
}
