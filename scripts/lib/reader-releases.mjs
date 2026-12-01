import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

const fail = (message) => { throw new Error(`Reader release: ${message}`); };
const requireValue = (ok, message) => { if (!ok) fail(message); };
const text = (value) => typeof value === "string" && value.trim().length > 0;
const idPattern = /^[a-z0-9][a-z0-9.-]*$/;
const freeze = (value) => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

// The first format deliberately publishes place observations, not historical polygons.
// It cannot turn an appointment or a battle into a whole-commandery fill.
export function validateReaderRelease(release) {
  requireValue(release.format === "chronoatlas-reader-release/1", "unsupported format");
  requireValue(text(release.id) && idPattern.test(release.id) && text(release.title), "invalid identity");
  requireValue(Array.isArray(release.scope?.years) && release.scope.years.length > 0
    && release.scope.years.every(Number.isInteger), "missing years");
  requireValue(Array.isArray(release.scope.regionIds) && release.scope.regionIds.length > 0, "missing regions");
  const indexes = {};
  for (const type of ["sources", "events", "people", "places", "factions", "controls", "appointments"]) {
    requireValue(Array.isArray(release[type]), `missing ${type}`);
    indexes[type] = new Map();
    for (const item of release[type]) {
      requireValue(text(item.id) && !indexes[type].has(item.id), `duplicate or invalid ${type} id`);
      indexes[type].set(item.id, item);
    }
  }
  const links = (ids, type) => {
    requireValue(Array.isArray(ids), `missing ${type} links`);
    ids.forEach((id) => requireValue(indexes[type].has(id), `unpublished ${type}: ${id}`));
  };
  const evidence = (item) => {
    requireValue(Array.isArray(item.sourceRefs) && item.sourceRefs.length > 0, `missing evidence: ${item.id}`);
    item.sourceRefs.forEach((ref) => {
      requireValue(indexes.sources.has(ref.sourceId) && text(ref.locator), `broken citation: ${item.id}`);
    });
  };
  for (const source of release.sources) {
    requireValue(text(source.title) && text(source.edition) && text(source.locator), "incomplete source");
    requireValue(new URL(source.url).protocol === "https:", "source URL must be HTTPS");
    requireValue(source.display === "citation-and-project-summary", "unsupported source display rights");
  }
  for (const event of release.events) {
    requireValue(text(event.title) && text(event.summary), "empty event");
    requireValue(Number.isInteger(event.startYear) && Number.isInteger(event.endYear)
      && event.endYear >= event.startYear, `invalid event dates: ${event.id}`);
    requireValue(release.scope.years.some((year) => year >= event.startYear && year <= event.endYear)
      && release.scope.regionIds.includes(event.regionId), `event outside scope: ${event.id}`);
    links(event.personIds, "people");
    links(event.placeIds, "places");
    links([event.previousId, event.nextId].filter(Boolean), "events");
    evidence(event);
  }
  for (const person of release.people) {
    requireValue(text(person.name) && person.milestones?.length > 0, "person needs readable milestones");
    const ids = new Set();
    for (const milestone of person.milestones) {
      requireValue(text(milestone.id) && !ids.has(milestone.id) && Number.isInteger(milestone.year)
        && text(milestone.title), "invalid milestone");
      ids.add(milestone.id);
      links(milestone.eventId ? [milestone.eventId] : [], "events");
      evidence(milestone);
    }
  }
  for (const place of release.places) {
    requireValue(text(place.name) && ["city", "commandery", "site"].includes(place.kind), "invalid place");
    links(place.parentId ? [place.parentId] : [], "places");
    links(place.eventIds, "events");
    links(place.personIds, "people");
  }
  for (const faction of release.factions) requireValue(text(faction.name), "empty faction");
  for (const control of release.controls) {
    links([control.placeId], "places");
    links([control.factionId], "factions");
    requireValue(indexes.places.get(control.placeId).kind === "city" && control.kind === "city-garrison", "control is not city evidence");
    requireValue(release.scope.years.includes(control.year) && text(control.timeLabel) && text(control.summary), "invalid control time");
    requireValue(control.temporalBasis === "attested-phase" && control.yearEndEstablished === false
      && control.fullYearEstablished === false, "phase evidence cannot authorize annual control");
    evidence(control);
  }
  for (const appointment of release.appointments) {
    links([appointment.personId], "people");
    links([appointment.placeId], "places");
    requireValue(release.scope.years.includes(appointment.year) && text(appointment.summary), "invalid appointment");
    evidence(appointment);
  }
  requireValue(release.map?.geometry === null && Array.isArray(release.map.polygonControls)
    && release.map.polygonControls.length === 0, "polygon publication is not supported by this release format");
  requireValue(text(release.map.coverageNote) && text(release.map.timeNote), "missing map limits");
  requireValue(Array.isArray(release.map.featureLinks), "missing feature links");
  const linkedYears = new Set();
  release.map.featureLinks.forEach((link) => {
    requireValue(text(link.featureId), "missing feature identity");
    links([link.placeId], "places");
    const years = link.years === undefined ? release.scope.years : link.years;
    requireValue(Array.isArray(years) && years.length > 0 && years.every(y => release.scope.years.includes(y)), "invalid feature years");
    for (const year of years) {
      const key = link.featureId + "/" + year;
      requireValue(!linkedYears.has(key), "duplicate feature year: " + key);
      linkedYears.add(key);
    }
  });
  return release;
}

