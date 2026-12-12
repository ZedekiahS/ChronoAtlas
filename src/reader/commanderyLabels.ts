export type LabelCandidate = {
  id: string;
  canonicalId: string;
  name: string;
  x: number;
  y: number;
  isFrontier: boolean;
  laterNameOnly: boolean;
};

export type LabelRect = { left: number; right: number; top: number; bottom: number };
type LabelOptions = {
  bounds: LabelRect;
  fontSize: number;
  zoomedIn: boolean;
  compact?: boolean;
  selectedId: string | null;
  readingIds: ReadonlySet<string>;
  reserved: LabelRect[];
};
type PlacedLabel = { id: string; name: string; x: number; y: number; anchorX: number; anchorY: number };

// Stable map landmarks for the whole period. Keys refer to polygons; visible names are dated.
const core = ["河南尹", "京兆郡", "魏郡", "颍川郡", "蜀郡", "丹阳郡", "南郡", "汉中郡", "吴郡"];
const regional = ["陈留国", "下邳郡", "南阳郡", "江夏郡", "庐江郡", "淮南郡", "汝南郡", "太原郡", "长沙郡", "辽东郡", "武威郡"];
const coreRanks = new Map(core.map((id, i) => [id, 2 + i]));
const frontierRank = 2 + core.length;
const regionalRanks = new Map(regional.map((id, i) => [id, frontierRank + 1 + i]));

function priority(candidate: LabelCandidate, options: LabelOptions) {
  if (candidate.id === options.selectedId) return 0;
  if (candidate.laterNameOnly || candidate.canonicalId.endsWith("-补片")) return undefined;
  if (options.readingIds.has(candidate.id)) return 1;
  return coreRanks.get(candidate.canonicalId) ??
    (candidate.isFrontier ? frontierRank : options.zoomedIn ? regionalRanks.get(candidate.canonicalId) : undefined);
}

export function selectCommanderyLabels(candidates: LabelCandidate[], options: LabelOptions): PlacedLabel[] {
  const { bounds, fontSize } = options;
  const visible = candidates.flatMap(candidate => {
    if (candidate.x < bounds.left || candidate.x > bounds.right ||
        candidate.y < bounds.top || candidate.y > bounds.bottom) return [];
    const rank = priority(candidate, options);
    return rank === undefined ? [] : [{ candidate, rank }];
  });
  visible.sort((a, b) => a.rank - b.rank || a.candidate.id.localeCompare(b.candidate.id));

  const occupied = [...options.reserved];
  const names = new Set<string>();
  const labels: PlacedLabel[] = [];
  for (const { candidate, rank } of visible) {
    if (names.has(candidate.name)) continue;
    const halfWidth = (Array.from(candidate.name).length / 2 + .17) * fontSize;
    const halfHeight = .65 * fontSize;
    if (2 * halfWidth > bounds.right - bounds.left || 2 * halfHeight > bounds.bottom - bounds.top) continue;
    const startX = Math.min(bounds.right - halfWidth, Math.max(bounds.left + halfWidth, candidate.x));
    const startY = Math.min(bounds.bottom - halfHeight, Math.max(bounds.top + halfHeight, candidate.y));
    const row = 1.5 * fontSize;
    const side = halfWidth + .7 * fontSize;
    // At a small scale an offset can land on a different commandery. Keep callouts for selections and readings.
    const offsets = rank <= 1 || (!options.compact && rank <= frontierRank)
      ? [[0, 0], [0, -row], [0, row], [side, 0], [-side, 0],
        [side, -row], [-side, -row], [side, row], [-side, row], [0, -2 * row], [0, 2 * row]]
      : [[0, 0]];
    for (const [dx, dy] of offsets) {
      const x = startX + dx, y = startY + dy;
      const rect = { left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight };
      if (rect.left < bounds.left || rect.right > bounds.right || rect.top < bounds.top || rect.bottom > bounds.bottom) continue;
      if (occupied.some(r => r.left < rect.right && r.right > rect.left && r.top < rect.bottom && r.bottom > rect.top)) continue;
      occupied.push(rect);
      names.add(candidate.name);
      labels.push({ id: candidate.id, name: candidate.name, x, y, anchorX: candidate.x, anchorY: candidate.y });
      break;
    }
  }
  return labels;
}
