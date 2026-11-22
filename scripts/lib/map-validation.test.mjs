import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import migrate from "../../db/migrations/011-map-geometry-runtime.mjs";
import { validateMapData } from "./map-validation.mjs";

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  // Deliberately allow broken references so the validator itself is exercised.
  db.exec("PRAGMA foreign_keys=OFF");
  migrate(db);
  for (const [n, period] of ["190-280", "280-317"].entries()) {
    db.prepare("INSERT INTO map_geometry_datasets (id,schema_version,model,label) VALUES (?,1,'test','test')").run(`china-admin-block-map-${period}`);
    db.prepare("INSERT INTO map_features (id,dataset_id,name,feature_type,review_status) VALUES (?,?,?,'commandery','derived-review-needed')")
      .run(`f${n}`, `china-admin-block-map-${period}`, `feature ${n}`);
    db.prepare("INSERT INTO map_feature_geometries (id,feature_id,geometry_type,coordinates_json) VALUES (?,?,'Polygon',?)")
      .run(`g${n}`, `f${n}`, JSON.stringify([[[0,0],[1,0],[1,1],[0,0]]]));
    db.prepare("INSERT INTO map_control_datasets (id,schema_version,model,geometry_dataset_id,label,time_start,time_end) VALUES (?,1,'test',?,'test',190,317)")
      .run(`china-block-control-timeline-${period}`, `china-admin-block-map-${period}`);
    db.prepare("INSERT INTO map_controllers (id,control_dataset_id,label,color) VALUES (?,?,?,'blue')")
      .run(`c${n}`, `china-block-control-timeline-${period}`, `controller ${n}`);
    db.prepare("INSERT INTO map_control_records (id,control_dataset_id,feature_id,controller_id,start_year,end_year,status) VALUES (?,?,?,?,200,220,'contested')")
      .run(`r${n}`, `china-block-control-timeline-${period}`, `f${n}`, `c${n}`);
  }
  return db;
}

test("current maps validate without legacy rows; display fragments need no separate control", t => {
  const db = fixture(t);
  db.exec("INSERT INTO map_features (id,dataset_id,name,feature_type,control_feature_id) SELECT 'fragment',dataset_id,'fragment',feature_type,id FROM map_features WHERE id='f0'");
  db.exec("INSERT INTO map_feature_geometries (id,feature_id,geometry_type,coordinates_json) SELECT 'fragment-g','fragment',geometry_type,coordinates_json FROM map_feature_geometries WHERE id='g0'");
  validateMapData(db);
  assert.equal(db.prepare("SELECT review_status FROM map_features WHERE id='f1'").get().review_status, "derived-review-needed");
});

for (const [name, sql, expected] of [
  ["missing geometry", "DELETE FROM map_feature_geometries WHERE id='g0'", /Missing feature geometry: f0/],
  ["broken reference", "UPDATE map_feature_geometries SET feature_id='missing' WHERE id='g0'", /Missing geometry feature: g0/],
  ["cross-dataset controller", "UPDATE map_control_records SET controller_id='c1' WHERE id='r0'", /Controller dataset mismatch: r0/],
  ["cross-dataset feature", "UPDATE map_control_records SET feature_id='f1' WHERE id='r0'", /Control feature dataset mismatch: r0/],
  ["reversed years", "UPDATE map_control_records SET start_year=221 WHERE id='r0'", /Reversed map years: r0/],
  ["invalid JSON", "UPDATE map_feature_geometries SET coordinates_json='?' WHERE id='g0'", /Invalid geometry JSON: g0/],
  ["open ring", `UPDATE map_feature_geometries SET coordinates_json='[[[0,0],[1,0],[1,1],[0,1]]]' WHERE id='g0'`, /Unclosed ring: g0/],
]) {
  test(`map validation diagnoses ${name}`, t => {
    const db = fixture(t);
    db.exec(sql);
    assert.throws(() => validateMapData(db), expected);
  });
}