// Loaded once per process: neither a live DB edit nor a file edit can change an
// already loaded version. On restart, a changed file fails the manifest digest.
export function loadReaderReleases(directory) {
  const manifest = JSON.parse(readFileSync(path.join(directory, "index.json"), "utf8"));
  requireValue(manifest.format === "chronoatlas-reader-release-index/1" && Array.isArray(manifest.releases), "invalid index");
  const loaded = new Map();
  const seen = new Set();
  for (const entry of manifest.releases) {
    requireValue(text(entry.id) && idPattern.test(entry.id) && !seen.has(entry.id), "invalid or duplicate release id");
    seen.add(entry.id);
    requireValue(["active", "withdrawn"].includes(entry.status), "invalid release status");
    if (entry.status === "withdrawn") continue;
    requireValue(entry.file === `${entry.id}.json` && /^[a-f0-9]{64}$/.test(entry.sha256), "invalid release file");
    const bytes = readFileSync(path.join(directory, entry.file));
    requireValue(createHash("sha256").update(bytes).digest("hex") === entry.sha256, `content changed: ${entry.id}`);
    const data = validateReaderRelease(JSON.parse(bytes));
    requireValue(data.id === entry.id, "release identity mismatch");
    loaded.set(entry.id, freeze({ data, sha256: entry.sha256 }));
  }
  // Which release a reader opens from a map block in a year. When active releases overlap,
  // the one listed later in index.json wins, so a corrected version replaces the old one
  // on the map while the old id keeps serving existing links.
  const mapLinks = new Map();
  for (const { data } of loaded.values()) {
    for (const link of data.map.featureLinks) {
      const place = data.places.find(item => item.id === link.placeId);
      for (const year of link.years ?? data.scope.years) {
        const opening = data.events.find(event => place.eventIds.includes(event.id) && event.startYear <= year && year <= event.endYear);
        mapLinks.set(link.featureId + "/" + year, {
          featureId: link.featureId, year, releaseId: data.id, placeId: link.placeId, placeName: place.name, openingEventId: opening?.id,
        });
      }
    }
  }
  const frozenLinks = Object.freeze([...mapLinks.values()].map(Object.freeze));
  return Object.freeze({
    list: () => [...loaded.values()].map(({ data }) => ({ id: data.id, title: data.title, releasedOn: data.releasedOn, scope: data.scope })),
    get: (id) => loaded.get(id),
    mapLinks: () => frozenLinks,
  });
}

function readerJson(response, status, data) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" });
  response.end(JSON.stringify(data));
}

