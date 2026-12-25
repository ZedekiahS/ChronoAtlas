import { readFileSync } from "node:fs";

/**
 * Events published with the code and not yet in every copy of the database. A copy that already
 * holds an event keeps its own row, so importing one later needs no change here.
 */
export function loadEventSupplement(file) {
  const { records } = JSON.parse(readFileSync(file, "utf8"));
  const byId = new Map(records.map(record => [record.event.id, record]));
  const localized = ({ titleEn, summaryEn, ...event }, locale) => ({
    ...event,
    title: locale === "en" ? titleEn : event.title,
    summary: locale === "en" ? summaryEn : event.summary,
    titleZh: event.title, titleEn,
    personRoles: {}, places: [], placeLinks: [], mapFeatureIds: [],
  });
  return {
    events(existing, locale) {
      const held = new Set(existing.map(event => event.id));
      const added = records.filter(({ event }) => !held.has(event.id)).map(({ event }) => localized(event, locale));
      if (!added.length) return existing;
      return [...existing, ...added].sort((a, b) => (a.startYear ?? 9999) - (b.startYear ?? 9999));
    },
    importance(dataset) {
      const held = new Set(dataset.records.map(record => record.eventId));
      const added = records.filter(({ event }) => !held.has(event.id))
        .map(({ event, importance }) => ({ eventId: event.id, importance }));
      return { ...dataset, records: [...dataset.records, ...added] };
    },
    evidence(eventId, locale) {
      const record = byId.get(eventId);
      if (!record) return null;
      return {
        schemaVersion: 2, generatedFrom: "events-supplement", purpose: "frontend-event-evidence",
        eventId, eventTitle: localized(record.event, locale).title,
        evidence: record.evidence.map((item, i) => ({
          id: `${eventId}:${i + 1}`, subjectTable: "events", subjectId: eventId, sourceId: item.sourceId,
          sourceTitle: item.work, citationShort: item.work, url: item.url, passageId: item.passageId, mentionId: null,
          locator: item.locator, quote: item.excerpt, translation: null, evidenceRole: "support", confidence: record.event.confidence,
        })),
      };
    },
    /** The graph lists reviewed claims. A supplemented event has none yet, like most events in the database. */
    graph(eventId, locale) {
      const record = byId.get(eventId);
      if (!record) return null;
      const { title, summary, startYear, endYear, region, confidence } = localized(record.event, locale);
      return {
        schemaVersion: 1, purpose: "frontend-evidence-graph-event",
        event: { id: eventId, title, display_time: String(startYear), region_id: region, time_start: startYear, time_end: endYear,
          summary, confidence, review_status: "draft" },
        claims: [], sources: [], subjects: [],
        summary: { claims: 0, sources: 0, linkedSubjects: 0, reviewedClaims: 0 },
      };
    },
  };
}
