import uprising from "../../data/yellow-turban-184.v1.json" with { type: "json" };
import later from "../../data/yellow-turban-later.v1.json" with { type: "json" };

export const yellowTurbanGroups = [...uprising.groups, ...later.groups];
export const yellowTurbanSources = [...uprising.sources, ...later.sources];
const groupsById = new Map(yellowTurbanGroups.map(group => [group.id, group]));

function withGroup<T extends { groupId: string; featureId: string; place: string }>(record: T, date: string) {
  const group = groupsById.get(record.groupId);
  if (!group) throw new Error(`Unknown Yellow Turban group: ${record.groupId}`);
  return { ...record, group, key: [date, record.featureId, group.id, record.place].join("/") };
}
export const yellowTurbanAccounts = [...uprising.records, ...later.records]
  .map(record => withGroup(record, String(record.year))).sort((a, b) => a.year - b.year);

export const yellowTurbanUndatedAccounts = later.undatedRecords.map(record => withGroup(record, "undated"));

export function yellowTurbanPeriodActivities(year: number, featureId: string) {
  return yellowTurbanUndatedAccounts.filter(record =>
    record.featureId === featureId && record.startYear <= year && year <= record.endYear);
}

export function yellowTurbanActivities(year: number, featureId?: string) {
  return yellowTurbanAccounts.filter(record => record.year === year && (!featureId || record.featureId === featureId));
}
