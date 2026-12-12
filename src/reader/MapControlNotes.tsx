import { ExternalLink } from "lucide-react";
import { frontierAreaAt } from "./frontierAreas.ts";
import { mapInfluenceAt } from "./mapInfluence.ts";
import { controlChanges as changes, controlChangeForFeature, factionEvidenceForFeature, factionHoldForFeature, localAccounts, mapControllerName, sharedFactionForFeature } from "./provinces";
import { mapPeriodAt, mapSharedLabel } from "./publishedMapControl";
import type { CompiledPeriod } from "./mapControlAnnual";
import { yellowTurbanActivities, yellowTurbanPeriodActivities, yellowTurbanSources } from "./yellowTurbans";

type Account = Pick<typeof changes.records[number], "place" | "phases">;
function YearAccount({ account, label, heading, intro, sourceLabel = "年内记载的出处", sources = changes.sources }: {
  account: Account; label: string; heading?: string; intro?: string; sourceLabel?: string;
  sources?: { id: string; title: string; url: string }[];
}) {
  return (
    <section className="map-control-notes" aria-label={label}>
      <h3>{heading ?? `${account.place}的${label}`}</h3>
      {intro && <p>{intro}</p>}
      <ol>{account.phases.map(phase =>
        <li key={phase.when}><strong>{phase.when}</strong><p>{phase.summary}</p></li>
      )}</ol>
      <details>
        <summary>{sourceLabel}</summary>
        {sources.filter(source => account.phases.some(phase => phase.sourceIds.includes(source.id))).map(source =>
          <p key={source.id}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ExternalLink size={13} aria-hidden="true" /></a>
            <small>{account.phases.filter(phase => phase.sourceIds.includes(source.id)).map(phase => phase.when).join("、")}</small>
          </p>
        )}
      </details>
    </section>
  );
}

function FactionBasis({ featureId, year, period, unresolved }: { featureId: string; year: number; period?: CompiledPeriod; unresolved?: string }) {
  const shared = period?.type === "shared" && sharedFactionForFeature(featureId, year);
  if (shared && period) return <section className="map-control-notes" aria-label={mapSharedLabel(period)}>
    <h3>{mapSharedLabel(period)} · {period.controllers.map(name => mapControllerName(name, year)).join("、")}</h3>
    <p>{shared.note}</p>
    <details><summary>分据的史料依据</summary>
      {shared.sources.map(source => <p key={source.id}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ExternalLink size={13} aria-hidden="true" /></a></p>)}
    </details>
  </section>;
  const faction = period?.type === "evidence" && factionEvidenceForFeature(featureId, year);
  if (!faction) {
    const hold = factionHoldForFeature(featureId, year);
    if (!hold && !unresolved) return null;
    return (
      <section className="map-control-notes" aria-label="势力归属待考">
        <details key={featureId + year}>
          <summary>势力归属为何待考</summary>
          <p>{hold?.note ?? unresolved}</p>
          {hold?.sources.map(source => <p key={source.id}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ExternalLink size={13} aria-hidden="true" /></a>
          </p>)}
        </details>
      </section>
    );
  }
  return (
    <section className="map-control-notes" aria-label="势力依据">
      <details key={featureId + year}>
        <summary>{mapControllerName(period.controllers[0], year)}{period.status === "nominal-control" ? "名义管辖的依据" : "势力范围的推定依据"}</summary>
        <p>{faction.note}</p>
        {faction.sources.map(source => <p key={source.id}>
          <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ExternalLink size={13} aria-hidden="true" /></a>
          <small>{source.summary}</small>
        </p>)}
      </details>
    </section>
  );
}

export default function MapControlNotes({ blockId, year, unresolved, showActivityArea = true }: {
  blockId: string; year: number; unresolved?: string; showActivityArea?: boolean;
}) {
  const period = mapPeriodAt(blockId, year);
  const area = showActivityArea ? frontierAreaAt(blockId, year, period) : undefined;
  const influence = showActivityArea ? mapInfluenceAt(period, year, blockId) : undefined;
  const datedArea = area?.periods?.find(row => row.startYear <= year && year <= row.endYear);
  const featureId = period?.evidenceFeatureId ?? blockId;
  const change = period?.type === "changing" && controlChangeForFeature(featureId, year);
  const account = localAccounts.find(row => row.featureId === featureId && row.year === year);
  const activities = yellowTurbanActivities(year, featureId);
  const datedChange = change && <YearAccount key={featureId + year} account={change} label="年内局势" />;
  return <>
    {influence && <section className="map-control-notes" aria-label="势力范围推定">
      <h3>{influence.controllers.length > 1 ? "双色点纹" : "点纹"} · {influence.basis}推定</h3>
      {influence.basis === "年初势力" && <p>底色表示年初推定的{mapControllerName(influence.controllers[0], year)}势力范围。</p>}
      <p>{influence.note}</p>
      <details key={blockId + year}>
        <summary>推定所据史料</summary>
        {changes.sources.filter(source => influence.sourceIds.includes(source.id)).map(source =>
          <p key={source.id}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ExternalLink size={13} aria-hidden="true" /></a>
          </p>)}
      </details>
    </section>}
    {area && <section className="map-control-notes" aria-label="活动地域">
      <h3>{area.label}</h3>
      <p>{area.note}</p>
      {datedArea && <p>{datedArea.note}</p>}
      <details key={area.label}>
        <summary>活动地域的史料依据</summary>
        {area.sources.map(source => <p key={source.url + source.locator}>
          <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ExternalLink size={13} aria-hidden="true" /></a>
          <small>{source.locator}</small>
        </p>)}
      </details>
    </section>}
    {activities.map(activity =>
      <YearAccount key={activity.key} account={activity} label={activity.group.label}
        heading={`${activity.group.label} · ${activity.place}`} intro={activity.group.description} sources={yellowTurbanSources} />
    )}
    {yellowTurbanPeriodActivities(year, featureId).map(activity =>
      <YearAccount key={activity.key} account={activity} label={activity.group.label}
        heading={`${activity.group.label} · ${activity.place}（确年待考）`}
        intro={`${activity.periodLabel}。${activity.group.description}`} sourceLabel="围城记载与断代依据" sources={yellowTurbanSources} />
    )}
    {datedChange && activities.length > 0
      ? <details className="map-control-notes" key={featureId + year}><summary>本年当地的控制变化</summary>{datedChange}</details>
      : datedChange}
    {!change && <>
      {account && <YearAccount key={featureId + year} account={account} label="当年记载" />}
      <FactionBasis featureId={featureId} year={year} period={period} unresolved={unresolved} />
      {period?.type === "template" && <details className="map-control-notes">
        <summary>势力颜色的依据</summary>
        <p>本年归属沿用历史地图的推定。当地守方及其管辖范围仍待史料印证。</p>
      </details>}
    </>}
  </>;
}
