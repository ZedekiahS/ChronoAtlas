import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { buildSeedStatements } from "./lib/sqlite-seed-export.mjs";
import { publishSeedBundle } from "./lib/seed-bundle.mjs";
import { buildHistoryDatabase } from "./build-history-db.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const evidencePoolRuntimeTableOrder = [
  "source_works",
  "source_work_contributors",
  "source_work_relations",
  "source_witnesses",
  "source_witness_relations",
  "rights_statements",
  "source_assets",
  "asset_rights",
  "ingest_runs",
  "ingest_run_assets",
  "document_nodes",
  "text_layers",
  "text_revisions",
  "text_anchors",
  "text_alignments",
  "anchor_attributions",
  "ingest_run_text_revisions",
  "witness_active_ingests",
  "calendar_systems",
  "time_spans",
  "extraction_runs",
  "review_decisions",
  "assertion_candidates",
  "assertion_candidate_anchors",
  "source_assertions",
  "assertion_anchors",
  "assertion_entities",
  "assertion_times",
  "assertion_places",
  "assertion_relations",
  "transmission_groups",
  "claim_candidates",
  "claim_candidate_assertions",
  "claims",
  "claim_assertions",
  "claim_entities",
  "claim_times",
  "claim_places",
  "claim_relations",
  "transmission_group_candidates",
  "transmission_group_candidate_members",
  "claim_candidate_source_candidates",
  "event_collection_candidates",
  "event_candidates_v2",
  "event_candidate_claim_candidates",
  "event_records_v2",
  "event_revisions_v2",
  "event_revision_claims_v2",
  "event_collection_records_v2",
  "event_collection_revisions_v2",
  "event_collection_revision_members_v2",
  "content_releases_v2",
  "content_release_items_v2",
  "evidence_packs",
  "evidence_pack_revisions",
  "evidence_pack_documents",
  "evidence_pack_active_revisions",
];

const preferredTableOrder = [
  "corpora",
  "sources",
  "source_i18n",
  "source_passages",
  "source_passage_i18n",
  "persons",
  "person_i18n",
  "person_roles",
  "person_aliases",
  "historical_events",
  "historical_event_i18n",
  "historical_event_people",
  "historical_event_sources",
  "source_mentions",
  "source_mention_i18n",
  "source_mention_people",
  "source_mention_events",
  "source_mention_places",
  "source_mention_tags",
  "person_life_events",
  "person_life_event_i18n",
  "person_life_event_historical_events",
  "person_life_event_source_mentions",
  "person_life_event_source_refs",
  "person_relations",
  "person_relation_i18n",
  "person_relation_events",
  "person_relation_source_mentions",
  "person_relation_source_refs",
  "coverage_status",
  "coverage_status_sources",
  "coverage_status_missing",
  "import_runs",
  "import_batches",
  "import_draft_files",
  "import_evidence_cards",
  "import_event_clusters",
  "import_event_cluster_members",
  "china_admin_block_datasets",
  "china_admin_blocks",
  "china_control_timeline_datasets",
  "china_control_controllers",
  "china_control_records",
  "legacy_runtime_datasets",
  "app_runtime_datasets",
  "map_geometry_datasets",
  "map_features",
  "map_feature_geometries",
  "map_feature_aliases",
  "map_control_datasets",
  "map_controllers",
  "map_control_records",
  "map_control_record_sources",
  "map_feature_sources",
  "map_feature_events",
  "map_feature_entities",
  "civilizations",
  "regions",
  "periods",
  "topics",
  "chronology_eras",
  "chronology_era_aliases",
  "entities",
  "entity_i18n",
  "entity_aliases",
  "entity_relations",
  "events",
  "event_i18n",
  "event_entities",
  "evidence_links",
  "event_import_cards",
  "import_event_cluster_events",
  "evidence_claims",
  "evidence_claim_sources",
  "evidence_claim_subjects",
  "evidence_claim_relations",
  "ai_retrieval_runs",
  "ai_retrieval_items",
  "rag_eval_questions",
  "rag_eval_runs",
  "rag_eval_results",
  "source_passage_entities",
  "search_documents",
  ...evidencePoolRuntimeTableOrder,
];

const coreTables = new Set([
  "corpora",
  "sources",
  "source_i18n",
  "source_passages",
  "source_passage_i18n",
  "persons",
  "person_i18n",
  "person_roles",
  "person_aliases",
  "historical_events",
  "historical_event_i18n",
  "historical_event_people",
  "historical_event_sources",
  "source_mentions",
  "source_mention_i18n",
  "source_mention_people",
  "source_mention_events",
  "source_mention_places",
  "source_mention_tags",
  "person_life_events",
  "person_life_event_i18n",
  "person_life_event_historical_events",
  "person_life_event_source_mentions",
  "person_life_event_source_refs",
  "person_relations",
  "person_relation_i18n",
  "person_relation_events",
  "person_relation_source_mentions",
  "person_relation_source_refs",
  "coverage_status",
  "coverage_status_sources",
  "coverage_status_missing",
  "import_runs",
]);

