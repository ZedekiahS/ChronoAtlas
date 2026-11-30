import catalog from "../../data/china-factions.v1.json" with { type: "json" };

export type FactionKind = keyof typeof catalog.kinds;
export type Faction = {
  id: string;
  slug: string;
  readerFactionId?: string;
  kind: FactionKind;
  color?: string;
  names?: { startYear: number; endYear: number; name: string }[];
  templateTenure?: [number, number];
  personPolityAliases?: string[];
};
export type FactionSuccession = {
  from: string; to: string; year: number; relation: string; note: string;
  citations?: { sourceId: string; locator: string }[];
};

export const factions = catalog.factions as Faction[];
export const factionSuccessions = catalog.successions as FactionSuccession[];
export const factionProvincialAppointments = catalog.provincialAppointments;
export const factionKindLabels = catalog.kinds as Record<FactionKind, string>;
const byId = new Map(factions.map(faction => [faction.id, faction]));
const byAlias = new Map(factions.flatMap(faction => (faction.personPolityAliases ?? []).map(alias => [alias, faction] as const)));

export function factionById(id: string) {
  return byId.get(id);
}

export function factionForReaderId(id: string) {
  return factions.find(faction => faction.readerFactionId === id);
}

/** Display name of a controller in a given year, e.g. 孙吴 → 孙氏 / 孙权 / 孙吴. */
export function factionDisplayName(id: string, year: number) {
  return byId.get(id)?.names?.find(row => row.startYear <= year && year <= row.endYear)?.name ?? id;
}

export function factionColors() {
  return new Map(factions.flatMap(faction => faction.color ? [[faction.id, faction.color] as const] : []));
}

/** Years in which the old base-map record for this controller can be shown at all. */
export function factionTemplateTenure(id: string) {
  return byId.get(id)?.templateTenure;
}

export function factionPredecessors(id: string) {
  return factionSuccessions.filter(row => row.to === id);
}

export function factionSuccessors(id: string) {
  return factionSuccessions.filter(row => row.from === id);
}

/**
 * Maps a person's free-text primary_polity, such as "荆州刘表集团 / 曹操集团 / 曹魏",
 * to the factions it names in order. Unknown segments are returned separately for review.
 */
export function factionsForPersonPolity(polity: string | null | undefined) {
  const matched: Faction[] = [];
  const unmatched: string[] = [];
  for (const segment of (polity ?? "").split("/").map(part => part.trim()).filter(Boolean)) {
    const faction = byAlias.get(segment);
    if (faction) {
      if (!matched.includes(faction)) matched.push(faction);
    } else unmatched.push(segment);
  }
  return { factions: matched, unmatched };
}
