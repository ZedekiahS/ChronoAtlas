import data from "../../data/natural-earth-east-sea-land.json" with { type: "json" };

/** Coastline of East Sea land with no map block (eastern Honshu, Hokkaido, the Ryukyus): drawn as plain land, never as a holder. */
export function eastSeaLandPath(project: (lon: number, lat: number) => [number, number]) {
  return (data.rings as number[][][])
    .map(ring => "M" + ring.map(([lon, lat]) => project(lon, lat).map(value => value.toFixed(2)).join(",")).join("L") + "Z")
    .join("");
}