const runtimeTables = new Set([
  "import_batches",
  "import_draft_files",
  "import_evidence_cards",
  "import_event_clusters",
  "import_event_cluster_members",
  "china_admin_block_datasets",
  "china_admin_blocks",
  "china_control_timeline_datasets",
  "china_control_controllers",
  "china_control_records",
  "legacy_runtime_datasets",
  "app_runtime_datasets",
  "map_geometry_datasets",
  "map_features",
  "map_feature_geometries",
  "map_feature_aliases",
  "map_control_datasets",
  "map_controllers",
  "map_control_records",
  "map_control_record_sources",
  "map_feature_sources",
  "map_feature_events",
  "map_feature_entities",
  "civilizations",
  "regions",
  "periods",
  "topics",
  "chronology_eras",
  "chronology_era_aliases",
  "entities",
  "entity_i18n",
  "entity_aliases",
  "entity_relations",
  "events",
  "event_i18n",
  "event_entities",
  "evidence_links",
  "event_import_cards",
  "import_event_cluster_events",
  "evidence_claims",
  "evidence_claim_sources",
  "evidence_claim_subjects",
  "evidence_claim_relations",
  "ai_retrieval_runs",
  "ai_retrieval_items",
  "rag_eval_questions",
  "rag_eval_runs",
  "rag_eval_results",
  "source_passage_entities",
  "search_documents",
  ...evidencePoolRuntimeTableOrder,
]);

const baseSchemaColumns = new Map([
  ["corpora", ["id", "name", "region", "description"]],
  [
    "sources",
    [
      "id",
      "title",
      "author",
      "type",
      "citation_short",
      "url",
      "language",
      "corpus_id",
      "note",
      "raw_json",
    ],
  ],
  [
    "source_passages",
    [
      "id",
      "source_id",
      "parent_passage_id",
      "locator",
      "sequence",
      "year_start",
      "year_end",
      "text",
      "translation",
      "language",
      "notes",
      "confidence",
      "review_status",
      "raw_json",
    ],
  ],
]);

function quoteSeedIdentifier(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

const runtimeTableSelectSql = new Map([
  ["document_nodes", (tableName, tableInfo) => {
    const columns = tableInfo.map((column) => quoteSeedIdentifier(column.name)).join(", ");
    const table = quoteSeedIdentifier(tableName);
    return `
      WITH RECURSIVE node_hierarchy AS (
        SELECT node.*, 0 AS _seed_depth,
          printf('%010d:%s', node.ordinal, node.id) AS _seed_path
        FROM ${table} node
        WHERE node.parent_id IS NULL
        UNION ALL
        SELECT child.*, parent._seed_depth + 1,
          parent._seed_path || '/' || printf('%010d:%s', child.ordinal, child.id)
        FROM ${table} child
        JOIN node_hierarchy parent ON parent.id = child.parent_id
      )
      SELECT ${columns}
      FROM node_hierarchy
      ORDER BY witness_id COLLATE BINARY ASC, _seed_path COLLATE BINARY ASC
    `;
  }],
]);

function exportGroups(db) {
  const tableRows = db.prepare(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
    ORDER BY name
  `).all();

  const tableNames = tableRows.map((row) => row.name);
  const orderedTables = [
    ...preferredTableOrder.filter((tableName) => tableNames.includes(tableName)),
    ...tableNames.filter((tableName) => !preferredTableOrder.includes(tableName)),
  ];

  const coreStatements = buildSeedStatements(db, {
    orderedTables,
    tables: coreTables,
    label: "Core base tables loaded before migrations",
    baseSchemaColumns,
  });
  const runtimeStatements = buildSeedStatements(db, {
    orderedTables,
    tables: runtimeTables,
    label: "Runtime/map and AI/RAG tables loaded after migrations",
    insertOrReplace: true,
    baseSchemaColumns,
    tableSelectSql: runtimeTableSelectSql,
  });

  return { core: coreStatements, runtime: runtimeStatements };
}

function digestStatements(statements) {
  const hash = createHash("sha256");
  for (const statement of statements) hash.update(statement).update("\n");
  return hash.digest("hex");
}

export async function exportHistorySeed({ dbPath = path.join(rootDir, "db", "chronoatlas.sqlite"),
  outputDir = path.join(rootDir, "db", "seeds") } = {}) {
  const db = new DatabaseSync(path.resolve(rootDir, dbPath), { readOnly: true });
  let groups;
  try {
    db.exec("BEGIN");
    groups = exportGroups(db);
    db.exec("COMMIT");
  } finally {
    db.close();
  }
  const expected = Object.fromEntries(Object.entries(groups).map(([name, statements]) => [name, digestStatements(statements)]));
  const result = await publishSeedBundle({ outputDir: path.resolve(rootDir, outputDir), ...groups,
    validate: seedDir => buildHistoryDatabase({ checkMode: true, seedDir,
      onVerified(restored) {
        const restoredGroups = exportGroups(restored);
        for (const group of ["core", "runtime"]) {
          if (digestStatements(restoredGroups[group]) !== expected[group]) {
            throw new Error(`Restored ${group} seed content differs from exported snapshot; previous export remains active`);
          }
        }
      },
    }),
  });
  console.log(`Verified seed generation activated: ${result.directory}`);
  return result;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const { values } = parseArgs({ options: { db: { type: "string" }, "out-dir": { type: "string" } } });
  await exportHistorySeed({ dbPath: values.db, outputDir: values["out-dir"] });
}
