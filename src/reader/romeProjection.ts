import { geoConicConformal } from "d3-geo";
import { romeProvinces } from "./romeMapOverview.ts";

/** Shared by the Rome province map and scripts/terrain/project-rome-hillshade.mjs, so the relief lines up with the provinces. */
export const romeMapWidth = 1000;
export const romeMapHeight = 620;
export const romeProjection = geoConicConformal().parallels([30, 50]).rotate([-17, 0]).fitExtent([[18, 18], [romeMapWidth - 18, romeMapHeight - 18]], {
  type: "MultiPoint",
  coordinates: romeProvinces.flatMap(province => province.rings.flat()),
});
