type Point = [number, number];
type GeometryBlock = { id: string; geometry: { coordinates: Point[][] } };
type Border = { left: string; right: string; path: string };

// Only identical line segments used by two polygons can define a mutual frontier.
// Normalize winding so repeated coastlines on the same side cannot become a border.
export function sharedMapEdges(blocks: GeometryBlock[], project: (lon: number, lat: number) => Point): Border[] {
  type Side = { id: string; forward: boolean; start: Point; end: Point };
  const segments = new Map<string, Side | [Side, string] | null>();
  for (const block of blocks) {
    for (const ring of block.geometry.coordinates) {
      const area = ring.reduce((sum, a, i) => {
        const b = ring[(i + 1) % ring.length];
        return sum + a[0] * b[1] - a[1] * b[0];
      }, 0);
      if (!area) continue;
      for (let i = 0; i < ring.length; i++) {
        const start = ring[i], end = ring[(i + 1) % ring.length];
        const a = start.join(","), b = end.join(",");
        if (a === b) continue;
        const key = a < b ? a + "/" + b : b + "/" + a;
        const forward = (a < b) === (area > 0);
        const prior = segments.get(key);
        if (prior === undefined) segments.set(key, { id: block.id, forward, start, end });
        else if (prior && !Array.isArray(prior) && prior.id !== block.id && prior.forward !== forward) segments.set(key, [prior, block.id]);
        else segments.set(key, null);
      }
    }
  }
  const pairs = new Map<string, Border & { last: string }>();
  const xy = (point: Point) => project(...point).map(value => value.toFixed(2)).join(",");
  for (const match of segments.values()) {
    if (!Array.isArray(match)) continue;
    const [edge, other] = match;
    const [left, right] = [edge.id, other].sort();
    const key = left + "/" + right;
    const border = pairs.get(key) ?? { left, right, path: "", last: "" };
    const start = xy(edge.start), end = xy(edge.end);
    if (border.last !== start) border.path += "M" + start;
    border.path += "L" + end;
    border.last = end;
    pairs.set(key, border);
  }
  return [...pairs.values()];
}

export function annualBorderPath(edges: Border[], sides: Map<string, string>, selected = "") {
  return edges.filter(({ left, right }) => {
    const a = sides.get(left), b = sides.get(right);
    return a && b && a !== b && (!selected || a === selected || b === selected);
  }).map(edge => edge.path).join("");
}