export function createReaderReleaseHandler(catalog) {
  return (request, response, url, pathname) => {
    if (pathname !== "/api/reader" && !pathname.startsWith("/api/reader/")) return false;
    const send = (status, data) => { readerJson(response, status, data); return true; };
    if (request.method !== "GET") return send(405, { error: "Published content is read-only" });
    if (pathname === "/api/reader/releases") return send(200, { releases: catalog.list() });
    if (pathname === "/api/reader/map-links") return send(200, { links: catalog.mapLinks() });
    const parts = pathname.split("/");
    const [, , , collection, releaseId, resource, objectId, extra] = parts;
    if (collection !== "releases" || extra !== undefined) return send(404, { error: "Not found in this release" });
    const entry = catalog.get(releaseId);
    if (!entry) return send(404, { error: "Release not found" });
    const { data, sha256 } = entry;
    response.setHeader("x-content-release", data.id);
    response.setHeader("x-content-revision", sha256);
    const envelope = (value) => ({ releaseId: data.id, revision: sha256, ...value });
    const yearParam = url.searchParams.get("year");
    const year = yearParam === null ? null : Number(yearParam);
    if (yearParam !== null && (!/^\d+$/.test(yearParam) || !data.scope.years.includes(year))) {
      return send(400, { error: "Year outside this release" });
    }
    const region = url.searchParams.get("region");
    if (region !== null && !data.scope.regionIds.includes(region)) return send(400, { error: "Region outside this release" });
    const filterEvents = (events) => events.filter((event) => (year === null || year >= event.startYear && year <= event.endYear)
      && (region === null || event.regionId === region));
    const filterControls = (controls) => controls.filter((control) => (year === null || control.year === year) && (region === null || region === "china"));
    if (!resource && objectId === undefined) return send(200, envelope({ release: data }));
    if (["events", "people", "places", "sources", "factions"].includes(resource)) {
      // A year filters an event list; it is not permission to erase an already
      // published detail reached while reading backwards from the current year.
      const rows = resource === "events" && objectId === undefined ? filterEvents(data.events) : data[resource];
      if (objectId === undefined) return send(200, envelope({ [resource]: rows }));
      const object = rows.find((row) => row.id === objectId);
      if (!object) return send(404, { error: "Not found in this release" });
      if (resource === "places") {
        const relatedPlaces = [object.id, ...data.places.filter((p) => p.parentId === object.id).map((p) => p.id)];
        return send(200, envelope({ place: object,
          controls: filterControls(data.controls.filter((c) => relatedPlaces.includes(c.placeId))),
          appointments: data.appointments.filter((a) => a.placeId === object.id && (year === null || a.year === year)),
          events: filterEvents(data.events.filter((e) => object.eventIds.includes(e.id))), map: data.map }));
      }
      if (resource === "factions") return send(200, envelope({ faction: object,
        controls: filterControls(data.controls.filter((c) => c.factionId === object.id)), polygonControls: [], coverageNote: data.map.coverageNote }));
      return send(200, envelope({ item: object }));
    }
    if (resource === "map" && objectId === undefined) {
      if (region !== null && region !== "china") return send(404, { error: "No map coverage for this region" });
      const featureId = url.searchParams.get("featureId");
      const featureLinks = data.map.featureLinks.filter(link => year === null || !link.years || link.years.includes(year));
      const feature = featureId === null ? null : featureLinks.find((f) => f.featureId === featureId);
      if (featureId !== null && !feature) return send(404, { error: "Feature not included in this release" });
      const places = feature ? [feature.placeId, ...data.places.filter((p) => p.parentId === feature.placeId).map((p) => p.id)] : null;
      return send(200, envelope({ ...data.map, featureLinks, selectedPlaceId: feature?.placeId ?? null,
        controls: filterControls(data.controls.filter((c) => places === null || places.includes(c.placeId))) }));
    }
    if (["search", "citations"].includes(resource) && objectId === undefined) {
      const query = (url.searchParams.get("q") ?? "").trim().toLocaleLowerCase();
      if (!query) return send(200, envelope({ results: [] }));
      const candidates = filterEvents(data.events).map((e) => ({ type: "event", id: e.id, title: e.title, text: e.summary, sourceRefs: e.sourceRefs }));
      if (region === null || region === "china") {
        for (const person of data.people) {
          for (const milestone of person.milestones.filter((m) => year === null || m.year === year)) {
            candidates.push({ type: "person-milestone", id: milestone.id, personId: person.id,
              title: `${person.name}：${milestone.title}`, text: `${milestone.year} 年，${milestone.title}。`, sourceRefs: milestone.sourceRefs });
          }
        }
        for (const control of filterControls(data.controls)) candidates.push({ type: "place-control", id: control.id,
          placeId: control.placeId, title: `${control.year} 年${data.places.find((place) => place.id === control.placeId)?.name ?? ""}`, text: control.summary, sourceRefs: control.sourceRefs });
      }
      const results = candidates.filter((item) => `${item.title} ${item.text}`.toLocaleLowerCase().includes(query));
      // Citation retrieval is an extractive subset; no call to the legacy RAG/model.
      return send(200, envelope({ results }));
    }
    return send(404, { error: "Not found in this release" });
  };
}
