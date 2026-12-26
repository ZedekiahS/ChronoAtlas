import type { Table, TablePoint } from "./sandTable.ts";

type Leg = { from: number; to: number; forward: number[]; reverse: number[] };

// A road belongs to the field. Orders specify who uses it and in which direction.
export function tableRoutes(table: Table, layer: "path" | "supplyPath", pick?: number) {
  const legs = new Map<string, Leg>();
  table.plans.forEach((plan, index) => {
    if (pick !== undefined && index !== pick) return;
    const route = plan[layer];
    for (let i = 1; i < route.length; ++i) {
      const a = route[i - 1], b = route[i];
      const from = Math.min(a, b), to = Math.max(a, b);
      const key = from + "-" + to;
      const leg: Leg = legs.get(key) ?? { from, to, forward: [], reverse: [] };
      (from === a ? leg.forward : leg.reverse).push(index);
      legs.set(key, leg);
    }
  });
  return Array.from(legs, ([key, leg]) => ({
    key, ...leg, ...geometry(table, table.points[leg.from], table.points[leg.to]),
  }));
}

export type TableRoute = ReturnType<typeof tableRoutes>[number];

function geometry({ terrain, points }: Table, a: TablePoint, b: TablePoint) {
  const x = a[2] * 7.8, y = a[3] * 3.6;
  const u = b[2] * 7.8, v = b[3] * 3.6;
  const dx = u - x, dy = v - y;
  const angle = Math.atan2(dy, dx);
  const start = "M" + x + " " + y;
  const end = u + " " + v;

  // SandTerrain's walls have two openings, both at the same height.
  if (terrain === "city") {
    for (const wall of [160, 656]) {
      if ((wall - x) * (wall - u) >= 0) continue;
      const crossing = y + dy * (wall - x) / dx;
      if (crossing > 146 && crossing < 199) continue;
      const step = Math.sign(dx) * 23;
      const near = wall - step, far = wall + step;
      const approach = Math.hypot(near - x, 172 - y), exit = Math.hypot(u - far, v - 172);
      const d = start + "L" + near + " 172H" + far + "L" + end;
      if (Math.max(approach, exit) < 120) return { d, mx: wall, my: 172, angle: dx > 0 ? 0 : 180 };
      const before = approach > exit;
      return {
        d,
        mx: before ? (near + x) / 2 : (far + u) / 2, my: ((before ? y : v) + 172) / 2,
        angle: Math.atan2(before ? 172 - y : v - 172, before ? near - x : u - far) * 180 / Math.PI,
      };
    }
  }

  const midX = (x + u) / 2, midY = (y + v) / 2;
  const bend = terrain === "city" ? 0 : Math.min(Math.hypot(dx, dy) / 10, 20);
  let cx = midX - 2 * bend * Math.sin(angle), cy = midY + 2 * bend * Math.cos(angle);
  if (terrain === "river" || terrain === "fleet") {
    // The narrow channel meanders around y=180. Keep vessels in its central
    // band, land columns inland, and cross to a ford without following the bank.
    cx = midX;
    const low = Math.min(a[3], b[3]), high = Math.max(a[3], b[3]);
    if (low >= 60) cy = Math.max(midY + 30, terrain === "fleet" ? 372 : 281);
    else if (high <= 40) cy = midY - 30;
    else if (low > 40 && high < 60) cy = 180;
    else cy = midY;
  }
  // A long direct leg can pass under an intermediate place label.
  const blocked = points.some(p => p !== a && p !== b &&
    Math.abs(p[2] * 7.8 - (midX + cx) / 2) < 64 && Math.abs(p[3] * 3.6 - (midY + cy) / 2) < 50);
  const t = blocked ? .25 : .5, s = 1 - t;
  return {
    d: start + "Q" + cx + " " + cy + " " + end,
    mx: s*s*x + 2*s*t*cx + t*t*u, my: s*s*y + 2*s*t*cy + t*t*v,
    angle: Math.atan2(s*(cy-y) + t*(v-cy), s*(cx-x) + t*(u-cx)) * 180 / Math.PI,
  };
}
