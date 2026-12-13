import provinceData from "../../data/rome-provinces-200.v1.json" with { type: "json" };
import { focusRange } from "./threeKingdomsPeriod.ts";

export type LonLat = [number, number];
export type RomeProvince = { id: string; name: string; zh: string; label: LonLat; rings: LonLat[][] };

// The clickable world outline needs the province rings and dates, but not the annual control table.
export const romeProvinces = provinceData.provinces as unknown as RomeProvince[];
export const romeMapRange = [focusRange.start, focusRange.end] as const;
