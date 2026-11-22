import { ExternalLink } from "lucide-react";
import type { provinceForFeature } from "./provinces";

type Affiliation = ReturnType<typeof provinceForFeature>;

export default function ProvinceAffiliation({ affiliation, year, showProvince }: {
  affiliation: Affiliation;
  year: number;
  showProvince: boolean;
}) {
  const showNote = (showProvince && !affiliation.verified) || affiliation.withholdFaction || affiliation.laterNameOnly;
  const sources = showProvince ? affiliation.sources : affiliation.placeSources;
  const printedNote = showProvince ? affiliation.note : affiliation.placeNote;
  if (!showProvince && !(showNote && printedNote) && !sources.length) return null;
  const nameNote = showNote && affiliation.nameNote === printedNote ? undefined : affiliation.nameNote;

  return (
    <section className="province-affiliation" aria-label={showProvince ? "州属与依据" : "地名沿革"}>
      {showProvince && <p>
        <span className="province-swatch" aria-hidden="true" style={{ background: affiliation.color }} />
        <strong>{affiliation.mapLabel}</strong><small>{year} 年</small>
      </p>}
      {showNote && printedNote && <p>{printedNote}</p>}
      {sources.length > 0 && <details key={`${year}-${sources.map(source => source.id).join(",")}`}>
        <summary>{showProvince ? "州属依据" : "地名依据"}</summary>
        {showProvince && !showNote && <p>{affiliation.note}</p>}
        {nameNote && nameNote !== (showProvince ? affiliation.note : undefined) && <p>{nameNote}</p>}
        {sources.map(source => <p key={source.id}>
          <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ExternalLink size={14} aria-hidden="true" /></a>
          {source.summary && <small>{source.summary}</small>}
        </p>)}
      </details>}
    </section>
  );
}
