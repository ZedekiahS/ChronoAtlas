const requiredMaps = [
  ["china-admin-block-map-190-280", "china-block-control-timeline-190-280"],
  ["china-admin-block-map-280-317", "china-block-control-timeline-280-317"],
];

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function checkRange(start, end, id) {
  requireValue(start == null || Number.isInteger(start), `Invalid start year: ${id}`);
  requireValue(end == null || Number.isInteger(end), `Invalid end year: ${id}`);
  requireValue(start == null || end == null || start <= end, `Reversed map years: ${id}`);
}

function checkGeometry(row) {
  let coordinates;
  try { coordinates = JSON.parse(row.coordinates_json); }
  catch { throw new Error(`Invalid geometry JSON: ${row.id}`); }
  requireValue(row.coordinate_system === "wgs84-lonlat", `Unsupported coordinates: ${row.id}`);
  requireValue(["Polygon", "MultiPolygon"].includes(row.geometry_type), `Unsupported geometry type: ${row.id}`);
  const polygons = row.geometry_type === "Polygon" ? [coordinates] : coordinates;
  requireValue(Array.isArray(polygons) && polygons.length > 0, `Empty geometry: ${row.id}`);
  for (const polygon of polygons) {
    requireValue(Array.isArray(polygon) && polygon.length > 0, `Empty polygon: ${row.id}`);
    for (const ring of polygon) {
      requireValue(Array.isArray(ring) && ring.length >= 4, `Invalid ring: ${row.id}`);
      for (const point of ring) {
        requireValue(Array.isArray(point) && point.length === 2
          && Number.isFinite(point[0]) && Math.abs(point[0]) <= 180
          && Number.isFinite(point[1]) && Math.abs(point[1]) <= 90, `Invalid coordinates: ${row.id}`);
      }
      requireValue(ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1], `Unclosed ring: ${row.id}`);
    }
  }
}

// Structural checks only: review status and disputed control are not editorial errors.
export function validateMapData(db) {
  const geometries = new Map(db.prepare("SELECT * FROM map_geometry_datasets").all().map(row => [row.id, row]));
  const features = new Map(db.prepare("SELECT * FROM map_features").all().map(row => [row.id, row]));
  const controls = new Map(db.prepare("SELECT * FROM map_control_datasets").all().map(row => [row.id, row]));
  const controllers = new Map(db.prepare("SELECT * FROM map_controllers").all().map(row => [row.id, row]));
  const geometryFeatures = new Set();
  for (const row of geometries.values()) checkRange(row.time_start, row.time_end, row.id);
  for (const row of features.values()) {
    requireValue(geometries.has(row.dataset_id), `Missing geometry dataset: ${row.id}`);
    for (const field of ["parent_feature_id", "control_feature_id"]) {
      if (row[field]) requireValue(features.get(row[field])?.dataset_id === row.dataset_id, `Invalid ${field}: ${row.id}`);
    }
  }
  for (const row of db.prepare("SELECT * FROM map_feature_geometries").all()) {
    requireValue(features.has(row.feature_id), `Missing geometry feature: ${row.id}`);
    checkGeometry(row);
    geometryFeatures.add(row.feature_id);
  }
  for (const row of features.values()) {
    requireValue(geometryFeatures.has(row.id), `Missing feature geometry: ${row.id}`);
  }
  for (const row of controls.values()) {
    requireValue(geometries.has(row.geometry_dataset_id), `Missing control geometry dataset: ${row.id}`);
    checkRange(row.time_start, row.time_end, row.id);
  }
  for (const row of controllers.values()) {
    requireValue(controls.has(row.control_dataset_id), `Missing controller dataset: ${row.id}`);
  }
  const recordCounts = new Map();
  for (const row of db.prepare("SELECT * FROM map_control_records").all()) {
    const dataset = controls.get(row.control_dataset_id);
    requireValue(Boolean(dataset), `Missing control dataset: ${row.id}`);
    requireValue(features.get(row.feature_id)?.dataset_id === dataset.geometry_dataset_id, `Control feature dataset mismatch: ${row.id}`);
    requireValue(controllers.get(row.controller_id)?.control_dataset_id === row.control_dataset_id, `Controller dataset mismatch: ${row.id}`);
    checkRange(row.start_year, row.end_year, row.id);
    recordCounts.set(row.control_dataset_id, (recordCounts.get(row.control_dataset_id) ?? 0) + 1);
  }
  for (const [geometryId, controlId] of requiredMaps) {
    requireValue(geometries.has(geometryId), `Missing required map geometry dataset: ${geometryId}`);
    requireValue([...features.values()].some(row => row.dataset_id === geometryId), `Empty map geometry dataset: ${geometryId}`);
    requireValue(controls.get(controlId)?.geometry_dataset_id === geometryId, `Missing or mismatched map control dataset: ${controlId}`);
    requireValue(recordCounts.get(controlId) > 0, `Empty map control dataset: ${controlId}`);
  }
}
