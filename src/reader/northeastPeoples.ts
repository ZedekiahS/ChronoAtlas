import data from "../../data/china-northeast-peoples.v1.json" with { type: "json" };

export const northeastPeoples = data.peoples;
export const northeastSources = data.sources;

export function isNortheastBlock(blockId: string | null | undefined, year: number) {
  return year >= data.firstYear && year <= data.lastYear &&
    (blockId === data.featureId || blockId === "jin-280-317:" + data.featureId);
}

export function northeastPeopleId(blockId: string | null, year: number, id?: string | null) {
  return id && isNortheastBlock(blockId, year) && northeastPeoples.some(people => people.id === id) ? id : undefined;
}
