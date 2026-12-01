type Point = [number, number];

function anchorAtLatitude(center: Point, rings: Point[][]): Point | undefined {
  const [lon, lat] = center;
  const crossings: number[] = [];
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[j];
      const [x2, y2] = ring[i];
      // Half-open edges count a vertex once, including on the coastal and island rings.
      if ((y1 > lat) !== (y2 > lat)) crossings.push(x1 + (lat - y1) * (x2 - x1) / (y2 - y1));
    }
  }
  crossings.sort((a, b) => a - b);
  let widest = 0;
  let anchor: Point | undefined;
  for (let i = 0; i + 1 < crossings.length; i += 2) {
    const left = crossings[i], right = crossings[i + 1];
    if (lon > left && lon < right) return center;
    if (right - left > widest) {
      widest = right - left;
      anchor = [(left + right) / 2, lat];
    }
  }
  return anchor;
}

export function commanderyLabelAnchor(center: Point, rings: Point[][]): Point {
  if (!rings[0]?.length) return center;
  const anchor = anchorAtLatitude(center, rings);
  if (anchor) return anchor;
  // A center north or south of the outline has no interior span at that latitude.
  const lats = rings[0].map(point => point[1]);
  const midLatitude = (Math.min(...lats) + Math.max(...lats)) / 2;
  return anchorAtLatitude([center[0], midLatitude], rings) ?? center;
}
