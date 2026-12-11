import { annualControlTypeLabels, type MapYearChange } from "./mapControlAnnual";
import { mapControllerName } from "./provinces";
import { mapFactionLabel } from "./publishedMapControl";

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
  const typeChanged = !!before && before.type !== now.type;
  const beforeRating = before ? confidenceLabels[before.confidence] : undefined;
  const nowRating = confidenceLabels[now.confidence];
  if (change.confidenceChanged && before && beforeRating && !nowRating) {
    // An unrated year is a different kind of record, not a downgrade: say what the record now covers.
    parts.push(`${year - 1} 年：${mapFactionLabel(before, year - 1, change.canonicalId)}，置信度为${beforeRating}`);
    parts.push(`${year} 年：整郡归属${annualControlTypeLabels[now.type]}，不作评级`);
  } else {
    if (typeChanged) parts.push(`整郡记录：${annualControlTypeLabels[before!.type]} → ${annualControlTypeLabels[now.type]}`);
    if (change.confidenceChanged && before) {
      parts.push(beforeRating
        ? `置信度：${beforeRating} → ${nowRating}`
        : `本年起评定置信度：${nowRating}`);
    }
  }
  if (change.sourcesChanged) parts.push("出处有变");
  if (!parts.length) parts.push("年度记录状态有变");
  return parts;
}

export function MapYearChangeNotice({ change, year }: { change?: MapYearChange; year: number }) {
  if (!change) return null;
  return <section className="map-year-change-notice" aria-label="年度变化">
    <h3>{change.before ? `较 ${year - 1} 年的变化` : `${year} 年`}</h3>
    <ul>{mapChangeLabels(change, year).map(label => <li key={label}>{label}</li>)}</ul>
  </section>;
}
