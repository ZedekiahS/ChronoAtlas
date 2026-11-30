import type { MapYearChange } from "./mapControlAnnual";
import { mapControllerName } from "./provinces";

const confidenceLabels: Record<string, string> = { high: "高", medium: "中", low: "低" };

export function mapChangeLabels(change: MapYearChange, year: number) {
  const parts: string[] = [];
  const { before, now } = change;
  if (change.kind === "handover") parts.push(`有据易手 · ${now.handoverPlace}`);
  if ((change.kind === "template" || change.kind === "inferred") && before) {
    const from = before.controllers.map(id => mapControllerName(id, year - 1)).join("、");
    const to = now.controllers.map(id => mapControllerName(id, year)).join("、");
    parts.push(`${change.kind === "template" ? "底图推定归属变化" : "推定归属变化"} · ${from} → ${to}`);
  }
  if (change.sourcesChanged) parts.push("出处有变");
  if (change.confidenceChanged && before) {
    parts.push(`置信度：${confidenceLabels[before.confidence] ?? "未标注"} → ${confidenceLabels[now.confidence] ?? "未标注"}`);
  }
  if (!parts.length) parts.push("年度记录状态有变");
  return parts;
}

export function MapYearChangeNotice({ change, year }: { change?: MapYearChange; year: number }) {
  if (!change) return null;
  return <section className="map-year-change-notice" aria-label="年度变化">
    <h3>{change.before ? `与 ${year - 1} 年相比` : `${year} 年`}</h3>
    <ul>{mapChangeLabels(change, year).map(label => <li key={label}>{label}</li>)}</ul>
  </section>;
}
