import { Fragment, lazy, StrictMode, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import { curveLinearClosed, line } from "d3-shape";
import type { Feature, FeatureCollection, GeoJsonProperties, Geometry, GeometryCollection as GeoJsonGeometryCollection } from "geojson";
import { feature, merge } from "topojson-client";
import type { GeometryCollection, MultiPolygon as TopoMultiPolygon, Polygon as TopoPolygon, Topology } from "topojson-specification";
import countries110 from "world-atlas/countries-110m.json";
import {
  ArrowLeft,
  BookOpen,
  Box,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Compass,
  Globe2,
  Grid3x3,
  Info,
  Layers,
  Link2,
  MapPinned,
  Maximize,
  Minus,
  Mountain,
  Castle,
  Network,
  Plus,
  Search,
  UserRound,
  UsersRound,
  X,
  Swords,
} from "lucide-react";
import { CaoFamilyAtlas } from "./CaoFamilyAtlas";
import ContentGovernanceWorkbench from "./ContentGovernanceWorkbench";
import ThreeKingdomsHome, { YearRail } from "./reader/ThreeKingdomsHome";
import { romeMapRange, romeProvinces, type RomeProvince } from "./reader/romeMapOverview";
import { focusRange, type FocusRegion } from "./reader/threeKingdomsPeriod";
import MapReadingPanel, { usePublishedRelease, useReaderMapLinks } from "./reader/MapReadingPanel";
import { ReadingRouteNeighbors, ReadingRoutePicker } from "./reader/MapReadingRoutes";
import { focusedReadingView, publishedReadingRoutes, revealMapPoint, stepKey, type PublishedStep } from "./reader/readingRoutes";
import { chinaMapUrl, chinaPlaceUrl, DEFAULT_MAP_VIEW, findMapPlaceMatches, needsMapHistoryEntry, normalizeMapView, readChinaMapLocation, readChinaPlaceLocation, readerLinkForBlock, readingTrailForBlock } from "./reader/navigation";
import { pageResources, type Page } from "./reader/pageResources";
import { attachMapPan } from "./reader/mapPan";
import type { ChinaMapLocation, ChinaMapMode, Panel, ReaderMapLink } from "./reader/navigation";
import ProvinceAffiliation from "./reader/ProvinceAffiliation";
import NortheastPeoplesPanel from "./reader/NortheastPeoplesPanel";
import NortheastMapFill, { NortheastMapNames, northeastLegendFill, northeastNameBounds, northeastPeopleAtPoint } from "./reader/NortheastMapLabels";
import { layoutPlaceLabels, selectCommanderyLabels, type LabelRect } from "./reader/commanderyLabels";
import { commanderyLabelAnchor } from "./reader/commanderyLabelAnchor";
import FrontierMapFills from "./reader/FrontierMapFills";
import { eastSeaLandPath } from "./reader/eastSeaLand";
import chinaCoastUrl from "./assets/terrain/china-map-coast.svg";
import chinaHillshadeUrl from "./assets/terrain/china-hillshade.webp";
import { changedFillKeys, hillshadeImage, placeReadingBlockIndex, placeRoleLabel, placesAt, riverPaths } from "./reader/mapLayers";
import { frontierAreaAt, frontierAreaFill } from "./reader/frontierAreas";
import { isNortheastBlock, northeastPeopleId } from "./reader/northeastPeoples";
import { annualBorderPath, sharedMapEdges } from "./reader/factionBorders";
import { yellowTurbanAccounts, yellowTurbanActivities, yellowTurbanGroups, yellowTurbanPeriodActivities, yellowTurbanUndatedAccounts } from "./reader/yellowTurbans";
import type { DisplayedControl, MapControlStatus } from "./reader/publishedMapControl";
import type { MapYearChange } from "./reader/mapControlAnnual";
import type { MapColorMode } from "./reader/provinces";
import { battleActs, journeyEntry, journeyQuery, journeys, journeyTitle, journeyYear, mainRoutes, needsJourneyEntry, readJourney, type JourneyEntry, type MapJourney } from "./reader/liuBeiItinerary";
import { keep, keepPlace, leftAt, resumeLabel, type BattleMode } from "./reader/battleProgress";
import { battleEntrances, battleInYear, battleMapResult, battleOfEvent, battleResultKeys, battleView, entranceOf, playbackDelay, type BattleMapResult } from "./reader/battleSignposts";
import { yearFirst } from "./reader/yearEvents";
import { BattleCard, BattleFlags, BattleLanding, BattleLine, BattleMark, type MapBattle } from "./reader/BattleEntrances";
import { chinaMapTimelinePeriods, stepTimelineYear, timelinePeriodForYear, timelineRange, timelineTickOffset } from "./reader/timelinePeriods";
import "./styles.css";
import "./archive-context-pages.css";
import AtlasHeader from "./reader/AtlasHeader";
import WorldOverview from "./reader/WorldOverview";
import { getOverviewTimelineEra, overviewMapAvailable, type OverviewPeriod, type OverviewRegionTimeline, type OverviewRegionTimelineEra, type OverviewGlobalAnchor } from "./reader/worldTimeline";
import "./reader/atlas-shell.css";
import "./reader/atlas-maps.css";
import "./reader/commandery-atlas.css";
import "./reader/atlas-library.css";
import "./reader/collector.css";
import "./reader/collector-rome.css";
import "./reader/collector-people.css";

// The overview keeps the clickable outlines and dates, not the two annual atlases.
const mapPlaybackRange = timelineRange(chinaMapTimelinePeriods);
const PersonJourney = lazy(() => import("./reader/LiuBeiJourney").catch(error => {
  console.error("Could not load the journey", error);
  return { default: ({ onExit }: { onExit: () => void }) =>
    <div role="alert">行迹加载失败，请刷新后重试。<button type="button" onClick={onExit}>退出行迹</button></div> };
}));
const RomeProvinceMap = lazy(() => import("./reader/RomeProvinceMap").catch(error => {
  console.error("Could not load the Rome map", error);
  return { default: ({ locale }: { locale: Locale }) =>
    <DataLoadState status="error" label={locale === "zh" ? "罗马地图" : "Rome map"} locale={locale} /> };
}));
type ChinaMapRuntime = typeof import("./reader/chinaMapRuntime");
type JourneyOrigin = { location: ChinaMapLocation; comparison: MapComparisonMode; period: DetailPeriodContext };
type ChinaDataset = { data: FrontendChinaControlDb; atlas: ChinaMapRuntime };
type ChinaAffiliations = Map<string, ReturnType<ChinaMapRuntime["provinceForFeature"]>>;

type Region = "china" | "rome" | "sasanian-persia" | "india";

type EventCategory =
  | "campaign"
  | "politics"
  | "succession"
  | "war"
  | "society"
  | "culture"
  | "economy"
  | "diplomacy"
  | "religion"
  | "frontier";
type EventImportance = "major" | "medium" | "minor" | "detail";
type EventDensity = "major" | "medium" | "detail";
type EventCompareType = "military" | "domestic" | "diplomacy";
type Locale = "zh" | "en";
type PresentationMode = "simple" | "collector";
type RegionalEventLimit = "6" | "12" | "24" | "all";
type ChinaBlockBrowseRegion =
  | "central"
  | "north"
  | "northwest"
  | "southwest"
  | "central-south"
  | "southeast"
  | "far-south"
  | "northeast"
  | "frontier";
type LonLat = [number, number];

type HistoricalEvent = {
  id: string;
  title: string;
  startYear: number;
  endYear: number;
  region: Region;
  locationName?: string | null;
  coordinates?: [number, number] | null;
  category: EventCategory;
  importance?: EventImportance;
  summary: string;
  people: string[];
  personIds?: string[];
  personRoles?: Record<string, string[]>;
  polities: string[];
  relatedEvents: string[];
  relatedEventRefs?: RelatedEventRef[];
  tags: string[];
  confidence: "high" | "medium" | "low";
  sources: string[];
  sourceRefs?: SourceRef[];
  detail?: EventDeepDetail;
  titleZh?: string | null;
  titleEn?: string | null;
  eventLabel?: string;
  places?: string[];
  placeLinks?: Array<{
    id: string;
    label: string;
    role: string;
  }>;
  macroEvent?: string;
  translation?: string;
  mapFeatureIds?: string[];
};

type RelatedEventRef = {
  eventId: string;
  relationType: "editorial" | "possible-duplicate" | "shared-participant" | "same-historical-context" | "same-place-context";
  confidence: "high" | "medium" | "low";
  basis: string;
};

type EventDeepDetail = {
  overview?: string;
  background?: string[];
  process?: string[];
  result?: string[];
  impact?: string[];
  sourceNotes?: string[];
  uncertainty?: string[];
};

type EventImportanceDataset = {
  model: "event-importance";
  defaultImportance: EventImportance;
  records: Array<{
    eventId: string;
    importance: EventImportance;
  }>;
};

type EventDetailTab = "overview" | "background" | "process" | "impact" | "sources";
type CoverageGapFilter = "all" | "below-target" | "missing-event-evidence" | "missing-original" | "period-mismatch";

type SourceRef = {
  sourceId: string;
  locator?: string;
  note?: string;
  quote?: string;
};

type SourceRecord = {
  id: string;
  title: string;
  author: string;
  type: string;
  citationShort: string;
  note: string;
  url?: string;
};

type SourceMention = {
  id: string;
  sourceId: string;
  workTitle: string;
  bookTitle: string;
  chapterTitle: string;
  locator: string;
  year: number | null;
  text: string;
  translation: string | null;
  mentionedPersonIds: string[];
  mentionedEventIds: string[];
  mentionedPlaceIds?: string[];
  tags: string[];
  confidence: "high" | "medium" | "low";
  reviewStatus: "draft" | "reviewed";
  disputeNote?: string | null;
};

type HistoricalPerson = {
  id: string;
  region?: string;
  name: string;
  en?: string;
  aliases?: string[];
  courtesyName: string | null;
  life: string | null;
  birthYear?: number | null;
  deathYear?: number | null;
  primaryPolity: string;
  roles: string[];
  summary: string;
  sourceRefs: SourceRef[];
};

type PersonLifeEvent = {
  id: string;
  personId: string;
  year: number | null;
  endYear?: number | null;
  displayYear: string;
  type:
    | "birth"
    | "accession"
    | "abdication"
    | "campaign"
    | "crisis"
    | "death"
    | "deposition"
    | "diplomacy"
    | "later-tradition"
    | "office"
    | "politics"
    | "reform"
    | "religion"
    | "reign"
    | "service"
    | "strategy"
    | "turning-point"
    | "war";
  title: string;
  summary: string;
  relatedEventIds: string[];
  sourceMentionIds?: string[];
  confidence: "high" | "medium" | "low";
  sourceRefs: SourceRef[];
};

type PersonRelation = {
  id: string;
  sourcePersonId: string;
  targetPersonId: string;
  type: string;
  startYear?: number;
  endYear?: number;
  summary: string;
  relatedEventIds?: string[];
  sourceRefs: SourceRef[];
};

type FocusLifeEvent = {
  inferred: boolean;
  lifeEvent: PersonLifeEvent;
  person: HistoricalPerson;
  rank: number;
};

type PersonAnnualActivity = {
  endYear: number;
  id: string;
  source: "life-event" | "event";
  startYear: number;
  summary: string;
  title: string;
};

type PersonAnnualTimelineItem = {
  activities: PersonAnnualActivity[];
  endYear: number;
  inferredFrom?: PersonAnnualActivity;
  startYear: number;
};

type ThreeKingdomsFilter = "all" | "cao-wei" | "shu-han" | "sun-wu" | "late-han" | "war" | "politics";
type PersonIndexFilter = "all" | "cao-wei" | "shu-han" | "sun-wu" | "late-han" | "rome" | "sasanian-persia";
type PersonRoleFilter = "all" | "ruler" | "military" | "strategist" | "civil" | "scholar" | "religion" | "family";
type PlaceScopeFilter = "all" | "continent" | "country" | "region" | "local";
type PlaceLevelFilter = "all" | "province" | "commandery" | "county-seat";
type AgeRegionFilter = "all" | "china" | "rome" | "sasanian-persia" | "india";

type EvidenceRegionFilter = "all" | Region;
type EvidenceGraphPanelFilter = "all" | "claims" | "sources" | "subjects";
type EvidenceGraphClaimStatusFilter = "all" | "reviewed" | "draft" | "disputed";
type EvidenceSourceWorkFilter =
  | "all"
  | "sanguozhi"
  | "hanshu"
  | "houhanshu"
  | "jinshu"
  | "zztj"
  | "herodian"
  | "cassius-dio"
  | "historia-augusta"
  | "zosimus"
  | "eutropius"
  | "skz"
  | "kartir"
  | "paikuli";

type AgePerson = {
  id: string;
  name: string;
  aliases?: string[];
  region: AgeRegionFilter;
  polity: string;
  roles: string[];
  birthYear: number;
  birthYearRange?: {
    min: number;
    max: number;
  };
  deathYear?: number | null;
  summary: string;
  source: "person-index" | "age-supplement";
  agePrecision: "exact" | "estimated";
  ageNote?: string;
};

type PersonIndexItem = {
  id: string;
  name: string;
  aliases?: string[];
  courtesyName: string | null;
  life: string | null;
  primaryPolity: string;
  roles: string[];
  summary: string;
  source: "person-index" | "age-supplement";
  region: AgeRegionFilter;
  birthYear?: number;
  deathYear?: number | null;
  activityStartYear?: number;
  activityEndYear?: number;
};

type PersonPeriodRelevance = "active" | "earlier-context" | "later-context" | "life-context";

type EvidenceSearchResult = {
  id: string;
  searchDocumentId: string;
  chunkIndex: number;
  subjectTable: string;
  subjectId: string;
  title: string;
  snippet: string;
  language: string | null;
  regionId: string | null;
  periodId: string | null;
  topicId: string | null;
  timeStart: number | null;
  timeEnd: number | null;
  tokenEstimate: number;
  reviewStatus: string;
  rankBucket: number;
  sourceId?: string | null;
  sourceTitle?: string | null;
  locator?: string | null;
  quote?: string | null;
  translation?: string | null;
  confidence?: "high" | "medium" | "low" | null;
  disputeNote?: string | null;
  peopleCore?: string[];
  peopleMentioned?: string[];
  places?: string[];
  eventLabel?: string | null;
  macroEvent?: string | null;
  factType?: string | null;
  entities: Array<{
    id: string;
    entityType: string;
    label: string;
    regionId: string | null;
    role: string;
  }>;
};

type EvidenceDisplayItem =
  | { kind: "result"; result: EvidenceSearchResult }
  | {
      kind: "collapsed-event";
      key: string;
      eventTitle: string;
      regionId: string | null;
      timeStart: number | null;
      hiddenCount: number;
    }
  | {
      kind: "collapsed-source";
      key: string;
      sourceId: string | null;
      sourceTitle: string;
      timeStart: number | null;
      hiddenCount: number;
    };

type SourceLibraryChronology = {
  granularity?: string | null;
  method?: string | null;
  yearStart?: number | null;
  yearEnd?: number | null;
  note?: string | null;
} | null;

type SourceLibrarySource = {
  id: string;
  title: string;
  author: string | null;
  type: string;
  citationShort: string | null;
  url: string | null;
  language: string | null;
  note: string | null;
  passageCount: number;
  yearStart: number | null;
  yearEnd: number | null;
  textLength: number | null;
  peizhuPassageCount: number;
  chronology: SourceLibraryChronology;
};

type SourceLibraryPassage = {
  id: string;
  locator: string;
  sequence: number | null;
  yearStart: number | null;
  yearEnd: number | null;
  text: string;
  translation: string | null;
  notes: string | null;
  confidence: "high" | "medium" | "low" | string;
  reviewStatus: string;
  chronology: SourceLibraryChronology;
  hasPeiAnnotation: boolean;
};

type SourceLibraryListResult = {
  sources: SourceLibrarySource[];
  limit: number;
  offset: number;
};

type SourceLibraryDetailResult = {
  source: Omit<SourceLibrarySource, "passageCount" | "yearStart" | "yearEnd" | "textLength" | "peizhuPassageCount">;
  passages: SourceLibraryPassage[];
  query: string;
};

type EvidenceGraphEvent = {
  schemaVersion: number;
  purpose: "frontend-evidence-graph-event" | "frontend-evidence-graph-person";
  event?: {
    id: string;
    title: string;
    display_time: string | null;
    region_id: Region | string;
    time_start: number | null;
    time_end: number | null;
    summary: string | null;
    confidence: string;
    review_status: string;
  };
  person?: {
    id: string;
    entity_type: string;
    label: string;
    region_id: Region | string | null;
    time_start: number | null;
    time_end: number | null;
    summary: string | null;
    confidence: string;
    review_status: string;
  };
  events?: Array<{
    id: string;
    title: string;
    display_time: string | null;
    region_id: Region | string;
    time_start: number | null;
    time_end: number | null;
    summary: string | null;
  }>;
  claims: Array<{
    id: string;
    claimType: string;
    statement: string;
    statementZh: string;
    statementEn: string | null;
    timeStart: number | null;
    timeEnd: number | null;
    regionId: string | null;
    periodId: string | null;
    confidence: string;
    reviewStatus: string;
    disputeStatus: string;
  }>;
  sources: Array<{
    claimId: string;
    sourceId: string | null;
    sourceTitle: string | null;
    citationShort: string | null;
    url: string | null;
    mentionId: string | null;
    passageId: string | null;
    locator: string | null;
    quote: string | null;
    translation: string | null;
    sourceRole: string;
    confidence: string;
  }>;
  subjects: Array<{
    claimId: string;
    subjectTable: string;
    subjectId: string;
    subjectRole: string;
    sortOrder: number;
    entityType: string | null;
    label: string;
    regionId: string | null;
  }>;
  summary: {
    claims: number;
    sources: number;
    linkedSubjects: number;
    linkedEvents?: number;
    reviewedClaims: number;
  };
};

type AiRetrieveItem = {
  rank: number;
  subjectTable?: string | null;
  subjectId?: string | null;
  searchDocumentId?: string | null;
  chunkId?: string | null;
  sourceId?: string | null;
  sourceTitle?: string | null;
  citationShort?: string | null;
  locator?: string | null;
  quote?: string | null;
  translation?: string | null;
  evidenceRole?: string | null;
  confidence?: "high" | "medium" | "low" | null;
  regionId?: string | null;
  timeStart?: number | null;
  timeEnd?: number | null;
  title?: string | null;
  snippet?: string | null;
  score?: number | null;
  reason?: string | null;
};

type AiRetrieveResult = {
  schemaVersion: number;
  purpose: "ai-retrieve";
  runId: string;
  question: string;
  locale: Locale;
  context: {
    eventId: string | null;
    personId: string | null;
    entityId: string | null;
    region: string | null;
    year: number | null;
    sourceId: string | null;
  };
  queryPlan: {
    strategy: string;
    steps: string[];
  };
  items: AiRetrieveItem[];
  warnings: string[];
};

type AiEvidenceAnswerResult = {
  schemaVersion: number;
  purpose: "ai-evidence-answer";
  answerId?: string;
  runId: string;
  provider: string | null;
  model: string | null;
  answer: string;
  citations: Array<{
    ref: string;
    rank: number;
    sourceId: string | null;
    sourceTitle: string | null;
    locator: string | null;
    subjectTable: string | null;
    subjectId: string | null;
    quote: string | null;
    translation: string | null;
    confidence: string | null;
  }>;
  warnings: string[];
  retrieval: AiRetrieveResult;
  qualityChecks?: {
    passed: boolean;
    grade?: "green" | "yellow" | "red";
    status?: "pass" | "review" | "fail";
    score?: number;
    citedRefs: string[];
    internalEvidenceCitationCount: number;
    missingCitationRefs: string[];
    unusedEvidenceRefs: string[];
    uncitedClaimSamples: string[];
    backgroundKnowledgeMentioned: boolean;
    externalWebSourceCount: number;
    warnings: string[];
  };
};

type AiAnswerHistoryItem = {
  id: string;
  runId: string;
  createdAt: string;
  question: string;
  locale: Locale;
  context: AiRetrieveResult["context"];
  queryPlan: AiRetrieveResult["queryPlan"] | Record<string, unknown>;
  answer: string;
  citations: AiEvidenceAnswerResult["citations"];
  citationCount: number;
  confidence: string | null;
  warnings: string[];
  provider: string | null;
  model: string | null;
  qualityChecks: AiEvidenceAnswerResult["qualityChecks"] | null;
};

type AiAnswerHistoryResult = {
  answers: AiAnswerHistoryItem[];
  total: number;
  limit: number;
  offset: number;
};

type RagEvalRunSummary = {
  id: string;
  createdAt: string;
  provider: string | null;
  model: string | null;
  retrievalStrategy: string;
  questionSetId: string;
  resultCount: number;
  averageScore: number | null;
  failureCount: number;
};

type RagEvalRunDetail = {
  run: {
    id: string;
    createdAt: string;
    provider: string | null;
    model: string | null;
    retrievalStrategy: string;
    questionSetId: string;
  };
  summary: {
    results: number;
    averageScore: number | null;
    failures: number;
  };
  results: Array<{
    questionId: string;
    questionZh: string;
    questionEn: string | null;
    questionType: string;
    regionId: string | null;
    periodId: string | null;
    expectedSubjectTable: string | null;
    expectedSubjectId: string | null;
    retrievalRunId: string | null;
    scoreTotal: number;
    scoreRetrieval: number;
    scoreCitation: number;
    scoreFactuality: number;
    scoreCoverage: number;
    scoreNoHallucination: number;
    failureType: string | null;
    judgeNote: string | null;
    raw: {
      expectedClaims?: string[];
      expectedSources?: string[];
      retrievedSources?: string[];
      retrievedSubjects?: string[];
      queryPlan?: { strategy?: string; steps?: string[] };
    };
  }>;
};

type RegionInfo = {
  id: Region;
  label: string;
  accent: string;
  eras: RegionEra[];
};

type RegionEra = {
  startYear: number;
  endYear: number;
  title: string;
  summary: string;
  boundaryType: "effective-control" | "nominal" | "cultural-influence";
  confidence: "high" | "medium" | "low";
  boundary?: LonLat[];
  boundaryGroups?: BoundaryGroup[];
  sources: unknown[];
};

type BoundaryGroup = {
  id: string;
  label: string;
  boundaryType: "effective-control" | "nominal" | "cultural-influence";
  confidence: "high" | "medium" | "low";
  boundary: LonLat[];
};


type DetailPeriodContext = {
  title: string;
  summary: string;
  startYear: number;
  endYear: number;
  timelineId: string;
  regionId: Region;
  regionLabel: string;
  color: string;
};

type HistoricalTheme = {
  id: string;
  labelZh: string;
  labelEn: string;
  accent: string;
  deep: string;
  paper: string;
};

type CollectorPalette = {
  canvas: string;
  canvasSoft: string;
  surface: string;
  surfaceRaised: string;
  surfaceDeep: string;
  line: string;
  foil: string;
  foilBright: string;
  mark: string;
  text: string;
  muted: string;
};

const worldUnityTheme: HistoricalTheme = {
  id: "world-unity",
  labelZh: "寰宇典藏 · 天下大同",
  labelEn: "World Archive · One Realm",
  accent: "#a68d60",
  deep: "#675638",
  paper: "#eee7d8",
};

type ChinaPolity = BoundaryGroup & {
  accent: string;
  capitalName: string;
  capital: LonLat;
  center: LonLat;
  summary: string;
};

type ChinaMapLayer = {
  id: string;
  label: string;
  view: {
    northWest: LonLat;
    southEast: LonLat;
    padding: number;
  };
  eras: ChinaMapEra[];
  cities: Array<{
    id: string;
    label: string;
    kind: "capital" | "major" | "frontier";
    coordinates: LonLat;
    polity: string;
  }>;
  sources: string[];
};

type ChinaMapEra = {
  startYear: number;
  endYear: number;
  title: string;
  summary: string;
  polities: ChinaPolity[];
  frontierZones?: BoundaryGroup[];
};

type ChinaBlockLevel = "province" | "commandery" | "county-seat";
type ChinaControlStatus = MapControlStatus;
type ChinaBlockGeometry = {
  type: "Polygon";
  coordinates: LonLat[][];
};

type ChinaBlock = {
  id: string;
  canonicalBlockId?: string;
  name: string;
  controlBlockId?: string;
  level: ChinaBlockLevel;
  parent: string | null;
  center: LonLat;
  geometry: ChinaBlockGeometry;
  confidence: "high" | "medium" | "low";
  approximate: boolean;
  sources: string[];
};

type ChinaAdminBlocksDataset = {
  schemaVersion: number;
  model: string;
  range: [number, number];
  notes: string;
  blocks: ChinaBlock[];
};

type ChinaController = {
  id: string;
  color: string;
};

type ChinaControlRecord = {
  blockId: string;
  startYear: number;
  endYear: number;
  controller: string;
  status: ChinaControlStatus;
  confidence: "high" | "medium" | "low";
  sources: string[];
};

type ChinaControlTimeline = {
  schemaVersion: number;
  model: string;
  range: [number, number];
  keyYears: number[];
  controllers: ChinaController[];
  records: ChinaControlRecord[];
};

type FrontendChinaControlDb = {
  adminBlocks: ChinaAdminBlocksDataset;
  controlTimeline: ChinaControlTimeline;
};

type FrontendPeopleIndexDb = {
  persons: HistoricalPerson[];
  personLifeEvents: PersonLifeEvent[];
  personRelations: PersonRelation[];
};

type FrontendPersonDetailDb = {
  personId: string;
  personEvents: HistoricalEvent[];
};

type FrontendSourcesDb = {
  sources: SourceRecord[];
  sourceMentions?: SourceMention[];
};

type FrontendSourceMentionsDb = {
  sourceMentions: SourceMention[];
};

type FrontendRegionsDb = {
  generatedFrom?: string;
  regions: RegionInfo[];
};

type FrontendPeriodOverviewDb = {
  schemaVersion: number;
  model: "period-overview";
  range?: [number, number];
  overviewYearMin?: number;
  overviewYearMax?: number;
  periods?: OverviewPeriod[];
  regionTimelines?: OverviewRegionTimeline[];
  globalAnchors?: OverviewGlobalAnchor[];
  regionCoordinates?: Record<string, LonLat>;
  periodRegionCoordinates?: Record<string, Record<string, LonLat>>;
  regionZoneSizes?: Record<string, { width: number; height: number; rotate?: number }>;
};

type CoverageRegion = {
  id: Exclude<Region, "india">;
  label: string;
  expectedPeriodIds: string[];
  minimums: {
    events: number;
    entities: number;
    evidence: number;
  };
  metrics: {
    events: number;
    eventsWithEvidence: number;
    peopleEntities: number;
    peopleWithEvidence: number;
    participantNames: number;
    evidenceDocuments: number;
    evidenceWithSource: number;
    evidenceMissingOriginal: number;
    periodMismatch: number;
  };
  gaps: string[];
  missingEvidenceEvents: Array<{ id: string; title: string; year: number | null }>;
  missingOriginalExamples: Array<{ id: string; title: string; year: number | null }>;
};

type CoverageTemplateAudit = {
  purpose: "period-template-audit-190-310";
  pass: boolean;
  metrics: {
    events: Record<string, number>;
    people: Record<string, number>;
    eventEvidenceLinks: Record<string, number>;
    evidenceClaims: Record<string, number>;
    ragQuestions: number;
    latestRagRun: {
      id: string | null;
      created_at: string | null;
      total_questions: number;
      passed_questions: number;
      failed_questions: number;
      average_score: number | null;
    } | null;
    mapControlRecords: number;
  };
  thresholds: Record<string, unknown>;
  checks: Array<{
    id: string;
    label: string;
    actual: number;
    threshold: number;
    pass: boolean;
  }>;
};

type FrontendCoverageDb = {
  schemaVersion: number;
  purpose: "frontend-coverage-190-310" | "frontend-coverage-310-589";
  range: [number, number];
  generatedAt: string;
  templateAudit?: CoverageTemplateAudit;
  regions: CoverageRegion[];
};

type FrontendMapGeometryDebugDb = {
  purpose: "frontend-map-geometry-debug";
  dataset: {
    id: string;
    label: string;
    model: string;
    time_start: number | null;
    time_end: number | null;
    review_status: string;
  };
  controlDataset: {
    id: string;
    label: string;
    model: string;
    time_start: number;
    time_end: number;
    review_status: string;
  } | null;
  summary: {
    features: number;
    geometries: number;
    sources: number;
    controllers: number;
    controlRecords: number;
    controlSources: number;
  };
  features: Array<{
    id: string;
    name: string;
    feature_type: string;
    admin_level: string | null;
    parent_feature_id: string | null;
    control_feature_id: string | null;
    confidence: string;
    approximate: number;
    min_lon: number | null;
    min_lat: number | null;
    max_lon: number | null;
    max_lat: number | null;
    geometry_type: string | null;
    point_count: number | null;
    ring_count: number | null;
    control_record_count: number;
    source_count: number;
  }>;
  displayFeatures?: Array<{
    id: string;
    name: string;
    featureType: string;
    confidence: string;
    approximate: number;
    center: [number, number] | null;
    bounds: [number, number, number, number] | null;
    geometryType: string | null;
    coordinates: number[][][] | null;
    activeControl: {
      controller_id: string;
      controller: string;
      color: string;
      start_year: number;
      end_year: number;
      confidence: string;
    } | null;
  }>;
  selectedYear?: number | null;
  controllers: Array<{ id: string; label: string; color: string; sort_order: number }>;
  controlRecords: Array<{
    id: string;
    feature_id: string;
    feature_name: string | null;
    controller: string;
    start_year: number;
    end_year: number;
    status: string;
    confidence: string;
    source_count: number;
  }>;
  sourceSamples: Array<{
    feature_id: string;
    source_role: string;
    note: string | null;
    confidence: string;
  }>;
};

type NaturalEarthPhysical = {
  source: string;
  license: string;
  sourceUrls: Record<string, string>;
  bbox: {
    west: number;
    south: number;
    east: number;
    north: number;
  };
  land: FeatureCollection<Geometry, GeoJsonProperties>;
  rivers: FeatureCollection<Geometry, GeoJsonProperties>;
  lakes: FeatureCollection<Geometry, GeoJsonProperties>;
  geographyRegions: FeatureCollection<Geometry, GeoJsonProperties>;
};

let eventImportanceDataset: EventImportanceDataset = {
  model: "event-importance",
  defaultImportance: "medium",
  records: [],
};
const emptyChinaMap: ChinaMapLayer = {
  id: "china-three-kingdoms-180-280",
  label: "China Three Kingdoms map",
  view: {
    northWest: [78, 50],
    southEast: [132, 16],
    padding: 18,
  },
  eras: [],
  cities: [],
  sources: [],
};
const emptyFeatureCollection: FeatureCollection<Geometry, GeoJsonProperties> = {
  type: "FeatureCollection",
  features: [],
};
const emptyNaturalEarthChinaPhysical: NaturalEarthPhysical = {
  source: "Natural Earth 10m physical vectors via natural-earth-vector GeoJSON",
  license: "Public domain",
  sourceUrls: {},
  bbox: {
    west: 76,
    south: 15,
    east: 134,
    north: 51,
  },
  land: emptyFeatureCollection,
  rivers: emptyFeatureCollection,
  lakes: emptyFeatureCollection,
  geographyRegions: emptyFeatureCollection,
};
const emptyPeopleIndexDb: FrontendPeopleIndexDb = {
  persons: [],
  personLifeEvents: [],
  personRelations: [],
};
const emptySourcesDb: FrontendSourcesDb = {
  sources: [],
  sourceMentions: [],
};
const emptyChinaControlDb: FrontendChinaControlDb = {
  adminBlocks: {
    schemaVersion: 1,
    model: "china-admin-block-map",
    range: [190, 280],
    notes: "",
    blocks: [],
  },
  controlTimeline: {
    schemaVersion: 1,
    model: "china-block-control-timeline",
    range: [190, 280],
    keyYears: [],
    controllers: [],
    records: [],
  },
};
const emptyHistoricalEvent: HistoricalEvent = {
  id: "__empty__",
  title: "数据加载中",
  startYear: 220,
  endYear: 220,
  region: "china",
  category: "politics",
  summary: "正在载入事件记载。",
  people: [],
  polities: [],
  relatedEvents: [],
  tags: [],
  confidence: "medium",
  sources: [],
};
const emptyRegionEra: RegionEra = {
  startYear: 190,
  endYear: 310,
  title: "",
  summary: "",
  boundaryType: "effective-control",
  confidence: "low",
  boundary: [],
  sources: [],
};
const emptyRegions: RegionInfo[] = [
  { id: "china", label: "中国", accent: "#5b9279", eras: [emptyRegionEra] },
  { id: "rome", label: "罗马", accent: "#5b6fbb", eras: [emptyRegionEra] },
  { id: "sasanian-persia", label: "萨珊", accent: "#9a7a2f", eras: [emptyRegionEra] },
  { id: "india", label: "印度", accent: "#b56b4d", eras: [emptyRegionEra] },
];
let regions = emptyRegions;
let chinaSources: SourceRecord[] = [];
let chinaSourceMentions: SourceMention[] = [];
let chinaSourceById = new Map<string, SourceRecord>();
let chinaSourceMentionById = new Map<string, SourceMention>();
let chinaPersons: HistoricalPerson[] = [];
let chinaPersonLifeEvents: PersonLifeEvent[] = [];
let chinaPersonRelations: PersonRelation[] = [];
let chinaPersonById = new Map<string, HistoricalPerson>();
let eventImportanceById = new Map<string, EventImportance>();
type WorldAtlasTopology = Topology<{ countries: GeometryCollection; land: GeometryCollection }>;

const atlas = countries110 as unknown as WorldAtlasTopology;
const world = feature(atlas, atlas.objects.countries) as FeatureCollection<Geometry>;
const countries = world.features as Array<Feature<Geometry>>;
const projection = geoNaturalEarth1().fitExtent(
  [
    [28, 24],
    [972, 496],
  ],
  { type: "Sphere" },
);
const path = geoPath(projection);
const graticulePath = path(geoGraticule10());
const spherePath = path({ type: "Sphere" });
const worldViewBox = "0 0 1000 520";
const chinaViewBox = getProjectedViewBox([90, 45], [130, 18], 18);

const categoryLabels: Record<EventCategory, string> = {
  campaign: "战役",
  politics: "政治",
  succession: "继承废立",
  war: "战争",
  society: "社会",
  culture: "文化",
  economy: "经济",
  diplomacy: "外交",
  religion: "宗教",
  frontier: "边境",
};

const chinaMapModes: Array<{
  id: ChinaMapMode;
  label: string;
  Icon: typeof Layers;
}> = [
  { id: "political", label: "郡界", Icon: Grid3x3 },
  { id: "terrain", label: "自然地理", Icon: Mountain },
  { id: "three-d", label: "3D", Icon: Box },
];

const threeKingdomsFilters: Array<{
  id: ThreeKingdomsFilter;
  label: string;
}> = [
  { id: "all", label: "全部" },
  { id: "cao-wei", label: "曹魏线" },
  { id: "shu-han", label: "蜀汉线" },
  { id: "sun-wu", label: "孙吴线" },
  { id: "late-han", label: "汉末群雄" },
  { id: "war", label: "战役" },
  { id: "politics", label: "政治更替" },
];

const personIndexFilters: Array<{
  id: PersonIndexFilter;
  label: string;
  terms: string[];
}> = [
  { id: "all", label: "全部人物", terms: [] },
  { id: "cao-wei", label: "曹魏线", terms: ["曹操集团", "曹魏", "曹操", "曹丕", "司马"] },
  { id: "shu-han", label: "蜀汉线", terms: ["刘备集团", "蜀汉", "刘备", "诸葛亮", "关羽", "张飞", "刘禅"] },
  { id: "sun-wu", label: "孙吴线", terms: ["孙吴", "江东", "孙权", "周瑜", "鲁肃", "吕蒙", "陆逊"] },
  {
    id: "late-han",
    label: "汉末群雄",
    terms: ["东汉", "汉末", "袁绍", "袁术", "董卓", "吕布", "刘表", "刘璋", "张鲁", "公孙瓒", "黄巾"],
  },
  { id: "rome", label: "罗马", terms: ["罗马", "皇帝", "塞维鲁", "奥勒良", "戴克里先", "瓦勒良"] },
  { id: "sasanian-persia", label: "萨珊", terms: ["萨珊", "波斯", "沙普尔", "阿尔达希尔", "纳尔塞", "摩尼", "卡尔提尔"] },
];

const personRoleFilters: Array<{
  id: PersonRoleFilter;
  label: string;
  terms: string[];
}> = [
  { id: "all", label: "全部性质", terms: [] },
  { id: "ruler", label: "君主/执政者", terms: ["君主", "皇帝", "帝", "王", "主", "执政", "摄政", "统治者", "emperor", "king", "ruler", "augustus", "caesar", "shah"] },
  { id: "military", label: "武将/统帅", terms: ["武将", "将", "将军", "统帅", "军事", "都督", "军阀", "commander", "general", "military"] },
  { id: "strategist", label: "谋士/战略", terms: ["谋士", "谋臣", "策士", "战略", "参谋", "军师", "advisor", "strategist"] },
  { id: "civil", label: "文臣/官僚", terms: ["文臣", "官僚", "政治", "行政", "内政", "尚书", "刺史", "太守", "minister", "official", "administrator"] },
  { id: "scholar", label: "学者/史家", terms: ["学者", "史家", "文学", "经学", "史官", "writer", "historian", "scholar"] },
  { id: "religion", label: "宗教/思想", terms: ["宗教", "思想", "僧", "道", "祭司", "摩尼", "神学", "priest", "religion", "prophet"] },
  { id: "family", label: "后妃/宗室", terms: ["后妃", "皇后", "宗室", "外戚", "公主", "太子", "queen", "empress", "dynasty", "family"] },
];

const placeLevelFilters: Array<{ id: PlaceLevelFilter; label: string }> = [
  { id: "all", label: "全部层级" },
  { id: "province", label: "州级区块" },
  { id: "commandery", label: "郡国" },
  { id: "county-seat", label: "重点县治" },
];

const placeScopeFilters: Array<{ id: PlaceScopeFilter; label: string }> = [
  { id: "all", label: "全部地理" },
  { id: "continent", label: "大陆/宏区" },
  { id: "country", label: "国家/政权" },
  { id: "region", label: "区域" },
  { id: "local", label: "郡县/省份" },
];

const placeTimelineMeta: Record<string, { kind: PlaceScopeFilter; areaId: string; areaLabel: string; label?: string }> = {
  china: { kind: "country", areaId: "china", areaLabel: "中国", label: "中国" },
  rome: { kind: "country", areaId: "rome", areaLabel: "罗马", label: "罗马" },
  "sasanian-persia": { kind: "country", areaId: "sasanian-persia", areaLabel: "萨珊", label: "萨珊" },
  india: { kind: "country", areaId: "india", areaLabel: "印度", label: "印度" },
  "central-asia": { kind: "region", areaId: "central-asia", areaLabel: "中亚", label: "中亚" },
  mediterranean: { kind: "region", areaId: "mediterranean", areaLabel: "地中海", label: "地中海" },
};

const geographyMacroPlaces = [
  {
    id: "macro-eurasia",
    kind: "continent" as PlaceScopeFilter,
    areaId: "eurasia",
    areaLabel: "欧亚大陆",
    label: "欧亚大陆",
    summary: "当前世界总览的主轴集中在欧亚大陆，便于把中国、罗马、萨珊、中亚和地中海世界放在同一空间框架里比较。",
    meta: ["大陆/宏区", "跨文明通道", "世界总览"],
  },
  {
    id: "macro-east-asia",
    kind: "continent" as PlaceScopeFilter,
    areaId: "east-asia",
    areaLabel: "东亚",
    label: "东亚",
    summary: "中国主时间线所在的核心区域，后续会承载州、郡、县治、山川和交通路线等更细地理层。",
    meta: ["大陆/宏区", "中国主线", "郡县地图"],
  },
  {
    id: "macro-mediterranean-west-asia",
    kind: "continent" as PlaceScopeFilter,
    areaId: "mediterranean-west-asia",
    areaLabel: "地中海-西亚",
    label: "地中海-西亚",
    summary: "罗马、萨珊、帕尔米拉和近东边境互动的空间框架，适合之后承载省份、边境、道路与军区信息。",
    meta: ["大陆/宏区", "罗马东线", "萨珊对照"],
  },
];

const eventDetailTabs: Array<{
  id: EventDetailTab;
  label: string;
}> = [
  { id: "overview", label: "概览" },
  { id: "background", label: "背景" },
  { id: "process", label: "经过" },
  { id: "impact", label: "影响" },
  { id: "sources", label: "史料" },
];

const defaultDetailYearMin = 190;
const defaultDetailYearMax = 310;
const worldComparisonRegionOrder: Region[] = ["china", "rome", "sasanian-persia"];
const worldPrimaryComparisonRegionOrder: Region[] = ["china", "rome"];
const worldMapRegionOrder: Region[] = ["china", "rome", "sasanian-persia"];
const secondaryTimelineParents: Record<string, string> = {
  "central-asia": "rome",
};
const evidenceSourceWorkFilters: Array<{ id: EvidenceSourceWorkFilter; label: { zh: string; en: string } }> = [
  { id: "all", label: { zh: "全部史书", en: "All texts" } },
  { id: "sanguozhi", label: { zh: "三国志", en: "Sanguozhi" } },
  { id: "hanshu", label: { zh: "汉书", en: "Han Shu" } },
  { id: "houhanshu", label: { zh: "后汉书", en: "Hou Han Shu" } },
  { id: "jinshu", label: { zh: "晋书", en: "Jin Shu" } },
  { id: "zztj", label: { zh: "资治通鉴", en: "Zizhi Tongjian" } },
  { id: "herodian", label: { zh: "Herodian", en: "Herodian" } },
  { id: "cassius-dio", label: { zh: "Cassius Dio", en: "Cassius Dio" } },
  { id: "historia-augusta", label: { zh: "Historia Augusta", en: "Historia Augusta" } },
  { id: "zosimus", label: { zh: "Zosimus", en: "Zosimus" } },
  { id: "eutropius", label: { zh: "Eutropius", en: "Eutropius" } },
  { id: "skz", label: { zh: "ŠKZ", en: "SKZ" } },
  { id: "kartir", label: { zh: "Kartir", en: "Kartir" } },
  { id: "paikuli", label: { zh: "Paikuli", en: "Paikuli" } },
];
const sourceLibraryPassagesPerPage = 4;
const chinaFocusPersonIds = ["cao-cao", "sun-quan", "liu-bei"];
let overviewYearMin = -900;
let overviewYearMax = 1912;
let overviewPeriods: OverviewPeriod[] = [];
let overviewRegionTimelines: OverviewRegionTimeline[] = [];
let overviewGlobalAnchors: OverviewGlobalAnchor[] = [];
let overviewRegionCoordinates: Record<string, LonLat> = {};
let overviewPeriodRegionCoordinates: Record<string, Record<string, LonLat>> = {};

const emptyOverviewPeriod: OverviewPeriod = {
  id: "runtime-loading",
  title: "Overview loading",
  startYear: -900,
  endYear: 1912,
  color: "#6f766d",
  status: "background",
  focusRegions: [],
  context: [],
  snapshotYears: [-900],
  summary: "Overview period data is loading from the API.",
};
const ageRegionFilters: Array<{ id: AgeRegionFilter; label: string }> = [
  { id: "all", label: "全部" },
  { id: "china", label: "中国" },
  { id: "rome", label: "罗马" },
  { id: "sasanian-persia", label: "萨珊" },
];

const ageSupplementPeople: AgePerson[] = [];

const eventImportanceLabels: Record<EventImportance, string> = {
  major: "大型事件",
  medium: "中型事件",
  minor: "小型事件",
  detail: "细节事件",
};

const eventDensityOptions: Array<{ id: EventDensity; label: string; shortLabel: string }> = [
  { id: "major", label: "主线", shortLabel: "大" },
  { id: "medium", label: "中等", shortLabel: "中" },
  { id: "detail", label: "详细", shortLabel: "详" },
];

const eventCompareTypes: Array<{
  id: EventCompareType;
  label: string;
  hint: string;
}> = [
  { id: "military", label: "军事", hint: "战役、围攻、征伐、军事失败" },
  { id: "domestic", label: "内政", hint: "继承、禅让、政变、政策与统治调整" },
  { id: "diplomacy", label: "外交", hint: "跨政权谈判、联盟、边境冲突与和约" },
];

const coverageGapFilters: Array<{ id: CoverageGapFilter; label: Record<Locale, string> }> = [
  { id: "all", label: { zh: "全部", en: "All" } },
  { id: "below-target", label: { zh: "未达标", en: "Below target" } },
  { id: "missing-event-evidence", label: { zh: "缺事件证据", en: "Missing event evidence" } },
  { id: "missing-original", label: { zh: "缺原文", en: "Missing originals" } },
  { id: "period-mismatch", label: { zh: "时期错位", en: "Period mismatch" } },
];

type CoveragePeriodId = "190-310" | "310-589";

const coveragePeriods: Array<{ id: CoveragePeriodId; endpoint: string; label: Record<Locale, string> }> = [
  { id: "190-310", endpoint: "/api/frontend-coverage-190-310", label: { zh: "190-310 三国/罗马/萨珊", en: "190-310 China/Rome/Sasanian" } },
  { id: "310-589", endpoint: "/api/frontend-coverage-310-589", label: { zh: "310-589 魏晋南北朝", en: "310-589 Wei-Jin-Northern-Southern" } },
];

const uiText: Record<Locale, {
  nav: Record<"home" | "learning" | "people" | "age" | "evidence" | "sourceLibrary" | "evidenceGraph" | "compare" | "coverage" | "governance" | "mapDebug" | "ragEval", string>
    & { aiDebug?: string; aiHistory?: string };
  pageTitle: Partial<Record<Page, string>>;
  search: {
    people: string;
    evidence: string;
    default: string;
  };
  coverage: {
    aria: string;
    kicker: string;
    title: string;
    summary: string;
    regions: string;
    gaps: string;
    missingOriginal: string;
    loading: string;
    error: string;
    filterAria: string;
    statusNeedsWork: string;
    statusOk: string;
    progressAriaSuffix: string;
    eventCount: string;
    peopleEntities: string;
    evidenceCards: string;
    evidenceIntegrity: string;
    eventEvidence: string;
    sourceLocator: string;
    periodMismatch: string;
    participants: string;
    currentGaps: string;
    noGaps: string;
    noFilteredGaps: string;
    noEventEvidence: string;
    missingOriginalExamples: string;
    none: string;
  };
  roman: {
    provinceFilter: string;
    showAllEvents: string;
    provinceCount: string;
    nearbyCount: string;
  };
  common: {
    worldOverview: string;
    chinaMap: string;
    peopleCount: string;
    calculablePeople: string;
    yearSuffix: string;
    openPeriod: string;
    viewPlan: string;
    roughWorldMap: string;
    nearestSnapshot: string;
    snapshotYears: string;
    contextNotes: string;
  };
  evidencePage: {
    aria: string;
    kicker: string;
    title: string;
    searchTitle: string;
    summary: string;
    currentEvent: string;
    currentPerson: string;
    regionFilterAria: string;
    all: string;
    idle: string;
    loading: string;
    error: string;
    noResults: string;
    source: string;
    year: string;
    people: string;
    event: string;
    places: string;
    confidence: string;
    dispute: string;
    originalTranslation: string;
    openEvent: string;
  };
  agePage: {
    aria: string;
    kicker: string;
    titleSuffix: string;
    summary: string;
    currentResults: string;
    alive: string;
    currentYearEvents: string;
    scopeAria: string;
    eventAriaSuffix: string;
    noEvents: string;
    birthYear: string;
    deathYear: string;
    unknownDeath: string;
    empty: string;
    selectedPeople: string;
    addPerson: string;
    removePerson: string;
    openProfile: string;
    openEvidence: string;
    openGraph: string;
    compareHint: string;
    livingPool: string;
    poolHint: string;
    lifeAtYear: string;
    recentLife: string;
    noLifeContext: string;
  };
  peoplePage: {
    aria: string;
    kicker: string;
    title: string;
    currentResults: string;
    dataPeople: string;
    crossRegionPeople: string;
    filterAria: string;
    empty: string;
    lifeEvents: string;
    relations: string;
    eventCount: string;
    calculableAge: string;
  };
}> = {
  zh: {
    nav: {
      home: "时期总览",
      learning: "学习模式",
      people: "人物索引",
      age: "年龄对比",
      evidence: "史料证据",
      sourceLibrary: "原文库",
      evidenceGraph: "证据图谱",
      compare: "事件对比",
      coverage: "覆盖度",
      governance: "内容治理",
      mapDebug: "地图调试",
      ragEval: "RAG 评测",
    },
    pageTitle: {
      home: "世界历史总览：前 900 至 1912",
      learning: "190-310 学习模式",
      world: "中国、罗马与萨珊同年对照",
      china: "中国",
      rome: "罗马省份控制 190-310 CE",
      people: "人物索引：跨区域人物与生年",
      "person-detail": "人物详情：生平、事件与关系",
      places: "地理索引：地点、区域与控制",
      "place-detail": "地点详情：郡县、控制与关联",
      age: "年龄对比：同年人物年龄",
      evidence: "史料证据：原文、译文与出处",
      "source-library": "史料原文库",
      events: "事件索引：逐年事件与人物",
      "event-detail": "事件详情",
      "evidence-graph": "证据图谱：事件、断言与出处",
      compare: "事件对比：中国、罗马与萨珊",
      coverage: "覆盖度检查",
      governance: "内容审核与覆盖工作台",
      "map-debug": "地图调试",
      "rag-eval": "RAG 评测",
    },
    search: {
      people: "搜索人物、字、势力",
      evidence: "搜索原文、人物、事件、出处",
      default: "搜索人物、政权、事件",
    },
    coverage: {
      aria: "覆盖度检查",
      kicker: "范例质量检查",
      title: "时期覆盖度",
      summary: "按时期和区域检查事件、人物、证据和原文缺口。这个页面只做范例质量判断，不替代正文地图和史料证据页。",
      regions: "区域",
      gaps: "缺口",
      missingOriginal: "缺原文",
      loading: "正在读取覆盖度数据...",
      error: "覆盖度 API 暂时不可用。",
      filterAria: "覆盖度缺口筛选",
      statusNeedsWork: "需要补",
      statusOk: "达标",
      progressAriaSuffix: "覆盖进度",
      eventCount: "事件数量",
      peopleEntities: "人物实体",
      evidenceCards: "证据卡",
      evidenceIntegrity: "证据完整性",
      eventEvidence: "事件证据",
      sourceLocator: "source/locator",
      periodMismatch: "period 错位",
      participants: "参与者姓名",
      currentGaps: "当前缺口",
      noGaps: "当前基础覆盖达标。",
      noFilteredGaps: "当前筛选下没有区域缺口。",
      noEventEvidence: "无事件证据",
      missingOriginalExamples: "缺原文示例",
      none: "无",
    },
    roman: {
      provinceFilter: "省份筛选",
      showAllEvents: "显示全部罗马事件",
      provinceCount: "省份",
      nearbyCount: "附近",
    },
    common: {
      worldOverview: "时期对照",
      chinaMap: "中国地图",
      peopleCount: "个人物",
      calculablePeople: "个可计算年龄人物",
      yearSuffix: "年",
      openPeriod: "进入详细时期",
      viewPlan: "查看规划",
      roughWorldMap: "粗略世界格局",
      nearestSnapshot: "最近快照",
      snapshotYears: "快照年份",
      contextNotes: "背景小框",
    },
    evidencePage: {
      aria: "史料证据",
      kicker: "史料证据",
      title: "检索原文、译文与出处",
      searchTitle: "检索",
      summary: "结果来自 SQLite / RAG 文档层，优先展示已经导入的正史原文、释义、人物与出处。",
      currentEvent: "当前事件",
      currentPerson: "当前人物",
      regionFilterAria: "史料区域筛选",
      all: "全部",
      idle: "输入关键词，或点上面的常用检索。",
      loading: "正在检索史料...",
      error: "史料 API 暂时不可用。",
      noResults: "没有匹配史料，换一个人物、事件或出处关键词试试。",
      source: "出处",
      year: "年份",
      people: "人物",
      event: "事件",
      places: "地点",
      confidence: "可信度",
      dispute: "争议",
      originalTranslation: "原文 / 译文",
      openEvent: "打开事件",
    },
    agePage: {
      aria: "年龄对比",
      kicker: "年龄对比",
      titleSuffix: "年人物年龄",
      summary: "按公元年份减出生年估算周岁；未按具体生日和虚岁修正。",
      currentResults: "当前结果",
      alive: "仍在世",
      currentYearEvents: "当年事件",
      scopeAria: "年龄对比范围",
      eventAriaSuffix: "年事件锚点",
      noEvents: "本年没有已标注的大事；拖动时间条或搜索人物继续对比。",
      birthYear: "生年",
      deathYear: "卒年",
      unknownDeath: "卒年未详",
      empty: "暂无匹配人物",
      selectedPeople: "已选对比",
      addPerson: "加入对比",
      removePerson: "移除对比",
      openProfile: "人物档案",
      openEvidence: "查史料",
      openGraph: "证据图谱",
      compareHint: "先从搜索结果加入人物；已选人物会固定在上方，方便跨年份对照。",
      livingPool: "在世人物池",
      poolHint: "只显示当前年份仍在世的人物；可用搜索框按姓名、字、势力继续缩小范围。",
      lifeAtYear: "本年节点",
      recentLife: "此前节点",
      noLifeContext: "此年附近暂无已整理生平节点，可打开人物档案继续查看。",
    },
    peoplePage: {
      aria: "人物索引",
      kicker: "人物资料",
      title: "人物索引",
      currentResults: "当前结果",
      dataPeople: "资料人物",
      crossRegionPeople: "跨区人物",
      filterAria: "人物分组筛选",
      empty: "暂无匹配人物",
      lifeEvents: "生平",
      relations: "关系",
      eventCount: "事件",
      calculableAge: "可算年龄",
    },
  },
  en: {
    nav: {
      home: "Periods",
      learning: "Learn",
      people: "People",
      age: "Age",
      evidence: "Evidence",
      sourceLibrary: "Original Texts",
      evidenceGraph: "Evidence Graph",
      compare: "Compare",
      coverage: "Coverage",
      governance: "Content Governance",
      mapDebug: "Map Debug",
      ragEval: "RAG Eval",
      aiHistory: "AI History",
    },
    pageTitle: {
      home: "World History Overview: 900 BCE to 1912",
      learning: "190-310 Learning Mode",
      world: "China, Rome, and Sasanian Persia by Year",
      china: "China",
      rome: "Roman Provincial Control, 190-310 CE",
      people: "People Index: Cross-Regional Lives",
      "person-detail": "Person Detail: Life, Events, Relations",
      places: "Geography Index: Places, Regions, Control",
      "place-detail": "Place Detail: Commanderies, Control, Links",
      age: "Age Comparison: People in the Same Year",
      evidence: "Historical Evidence: Texts, Translations, Sources",
      "source-library": "Original Text Library",
      events: "Event Index: Events and People by Year",
      "event-detail": "Event Detail",
      "evidence-graph": "Evidence Graph: Events, Claims, Sources",
      compare: "Event Comparison: China, Rome, and Sasanian Persia",
      coverage: "Coverage Audit",
      governance: "Content Review & Coverage",
      "map-debug": "Map Debug",
      "rag-eval": "RAG Evaluation",
      "ai-history": "AI Answer History",
    },
    search: {
      people: "Search people, names, factions",
      evidence: "Search texts, people, events, sources",
      default: "Search people, polities, events",
    },
    coverage: {
      aria: "coverage audit",
      kicker: "Sample Quality Audit",
      title: "Period Coverage",
      summary: "Audit events, people, evidence cards, and missing original passages by period and region. This is a quality-control page for model periods.",
      regions: "Regions",
      gaps: "Gaps",
      missingOriginal: "Missing originals",
      loading: "Loading coverage data...",
      error: "Coverage API is not available.",
      filterAria: "Coverage gap filter",
      statusNeedsWork: "Needs work",
      statusOk: "OK",
      progressAriaSuffix: "coverage progress",
      eventCount: "Events",
      peopleEntities: "People",
      evidenceCards: "Evidence cards",
      evidenceIntegrity: "Evidence integrity",
      eventEvidence: "Event evidence",
      sourceLocator: "source/locator",
      periodMismatch: "period mismatch",
      participants: "Participants",
      currentGaps: "Current gaps",
      noGaps: "Baseline coverage target is met.",
      noFilteredGaps: "No regional gaps under this filter.",
      noEventEvidence: "No event evidence",
      missingOriginalExamples: "Missing original examples",
      none: "None",
    },
    roman: {
      provinceFilter: "Province filter",
      showAllEvents: "Show all Roman events",
      provinceCount: "Province",
      nearbyCount: "Nearby",
    },
    common: {
      worldOverview: "Period comparison",
      chinaMap: "China map",
      peopleCount: "people",
      calculablePeople: "age-computable people",
      yearSuffix: "CE",
      openPeriod: "Enter detailed period",
      viewPlan: "View plan",
      roughWorldMap: "Rough world map",
      nearestSnapshot: "Nearest snapshot",
      snapshotYears: "Snapshot years",
      contextNotes: "Context notes",
    },
    evidencePage: {
      aria: "Historical evidence",
      kicker: "Historical Evidence",
      title: "Search original texts, translations, and sources",
      searchTitle: "Search",
      summary: "Results come from the SQLite / RAG document layer, prioritizing imported source text, interpretation, people, and citations.",
      currentEvent: "Current event",
      currentPerson: "Current person",
      regionFilterAria: "Evidence region filter",
      all: "All",
      idle: "Enter a keyword or use one of the quick searches above.",
      loading: "Searching evidence...",
      error: "Evidence API is not available.",
      noResults: "No matching evidence. Try another person, event, or source keyword.",
      source: "Source",
      year: "Year",
      people: "People",
      event: "Event",
      places: "Places",
      confidence: "Confidence",
      dispute: "Dispute",
      originalTranslation: "Original / Translation",
      openEvent: "Open event",
    },
    agePage: {
      aria: "Age comparison",
      kicker: "Age Comparison",
      titleSuffix: "people by age",
      summary: "Ages are estimated by subtracting birth year from the selected CE year; exact birthdays and East Asian nominal ages are not applied.",
      currentResults: "Results",
      alive: "Alive",
      currentYearEvents: "Events this year",
      scopeAria: "Age comparison scope",
      eventAriaSuffix: "event anchors",
      noEvents: "No marked major events this year. Drag the timeline or search for people to continue comparing.",
      birthYear: "Born",
      deathYear: "Died",
      unknownDeath: "Death unknown",
      empty: "No matching people",
      selectedPeople: "Selected",
      addPerson: "Add",
      removePerson: "Remove",
      openProfile: "Profile",
      openEvidence: "Sources",
      openGraph: "Graph",
      compareHint: "Add people from the results; selected people stay pinned above for year-by-year comparison.",
      livingPool: "Living Pool",
      poolHint: "Only people alive in the selected year are shown. Use search to narrow by name, courtesy name, or polity.",
      lifeAtYear: "This year",
      recentLife: "Recent node",
      noLifeContext: "No life node is available around this year; open the profile for more context.",
    },
    peoplePage: {
      aria: "People index",
      kicker: "People",
      title: "People Index",
      currentResults: "Results",
      dataPeople: "People",
      crossRegionPeople: "Cross-region",
      filterAria: "People group filter",
      empty: "No matching people",
      lifeEvents: "Life events",
      relations: "Relations",
      eventCount: "Events",
      calculableAge: "Age ready",
    },
  },
};

function isActiveInYear(event: HistoricalEvent, year: number) {
  return event.startYear <= year && event.endYear >= year;
}

function isNearYear(event: HistoricalEvent, year: number) {
  return Math.abs(event.startYear - year) <= 8 || Math.abs(event.endYear - year) <= 8;
}

function formatYearRange(event: HistoricalEvent) {
  return event.startYear === event.endYear
    ? `${event.startYear} 年`
    : `${event.startYear}-${event.endYear} 年`;
}

function formatHistoricalYear(year: number) {
  return year < 0 ? `前 ${Math.abs(year)}` : `${year}`;
}

function yearRangesOverlap(startA: number, endA: number, startB: number, endB: number) {
  return startA <= endB && endA >= startB;
}

function yearInRange(year: number, range: [number, number] | null) {
  return Boolean(range && year >= range[0] && year <= range[1]);
}

function getOverlappingYearRange(left?: [number, number] | null, right?: [number, number] | null): [number, number] | null {
  if (!left || !right) {
    return null;
  }

  const startYear = Math.max(left[0], right[0]);
  const endYear = Math.min(left[1], right[1]);
  return startYear <= endYear ? [startYear, endYear] : null;
}


function getOverviewPeriod(year: number) {
  return (
    [...overviewPeriods].reverse().find((period) => period.startYear <= year && period.endYear >= year) ??
    overviewPeriods[overviewPeriods.length - 1] ??
    emptyOverviewPeriod
  );
}

function getOverviewRegionTimeline(timelineId: string) {
  return (
    overviewRegionTimelines.find((timeline) => timeline.id === timelineId) ??
    overviewRegionTimelines.find((timeline) => timeline.id === "china") ??
    null
  );
}

function getPrimaryTimelineId(timelineId: string) {
  return secondaryTimelineParents[timelineId] ?? timelineId;
}

function getPrimaryDetailRegion(region: Region): Region {
  return region === "sasanian-persia" ? "rome" : region;
}


function getPeriodMidpoint(period: OverviewPeriod) {
  return Math.round((Math.max(period.startYear, overviewYearMin) + Math.min(period.endYear, overviewYearMax)) / 2);
}

function getOverviewEraMidpoint(era: OverviewRegionTimelineEra) {
  return Math.round((Math.max(era.startYear, overviewYearMin) + Math.min(era.endYear, overviewYearMax)) / 2);
}

function getDetailRegionIdFromTimeline(timelineId: string): Region {
  const primaryTimelineId = getPrimaryTimelineId(timelineId);
  if (primaryTimelineId === "rome") {
    return "rome";
  }

  return "china";
}

function getOverviewTimelineIdFromDetailRegion(region: Region) {
  if (region === "rome") {
    return "rome";
  }

  if (region === "sasanian-persia") {
    return "rome";
  }

  return "china";
}

function getHistoricalTheme(
  era: Pick<OverviewRegionTimelineEra, "id" | "title"> | null,
  timelineId: string,
  fallbackColor: string,
): HistoricalTheme {
  const key = `${timelineId} ${era?.id ?? ""} ${era?.title ?? ""}`.toLowerCase();

  if (key.includes("qin") || key.includes("秦与楚汉")) {
    return {
      id: "qin-water-black",
      labelZh: "秦与楚汉",
      labelEn: "Qin and Chu–Han",
      accent: "#303438",
      deep: "#111416",
      paper: "#ebe9e2",
    };
  }

  if (
    key.includes("western-han") ||
    key.includes("xin-eastern-han") ||
    key.includes("eastern-han") ||
    key.includes("late-han") ||
    key.includes("西汉") ||
    key.includes("东汉") ||
    key.includes("汉末")
  ) {
    return {
      id: "han-cinnabar",
      labelZh: "汉代",
      labelEn: "Han",
      accent: "#a94736",
      deep: "#6f281e",
      paper: "#f3ebe6",
    };
  }

  if (key.includes("western-jin") || key.includes("eastern-jin") || key.includes("northern-southern")) {
    return {
      id: "jin-jade",
      labelZh: "魏晋南北朝",
      labelEn: "Wei–Jin and Northern–Southern Dynasties",
      accent: "#557f70",
      deep: "#31594d",
      paper: "#eaf1ed",
    };
  }

  if (key.includes("sui-") || key.includes("tang-") || key.includes("post-anshi")) {
    return {
      id: "sui-tang-gold",
      labelZh: "隋唐",
      labelEn: "Sui–Tang",
      accent: "#9a7735",
      deep: "#6b4d1c",
      paper: "#f4efe2",
    };
  }

  if (key.includes("song-liao-jin-xia")) {
    return {
      id: "song-celadon",
      labelZh: "宋辽金夏",
      labelEn: "Song, Liao, Jin and Xia",
      accent: "#4f817c",
      deep: "#2f5e5a",
      paper: "#e8f0ed",
    };
  }

  if (key.includes("china-yuan")) {
    return {
      id: "yuan-blue",
      labelZh: "元",
      labelEn: "Yuan",
      accent: "#426f8a",
      deep: "#284e63",
      paper: "#e7eef2",
    };
  }

  if (key.includes("china-ming")) {
    return {
      id: "ming-vermilion",
      labelZh: "明",
      labelEn: "Ming",
      accent: "#a43d35",
      deep: "#71231f",
      paper: "#f4ebe7",
    };
  }

  if (key.includes("china-qing")) {
    return {
      id: "qing-imperial-purple",
      labelZh: "清",
      labelEn: "Qing",
      accent: "#76547f",
      deep: "#503357",
      paper: "#f0eaf1",
    };
  }

  if (
    key.includes("frank") ||
    key.includes("caroling") ||
    key.includes("charlemagne") ||
    key.includes("francia") ||
    key.includes("france") ||
    key.includes("法兰克") ||
    key.includes("法兰西") ||
    key.includes("法国") ||
    key.includes("查理曼")
  ) {
    return {
      id: "frankish-blue",
      labelZh: "法兰克 / 法兰西",
      labelEn: "Frankish / French",
      accent: "#496b96",
      deep: "#233b5d",
      paper: "#e9e6dc",
    };
  }

  if (
    timelineId === "rome" &&
    (
      key.includes("constantine") ||
      key.includes("君士坦丁") ||
      key.includes("east-west") ||
      key.includes("byzant") ||
      key.includes("heraclius") ||
      key.includes("iconoclasm") ||
      key.includes("macedonian") ||
      key.includes("komnenian") ||
      key.includes("crusade") ||
      key.includes("palaiologan")
    )
  ) {
    return {
      id: "eastern-rome-purple",
      labelZh: "东罗马",
      labelEn: "Eastern Rome",
      accent: "#704b8c",
      deep: "#4a2d62",
      paper: "#efe9f2",
    };
  }

  if (timelineId === "rome") {
    return {
      id: "rome-imperial-red",
      labelZh: "罗马",
      labelEn: "Rome",
      accent: "#a13f38",
      deep: "#6e2824",
      paper: "#f3eae7",
    };
  }

  if (timelineId === "central-asia" || key.includes("sasanian")) {
    return {
      id: "persia-gold",
      labelZh: "波斯与中亚",
      labelEn: "Persia and Central Asia",
      accent: "#8b7435",
      deep: "#5f4b1d",
      paper: "#f2efe4",
    };
  }

  if (timelineId === "india" || key.includes("india") || key.includes("印度")) {
    return {
      id: "india-saffron",
      labelZh: "印度诸国",
      labelEn: "Indian Polities",
      accent: "#a76735",
      deep: "#674325",
      paper: "#f1eadf",
    };
  }

  return {
    id: "historical-neutral",
    labelZh: era?.title ?? "当前时期",
    labelEn: era?.title ?? "Current Period",
    accent: fallbackColor,
    deep: fallbackColor,
    paper: "#eef2ee",
  };
}

function getEntityHistoricalTheme({
  fallback,
  region,
  text,
  year,
}: {
  fallback: HistoricalTheme;
  region: Region | AgeRegionFilter;
  text: string;
  year: number;
}) {
  const key = text.toLowerCase();
  const containsAny = (terms: string[]) => terms.some((term) => key.includes(term.toLowerCase()));

  if (
    containsAny([
      "frank",
      "caroling",
      "charlemagne",
      "francia",
      "france",
      "法兰克",
      "法兰西",
      "法国",
      "查理曼",
    ])
  ) {
    return getHistoricalTheme(
      { id: "frankish-carolingian", title: "法兰克 / 法兰西" },
      "western-europe",
      "#496b96",
    );
  }

  if (region === "china") {
    if (containsAny(["曹魏", "曹操集团", "蜀汉", "孙吴", "东汉末", "汉末", "三国"])) {
      const theme = getHistoricalTheme(
        { id: "china-late-han-three-kingdoms", title: "汉末三国" },
        "china",
        fallback.accent,
      );
      const polityLabel = containsAny(["曹魏", "曹操集团"])
        ? "曹魏"
        : containsAny(["蜀汉"])
          ? "蜀汉"
          : containsAny(["孙吴"])
            ? "孙吴"
            : "汉末三国";
      return {
        ...theme,
        labelZh: `汉末三国 · ${polityLabel}`,
        labelEn: `Late Han · ${polityLabel}`,
      };
    }

    const timeline = getOverviewRegionTimeline("china");
    const era = getOverviewTimelineEra(timeline, year);
    return getHistoricalTheme(era, "china", fallback.accent);
  }

  if (
    region === "rome" &&
    (
      year >= 284 ||
      containsAny([
        "constantine",
        "君士坦丁",
        "eastern roman",
        "east roman",
        "byzant",
        "东罗马",
        "拜占庭",
      ])
    )
  ) {
    const theme = getHistoricalTheme(
      { id: "rome-diocletian-constantine-reorganization", title: "戴克里先—君士坦丁重组" },
      "rome",
      fallback.accent,
    );
    return {
      ...theme,
      labelZh: containsAny(["东罗马", "拜占庭", "byzant", "eastern roman", "east roman"])
        ? "东罗马 · 紫金"
        : "晚期罗马 · 紫金",
      labelEn: containsAny(["byzant", "eastern roman", "east roman"])
        ? "Eastern Rome · Purple"
        : "Late Rome · Purple",
    };
  }

  if (region === "rome") {
    const timeline = getOverviewRegionTimeline("rome");
    const era = getOverviewTimelineEra(timeline, year);
    return getHistoricalTheme(era, "rome", fallback.accent);
  }

  if (
    region === "sasanian-persia" ||
    containsAny(["sasanian", "sassanid", "萨珊", "波斯", "persia"])
  ) {
    return getHistoricalTheme(
      { id: "ca-sasanian-kushan", title: "萨珊与贵霜余波" },
      "central-asia",
      fallback.accent,
    );
  }

  if (region === "india" || containsAny(["india", "gupta", "maurya", "印度", "笈多", "孔雀王朝"])) {
    return getHistoricalTheme(
      { id: "india-polities", title: "印度诸国" },
      "india",
      fallback.accent,
    );
  }

  return fallback;
}

function getCollectorPalette(theme: HistoricalTheme): CollectorPalette {
  switch (theme.id) {
    case "world-unity":
      return {
        canvas: "#111419",
        canvasSoft: "#171b20",
        surface: "#20252b",
        surfaceRaised: "#292f35",
        surfaceDeep: "#12171c",
        line: "#6b604c",
        foil: "#c8ad72",
        foilBright: "#ead49a",
        mark: "#9d7954",
        text: "#e5ded1",
        muted: "#aaa196",
      };
    case "han-cinnabar":
      return {
        canvas: "#0e0d0b",
        canvasSoft: "#15130f",
        surface: "#1a1712",
        surfaceRaised: "#221d16",
        surfaceDeep: "#11100d",
        line: "#55462f",
        foil: "#c7aa6a",
        foilBright: "#e2ca8b",
        mark: "#9f3f2f",
        text: "#d8ceb7",
        muted: "#958a75",
      };
    case "eastern-rome-purple":
    case "qing-imperial-purple":
      return {
        canvas: "#100c15",
        canvasSoft: "#17101e",
        surface: "#1e1527",
        surfaceRaised: "#281b34",
        surfaceDeep: "#120d18",
        line: "#604873",
        foil: "#c5aa6f",
        foilBright: "#e1ca91",
        mark: "#8560a0",
        text: "#ddd2e1",
        muted: "#a08fa8",
      };
    case "frankish-blue":
    case "yuan-blue":
      return {
        canvas: "#09111a",
        canvasSoft: "#0f1925",
        surface: "#152130",
        surfaceRaised: "#1c2c40",
        surfaceDeep: "#0c141f",
        line: "#405873",
        foil: "#c8ad6e",
        foilBright: "#e5cf93",
        mark: "#557ba8",
        text: "#d8dce2",
        muted: "#8e9baa",
      };
    case "persia-gold":
    case "sui-tang-gold":
      return {
        canvas: "#0e110d",
        canvasSoft: "#151a14",
        surface: "#1b2119",
        surfaceRaised: "#242c20",
        surfaceDeep: "#10140f",
        line: "#596041",
        foil: "#c5a85f",
        foilBright: "#e0c987",
        mark: "#7f8b55",
        text: "#d8d5c1",
        muted: "#999883",
      };
    case "india-saffron":
      return {
        canvas: "#120e0b",
        canvasSoft: "#1a1410",
        surface: "#211912",
        surfaceRaised: "#2c2117",
        surfaceDeep: "#140f0c",
        line: "#684c31",
        foil: "#d0a15f",
        foilBright: "#e9c789",
        mark: "#a76735",
        text: "#e0d3bd",
        muted: "#a08e78",
      };
    case "jin-jade":
    case "song-celadon":
      return {
        canvas: "#0b1210",
        canvasSoft: "#111a17",
        surface: "#17221e",
        surfaceRaised: "#1e2c27",
        surfaceDeep: "#0d1512",
        line: "#405f55",
        foil: "#bba86f",
        foilBright: "#d9ca93",
        mark: "#5f8e7f",
        text: "#d3ddd7",
        muted: "#8ea098",
      };
    case "rome-imperial-red":
    case "ming-vermilion":
      return {
        canvas: "#120c0b",
        canvasSoft: "#1a1110",
        surface: "#211715",
        surfaceRaised: "#2a1d1a",
        surfaceDeep: "#140e0d",
        line: "#67433b",
        foil: "#c7a26b",
        foilBright: "#e3c68f",
        mark: "#a34d42",
        text: "#dfd1c5",
        muted: "#a08d82",
      };
    default:
      return {
        canvas: "#0e1111",
        canvasSoft: "#151919",
        surface: "#1b2020",
        surfaceRaised: "#242b2b",
        surfaceDeep: "#101414",
        line: "#4a5655",
        foil: "#bea978",
        foilBright: "#ded0a4",
        mark: theme.accent,
        text: "#d7d9d3",
        muted: "#959d98",
      };
  }
}

function overviewPin(period: OverviewPeriod, timeline: OverviewRegionTimeline) {
  const coord = overviewPeriodRegionCoordinates[period.id]?.[timeline.id] ?? overviewRegionCoordinates[timeline.id];
  const point = coord && projection(coord);
  return point ? { left: (point[0] / 1000) * 100 + "%", top: (point[1] / 520) * 100 + "%" } : null;
}

function hasOverviewMap(id: string, atYear: number) {
  return overviewMapAvailable(id, atYear, mapPlaybackRange, romeMapRange);
}

function getOverviewPeriodShortLabel(period: OverviewPeriod) {
  const coreLabels = period.focusRegions
    .filter((region) => region.tier === "core")
    .map((region) => region.label.replace(/世界|体系|危机|转换|形成|时期/g, ""))
    .slice(0, 2);

  if (period.status === "background") {
    return "背景";
  }

  return coreLabels.join("·") || period.title.slice(0, 4);
}

function isPinnedToYear(event: HistoricalEvent, year: number) {
  return event.startYear === year || event.endYear === year;
}

function getPinnedYears(event: HistoricalEvent) {
  const years = [event.startYear];

  if (event.endYear !== event.startYear) {
    years.push(event.endYear);
  }

  return years;
}

function sortEventsByYearThenTitle(left: HistoricalEvent, right: HistoricalEvent) {
  return left.startYear - right.startYear || left.endYear - right.endYear || left.title.localeCompare(right.title, "zh-Hans-CN");
}

function eventOverlapsRange(event: HistoricalEvent, startYear: number, endYear: number) {
  return event.startYear <= endYear && event.endYear >= startYear;
}

const contextualEventPersonRoles = new Set([
  "context",
  "mentioned-source",
  "related-context",
  "source-context",
]);

function getEventPersonRoles(event: HistoricalEvent, personId: string) {
  const normalizedPersonId = getPersonIdFromEntityId(personId);
  return event.personRoles?.[normalizedPersonId] ?? event.personRoles?.[`person:${normalizedPersonId}`] ?? [];
}

function personDirectlyParticipatesInEvent(event: HistoricalEvent, personId: string, personName?: string) {
  const roles = getEventPersonRoles(event, personId);
  if (roles.length > 0) {
    return roles.some((role) => !contextualEventPersonRoles.has(role));
  }

  const normalizedPersonId = getPersonIdFromEntityId(personId);
  return (
    event.personIds?.some((eventPersonId) => getPersonIdFromEntityId(eventPersonId) === normalizedPersonId) ||
    Boolean(personName && event.people.includes(personName))
  );
}

function personIsContextOnlyInEvent(event: HistoricalEvent, personId: string) {
  const roles = getEventPersonRoles(event, personId);
  return roles.length > 0 && roles.every((role) => contextualEventPersonRoles.has(role));
}

function personOverlapsRange(person: PersonIndexItem, startYear: number, endYear: number) {
  if (typeof person.birthYear === "number") {
    if (person.birthYear <= endYear && (person.deathYear === null || person.deathYear === undefined || person.deathYear >= startYear)) {
      return true;
    }
  }

  if (typeof person.deathYear === "number") {
    if (person.deathYear >= startYear && person.deathYear <= endYear) {
      return true;
    }
  }

  return (
    typeof person.activityStartYear === "number" &&
    typeof person.activityEndYear === "number" &&
    person.activityStartYear <= endYear &&
    person.activityEndYear >= startYear
  );
}

function getPersonPeriodRelevance(
  person: PersonIndexItem,
  startYear: number,
  endYear: number,
  inRangeEventCount: number,
  totalEventCount: number,
): PersonPeriodRelevance {
  if (
    inRangeEventCount > 0 ||
    (
      typeof person.activityStartYear === "number" &&
      typeof person.activityEndYear === "number" &&
      person.activityStartYear <= endYear &&
      person.activityEndYear >= startYear
    )
  ) {
    return "active";
  }

  if (typeof person.activityStartYear === "number" && person.activityStartYear > endYear) {
    return "later-context";
  }

  if (typeof person.activityEndYear === "number" && person.activityEndYear < startYear) {
    return "earlier-context";
  }

  if (inRangeEventCount === 0 && totalEventCount > 0) {
    if (
      typeof person.birthYear === "number" &&
      person.birthYear >= startYear &&
      person.birthYear <= endYear &&
      (person.deathYear === null || person.deathYear === undefined || person.deathYear > endYear)
    ) {
      return "later-context";
    }

    if (
      typeof person.deathYear === "number" &&
      person.deathYear >= startYear &&
      person.deathYear <= endYear &&
      (person.birthYear === undefined || person.birthYear < startYear)
    ) {
      return "earlier-context";
    }
  }

  return "life-context";
}

function getPersonPeriodRelevanceRank(relevance: PersonPeriodRelevance) {
  return relevance === "active" ? 0 : relevance === "life-context" ? 1 : 2;
}

function getEventImportance(event: HistoricalEvent): EventImportance {
  return eventImportanceById.get(event.id) ?? eventImportanceDataset.defaultImportance;
}

function getEventImportanceRank(importance: EventImportance) {
  const ranks: Record<EventImportance, number> = { major: 0, medium: 1, minor: 2, detail: 3 };
  return ranks[importance];
}

function isEventVisibleAtDensity(importance: EventImportance, eventDensity: EventDensity) {
  if (importance === "major") {
    return true;
  }

  if (eventDensity === "major") {
    return false;
  }

  if (importance === "medium") {
    return true;
  }

  return eventDensity === "detail";
}

function shouldShowWorldEvent(event: HistoricalEvent, eventDensity: EventDensity) {
  const importance = getEventImportance(event);
  return isEventVisibleAtDensity(importance, eventDensity);
}

function shouldHideAtEventDensity(event: HistoricalEvent, eventDensity: EventDensity) {
  return !isEventVisibleAtDensity(getEventImportance(event), eventDensity);
}

function isConcreteComparableEvent(event: HistoricalEvent) {
  const text = [
    event.id,
    event.title,
    event.titleZh,
    event.eventLabel,
    event.macroEvent,
    event.summary,
    ...(event.tags ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const overviewTerms = [
    "overview",
    "transition",
    "system",
    "phase",
    "crisis overview",
    "long-term",
    "metropolis",
    "trade empire",
    "dynasty of",
    "career of",
    "building program",
    "coinage reform",
    "military reforms",
    "mobile cavalry",
    "darkest hour",
    "the gallic empire",
    "establishment of the tetrarchy",
    "military monarchy",
    "长期",
    "概览",
    "总体",
    "体系",
    "制度化",
    "转型",
    "阶段",
    "生涯",
    "改革",
    "贸易帝国",
  ];

  if (overviewTerms.some((term) => text.includes(term))) {
    return false;
  }

  if (event.category === "society" || event.category === "economy" || event.category === "culture") {
    return false;
  }

  return (
    event.category === "war" ||
    event.category === "campaign" ||
    event.category === "succession" ||
    event.category === "politics" ||
    event.category === "diplomacy" ||
    event.category === "frontier" ||
    event.people.length > 0 ||
    Boolean(event.locationName)
  );
}

function shouldShowComparableEvent(event: HistoricalEvent, eventDensity: EventDensity) {
  if (!isConcreteComparableEvent(event)) {
    return false;
  }

  const importance = getEventImportance(event);
  return importance === "major" || importance === "medium" || (eventDensity === "detail" && (importance === "minor" || importance === "detail"));
}

function getEventCompareType(event: HistoricalEvent): EventCompareType {
  const text = `${event.id} ${event.title} ${event.titleZh ?? ""} ${event.eventLabel ?? ""} ${event.macroEvent ?? ""} ${event.summary} ${(event.tags ?? []).join(" ")}`.toLowerCase();

  if (event.category === "diplomacy") {
    return "diplomacy";
  }

  if (event.category === "war" || event.category === "campaign" || /battle|war|campaign|siege|defeat|sack|capture|march|战争|战|围|攻|征|破|俘虏|灭亡/.test(text)) {
    return "military";
  }

  if (/diplomacy|treaty|alliance|embassy|negotiat|和约|联盟|遣使|交涉|外交/.test(text)) {
    return "diplomacy";
  }

  return "domestic";
}

function getComparableEventKind(event: HistoricalEvent) {
  const title = `${event.title} ${event.titleZh ?? ""} ${event.eventLabel ?? ""} ${event.summary}`.toLowerCase();

  if (event.category === "war" || event.category === "campaign" || /battle|war|campaign|siege|defeat|sack|战争|战|围|攻|征|破/.test(title)) {
    return "军事冲突";
  }

  if (event.category === "succession" || /succession|proclaimed|abdication|usurp|throne|禅让|称帝|即位|继位|篡|退位/.test(title)) {
    return "权力交接";
  }

  if (/assassination|murder|court|praetorian|palace|宫廷|刺杀|政变|诛|废/.test(title)) {
    return "宫廷斗争";
  }

  if (event.category === "diplomacy") {
    return "外交关系";
  }

  return categoryLabels[event.category];
}

function getComparableEventPeople(event: HistoricalEvent) {
  const names = new Set<string>();
  event.people.forEach((name) => names.add(name));
  event.personIds?.forEach((personId) => {
    const person = chinaPersonById.get(personId);
    if (person?.name) {
      names.add(person.name);
    }
  });

  return [...names];
}

function getComparableEventImpact(event: HistoricalEvent) {
  return event.detail?.result?.[0] ?? event.detail?.impact?.[0] ?? event.summary;
}

function getComparableEventPolicy(event: HistoricalEvent) {
  return event.detail?.process?.[0] ?? event.detail?.background?.[0] ?? event.summary;
}

function getComparableEventCasualtyLabel(event: HistoricalEvent) {
  const text = [event.summary, ...(event.detail?.process ?? []), ...(event.detail?.result ?? []), ...(event.detail?.uncertainty ?? [])].join(" ");
  const match = text.match(/(?:死者|战死|斩|坑杀|casualt(?:y|ies)|killed|dead|slain)[^。；;.，,]{0,18}(?:\d+|[一二三四五六七八九十百千万数]+)[^。；;.，,]{0,12}/i);
  return match?.[0] ?? "伤亡未结构化";
}

function getEventCompareFields(event: HistoricalEvent, compareType: EventCompareType) {
  const people = getComparableEventPeople(event);
  const polities = event.polities.length ? event.polities.join("、") : "未标注";

  if (compareType === "military") {
    return [
      { label: "地点", value: event.locationName ?? event.places?.[0] ?? "未标注" },
      { label: "参战方", value: polities },
      { label: "人物", value: people.length ? people.slice(0, 5).join("、") : "未绑定" },
      { label: "伤亡", value: getComparableEventCasualtyLabel(event) },
      { label: "结果", value: getComparableEventImpact(event) },
    ];
  }

  if (compareType === "diplomacy") {
    return [
      { label: "双方", value: polities },
      { label: "场域", value: event.locationName ?? event.places?.[0] ?? "未标注" },
      { label: "人物", value: people.length ? people.slice(0, 5).join("、") : "未绑定" },
      { label: "交涉内容", value: getComparableEventPolicy(event) },
      { label: "后果", value: getComparableEventImpact(event) },
    ];
  }

  return [
    { label: "议题", value: getComparableEventKind(event) },
    { label: "核心人物", value: people.length ? people.slice(0, 5).join("、") : "未绑定" },
    { label: "涉及政权", value: polities },
    { label: "政策/行动", value: getComparableEventPolicy(event) },
    { label: "影响", value: getComparableEventImpact(event) },
  ];
}

function eventMatchesCompareQuery(event: HistoricalEvent, normalizedCompareQuery: string) {
  if (!normalizedCompareQuery) {
    return true;
  }

  const text = [
    event.id,
    event.title,
    event.titleZh,
    event.titleEn,
    event.eventLabel,
    event.macroEvent,
    event.summary,
    event.locationName,
    ...(event.places ?? []),
    ...(event.people ?? []),
    ...(event.polities ?? []),
    ...(event.tags ?? []),
    ...(event.detail?.background ?? []),
    ...(event.detail?.process ?? []),
    ...(event.detail?.result ?? []),
    ...(event.detail?.impact ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return text.includes(normalizedCompareQuery);
}

function coverageRegionMatchesFilter(region: CoverageRegion, filter: CoverageGapFilter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "below-target") {
    return (
      region.metrics.events < region.minimums.events ||
      region.metrics.peopleEntities < region.minimums.entities ||
      region.metrics.evidenceDocuments < region.minimums.evidence
    );
  }

  if (filter === "missing-event-evidence") {
    return region.metrics.eventsWithEvidence < region.metrics.events || region.missingEvidenceEvents.length > 0;
  }

  if (filter === "missing-original") {
    return region.metrics.evidenceMissingOriginal > 0;
  }

  return region.metrics.periodMismatch > 0;
}

function getRomanEventZhTitle(event: HistoricalEvent) {
  if (event.region !== "rome") {
    return event.title;
  }

  if (event.titleZh) {
    return event.titleZh;
  }

  const summaryLead = event.summary.split(/[。；;]/)[0]?.trim();
  if (summaryLead && /[\u4e00-\u9fff]/.test(summaryLead) && summaryLead.length <= 52) {
    return summaryLead;
  }

  const processLead = event.detail?.process?.[0]?.split(/[。；;]/)[0]?.trim();
  if (processLead && /[\u4e00-\u9fff]/.test(processLead) && processLead.length <= 52) {
    return processLead;
  }

  return event.eventLabel ?? event.title;
}

function getEventDisplayTitle(event: HistoricalEvent, locale: Locale) {
  if (locale === "en" && event.region === "rome") {
    return { primary: event.titleEn ?? event.eventLabel ?? event.title, secondary: null };
  }

  if (locale === "en") {
    return { primary: event.titleEn ?? event.title, secondary: null };
  }

  return { primary: getRomanEventZhTitle(event), secondary: null };
}

function textMatchesAnyTerm(text: string, terms: string[]) {
  const normalized = text.toLowerCase();
  return terms.some((term) => term && normalized.includes(term.toLowerCase()));
}

function eventMatchesRomanProvince(event: HistoricalEvent, province: RomeProvince) {
  // Regional names such as "Britannia" or 不列颠 match every province of that region on purpose:
  // events are often filed under the region rather than the divided province.
  const regionAliases: Record<string, string> = {
    Britannia: "不列颠", Gallia: "高卢", Germania: "日耳曼", Hispania: "西班牙", Syria: "叙利亚",
    Mauretania: "毛里塔尼亚", Pannonia: "潘诺尼亚", Moesia: "默西亚", Alpes: "阿尔卑斯",
  };
  const words = province.name.split(/\s+/).filter((word) => !["et", "Superior", "Inferior"].includes(word));
  const provinceTerms = [province.name, province.zh, ...words, ...words.map((word) => regionAliases[word] ?? "")].filter(Boolean);
  const eventTerms = [
    event.locationName ?? "",
    event.summary,
    event.eventLabel ?? "",
    event.macroEvent ?? "",
    event.translation ?? "",
    ...(event.tags ?? []),
    ...(event.places ?? []),
    ...(event.detail?.background ?? []),
    ...(event.detail?.process ?? []),
    ...(event.detail?.sourceNotes ?? []),
  ].join(" ");

  return textMatchesAnyTerm(eventTerms, provinceTerms);
}

function getLifeEventEndYear(lifeEvent: PersonLifeEvent) {
  if (Number.isInteger(lifeEvent.endYear)) {
    return lifeEvent.endYear as number;
  }

  const rangeMatch = lifeEvent.displayYear.match(/^(\d{3})-(\d{3})$/);
  if (rangeMatch) {
    return Number(rangeMatch[2]);
  }

  return Number.isInteger(lifeEvent.year) ? (lifeEvent.year as number) : null;
}

function isLifeEventInYear(lifeEvent: PersonLifeEvent, year: number) {
  if (!Number.isInteger(lifeEvent.year)) {
    return false;
  }

  const startYear = lifeEvent.year as number;
  const endYear = getLifeEventEndYear(lifeEvent) ?? startYear;
  return startYear <= year && endYear >= year;
}

function getLifeEventStartYear(lifeEvent: PersonLifeEvent) {
  return Number.isInteger(lifeEvent.year) ? (lifeEvent.year as number) : null;
}

function getRelevantLifeEventForYear(personId: string, year: number): FocusLifeEvent | null {
  const person = chinaPersonById.get(personId);

  if (!person) {
    return null;
  }

  const personLifeEvents = chinaPersonLifeEvents
    .filter((lifeEvent) => lifeEvent.personId === personId && Number.isInteger(lifeEvent.year))
    .sort((left, right) => getLifeEventSortValue(left) - getLifeEventSortValue(right) || left.displayYear.localeCompare(right.displayYear));
  const activeLifeEvent = personLifeEvents.find((lifeEvent) => isLifeEventInYear(lifeEvent, year));

  if (activeLifeEvent) {
    return {
      inferred: false,
      lifeEvent: activeLifeEvent,
      person,
      rank: chinaFocusPersonIds.indexOf(personId),
    };
  }

  const previousLifeEvent = [...personLifeEvents]
    .reverse()
    .find((lifeEvent) => {
      const startYear = getLifeEventStartYear(lifeEvent);
      const endYear = getLifeEventEndYear(lifeEvent) ?? startYear;
      return (
        startYear !== null &&
        endYear !== null &&
        endYear < year &&
        year - endYear <= 10 &&
        !["birth", "death", "later-tradition"].includes(lifeEvent.type)
      );
    });

  if (!previousLifeEvent) {
    return null;
  }

  return {
    inferred: true,
    lifeEvent: previousLifeEvent,
    person,
    rank: chinaFocusPersonIds.indexOf(personId),
  };
}

function getChinaFocusLifeEvents(year: number) {
  return chinaFocusPersonIds
    .map((personId) => getRelevantLifeEventForYear(personId, year))
    .filter((item): item is FocusLifeEvent => Boolean(item))
    .sort((left, right) => left.rank - right.rank || getLifeEventSortValue(left.lifeEvent) - getLifeEventSortValue(right.lifeEvent))
    .slice(0, 3);
}

function LifeEventNotes({ items }: { items: FocusLifeEvent[] }) {
  return <div className="comparison-event-list event-stack-focus">
    {items.map(({ inferred, lifeEvent, person }) => (
      <article className="comparison-event-item focus-note" key={lifeEvent.id}>
        <strong>
          {person.name}：{lifeEvent.title}
        </strong>
        <small>
          {inferred ? "延续上一阶段：" : ""}
          {lifeEvent.summary}
        </small>
      </article>
    ))}
  </div>;
}

function getChinaLifeEventTerms(item: FocusLifeEvent) {
  return [
    item.person.id,
    item.person.name,
    item.person.courtesyName,
    item.person.primaryPolity,
    item.lifeEvent.title,
    item.lifeEvent.summary,
    item.lifeEvent.type,
    ...item.person.roles,
  ]
    .filter(Boolean)
    .join(" ");
}

function matchesThreeKingdomsLifeEventFilter(item: FocusLifeEvent, filter: ThreeKingdomsFilter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "war") {
    return item.lifeEvent.type === "campaign";
  }

  if (filter === "politics") {
    return ["office", "politics", "turning-point", "abdication"].includes(item.lifeEvent.type);
  }

  const text = getChinaLifeEventTerms(item);

  if (filter === "cao-wei") {
    return (
      text.includes("曹魏") ||
      text.includes("曹操集团") ||
      text.includes("司马")
    );
  }

  if (filter === "shu-han") {
    return text.includes("蜀汉") || text.includes("刘备集团");
  }

  if (filter === "sun-wu") {
    return text.includes("孙吴") || text.includes("江东");
  }

  return item.lifeEvent.year !== null && item.lifeEvent.year < 220;
}

function getChinaLifeEventsForYear(year: number, filter: ThreeKingdomsFilter = "all") {
  return chinaPersonLifeEvents
    .filter((lifeEvent) => isLifeEventInYear(lifeEvent, year))
    .map((lifeEvent) => {
      const person = chinaPersonById.get(lifeEvent.personId);
      // The people index also holds Rome and Persia.
      if (person?.region !== "china") {
        return null;
      }

      return {
        inferred: false,
        lifeEvent,
        person,
        rank: chinaFocusPersonIds.includes(person.id) ? chinaFocusPersonIds.indexOf(person.id) : 100,
      };
    })
    .filter((item): item is FocusLifeEvent => Boolean(item))
    .filter((item) => matchesThreeKingdomsLifeEventFilter(item, filter))
    .sort((left, right) => {
      const leftYear = getLifeEventStartYear(left.lifeEvent) ?? year;
      const rightYear = getLifeEventStartYear(right.lifeEvent) ?? year;
      return (
        left.rank - right.rank ||
        leftYear - rightYear ||
        getLifeEventSortValue(left.lifeEvent) - getLifeEventSortValue(right.lifeEvent) ||
        left.person.name.localeCompare(right.person.name, "zh-Hans-CN")
      );
    })
    .slice(0, 5);
}

function getPersonLifeRange(person: HistoricalPerson, lifeEvents: PersonLifeEvent[]) {
  const lifeMatch = person.life?.match(/^(\d{1,4}|\?)-(\d{1,4}|\?)$/);
  const knownYears = lifeEvents
    .flatMap((lifeEvent) => [getLifeEventStartYear(lifeEvent), getLifeEventEndYear(lifeEvent)])
    .filter((item): item is number => Number.isInteger(item));
  const parsedStart = lifeMatch?.[1] && lifeMatch[1] !== "?" ? Number(lifeMatch[1]) : null;
  const parsedEnd = lifeMatch?.[2] && lifeMatch[2] !== "?" ? Number(lifeMatch[2]) : null;
  const startYear = parsedStart ?? (knownYears.length ? Math.min(...knownYears) : null);
  const endYear = parsedEnd ?? (knownYears.length ? Math.max(...knownYears) : null);

  if (startYear === null || endYear === null || startYear > endYear) {
    return null;
  }

  return { startYear, endYear };
}

function getPersonAnnualTimeline(
  person: HistoricalPerson,
  lifeEvents: PersonLifeEvent[],
  personEvents: HistoricalEvent[],
) {
  const range = getPersonLifeRange(person, lifeEvents);

  if (!range) {
    return [];
  }

  const sortedLifeEvents = [...lifeEvents].sort(
    (left, right) => getLifeEventSortValue(left) - getLifeEventSortValue(right) || left.displayYear.localeCompare(right.displayYear),
  );
  const lifeActivities = sortedLifeEvents.flatMap((lifeEvent): PersonAnnualActivity[] => {
    const startYear = getLifeEventStartYear(lifeEvent);
    const endYear = getLifeEventEndYear(lifeEvent) ?? startYear;
    return startYear === null || endYear === null
      ? []
      : [{
          id: lifeEvent.id,
          title: lifeEvent.title,
          summary: lifeEvent.summary,
          startYear,
          endYear,
          source: "life-event",
        }];
  });
  const linkedEventIds = new Set(lifeEvents.flatMap((lifeEvent) => lifeEvent.relatedEventIds));
  const directEventActivities = personEvents.flatMap((event): PersonAnnualActivity[] => {
    const directlyParticipates = personDirectlyParticipatesInEvent(event, person.id, person.name);
    if (!directlyParticipates || linkedEventIds.has(event.id)) {
      return [];
    }
    return [{
      id: event.id,
      title: event.title,
      summary: event.summary,
      startYear: event.startYear,
      endYear: event.endYear,
      source: "event",
    }];
  });
  const allActivities = [...lifeActivities, ...directEventActivities];
  const annualItems: PersonAnnualTimelineItem[] = [];

  for (let year = range.startYear; year <= range.endYear; year += 1) {
    const activities = allActivities.filter((activity) => activity.startYear <= year && activity.endYear >= year);
    const inferredLifeEvent =
      activities.length > 0
        ? undefined
        : [...sortedLifeEvents]
            .reverse()
            .find((lifeEvent) => {
              const startYear = getLifeEventStartYear(lifeEvent);
              const endYear = getLifeEventEndYear(lifeEvent) ?? startYear;
              return (
                startYear !== null &&
                endYear !== null &&
                endYear < year &&
                year - endYear <= 10 &&
                !["birth", "death", "later-tradition"].includes(lifeEvent.type)
              );
            });
    const inferredFrom = inferredLifeEvent
      ? lifeActivities.find((activity) => activity.id === inferredLifeEvent.id)
      : undefined;

    annualItems.push({ activities, inferredFrom, startYear: year, endYear: year });
  }

  return annualItems.reduce<PersonAnnualTimelineItem[]>((segments, item) => {
    const previous = segments.at(-1);
    if (!previous || previous.endYear + 1 !== item.startYear) {
      segments.push(item);
      return segments;
    }

    const previousActivityIds = previous.activities.map((activity) => activity.id).sort().join("|");
    const itemActivityIds = item.activities.map((activity) => activity.id).sort().join("|");
    const sameRecordedActivities = previous.activities.length > 0 && previousActivityIds === itemActivityIds;
    const sameInference =
      previous.activities.length === 0 &&
      item.activities.length === 0 &&
      previous.inferredFrom?.id === item.inferredFrom?.id;
    const bothUnknown =
      previous.activities.length === 0 &&
      item.activities.length === 0 &&
      !previous.inferredFrom &&
      !item.inferredFrom;

    if (sameRecordedActivities || sameInference || bothUnknown) {
      previous.endYear = item.endYear;
    } else {
      segments.push(item);
    }
    return segments;
  }, []);
}

function getEventsByIds(allEvents: HistoricalEvent[], eventIds: string[]) {
  const seen = new Set<string>();
  return eventIds
    .map((eventId) => allEvents.find((event) => event.id === eventId))
    .filter((event): event is HistoricalEvent => {
      if (!event || seen.has(event.id)) {
        return false;
      }
      seen.add(event.id);
      return true;
    });
}

function getPersonRegionLabel(person?: HistoricalPerson) {
  if (!person) {
    return "";
  }

  const region = person.region === "rome" || person.region === "sasanian-persia" || person.region === "india" ? person.region : "china";
  return getAgeRegionLabel(region);
}

function eventMatchesQuery(event: HistoricalEvent, normalizedQuery: string) {
  if (!normalizedQuery) {
    return true;
  }

  const linkedPeople = (event.personIds ?? [])
    .map((personId) => chinaPersonById.get(personId))
    .filter((person): person is HistoricalPerson => Boolean(person))
    .flatMap((person) => [person.name, person.courtesyName, person.primaryPolity, ...person.roles, ...(person.aliases ?? [])]);
  const text = [
    event.title,
    event.summary,
    event.locationName,
    ...event.people,
    ...linkedPeople,
    ...event.polities,
    ...event.tags,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return text.includes(normalizedQuery);
}

function formatYearSpan(startYear?: number, endYear?: number) {
  if (!startYear && !endYear) {
    return "时间未定";
  }

  if (startYear && endYear && startYear !== endYear) {
    return `${startYear}-${endYear} 年`;
  }

  return `${startYear ?? endYear} 年`;
}

function formatSourceRef(ref: SourceRef) {
  const source = chinaSourceById.get(ref.sourceId);
  const citation = source?.citationShort ?? ref.sourceId;
  return [citation, ref.locator].filter(Boolean).join(" · ");
}

function getSourceRefUrl(ref: SourceRef) {
  return chinaSourceById.get(ref.sourceId)?.url ?? null;
}

function SourceRefLink({
  className,
  interactive = true,
  sourceRef,
}: {
  className?: string;
  interactive?: boolean;
  sourceRef: SourceRef;
}) {
  const label = formatSourceRef(sourceRef);
  const url = getSourceRefUrl(sourceRef);

  if (!interactive || !url) {
    return <span className={className}>{label}</span>;
  }

  return (
    <a className={className} href={url} rel="noreferrer" target="_blank" title={`打开外部全文：${label}`}>
      {label}
    </a>
  );
}

function SourceExcerpt({ quote }: { quote?: string }) {
  if (!quote) {
    return null;
  }

  return (
    <details className="source-excerpt">
      <summary>原文摘录/引用段落</summary>
      <blockquote>{quote}</blockquote>
    </details>
  );
}

function getSourceMentionRef(mention: SourceMention): SourceRef {
  return {
    sourceId: mention.sourceId,
    locator: mention.locator,
    quote: mention.text,
  };
}

function getSourceMentionYearLabel(mention: SourceMention) {
  return mention.year === null ? "年代不详" : `${mention.year}`;
}

type DataLoadStatus = "loading" | "ready" | "error";

function combineDataStatus(...statuses: DataLoadStatus[]): DataLoadStatus {
  if (statuses.includes("error")) return "error";
  if (statuses.includes("loading")) return "loading";
  return "ready";
}

/** Shown in place of an empty state until the data behind it has arrived, so "0 results" never stands in for "still loading". */
function DataLoadState({ status, label, locale }: { status: DataLoadStatus; label: string; locale: Locale }) {
  if (status === "ready") return null;
  if (status === "loading") {
    return <div className="empty-state data-load-state" role="status">{locale === "zh" ? `正在读取${label}……` : `Loading ${label}…`}</div>;
  }
  return (
    <div className="empty-state data-load-state is-error" role="alert">
      <span>{locale === "zh" ? `${label}读取失败。` : `Could not load ${label}.`}</span>
      <button type="button" onClick={() => window.location.reload()}>{locale === "zh" ? "重新载入" : "Reload"}</button>
    </div>
  );
}

function EvidenceField({ label, value }: { label: string; value?: ReactNode }) {
  if (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim().length === 0)
  ) {
    return null;
  }

  return (
    <div className="evidence-field">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CompactEvidenceList({ values }: { values?: string[] }) {
  const cleaned = (values ?? []).filter(Boolean);
  if (!cleaned.length) {
    return null;
  }

  return <>{cleaned.slice(0, 6).join("、")}{cleaned.length > 6 ? ` +${cleaned.length - 6}` : ""}</>;
}

function getPersonIdFromEntityId(entityId: string) {
  return entityId.startsWith("person:") ? entityId.slice("person:".length) : entityId;
}

function getSourceLibraryWorkFilterForSourceId(sourceId: string): EvidenceSourceWorkFilter {
  if (sourceId.includes("sanguozhi")) return "sanguozhi";
  if (sourceId.includes("hanshu-guoxue123")) return "hanshu";
  if (sourceId.includes("houhanshu")) return "houhanshu";
  if (sourceId.includes("jinshu")) return "jinshu";
  if (sourceId.includes("zizhi-tongjian")) return "zztj";
  if (sourceId.includes("herodian")) return "herodian";
  if (sourceId.includes("cassius-dio")) return "cassius-dio";
  if (sourceId.includes("historia-augusta")) return "historia-augusta";
  if (sourceId.includes("zosimus")) return "zosimus";
  if (sourceId.includes("eutropius")) return "eutropius";
  if (sourceId.includes("s-kz") || sourceId.includes("shapur")) return "skz";
  if (sourceId.includes("kartir")) return "kartir";
  if (sourceId.includes("paikuli")) return "paikuli";
  return "all";
}

function isSourceLibrarySourceId(sourceId?: string | null) {
  if (!sourceId) {
    return false;
  }

  return (
    sourceId.includes("guoxue123") ||
    sourceId.startsWith("rome-source-") ||
    sourceId.includes("s-kz") ||
    sourceId.includes("kartir") ||
    sourceId.includes("paikuli")
  );
}

function getEvidenceEventTitle(result: EvidenceSearchResult) {
  return (result.eventLabel ?? result.macroEvent ?? "").trim();
}

function normalizeEvidenceEventText(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

function getEvidenceEventKeywords(label: string) {
  const normalized = normalizeEvidenceEventText(label);
  const keywords: string[] = [];
  ["讨董", "联盟", "官渡", "赤壁", "下邳", "称帝", "禅让", "北伐", "降魏"].forEach((term) => {
    if (normalized.includes(term)) {
      keywords.push(term);
    }
  });
  return keywords;
}

function SourceMentionCard({ compact = false, mention }: { compact?: boolean; mention: SourceMention }) {
  return (
    <article className={`source-mention-card ${compact ? "compact" : ""}`} data-source-mention-id={mention.id}>
      <div className="source-mention-head">
        <span>{getSourceMentionYearLabel(mention)}</span>
        <SourceRefLink className="source-title-link" sourceRef={getSourceMentionRef(mention)} />
      </div>
      {!compact && (
        <div className="source-mention-standard">
          <EvidenceField label="人物" value={<CompactEvidenceList values={mention.mentionedPersonIds} />} />
          <EvidenceField label="事件" value={<CompactEvidenceList values={mention.mentionedEventIds} />} />
          <EvidenceField label="地点" value={<CompactEvidenceList values={mention.mentionedPlaceIds} />} />
        </div>
      )}
      <blockquote>{mention.text}</blockquote>
      {mention.translation && !compact && <p className="source-mention-translation">{mention.translation}</p>}
      {!compact && (
        <div className="source-mention-standard">
          <EvidenceField label="可信度" value={getConfidenceLabel(mention.confidence)} />
          <EvidenceField label="争议" value={mention.disputeNote ?? "未标注"} />
        </div>
      )}
      {!compact && (
        <div className="source-mention-tags">
          <span>{getConfidenceLabel(mention.confidence)}</span>
          {mention.tags.slice(0, 4).map((tag, index) => (
            <span key={`${mention.id}-tag-${index}-${tag}`}>{tag}</span>
          ))}
        </div>
      )}
    </article>
  );
}

function PersonSourceMentionPanel({
  collapsible = false,
  mentions,
}: {
  collapsible?: boolean;
  mentions: SourceMention[];
}) {
  const mentionList = (
    <div className="source-mention-list">
      {mentions.length ? (
        mentions.map((mention) => <SourceMentionCard key={mention.id} mention={mention} />)
      ) : (
        <p>待补充史料提及</p>
      )}
    </div>
  );

  if (collapsible) {
    return (
      <details className="person-source-mention-disclosure">
        <summary>
          <span className="person-source-mention-title">
            <BookOpen size={16} aria-hidden="true" />
            <span>人物史料提及</span>
            <strong>{mentions.length}</strong>
          </span>
          <small>人物档案补充资料；当前事件证据见下方“出处”</small>
        </summary>
        {mentionList}
      </details>
    );
  }

  return (
    <>
      <div className="person-event-heading">
        <BookOpen size={16} aria-hidden="true" />
        <span>史料提及</span>
        <strong>{mentions.length}</strong>
      </div>
      {mentionList}
    </>
  );
}

function LifeEventSources({ lifeEvent }: { lifeEvent: PersonLifeEvent }) {
  const sourceMentions = (lifeEvent.sourceMentionIds ?? [])
    .map((mentionId) => chinaSourceMentionById.get(mentionId))
    .filter((mention): mention is SourceMention => Boolean(mention));

  return (
    <div className="life-event-source-list">
      <div className="life-event-meta">
        <span>{getConfidenceLabel(lifeEvent.confidence)}</span>
        {lifeEvent.sourceRefs.slice(0, 2).map((ref, index) => (
          <SourceRefLink key={`${lifeEvent.id}-ref-${index}-${ref.sourceId}-${ref.locator ?? ""}`} sourceRef={ref} />
        ))}
        {sourceMentions.length > 0 && <span>{sourceMentions.length} 条原文段落</span>}
      </div>
      {sourceMentions.length > 0 && (
        <div className="life-event-source-mentions">
          {sourceMentions.map((mention) => (
            <SourceMentionCard compact key={`${lifeEvent.id}-${mention.id}`} mention={mention} />
          ))}
        </div>
      )}
      {lifeEvent.sourceRefs.some((ref) => ref.quote) && (
        <div className="life-event-excerpts">
          {lifeEvent.sourceRefs
            .filter((ref) => ref.quote)
            .map((ref, index) => (
              <div className="life-event-excerpt" key={`${lifeEvent.id}-quote-${index}-${ref.sourceId}-${ref.locator ?? ""}`}>
                <span>{formatSourceRef(ref)}</span>
                <SourceExcerpt quote={ref.quote} />
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function PersonLifeEventCard({
  lifeEvent,
  linkedEvent,
  selectedEventId,
  onSelectEvent,
}: {
  lifeEvent: PersonLifeEvent;
  linkedEvent?: HistoricalEvent;
  selectedEventId: string;
  onSelectEvent: (event: HistoricalEvent) => void;
}) {
  const isSelected = linkedEvent?.id === selectedEventId;
  const mainContent = (
    <>
      <div className="life-event-year">
        <span>{lifeEvent.displayYear}</span>
        <small>{getLifeEventTypeLabel(lifeEvent.type)}</small>
      </div>
      <div className="life-event-copy">
        <strong>{lifeEvent.title}</strong>
        <p>{lifeEvent.summary}</p>
      </div>
    </>
  );

  return (
    <article
      className={`person-life-event ${linkedEvent ? "clickable" : ""} ${isSelected ? "selected" : ""}`}
      data-person-life-event-id={lifeEvent.id}
    >
      {linkedEvent ? (
        <button className="life-event-main" type="button" onClick={() => onSelectEvent(linkedEvent)}>
          {mainContent}
        </button>
      ) : (
        <div className="life-event-main">{mainContent}</div>
      )}
      <LifeEventSources lifeEvent={lifeEvent} />
    </article>
  );
}

function getRelationTypeLabel(type: string) {
  const labels: Record<string, string> = {
    abdication: "禅让",
    advisor: "辅佐",
    "ally-rival": "联盟转竞争",
    "campaign-opponent": "战役对手",
    commander: "统帅关系",
    "core-ally": "核心同盟",
    "court-control": "朝廷控制",
    defection: "归附转投",
    "family-lineage": "家族承继",
    "family-successor": "父子继承",
    "later-tradition": "后世传统",
    regency: "辅政",
    rival: "竞争",
    enemy: "敌对",
  };

  return labels[type] ?? type;
}

function hasDetailItems(items?: string[]) {
  return Array.isArray(items) && items.length > 0;
}

function getRelationColor(type: string) {
  const colors: Record<string, string> = {
    abdication: "#7a5e9a",
    advisor: "#168069",
    "ally-rival": "#8d6d2b",
    "campaign-opponent": "#9c3f32",
    commander: "#35689a",
    "core-ally": "#2f7d4f",
    "court-control": "#8b3f2d",
    defection: "#7d5d26",
    "family-lineage": "#6f5b28",
    "family-successor": "#6f5b28",
    "later-tradition": "#6f5b91",
    regency: "#5a6f91",
    rival: "#8f6f1f",
    enemy: "#9c3f32",
  };

  return colors[type] ?? "#4b535a";
}

function eventContainsAny(event: HistoricalEvent, terms: string[]) {
  const linkedPeople = (event.personIds ?? [])
    .map((personId) => chinaPersonById.get(personId))
    .filter((person): person is HistoricalPerson => Boolean(person))
    .flatMap((person) => [person.name, person.courtesyName, person.primaryPolity, ...person.roles, ...(person.aliases ?? [])]);
  const text = [event.title, event.summary, event.locationName, ...event.people, ...linkedPeople, ...event.polities, ...event.tags]
    .filter(Boolean)
    .join(" ");

  return terms.some((term) => text.includes(term));
}

function getPersonSearchFields(person: HistoricalPerson | PersonIndexItem) {
  return [person.name, ...(person.aliases ?? []), person.courtesyName, person.primaryPolity, ...person.roles, person.summary].filter(Boolean) as string[];
}

function stemRomanLookupToken(token: string) {
  if (/[\u4e00-\u9fff]/.test(token) || token.length < 5) {
    return token;
  }

  if (token.endsWith("ianus")) {
    return token.slice(0, -2);
  }

  if (token.endsWith("anus")) {
    return token.slice(0, -2);
  }

  if (token.endsWith("ius")) {
    return token.slice(0, -3);
  }

  if (token.endsWith("us")) {
    return token.slice(0, -2);
  }

  if (token.endsWith("a") && token.length > 6) {
    return token.slice(0, -1);
  }

  return token;
}

function normalizePersonLookupText(text: string, stemRomanNames = false) {
  const normalized = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[·.'’`-]/g, " ")
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

  if (!stemRomanNames) {
    return normalized;
  }

  return normalized
    .split(" ")
    .map(stemRomanLookupToken)
    .join(" ")
    .trim();
}

function getLookupKeysFromText(text?: string | null) {
  if (!text) {
    return [];
  }

  const keys = new Set<string>();
  [normalizePersonLookupText(text), normalizePersonLookupText(text, true)].forEach((key) => {
    if (!key) {
      return;
    }
    keys.add(key);
    const tokens = key.split(" ").filter(Boolean);
    if (tokens.length > 1 && /^[a-z0-9 ]+$/.test(key)) {
      for (let index = 1; index < tokens.length; index += 1) {
        const suffixTokens = tokens.slice(index);
        const suffix = suffixTokens.join(" ");
        if (suffixTokens.length > 1) {
          keys.add(suffix);
        }
      }
    }
  });

  return [...keys].filter((key) => key.length >= 2);
}

function getPersonLookupKeys(person: HistoricalPerson | PersonIndexItem | AgePerson) {
  return [person.name, ...(person.aliases ?? [])].flatMap(getLookupKeysFromText);
}

function personContainsAny(person: HistoricalPerson | PersonIndexItem, terms: string[]) {
  const text = getPersonSearchFields(person).join(" ");
  return terms.some((term) => text.includes(term));
}

function getPersonSearchRank(person: HistoricalPerson | PersonIndexItem, normalizedQuery: string) {
  if (!normalizedQuery) {
    return 0;
  }

  const fields = getPersonSearchFields(person).map((field) => field.toLowerCase());
  return fields.reduce((best, field, index) => {
    if (field === normalizedQuery) {
      return Math.min(best, index);
    }

    if (field.includes(normalizedQuery)) {
      return Math.min(best, index + 8);
    }

    return best;
  }, Number.POSITIVE_INFINITY);
}

function matchesPersonIndexFilter(person: HistoricalPerson | PersonIndexItem, filter: PersonIndexFilter) {
  if (filter === "all") {
    return true;
  }

  if ("region" in person && (filter === "rome" || filter === "sasanian-persia")) {
    return person.region === filter;
  }

  if (!("region" in person) && (filter === "rome" || filter === "sasanian-persia")) {
    return false;
  }

  const filterConfig = personIndexFilters.find((item) => item.id === filter);
  return filterConfig ? personContainsAny(person, filterConfig.terms) : true;
}

function matchesPersonRoleFilter(person: HistoricalPerson | PersonIndexItem, filter: PersonRoleFilter) {
  if (filter === "all") {
    return true;
  }

  const filterConfig = personRoleFilters.find((item) => item.id === filter);
  if (!filterConfig) {
    return true;
  }

  const roleText = [...person.roles, person.primaryPolity, person.summary, person.name].join(" ").toLowerCase();
  return filterConfig.terms.some((term) => roleText.includes(term.toLowerCase()));
}

function agePersonContainsAny(person: AgePerson, terms: string[]) {
  const text = [person.name, ...(person.aliases ?? []), person.polity, ...person.roles, person.summary, getAgeRegionLabel(person.region)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return terms.some((term) => text.includes(term.toLowerCase()));
}

function matchesAgeLineFilter(person: AgePerson, filter: PersonIndexFilter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "rome" || filter === "sasanian-persia") {
    return person.region === filter;
  }

  const filterConfig = personIndexFilters.find((item) => item.id === filter);
  return filterConfig ? agePersonContainsAny(person, filterConfig.terms) : true;
}

function matchesAgeRoleFilter(person: AgePerson, filter: PersonRoleFilter) {
  if (filter === "all") {
    return true;
  }

  const filterConfig = personRoleFilters.find((item) => item.id === filter);
  return filterConfig ? agePersonContainsAny(person, filterConfig.terms) : true;
}

function chinaPersonToPersonIndexItem(person: HistoricalPerson): PersonIndexItem {
  const lifeSpan = parseLifeSpan(person.life);
  const region = (person.region === "rome" || person.region === "sasanian-persia" || person.region === "india" ? person.region : "china") as AgeRegionFilter;
  return {
    id: person.id,
    name: person.name,
    aliases: person.aliases ?? [],
    courtesyName: person.courtesyName,
    life: person.life,
    primaryPolity: person.primaryPolity,
    roles: person.roles,
    summary: person.summary,
    source: "person-index",
    region,
    birthYear: person.birthYear ?? lifeSpan.birthYear ?? undefined,
    deathYear: person.deathYear ?? lifeSpan.deathYear,
  };
}

function agePersonToPersonIndexItem(person: AgePerson): PersonIndexItem {
  return {
    id: person.id,
    name: person.name,
    aliases: person.aliases ?? [],
    courtesyName: null,
    life: person.birthYearRange ? `${person.birthYearRange.min}-${person.birthYearRange.max}?-${person.deathYear ?? "?"}` : `${person.birthYear}-${person.deathYear ?? "?"}`,
    primaryPolity: person.polity,
    roles: person.roles,
    summary: person.summary,
    source: "age-supplement",
    region: person.region,
    birthYear: person.birthYear,
    deathYear: person.deathYear,
  };
}

function parseLifeSpan(life: string | null) {
  if (!life) {
    return { birthYear: null, deathYear: null };
  }

  const [birthToken, deathToken] = life.split("-");
  const birthMatch = birthToken?.match(/\d{2,4}/);
  const deathMatch = deathToken?.match(/\d{2,4}/);

  return {
    birthYear: birthMatch && !birthToken.includes("?") ? Number(birthMatch[0]) : null,
    deathYear: deathMatch ? Number(deathMatch[0]) : null,
  };
}

function inferBirthYearRange(person: HistoricalPerson, deathYear: number | null) {
  const activityYears = chinaPersonLifeEvents
    .filter((lifeEvent) => lifeEvent.personId === person.id && !["birth", "death", "later-tradition"].includes(lifeEvent.type))
    .map(getLifeEventStartYear)
    .filter((lifeEventYear): lifeEventYear is number => lifeEventYear !== null);
  const earliestActivityYear = activityYears.length ? Math.min(...activityYears) : null;
  const lowerBounds: number[] = [];
  const upperBounds: number[] = [];

  if (earliestActivityYear !== null) {
    lowerBounds.push(earliestActivityYear - 45);
    upperBounds.push(earliestActivityYear - 20);
  }

  if (deathYear !== null) {
    lowerBounds.push(deathYear - 75);
    upperBounds.push(deathYear - 35);
  }

  if (!lowerBounds.length || !upperBounds.length) {
    return null;
  }

  const min = Math.max(...lowerBounds);
  const max = Math.min(...upperBounds);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    return null;
  }

  return {
    min,
    max,
    note: earliestActivityYear !== null && deathYear !== null
      ? `按最早活动 ${earliestActivityYear} 年约 20-45 岁、卒年 ${deathYear} 年约 35-75 岁估算`
      : earliestActivityYear !== null
        ? `按最早活动 ${earliestActivityYear} 年约 20-45 岁估算`
        : `按卒年 ${deathYear} 年约 35-75 岁估算`,
  };
}

function chinaPersonToAgePerson(person: HistoricalPerson): AgePerson | null {
  const lifeSpan = parseLifeSpan(person.life);
  const birthYear = person.birthYear ?? lifeSpan.birthYear;
  const deathYear = person.deathYear ?? lifeSpan.deathYear;
  const inferredBirthYearRange = birthYear ? null : inferBirthYearRange(person, deathYear);
  if (!birthYear && !inferredBirthYearRange) {
    return null;
  }
  const region = (person.region === "rome" || person.region === "sasanian-persia" || person.region === "india" ? person.region : "china") as AgeRegionFilter;
  const displayBirthYear = birthYear ?? Math.round(((inferredBirthYearRange?.min ?? 0) + (inferredBirthYearRange?.max ?? 0)) / 2);

  return {
    id: person.id,
    name: person.name,
    aliases: person.aliases ?? [],
    region,
    polity: person.primaryPolity,
    roles: person.roles,
    birthYear: displayBirthYear,
    birthYearRange: inferredBirthYearRange ? { min: inferredBirthYearRange.min, max: inferredBirthYearRange.max } : undefined,
    deathYear,
    summary: person.summary,
    source: "person-index",
    agePrecision: birthYear ? "exact" : "estimated",
    ageNote: inferredBirthYearRange?.note,
  };
}

function getAgeRegionLabel(region: AgeRegionFilter) {
  return ageRegionFilters.find((filter) => filter.id === region)?.label ?? region;
}

function getAgePersonState(person: AgePerson, targetYear: number) {
  if (person.birthYearRange) {
    const minAge = targetYear - person.birthYearRange.max;
    const maxAge = targetYear - person.birthYearRange.min;
    const deathAgeMin = person.deathYear ? person.deathYear - person.birthYearRange.max : null;
    const deathAgeMax = person.deathYear ? person.deathYear - person.birthYearRange.min : null;

    if (targetYear < person.birthYearRange.min) {
      return {
        age: maxAge,
        category: "unborn" as const,
        label: `${person.birthYearRange.min - targetYear} 年后出生？`,
        sortRank: 2,
        precision: "estimated" as const,
      };
    }

    if (person.deathYear && targetYear > person.deathYear) {
      return {
        age: Math.round(((deathAgeMin ?? 0) + (deathAgeMax ?? 0)) / 2),
        category: "deceased" as const,
        label: `已故 ${targetYear - person.deathYear} 年，终年约 ${deathAgeMin}-${deathAgeMax} 岁`,
        sortRank: 1,
        precision: "estimated" as const,
      };
    }

    return {
      age: Math.round((minAge + maxAge) / 2),
      category: "alive" as const,
      label: `约 ${Math.max(0, minAge)}-${maxAge} 岁`,
      sortRank: 0,
      precision: "estimated" as const,
    };
  }

  const age = targetYear - person.birthYear;

  if (targetYear < person.birthYear) {
    return {
      age,
      category: "unborn" as const,
      label: `${person.birthYear - targetYear} 年后出生`,
      sortRank: 2,
      precision: "exact" as const,
    };
  }

  if (person.deathYear && targetYear > person.deathYear) {
    return {
      age: person.deathYear - person.birthYear,
      category: "deceased" as const,
      label: `已故 ${targetYear - person.deathYear} 年，终年 ${person.deathYear - person.birthYear} 岁`,
      sortRank: 1,
      precision: "exact" as const,
    };
  }

  return {
    age,
    category: "alive" as const,
    label: `${age} 岁`,
    sortRank: 0,
    precision: "exact" as const,
  };
}

function agePersonSearchRank(person: AgePerson, normalizedQuery: string) {
  if (!normalizedQuery) {
    return 0;
  }

  const fields = [person.name, ...(person.aliases ?? []), person.polity, getAgeRegionLabel(person.region), ...person.roles]
    .filter(Boolean)
    .map((field) => field.toLowerCase());

  return fields.reduce((best, field, index) => {
    if (field === normalizedQuery) {
      return Math.min(best, index);
    }

    if (field.includes(normalizedQuery)) {
      return Math.min(best, index + 8);
    }

    return best;
  }, Number.POSITIVE_INFINITY);
}

function graphTextIncludesQuery(values: Array<string | number | null | undefined>, normalizedQuery: string) {
  if (!normalizedQuery) {
    return true;
  }

  return values
    .filter((value) => value !== null && value !== undefined)
    .join(" ")
    .toLowerCase()
    .includes(normalizedQuery);
}

function claimMatchesGraphStatus(claim: EvidenceGraphEvent["claims"][number], filter: EvidenceGraphClaimStatusFilter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "reviewed") {
    return claim.reviewStatus === "reviewed";
  }

  if (filter === "draft") {
    return claim.reviewStatus !== "reviewed";
  }

  return Boolean(claim.disputeStatus && !["none", "undisputed", "n/a"].includes(claim.disputeStatus.toLowerCase()));
}

function matchesThreeKingdomsFilter(event: HistoricalEvent, filter: ThreeKingdomsFilter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "war") {
    return event.category === "war";
  }

  if (filter === "politics") {
    return event.category === "politics" || eventContainsAny(event, ["称帝", "建立", "禅让", "代魏", "控制朝廷"]);
  }

  if (filter === "cao-wei") {
    return eventContainsAny(event, ["曹操集团", "曹魏", "曹操", "曹丕", "司马", "邓艾", "钟会"]);
  }

  if (filter === "shu-han") {
    return eventContainsAny(event, ["刘备集团", "蜀汉", "刘备", "诸葛亮", "关羽", "刘禅", "姜维"]);
  }

  if (filter === "sun-wu") {
    return eventContainsAny(event, ["孙吴", "孙权", "周瑜", "鲁肃", "陆逊", "建业"]);
  }

  return (
    event.startYear < 220 &&
    eventContainsAny(event, ["东汉", "群雄", "袁绍", "袁术", "董卓", "吕布", "公孙瓒", "刘表", "张鲁", "刘璋"])
  );
}

function getRegionEra(region: RegionInfo, year: number) {
  const runtimeEra = region.eras.find((era) => era.startYear <= year && era.endYear >= year);
  if (runtimeEra) {
    return runtimeEra;
  }

  const overviewEra = getOverviewTimelineEra(getOverviewRegionTimeline(getOverviewTimelineIdFromDetailRegion(region.id)), year);
  if (overviewEra) {
    return {
      startYear: overviewEra.startYear,
      endYear: overviewEra.endYear,
      title: overviewEra.title,
      summary: overviewEra.summary ?? "",
      boundaryType: "effective-control",
      confidence: "medium",
      boundary: [],
      sources: [],
    } satisfies RegionEra;
  }

  return region.eras[region.eras.length - 1];
}

function projectPoints(points: LonLat[]) {
  return points
    .map((point) => projection(point))
    .filter((point): point is [number, number] => Boolean(point));
}

function getBoundaryPath(boundary: LonLat[]) {
  const projectedPoints = projectPoints(boundary.slice(0, -1));

  if (projectedPoints.length < 3) {
    return null;
  }

  return line<[number, number]>()
    .x((point) => point[0])
    .y((point) => point[1])
    .curve(curveLinearClosed)(projectedPoints);
}

function getProjectedPoint(point: LonLat) {
  return projection(point);
}

function collectGeometryCoordinates(geometry: Geometry | null | undefined, collected: LonLat[] = []) {
  if (!geometry) {
    return collected;
  }

  if (geometry.type === "GeometryCollection") {
    for (const child of (geometry as GeoJsonGeometryCollection).geometries) {
      collectGeometryCoordinates(child, collected);
    }
    return collected;
  }

  collectCoordinateValues("coordinates" in geometry ? geometry.coordinates : null, collected);
  return collected;
}

function collectCoordinateValues(value: unknown, collected: LonLat[]) {
  if (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number"
  ) {
    collected.push([value[0], value[1]]);
    return;
  }

  if (Array.isArray(value)) {
    for (const child of value) {
      collectCoordinateValues(child, collected);
    }
  }
}

function getFeatureLabelPoint(geoFeature: Feature<Geometry>) {
  const projectedPoints = collectGeometryCoordinates(geoFeature.geometry)
    .map((point) => projection(point))
    .filter((point): point is [number, number] => Boolean(point));

  if (!projectedPoints.length) {
    return null;
  }

  const xs = projectedPoints.map((point) => point[0]);
  const ys = projectedPoints.map((point) => point[1]);
  return [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...ys) + Math.max(...ys)) / 2,
  ] as [number, number];
}

function getNaturalEarthProperty(geoFeature: Feature<Geometry>, keys: string[]) {
  for (const key of keys) {
    const value = geoFeature.properties?.[key];
    if (typeof value === "string" && value.length) {
      return value;
    }
  }

  return "";
}

function getNaturalEarthScaleRank(geoFeature: Feature<Geometry>) {
  const value = geoFeature.properties?.scalerank ?? geoFeature.properties?.SCALERANK;
  return typeof value === "number" ? value : 99;
}

function getNaturalEarthClass(geoFeature: Feature<Geometry>) {
  return getNaturalEarthProperty(geoFeature, ["featurecla", "FEATURECLA"]).toLowerCase();
}

function getNaturalEarthLabel(geoFeature: Feature<Geometry>) {
  return getNaturalEarthProperty(geoFeature, ["NAME_ZH", "name_zh", "NAME_EN", "name_en", "NAME", "name"]);
}

function shouldShowTerrainLabel(geoFeature: Feature<Geometry>) {
  const rank = getNaturalEarthScaleRank(geoFeature);
  const label = getNaturalEarthLabel(geoFeature);

  return (
    rank <= 2 ||
    /秦岭|青藏|黄土|塔里木|准噶尔|昆仑|祁连|天山|喜马拉雅|戈壁|阴山|大兴安|小兴安|四川|云贵|Qinling|Tibetan|Loess|Tarim|Dzungarian|Kunlun|Qilian|Tien Shan|Himalaya|Gobi|Yin Mountains|Khingan|Sichuan|Yunnan/i.test(
      label,
    )
  );
}

function getProjectedViewBox(northWest: LonLat, southEast: LonLat, padding: number) {
  const topLeft = projection(northWest);
  const bottomRight = projection(southEast);

  if (!topLeft || !bottomRight) {
    return worldViewBox;
  }

  const x = Math.min(topLeft[0], bottomRight[0]) - padding;
  const y = Math.min(topLeft[1], bottomRight[1]) - padding;
  const width = Math.abs(bottomRight[0] - topLeft[0]) + padding * 2;
  const height = Math.abs(bottomRight[1] - topLeft[1]) + padding * 2;

  return `${x} ${y} ${width} ${height}`;
}

function getBoundaryGroups(region: RegionInfo, era: RegionEra) {
  if (era.boundaryGroups?.length) {
    return era.boundaryGroups;
  }

  if (!era.boundary) {
    return [];
  }

  return [
    {
      id: region.id,
      label: region.label,
      boundaryType: era.boundaryType,
      confidence: era.confidence,
      boundary: era.boundary,
    },
  ];
}

function getChinaMapLayer(map: ChinaMapLayer, year: number) {
  return map.eras.find((era) => era.startYear <= year && era.endYear >= year) ?? null;
}

function getChinaBlockControl(controlTimeline: ChinaControlTimeline, blockId: string, year: number) {
  return (
    controlTimeline.records.find(
      (record) => record.blockId === blockId && record.startYear <= year && record.endYear >= year,
    ) ?? null
  );
}

function getChinaBlockControlId(block: ChinaBlock) {
  return block.controlBlockId ?? block.id;
}

function getChinaControllerColor(controllerColorMap: Map<string, string>, controller?: string | null) {
  return controller ? (controllerColorMap.get(controller) ?? "#7d8578") : "#7d8578";
}

function getChinaBlockPath(block: ChinaBlock) {
  const blockFeature = {
    type: "Feature",
    properties: {},
    geometry: {
      ...block.geometry,
      coordinates: block.geometry.coordinates.map((ring) => [...ring].reverse()),
    },
  } as Feature<Geometry, GeoJsonProperties>;

  return path(blockFeature);
}

function formatChinaControlRange(control: Pick<ChinaControlRecord, "startYear" | "endYear"> | null) {
  if (!control) {
    return "待补";
  }

  return control.startYear === control.endYear
    ? `${control.startYear} 年`
    : `${control.startYear}-${control.endYear} 年`;
}

function getChinaControlStatusLabel(status: ChinaControlStatus | undefined) {
  switch (status) {
    case "effective-control":
      return "实际控制";
    case "contested":
      return "争夺中";
    case "frontier":
      return "边缘控制";
    case "nominal-control":
      return "名义控制";
    case "regional-influence":
      return "地区势力";
    default:
      return "待补";
  }
}

function getChinaBlockLevelLabel(level: ChinaBlockLevel) {
  switch (level) {
    case "province":
      return "州级区块";
    case "commandery":
      return "重点郡国";
    case "county-seat":
      return "重点县治";
    default:
      return "区块";
  }
}

function normalizeChinaPlaceText(value?: string | null) {
  return String(value ?? "")
    .replace(/\s+/g, "")
    .replace(/[·,，、。；;：:（）()《》「」『』“”‘’]/g, "")
    .trim();
}

function stripChinaAdminSuffix(value: string) {
  return normalizeChinaPlaceText(value)
    .replace(/(郡国|郡國|属国|屬國|都尉|郡|國|国|州|县|縣|府|道|部)$/u, "")
    .trim();
}

function getChinaBlockPlaceTerms(block: ChinaBlock | null) {
  if (!block) {
    return [];
  }

  const blockedTerms = new Set(["中国", "中原", "郡", "州", "县", "曹魏", "蜀汉", "蜀漢", "孙吴", "孫吳"]);
  const terms = new Set<string>();
  [block.name, stripChinaAdminSuffix(block.name)].forEach((term) => {
    const normalized = normalizeChinaPlaceText(term);
    if (normalized.length >= 2 && !blockedTerms.has(normalized)) {
      terms.add(normalized);
    }
  });

  return [...terms].sort((left, right) => right.length - left.length);
}

function chinaEventPlaceText(event: HistoricalEvent) {
  return normalizeChinaPlaceText([
    event.title,
    event.summary,
    event.locationName,
    ...(event.places ?? []),
    ...(event.tags ?? []),
  ].filter(Boolean).join(" "));
}

function lifeEventMatchesChinaBlock(lifeEvent: PersonLifeEvent, block: ChinaBlock | null, relatedEventIds: Set<string>) {
  if (!block) {
    return false;
  }

  if (lifeEvent.relatedEventIds.some((eventId) => relatedEventIds.has(eventId))) {
    return true;
  }

  const text = normalizeChinaPlaceText([lifeEvent.title, lifeEvent.summary].join(" "));
  return getChinaBlockPlaceTerms(block).some((term) => text.includes(term));
}

function getChinaBlockCenterLabel(block: ChinaBlock | null) {
  if (!block) {
    return "待补";
  }

  return `${block.center[0].toFixed(1)}E, ${block.center[1].toFixed(1)}N`;
}

function getChinaPlaceSourceKey(ref: SourceRef) {
  return `${ref.sourceId}::${ref.locator ?? ""}`;
}

function getPlaceIndexSearchText(block: ChinaBlock, control: DisplayedControl | null) {
  return normalizeChinaPlaceText([
    block.name,
    stripChinaAdminSuffix(block.name),
    block.parent,
    control?.controller,
    control?.status ? getChinaControlStatusLabel(control.status) : null,
    ...block.sources,
  ].filter(Boolean).join(" ")).toLowerCase();
}

function placeMatchesIndexQuery(block: ChinaBlock, control: DisplayedControl | null, normalizedPlaceQuery: string) {
  if (!normalizedPlaceQuery) {
    return true;
  }

  return getPlaceIndexSearchText(block, control).includes(normalizedPlaceQuery);
}

function getEventPlaceLabels(event: HistoricalEvent) {
  const labels = new Set<string>();
  [
    ...(event.placeLinks ?? []).filter((place) => place.role !== "source-context").map((place) => place.label),
    ...(event.places ?? []),
    event.locationName ?? "",
  ].forEach((label) => {
    const trimmed = label.trim();
    if (trimmed) {
      labels.add(trimmed);
    }
  });
  return [...labels];
}

function getEventPlaceRolePriority(role: string) {
  if (role === "primary-location") return 5;
  if (["battlefield", "administrative-seat", "destination", "origin", "affected-area", "route-location"].includes(role)) return 4;
  if (role === "related-location") return 3;
  if (role === "location-candidate") return 2;
  if (role === "source-context") return 1;
  return 0;
}

function getEventPlaceRoleStrength(role: string) {
  if (getEventPlaceRolePriority(role) >= 4) return "direct";
  if (role === "location-candidate") return "candidate";
  return "context";
}

function getEventPlaceRoleLabel(role: string, locale: Locale) {
  const labels: Record<string, [string, string]> = {
    "primary-location": ["主要地点", "Primary"],
    battlefield: ["交战地", "Battlefield"],
    "administrative-seat": ["都城/治所", "Seat"],
    destination: ["目的地", "Destination"],
    origin: ["出发地", "Origin"],
    "affected-area": ["影响区域", "Affected area"],
    "route-location": ["途经地", "Route"],
    "related-location": ["相关地点", "Related"],
    "location-candidate": ["待核地点", "Candidate"],
    "source-context": ["史料提及", "Source mention"],
  };
  return labels[role]?.[locale === "zh" ? 0 : 1] ?? role;
}

function findChinaBlockByPlaceLabel(blocks: ChinaBlock[], label: string) {
  const normalized = stripChinaAdminSuffix(label);
  if (normalized.length < 2) {
    return null;
  }

  return (
    blocks.find((block) =>
      getChinaBlockPlaceTerms(block).some((term) => term === normalized || term.includes(normalized) || normalized.includes(term)),
    ) ?? null
  );
}

function normalizePlaceSearchText(value?: string | null) {
  const raw = String(value ?? "").toLowerCase();
  const compact = normalizeChinaPlaceText(raw).toLowerCase();
  return `${raw} ${compact}`;
}

function getPlaceScopeLabel(kind: PlaceScopeFilter) {
  switch (kind) {
    case "continent":
      return "大陆/宏区";
    case "country":
      return "国家/政权";
    case "region":
      return "区域";
    case "local":
      return "郡县/省份";
    default:
      return "全部地理";
  }
}

function getPlaceTimelineMeta(timelineId: string) {
  return placeTimelineMeta[timelineId] ?? {
    kind: "region" as PlaceScopeFilter,
    areaId: timelineId,
    areaLabel: timelineId,
  };
}

function normalizeHistoricalEvent(event: HistoricalEvent): HistoricalEvent {
  return {
    ...event,
    people: event.people ?? [],
    personIds: event.personIds ?? [],
    personRoles: event.personRoles ?? {},
    polities: event.polities ?? [],
    relatedEvents: event.relatedEvents ?? [],
    tags: event.tags ?? [],
    sources: event.sources ?? [],
  };
}

function normalizeHistoricalPerson(person: HistoricalPerson): HistoricalPerson {
  const aliases = [...(person.aliases ?? []), person.en].filter((alias): alias is string => Boolean(alias));

  return {
    ...person,
    region: person.region ?? "china",
    aliases: [...new Set(aliases)],
    courtesyName: person.courtesyName ?? null,
    life: person.life ?? null,
    birthYear: person.birthYear ?? null,
    deathYear: person.deathYear ?? null,
    primaryPolity: person.primaryPolity ?? "",
    roles: person.roles ?? [],
    summary: person.summary ?? "",
    sourceRefs: person.sourceRefs ?? [],
  };
}

function normalizePersonLifeEvent(lifeEvent: PersonLifeEvent): PersonLifeEvent {
  return {
    ...lifeEvent,
    relatedEventIds: lifeEvent.relatedEventIds ?? [],
    sourceMentionIds: lifeEvent.sourceMentionIds ?? [],
    confidence: lifeEvent.confidence ?? "medium",
    sourceRefs: lifeEvent.sourceRefs ?? [],
  };
}

function normalizePersonRelation(relation: PersonRelation): PersonRelation {
  return {
    ...relation,
    summary: relation.summary ?? "",
    relatedEventIds: relation.relatedEventIds ?? [],
    sourceRefs: relation.sourceRefs ?? [],
  };
}

function applyPeopleIndexData(data: FrontendPeopleIndexDb) {
  chinaPersons = (data.persons ?? []).map(normalizeHistoricalPerson);
  chinaPersonLifeEvents = (data.personLifeEvents ?? []).map(normalizePersonLifeEvent);
  chinaPersonRelations = (data.personRelations ?? []).map(normalizePersonRelation);
  chinaPersonById = new Map(chinaPersons.map((person) => [person.id, person]));
}

function normalizeSourceRecord(source: SourceRecord): SourceRecord {
  return {
    ...source,
    author: source.author ?? "",
    citationShort: source.citationShort ?? source.id,
    note: source.note ?? "",
  };
}

function normalizeSourceMention(mention: SourceMention): SourceMention {
  return {
    ...mention,
    translation: mention.translation ?? null,
    mentionedPersonIds: mention.mentionedPersonIds ?? [],
    mentionedEventIds: mention.mentionedEventIds ?? [],
    mentionedPlaceIds: mention.mentionedPlaceIds ?? [],
    tags: mention.tags ?? [],
    confidence: mention.confidence ?? "medium",
    reviewStatus: mention.reviewStatus ?? "draft",
  };
}

function applySourcesData(data: FrontendSourcesDb) {
  chinaSources = (data.sources ?? []).map(normalizeSourceRecord);
  chinaSourceById = new Map(chinaSources.map((source) => [source.id, source]));
  if (Array.isArray(data.sourceMentions)) {
    chinaSourceMentions = data.sourceMentions.map(normalizeSourceMention);
    chinaSourceMentionById = new Map(chinaSourceMentions.map((mention) => [mention.id, mention]));
  }
}

function applySourceMentionsData(data: FrontendSourceMentionsDb) {
  const mentionMap = new Map(chinaSourceMentions.map((mention) => [mention.id, mention]));
  (data.sourceMentions ?? []).map(normalizeSourceMention).forEach((mention) => {
    mentionMap.set(mention.id, mention);
  });
  chinaSourceMentions = [...mentionMap.values()];
  chinaSourceMentionById = mentionMap;
}

function applyRegionsData(data: FrontendRegionsDb) {
  regions = data.regions?.length ? data.regions : emptyRegions;
}

function applyEventImportanceData(data: EventImportanceDataset) {
  eventImportanceDataset = {
    model: "event-importance",
    defaultImportance: data.defaultImportance ?? "medium",
    records: data.records ?? [],
  };
  eventImportanceById = new Map(eventImportanceDataset.records.map((record) => [record.eventId, record.importance]));
}

function applyPeriodOverviewData(data: FrontendPeriodOverviewDb) {
  overviewYearMin = data.overviewYearMin ?? data.range?.[0] ?? -900;
  overviewYearMax = data.overviewYearMax ?? data.range?.[1] ?? 1912;
  // Older SQLite snapshots predate the corrected title for the 184–280 comparison.
  overviewPeriods = (data.periods ?? []).map(period =>
    period.id === "period-190-310" && period.title === "汉末三国与罗马危机前夜"
      ? { ...period, title: "汉末三国与同期罗马" } : period);
  overviewRegionTimelines = data.regionTimelines ?? [];
  overviewGlobalAnchors = data.globalAnchors ?? [];
  overviewRegionCoordinates = data.regionCoordinates ?? {};
  overviewPeriodRegionCoordinates = data.periodRegionCoordinates ?? {};
}

function getConfidenceLabel(confidence: "high" | "medium" | "low" | undefined) {
  switch (confidence) {
    case "high":
      return "可信度高";
    case "medium":
      return "可信度中";
    case "low":
      return "可信度低";
    default:
      return "可信度待补";
  }
}

function placeConfidenceLabel(control: Pick<ChinaControlRecord, "confidence"> | null | undefined, block: ChinaBlock) {
  return control ? "归属" + getConfidenceLabel(control.confidence) : "边界" + getConfidenceLabel(block.confidence);
}

function getConfidenceLevelLabel(
  confidence: "high" | "medium" | "low" | undefined,
  locale: Locale,
) {
  const labels = {
    high: { zh: "高", en: "High" },
    medium: { zh: "中", en: "Medium" },
    low: { zh: "低", en: "Low" },
  } as const;

  return confidence
    ? labels[confidence][locale]
    : locale === "zh"
      ? "待补"
      : "Unmarked";
}

const chinaBlockBrowseRegionOrder: ChinaBlockBrowseRegion[] = [
  "central",
  "north",
  "northwest",
  "southwest",
  "central-south",
  "southeast",
  "far-south",
  "northeast",
  "frontier",
];

function getChinaBlockBrowseRegion(block: ChinaBlock): ChinaBlockBrowseRegion {
  const [longitude, latitude] = block.center;

  if (longitude < 98 || latitude >= 43) {
    return "frontier";
  }
  if (longitude >= 121 || (longitude >= 118.5 && latitude >= 38)) {
    return "northeast";
  }
  if (latitude < 24) {
    return "far-south";
  }
  if (longitude < 108.5 && latitude < 33.2) {
    return "southwest";
  }
  if (longitude < 110 && latitude >= 33.2) {
    return "northwest";
  }
  if (longitude >= 114.5 && latitude < 32.5) {
    return "southeast";
  }
  if (longitude < 114.5 && latitude < 32.5) {
    return "central-south";
  }
  if (latitude >= 36.5) {
    return "north";
  }
  return "central";
}

function getChinaBlockBrowseRegionLabel(region: ChinaBlockBrowseRegion, locale: Locale) {
  const labels: Record<ChinaBlockBrowseRegion, { zh: string; en: string }> = {
    central: { zh: "中原", en: "Central Plain" },
    north: { zh: "河北与并州", en: "Hebei and Bingzhou" },
    northwest: { zh: "关中与西北", en: "Guanzhong and Northwest" },
    southwest: { zh: "巴蜀", en: "Bashu" },
    "central-south": { zh: "荆楚", en: "Jing-Chu" },
    southeast: { zh: "江东", en: "Jiangdong" },
    "far-south": { zh: "岭南与交州", en: "Lingnan and Jiaozhou" },
    northeast: { zh: "辽东与东北", en: "Liaodong and Northeast" },
    frontier: { zh: "西域与塞外", en: "Western Regions and Frontier" },
  };

  return labels[region][locale];
}

function getRelatedEventRelationLabel(relationType: RelatedEventRef["relationType"], locale: Locale) {
  const labels: Record<RelatedEventRef["relationType"], { zh: string; en: string }> = {
    editorial: { zh: "人工关联", en: "Editorial link" },
    "possible-duplicate": { zh: "疑似重复", en: "Possible duplicate" },
    "shared-participant": { zh: "共同人物", en: "Shared participant" },
    "same-historical-context": { zh: "同一历史对象", en: "Shared context" },
    "same-place-context": { zh: "同地同时段", en: "Shared place context" },
  };
  return labels[relationType][locale];
}

function getLifeEventTypeLabel(type: PersonLifeEvent["type"]) {
  const labels: Record<PersonLifeEvent["type"], string> = {
    abdication: "禅让",
    accession: "即位",
    birth: "出生",
    campaign: "战事",
    crisis: "危机",
    death: "死亡",
    deposition: "失位",
    diplomacy: "外交",
    "later-tradition": "传统称呼",
    office: "任位",
    politics: "政治",
    reform: "改革",
    religion: "宗教",
    reign: "统治",
    service: "仕历",
    strategy: "谋略",
    "turning-point": "转折",
    war: "战争",
  };

  return labels[type] ?? type;
}

function getLifeEventSortValue(lifeEvent: PersonLifeEvent) {
  if (Number.isInteger(lifeEvent.year)) {
    return lifeEvent.year as number;
  }

  return lifeEvent.type === "birth" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
}

function isChinaPolity(group: BoundaryGroup | ChinaPolity): group is ChinaPolity {
  return "capitalName" in group;
}

function getRegionSummary(region: RegionInfo, regionEvents: HistoricalEvent[], year: number, eventDensity: EventDensity) {
  const era = getRegionEra(region, year);
  const yearEvents = regionEvents
    .filter((event) => isPinnedToYear(event, year) && shouldShowWorldEvent(event, eventDensity))
    .sort(sortEventsByYearThenTitle);

  if (!yearEvents.length) {
    return `${year} 年背景：${era.summary}`;
  }

  return `${year} 年：${yearEvents.map((event) => event.title).join("、")}。${era.summary}`;
}

function WorldMap({
  activeRegion,
  hoveredRegion,
  onHover,
  onSelect,
  onEnter,
  onClearSummary,
  year,
  viewBox = worldViewBox,
}: {
  activeRegion: Region;
  hoveredRegion: Region | null;
  onHover: (region: Region | null) => void;
  onSelect: (region: Region) => void;
  onEnter: (region: Region) => void;
  onClearSummary: () => void;
  year: number;
  viewBox?: string;
}) {
  return (
    <div className="map-frame" aria-label="世界地图总览">
      <svg
        className="world-map"
        viewBox={viewBox}
        role="group"
        aria-label="世界地图"
        onClick={onClearSummary}
      >
        {spherePath && <path className="sphere" d={spherePath} onClick={onClearSummary} />}
        {graticulePath && <path className="graticule" d={graticulePath} />}
        <g>
          {countries.map((country, index) => {
            const d = path(country);
            return d ? <path className="country" d={d} key={index} onClick={onClearSummary} /> : null;
          })}
        </g>

        {regions.filter((region) => worldMapRegionOrder.includes(region.id)).map((region) => {
          const isActive = region.id === activeRegion;
          const isHovered = region.id === hoveredRegion;
          const era = region.eras.find(item => item.startYear <= year && year <= item.endYear);
          if (!era) return null;
          const canEnter = hasOverviewMap(region.id, year);
          const openRegion = () => canEnter ? onEnter(region.id) : onSelect(region.id);
          const boundaryPath = era.boundary ? getBoundaryPath(era.boundary) : null;
          if (!boundaryPath) {
            return null;
          }

          return (
            <g key={region.id}>
              <path
                className={`historical-boundary confidence-${era.confidence} boundary-${era.boundaryType} ${
                  isActive ? "active" : ""
                } ${isHovered ? "hovered" : ""}`}
                d={boundaryPath}
                style={{ "--accent": region.accent } as React.CSSProperties}
                onMouseEnter={() => onHover(region.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(region.id)}
                onBlur={() => onHover(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  openRegion();
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  event.stopPropagation();
                  if (!event.repeat) openRegion();
                }}
                tabIndex={0}
                role="button"
                aria-label={`${canEnter ? "进入" : "选择"}${region.label}`}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function getTerrainHeight(lon: number, lat: number) {
  const ridge = (centerLon: number, centerLat: number, lonSpread: number, latSpread: number, height: number) => {
    const lonDistance = (lon - centerLon) / lonSpread;
    const latDistance = (lat - centerLat) / latSpread;
    return height * Math.exp(-(lonDistance * lonDistance + latDistance * latDistance));
  };

  return (
    0.02 +
    ridge(88, 32, 12, 8, 1.6) +
    ridge(80, 42, 8, 3, 0.75) +
    ridge(96, 36, 9, 2.4, 0.55) +
    ridge(106, 33, 7, 1.6, 0.38) +
    ridge(101, 27, 5.5, 5, 0.55) +
    ridge(113, 42, 8, 3, 0.35) +
    ridge(116, 25, 8, 4, 0.26)
  );
}

function getLocalTerrainPoint(physical: NaturalEarthPhysical, lon: number, lat: number, height = 0) {
  const { west, east, south, north } = physical.bbox;
  const x = ((lon - west) / (east - west) - 0.5) * 10.8;
  const z = (0.5 - (lat - south) / (north - south)) * 6.5;
  return { x, y: height, z };
}

function ChinaTerrain3DMap({ onClearSummary, physical }: { onClearSummary: () => void; physical: NaturalEarthPhysical }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let disposed = false;
    let animationFrame = 0;
    let cleanupResize = () => {};

    async function renderTerrain() {
      const THREE = await import("three");
      const canvas = canvasRef.current;
      if (!canvas || disposed) {
        return;
      }

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xd6e2dd);

      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 6.1, 8.4);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true, canvas });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      const resize = () => {
        const bounds = canvas.getBoundingClientRect();
        renderer.setSize(bounds.width, bounds.height, false);
        camera.aspect = bounds.width / bounds.height;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener("resize", resize);
      cleanupResize = () => window.removeEventListener("resize", resize);

      scene.add(new THREE.HemisphereLight(0xf2f5eb, 0x65736d, 2.2));
      const sun = new THREE.DirectionalLight(0xffffff, 2.4);
      sun.position.set(-3, 7, 4);
      scene.add(sun);

      const terrainGroup = new THREE.Group();
      scene.add(terrainGroup);

      const width = 10.8;
      const depth = 6.5;
      const geometry = new THREE.PlaneGeometry(width, depth, 128, 82);
      const positions = geometry.attributes.position;
      const colors: number[] = [];
      const color = new THREE.Color();

      for (let index = 0; index < positions.count; index += 1) {
        const x = positions.getX(index);
        const planarY = positions.getY(index);
        const lon = physical.bbox.west + (x / width + 0.5) * (physical.bbox.east - physical.bbox.west);
        const lat = physical.bbox.south + (planarY / depth + 0.5) * (physical.bbox.north - physical.bbox.south);
        const height = getTerrainHeight(lon, lat);
        positions.setXYZ(index, x, height, -planarY);

        if (height > 1.0) {
          color.setRGB(0.62, 0.56, 0.44);
        } else if (height > 0.45) {
          color.setRGB(0.51, 0.56, 0.43);
        } else {
          color.setRGB(0.63, 0.69, 0.56);
        }
        colors.push(color.r, color.g, color.b);
      }

      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();

      const material = new THREE.MeshStandardMaterial({
        metalness: 0,
        roughness: 0.92,
        vertexColors: true,
      });
      const terrain = new THREE.Mesh(geometry, material);
      terrainGroup.add(terrain);

      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(width, depth),
        new THREE.MeshStandardMaterial({
          color: 0x7ea9b7,
          opacity: 0.28,
          transparent: true,
          roughness: 0.65,
        }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = -0.015;
      terrainGroup.add(water);

      const riverMaterial = new THREE.LineBasicMaterial({ color: 0x2b6f96, transparent: true, opacity: 0.72 });
      for (const river of physical.rivers.features.filter((featureItem) => getNaturalEarthScaleRank(featureItem) <= 2)) {
        const points = collectGeometryCoordinates(river.geometry)
          .map(([lon, lat]) => {
            const local = getLocalTerrainPoint(physical, lon, lat, getTerrainHeight(lon, lat) + 0.035);
            return new THREE.Vector3(local.x, local.y, local.z);
          })
          .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.z));

        if (points.length >= 2) {
          terrainGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), riverMaterial));
        }
      }

      const animate = () => {
        const time = performance.now() * 0.001;
        terrainGroup.rotation.y = Math.sin(time * 0.35) * 0.045;
        renderer.render(scene, camera);
        animationFrame = window.requestAnimationFrame(animate);
      };
      animate();
    }

    renderTerrain();

    return () => {
      disposed = true;
      cleanupResize();
      window.cancelAnimationFrame(animationFrame);
    };
  }, [physical]);

  return (
    <div className="terrain-3d-frame" onClick={onClearSummary}>
      <canvas ref={canvasRef} aria-label="中国区域 3D 地形" />
    </div>
  );
}

// Demo-matched linear projection: lon 89?, 136?00; lat 55?, 16?0
function cmdProject(lon: number, lat: number): [number, number] {
  return [((lon - 89) / (136 - 89)) * 100, ((55 - lat) / (55 - 16)) * 80];
}

function mapPlaceName(block: ChinaBlock, annualName?: string) {
  return (annualName ?? block.name).replace(/、+$/, "");
}

const PUZZLE_VIEWBOX = "0 0 100 80";

type MapComparisonMode = "off" | "all" | "handovers";

function ChinaMapYearInput({ year, min, max, onSelect, onEdit }: {
  year: number; min: number; max: number; onSelect: (year: number) => void; onEdit: () => void;
}) {
  const [draft, setDraft] = useState(String(year));
  useEffect(() => setDraft(String(year)), [year]);
  return (
    <label>年份 <input className="main-map-year-select" type="number" aria-label="地图年份"
      min={min} max={max} value={draft} onFocus={onEdit}
      onChange={event => {
        setDraft(event.currentTarget.value);
        const next = event.currentTarget.valueAsNumber;
        if (Number.isInteger(next) && next >= min && next <= max) onSelect(next);
      }}
      onBlur={() => setDraft(String(year))}
      onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }}
    /></label>
  );
}

type MapLayerToggles = { terrain: boolean; places: boolean };
const MAP_LAYER_STORAGE_KEY = "chronoatlas.mapLayers";
function readMapLayers(): MapLayerToggles {
  try {
    const stored = JSON.parse(window.localStorage.getItem(MAP_LAYER_STORAGE_KEY) ?? "{}");
    return { terrain: stored.terrain !== false, places: stored.places !== false };
  } catch {
    return { terrain: true, places: true };
  }
}
const chinaHillshade = hillshadeImage(cmdProject, chinaHillshadeUrl);
const chinaRivers = riverPaths(cmdProject);

// The regional coast loads with this map. It shares the commandery projection and never receives clicks.
const [contextX, contextY] = cmdProject(0, 0);
const contextTransform = `translate(${contextX} ${contextY}) scale(${cmdProject(1, 0)[0] - contextX} ${cmdProject(0, 1)[1] - contextY})`;
const commanderyContext = <g className="cmd-atlas-context" aria-hidden="true" pointerEvents="none">
  <g transform={contextTransform}>
    {/* Keep historical shores and Hokkaido on the local layer. Leave Batanes on the regional coast. */}
    <defs>
      <clipPath id="cmd-surroundings">
        <path d="M0-30H200V89H0Z M107 19V42L136 45H139V45.7H147.1V21.5H119L112 17H108Z" clipRule="evenodd" />
      </clipPath>
    </defs>
    <use className="cmd-coast" href={`${chinaCoastUrl}#land`} clipPath="url(#cmd-surroundings)" />
    <path className="cmd-graticule" d={[
      ...Array.from({ length: 19 }, (_, i) => `M${(i + 1) * 10} -30V89`),
      ...Array.from({ length: 11 }, (_, i) => `M0 ${(i - 2) * 10}H200`),
    ].join("")} />
  </g>
</g>;

const compassRose = <svg className="cmd-compass" aria-hidden="true" viewBox="-36 -48 72 84" fill="none">
  <text x="0" y="-33" textAnchor="middle">北</text>
  <circle r="24" strokeWidth=".65" />
  <circle r="21" strokeWidth="3" strokeDasharray=".7 3.423" />
  <path d="M-30 0H30M0-31V31M-16-16L16 16M-16 16L16-16" strokeWidth=".65" />
  <path d="M0-28L5-5L23 0L5 5L0 27L-5 5L-23 0L-5-5Z" strokeWidth="1" fill="#173e44" />
  <path d="M0-28V0L-5-5ZM0 27V0L5 5ZM-23 0H0L-5 5ZM23 0H0L5-5Z" stroke="none" fill="currentColor" />
  <circle r="2.5" fill="#173e44" />
</svg>;

function JourneyLegendToggle() {
  const [expanded, setExpanded] = useState(false);
  return (
    <button type="button" className="journey-legend-toggle" aria-expanded={expanded}
      onClick={() => setExpanded(open => !open)}>
      <Layers size={15} aria-hidden="true" />
      {expanded ? "收起图例" : "展开图例"}
      <ChevronRight size={14} aria-hidden="true" />
    </button>
  );
}

function ChinaCommanderyPuzzleMap({
  atlas,
  journeyLayer,
  sealed = false,
  battle,
  result,
  affiliations,
  yearChanges,
  readingIds,
  comparisonMode,
  onToggleComparison,
  activeBlockId,
  blocks,
  blockById,
  controllerColorMap,
  hoveredBlockId,
  onSelectBlock,
  onHoverBlock,
  onClearSummary,
  year,
  viewBox: puzzleViewBox,
  onViewChange: setPuzzleViewBox,
  selectedController,
  onSelectController,
  colorMode,
  onColorModeChange,
  selectedProvince,
  onSelectProvince,
}: {
  atlas: ChinaMapRuntime;
  journeyLayer?: (element: SVGGElement | null) => void;
  /** The annual map knows how the year ends. While a decision is open it answers no question about a block. */
  sealed?: boolean;
  /** The battle a reader may enter in this year. */
  battle?: MapBattle;
  result?: BattleMapResult;
  affiliations: ChinaAffiliations;
  yearChanges: Map<string, MapYearChange>;
  readingIds: ReadonlySet<string>;
  comparisonMode: MapComparisonMode;
  onToggleComparison: () => void;
  activeBlockId: string | null;
  blocks: ChinaBlock[];
  blockById: Map<string, ChinaBlock>;
  controllerColorMap: Map<string, string>;
  hoveredBlockId: string | null;
  onSelectBlock: (blockId: string, peopleId?: string) => void;
  onHoverBlock: (blockId: string | null) => void;
  onClearSummary: () => void;
  year: number;
  viewBox: string;
  onViewChange: (view: string) => void;
  selectedController: string;
  onSelectController: (controller: string) => void;
  colorMode: MapColorMode;
  onColorModeChange: (mode: MapColorMode) => void;
  selectedProvince: string;
  onSelectProvince: (province: string) => void;
}) {
  const { mapPeriodAt, singleMapControl, mapDisplayPaint, mapDisplayLabel, mapInfluenceAt,
    mapControllerName, mapSharedLabel, mapChangeLabels, provinceCatalog, influenceDotColor } = atlas;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setSvgSize({ width: contentRect.width, height: contentRect.height });
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  // A pointer move inside one block only repositions the tooltip, not all the polygons.
  const [tooltipId, setTooltipId] = useState<string | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const tipTransform = useRef("");
  const attachTooltip = useCallback((node: HTMLDivElement | null) => {
    tooltipRef.current = node;
    if (node) node.style.transform = tipTransform.current;
  }, []);
  const [layers, setLayers] = useState(readMapLayers);
  const toggleLayer = (layer: keyof MapLayerToggles) => setLayers(current => {
    const next = { ...current, [layer]: !current[layer] };
    try { window.localStorage.setItem(MAP_LAYER_STORAGE_KEY, JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  });
  const showChanges = comparisonMode !== "off" && colorMode === "faction";
  const activityBlocks = useMemo(() => {
    const byBlock = new Map<string, typeof yellowTurbanAccounts>();
    for (const account of yellowTurbanActivities(year)) {
      const accounts = byBlock.get(account.featureId) ?? [];
      accounts.push(account);
      byBlock.set(account.featureId, accounts);
    }
    return byBlock;
  }, [year]);
  const [viewX, viewY, viewWidth, viewHeight] = puzzleViewBox.split(" ").map(Number);
  // The SVG fits the viewBox with xMidYMid meet; wide and tall screens expose extra map on either side.
  const unitsPerPixel = svgSize.width && svgSize.height
    ? Math.max(viewWidth / svgSize.width, viewHeight / svgSize.height) : viewWidth / 640;
  const labelSize = (svgSize.width >= 640 ? 13 : 12) * unitsPerPixel;
  const flagScale = Math.min(viewWidth / 62, 7 * unitsPerPixel);
  const stripePeriod = viewWidth / 90;
  const sharedStripePeriod = viewWidth / 56;
  const dotSpacing = 6 * unitsPerPixel;
  const { flagLabels, flagBounds } = useMemo(() => {
    const flagLabels = new Map<string, string>();
    const flagBounds: LabelRect[] = [];
    const ordered = [...activityBlocks].sort(([a], [b]) => Number(b === activeBlockId) - Number(a === activeBlockId));
    for (const [id, accounts] of ordered) {
      const block = blockById.get(id);
      if (!block) continue;
      const [x, y] = cmdProject(...block.center);
      const label = accounts[0].group.label.split(" · ").at(-1) ?? accounts[0].group.label;
      const colors = new Set(accounts.map(row => row.group.color)).size;
      const flagRight = x + (1.85 + (colors - 1) * .9) * flagScale;
      const rect = { left: x - .45 * flagScale, right: flagRight + (label.length * 2 + .3) * flagScale,
        top: y - 2.6 * flagScale, bottom: y + .45 * flagScale };
      if (flagBounds.some(other => other.left < rect.right && other.right > rect.left &&
        other.bottom > rect.top && other.top < rect.bottom)) rect.right = flagRight;
      else flagLabels.set(id, label);
      flagBounds.push(rect);
    }
    return { flagLabels, flagBounds };
  }, [activityBlocks, activeBlockId, blockById, flagScale]);
  useEffect(() => {
    const svg = svgRef.current;
    if (svg) return attachMapPan(svg, () => setTooltipId(null), setPuzzleViewBox);
  }, [setPuzzleViewBox]);
  const zoomMap = useCallback((scale: number) => {
    const [x, y, width, height] = puzzleViewBox.split(" ").map(Number);
    const nextWidth = Math.max(8, Math.min(160, width * scale));
    const nextHeight = nextWidth * height / width;
    setPuzzleViewBox(normalizeMapView(`${x + (width - nextWidth) / 2} ${y + (height - nextHeight) / 2} ${nextWidth} ${nextHeight}`));
  }, [puzzleViewBox, setPuzzleViewBox]);

  // Pre-cache projected path strings (same approach as demo's geoCache)
  const pathCache = useMemo(() => {
    const cache = new Map<string, string>();

    blocks.forEach((block) => {
      let pathString = "";

      block.geometry.coordinates.forEach((ring) => {
        if (ring.length < 3) {
          return;
        }

        pathString += `M${ring
          .map((point) => {
            const projected = cmdProject(point[0], point[1]);
            return `${projected[0].toFixed(2)},${projected[1].toFixed(2)}`;
          })
          .join("L")}Z`;
      });

      cache.set(block.id, pathString);
    });

    return cache;
  }, [blocks]);

  const blockEntries = useMemo(
    () =>
      blocks.map(block => {
        const period = mapPeriodAt(block.id, year);
        const paint = mapDisplayPaint(period, year, block.id);
        const holder = paint.kind === "handover" && result?.blocks.get(block.id)?.holder;
        return { block, period, paint: holder ? { ...paint, controllers: [holder] } : paint,
          frontier: colorMode === "faction" ? frontierAreaAt(block.id, year, period) : undefined,
          shared: period?.type === "shared" ? period : null,
          province: affiliations.get(block.id)!, control: singleMapControl(block.id, period) };
      }),
    [atlas, affiliations, blocks, year, colorMode, result],
  );
  const northeastBlock = colorMode === "faction" ? blockEntries.find(({ block, period }) =>
    period?.type === "unresolved" && isNortheastBlock(block.id, year))?.block : undefined;
  const hasFrontierAreas = blockEntries.some(entry => entry.frontier);
  const borderEdges = useMemo(() => sharedMapEdges(blocks, cmdProject), [blocks]);
  const placeBlocks = useMemo(() => placeReadingBlockIndex(blocks, year), [blocks, year]);
  const yearPlaces = useMemo(() => placesAt(year).map(place => ({ ...place, point: cmdProject(...place.lonLat) })), [year]);
  const zoomedIn = viewWidth <= 55;
  const shownPlaces = useMemo(() => layers.places ? yearPlaces.filter(place => place.role || zoomedIn) : [],
    [layers.places, yearPlaces, zoomedIn]);
  const showNortheastNames = Boolean(northeastBlock) && (!selectedController || selectedController === "northeast-peoples");
  const peopleBounds = useMemo(() => showNortheastNames ? northeastNameBounds(year, labelSize) : [],
    [showNortheastNames, year, labelSize]);
  const placeSize = (svgSize.width >= 640 ? 4.2 : 3.6) * unitsPerPixel;
  const { placeBounds, placeMarkers } = useMemo(() =>
    layoutPlaceLabels(shownPlaces, placeSize, labelSize, peopleBounds),
    [shownPlaces, placeSize, labelSize, peopleBounds]);
  // Remember each block's fill key; when the year changes, blocks whose holder changed flash once.
  const fillKeys = useMemo(() => new Map(blockEntries.map(({ block, paint }) =>
    [block.id, paint.kind + ":" + paint.controllers.join("/")])), [blockEntries]);
  const previousFill = useRef<{ year: number; mode: MapColorMode; keys: Map<string, string> } | null>(null);
  const [flash, setFlash] = useState<{ year: number; ids: string[] } | null>(null);
  useEffect(() => {
    const previous = previousFill.current;
    previousFill.current = { year, mode: colorMode, keys: fillKeys };
    // Leaving faction colouring ends any flash at once: its expiry timer is cancelled by this rerun.
    if (previous && previous.mode !== colorMode) setFlash(null);
    if (!previous || previous.year === year || previous.mode !== colorMode || colorMode !== "faction") return;
    const ids = changedFillKeys(previous.keys, fillKeys);
    setFlash(ids.length ? { year, ids } : null);
    if (!ids.length) return;
    const timer = window.setTimeout(() => setFlash(current => current?.year === year ? null : current), 2400);
    return () => window.clearTimeout(timer);
  }, [year, colorMode, fillKeys]);
  const eastSeaLand = useMemo(() => eastSeaLandPath(cmdProject), []);

  const labelAnchors = useMemo(() => new Map(blocks.map(block =>
    [block.id, cmdProject(...commanderyLabelAnchor(block.center, block.geometry.coordinates))]
  )), [blocks]);
  const labelCandidates = useMemo(() => blockEntries.filter(({ block }) => block !== northeastBlock)
    .map(({ block, province, frontier }) => {
      const [x, y] = labelAnchors.get(block.id)!;
      return { id: block.id, canonicalId: block.canonicalBlockId ?? block.id, x, y,
        name: frontier?.label ?? mapPlaceName(block, province.displayName),
        isFrontier: Boolean(frontier), laterNameOnly: province.laterNameOnly };
    }), [blockEntries, labelAnchors, northeastBlock]);
  const labelEntries = useMemo(() => {
    const extraX = Math.max(0, (svgSize.width * unitsPerPixel - viewWidth) / 2);
    const extraY = Math.max(0, (svgSize.height * unitsPerPixel - viewHeight) / 2);
    return selectCommanderyLabels(labelCandidates, {
      bounds: { left: viewX - extraX, right: viewX + viewWidth + extraX,
        top: viewY - extraY, bottom: viewY + viewHeight + extraY },
      fontSize: labelSize, zoomedIn: viewWidth <= 60, selectedId: activeBlockId, readingIds,
      reserved: [...flagBounds, ...placeBounds], compact: unitsPerPixel > .15,
    });
  }, [viewX, viewY, viewWidth, viewHeight, svgSize, unitsPerPixel, labelCandidates, labelSize,
    activeBlockId, readingIds, flagBounds, placeBounds]);
  const riverObstacles = useMemo(() => [...flagBounds, ...placeBounds, ...labelEntries.map(({ x, y, name }) => ({
    left: x - name.length * labelSize / 2, right: x + name.length * labelSize / 2,
    top: y - labelSize * .65, bottom: y + labelSize * .65,
  }))], [flagBounds, placeBounds, labelEntries, labelSize]);

  // One pattern per palette, including years where a single transition affects most of the map.
  const influenceFills = useMemo(() => {
    const fills = new Map<string, { base: string; other?: string }>();
    for (const { paint } of blockEntries) {
      if (paint.kind !== "influence") continue;
      const key = paint.controllers.join("-");
      if (fills.has(key)) continue;
      const [first, second] = paint.controllers;
      fills.set(key, {
        base: getChinaControllerColor(controllerColorMap, first),
        other: second && getChinaControllerColor(controllerColorMap, second),
      });
    }
    return fills;
  }, [blockEntries, controllerColorMap]);

  const yearControllers = useMemo(() => {
    const controllerSet = new Map<string, string>();

    blockEntries.forEach(({ paint }) => {
      for (const name of paint.controllers) {
        controllerSet.set(name, getChinaControllerColor(controllerColorMap, name));
      }
    });

    return Array.from(controllerSet.entries()).sort((left, right) => left[0].localeCompare(right[0], "zh-Hans-CN"));
  }, [blockEntries, controllerColorMap]);

  const yearProvinces = useMemo(() => {
    const entries = new Map<string, { id: string; label: string; color: string }>();
    blockEntries.forEach(({ province }) => {
      if (province.provinceId) entries.set(province.provinceId, { id: province.provinceId, label: province.label, color: province.color });
    });
    return [...entries.values()].sort((a, b) => a.label.localeCompare(b.label, "zh-Hans-CN"));
  }, [blockEntries]);
  const namedRanges = colorMode === "province" ? yearProvinces :
    yearControllers.map(([name, color]) => ({ id: name, label: mapControllerName(name, year), color }));
  const stateKeys: { id: string; label: string; color?: string }[] = [];
  const pendingLabel = colorMode === "province" ? "州属待考" : "全年归属待考";
  if (colorMode === "province") {
    const pending = blockEntries.find(entry => !entry.province.provinceId);
    if (pending) stateKeys.push({ id: "unverified", label: pendingLabel, color: pending.province.color });
  } else {
    if (blockEntries.some(entry => entry.block !== northeastBlock && !entry.frontier && entry.paint.kind === "unverified")) {
      stateKeys.push({ id: "unverified", label: pendingLabel, color: getChinaControllerColor(controllerColorMap) });
    }
    const shared = blockEntries.flatMap(entry => entry.shared ? [entry.shared] : []);
    if (northeastBlock || hasFrontierAreas) stateKeys.push({ id: "northeast-peoples", label: "活动地域示意", color: northeastLegendFill });
    if (shared.length) {
      const [a, b] = shared[0].controllers.map(name => getChinaControllerColor(controllerColorMap, name));
      const labels = new Set(shared.map(mapSharedLabel));
      stateKeys.push({ id: "shared", label: labels.size === 1 ? mapSharedLabel(shared[0]) : "同期或推定分据",
        color: `repeating-linear-gradient(135deg, ${a} 0 4px, ${b} 4px 7px, #3b3831 7px 8px)` });
    }
    if (influenceFills.size) {
      const hasYearStart = blockEntries.some(({ block, period, paint }) =>
        paint.kind === "influence" && mapInfluenceAt(period, year, block.id)?.basis === "年初势力");
      stateKeys.push({ id: "influence", label: hasYearStart ? "点纹 · 年初或范围推定" : "点纹 · 范围推定",
        color: "radial-gradient(#352e28 1px, transparent 1.2px) 0 0 / 5px 5px #c5b18b" });
    }
    if (blockEntries.some(entry => entry.period?.type === "changing" && !entry.period.handoverPlace)) {
      stateKeys.push({ id: "changing", label: "年内局势有变" });
    }
    const transfers = result ? [] : blockEntries.filter(entry => entry.paint.kind === "handover");
    if (transfers.length) {
      const previousHolders = new Set(transfers.map(entry => entry.period?.handoverFrom));
      const base = previousHolders.size === 1 ? getChinaControllerColor(controllerColorMap, transfers[0].period?.handoverFrom) : "#c5b18b";
      stateKeys.push({ id: "handover", label: "当地年内易手 · 底色为易手前势力", color: `repeating-linear-gradient(45deg, ${base} 0 6px, #352e28 6px 7px, #f7eaca 7px 8px)` });
    }
  }
  const selectedRange = colorMode === "province" ? selectedProvince : selectedController;
  const resultKeys = result ? battleResultKeys(result, colorMode === "faction") : [];
  const resultFilter = resultKeys.find(item => item.id === selectedRange);
  const selectedKey = resultFilter ?? [...stateKeys, ...namedRanges].find(item => item.id === selectedRange);
  const statusLabels: Record<string, string> = { unverified: pendingLabel, influence: "范围推定", shared: "双方分据", changing: "年内局势有变", handover: "当地年内易手", "northeast-peoples": "活动地域示意" };
  const selectedLabel = selectedKey?.label ?? statusLabels[selectedRange] ?? (colorMode === "province"
    ? provinceCatalog.provinces.find(item => item.id === selectedRange)?.name ?? "所选州"
    : mapControllerName(selectedRange, year));
  const selectRange = colorMode === "province" ? onSelectProvince : onSelectController;
  const borderPath = useMemo(() => {
    if (colorMode !== "faction") return "";
    const sides = new Map(blockEntries.flatMap(({ block, control, paint }) =>
      control && paint.kind === "single" && control.confidence !== "low" && control.status !== "frontier" ? [[block.id, control.controller] as const] : []));
    return annualBorderPath(borderEdges, sides, selectedRange);
  }, [blockEntries, borderEdges, colorMode, selectedRange]);

  const handleWheel = useCallback((event: React.WheelEvent) => {
    event.preventDefault();

    const svgElement = svgRef.current;
    if (!svgElement) {
      return;
    }

    zoomMap(event.deltaY > 0 ? 1.1 : 0.9);
  }, [zoomMap]);

  const handleMouseMove = useCallback((event: React.MouseEvent<SVGSVGElement>) => {
    if (event.buttons) return;
    const element = (event.target as Element).closest("[data-block-id], [data-label-for]");
    if (!element) {
      setTooltipId(null);
      return;
    }

    const blockId = element.getAttribute("data-block-id") ?? element.getAttribute("data-label-for");
    if (!blockId) {
      setTooltipId(null);
      return;
    }

    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }

    const x = event.clientX - rect.left + 14;
    const y = event.clientY - rect.top - 35;
    tipTransform.current = `translate(${x}px, ${y}px)`;
    if (tooltipRef.current) tooltipRef.current.style.transform = tipTransform.current;
    setTooltipId(blockId);
  }, []);

  // Callouts may sit over a neighbour. Use the same destination as their polygon,
  // leaving keyboard navigation on the polygon and drag suppression on the SVG.
  function labelTarget(id: string | undefined) {
    if (!id || sealed) return {};
    return {
      "data-label-for": id,
      onMouseEnter: () => onHoverBlock(id),
      onMouseLeave: () => onHoverBlock(null),
      onClick: (event: React.MouseEvent) => {
        event.stopPropagation();
        onSelectBlock(id);
      },
    };
  }

  const tooltipBlock = tooltipId && !sealed ? blockById.get(tooltipId) : null;
  const tooltipProvince = tooltipBlock ? affiliations.get(tooltipBlock.id) : null;
  const tooltipPeriod = tooltipBlock ? mapPeriodAt(tooltipBlock.id, year) : undefined;
  const showHandovers = showChanges && (comparisonMode === "handovers" || !!result);
  const handoverSites = showHandovers ? blockEntries.flatMap(({ block, province }) => {
    const change = yearChanges.get(block.id);
    return change?.kind === "handover"
      ? [{ block, name: mapPlaceName(block, province.displayName), place: change.now.handoverPlace }]
      : [];
  }) : [];
  const tooltipChange = tooltipBlock && colorMode === "faction" ? yearChanges.get(tooltipBlock.id) : undefined;
  function battleLabel(id: string) {
    const change = result?.blocks.get(id);
    if (change) return `本战战果 · ${change.place.zh}${change.to.zh} · `;
    return result?.other.has(id) ? "同年其他易手 · " : "";
  }

  return (
    <div className="map-frame map-mode-commandery" data-comparing={showChanges || undefined}>
      <svg
        ref={svgRef}
        id="china-commandery-map"
        className="commandery-puzzle-svg"
        viewBox={puzzleViewBox}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={`${year} 年中国地块地图`}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const [x, y, w, h] = puzzleViewBox.split(" ").map(Number);
          const moves: Record<string, number[]> = { ArrowLeft: [-w * .08, 0], ArrowRight: [w * .08, 0], ArrowUp: [0, -h * .08], ArrowDown: [0, h * .08] };
          if (moves[event.key]) { event.preventDefault(); setPuzzleViewBox(normalizeMapView(`${x + moves[event.key][0]} ${y + moves[event.key][1]} ${w} ${h}`)); }
        }}
        onClick={onClearSummary}
        onWheel={handleWheel}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTooltipId(null)}
      >
        <defs>
          {northeastBlock && <NortheastMapFill />}
          {hasFrontierAreas && <FrontierMapFills />}
          {colorMode === "faction" && blockEntries.map(({ block, shared }) => shared &&
            <pattern id={`china-split-${block.id}`} key={block.id} patternUnits="userSpaceOnUse"
              width={sharedStripePeriod} height={sharedStripePeriod} patternTransform="rotate(45)">
              <rect width={sharedStripePeriod} height={sharedStripePeriod} fill={getChinaControllerColor(controllerColorMap, shared.controllers[0])} />
              <rect width={sharedStripePeriod / 2} height={sharedStripePeriod} fill={getChinaControllerColor(controllerColorMap, shared.controllers[1])} />
              <rect width={sharedStripePeriod / 8} height={sharedStripePeriod} fill="#3b3831" />
            </pattern>)}
          {colorMode === "faction" && Array.from(influenceFills, ([key, { base, other }]) =>
            <pattern id={`china-influence-${key}`} key={key} patternUnits="userSpaceOnUse"
              width={dotSpacing} height={dotSpacing}>
              <rect width={dotSpacing} height={dotSpacing} fill={base} />
              <circle cx={dotSpacing / 2} cy={dotSpacing / 2} r={dotSpacing * (other ? .36 : .17)}
                fill={other ?? influenceDotColor(base)} opacity={other ? 1 : .75} />
            </pattern>)}
          {colorMode === "faction" && blockEntries.map(({ block, paint }) => paint.kind === "handover" &&
            <pattern id={`china-handover-${block.id}`} key={block.id} patternUnits="userSpaceOnUse"
              width={stripePeriod} height={stripePeriod} patternTransform="rotate(-45)">
              <rect width={stripePeriod} height={stripePeriod} fill={getChinaControllerColor(controllerColorMap, paint.controllers[0])} />
              <rect width={stripePeriod / 4} height={stripePeriod} fill="#352e28" />
              <rect width={stripePeriod / 8} height={stripePeriod} fill="#f7eaca" />
            </pattern>)}
        </defs>

        {commanderyContext}
        <path className="cmd-land-outline" d={eastSeaLand} aria-hidden="true" />

        {blockEntries.map(({ block }) => {
          const blockPath = pathCache.get(block.id);
          if (!blockPath) {
            return null;
          }

          return (
            <path
              className="cmd-gap-fill"
              d={blockPath}
              fill="none"
              key={`${block.id}-gap-fill`}
            />
          );
        })}

        {blockEntries.map(({ block, period, paint, province, frontier }) => {
          const blockPath = pathCache.get(block.id);
          if (!blockPath) {
            return null;
          }

          const color = colorMode === "province" ? province.color
            : block === northeastBlock ? "url(#northeast-peoples-fill)"
            : frontier ? frontierAreaFill(frontier)
            : paint.kind === "influence" ? `url(#china-influence-${paint.controllers.join("-")})`
            : paint.kind === "shared" ? `url(#china-split-${block.id})`
            : paint.kind === "handover" ? `url(#china-handover-${block.id})` : getChinaControllerColor(controllerColorMap, paint.controllers[0]);
          const affiliationLabel = colorMode === "province" ? province.mapLabel : battleLabel(block.id) + mapDisplayLabel(period, year, block.id);
          const rangeId = colorMode === "province" ? province.provinceId || "unverified"
            : block === northeastBlock || frontier ? "northeast-peoples" : paint.kind;
          const inRange = resultFilter ? resultFilter.ids.includes(block.id)
            : rangeId === selectedRange || (colorMode === "faction" && (paint.controllers.includes(selectedRange)
            || (selectedRange === "changing" && period?.type === "changing" && !period.handoverPlace)));
          const isActive = activeBlockId === block.id;
          const isHovered = hoveredBlockId === block.id;
          const activity = activityBlocks.get(block.id)?.map(row => `${row.group.label} · ${row.kind}`).join("、");
          const annualChange = showChanges ? yearChanges.get(block.id) : undefined;
          const change = comparisonMode === "all" || annualChange?.kind === "handover" ? annualChange : undefined;
          // On the closing map the result keys draw each handover once, above the terrain.
          const changeClass = change && !(result && change.kind === "handover") ? "year-change-" + change.kind : "";

          return (
            <path
              className={`cmd ${isActive ? "active" : ""} ${isHovered ? "hovered" : ""} ${selectedRange ? (inRange ? "range-selected" : "outside-faction") : ""} ${changeClass}`}
              d={blockPath}
              fill={color}
              data-controllers={journeyLayer && colorMode === "faction" ? paint.controllers.join(" ") : undefined}
              key={block.id}
              {...sealed ? { style: { pointerEvents: "none" } } : {
                "data-block-id": block.id,
                "data-affiliation": affiliationLabel,
                onFocus: () => onHoverBlock(block.id),
                onBlur: () => onHoverBlock(null),
                onMouseEnter: () => onHoverBlock(block.id),
                onMouseLeave: () => onHoverBlock(null),
                onClick: (event: React.MouseEvent<SVGPathElement>) => {
                  event.stopPropagation();
                  const transform = block === northeastBlock && event.detail > 0 ? event.currentTarget.getScreenCTM() : null;
                  const point = transform && new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
                  onSelectBlock(block.id, point ? northeastPeopleAtPoint(point.x, point.y) : undefined);
                },
                tabIndex: 0,
                role: "button",
                "aria-pressed": isActive,
                "aria-label": `选择地块 · ${mapPlaceName(block, province.displayName)} · ${affiliationLabel}` + (activity ? ` · ${activity}` : "") + (change ? " · " + mapChangeLabels(change, year).join("，") : ""),
                onKeyDown: (event: React.KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelectBlock(block.id); } },
              }}
            />
          );
        })}

        {layers.terrain && <g className="map-terrain" aria-hidden="true" pointerEvents="none">
          <image className="map-hillshade" href={chinaHillshade.href} x={chinaHillshade.x} y={chinaHillshade.y}
            width={chinaHillshade.width} height={chinaHillshade.height} preserveAspectRatio="none" />
          {chinaRivers.map(river => (river.tier < 3 || zoomedIn) &&
            <path key={river.id} className={`map-river tier-${river.tier}`} d={river.d} />)}
        </g>}
        {borderPath && <path className="cmd-faction-border" d={borderPath} aria-hidden="true" />}
        {colorMode === "faction" && !sealed && flash?.ids.map(id => pathCache.has(id) &&
          <path key={`${flash.year}-${id}`} className="cmd-year-flash" d={pathCache.get(id)} aria-hidden="true" />)}
        {!result && handoverSites.map(({ block }) => <path key={block.id} className="cmd-handover-outline" d={pathCache.get(block.id)} aria-hidden="true" />)}
        {resultKeys.map(key => <g key={key.id} className={`cmd-result-outline ${key.id}`}
          opacity={resultFilter && resultFilter !== key ? .2 : 1} aria-hidden="true">
          {key.ids.map(id => <path key={id} d={pathCache.get(id)} />)}
        </g>)}
        {activeBlockId && <path className="cmd-selected-outline" d={pathCache.get(activeBlockId)} aria-hidden="true" />}
        <g aria-hidden="true" pointerEvents="none">
          {labelEntries.map(({ id, name, x, y, anchorX, anchorY }) => {
            const dx = anchorX - x, dy = anchorY - y;
            const distance = Math.max(Math.abs(dx) / (name.length * labelSize / 2), Math.abs(dy) / (labelSize / 2));
            return <g key={id}>
              {distance > 1 && <line x1={anchorX} y1={anchorY} x2={x + dx / distance} y2={y + dy / distance}
                stroke="#e8dcc8" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
              <text className="cmd-label-text" {...labelTarget(id)} style={{ fontSize: labelSize }} x={x} y={y}
                dominantBaseline="central" textAnchor="middle">{name}</text>
            </g>;
          })}
        </g>
        {layers.terrain && <g aria-hidden="true" pointerEvents="none">
          {chinaRivers.map(river => river.label && (river.tier === 1 || zoomedIn) && !riverObstacles.some(rect =>
            Math.abs(river.label![0] - (rect.left + rect.right) / 2) < (rect.right - rect.left) / 2 + river.name.length * labelSize * .45 &&
            Math.abs(river.label![1] - (rect.top + rect.bottom) / 2) < (rect.bottom - rect.top) / 2 + labelSize * .5) &&
            <text key={river.id} className="map-river-label" x={river.label[0]} y={river.label[1]}
              style={{ fontSize: labelSize * .85 }} textAnchor="middle">{river.name}</text>)}
        </g>}
        {placeMarkers.length > 0 && <g className="map-places" aria-hidden="true" pointerEvents="none">
          {placeMarkers.map(({ id, name, icon, point: [x, y], size, label }) => <g key={id} {...labelTarget(placeBlocks.get(id))}
            className={`map-place ${icon}`} data-place-id={journeyLayer ? id : undefined} transform={`translate(${x} ${y})`}>
            {icon === "imperial" || icon === "seat" ? (
              <g className="cmd-gate" transform={`scale(${size / 4})`}>
                <path d="M-5.5 4V-3H-3V-1H-1.5V-4H1.5V-1H3V-3H5.5V4H1.5V2A1.5 1.5 0 0 0-1.5 2V4Z" />
                {icon === "imperial" && <path className="cmd-banner" d="M0-3V-9L6-7L0-5" />}
              </g>
            )
              : icon === "pass" ? <path d={`M${-size * .9} ${size * .6}L0 ${-size * .8}L${size * .9} ${size * .6}`} />
              : <circle r={size * .55} />}
            {label && <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="central"
              style={{ fontSize: label.fontSize }}>{name}</text>}
          </g>)}
        </g>}
        {!sealed && [...activityBlocks].map(([id, accounts]) => {
          const block = blockById.get(id);
          if (!block) return null;
          const [x, y] = cmdProject(...block.center);
          const groupColors = [...new Set(accounts.map(row => row.group.color))];
          return (
            <g key={id} data-block-id={id} className="map-activity-flag" aria-hidden="true"
              transform={`translate(${x} ${y}) scale(${flagScale})`}
              onMouseEnter={() => onHoverBlock(id)} onMouseLeave={() => onHoverBlock(null)}
              onClick={event => { event.stopPropagation(); onSelectBlock(id); }}>
              <rect x="-.45" y="-1.9" width={1.9 + groupColors.length * .3} height="2.35" fill="transparent" />
              <path d="M0 0V-1.65" stroke="#fff5d6" strokeWidth=".24" />
              {groupColors.map((color, index) =>
                <path key={color} transform={`translate(${index * .9} 0)`} d="M0-1.8 1.62-1.8 1.22-1.28 1.62-.75 0-.75Z"
                  fill={color} stroke="#282017" strokeWidth=".14" />)}
              {flagLabels.has(id) && <text x={1.85 + (groupColors.length - 1) * .9} y="-.5" className="map-activity-label">
                {flagLabels.get(id)}
              </text>}
            </g>
          );
        })}
        {showNortheastNames && <NortheastMapNames year={year} fontSize={labelSize} />}
        {battle && !journeyLayer && svgSize.width > 0 && <BattleMark battle={battle} project={cmdProject} unit={unitsPerPixel}
          bounds={[viewX + (viewWidth - svgSize.width * unitsPerPixel) / 2, viewY + (viewHeight - svgSize.height * unitsPerPixel) / 2,
            svgSize.width * unitsPerPixel, svgSize.height * unitsPerPixel]} />}
        {journeyLayer && <g ref={journeyLayer} pointerEvents="none" aria-hidden="true"
          style={{ "--journey-unit": unitsPerPixel } as React.CSSProperties} />}
      </svg>

      {!zoomedIn && compassRose}
      {tooltipBlock && (
        <div className="cmd-tip" ref={attachTooltip} style={{ left: 0, top: 0 }}>
          <b>{mapPlaceName(tooltipBlock, tooltipProvince?.displayName)}</b>
          <br />
          <span>{colorMode === "province" ? tooltipProvince?.mapLabel : battleLabel(tooltipBlock.id) + mapDisplayLabel(tooltipPeriod, year, tooltipBlock.id)} · {year} 年</span>
          {tooltipChange && mapChangeLabels(tooltipChange, year).map(label => <div key={label}>{label}</div>)}
          {yearPlaces.filter(place => placeBlocks.get(place.id) === tooltipBlock.id).map(place =>
            <div key={place.id} className="cmd-tip-place">{place.name} · {placeRoleLabel(place)}</div>)}
          {activityBlocks.get(tooltipBlock.id)?.map(row => <div key={row.key}>{row.group.label} · {row.kind}</div>)}
        </div>
      )}

      <div className="main-map-color-switch" role="group" aria-label="地图着色">
        <button type="button" aria-pressed={colorMode === "faction"} onClick={() => onColorModeChange("faction")}>势力</button>
        <button type="button" aria-pressed={colorMode === "province"} onClick={() => onColorModeChange("province")}>州</button>
        {colorMode === "faction" && !sealed && <button type="button" aria-pressed={comparisonMode === "all"} onClick={onToggleComparison}>年度变化</button>}
      </div>
      <div className="main-map-tools" aria-label="地图视野">
        <button type="button" aria-label="放大地图" title="放大" onClick={() => zoomMap(.8)}><Plus size={16} /></button>
        <button type="button" aria-label="缩小地图" title="缩小" onClick={() => zoomMap(1.25)}><Minus size={16} /></button>
        <button type="button" aria-label="恢复地图视野" title="全图" onClick={() => setPuzzleViewBox(PUZZLE_VIEWBOX)}><Maximize size={15} /></button>
        <button type="button" aria-pressed={layers.terrain} title="山地起伏与主要河流" onClick={() => toggleLayer("terrain")}><Mountain size={16} />地形</button>
        <button type="button" aria-pressed={layers.places} title="都城、治所；放大后显示城邑与关隘" onClick={() => toggleLayer("places")}><Castle size={16} />城市</button>
      </div>
      <div className="cmd-legend" role="group" aria-label={colorMode === "province" ? "州属分布" : "势力范围"}>
        {journeyLayer && !sealed && <JourneyLegendToggle />}
        {result && <div className="map-result-key" aria-label="战役战果与全年易手" role="group">
          {resultKeys.map(({ id, label, note }) => colorMode === "province" ?
            <span key={id} className={id}>{label}</span> :
            <button key={id} type="button" className={id} aria-pressed={selectedRange === id}
              onClick={() => selectRange(selectedRange === id ? "" : id)}>
              {label}{note && <small>{note}</small>}
            </button>)}
        </div>}
        {showChanges && (!result || comparisonMode === "all") && <div className="map-year-change-key" aria-label="年度变化图例">
          {!result && <span className="handover">当地有据易手</span>}
          {comparisonMode === "all" && <><span className="inferred">推定归属变化</span><span className="basis">依据或状态变化</span></>}
        </div>}
        {showHandovers && (handoverSites.length ? <details className="map-handover-list">
            <summary>{year} 年 · {result ? `全年有据易手 ${handoverSites.length} 块` : `${handoverSites.length} 个地块有易手记载`}</summary>
            {(result ? [result.inBattle, result.other] : [null]).map((group, i) => group?.size === 0 ? null :
              <div key={i}>
                {group && <strong>{group === result?.inBattle ? "本战" : "其他"}</strong>}
                {handoverSites.filter(({ block }) => !group || group.has(block.id)).map(({ block, name, place }) =>
                  <button type="button" key={block.id} onClick={() => onSelectBlock(block.id)}>
                    {name}{place && name !== place && ` · ${place}`}
                  </button>)}
              </div>)}
          </details> : <div className="map-handover-list">{year} 年 · 暂无当地易手记载</div>)}
        {!sealed && <div className="map-state-keys">
          {colorMode === "faction" && blockEntries.some(({ paint }) => paint.kind === "single") &&
            <span className="map-solid-key" title="点击地块可查看当年的归属依据">
              纯色 · 单方势力{blockEntries.some(({ period, paint }) => paint.kind === "single" && period?.type === "template") && "（含旧图推定）"}
            </span>}
          {stateKeys.map(({ id, label, color }) => (
            <button type="button" key={id} aria-pressed={selectedRange === id} onClick={() => selectRange(id)}>
              {color ? <i style={{ background: color }} /> : <CalendarDays size={14} aria-hidden="true" />}{label}
            </button>
          ))}
          {borderPath && <span className="map-frontier-key" title="虚线沿不同势力的相邻地块绘制">地块归属示意线</span>}
          {activityBlocks.size > 0 && <span className="map-activity-key">⚑ 部众活动</span>}
          {activeBlockId && (activityBlocks.has(activeBlockId) || yellowTurbanPeriodActivities(year, activeBlockId).length > 0) &&
            <button className="map-activity-read" type="button" onClick={() => document.getElementById("china-map-local-notes")?.focus()}>
              读部众记载 ↓
            </button>}
        </div>}
        {!sealed && namedRanges.length > 0 && <div className="map-range-keys" role="group" aria-label={colorMode === "province" ? "按州筛选" : "按势力筛选"}>
          {namedRanges.map(({ id, label, color }) => (
            <button type="button" key={id} aria-pressed={selectedRange === id} onClick={() => selectRange(id)}>
              <i style={{ background: color }} />{label}
            </button>
          ))}
        </div>}
        {selectedRange && <div className="map-range-selection">
          <span role="status">{selectedKey ? selectedLabel : `${year} 年「${selectedLabel}」暂无可标范围`}</span>
          <button type="button" onClick={() => selectRange("")}>显示全部</button>
        </div>}
      </div>
    </div>
  );
}

function ChinaRegionMap({
  atlas,
  journeyLayer,
  sealed = false,
  battle,
  result,
  affiliations,
  yearChanges,
  readingIds,
  comparisonMode,
  onToggleComparison,
  activeBlockId,
  blocks,
  cities,
  controllerColorMap,
  hoveredBlockId,
  mapMode,
  onSelectBlock,
  onHoverBlock,
  onClearSummary,
  physical,
  year,
  viewBox,
  onViewChange,
  selectedController,
  onSelectController,
  colorMode,
  onColorModeChange,
  selectedProvince,
  onSelectProvince,
}: {
  atlas: ChinaMapRuntime;
  journeyLayer?: (element: SVGGElement | null) => void;
  /** The annual map knows how the year ends. While a decision is open it answers no question about a block. */
  sealed?: boolean;
  /** The battle a reader may enter in this year. */
  battle?: MapBattle;
  /** Battle outcomes and the separate handovers in the final year. */
  result?: BattleMapResult;
  affiliations: ChinaAffiliations;
  activeBlockId: string | null;
  blocks: ChinaBlock[];
  cities: ChinaMapLayer["cities"];
  readingIds: ReadonlySet<string>;
  yearChanges: Map<string, MapYearChange>;
  comparisonMode: MapComparisonMode;
  onToggleComparison: () => void;
  controllerColorMap: Map<string, string>;
  hoveredBlockId: string | null;
  mapMode: ChinaMapMode;
  onSelectBlock: (blockId: string, peopleId?: string) => void;
  onHoverBlock: (blockId: string | null) => void;
  onClearSummary: () => void;
  physical: NaturalEarthPhysical;
  year: number;
  viewBox: string;
  onViewChange: (view: string) => void;
  selectedController: string;
  onSelectController: (controller: string) => void;
  colorMode: MapColorMode;
  onColorModeChange: (mode: MapColorMode) => void;
  selectedProvince: string;
  onSelectProvince: (province: string) => void;
}) {
  const blockById = useMemo(() => new Map(blocks.map((block) => [block.id, block])), [blocks]);
  if (mapMode === "three-d") {
    return <ChinaTerrain3DMap onClearSummary={onClearSummary} physical={physical} />;
  }

  if (mapMode === "commandery") {
    return (
      <ChinaCommanderyPuzzleMap
        journeyLayer={journeyLayer}
        sealed={sealed}
        battle={battle}
        result={result}
        atlas={atlas}
        affiliations={affiliations}
        readingIds={readingIds}
        yearChanges={yearChanges}
        comparisonMode={comparisonMode}
        onToggleComparison={onToggleComparison}
        viewBox={viewBox}
        onViewChange={onViewChange}
        selectedController={selectedController}
        onSelectController={onSelectController}
        colorMode={colorMode}
        onColorModeChange={onColorModeChange}
        selectedProvince={selectedProvince}
        onSelectProvince={onSelectProvince}
        activeBlockId={activeBlockId}
        blocks={blocks}
        blockById={blockById}
        controllerColorMap={controllerColorMap}
        hoveredBlockId={hoveredBlockId}
        onSelectBlock={onSelectBlock}
        onHoverBlock={onHoverBlock}
        onClearSummary={onClearSummary}
        year={year}
      />
    );
  }

  const blockEntries = blocks.map(block => ({ block, control: atlas.mapControlAt(block.id, year) }));
  return (
    <div className={`map-frame map-mode-${mapMode}`} aria-label="中国区域地图">
      <svg
        className="world-map regional-map"
        viewBox={chinaViewBox}
        role="img"
        aria-label="中国及周边区域地图"
        onClick={onClearSummary}
      >
        <defs>
          <pattern id="contested-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <path className="control-hatch-line" d="M 0 0 L 0 7" />
          </pattern>
        </defs>
        {graticulePath && <path className="graticule" d={graticulePath} />}
        {physical.land.features.map((geoFeature, index) => {
          const landPath = path(geoFeature);
          if (!landPath) {
            return null;
          }

          return <path className="regional-land" d={landPath} key={`land-${index}`} onClick={onClearSummary} />;
        })}

        {(mapMode === "political" || mapMode === "terrain") && (
          <>
            {physical.geographyRegions.features.map((geoFeature, index) => {
              const regionPath = path(geoFeature);
              if (!regionPath) {
                return null;
              }

              return (
                <path
                  className={`terrain-region terrain-${getNaturalEarthClass(geoFeature).replace(/[^a-z]+/g, "-")}`}
                  d={regionPath}
                  key={`terrain-${index}`}
                />
              );
            })}

            {physical.lakes.features.map((geoFeature, index) => {
              const lakePath = path(geoFeature);
              if (!lakePath) {
                return null;
              }

              return <path className="physical-lake" d={lakePath} key={`lake-${index}`} />;
            })}

            {physical.rivers.features.map((geoFeature, index) => {
              const riverPath = path(geoFeature);
              if (!riverPath) {
                return null;
              }

              return (
                <path
                  className={`physical-river ${getNaturalEarthScaleRank(geoFeature) <= 2 ? "major" : ""}`}
                  d={riverPath}
                  key={`river-${index}`}
                />
              );
            })}

            {mapMode === "terrain" &&
              physical.geographyRegions.features.map((geoFeature, index) => {
                if (!shouldShowTerrainLabel(geoFeature)) {
                  return null;
                }

                const labelPoint = getFeatureLabelPoint(geoFeature);
                const label = getNaturalEarthLabel(geoFeature);
                if (!labelPoint || !label) {
                  return null;
                }

                return (
                  <text className="terrain-label" key={`terrain-label-${index}`} x={labelPoint[0]} y={labelPoint[1]}>
                    {label}
                  </text>
                );
              })}
          </>
        )}

        {mapMode === "political" && (
          <>
            {blockEntries.map(({ block, control }) => {
              const blockPath = getChinaBlockPath(block);
              if (!blockPath) {
                return null;
              }

              const color = getChinaControllerColor(controllerColorMap, control?.controller);
              const isActive = activeBlockId === block.id;
              const isHovered = hoveredBlockId === block.id;
              const status = control?.status ?? "frontier";
              const confidence = control?.confidence ?? block.confidence;

              return (
                <g key={block.id}>
                  <path
                    className={`control-block level-${block.level} status-${status} confidence-${confidence} ${
                      isActive ? "active" : ""
                    } ${isHovered ? "hovered" : ""}`}
                    d={blockPath}
                    style={{ "--controller-color": color } as React.CSSProperties}
                    onMouseEnter={() => onHoverBlock(block.id)}
                    onMouseLeave={() => onHoverBlock(null)}
                    onFocus={() => onHoverBlock(block.id)}
                    onBlur={() => onHoverBlock(null)}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelectBlock(block.id);
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`选择控制区块：${block.name}`}
                  />
                  {status === "contested" && <path className="control-block-hatch" d={blockPath} />}
                </g>
              );
            })}

            {physical.rivers.features
              .filter((geoFeature) => getNaturalEarthScaleRank(geoFeature) <= 2)
              .map((geoFeature, index) => {
                const riverPath = path(geoFeature);
                if (!riverPath) {
                  return null;
                }

                return <path className="political-river-overlay" d={riverPath} key={`river-overlay-${index}`} />;
              })}

            {blockEntries.map(({ block, control }) => {
              const center = getProjectedPoint(block.center);
              if (!center) {
                return null;
              }

              return (
                <g className="control-block-label" key={`${block.id}-label`}>
                  <text x={center[0]} y={center[1]}>
                    {block.name}
                  </text>
                  <text className="controller-name" x={center[0]} y={center[1] + 4.4}>
                    {control?.controller ?? "待补"}
                  </text>
                </g>
              );
            })}

            {cities.map((city) => {
              const cityPoint = getProjectedPoint(city.coordinates);
              if (!cityPoint) {
                return null;
              }

              return (
                <g className={`city-marker city-${city.kind}`} key={city.id}>
                  <circle cx={cityPoint[0]} cy={cityPoint[1]} r={city.kind === "capital" ? 1.9 : 1.25} />
                  <text x={cityPoint[0] + 2.4} y={cityPoint[1] - 1.8}>
                    {city.label}
                  </text>
                </g>
              );
            })}
          </>
        )}
      </svg>
    </div>
  );
}

function OverviewWorldMap({ viewBox = worldViewBox, decorative = false }: { viewBox?: string; decorative?: boolean } = {}) {
  return (
    <svg className="overview-base-map" viewBox={viewBox} role={decorative ? undefined : "img"} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : "世界粗略底图"}>
      {spherePath && <path className="sphere" d={spherePath} />}
      {graticulePath && <path className="graticule" d={graticulePath} />}
      <g>
        {countries.map((country, index) => {
          const d = path(country);
          return d ? <path className="country" d={d} key={index} /> : null;
        })}
      </g>
    </svg>
  );
}

const overviewGeography = <OverviewWorldMap decorative />;
const overviewLand = path(feature(atlas, atlas.objects.land)) ?? "";

// These country shapes only locate a regional timeline when dated outlines are unavailable.
function geographicLink(ids: string[]) {
  const areas = atlas.objects.countries.geometries.filter((area): area is TopoPolygon | TopoMultiPolygon =>
    (area.type === "Polygon" || area.type === "MultiPolygon") && ids.includes(String(area.id)));
  return path(merge(atlas, areas)) ?? "";
}

const geographicLinks = {
  china: geographicLink(["156"]),
  "central-asia": geographicLink(["398", "417", "762", "795", "860"]),
  rome: geographicLink(["380", "300", "792"]), // Italy, Greece and Anatolia
};
const romanProvinceOutline = romeProvinces.flatMap(province => province.rings.map(getBoundaryPath)).join("");

function datedOutline(id: FocusRegion, year: number) {
  if (id === "rome" && hasOverviewMap("rome", year)) return romanProvinceOutline;
  const era = regions.find(region => region.id === id)?.eras.find(e => e.startYear <= year && year <= e.endYear);
  return (era?.boundary && getBoundaryPath(era.boundary)) || geographicLinks[id];
}

function overviewOutlines(year: number, viewBox = worldViewBox) {
  return { viewBox, land: overviewLand, paths: {
    china: datedOutline("china", year), rome: datedOutline("rome", year),
    "central-asia": geographicLinks["central-asia"],
  } };
}

// Use the same projection for the basemap and its two city markers.
const focusMapFrame = { x: 450, y: 60, width: 400, height: 175 };
const focusMapViewBox = Object.values(focusMapFrame).join(" ");
const focusGeography = <OverviewWorldMap viewBox={focusMapViewBox} decorative />;
function focusMapAnchor(point: LonLat) {
  const [x, y] = projection(point)!;
  return {
    left: `${100 * (x - focusMapFrame.x) / focusMapFrame.width}%`,
    top: `${100 * (y - focusMapFrame.y) / focusMapFrame.height}%`,
  };
}
const focusMapAnchors = { china: focusMapAnchor([112.5, 34.7]), rome: focusMapAnchor([12.5, 41.9]) };

function App() {
  const initialUrlParams = new URLSearchParams(window.location.search);
  const [initialPlace] = useState(() => readChinaPlaceLocation(window.location.search));
  const [initialMap] = useState(() => initialPlace?.fromMap ?? readChinaMapLocation(window.location.search));
  const initialPageParam = initialUrlParams.get("page");
  const initialPersonDetailId =
    initialPageParam === "person-detail"
      ? initialUrlParams.get("person")
      : null;
  const [page, setPage] = useState<Page>(
    initialPlace ? "place-detail" : initialMap ? "china" : initialPersonDetailId ? "person-detail" : initialPageParam === "governance" ? "governance" : "home",
  );
  const [previousPage, setPreviousPage] = useState<Page | null>(null);
  const lastPageRef = useRef<Page>((initialPlace && window.history.state?.placePrevious) || (initialPlace?.fromMap ? "china" : "home"));
  const [locale, setLocale] = useState<Locale>("zh");
  const [presentationMode, setPresentationMode] = useState<PresentationMode>(() => {
    const savedMode = window.localStorage.getItem("chronoatlas-presentation-mode");
    return savedMode === "collector" ? "collector" : "simple";
  });
  const [isBlockIndexOpen, setIsBlockIndexOpen] = useState(
    () => presentationMode === "collector",
  );
  const [blockIndexQuery, setBlockIndexQuery] = useState("");
  const [blockIndexRegion, setBlockIndexRegion] = useState<ChinaBlockBrowseRegion | "all">("all");
  const [blockIndexController, setBlockIndexController] = useState("all");
  const [openBlockIndexRegions, setOpenBlockIndexRegions] = useState<ChinaBlockBrowseRegion[]>([]);
  const [regionalEventLimit, setRegionalEventLimit] = useState<RegionalEventLimit>("6");
  const [year, setYear] = useState(initialPlace?.year ?? initialMap?.year ?? 220);
  const [detailPeriodContext, setDetailPeriodContext] = useState<DetailPeriodContext>(() => (initialPlace && window.history.state?.placePeriod) || {
    title: "汉末三国与同期罗马",
    summary: "当前模板期。中国主叙事从黄巾之乱开始，而不是从 220 年三国政权正式成立才开始。",
    startYear: defaultDetailYearMin,
    endYear: defaultDetailYearMax,
    timelineId: "china",
    regionId: "china",
    regionLabel: "中国",
    color: "#b45235",
  });
  const defaultChinaMap = (page === "china" || page === "place-detail") && (
    (detailPeriodContext.startYear === defaultDetailYearMin && detailPeriodContext.endYear === defaultDetailYearMax)
    || (detailPeriodContext.timelineId === "china" && chinaMapTimelinePeriods.some(period =>
      period.startYear === detailPeriodContext.startYear && period.endYear === detailPeriodContext.endYear))
  );
  const yearMin = defaultChinaMap ? mapPlaybackRange[0] : detailPeriodContext.startYear;
  const yearMax = defaultChinaMap ? mapPlaybackRange[1] : detailPeriodContext.endYear;
  const [chinaSliderPeriodId, setChinaSliderPeriodId] = useState<string | null>(null);
  const chinaSliderPeriod = defaultChinaMap ? timelinePeriodForYear(chinaMapTimelinePeriods, year, chinaSliderPeriodId) : null;
  const chinaSliderLastYears = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!chinaSliderPeriod) return;
    if (chinaSliderPeriod.id !== chinaSliderPeriodId) setChinaSliderPeriodId(chinaSliderPeriod.id);
    chinaSliderLastYears.current[chinaSliderPeriod.id] = year;
  }, [chinaSliderPeriod, chinaSliderPeriodId, year]);
  const sliderYearMin = chinaSliderPeriod?.startYear ?? yearMin;
  const sliderYearMax = chinaSliderPeriod?.endYear ?? yearMax;
  const [overviewYear, setOverviewYear] = useState(208);
  const [allPeriodsOpen, setAllPeriodsOpen] = useState(true);
  const [focusEntryYear, setFocusEntryYear] = useState(208);
  const [overviewTimelineId, setOverviewTimelineId] = useState("china");
  const [query, setQuery] = useState("");
  const [chinaMapMode, setChinaMapMode] = useState<ChinaMapMode>(initialMap?.mapMode ?? "political");
  const [selectedRegion, setSelectedRegion] = useState<Region>("china");
  const [hoveredRegion, setHoveredRegion] = useState<Region | null>(null);
  const [summaryRegion, setSummaryRegion] = useState<Region | null>("china");
  const [selectedId, setSelectedId] = useState("china-220-cao-pi-founds-wei");
  const [eventFilter, setEventFilter] = useState<ThreeKingdomsFilter>("all");
  const [eventDetailTab, setEventDetailTab] = useState<EventDetailTab>("overview");
  const [selectedChinaBlockId, restoreChinaBlockId] = useState<string | null>(initialPlace ? initialPlace.block : initialMap?.block ?? null);
  const [selectedPeopleId, setSelectedPeopleId] = useState<string | null>(initialMap?.peopleId ?? null);
  const [chinaMapView, setChinaMapView] = useState(initialMap?.view ?? DEFAULT_MAP_VIEW);
  const [chinaMapFaction, setChinaMapFaction] = useState(initialMap?.faction ?? "");
  const [chinaMapColorMode, setChinaMapColorMode] = useState<MapColorMode>(initialMap?.colorMode ?? "faction");
  const [mapPlaying, setMapPlaying] = useState(false);
  // The year in which the reader last pressed play.
  const playedFrom = useRef<number | null>(null);
  const [comparisonMode, setComparisonMode] = useState<MapComparisonMode>("off");
  const [chinaMapProvince, setChinaMapProvince] = useState(initialMap?.province ?? "");
  const [readingOrigin, setReadingOrigin] = useState<Pick<ChinaMapLocation, "block" | "year" | "trail"> | null>(initialMap);
  const [mapPlaceQuery, setMapPlaceQuery] = useState("");
  const lastSelectedMapFeature = useRef<{ id: string; canonicalId: string } | null>(null);
  const pendingReadingFocus = useRef<string | null>(null);
  const requestedReadingStop = useRef<string | null>(null);
  const mapLocationRef = useRef<ChinaMapLocation | null>(initialMap);
  const [journey, setJourney] = useState(() => readJourney(initialUrlParams, initialMap));
  // The journey that the current history entry stands for.
  const shownJourney = useRef(journey);
  const [historyVisit, setHistoryVisit] = useState(0);
  // Where the reader stood on the year map. It travels with each history entry, so a refresh and Back keep it.
  const journeyOrigin = useRef<JourneyOrigin | null>(window.history.state?.journeyOrigin ?? null);
  // The battle that has just been finished, while the reader still stands in the year in which it ended.
  const [landed, setLanded] = useState<BattleMode | null>(window.history.state?.landed ?? null);
  const inJourney = journey !== null && page === "china" && year === journeyYear(journey) && chinaMapMode === "political";
  const landing = landed && page === "china" && !inJourney && year === entranceOf(landed).end ? entranceOf(landed) : undefined;
  const yearBattle = page === "china" && !inJourney ? battleInYear(year) : undefined;
  useEffect(() => {
    if (landed && year !== entranceOf(landed).end) setLanded(null);
  }, [landed, year]);
  useEffect(() => {
    if (!landing && (chinaMapFaction === "battle-result" || chinaMapFaction === "other-handover")) setChinaMapFaction("");
  }, [landing, chinaMapFaction]);
  const [journeyLayer, setJourneyLayer] = useState<SVGGElement | null>(null);
  const [journeyPanel, setJourneyPanel] = useState<HTMLElement | null>(null);
  // Closed until the act itself says that its orders are given, also while its code still loads.
  const [revealedAct, setRevealedAct] = useState<number | null>(null);
  const mapSealed = inJourney && (journey.mode === "qishan" || journey.mode === "hanzhong" || (journey.mode === "red-cliffs" || journey.mode === "yiling" || journey.mode === "jingzhou" || journey.mode === "gaoping" || journey.mode === "shu-fall" || journey.mode === "guandu" && journey.index < 3) && revealedAct !== journey.index);
  const guanduReadingNotice = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!inJourney) {
      setJourney(null);
      journeyOrigin.current = null;
    }
  }, [inJourney]);
  useEffect(() => { if (journey) keepPlace(journey); }, []);
  function travelTo(cursor: MapJourney) {
    keepPlace(cursor);
    setYear(journeyYear(cursor));
    setJourney("side" in cursor ? cursor : { mode: cursor.mode, index: cursor.index });
  }
  function resumeNote(mode: JourneyEntry) {
    const label = resumeLabel(mode, locale === "zh");
    return label ? " · " + label : "";
  }
  function startJourney(mode: JourneyEntry) {
    const fromMap = page === "china";
    if (fromMap && mapLocationRef.current) {
      journeyOrigin.current = { location: mapLocationRef.current, comparison: comparisonMode, period: detailPeriodContext };
    }
    setLanded(null);
    // The topic comparison starts in 193. The first stop predates that range.
    const period = chinaMapTimelinePeriods[0];
    setDetailPeriodContext({
      title: period.label, startYear: period.startYear, endYear: period.endYear, summary: "",
      timelineId: "china", regionId: "china", regionLabel: "中国", color: "#b45235",
    });
    setSelectedChinaBlockId(null);
    openChinaMapForPlace();
    setChinaMapFaction("");
    setChinaMapProvince("");
    setChinaMapColorMode("faction");
    setComparisonMode("off");
    if (!fromMap) window.history.replaceState({ ...window.history.state, atlasPage: page, overview: allPeriodsOpen }, "");
    // A battle always opens on its first act. A walk opens on its first stop in the year of the map.
    travelTo(leftAt(mode)?.cursor ?? journeyEntry(mode, fromMap && !(mode in battleActs) ? year : undefined));
    window.scrollTo(0, 0);
  }
  function exitJourney() {
    const origin = journeyOrigin.current;
    setJourney(null);
    setComparisonMode(origin?.comparison ?? "off");
    if (origin) setDetailPeriodContext(origin.period);
    // From the topic page or a link there is no such place. A battle then leaves the reader at its own.
    const battle = journey && "side" in journey ? entranceOf(journey.mode) : null;
    restoreMapLocation(origin?.location ?? {
      year: battle?.year ?? year, block: null, view: battle ? battleView(battle, cmdProject) : DEFAULT_MAP_VIEW, faction: "", trail: [],
    });
    window.scrollTo(0, 0);
  }
  /** A battle played to its end leaves the reader in the year in which it ended, with what changed hands marked. */
  function finishBattle() {
    if (!journey || !("side" in journey)) return;
    const battle = entranceOf(journey.mode);
    const period = journeyOrigin.current?.period;
    if (journey.index === battleActs[journey.mode] - 1) keep(journey.mode, "reviewing", true);
    setJourney(null);
    setComparisonMode("off");
    if (period && period.startYear <= battle.end && battle.end < period.endYear) setDetailPeriodContext(period);
    setLanded(battle.mode);
    restoreMapLocation({ year: battle.end, block: null, view: battleView(battle, cmdProject), faction: "", trail: [] });
    window.scrollTo(0, 0);
  }
  function locateBattle(battle: NonNullable<typeof yearBattle>) {
    setMapPlaying(false);
    setChinaMapMode("political");
    setChinaMapView(battleView(battle, cmdProject));
    document.querySelector(".map-stage")?.scrollIntoView({ block: "nearest" });
  }
  const placeMapOrigin = useRef<ChinaMapLocation | null>(initialPlace?.fromMap ?? null);
  const mapPeriod = useRef(detailPeriodContext);
  const lastPlaceDetail = useRef<{ year: number; block: string | null; period: DetailPeriodContext } | null>(null);
  const restoringMap = useRef(false);
  // Any block can carry a published reading: the link list says which release covers it this year.
  const readerMapLinks = useReaderMapLinks(page === "china" || (page === "home" && !allPeriodsOpen));
  const readingRoutes = useMemo(() => publishedReadingRoutes(readerMapLinks), [readerMapLinks]);
  const selectedReadingStep = selectedChinaBlockId ? stepKey({ featureId: selectedChinaBlockId, year }) : "";
  const readingIds = useMemo(() => new Set(readerMapLinks?.filter(link => link.year === year).map(link => link.featureId)), [readerMapLinks, year]);
  const readerLink = readerLinkForBlock(readerMapLinks, selectedChinaBlockId, year);
  const mapReadingTrail = useMemo(() => readingTrailForBlock(readerMapLinks, readingOrigin, selectedChinaBlockId, year),
    [readerMapLinks, readingOrigin, selectedChinaBlockId, year]);
  const publishedContent = usePublishedRelease(page === "china" ? readerLink?.releaseId ?? null : null);
  const publishedPlace = publishedContent.release ? readerLink?.placeId ?? null : null;
  const isPublishedMapSelection = Boolean(readerLink);
  function setSelectedChinaBlockId(id: string | null, peopleId?: string) {
    pendingReadingFocus.current = null;
    setMapPlaying(false);
    restoreChinaBlockId(id);
    setSelectedPeopleId(peopleId ?? null);
    setReadingOrigin(null);
  }
  function restoreMapLocation(location: ChinaMapLocation) {
    pendingReadingFocus.current = null;
    setMapPlaying(false);
    setYear(location.year);
    restoreChinaBlockId(location.block);
    setSelectedPeopleId(location.peopleId ?? null);
    setChinaMapView(location.view);
    setChinaMapMode(location.mapMode ?? "political");
    setChinaMapFaction(location.faction);
    setReadingOrigin(location);
    setChinaMapColorMode(location.colorMode ?? "faction");
    setChinaMapProvince(location.province ?? "");
  }
  useLayoutEffect(() => {
    if (mapSealed && selectedChinaBlockId) restoreChinaBlockId(null);
  }, [mapSealed, selectedChinaBlockId]);
  useEffect(() => {
    if (page === "china") mapPeriod.current = detailPeriodContext;
    if (page === "place-detail") {
      lastPlaceDetail.current = { year, block: selectedChinaBlockId, period: detailPeriodContext };
    }
  }, [page, detailPeriodContext, year, selectedChinaBlockId]);
  useEffect(() => {
    const restore = (event: PopStateEvent) => {
      const location = readChinaMapLocation(window.location.search);
      const place = readChinaPlaceLocation(window.location.search);
      restoringMap.current = Boolean(location);
      journeyOrigin.current = event.state?.journeyOrigin ?? null;
      setLanded(event.state?.landed ?? null);
      const returning = readJourney(new URLSearchParams(window.location.search), location);
      shownJourney.current = returning;
      setJourney(returning);
      setHistoryVisit(count => count + 1);
      if (typeof event.state?.overview === "boolean") setAllPeriodsOpen(event.state.overview);
      if (location) {
        setPage("china");
        setDetailPeriodContext(mapPeriod.current);
        restoreMapLocation(location);
      } else if (place) {
        placeMapOrigin.current = place.fromMap;
        if (place.fromMap) restoreMapLocation(place.fromMap);
        if (event.state?.placePeriod) setDetailPeriodContext(event.state.placePeriod);
        setYear(place.year);
        restoreChinaBlockId(place.block);
        setPage("place-detail");
      } else {
        const params = new URLSearchParams(window.location.search);
        const destination = params.get("page");
        if (destination === "person-detail") setSelectedPersonId(params.get("person"));
        setPage(destination === "person-detail" || destination === "governance" ? destination : event.state?.atlasPage ?? "home");
      }
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    if (page !== "china") {
      shownJourney.current = null;
      return;
    }
    const peopleId = northeastPeopleId(selectedChinaBlockId, year, selectedPeopleId);
    const next = { year, block: selectedChinaBlockId, view: chinaMapView, faction: chinaMapFaction, trail: mapReadingTrail, colorMode: chinaMapColorMode, province: chinaMapProvince, mapMode: chinaMapMode, peopleId };
    const previous = mapLocationRef.current;
    const nextUrl = chinaMapUrl(next) + (inJourney ? journeyQuery(journey) : "");
    const changedReading = needsMapHistoryEntry(previous, next, requestedReadingStop.current === selectedReadingStep);
    requestedReadingStop.current = null;
    const shown = inJourney ? journey : null;
    const changedJourney = needsJourneyEntry(shownJourney.current, shown);
    shownJourney.current = shown;
    if (window.location.search !== nextUrl) {
      if (readChinaPlaceLocation(window.location.search)) window.history.pushState({ previousPlace: true }, "", nextUrl);
      else window.history[changedJourney || changedReading && !inJourney && !restoringMap.current ? "pushState" : "replaceState"](
        inJourney ? { journeyOrigin: journeyOrigin.current } : landing ? { landed: landing.mode } : null, "", nextUrl);
    }
    mapLocationRef.current = next;
    restoringMap.current = false;
  }, [page, year, selectedChinaBlockId, selectedPeopleId, selectedReadingStep, inJourney, journey, chinaMapView, chinaMapFaction, mapReadingTrail, chinaMapColorMode, chinaMapProvince, chinaMapMode]);
  useEffect(() => {
    if (page !== "place-detail") return;
    const url = chinaPlaceUrl({ year, block: selectedChinaBlockId, fromMap: placeMapOrigin.current });
    if (window.location.search === url) return;
    if (readChinaPlaceLocation(window.location.search)) window.history.replaceState(window.history.state, "", url);
    else window.history.pushState({ placePrevious: lastPageRef.current, placePeriod: detailPeriodContext }, "", url);
  }, [page, year, selectedChinaBlockId, detailPeriodContext]);
  const [hoveredChinaBlockId, setHoveredChinaBlockId] = useState<string | null>(null);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(
    initialPersonDetailId,
  );
  const [personIndexFilter, setPersonIndexFilter] = useState<PersonIndexFilter>("all");
  const [personRoleFilter, setPersonRoleFilter] = useState<PersonRoleFilter>("all");
  const [personPeriodScopeLocked, setPersonPeriodScopeLocked] = useState(true);
  const [placeScopeFilter, setPlaceScopeFilter] = useState<PlaceScopeFilter>("all");
  const [placeAreaFilter, setPlaceAreaFilter] = useState("all");
  const [placeLevelFilter, setPlaceLevelFilter] = useState<PlaceLevelFilter>("all");
  const [placeControllerFilter, setPlaceControllerFilter] = useState("all");
  const [ageRegionFilter, setAgeRegionFilter] = useState<AgeRegionFilter>("all");
  const [ageQuery, setAgeQuery] = useState("");
  const [ageLineFilter, setAgeLineFilter] = useState<PersonIndexFilter>("all");
  const [ageRoleFilter, setAgeRoleFilter] = useState<PersonRoleFilter>("all");
  const [selectedAgePersonIds, setSelectedAgePersonIds] = useState<string[]>(["cao-cao", "liu-bei", "sun-quan", "zhuge-liang", "sima-yi"]);
  const [evidenceRegionFilter, setEvidenceRegionFilter] = useState<EvidenceRegionFilter>("all");
  const [evidenceSourceWorkFilter, setEvidenceSourceWorkFilter] = useState<EvidenceSourceWorkFilter>("all");
  const [evidenceYearRange, setEvidenceYearRange] = useState<{ startYear: number; endYear: number } | null>(null);
  const [evidenceResults, setEvidenceResults] = useState<EvidenceSearchResult[]>([]);
  const [evidenceStatus, setEvidenceStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [sourceLibraryWorkFilter, setSourceLibraryWorkFilter] = useState<EvidenceSourceWorkFilter>("all");
  const [sourceLibraryQuery, setSourceLibraryQuery] = useState("");
  const [sourceLibrarySources, setSourceLibrarySources] = useState<SourceLibrarySource[]>([]);
  const [selectedSourceLibraryId, setSelectedSourceLibraryId] = useState<string | null>(null);
  const [sourceLibraryPage, setSourceLibraryPage] = useState(1);
  const [sourceLibraryDetail, setSourceLibraryDetail] = useState<SourceLibraryDetailResult | null>(null);
  const [sourceLibraryStatus, setSourceLibraryStatus] = useState<"loading" | "ready" | "error">("loading");
  const [sourceLibraryDetailStatus, setSourceLibraryDetailStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [evidenceGraphTarget, setEvidenceGraphTarget] = useState<{ type: "event" | "person"; id: string }>({ type: "event", id: "china-208-red-cliffs" });
  const [evidenceGraphData, setEvidenceGraphData] = useState<EvidenceGraphEvent | null>(null);
  const [evidenceGraphStatus, setEvidenceGraphStatus] = useState<"loading" | "ready" | "error">("loading");
  const [evidenceGraphQuery, setEvidenceGraphQuery] = useState("");
  const [evidenceGraphPanelFilter, setEvidenceGraphPanelFilter] = useState<EvidenceGraphPanelFilter>("all");
  const [evidenceGraphClaimStatusFilter, setEvidenceGraphClaimStatusFilter] = useState<EvidenceGraphClaimStatusFilter>("all");
  const [aiDebugQuestion, setAiDebugQuestion] = useState("赤壁之战有哪些史料依据？");
  const [aiDebugEventId, setAiDebugEventId] = useState("");
  const [aiDebugPersonId, setAiDebugPersonId] = useState("");
  const [aiDebugRegion, setAiDebugRegion] = useState<EvidenceRegionFilter>("all");
  const [aiDebugYear, setAiDebugYear] = useState(String(year));
  const [aiDebugResult, setAiDebugResult] = useState<AiRetrieveResult | null>(null);
  const [aiDebugStatus, setAiDebugStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [aiAnswerResult, setAiAnswerResult] = useState<AiEvidenceAnswerResult | null>(null);
  const [aiAnswerStatus, setAiAnswerStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [aiAnswerError, setAiAnswerError] = useState<string | null>(null);
  const [aiHistory, setAiHistory] = useState<AiAnswerHistoryResult | null>(null);
  const [aiHistoryStatus, setAiHistoryStatus] = useState<"loading" | "ready" | "error">("loading");
  const [ragEvalRuns, setRagEvalRuns] = useState<RagEvalRunSummary[]>([]);
  const [selectedRagEvalRunId, setSelectedRagEvalRunId] = useState<string | null>(null);
  const [ragEvalDetail, setRagEvalDetail] = useState<RagEvalRunDetail | null>(null);
  const [ragEvalStatus, setRagEvalStatus] = useState<"loading" | "ready" | "error">("loading");
  const [ragEvalFilter, setRagEvalFilter] = useState<"all" | "failures" | "low-score">("all");
  const [eventDensity, setEventDensity] = useState<EventDensity>("detail");
  const [eventCompareType, setEventCompareType] = useState<EventCompareType>("military");
  const [eventCompareQuery, setEventCompareQuery] = useState("");
  const [eventCompareStartYear, setEventCompareStartYear] = useState(year - 5);
  const [eventCompareEndYear, setEventCompareEndYear] = useState(year + 5);
  const [eventCompareScopeLocked, setEventCompareScopeLocked] = useState(false);
  const [selectedCompareEventIds, setSelectedCompareEventIds] = useState<string[]>([]);
  // The overview and topic have their own summaries. Retain the last loaded
  // language on return so going back and opening a second map reuses both indices.
  const { needsIndex, needsChinaBlocks, needsPhysical, needsSources } = pageResources(page, chinaMapMode);
  const [indexLocale, setIndexLocale] = useState<Locale | null>(needsIndex ? locale : null);
  useEffect(() => {
    if (needsIndex) setIndexLocale(locale);
  }, [needsIndex, locale]);
  const [events, setEvents] = useState<HistoricalEvent[]>([]);
  const [eventsStatus, setEventsStatus] = useState<"loading" | "ready" | "error">("loading");
  const [selectedPersonFullEvents, setSelectedPersonFullEvents] = useState<{
    personId: string;
    events: HistoricalEvent[];
  } | null>(null);
  const [peopleDataVersion, setPeopleDataVersion] = useState(0);
  const sourceLibraryReaderRef = useRef<HTMLElement | null>(null);
  const [peopleDataStatus, setPeopleDataStatus] = useState<"loading" | "ready" | "error">("loading");
  const [sourceDataVersion, setSourceDataVersion] = useState(0);
  const [sourceDataStatus, setSourceDataStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const sourceDataLocaleRef = useRef<Locale | null>(null);
  const sourceMentionSubjectCacheRef = useRef(new Set<string>());
  const [regionsDataVersion, setRegionsDataVersion] = useState(0);
  const [regionsDataStatus, setRegionsDataStatus] = useState<"loading" | "ready" | "error">("loading");
  const [eventImportanceVersion, setEventImportanceVersion] = useState(0);
  const [eventImportanceStatus, setEventImportanceStatus] = useState<"loading" | "ready" | "error">("loading");
  const [overviewDataVersion, setOverviewDataVersion] = useState(0);
  const [overviewDataStatus, setOverviewDataStatus] = useState<"loading" | "ready" | "error">("loading");
  const [runtimeChinaMap, setRuntimeChinaMap] = useState<ChinaMapLayer>(emptyChinaMap);
  const [chinaMapStatus, setChinaMapStatus] = useState<"loading" | "ready" | "error">("loading");
  const [runtimeNaturalEarthChinaPhysical, setRuntimeNaturalEarthChinaPhysical] =
    useState<NaturalEarthPhysical>(emptyNaturalEarthChinaPhysical);
  const [chinaPhysicalStatus, setChinaPhysicalStatus] = useState<"loading" | "ready" | "error">("loading");
  // The API returns the whole period, including all annual control records.
  const chinaDatasetYear = year >= 280 && year <= 317 ? 280 : 190;
  const [chinaDatasets, setChinaDatasets] = useState<Partial<Record<190 | 280, ChinaDataset>>>({});
  const [failedChinaDataset, setFailedChinaDataset] = useState<number | null>(null);
  const loadedChinaDataset = chinaDatasets[chinaDatasetYear];
  const runtimeChinaControlDb = loadedChinaDataset?.data ?? emptyChinaControlDb;
  const atlas = loadedChinaDataset?.atlas;
  const MapYearChangeNotice = atlas?.MapYearChangeNotice;
  const MapControlNotes = atlas?.MapControlNotes;
  const chinaControlDbStatus = loadedChinaDataset ? "ready" : failedChinaDataset === chinaDatasetYear ? "error" : "loading";
  const placeDataStatus = combineDataStatus(chinaMapStatus, chinaControlDbStatus);
  const playbackStart = Math.max(yearMin, mapPlaybackRange[0]);
  const playbackEnd = Math.min(yearMax, mapPlaybackRange[1]);
  const canPlayMap = page === "china" && (chinaMapMode === "commandery" || chinaMapMode === "political") &&
    chinaMapColorMode === "faction" && year >= playbackStart && year <= playbackEnd && playbackStart < playbackEnd;
  useEffect(() => {
    if (!mapPlaying) return;
    if (!canPlayMap || year >= playbackEnd || chinaControlDbStatus === "error" || document.hidden) {
      setMapPlaying(false);
      return;
    }
    if (chinaControlDbStatus !== "ready") return;
    const timer = window.setTimeout(() => {
      setReadingOrigin(null);
      setYear(year + 1);
    }, playbackDelay(year, playedFrom.current));
    return () => window.clearTimeout(timer);
  }, [mapPlaying, canPlayMap, year, playbackEnd, chinaControlDbStatus]);
  useEffect(() => {
    if (!mapPlaying) return;
    const pauseWhenHidden = () => { if (document.hidden) setMapPlaying(false); };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, [mapPlaying]);

  function toggleMapPlayback() {
    if (mapPlaying) {
      setMapPlaying(false);
      return;
    }
    if (year === playbackEnd) {
      setReadingOrigin(null);
      setYear(playbackStart);
    }
    playedFrom.current = year;
    setComparisonMode("handovers");
    setMapPlaying(true);
  }

  function pauseForMapSource(event: React.MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return;
    const disclosure = event.target.closest("summary")?.parentElement;
    if (event.target.closest("a[href]") ||
      (disclosure instanceof HTMLDetailsElement && !disclosure.open && disclosure.querySelector("a[href], blockquote, .reader-sources, .ai-citation-list"))) {
      setMapPlaying(false);
    }
  }
  const [selectedRomanProvinceId, setSelectedRomanProvinceId] = useState<string | null>(null);
  const [romePlaying, setRomePlaying] = useState(false);
  useEffect(() => {
    if (page !== "rome") setRomePlaying(false);
  }, [page]);
  const [coveragePeriodId, setCoveragePeriodId] = useState<CoveragePeriodId>("190-310");
  const [coverageData, setCoverageData] = useState<FrontendCoverageDb | null>(null);
  const [coverageDataStatus, setCoverageDataStatus] = useState<"loading" | "ready" | "error">("loading");
  const [coverageGapFilter, setCoverageGapFilter] = useState<CoverageGapFilter>("all");
  const [mapDebugData, setMapDebugData] = useState<FrontendMapGeometryDebugDb | null>(null);
  const [mapDebugDataStatus, setMapDebugDataStatus] = useState<"loading" | "ready" | "error">("loading");
  const [mapDebugYear, setMapDebugYear] = useState(310);
  void eventImportanceStatus;
  void regionsDataStatus;
  void overviewDataVersion;
  void chinaMapStatus;
  void chinaPhysicalStatus;
  void coverageDataStatus;
  void mapDebugDataStatus;
  void aiHistoryStatus;
  void ragEvalStatus;

  const t = uiText[locale];
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedPlaceIndexQuery = normalizeChinaPlaceText(query).toLowerCase();
  const normalizedCompareQuery = eventCompareQuery.trim().toLowerCase();
  const compareStartYear = Math.max(yearMin, Math.min(eventCompareStartYear, eventCompareEndYear));
  const compareEndYear = Math.min(yearMax, Math.max(eventCompareStartYear, eventCompareEndYear));

  useEffect(() => {
    if (lastPageRef.current === page) {
      return;
    }

    setPreviousPage(lastPageRef.current);
    lastPageRef.current = page;
  }, [page]);

  const chinaBlocks = runtimeChinaControlDb.adminBlocks.blocks;
  const chinaAffiliations = useMemo<ChinaAffiliations>(() => new Map(atlas ? chinaBlocks.map(block =>
    [block.id, atlas.provinceForFeature(block.id, year)] as const) : []), [atlas, chinaBlocks, year]);
  const chinaControlTimeline = runtimeChinaControlDb.controlTimeline;
  const baseLayerRange = getOverlappingYearRange(runtimeChinaControlDb.adminBlocks.range, chinaControlTimeline.range);
  const chinaPlaceLayerRange: [number, number] | null = baseLayerRange?.[0] === 190 ? [184, baseLayerRange[1]] : baseLayerRange;
  const isChinaPlaceLayerAvailableForPeriod = Boolean(
    chinaPlaceLayerRange && yearRangesOverlap(chinaPlaceLayerRange[0], chinaPlaceLayerRange[1], yearMin, yearMax),
  );
  const isChinaPlaceLayerAvailableForYear = yearInRange(year, chinaPlaceLayerRange);
  const chinaPlaceLayerRangeLabel = chinaPlaceLayerRange
    ? `${formatHistoricalYear(chinaPlaceLayerRange[0])}-${formatHistoricalYear(chinaPlaceLayerRange[1])}`
    : locale === "zh"
      ? "未接入"
      : "not connected";
  const chinaBlockById = useMemo(() => new Map(chinaBlocks.map((block) => [block.id, block])), [chinaBlocks]);
  const chinaControllerColorMap = useMemo(
    () => atlas?.reviewedFactionPalette(chinaControlTimeline.controllers) ?? new Map<string, string>(),
    [atlas, chinaControlTimeline.controllers],
  );
  const activeOverviewPeriod = getOverviewPeriod(overviewYear);
  const activeOverviewTimeline = getOverviewRegionTimeline(overviewTimelineId);
  const activeOverviewTimelineEra = getOverviewTimelineEra(activeOverviewTimeline, overviewYear);
  const selectedRomanProvince = selectedRomanProvinceId === null
    ? null
    : romeProvinces.find((province) => province.id === selectedRomanProvinceId) ?? null;

  const matchingEvents = useMemo(() => {
    return events.filter((event) => eventMatchesQuery(event, normalizedQuery));
  }, [events, normalizedQuery]);

  const visibleEvents = useMemo(() => {
    return matchingEvents.filter((event) => isActiveInYear(event, year) || isNearYear(event, year));
  }, [matchingEvents, year]);

  const currentYearRegionCounts = regions.reduce(
    (counts, region) => {
      counts[region.id] = matchingEvents.filter(
        (event) => event.region === region.id && isPinnedToYear(event, year) && shouldShowWorldEvent(event, eventDensity),
      ).length;
      return counts;
    },
    {} as Record<Region, number>,
  );
  const timelineMarkers = useMemo(() => {
    const markers = new Map<string, { eventCount: number; region: RegionInfo; titles: string[]; year: number }>();

    matchingEvents
      .filter((event) => getEventImportance(event) === "major")
      .forEach((event) => {
        const region = regions.find((regionInfo) => regionInfo.id === event.region);

        if (!region) {
          return;
        }

        getPinnedYears(event).forEach((eventYear) => {
          if (eventYear < yearMin || eventYear > yearMax) {
            return;
          }

          const markerKey = `${event.region}-${eventYear}`;
          const marker = markers.get(markerKey) ?? {
            eventCount: 0,
            region,
            titles: [],
            year: eventYear,
          };

          marker.eventCount += 1;
          marker.titles.push(event.title);
          markers.set(markerKey, marker);
        });
      });

    return [...markers.values()].sort((left, right) => left.year - right.year || left.region.label.localeCompare(right.region.label, "zh-Hans-CN"));
  }, [eventImportanceVersion, matchingEvents, regionsDataVersion, yearMax, yearMin]);
  const worldComparisonItems = page !== "world" ? [] : worldPrimaryComparisonRegionOrder
    .map((regionId) => regions.find((region) => region.id === regionId))
    .filter((region): region is RegionInfo => Boolean(region))
    .map((region) => {
      const regionEvents = matchingEvents.filter((event) => event.region === region.id);
      const yearEvents = regionEvents
        .filter((event) => isPinnedToYear(event, year) && shouldShowWorldEvent(event, eventDensity))
        .sort(sortEventsByYearThenTitle);
      const hiddenMediumEvents = eventDensity === "detail"
        ? []
        : regionEvents.filter((event) => isPinnedToYear(event, year) && shouldHideAtEventDensity(event, eventDensity)).sort(sortEventsByYearThenTitle);
      const focusLifeEvents = region.id === "china" && yearEvents.length === 0 && hiddenMediumEvents.length === 0 ? getChinaFocusLifeEvents(year) : [];

      return {
        region,
        era: getRegionEra(region, year),
        yearEvents,
        hiddenMediumEvents,
        focusLifeEvents,
        eventCount: regionEvents.length,
      };
    });
  const romeAssociatedRegion = regions.find((region) => region.id === "sasanian-persia") ?? null;
  const romeAssociatedEvents = romeAssociatedRegion
    ? matchingEvents
        .filter((event) => event.region === romeAssociatedRegion.id && isPinnedToYear(event, year) && shouldShowWorldEvent(event, eventDensity))
        .sort(sortEventsByYearThenTitle)
    : [];
  const romeAssociatedHiddenMediumEvents = romeAssociatedRegion && eventDensity !== "detail"
    ? matchingEvents
        .filter((event) => event.region === romeAssociatedRegion.id && isPinnedToYear(event, year) && shouldHideAtEventDensity(event, eventDensity))
        .sort(sortEventsByYearThenTitle)
    : [];

  const hoverRegionInfo = regions.find((region) => region.id === hoveredRegion);
  const summaryRegionInfo = regions.find((region) => region.id === summaryRegion);
  const inspectedRegion = hoverRegionInfo ?? summaryRegionInfo;
  const detailRegionId: Region = page === "rome" ? "rome" : page === "china" ? "china" : (inspectedRegion?.id ?? selectedRegion);
  const selectedRegionInfo = regions.find((region) => region.id === detailRegionId) ?? regions[0];
  const inspectedEra = inspectedRegion ? getRegionEra(inspectedRegion, year) : null;
  const inspectedRegionCurrentEventCount = inspectedRegion ? (currentYearRegionCounts[inspectedRegion.id] ?? 0) : 0;
  const inspectedRegionHiddenMediumCount =
    inspectedRegion && eventDensity !== "detail"
      ? matchingEvents.filter(
          (event) =>
            event.region === inspectedRegion.id &&
            isPinnedToYear(event, year) &&
            shouldHideAtEventDensity(event, eventDensity),
        ).length
      : 0;
  const inspectedRegionMetaLabel = inspectedRegionCurrentEventCount
    ? `${inspectedRegionCurrentEventCount} 个本年事件`
    : inspectedRegionHiddenMediumCount
      ? `${inspectedRegionHiddenMediumCount} 个折叠事件`
      : inspectedRegion?.id === "china"
        ? "曹孙刘动向"
        : "时代背景";
  const selectedRegionEra = getRegionEra(selectedRegionInfo, year);
  const chinaRegionInfo = regions.find((region) => region.id === "china")!;
  const chinaRegionEra = getRegionEra(chinaRegionInfo, year);
  const chinaMapLayer = getChinaMapLayer(runtimeChinaMap, year);
  const chinaBlockSnapshots = useMemo(
    () => {
      if (!atlas || !isChinaPlaceLayerAvailableForPeriod) {
        return [];
      }

      return chinaBlocks.map((block) => ({
        block,
        displayName: mapPlaceName(block, chinaAffiliations.get(block.id)?.displayName),
        control: isChinaPlaceLayerAvailableForYear
          ? atlas.mapControlAt(block.id, year)
          : null,
      }));
    },
    [atlas, chinaBlocks, chinaAffiliations, isChinaPlaceLayerAvailableForPeriod, isChinaPlaceLayerAvailableForYear, year],
  );
  const mapPlaceMatches = useMemo(() => findMapPlaceMatches(mapPlaceQuery, year, chinaBlockSnapshots, readerMapLinks),
    [mapPlaceQuery, year, chinaBlockSnapshots, readerMapLinks]);
  const chinaBlockIndexControllers = useMemo(
    () =>
      [...new Set(
        chinaBlockSnapshots
          .map(({ control }) => control?.controller)
          .filter((controller): controller is string => Boolean(controller)),
      )].sort((left, right) => left.localeCompare(right, "zh-Hans-CN")),
    [chinaBlockSnapshots],
  );
  const filteredChinaBlockSnapshots = useMemo(() => {
    const normalizedBlockQuery = normalizeChinaPlaceText(blockIndexQuery).toLowerCase();

    return chinaBlockSnapshots.filter(({ block, control, displayName }) => {
      const matchesQuery =
        !normalizedBlockQuery ||
        normalizeChinaPlaceText([displayName, block.name, control?.controller, control && atlas?.mapControllerName(control.controller, year)].filter(Boolean).join(" "))
          .toLowerCase()
          .includes(normalizedBlockQuery);
      const matchesRegion =
        blockIndexRegion === "all" || getChinaBlockBrowseRegion(block) === blockIndexRegion;
      const matchesController =
        blockIndexController === "all" || control?.controller === blockIndexController;

      return matchesQuery && matchesRegion && matchesController;
    });
  }, [blockIndexController, blockIndexQuery, blockIndexRegion, chinaBlockSnapshots, year]);
  const groupedChinaBlockSnapshots = useMemo(
    () =>
      chinaBlockBrowseRegionOrder
        .map((region) => ({
          region,
          items: filteredChinaBlockSnapshots.filter(
            ({ block }) => getChinaBlockBrowseRegion(block) === region,
          ),
        }))
        .filter(({ items }) => items.length > 0),
    [filteredChinaBlockSnapshots],
  );
  const hasChinaBlockIndexFilters =
    Boolean(blockIndexQuery) || blockIndexRegion !== "all" || blockIndexController !== "all";
  const selectedChinaBlock = selectedChinaBlockId ? (chinaBlockById.get(selectedChinaBlockId) ?? null) : null;
  const showNortheastReading = page === "china" && chinaMapColorMode === "faction"
    && (chinaMapMode === "political" || chinaMapMode === "commandery") && isNortheastBlock(selectedChinaBlock?.id, year);
  const chinaYearChanges = useMemo(() => page === "china" && atlas ? atlas.changesForMapYear(year) : new Map<string, MapYearChange>(), [atlas, page, year]);
  const battleResult = useMemo(() => battleMapResult(landing, chinaYearChanges), [landing, chinaYearChanges]);
  const selectedYearChange = selectedChinaBlock && chinaMapColorMode === "faction" ? chinaYearChanges.get(selectedChinaBlock.id) : undefined;
  const selectedChinaAffiliation = selectedChinaBlock ? chinaAffiliations.get(selectedChinaBlock.id) : undefined;
  const selectedChinaName = selectedChinaBlock && mapPlaceName(selectedChinaBlock, selectedChinaAffiliation?.displayName);
  const hoveredChinaBlock = hoveredChinaBlockId ? (chinaBlockById.get(hoveredChinaBlockId) ?? null) : null;
  const inspectedChinaBlock = (hoveredChinaBlock ?? selectedChinaBlock)!;
  const inspectedChinaControl = atlas && inspectedChinaBlock
    ? atlas.mapControlAt(inspectedChinaBlock.id, year)
    : null;

  const detailRegionAllEvents = matchingEvents.filter((event) => event.region === detailRegionId);
  const romanProvinceMatchedEvents =
    detailRegionId === "rome" && selectedRomanProvince
      ? detailRegionAllEvents.filter((event) => eventMatchesRomanProvince(event, selectedRomanProvince))
      : [];
  const detailRegionEvents = romanProvinceMatchedEvents.length ? romanProvinceMatchedEvents : detailRegionAllEvents;
  const isRomanProvinceEventFiltered = detailRegionId === "rome" && Boolean(selectedRomanProvince) && romanProvinceMatchedEvents.length > 0;
  const detailRegionExactEvents = detailRegionEvents
    .filter((event) => (isActiveInYear(event, year) || isPinnedToYear(event, year)) && (page !== "world" || shouldShowWorldEvent(event, eventDensity)))
    .sort(sortEventsByYearThenTitle);
  const detailRegionNearbyEvents =
    detailRegionId === "china" || detailRegionExactEvents.length
      ? []
      : detailRegionEvents
          .filter(
            (event) =>
              !isActiveInYear(event, year) &&
              !isPinnedToYear(event, year) &&
              (isRomanProvinceEventFiltered || isNearYear(event, year)) &&
              (page !== "world" || shouldShowWorldEvent(event, eventDensity)),
          )
          .sort((left, right) => Math.min(Math.abs(left.startYear - year), Math.abs(left.endYear - year)) - Math.min(Math.abs(right.startYear - year), Math.abs(right.endYear - year)) || sortEventsByYearThenTitle(left, right))
          .slice(0, 8);
  // The sidebar of the year map tells what happened in this year first, and then in the years around it.
  const listsYearFirst = detailRegionId === "china" && page !== "world";
  const { inYear: chinaYearEvents, around: eventsAroundYear } =
    yearFirst(listsYearFirst ? visibleEvents.filter((event) => event.region === detailRegionId) : [], year);
  const selectedRegionEvents =
    listsYearFirst
      ? [...chinaYearEvents, ...eventsAroundYear]
      : detailRegionExactEvents.length
        ? detailRegionExactEvents
        : detailRegionNearbyEvents;
  const selectedRegionHiddenMediumEvents =
    page === "world" && eventDensity !== "detail"
      ? matchingEvents
          .filter(
            (event) =>
              event.region === detailRegionId &&
              isPinnedToYear(event, year) &&
              shouldHideAtEventDensity(event, eventDensity),
          )
          .sort(sortEventsByYearThenTitle)
      : [];
  const filteredRegionEvents =
    detailRegionId === "china"
      ? selectedRegionEvents.filter((event) => matchesThreeKingdomsFilter(event, eventFilter))
      : selectedRegionEvents;
  const visibleFilteredRegionEvents =
    regionalEventLimit === "all"
      ? filteredRegionEvents
      : filteredRegionEvents.slice(0, Number(regionalEventLimit));
  const hiddenFilteredRegionEventCount =
    Math.max(0, filteredRegionEvents.length - visibleFilteredRegionEvents.length);
  const shouldUseChinaFallbackLifeEvents = detailRegionId === "china" && (listsYearFirst ? chinaYearEvents : selectedRegionEvents).length === 0;
  const selectedRegionFallbackLifeEvents =
    shouldUseChinaFallbackLifeEvents && (listsYearFirst || filteredRegionEvents.length === 0) ? getChinaLifeEventsForYear(year, eventFilter) : [];
  const selectedRegionTotalFallbackLifeEvents =
    shouldUseChinaFallbackLifeEvents ? getChinaLifeEventsForYear(year, "all") : [];
  const selectedRegionFocusLifeEvents =
    detailRegionId === "china" &&
    filteredRegionEvents.length === 0 &&
    selectedRegionHiddenMediumEvents.length === 0
      ? selectedRegionFallbackLifeEvents.length
        ? selectedRegionFallbackLifeEvents
        : getChinaFocusLifeEvents(year).filter((item) => matchesThreeKingdomsLifeEventFilter(item, eventFilter))
      : [];
  const selectedRegionFilteredDisplayCount = filteredRegionEvents.length + selectedRegionFallbackLifeEvents.length;
  const selectedRegionTotalDisplayCount = selectedRegionEvents.length + selectedRegionTotalFallbackLifeEvents.length;
  const selectedRegionDisplayCountLabel =
    selectedRegionTotalDisplayCount > 0 ? `${selectedRegionFilteredDisplayCount}/${selectedRegionTotalDisplayCount}` : "0";
  const visibleRegionDisplayCountLabel =
    hiddenFilteredRegionEventCount > 0
      ? `${visibleFilteredRegionEvents.length}/${filteredRegionEvents.length}`
      : selectedRegionDisplayCountLabel;
  const detailRegionEventCountLabel =
    detailRegionId === "china"
      ? selectedRegionDisplayCountLabel
      : isRomanProvinceEventFiltered
        ? `${t.roman.provinceCount} ${filteredRegionEvents.length}`
      : detailRegionNearbyEvents.length
        ? `${t.roman.nearbyCount} ${filteredRegionEvents.length}`
        : `${filteredRegionEvents.length}`;
  const eventFilterCounts = Object.fromEntries(
    threeKingdomsFilters.map((filter) => {
      const eventCount = selectedRegionEvents.filter((event) => matchesThreeKingdomsFilter(event, filter.id)).length;
      const lifeEventCount = shouldUseChinaFallbackLifeEvents && (listsYearFirst || !eventCount) ? getChinaLifeEventsForYear(year, filter.id).length : 0;
      return [filter.id, eventCount + lifeEventCount];
    }),
  ) as Record<ThreeKingdomsFilter, number>;
  const selectedEvent =
    filteredRegionEvents.find((event) => event.id === selectedId) ??
    filteredRegionEvents[0] ??
    events.find((event) => event.id === selectedId) ??
    events[0] ??
    emptyHistoricalEvent;
  const selectedEventTitle = getEventDisplayTitle(selectedEvent, locale);
  const selectedEventDetail = selectedEvent.detail ?? null;
  const selectedEventAiAnswer =
    aiAnswerResult?.retrieval.context.eventId === selectedEvent.id ? aiAnswerResult : null;

  const relatedEvents = selectedEvent.relatedEvents
    .map((id) => events.find((event) => event.id === id))
    .filter((event): event is HistoricalEvent => Boolean(event));
  const selectedRelatedEventRefs = new Map(
    (selectedEvent.relatedEventRefs ?? []).map((reference) => [reference.eventId, reference]),
  );
  const personIndexItems = useMemo(() => {
    const activityRanges = new Map<string, { startYear: number; endYear: number }>();
    events.forEach((event) => {
      event.personIds?.forEach((rawPersonId) => {
        const personId = getPersonIdFromEntityId(rawPersonId);
        if (!personDirectlyParticipatesInEvent(event, personId)) {
          return;
        }
        const current = activityRanges.get(personId);
        activityRanges.set(personId, {
          startYear: Math.min(current?.startYear ?? event.startYear, event.startYear),
          endYear: Math.max(current?.endYear ?? event.endYear, event.endYear),
        });
      });
    });

    return [...chinaPersons.map(chinaPersonToPersonIndexItem), ...ageSupplementPeople.map(agePersonToPersonIndexItem)]
      .map((person) => {
        const activityRange = activityRanges.get(person.id);
        return activityRange
          ? {
              ...person,
              activityStartYear: activityRange.startYear,
              activityEndYear: activityRange.endYear,
            }
          : person;
      });
  }, [events, peopleDataVersion]);
  const knownPersonIndexIds = useMemo(() => new Set(personIndexItems.map(person => person.id)), [personIndexItems]);
  function resolvePersonIndexId(referenceId: string) {
    return knownPersonIndexIds.has(referenceId) ? referenceId : getPersonIdFromEntityId(referenceId);
  }
  const personIdsByLookupKey = useMemo(() => {
    const lookup = new Map<string, string[]>();
    personIndexItems.forEach((person) => {
      getPersonLookupKeys(person).forEach((key) => {
        const ids = lookup.get(key) ?? [];
        if (!ids.includes(person.id)) {
          lookup.set(key, [...ids, person.id]);
        }
      });
    });
    return lookup;
  }, [personIndexItems]);
  const selectedEventPersonIds = useMemo(() => {
    const people = (selectedEvent.personIds ?? [])
      .map(resolvePersonIndexId)
      .filter((id, index, ids) => knownPersonIndexIds.has(id) && ids.indexOf(id) === index);
    selectedEvent.people.forEach((personName) => {
      const candidateIds = [...new Set(
        getLookupKeysFromText(personName)
          .flatMap((key) => personIdsByLookupKey.get(key) ?? [])
          .filter((personId) => knownPersonIndexIds.has(personId)),
      )];
      if (candidateIds.length === 1 && !people.includes(candidateIds[0])) {
        people.push(candidateIds[0]);
      }
    });
    return people;
  }, [knownPersonIndexIds, personIdsByLookupKey, selectedEvent]);
  const selectedEventPlaceLinks = useMemo(() => {
    const links = new Map<string, { label: string; role: string; block: ChinaBlock | null; control: DisplayedControl | null }>();
    const mergeLink = (
      key: string,
      next: { label: string; role: string; block: ChinaBlock | null; control: DisplayedControl | null },
    ) => {
      const current = links.get(key);
      if (!current || getEventPlaceRolePriority(next.role) > getEventPlaceRolePriority(current.role)) {
        links.set(key, next);
      }
    };
    const addBlock = (block: ChinaBlock, role: string) => {
      mergeLink(block.id, {
        label: block.name,
        role,
        block,
        control: atlas && yearInRange(selectedEvent.startYear, chinaPlaceLayerRange)
          ? atlas.mapControlAt(block.id, selectedEvent.startYear)
          : null,
      });
    };

    selectedEvent.placeLinks?.forEach((place) => {
      const matchedBlock = selectedEvent.region === "china" && isChinaPlaceLayerAvailableForPeriod
        ? findChinaBlockByPlaceLabel(chinaBlocks, place.label)
        : null;
      if (matchedBlock) {
        addBlock(matchedBlock, place.role);
        return;
      }
      const key = `label-${normalizeChinaPlaceText(place.label) || place.id}`;
      mergeLink(key, { label: place.label, role: place.role, block: null, control: null });
    });

    if (selectedEvent.region === "china" && isChinaPlaceLayerAvailableForPeriod) {
      selectedEvent.mapFeatureIds?.forEach((featureId) => {
        const directBlock = chinaBlockById.get(featureId);
        const controlBlock = directBlock ?? chinaBlocks.find((block) => getChinaBlockControlId(block) === featureId) ?? null;
        if (controlBlock) {
          addBlock(controlBlock, "related-location");
        }
      });
    }

    getEventPlaceLabels(selectedEvent).forEach((label) => {
      const matchedBlock = selectedEvent.region === "china" && isChinaPlaceLayerAvailableForPeriod
        ? findChinaBlockByPlaceLabel(chinaBlocks, label)
        : null;
      const role = normalizeChinaPlaceText(label) === normalizeChinaPlaceText(selectedEvent.locationName)
        ? "primary-location"
        : "related-location";
      if (matchedBlock) {
        addBlock(matchedBlock, role);
        return;
      }

      const key = `label-${normalizeChinaPlaceText(label) || label}`;
      mergeLink(key, { label, role, block: null, control: null });
    });

    return [...links.values()];
  }, [
    atlas,
    chinaBlockById,
    chinaBlocks,
    chinaPlaceLayerRange,
    isChinaPlaceLayerAvailableForPeriod,
    selectedEvent,
  ]);
  const selectedEventPrimaryPlaceBlock = selectedEventPlaceLinks.find(
    (link) => link.block && link.role === "primary-location",
  )?.block ?? selectedEventPlaceLinks.find((link) => link.block)?.block ?? null;
  const activeScopeRegion = detailPeriodContext.regionId;
  const activeScopeRegionLabel = detailPeriodContext.regionLabel;
  const activeScopeLabel = `${activeScopeRegionLabel} · ${formatHistoricalYear(yearMin)}-${formatHistoricalYear(yearMax)}`;
  const scopedPersonIndexItems = useMemo(
    () =>
      personPeriodScopeLocked
        ? personIndexItems.filter(
            (person) =>
              person.region === activeScopeRegion &&
              personOverlapsRange(person, yearMin, yearMax),
          )
        : personIndexItems,
    [activeScopeRegion, personIndexItems, personPeriodScopeLocked, yearMax, yearMin],
  );
  const selectedPerson = selectedPersonId ? (chinaPersonById.get(selectedPersonId) ?? null) : null;
  const selectedPersonIndexItem = selectedPersonId ? (personIndexItems.find((person) => person.id === selectedPersonId) ?? null) : null;
  const activeSelectedPersonId = selectedPersonIndexItem?.id ?? selectedPerson?.id ?? null;
  const selectedPersonRelations = selectedPerson
    ? chinaPersonRelations.filter(
        (relation) => relation.sourcePersonId === selectedPerson.id || relation.targetPersonId === selectedPerson.id,
      )
    : [];
  const selectedPersonLifeEvents = selectedPerson
    ? chinaPersonLifeEvents
        .filter((lifeEvent) => lifeEvent.personId === selectedPerson.id)
        .sort((left, right) => getLifeEventSortValue(left) - getLifeEventSortValue(right) || left.displayYear.localeCompare(right.displayYear))
    : [];
  const selectedPersonEvents = selectedPerson
    ? [
        ...(selectedPersonFullEvents &&
        getPersonIdFromEntityId(selectedPersonFullEvents.personId) === getPersonIdFromEntityId(selectedPerson.id)
          ? selectedPersonFullEvents.events
          : []),
        ...events.filter((event) =>
          event.personIds?.some(
            (personId) => getPersonIdFromEntityId(personId) === getPersonIdFromEntityId(selectedPerson.id),
          ) || event.people.includes(selectedPerson.name),
        ),
        ...getEventsByIds(events, selectedPersonLifeEvents.flatMap((lifeEvent) => lifeEvent.relatedEventIds)),
        ...getEventsByIds(events, selectedPersonRelations.flatMap((relation) => relation.relatedEventIds ?? [])),
      ]
        .filter((event, index, eventList) => eventList.findIndex((item) => item.id === event.id) === index)
        .sort((left, right) => left.startYear - right.startYear || left.endYear - right.endYear)
    : [];
  const selectedPersonContextEvents = selectedPerson
    ? selectedPersonEvents.filter((event) => personIsContextOnlyInEvent(event, selectedPerson.id))
    : [];
  const selectedPersonDirectEvents = selectedPerson
    ? selectedPersonEvents.filter((event) => !personIsContextOnlyInEvent(event, selectedPerson.id))
    : [];
  const selectedPersonSourceMentions = useMemo(
    () =>
      selectedPerson
        ? chinaSourceMentions
            .filter((mention) => mention.mentionedPersonIds.includes(selectedPerson.id))
            .sort((left, right) => (left.year ?? 9999) - (right.year ?? 9999) || left.locator.localeCompare(right.locator, "zh-Hans-CN"))
        : [],
    [selectedPerson, sourceDataVersion],
  );
  const selectedPersonAnnualTimeline = selectedPerson
    ? getPersonAnnualTimeline(selectedPerson, selectedPersonLifeEvents, selectedPersonEvents)
    : [];
  const selectedPersonAnnualYearCount = selectedPersonAnnualTimeline.reduce(
    (count, item) => count + item.endYear - item.startYear + 1,
    0,
  );
  const selectedPersonCurrentYearLifeEvents = selectedPersonLifeEvents.filter((lifeEvent) => isLifeEventInYear(lifeEvent, year));
  const selectedPersonCurrentYearLifeEventIds = new Set(
    selectedPersonCurrentYearLifeEvents.flatMap((lifeEvent) => lifeEvent.relatedEventIds),
  );
  const selectedPersonCurrentYearEvents = selectedPersonEvents.filter(
    (event) => (isPinnedToYear(event, year) || isNearYear(event, year)) && !selectedPersonCurrentYearLifeEventIds.has(event.id),
  );
  const relationshipGraphNodes = selectedPerson
    ? selectedPersonRelations.slice(0, 6).map((relation, index, relations) => {
        const isSource = relation.sourcePersonId === selectedPerson.id;
        const counterpartId = isSource ? relation.targetPersonId : relation.sourcePersonId;
        const angle = (-90 + (360 / Math.max(relations.length, 1)) * index) * (Math.PI / 180);

        return {
          relation,
          counterpartId,
          counterpart: chinaPersonById.get(counterpartId),
          x: 50 + Math.cos(angle) * 38,
          y: 50 + Math.sin(angle) * 39,
        };
      })
    : [];
  const selectedEventSourceRefs = selectedEvent.sourceRefs ?? [];
  const eventIndexEvents = useMemo(() => (
    events
      .filter((event) => {
        const eventEndYear = event.endYear ?? event.startYear;
        return event.region === detailPeriodContext.regionId &&
          event.startYear <= yearMax &&
          eventEndYear >= yearMin &&
          eventMatchesQuery(event, normalizedQuery);
      })
      .sort((left, right) =>
        left.startYear - right.startYear ||
        (left.endYear ?? left.startYear) - (right.endYear ?? right.startYear) ||
        left.title.localeCompare(right.title, "zh-Hans-CN"),
      )
  ), [detailPeriodContext.regionId, events, normalizedQuery, yearMax, yearMin]);
  const eventIndexYearGroups = useMemo(() => {
    const groupedEvents = new Map<number, HistoricalEvent[]>();
    eventIndexEvents.forEach((event) => {
      const yearEvents = groupedEvents.get(event.startYear) ?? [];
      yearEvents.push(event);
      groupedEvents.set(event.startYear, yearEvents);
    });
    return [...groupedEvents.entries()]
      .sort(([leftYear], [rightYear]) => leftYear - rightYear)
      .map(([groupYear, yearEvents]) => ({ year: groupYear, events: yearEvents }));
  }, [eventIndexEvents]);
  const eventIndexPeopleCount = new Set(eventIndexEvents.flatMap((event) => event.people)).size;
  const personLifeEventCounts = useMemo(() => {
    const counts = new Map<string, number>();
    chinaPersonLifeEvents.forEach((lifeEvent) => counts.set(lifeEvent.personId, (counts.get(lifeEvent.personId) ?? 0) + 1));
    return counts;
  }, [peopleDataVersion]);
  const personRelationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    chinaPersonRelations.forEach((relation) => {
      counts.set(relation.sourcePersonId, (counts.get(relation.sourcePersonId) ?? 0) + 1);
      counts.set(relation.targetPersonId, (counts.get(relation.targetPersonId) ?? 0) + 1);
    });
    return counts;
  }, [peopleDataVersion]);
  const personEventCounts = useMemo(() => {
    const eventIdsByPerson = new Map<string, Set<string>>();
    const addEvent = (personId: string, eventId: string) => {
      if (!eventIdsByPerson.has(personId)) {
        eventIdsByPerson.set(personId, new Set());
      }
      eventIdsByPerson.get(personId)?.add(eventId);
    };

    events.forEach((event) => {
      event.personIds?.forEach((personId) => {
        if (personDirectlyParticipatesInEvent(event, personId)) {
          addEvent(personId, event.id);
        }
      });
    });

    const knownEventIds = new Set(events.map((event) => event.id));
    chinaPersonLifeEvents.forEach((lifeEvent) => {
      lifeEvent.relatedEventIds.filter((eventId) => knownEventIds.has(eventId)).forEach((eventId) => addEvent(lifeEvent.personId, eventId));
    });
    chinaPersonRelations.forEach((relation) => {
      (relation.relatedEventIds ?? []).filter((eventId) => knownEventIds.has(eventId)).forEach((eventId) => {
        addEvent(relation.sourcePersonId, eventId);
        addEvent(relation.targetPersonId, eventId);
      });
    });

    const counts = new Map<string, number>();
    eventIdsByPerson.forEach((eventIds, personId) => counts.set(personId, eventIds.size));
    return counts;
  }, [events, peopleDataVersion]);
  const personIndexEventCounts = useMemo(() => {
    const counts = new Map<string, number>();
    personIndexItems.forEach((person) => {
      const directCount = events.filter(
        (event) => personDirectlyParticipatesInEvent(event, person.id, person.name),
      ).length;
      counts.set(person.id, Math.max(personEventCounts.get(person.id) ?? 0, directCount));
    });
    return counts;
  }, [events, personEventCounts, personIndexItems]);
  const personIndexPeriodEventCounts = useMemo(() => {
    const eventsById = new Map(events.map((event) => [event.id, event]));
    const personIdsByName = new Map<string, string[]>();
    const eventIdsByPerson = new Map<string, Set<string>>();
    const counts = new Map<string, number>();
    const addEvent = (personId: string, eventId: string) => {
      const normalizedPersonId = getPersonIdFromEntityId(personId);
      if (!eventIdsByPerson.has(normalizedPersonId)) {
        eventIdsByPerson.set(normalizedPersonId, new Set());
      }
      eventIdsByPerson.get(normalizedPersonId)?.add(eventId);
    };

    personIndexItems.forEach((person) => {
      const ids = personIdsByName.get(person.name) ?? [];
      personIdsByName.set(person.name, [...ids, person.id]);
    });

    events.filter((event) => eventOverlapsRange(event, yearMin, yearMax)).forEach((event) => {
      event.personIds?.forEach((personId) => {
        if (personDirectlyParticipatesInEvent(event, personId)) {
          addEvent(personId, event.id);
        }
      });
      event.people.forEach((personName) => {
        personIdsByName.get(personName)?.forEach((personId) => {
          if (personDirectlyParticipatesInEvent(event, personId, personName)) {
            addEvent(personId, event.id);
          }
        });
      });
    });

    chinaPersonLifeEvents.forEach((lifeEvent) => {
      lifeEvent.relatedEventIds.forEach((eventId) => {
        const event = eventsById.get(eventId);
        if (event && eventOverlapsRange(event, yearMin, yearMax)) {
          addEvent(lifeEvent.personId, eventId);
        }
      });
    });

    chinaPersonRelations.forEach((relation) => {
      (relation.relatedEventIds ?? []).forEach((eventId) => {
        const event = eventsById.get(eventId);
        if (event && eventOverlapsRange(event, yearMin, yearMax)) {
          addEvent(relation.sourcePersonId, eventId);
          addEvent(relation.targetPersonId, eventId);
        }
      });
    });

    personIndexItems.forEach((person) => {
      counts.set(person.id, eventIdsByPerson.get(person.id)?.size ?? 0);
    });

    return counts;
  }, [events, peopleDataVersion, personIndexItems, yearMax, yearMin]);
  const personPeriodRelevanceById = useMemo(() => {
    const relevance = new Map<string, PersonPeriodRelevance>();
    personIndexItems.forEach((person) => {
      relevance.set(
        person.id,
        getPersonPeriodRelevance(
          person,
          yearMin,
          yearMax,
          personIndexPeriodEventCounts.get(person.id) ?? 0,
          personIndexEventCounts.get(person.id) ?? 0,
        ),
      );
    });
    return relevance;
  }, [personIndexEventCounts, personIndexItems, personIndexPeriodEventCounts, yearMax, yearMin]);
  // On a cold entry the polygons may arrive before the event used to pick a place.
  // Never show the first polygon temporarily while resolving that selection.
  const choosingPlace = page === "place-detail" && !selectedChinaBlockId &&
    (chinaControlDbStatus === "loading" || (isChinaPlaceLayerAvailableForPeriod && chinaBlocks.length > 0));
  const selectedPlaceBlock = isChinaPlaceLayerAvailableForPeriod ? selectedChinaBlock : null;
  const selectedPlaceName = selectedPlaceBlock
    ? mapPlaceName(selectedPlaceBlock, chinaAffiliations.get(selectedPlaceBlock.id)?.displayName)
    : undefined;
  const selectedPlaceAffiliation = selectedPlaceBlock ? chinaAffiliations.get(selectedPlaceBlock.id) : undefined;
  const selectedActivities = selectedPlaceBlock ? yellowTurbanActivities(year, selectedPlaceBlock.id) : [];
  const selectedActivity = selectedActivities[0] ?? (selectedPlaceBlock && yellowTurbanPeriodActivities(year, selectedPlaceBlock.id)[0]);
  const selectedPeriod = selectedPlaceBlock && isChinaPlaceLayerAvailableForYear ? atlas?.mapPeriodAt(selectedPlaceBlock.id, year) : undefined;
  const selectedPlaceControl = atlas && selectedPlaceBlock
    ? (isChinaPlaceLayerAvailableForYear
      ? atlas.singleMapControl(selectedPlaceBlock.id, selectedPeriod)
      : null)
    : null;
  const selectedPlaceControlLabel = atlas && isChinaPlaceLayerAvailableForYear && selectedPlaceBlock
    ? atlas.mapDisplayLabel(selectedPeriod, year, selectedPlaceBlock.id)
    : selectedActivities.length ? "全年归属待考" : locale === "zh" ? "当前年份未覆盖" : "Year not covered";
  const selectedShared = selectedPeriod?.type === "shared" ? selectedPeriod : undefined;
  const selectedChange = selectedPeriod?.type === "changing";
  const selectedBaseRecord = selectedPlaceBlock && (getChinaBlockControl(runtimeChinaControlDb.controlTimeline, selectedPlaceBlock.id, year)
    ?? getChinaBlockControl(runtimeChinaControlDb.controlTimeline, getChinaBlockControlId(selectedPlaceBlock), year));
  const selectedUnresolved = !selectedPlaceControl ? atlas?.unsupportedTemplateReason(selectedBaseRecord, year) : undefined;
  const selectedMapInference = selectedPeriod?.type === "template";
  const selectedInfluence = selectedPlaceBlock && atlas?.mapInfluenceAt(selectedPeriod, year, selectedPlaceBlock.id);
  const selectedPlaceControlStatusLabel = selectedShared && atlas ? atlas.mapSharedLabel(selectedShared) : selectedChange ? "年内有变" : selectedMapInference ? "据旧图推定" : isChinaPlaceLayerAvailableForYear
    ? selectedInfluence ? "整郡实控待考" : getChinaControlStatusLabel(selectedPlaceControl?.status)
    : selectedActivities.length ? "有当地部众活动记载" : locale === "zh"
      ? "当前年份未覆盖"
      : "Year not covered";
  const selectedPlaceControlRangeLabel = selectedPlaceControl
    ? formatChinaControlRange(selectedPlaceControl)
    : selectedShared?.controlRange ? formatChinaControlRange({ startYear: selectedShared.controlRange[0], endYear: selectedShared.controlRange[1] }) : selectedChange ? `${year} 年`
    : selectedInfluence ? `推定范围 ${selectedInfluence.startYear}–${selectedInfluence.endYear} 年`
    : selectedActivities.length ? "借用后世地块定位" : locale === "zh"
      ? `图层范围 ${chinaPlaceLayerRangeLabel}`
      : `layer range ${chinaPlaceLayerRangeLabel}`;
  const selectedPlaceControlRecords = useMemo(() => {
    if (!atlas || !selectedPlaceBlock) {
      return [];
    }

    return atlas.mapControlHistory(selectedPlaceBlock.id).filter(record => yearRangesOverlap(record.startYear, record.endYear, yearMin, yearMax));
  }, [atlas, selectedPlaceBlock, yearMax, yearMin]);
  // Place links depend on the map dataset and selected period. Only their reading order depends on the year.
  const periodEventsByBlock = useMemo(() => {
    const byBlock = new Map<string, HistoricalEvent[]>();
    if (!isChinaPlaceLayerAvailableForPeriod || !chinaBlocks.length) return byBlock;
    const candidates = events.filter(event => event.region === "china" && event.startYear <= yearMax && event.endYear >= yearMin)
      .map(event => ({ event, text: chinaEventPlaceText(event) }));
    for (const block of chinaBlocks) {
      const controlId = getChinaBlockControlId(block);
      const terms = getChinaBlockPlaceTerms(block);
      const matches = candidates.filter(({ event, text }) =>
        event.mapFeatureIds?.some(id => id === block.id || id === controlId) || terms.some(term => text.includes(term)));
      byBlock.set(block.id, matches.map(({ event }) => event));
    }
    return byBlock;
  }, [chinaBlocks, events, isChinaPlaceLayerAvailableForPeriod, yearMax, yearMin]);
  const selectedPlaceEvents = useMemo(() => {
    if (!selectedPlaceBlock) return [];
    return [...(periodEventsByBlock.get(selectedPlaceBlock.id) ?? [])]
      .sort(
        (left, right) =>
          Math.abs(left.startYear - year) - Math.abs(right.startYear - year) ||
          getEventImportanceRank(getEventImportance(left)) - getEventImportanceRank(getEventImportance(right)) ||
          sortEventsByYearThenTitle(left, right),
      )
      .slice(0, 24);
  }, [periodEventsByBlock, selectedPlaceBlock, year]);
  const selectedPlaceCurrentYearEvents = useMemo(
    () => selectedPlaceEvents.filter((event) => isActiveInYear(event, year) || isPinnedToYear(event, year)),
    [selectedPlaceEvents, year],
  );
  const selectedPlaceLifeEvents = useMemo(() => {
    if (!selectedPlaceBlock) {
      return [];
    }

    const relatedEventIds = new Set(selectedPlaceEvents.map((event) => event.id));
    return chinaPersonLifeEvents
      .filter((lifeEvent) => lifeEventMatchesChinaBlock(lifeEvent, selectedPlaceBlock, relatedEventIds))
      .sort((left, right) => getLifeEventSortValue(left) - getLifeEventSortValue(right) || left.title.localeCompare(right.title, "zh-Hans-CN"))
      .slice(0, 18);
  }, [peopleDataVersion, selectedPlaceBlock, selectedPlaceEvents]);
  const selectedPlaceCurrentYearLifeEvents = useMemo(
    () => selectedPlaceLifeEvents.filter((lifeEvent) => isLifeEventInYear(lifeEvent, year)),
    [selectedPlaceLifeEvents, year],
  );
  const selectedPlacePeople = useMemo(() => {
    const personIds = new Set<string>();
    selectedPlaceEvents.forEach((event) => {
      event.personIds?.forEach((personId) => personIds.add(resolvePersonIndexId(personId)));
      event.people.forEach((personName) => {
        getLookupKeysFromText(personName).forEach((lookupKey) => {
          personIdsByLookupKey.get(lookupKey)?.forEach((personId) => personIds.add(personId));
        });
      });
    });
    selectedPlaceLifeEvents.forEach((lifeEvent) => personIds.add(lifeEvent.personId));

    return personIndexItems
      .filter((person) => personIds.has(person.id))
      .sort(
        (left, right) =>
          (personIndexEventCounts.get(right.id) ?? 0) - (personIndexEventCounts.get(left.id) ?? 0) ||
          left.name.localeCompare(right.name, "zh-Hans-CN"),
      )
      .slice(0, 18);
  }, [personIdsByLookupKey, personIndexEventCounts, personIndexItems, selectedPlaceEvents, selectedPlaceLifeEvents]);
  const selectedPlaceSourceRefs = useMemo(() => {
    const refs = new Map<string, SourceRef>();
    selectedPlaceEvents.forEach((event) => {
      event.sourceRefs?.forEach((ref) => refs.set(getChinaPlaceSourceKey(ref), ref));
    });
    selectedPlaceLifeEvents.forEach((lifeEvent) => {
      lifeEvent.sourceRefs.forEach((ref) => refs.set(getChinaPlaceSourceKey(ref), ref));
    });
    return [...refs.values()].slice(0, 12);
  }, [selectedPlaceEvents, selectedPlaceLifeEvents]);
  const placeCountsByBlock = useMemo(() => {
    const counts = new Map<string, { eventCount: number; personCount: number }>();
    for (const [blockId, relatedEvents] of periodEventsByBlock) {
      const personIds = new Set<string>();
      relatedEvents.forEach((event) => {
        event.personIds?.forEach((personId) => personIds.add(resolvePersonIndexId(personId)));
        event.people.forEach((personName) => {
          getLookupKeysFromText(personName).forEach((lookupKey) => {
            personIdsByLookupKey.get(lookupKey)?.forEach((personId) => personIds.add(personId));
          });
        });
      });

      counts.set(blockId, { eventCount: relatedEvents.length, personCount: personIds.size });
    }
    return counts;
  }, [periodEventsByBlock, personIdsByLookupKey]);
  const placeIndexItems = useMemo(() => chinaBlockSnapshots.map(snapshot => ({
    ...snapshot, ...placeCountsByBlock.get(snapshot.block.id)!,
  })), [chinaBlockSnapshots, placeCountsByBlock]);
  const selectedPlaceRelatedBlocks = useMemo(() => {
    if (!selectedPlaceBlock) {
      return [];
    }

    return placeIndexItems
      .filter(({ block }) => {
        if (block.id === selectedPlaceBlock.id) {
          return false;
        }
        if (selectedPlaceBlock.parent && block.parent === selectedPlaceBlock.parent) {
          return true;
        }
        return block.level === selectedPlaceBlock.level && block.parent === selectedPlaceBlock.parent;
      })
      .sort((left, right) => right.eventCount - left.eventCount || left.block.name.localeCompare(right.block.name, "zh-Hans-CN"))
      .slice(0, 10);
  }, [placeIndexItems, selectedPlaceBlock]);
  const selectedPlaceEventCategoryCounts = useMemo(() => {
    const counts = new Map<EventCategory, number>();
    selectedPlaceEvents.forEach((event) => counts.set(event.category, (counts.get(event.category) ?? 0) + 1));
    return [...counts.entries()]
      .sort((left, right) => right[1] - left[1] || categoryLabels[left[0]].localeCompare(categoryLabels[right[0]], "zh-Hans-CN"))
      .slice(0, 6);
  }, [selectedPlaceEvents]);
  const placeLevelCounts = Object.fromEntries(
    placeLevelFilters.map((filter) => [
      filter.id,
      placeIndexItems.filter((item) => filter.id === "all" || item.block.level === filter.id).length,
    ]),
  ) as Record<PlaceLevelFilter, number>;
  const placeControllerOptions = useMemo(() => {
    const counts = new Map<string, number>();
    placeIndexItems.forEach(({ control }) => {
      const controller = control?.controller ?? "待补";
      counts.set(controller, (counts.get(controller) ?? 0) + 1);
    });

    return [
      { id: "all", label: "全部控制方", count: placeIndexItems.length },
      ...[...counts.entries()]
        .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "zh-Hans-CN"))
        .map(([controller, count]) => ({ id: controller, label: controller, count })),
    ];
  }, [placeIndexItems]);
  const globalPlaceIndexItems = useMemo(() => {
    if (page !== "places") return [];
    const macroEntries = geographyMacroPlaces.map((place) => ({
      ...place,
      selected: false,
      eventCount: events.filter((event) => event.startYear <= yearMax && event.endYear >= yearMin).length,
      personCount: personIndexItems.filter((person) => personOverlapsRange(person, yearMin, yearMax)).length,
      rangeLabel: `${formatHistoricalYear(overviewYearMin)}-${formatHistoricalYear(overviewYearMax)}`,
      searchText: normalizePlaceSearchText([place.label, place.areaLabel, place.summary, ...place.meta].join(" ")),
      timelineId: null as string | null,
      regionId: null as Region | null,
    }));

    const timelineEntries = overviewRegionTimelines.map((timeline) => {
      const era = getOverviewTimelineEra(timeline, year);
      const meta = getPlaceTimelineMeta(timeline.id);
      const regionId = (["china", "rome", "sasanian-persia", "india"].includes(timeline.id) ? timeline.id : null) as Region | null;
      const rangeStart = era?.startYear ?? timeline.eras[0]?.startYear ?? overviewYearMin;
      const rangeEnd = era?.endYear ?? timeline.eras[timeline.eras.length - 1]?.endYear ?? overviewYearMax;
      const relatedEvents = regionId
        ? events.filter((event) => event.region === regionId && event.startYear <= yearMax && event.endYear >= yearMin)
        : events.filter((event) => normalizePlaceSearchText([event.title, event.summary, event.locationName, ...(event.places ?? [])].join(" ")).includes(normalizePlaceSearchText(timeline.label).trim()));
      const relatedPeople = regionId
        ? personIndexItems.filter((person) => person.region === regionId && personOverlapsRange(person, yearMin, yearMax))
        : [];

      return {
        id: `timeline-${timeline.id}`,
        kind: meta.kind,
        areaId: meta.areaId,
        areaLabel: meta.areaLabel,
        label: meta.label ?? timeline.label,
        summary: era?.summary ?? timeline.eras.find((item) => item.summary)?.summary ?? `${timeline.label} 时间线。`,
        meta: [
          getPlaceScopeLabel(meta.kind),
          `${formatHistoricalYear(rangeStart)}-${formatHistoricalYear(rangeEnd)}`,
          era?.title ?? timeline.label,
        ],
        selected: timeline.id === detailPeriodContext.timelineId || (regionId !== null && regionId === detailRegionId),
        eventCount: relatedEvents.length,
        personCount: relatedPeople.length,
        rangeLabel: `${formatHistoricalYear(rangeStart)}-${formatHistoricalYear(rangeEnd)}`,
        searchText: normalizePlaceSearchText([
          timeline.id,
          timeline.label,
          meta.areaLabel,
          era?.title,
          era?.summary,
          ...(era?.sources ?? []),
        ].filter(Boolean).join(" ")),
        timelineId: timeline.id,
        regionId,
      };
    });

    return [...macroEntries, ...timelineEntries];
  }, [page, detailPeriodContext.timelineId, detailRegionId, events, personIndexItems, year, yearMax, yearMin]);
  const localPlaceIndexItems = useMemo(() => {
    return placeIndexItems.map(({ block, control, displayName, eventCount, personCount }) => ({
      id: `local-${block.id}`,
      kind: "local" as PlaceScopeFilter,
      areaId: "china",
      areaLabel: "中国",
      label: displayName,
      summary: `${block.parent ?? "上级未标注"} · ${control?.controller ?? "控制方待补"} · ${formatChinaControlRange(control)}`,
      meta: [
        getChinaBlockLevelLabel(block.level),
        getChinaControlStatusLabel(control?.status),
        placeConfidenceLabel(control, block),
      ],
      selected: selectedChinaBlockId === block.id,
      eventCount,
      personCount,
      rangeLabel: formatChinaControlRange(control),
      searchText: normalizePlaceSearchText(`${displayName} ${getPlaceIndexSearchText(block, control)}`),
      block,
      control,
    }));
  }, [placeIndexItems, selectedChinaBlockId]);
  const placeScopeCounts = Object.fromEntries(
    placeScopeFilters.map((filter) => [
      filter.id,
      filter.id === "all"
        ? globalPlaceIndexItems.length + localPlaceIndexItems.length
        : [...globalPlaceIndexItems, ...localPlaceIndexItems].filter((item) => item.kind === filter.id).length,
    ]),
  ) as Record<PlaceScopeFilter, number>;
  const placeAreaOptions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    [...globalPlaceIndexItems, ...localPlaceIndexItems].forEach((item) => {
      const current = counts.get(item.areaId) ?? { label: item.areaLabel, count: 0 };
      counts.set(item.areaId, { label: current.label, count: current.count + 1 });
    });

    return [
      { id: "all", label: "全部范围", count: globalPlaceIndexItems.length + localPlaceIndexItems.length },
      ...[...counts.entries()]
        .sort((left, right) => right[1].count - left[1].count || left[1].label.localeCompare(right[1].label, "zh-Hans-CN"))
        .map(([id, item]) => ({ id, label: item.label, count: item.count })),
    ];
  }, [globalPlaceIndexItems, localPlaceIndexItems]);
  const visibleGlobalPlaceIndex = useMemo(() => {
    return globalPlaceIndexItems
      .filter((item) => {
        const scopeMatches = placeScopeFilter === "all" || item.kind === placeScopeFilter;
        const areaMatches = placeAreaFilter === "all" || item.areaId === placeAreaFilter;
        const queryMatches = !normalizedPlaceIndexQuery || item.searchText.includes(normalizedPlaceIndexQuery) || item.searchText.includes(normalizedQuery);
        return scopeMatches && areaMatches && queryMatches;
      })
      .sort((left, right) => Number(right.selected) - Number(left.selected) || right.eventCount - left.eventCount || left.label.localeCompare(right.label, "zh-Hans-CN"));
  }, [globalPlaceIndexItems, normalizedPlaceIndexQuery, normalizedQuery, placeAreaFilter, placeScopeFilter]);
  const visibleLocalPlaceIndex = useMemo(() => {
    if (page !== "places") return [];
    const matches = placeIndexItems
      .filter(({ block, control, displayName }) => {
        const scopeMatches = placeScopeFilter === "all" || placeScopeFilter === "local";
        const areaMatches = placeAreaFilter === "all" || placeAreaFilter === "china";
        const levelMatches = placeLevelFilter === "all" || block.level === placeLevelFilter;
        const controllerMatches = placeControllerFilter === "all" || (control?.controller ?? "待补") === placeControllerFilter;
        const matchesName = normalizeChinaPlaceText(displayName).toLowerCase().includes(normalizedPlaceIndexQuery);
        return scopeMatches && areaMatches && levelMatches && controllerMatches && (matchesName || placeMatchesIndexQuery(block, control, normalizedPlaceIndexQuery));
      });
    const visibleIds = new Set(matches.map(({ block }) => block.id));
    return localPlaceIndexItems.filter((item) => item.block && visibleIds.has(item.block.id));
  }, [page, localPlaceIndexItems, normalizedPlaceIndexQuery, placeAreaFilter, placeControllerFilter, placeIndexItems, placeLevelFilter, placeScopeFilter]);
  const placeDetailSearchResults = useMemo(() => {
    return localPlaceIndexItems
      .filter((item) => {
        if (!item.block) {
          return false;
        }

        const levelMatches = placeLevelFilter === "all" || item.block.level === placeLevelFilter;
        const controllerMatches = placeControllerFilter === "all" || (item.control?.controller ?? "待补") === placeControllerFilter;
        const queryMatches = !normalizedPlaceIndexQuery || item.searchText.includes(normalizedPlaceIndexQuery) || item.searchText.includes(normalizedQuery);
        return levelMatches && controllerMatches && queryMatches;
      })
      .sort(
        (left, right) =>
          Number(right.selected) - Number(left.selected) ||
          right.eventCount - left.eventCount ||
          left.label.localeCompare(right.label, "zh-Hans-CN"),
      );
  }, [localPlaceIndexItems, normalizedPlaceIndexQuery, normalizedQuery, placeControllerFilter, placeLevelFilter]);
  const displayedLocalPlaceIndex = placeScopeFilter === "local" || normalizedPlaceIndexQuery
    ? visibleLocalPlaceIndex
    : visibleLocalPlaceIndex.slice(0, 12);
  const loadingPlaceIndex = page === "places" && (placeDataStatus === "loading" || eventsStatus === "loading");
  const visiblePlaceIndexTotal = visibleGlobalPlaceIndex.length + displayedLocalPlaceIndex.length;
  const personIndexCounts = Object.fromEntries(
    personIndexFilters.map((filter) => [
      filter.id,
      scopedPersonIndexItems.filter((person) => matchesPersonIndexFilter(person, filter.id) && matchesPersonRoleFilter(person, personRoleFilter)).length,
    ]),
  ) as Record<PersonIndexFilter, number>;
  const personRoleCounts = Object.fromEntries(
    personRoleFilters.map((filter) => [
      filter.id,
      scopedPersonIndexItems.filter((person) => matchesPersonRoleFilter(person, filter.id) && matchesPersonIndexFilter(person, personIndexFilter)).length,
    ]),
  ) as Record<PersonRoleFilter, number>;
  const visiblePersonIndex = useMemo(() => {
    return scopedPersonIndexItems
      .map((person) => ({
        person,
        rank: getPersonSearchRank(person, normalizedQuery),
      }))
      .filter(({ person, rank }) => matchesPersonIndexFilter(person, personIndexFilter) && matchesPersonRoleFilter(person, personRoleFilter) && (!normalizedQuery || Number.isFinite(rank)))
      .sort(
        (left, right) =>
          left.rank - right.rank ||
          (personPeriodScopeLocked
            ? getPersonPeriodRelevanceRank(personPeriodRelevanceById.get(left.person.id) ?? "life-context") -
              getPersonPeriodRelevanceRank(personPeriodRelevanceById.get(right.person.id) ?? "life-context")
            : 0) ||
          (personIndexEventCounts.get(right.person.id) ?? 0) - (personIndexEventCounts.get(left.person.id) ?? 0) ||
          left.person.name.localeCompare(right.person.name, "zh-Hans-CN"),
      )
      .map(({ person }) => person);
  }, [
    normalizedQuery,
    personIndexEventCounts,
    personIndexFilter,
    personPeriodRelevanceById,
    personPeriodScopeLocked,
    personRoleFilter,
    scopedPersonIndexItems,
  ]);
  const recommendedPersonDetailPeople = useMemo(() => {
    const eventPeople = selectedEventPersonIds
      .map((personId) => personIndexItems.find((person) => person.id === personId))
      .filter((person): person is PersonIndexItem => Boolean(person));
    const peopleWithLifeEventThisYear = new Set(chinaPersonLifeEvents.filter(event => isLifeEventInYear(event, year)).map(event => event.personId));
    const activePeople = scopedPersonIndexItems
      .map((person) => {
        const hasLifeAtYear = peopleWithLifeEventThisYear.has(person.id);
        return {
          person,
          score:
            (hasLifeAtYear ? 0 : 20) +
            Math.min(personEventCounts.get(person.id) ?? 99, 99) * -0.01,
        };
      })
      .sort(
        (left, right) =>
          left.score - right.score ||
          (personEventCounts.get(right.person.id) ?? 0) - (personEventCounts.get(left.person.id) ?? 0) ||
          left.person.name.localeCompare(right.person.name, "zh-Hans-CN"),
      )
      .map((item) => item.person);
    const recommended = new Map<string, PersonIndexItem>();
    for (const person of [...eventPeople, ...activePeople, ...visiblePersonIndex]) {
      if (!recommended.has(person.id)) recommended.set(person.id, person);
      if (recommended.size === 12) break;
    }
    return [...recommended.values()];
  }, [peopleDataVersion, personEventCounts, personIndexItems, scopedPersonIndexItems, selectedEventPersonIds, visiblePersonIndex, year]);
  const personSearchResults = useMemo(() => {
    if (!normalizedQuery) {
      return [];
    }

    return personIndexItems
      .map((person) => ({ person, rank: getPersonSearchRank(person, normalizedQuery) }))
      .filter((item) => Number.isFinite(item.rank))
      .sort((left, right) => left.rank - right.rank || left.person.name.localeCompare(right.person.name, "zh-Hans-CN"))
      .map((item) => item.person)
      .slice(0, 8);
  }, [normalizedQuery, personIndexItems]);
  const personDetailSearchResults = normalizedQuery ? personSearchResults : recommendedPersonDetailPeople;
  const agePeople = useMemo(() => {
    return [...chinaPersons.map(chinaPersonToAgePerson).filter((person): person is AgePerson => Boolean(person)), ...ageSupplementPeople];
  }, [peopleDataVersion]);
  const agePersonById = useMemo(() => new Map(agePeople.map((person) => [person.id, person])), [agePeople]);
  const normalizedAgeQuery = ageQuery.trim().toLowerCase();
  const ageComparisonItems = useMemo(() => {
    if (page !== "age") return [];
    return agePeople
      .map((person) => ({
        person,
        rank: agePersonSearchRank(person, normalizedAgeQuery),
        state: getAgePersonState(person, year),
      }))
      .filter(({ person, rank }) => {
        const regionMatches = ageRegionFilter === "all" || person.region === ageRegionFilter;
        return (
          regionMatches &&
          matchesAgeLineFilter(person, ageLineFilter) &&
          matchesAgeRoleFilter(person, ageRoleFilter) &&
          (!normalizedAgeQuery || Number.isFinite(rank))
        );
      })
      .sort(
        (left, right) => {
          if (normalizedAgeQuery) {
            return (
              left.rank - right.rank ||
              left.state.sortRank - right.state.sortRank ||
              right.state.age - left.state.age ||
              left.person.name.localeCompare(right.person.name, "zh-Hans-CN")
            );
          }

          return (
            left.state.sortRank - right.state.sortRank ||
            right.state.age - left.state.age ||
            left.person.name.localeCompare(right.person.name, "zh-Hans-CN")
          );
        },
      );
  }, [page, ageLineFilter, agePeople, ageRegionFilter, ageRoleFilter, normalizedAgeQuery, year]);
  const selectedAgeComparisonItems = selectedAgePersonIds
    .map((personId) => agePersonById.get(personId))
    .filter((person): person is AgePerson => Boolean(person))
    .map((person) => ({ person, state: getAgePersonState(person, year) }))
    .sort((left, right) => left.state.sortRank - right.state.sortRank || right.state.age - left.state.age);
  const selectedAgePersonIdSet = new Set(selectedAgeComparisonItems.map((item) => item.person.id));
  const livingAgeComparisonItems = ageComparisonItems.filter((item) => item.state.category === "alive");
  const candidateAgeComparisonItems = livingAgeComparisonItems.filter((item) => !selectedAgePersonIdSet.has(item.person.id));
  const ageLifeContextByPersonId = useMemo(() => {
    const context = new Map<string, { label: string; title: string; summary: string; year: number | null }>();
    for (const personId of selectedAgePersonIds) {
      const personEvents = chinaPersonLifeEvents
        .filter((lifeEvent) => lifeEvent.personId === personId && !["birth", "death", "later-tradition"].includes(lifeEvent.type))
        .sort((left, right) => getLifeEventSortValue(left) - getLifeEventSortValue(right));
      const exactEvent = personEvents.find((lifeEvent) => isLifeEventInYear(lifeEvent, year));
      const previousEvent = [...personEvents]
        .filter((lifeEvent) => {
          const startYear = getLifeEventStartYear(lifeEvent);
          return startYear !== null && startYear <= year;
        })
        .sort((left, right) => getLifeEventSortValue(right) - getLifeEventSortValue(left))[0];
      const lifeEvent = exactEvent ?? previousEvent;
      if (lifeEvent) {
        context.set(personId, {
          label: exactEvent ? t.agePage.lifeAtYear : t.agePage.recentLife,
          title: lifeEvent.title,
          summary: lifeEvent.summary,
          year: getLifeEventStartYear(lifeEvent),
        });
      }
    }
    return context;
  }, [selectedAgePersonIds, t.agePage.lifeAtYear, t.agePage.recentLife, year, peopleDataVersion]);
  const livingPeopleForAgeFilters = useMemo(() => page === "age"
    ? agePeople.filter(person => getAgePersonState(person, year).category === "alive")
    : [], [page, agePeople, year]);
  const ageRegionCounts = Object.fromEntries(
    ageRegionFilters.map((filter) => [
      filter.id,
      livingPeopleForAgeFilters.filter((person) =>
        (filter.id === "all" || person.region === filter.id) &&
        matchesAgeLineFilter(person, ageLineFilter) &&
        matchesAgeRoleFilter(person, ageRoleFilter)
      ).length,
    ]),
  ) as Record<AgeRegionFilter, number>;
  const ageLineCounts = Object.fromEntries(
    personIndexFilters.map((filter) => [
      filter.id,
      livingPeopleForAgeFilters.filter((person) =>
        (ageRegionFilter === "all" || person.region === ageRegionFilter) &&
        matchesAgeLineFilter(person, filter.id) &&
        matchesAgeRoleFilter(person, ageRoleFilter)
      ).length,
    ]),
  ) as Record<PersonIndexFilter, number>;
  const ageRoleCounts = Object.fromEntries(
    personRoleFilters.map((filter) => [
      filter.id,
      livingPeopleForAgeFilters.filter((person) =>
        (ageRegionFilter === "all" || person.region === ageRegionFilter) &&
        matchesAgeLineFilter(person, ageLineFilter) &&
        matchesAgeRoleFilter(person, filter.id)
      ).length,
    ]),
  ) as Record<PersonRoleFilter, number>;
  const normalizedEvidenceGraphQuery = evidenceGraphQuery.trim().toLowerCase();
  const statusEvidenceGraphClaimIds = useMemo(() => {
    if (!evidenceGraphData) {
      return new Set<string>();
    }

    return new Set(
      evidenceGraphData.claims
        .filter((claim) => claimMatchesGraphStatus(claim, evidenceGraphClaimStatusFilter))
        .map((claim) => claim.id),
    );
  }, [evidenceGraphClaimStatusFilter, evidenceGraphData]);
  const queryEvidenceGraphClaimIds = useMemo(() => {
    if (!evidenceGraphData) {
      return new Set<string>();
    }

    if (!normalizedEvidenceGraphQuery) {
      return new Set(evidenceGraphData.claims.map((claim) => claim.id));
    }

    const matchingIds = new Set<string>();
    evidenceGraphData.claims.forEach((claim) => {
      if (graphTextIncludesQuery(
        [
          claim.id,
          claim.claimType,
          claim.statement,
          claim.statementZh,
          claim.statementEn,
          claim.confidence,
          claim.reviewStatus,
          claim.disputeStatus,
          claim.regionId,
          claim.periodId,
        ],
        normalizedEvidenceGraphQuery,
      )) {
        matchingIds.add(claim.id);
      }
    });
    evidenceGraphData.sources.forEach((source) => {
      if (graphTextIncludesQuery(
        [source.sourceTitle, source.citationShort, source.sourceId, source.locator, source.quote, source.translation, source.sourceRole, source.confidence],
        normalizedEvidenceGraphQuery,
      )) {
        matchingIds.add(source.claimId);
      }
    });
    evidenceGraphData.subjects.forEach((subject) => {
      if (
        subject.subjectTable !== "events" &&
        graphTextIncludesQuery(
          [subject.label, subject.subjectRole, subject.subjectTable, subject.subjectId, subject.entityType, subject.regionId],
          normalizedEvidenceGraphQuery,
        )
      ) {
        matchingIds.add(subject.claimId);
      }
    });
    return matchingIds;
  }, [evidenceGraphData, normalizedEvidenceGraphQuery]);
  const visibleEvidenceGraphClaims = useMemo(() => {
    if (!evidenceGraphData) {
      return [];
    }

    return evidenceGraphData.claims.filter((claim) =>
      statusEvidenceGraphClaimIds.has(claim.id) &&
      queryEvidenceGraphClaimIds.has(claim.id)
    );
  }, [evidenceGraphData, queryEvidenceGraphClaimIds, statusEvidenceGraphClaimIds]);
  const visibleEvidenceGraphClaimIds = useMemo(() => new Set(visibleEvidenceGraphClaims.map((claim) => claim.id)), [visibleEvidenceGraphClaims]);
  const visibleEvidenceGraphSources = useMemo(() => {
    if (!evidenceGraphData) {
      return [];
    }

    return evidenceGraphData.sources.filter((source) => visibleEvidenceGraphClaimIds.has(source.claimId));
  }, [evidenceGraphData, visibleEvidenceGraphClaimIds]);
  const visibleEvidenceGraphSubjects = useMemo(() => {
    if (!evidenceGraphData) {
      return [];
    }

    return evidenceGraphData.subjects.filter((subject) => subject.subjectTable !== "events" && visibleEvidenceGraphClaimIds.has(subject.claimId));
  }, [evidenceGraphData, visibleEvidenceGraphClaimIds]);
  const evidenceGraphStatusCounts = useMemo(() => {
    if (!evidenceGraphData) {
      return { all: 0, reviewed: 0, draft: 0, disputed: 0 } satisfies Record<EvidenceGraphClaimStatusFilter, number>;
    }

    return {
      all: evidenceGraphData.claims.length,
      reviewed: evidenceGraphData.claims.filter((claim) => claimMatchesGraphStatus(claim, "reviewed")).length,
      draft: evidenceGraphData.claims.filter((claim) => claimMatchesGraphStatus(claim, "draft")).length,
      disputed: evidenceGraphData.claims.filter((claim) => claimMatchesGraphStatus(claim, "disputed")).length,
    } satisfies Record<EvidenceGraphClaimStatusFilter, number>;
  }, [evidenceGraphData]);
  const currentYearEvents = matchingEvents
    .filter((event) => isPinnedToYear(event, year))
    .sort(sortEventsByYearThenTitle);
  const evidenceSearchTerm = page === "evidence" ? query.trim() : "";
  const evidenceYearRangeLabel = evidenceYearRange
    ? evidenceYearRange.startYear === evidenceYearRange.endYear
      ? formatHistoricalYear(evidenceYearRange.startYear)
      : `${formatHistoricalYear(evidenceYearRange.startYear)}-${formatHistoricalYear(evidenceYearRange.endYear)}`
    : null;
  const evidenceRegionCounts = Object.fromEntries(
    (["all", ...worldComparisonRegionOrder] as EvidenceRegionFilter[]).map((filter) => [
      filter,
      filter === "all" ? evidenceResults.length : evidenceResults.filter((result) => result.regionId === filter).length,
    ]),
  ) as Record<EvidenceRegionFilter, number>;
  const evidenceDisplayItems = useMemo<EvidenceDisplayItem[]>(() => {
    const items: EvidenceDisplayItem[] = [];
    const eventYearCounts = new Map<string, number>();
    const eventYearHidden = new Map<string, { eventTitle: string; regionId: string | null; timeStart: number | null; hiddenCount: number }>();
    const sourceYearCounts = new Map<string, number>();
    const sourceYearHidden = new Map<string, { sourceId: string | null; sourceTitle: string; timeStart: number | null; hiddenCount: number }>();

    evidenceResults.forEach((result) => {
      const eventTitle = getEvidenceEventTitle(result);
      const canCollapseEvent =
        result.subjectTable !== "events" &&
        Boolean(eventTitle) &&
        result.timeStart !== null;

      if (canCollapseEvent && eventTitle) {
        const key = `${result.regionId ?? "all"}:${result.timeStart}:${eventTitle}`;
        const currentCount = eventYearCounts.get(key) ?? 0;
        eventYearCounts.set(key, currentCount + 1);

        if (currentCount >= 2) {
          const currentHidden = eventYearHidden.get(key);
          eventYearHidden.set(key, {
            eventTitle,
            regionId: result.regionId,
            timeStart: result.timeStart,
            hiddenCount: (currentHidden?.hiddenCount ?? 0) + 1,
          });
          return;
        }
      }

      const sourceTitle = result.sourceTitle?.trim();
      const canCollapse =
        result.subjectTable === "source_passages" &&
        Boolean(sourceTitle) &&
        result.timeStart !== null;

      if (!canCollapse || !sourceTitle) {
        items.push({ kind: "result", result });
        return;
      }

      const key = `${result.sourceId ?? sourceTitle}:${result.timeStart}`;
      const currentCount = sourceYearCounts.get(key) ?? 0;
      sourceYearCounts.set(key, currentCount + 1);

      if (currentCount < 2) {
        items.push({ kind: "result", result });
        return;
      }

      const currentHidden = sourceYearHidden.get(key);
      sourceYearHidden.set(key, {
        sourceId: result.sourceId ?? null,
        sourceTitle,
        timeStart: result.timeStart,
        hiddenCount: (currentHidden?.hiddenCount ?? 0) + 1,
      });
    });

    return items.reduce<EvidenceDisplayItem[]>((displayItems, item) => {
      displayItems.push(item);
      if (item.kind !== "result") {
        return displayItems;
      }

      const eventTitle = getEvidenceEventTitle(item.result);
      if (item.result.subjectTable !== "events" && eventTitle && item.result.timeStart !== null) {
        const key = `${item.result.regionId ?? "all"}:${item.result.timeStart}:${eventTitle}`;
        const shownEventCount = displayItems.filter(
          (displayItem) =>
            displayItem.kind === "result" &&
            displayItem.result.subjectTable !== "events" &&
            getEvidenceEventTitle(displayItem.result) === eventTitle &&
            displayItem.result.timeStart === item.result.timeStart &&
            displayItem.result.regionId === item.result.regionId,
        ).length;
        const hiddenEvent = eventYearHidden.get(key);
        if (shownEventCount === 2 && hiddenEvent) {
          displayItems.push({
            kind: "collapsed-event",
            key,
            eventTitle: hiddenEvent.eventTitle,
            regionId: hiddenEvent.regionId,
            timeStart: hiddenEvent.timeStart,
            hiddenCount: hiddenEvent.hiddenCount,
          });
        }
      }

      const sourceTitle = item.result.sourceTitle?.trim();
      if (item.result.subjectTable !== "source_passages" || !sourceTitle || item.result.timeStart === null) {
        return displayItems;
      }

      const key = `${item.result.sourceId ?? sourceTitle}:${item.result.timeStart}`;
      const shownCount = displayItems.filter(
        (displayItem) =>
          displayItem.kind === "result" &&
          displayItem.result.subjectTable === "source_passages" &&
          (displayItem.result.sourceId ?? displayItem.result.sourceTitle) === (item.result.sourceId ?? item.result.sourceTitle) &&
          displayItem.result.timeStart === item.result.timeStart,
      ).length;
      const hidden = sourceYearHidden.get(key);
      if (shownCount === 2 && hidden) {
        displayItems.push({
          kind: "collapsed-source",
          key,
          sourceId: hidden.sourceId,
          sourceTitle: hidden.sourceTitle,
          timeStart: hidden.timeStart,
          hiddenCount: hidden.hiddenCount,
        });
      }

      return displayItems;
    }, []);
  }, [evidenceResults]);
  const compareCandidateEvents = page !== "compare" ? [] : matchingEvents
    .filter(
      (event) =>
        event.startYear >= compareStartYear &&
        event.startYear <= compareEndYear &&
        (!eventCompareScopeLocked || event.region === activeScopeRegion) &&
        getEventCompareType(event) === eventCompareType &&
        shouldShowComparableEvent(event, eventDensity) &&
        eventMatchesCompareQuery(event, normalizedCompareQuery),
    )
    .sort(
      (left, right) =>
        Math.abs(left.startYear - year) - Math.abs(right.startYear - year) ||
        worldComparisonRegionOrder.indexOf(left.region) - worldComparisonRegionOrder.indexOf(right.region) ||
        sortEventsByYearThenTitle(left, right),
    );
  const compareCandidateCounts = Object.fromEntries(
    (page === "compare" ? eventCompareTypes : []).map((type) => [
      type.id,
      matchingEvents.filter(
        (event) =>
          event.startYear >= compareStartYear &&
          event.startYear <= compareEndYear &&
          (!eventCompareScopeLocked || event.region === activeScopeRegion) &&
          getEventCompareType(event) === type.id &&
          shouldShowComparableEvent(event, eventDensity) &&
          eventMatchesCompareQuery(event, normalizedCompareQuery),
      ).length,
    ]),
  ) as Record<EventCompareType, number>;
  const selectedCompareEvents = selectedCompareEventIds
    .map((eventId) => events.find((event) => event.id === eventId))
    .filter((event): event is HistoricalEvent => Boolean(event))
    .filter((event) => getEventCompareType(event) === eventCompareType && shouldShowComparableEvent(event, eventDensity))
    .slice(0, 3);
  const displayedCompareEvents = selectedCompareEvents;
  const selectedPersonIsInEvent = selectedPerson ? selectedEventPersonIds.includes(selectedPerson.id) : false;

  useEffect(() => {
    if (!indexLocale) return;
    let cancelled = false;

    setPeopleDataStatus("loading");
    fetch(`/api/frontend-people-index?locale=${indexLocale}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`People index API failed: ${response.status}`);
        }

        return response.json() as Promise<FrontendPeopleIndexDb>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        applyPeopleIndexData(data);
        setPeopleDataVersion((version) => version + 1);
        setPeopleDataStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        applyPeopleIndexData(emptyPeopleIndexDb);
        setPeopleDataVersion((version) => version + 1);
        setPeopleDataStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [indexLocale]);

  useEffect(() => {
    if (!needsIndex || mapPlaying || romePlaying) return;
    if (!selectedPersonId) {
      setSelectedPersonFullEvents(null);
      return;
    }

    let cancelled = false;
    setSelectedPersonFullEvents(null);
    fetch(`/api/frontend-people/${encodeURIComponent(selectedPersonId)}?locale=${locale}`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Person detail API failed: ${response.status}`);
        }
        return response.json() as Promise<FrontendPersonDetailDb>;
      })
      .then((data) => {
        if (!cancelled) {
          setSelectedPersonFullEvents({
            personId: selectedPersonId,
            events: (data.personEvents ?? []).map(normalizeHistoricalEvent),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSelectedPersonFullEvents({ personId: selectedPersonId, events: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [needsIndex, locale, selectedPersonId, mapPlaying, romePlaying]);

  useEffect(() => {
    let cancelled = false;
    if (!needsSources || sourceDataLocaleRef.current === locale) return;

    setSourceDataStatus("loading");
    fetch(`/api/frontend-source-summary?locale=${locale}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Source summary API failed: ${response.status}`);
        }

        return response.json() as Promise<FrontendSourcesDb>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        applySourcesData(data);
        sourceDataLocaleRef.current = locale;
        setSourceDataVersion((version) => version + 1);
        setSourceDataStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        applySourcesData(emptySourcesDb);
        sourceDataLocaleRef.current = null;
        setSourceDataVersion((version) => version + 1);
        setSourceDataStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [locale, needsSources]);

  useEffect(() => {
    const shouldLoadPersonMentions =
      Boolean(selectedPersonId) &&
      (page === "people" || page === "person-detail" || page === "place-detail" || page === "china" || page === "event-detail");
    if (!shouldLoadPersonMentions || !selectedPersonId || mapPlaying) {
      return;
    }

    const cacheKey = `${locale}:person:${selectedPersonId}`;
    if (sourceMentionSubjectCacheRef.current.has(cacheKey)) {
      return;
    }

    let cancelled = false;
    fetch(`/api/source-mentions/person/${encodeURIComponent(selectedPersonId)}?locale=${locale}&limit=80`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Person source mentions API failed: ${response.status}`);
        }

        return response.json() as Promise<FrontendSourceMentionsDb>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        applySourceMentionsData(data);
        sourceMentionSubjectCacheRef.current.add(cacheKey);
        setSourceDataVersion((version) => version + 1);
      })
      .catch(() => {
        if (!cancelled) {
          sourceMentionSubjectCacheRef.current.add(cacheKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [locale, page, selectedPersonId, mapPlaying]);

  useEffect(() => {
    let cancelled = false;

    setRegionsDataStatus("loading");
    fetch("/api/frontend-regions")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Regions API failed: ${response.status}`);
        }

        return response.json() as Promise<FrontendRegionsDb>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        applyRegionsData(data);
        setRegionsDataVersion((version) => version + 1);
        setRegionsDataStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        applyRegionsData({ regions: emptyRegions });
        setRegionsDataVersion((version) => version + 1);
        setRegionsDataStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!indexLocale) return;
    let cancelled = false;

    setEventImportanceStatus("loading");
    fetch("/api/frontend-event-importance")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Event importance API failed: ${response.status}`);
        }

        return response.json() as Promise<EventImportanceDataset>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        applyEventImportanceData(data);
        setEventImportanceVersion((version) => version + 1);
        setEventImportanceStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        applyEventImportanceData({
          model: "event-importance",
          defaultImportance: "medium",
          records: [],
        });
        setEventImportanceVersion((version) => version + 1);
        setEventImportanceStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [Boolean(indexLocale)]);

  useEffect(() => {
    let cancelled = false;

    setOverviewDataStatus("loading");
    fetch("/api/frontend-period-overview")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Period overview API failed: ${response.status}`);
        }

        return response.json() as Promise<FrontendPeriodOverviewDb>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        applyPeriodOverviewData(data);
        setOverviewDataVersion((version) => version + 1);
        setOverviewDataStatus("ready");
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }

        console.error("Period overview API failed", error);
        applyPeriodOverviewData({
          schemaVersion: 2,
          model: "period-overview",
          range: [-900, 1912],
          overviewYearMin: -900,
          overviewYearMax: 1912,
          periods: [],
          regionTimelines: [],
          globalAnchors: [],
        });
        setOverviewDataVersion((version) => version + 1);
        setOverviewDataStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!indexLocale) return;
    let cancelled = false;

    setEventsStatus("loading");
    fetch(`/api/frontend-events?locale=${indexLocale}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Events API failed: ${response.status}`);
        }

        return response.json() as Promise<{ events: HistoricalEvent[] }>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        setEvents((data.events ?? []).map(normalizeHistoricalEvent));
        setEventsStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setEvents([]);
        setEventsStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [indexLocale]);

  useEffect(() => {
    if (!needsChinaBlocks || chinaMapStatus === "ready") return;
    let cancelled = false;

    setChinaMapStatus("loading");
    fetch("/api/frontend-china-map")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`China map API failed: ${response.status}`);
        }

        return response.json() as Promise<ChinaMapLayer>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        setRuntimeChinaMap(data);
        setChinaMapStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setRuntimeChinaMap(emptyChinaMap);
        setChinaMapStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [needsChinaBlocks, chinaMapStatus === "ready"]);

  useEffect(() => {
    if (!needsPhysical || chinaPhysicalStatus === "ready") return;
    let cancelled = false;

    setChinaPhysicalStatus("loading");
    fetch("/api/frontend-china-physical")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`China physical API failed: ${response.status}`);
        }

        return response.json() as Promise<NaturalEarthPhysical>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        setRuntimeNaturalEarthChinaPhysical(data);
        setChinaPhysicalStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setRuntimeNaturalEarthChinaPhysical(emptyNaturalEarthChinaPhysical);
        setChinaPhysicalStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [needsPhysical, chinaPhysicalStatus === "ready"]);

  useEffect(() => {
    if (page !== "coverage") return;
    let cancelled = false;
    const coveragePeriod = coveragePeriods.find((period) => period.id === coveragePeriodId) ?? coveragePeriods[0];

    setCoverageDataStatus("loading");
    setCoverageGapFilter("all");
    fetch(coveragePeriod.endpoint)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Coverage API failed: ${response.status}`);
        }

        return response.json() as Promise<FrontendCoverageDb>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        setCoverageData(data);
        setCoverageDataStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setCoverageData(null);
        setCoverageDataStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [page, coveragePeriodId]);

  useEffect(() => {
    if (page !== "map-debug") return;
    let cancelled = false;

    setMapDebugDataStatus("loading");
    fetch(`/api/frontend-map-geometry-debug?dataset=china-power-zone-map-310-589&limit=180&year=${mapDebugYear}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Map geometry debug API failed: ${response.status}`);
        }

        return response.json() as Promise<FrontendMapGeometryDebugDb>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        setMapDebugData(data);
        setMapDebugDataStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setMapDebugData(null);
        setMapDebugDataStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [page, mapDebugYear]);

  useEffect(() => {
    if (page !== "ai-history") return;
    let cancelled = false;

    setAiHistoryStatus("loading");
    fetch("/api/ai-answers?limit=80")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`AI answers API failed: ${response.status}`);
        }

        return response.json() as Promise<AiAnswerHistoryResult>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }

        setAiHistory(data);
        setAiHistoryStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setAiHistory(null);
        setAiHistoryStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  useEffect(() => {
    if (page !== "rag-eval") return;
    let cancelled = false;

    setRagEvalStatus("loading");
    fetch("/api/rag-eval/runs?set=sample-190-310-v1&limit=8")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`RAG eval runs API failed: ${response.status}`);
        }
        return response.json() as Promise<{ runs: RagEvalRunSummary[] }>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }
        setRagEvalRuns(data.runs);
        if (!data.runs.length) setRagEvalStatus("ready");
        setSelectedRagEvalRunId((current) => current ?? data.runs[0]?.id ?? null);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setRagEvalRuns([]);
        setRagEvalDetail(null);
        setRagEvalStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  useEffect(() => {
    if (page !== "rag-eval") return;
    if (!selectedRagEvalRunId) {
      return;
    }

    let cancelled = false;
    setRagEvalStatus("loading");
    fetch(`/api/rag-eval/runs/${encodeURIComponent(selectedRagEvalRunId)}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`RAG eval detail API failed: ${response.status}`);
        }
        return response.json() as Promise<RagEvalRunDetail>;
      })
      .then((data) => {
        if (cancelled) {
          return;
        }
        setRagEvalDetail(data);
        setRagEvalStatus("ready");
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setRagEvalDetail(null);
        setRagEvalStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [page, selectedRagEvalRunId]);

  useEffect(() => {
    if (!needsChinaBlocks || loadedChinaDataset) return;
    const request = new AbortController();
    setFailedChinaDataset(null);
    // Start both requests together. A block is usable only once its rules are available.
    const blocks = fetch(`/api/frontend-china-control?year=${chinaDatasetYear}`, { signal: request.signal })
      .then(response => {
        if (!response.ok) throw new Error(`China control API failed: ${response.status}`);
        return response.json() as Promise<FrontendChinaControlDb>;
      });
    Promise.all([blocks, import("./reader/chinaMapRuntime")])
      .then(([data, atlas]) => {
        if (!request.signal.aborted) {
          setChinaDatasets(previous => ({ ...previous, [chinaDatasetYear]: { data, atlas } }));
        }
      })
      .catch(() => {
        if (!request.signal.aborted) setFailedChinaDataset(chinaDatasetYear);
      });

    return () => request.abort();
  }, [needsChinaBlocks, chinaDatasetYear, loadedChinaDataset]);

  useEffect(() => {
    if (page !== "evidence") {
      return;
    }

    if (!evidenceSearchTerm && evidenceSourceWorkFilter === "all" && !evidenceYearRange) {
      setEvidenceResults([]);
      setEvidenceStatus("idle");
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({ limit: "36" });
    if (evidenceSearchTerm) {
      params.set("q", evidenceSearchTerm);
    }
    if (evidenceRegionFilter !== "all") {
      params.set("region", evidenceRegionFilter);
    }
    if (evidenceSourceWorkFilter !== "all") {
      params.set("sourceWork", evidenceSourceWorkFilter);
    }
    if (evidenceYearRange) {
      params.set("startYear", String(evidenceYearRange.startYear));
      params.set("endYear", String(evidenceYearRange.endYear));
    }

    setEvidenceStatus("loading");
    fetch(`/api/search-documents?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Evidence search failed: ${response.status}`);
        }
        return response.json() as Promise<{ results: EvidenceSearchResult[] }>;
      })
      .then((payload) => {
        setEvidenceResults(payload.results ?? []);
        setEvidenceStatus("ready");
      })
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        setEvidenceResults([]);
        setEvidenceStatus("error");
      });

    return () => {
      controller.abort();
    };
  }, [evidenceRegionFilter, evidenceSearchTerm, evidenceSourceWorkFilter, evidenceYearRange, page]);

  useEffect(() => {
    setSourceLibraryPage(1);
  }, [selectedSourceLibraryId, sourceLibraryQuery]);

  useEffect(() => {
    if (page !== "source-library") {
      return;
    }
    sourceLibraryReaderRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [page, sourceLibraryPage]);

  useEffect(() => {
    if (page !== "source-library") {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({ limit: "180" });
    if (sourceLibraryWorkFilter !== "all") {
      params.set("work", sourceLibraryWorkFilter);
    }
    if (sourceLibraryQuery.trim()) {
      params.set("q", sourceLibraryQuery.trim());
    }

    setSourceLibraryStatus("loading");
    fetch(`/api/source-library/sources?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Source library API failed: ${response.status}`);
        }
        return response.json() as Promise<SourceLibraryListResult>;
      })
      .then((payload) => {
        const sources = payload.sources ?? [];
        setSourceLibrarySources(sources);
        setSelectedSourceLibraryId((current) => current && sources.some((source) => source.id === current) ? current : sources[0]?.id ?? null);
        setSourceLibraryStatus("ready");
      })
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        setSourceLibrarySources([]);
        setSelectedSourceLibraryId(null);
        setSourceLibraryStatus("error");
      });

    return () => {
      controller.abort();
    };
  }, [page, sourceLibraryQuery, sourceLibraryWorkFilter]);

  useEffect(() => {
    if (page !== "source-library" || !selectedSourceLibraryId) {
      setSourceLibraryDetail(null);
      setSourceLibraryDetailStatus("idle");
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (sourceLibraryQuery.trim()) {
      params.set("q", sourceLibraryQuery.trim());
    }

    setSourceLibraryDetailStatus("loading");
    fetch(`/api/source-library/sources/${encodeURIComponent(selectedSourceLibraryId)}?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Source detail API failed: ${response.status}`);
        }
        return response.json() as Promise<SourceLibraryDetailResult>;
      })
      .then((payload) => {
        setSourceLibraryDetail(payload);
        setSourceLibraryPage((current) => {
          const totalPages = Math.max(1, Math.ceil((payload.passages?.length ?? 0) / sourceLibraryPassagesPerPage));
          return Math.min(Math.max(current, 1), totalPages);
        });
        setSourceLibraryDetailStatus("ready");
      })
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        setSourceLibraryDetail(null);
        setSourceLibraryDetailStatus("error");
      });

    return () => {
      controller.abort();
    };
  }, [page, selectedSourceLibraryId, sourceLibraryQuery]);

  useEffect(() => {
    if (page !== "evidence-graph" || !evidenceGraphTarget.id) {
      return;
    }

    const controller = new AbortController();
    setEvidenceGraphStatus("loading");
    fetch(`/api/evidence-graph/${evidenceGraphTarget.type}/${encodeURIComponent(evidenceGraphTarget.id)}?locale=${locale}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Evidence graph API failed: ${response.status}`);
        }
        return response.json() as Promise<EvidenceGraphEvent>;
      })
      .then((payload) => {
        setEvidenceGraphData(payload);
        setEvidenceGraphStatus("ready");
      })
      .catch((error) => {
        if (error.name === "AbortError") {
          return;
        }
        setEvidenceGraphData(null);
        setEvidenceGraphStatus("error");
      });

    return () => {
      controller.abort();
    };
  }, [evidenceGraphTarget, locale, page]);

  useEffect(() => {
    if (page === "person-detail" && !selectedPersonId && peopleDataStatus === "ready") {
      const recommended = getRecommendedPersonDetailId();
      if (recommended) setSelectedPersonId(recommended);
    }
    if (page === "person-detail" && selectedPersonIndexItem) {
      syncPersonDetailContext(selectedPersonIndexItem);
    }
  }, [page, peopleDataVersion, peopleDataStatus, selectedPersonId, selectedPersonIndexItem?.id]);

  useEffect(() => {
    if (page === "person-detail") {
      return;
    }

    setSelectedPersonId((current) =>
      current && selectedEventPersonIds.includes(current) ? current : (selectedEventPersonIds[0] ?? null),
    );
  }, [page, selectedEvent.id, selectedEventPersonIds.join("|")]);

  useEffect(() => {
    if (page !== "people") {
      return;
    }

    if (!visiblePersonIndex.length) {
      setSelectedPersonId(null);
      return;
    }

    if (!selectedPersonId || !visiblePersonIndex.some((person) => person.id === selectedPersonId)) {
      setSelectedPersonId(visiblePersonIndex[0].id);
    }
  }, [page, selectedPersonId, visiblePersonIndex]);

  useEffect(() => {
    setEventDetailTab("overview");
  }, [selectedEvent.id]);

  useEffect(() => {
    window.localStorage.setItem("chronoatlas-presentation-mode", presentationMode);
    setIsBlockIndexOpen(presentationMode === "collector");
  }, [presentationMode]);

  useEffect(() => {
    if (page === "china" || page === "place-detail") return;
    const nextUrl = new URL(window.location.href);
    const leavingPlace = nextUrl.searchParams.get("page") === "place-detail";
    let leavingJourney = false;
    if (leavingPlace) {
      for (const key of ["page", "year", "block", "fromMap"]) nextUrl.searchParams.delete(key);
    }
    if (page === "person-detail" && selectedPersonId) {
      nextUrl.searchParams.set("page", "person-detail");
      nextUrl.searchParams.set("person", selectedPersonId);
    } else if (page === "governance") {
      nextUrl.searchParams.set("page", "governance");
      nextUrl.searchParams.delete("person");
    } else if (nextUrl.searchParams.get("page") === "china") {
      leavingJourney = nextUrl.searchParams.has("journey");
      for (const key of ["page", "year", "block", "mapView", "mapMode", "read", "people", "faction", "colorBy", "province", "journey", "stop", "side"]) nextUrl.searchParams.delete(key);
    } else if (["person-detail", "governance"].includes(nextUrl.searchParams.get("page") ?? "")) {
      nextUrl.searchParams.delete("page");
      nextUrl.searchParams.delete("person");
    } else if (!leavingPlace) {
      return;
    }
    if (nextUrl.href !== window.location.href) {
      if (leavingPlace) window.history.pushState({ atlasPage: page, previousPlace: true }, "", nextUrl);
      else if (leavingJourney) window.history.pushState({ atlasPage: page, overview: allPeriodsOpen }, "", nextUrl);
      else window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [page, selectedPersonId]);

  useEffect(() => {
    if (page !== "place-detail" && (page !== "china" || (chinaMapMode !== "political" && chinaMapMode !== "commandery"))) {
      return;
    }

    if (chinaControlDbStatus !== "ready") return;
    if (choosingPlace && eventsStatus !== "loading") {
      const recommended = getRecommendedPlaceDetailBlockId();
      if (recommended) setSelectedChinaBlockId(recommended);
    }
    if (!selectedChinaBlockId) {
      lastSelectedMapFeature.current = null;
      return;
    }
    const block = chinaBlockById.get(selectedChinaBlockId);
    if (block) {
      if (pendingReadingFocus.current === selectedReadingStep) {
        setChinaMapView(view => focusedReadingView(view, cmdProject(...block.center)));
        pendingReadingFocus.current = null;
      }
      lastSelectedMapFeature.current = { id: block.id, canonicalId: block.canonicalBlockId ?? block.id };
      return;
    }
    const previous = lastSelectedMapFeature.current;
    const canonicalId = previous?.id === selectedChinaBlockId ? previous.canonicalId : selectedChinaBlockId;
    const counterpart = chinaBlocks.find(item => (item.canonicalBlockId ?? item.id) === canonicalId);
    restoringMap.current = true;
    restoreChinaBlockId(counterpart?.id ?? null);
    setReadingOrigin(null);
  }, [chinaBlocks, chinaBlockById, chinaControlDbStatus, chinaMapMode, choosingPlace, eventsStatus, page, selectedChinaBlockId, selectedReadingStep, year]);

  function visitReadingStep(step: PublishedStep) {
    if (step.year !== year) requestedReadingStop.current = stepKey(step);
    if (step.year < yearMin || step.year > yearMax) syncDetailPeriodToRegion("china", step.year);
    else setYear(step.year);
    focusReadingBlock(step);
  }

  function focusReadingBlock(step: Pick<ReaderMapLink, "featureId" | "year">) {
    setSelectedChinaBlockId(step.featureId);
    setChinaMapMode("political");
    setChinaMapColorMode("faction");
    setChinaMapFaction("");
    setChinaMapProvince("");
    setHoveredChinaBlockId(null);
    setMapPlaceQuery("");
    const stepId = stepKey(step);
    const currentBlock = selectedReadingStep === stepId && chinaMapMode === "political" ? chinaBlockById.get(step.featureId) : null;
    if (currentBlock) {
      setChinaMapView(view => focusedReadingView(view, cmdProject(...currentBlock.center)));
    } else {
      // A jump from the Jin base map loads Han-era geometry before centering this block.
      pendingReadingFocus.current = stepId;
    }
  }

  function syncDetailPeriodToRegion(region: Region, entryYear = year) {
    const timelineId = getOverviewTimelineIdFromDetailRegion(region);
    const timeline = getOverviewRegionTimeline(timelineId);
    const era = getOverviewTimelineEra(timeline, entryYear);

    if (!timeline || !era) {
      return null;
    }

    const detailStartYear = Math.max(era.startYear, overviewYearMin);
    const detailEndYear = Math.min(era.endYear, overviewYearMax);
    const boundedEntryYear = Math.min(detailEndYear, Math.max(detailStartYear, entryYear));
    const detailRegionId = getDetailRegionIdFromTimeline(timeline.id);

    setDetailPeriodContext({
      title: era.title,
      summary: era.summary ?? timeline.label,
      startYear: detailStartYear,
      endYear: detailEndYear,
      timelineId: timeline.id,
      regionId: detailRegionId,
      regionLabel: timeline.label,
      color: era.color,
    });
    setOverviewTimelineId(timeline.id);
    setOverviewYear(boundedEntryYear);
    setYear(boundedEntryYear);
    setEventCompareStartYear(detailStartYear);
    setEventCompareEndYear(detailEndYear);

    return { detailEndYear, detailStartYear, regionId: detailRegionId };
  }

  function previewRegion(region: Region) {
    syncDetailPeriodToRegion(getPrimaryDetailRegion(region));
    setSelectedRegion(region);
    setSummaryRegion(region);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    if (region !== "rome") {
      setSelectedRomanProvinceId(null);
    }
    const firstEvent = visibleEvents.find((event) => event.region === region);
    if (firstEvent) {
      setSelectedId(firstEvent.id);
    }
  }

  function selectRegion(region: Region) {
    if (region === "sasanian-persia") {
      syncDetailPeriodToRegion("rome");
      setPage("rome");
      setSelectedRegion("rome");
      setSummaryRegion(null);
      setHoveredRegion(null);
      setSelectedChinaBlockId(null);
      setHoveredChinaBlockId(null);
      setSelectedRomanProvinceId(null);
      const firstSasanianEvent = visibleEvents.find((event) => event.region === "sasanian-persia");
      const firstRomanEvent = visibleEvents.find((event) => event.region === "rome");
      if (firstSasanianEvent ?? firstRomanEvent) {
        setSelectedId((firstSasanianEvent ?? firstRomanEvent)!.id);
      }
      return;
    }

    if (region === "china") {
      syncDetailPeriodToRegion("china");
      setPage("china");
      setChinaMapMode("political");
      setSelectedRegion("china");
      setSummaryRegion(null);
      setHoveredRegion(null);
      setSelectedChinaBlockId(null);
      setHoveredChinaBlockId(null);
      setSelectedRomanProvinceId(null);
      const firstChinaEvent = visibleEvents.find((event) => event.region === "china");
      if (firstChinaEvent) {
        setSelectedId(firstChinaEvent.id);
      }
      return;
    }

    if (region === "rome") {
      syncDetailPeriodToRegion("rome");
      setPage("rome");
      setSelectedRegion("rome");
      setSummaryRegion(null);
      setHoveredRegion(null);
      setSelectedChinaBlockId(null);
      setHoveredChinaBlockId(null);
      const firstRomanEvent = visibleEvents.find((event) => event.region === "rome");
      if (firstRomanEvent) {
        setSelectedId(firstRomanEvent.id);
      }
      return;
    }

    setSelectedRegion(region);
    setSummaryRegion(region);
    setSelectedRomanProvinceId(null);
    const firstEvent = visibleEvents.find((event) => event.region === region);
    if (firstEvent) {
      setSelectedId(firstEvent.id);
    }
  }

  function returnToWorld() {
    setPage("world");
    setSelectedRegion("china");
    setSummaryRegion("china");
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function returnToPreviousPage() {
    if (!previousPage || previousPage === page) {
      return;
    }

    if (page === "place-detail" && previousPage === window.history.state?.placePrevious) {
      window.history.back();
      return;
    }
    if (previousPage === "place-detail" && window.history.state?.previousPlace) {
      window.history.back();
      return;
    }
    if (previousPage === "china" && mapLocationRef.current) {
      setDetailPeriodContext(mapPeriod.current);
      restoreMapLocation(mapLocationRef.current);
    } else if (previousPage === "place-detail" && lastPlaceDetail.current) {
      const location = lastPlaceDetail.current;
      setDetailPeriodContext(location.period);
      setYear(location.year);
      restoreChinaBlockId(location.block);
    }
    setPage(previousPage);
  }

  const navYear = page === "home" ? (allPeriodsOpen ? overviewYear : focusEntryYear) : year;

  function openHome(showOverview: boolean) {
    if (showOverview) {
      const keepOtherPeriod = page === "home" && !allPeriodsOpen && (overviewYear < focusRange.start || overviewYear > focusRange.end);
      if (!keepOtherPeriod) setOverviewYear(Math.max(overviewYearMin, Math.min(overviewYearMax, navYear)));
      if (page === "china" || page === "rome") setOverviewTimelineId(page);
    } else if (navYear >= focusRange.start && navYear <= focusRange.end) {
      setFocusEntryYear(navYear);
    }
    setAllPeriodsOpen(showOverview);
    setPage("home");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
    window.scrollTo(0, 0);
  }

  function openRegionFromNav(region: FocusRegion) {
    setJourney(null);
    if (!hasOverviewMap(region, navYear)) {
      openHome(true);
      setOverviewTimelineId(region);
      return;
    }
    if (region === "rome" || (!allPeriodsOpen && navYear >= focusRange.start && navYear <= focusRange.end)) {
      enterFocusMap(region, navYear);
      return;
    }
    if (!syncDetailPeriodToRegion("china", navYear)) return;
    setChinaSliderPeriodId(null);
    setSelectedChinaBlockId(null);
    openChinaMapForPlace();
    window.scrollTo(0, 0);
  }

  function enterFocusReading(link: ReaderMapLink) {
    enterFocusMap("china", link.year);
    focusReadingBlock(link);
    if (link.openingEventId) {
      setReadingOrigin({ block: link.featureId, year: link.year, trail: [
        { kind: "place", id: link.placeId }, { kind: "event", id: link.openingEventId },
      ] });
    }
  }

  function enterFocusMap(region: FocusRegion, entryYear: number) {
    window.scrollTo(0, 0);
    setFocusEntryYear(entryYear);
    setYear(entryYear);
    setOverviewYear(entryYear);
    setOverviewTimelineId(region);
    setDetailPeriodContext({
      title: region === "china" ? "汉末三国至西晋初年" : "塞维鲁王朝与三世纪危机",
      summary: "", startYear: focusRange.start, endYear: focusRange.end,
      timelineId: region, regionId: region, regionLabel: region === "china" ? "中国" : "罗马",
      color: region === "china" ? "#b45235" : "#705fa3",
    });
    setEventCompareStartYear(focusRange.start);
    setEventCompareEndYear(focusRange.end);
    setSelectedChinaBlockId(null);
    if (region === "china") {
      openChinaMapForPlace();
    } else {
      setSelectedRegion("rome");
      setSummaryRegion(null);
      setHoveredRegion(null);
      setHoveredChinaBlockId(null);
      setSelectedRomanProvinceId(null);
      setPage("rome");
    }
  }

  function enterOverviewEra(timeline: OverviewRegionTimeline | null, era: OverviewRegionTimelineEra | null, entryYear = overviewYear) {
    if (!timeline || !era) {
      enterOverviewPeriod(activeOverviewPeriod, entryYear);
      return;
    }

    const detailStartYear = Math.max(era.startYear, overviewYearMin);
    const detailEndYear = Math.min(era.endYear, overviewYearMax);
    const boundedEntryYear = Math.min(detailEndYear, Math.max(detailStartYear, entryYear));
    const regionId = getDetailRegionIdFromTimeline(timeline.id);

    setDetailPeriodContext({
      title: era.title,
      summary: era.summary ?? timeline.label,
      startYear: detailStartYear,
      endYear: detailEndYear,
      timelineId: timeline.id,
      regionId,
      regionLabel: timeline.label,
      color: era.color,
    });
    setOverviewYear(boundedEntryYear);
    setYear(boundedEntryYear);
    setEventCompareStartYear(detailStartYear);
    setEventCompareEndYear(detailEndYear);
    setPage("world");
    setSelectedRegion(regionId);
    setSummaryRegion(regionId);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function enterOverviewPeriod(period: OverviewPeriod, entryYear = period.detailEntryYear ?? getPeriodMidpoint(period)) {
    setOverviewYear(Math.min(overviewYearMax, Math.max(overviewYearMin, entryYear)));
    if (period.status !== "complete") {
      return;
    }

    const detailStartYear = Math.max(period.startYear, overviewYearMin);
    const detailEndYear = Math.min(period.endYear, overviewYearMax);
    const boundedEntryYear = Math.min(detailEndYear, Math.max(detailStartYear, entryYear));

    setDetailPeriodContext({
      title: period.title,
      summary: period.summary,
      startYear: detailStartYear,
      endYear: detailEndYear,
      timelineId: "global",
      regionId: "china",
      regionLabel: "中国",
      color: period.color,
    });
    setYear(boundedEntryYear);
    setEventCompareStartYear(detailStartYear);
    setEventCompareEndYear(detailEndYear);
    setPage("world");
    setSelectedRegion("china");
    setSummaryRegion("china");
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function focusOverviewTimelineEra(era: OverviewRegionTimelineEra) {
    const entryYear = era.detailEntryYear ?? getOverviewEraMidpoint(era);
    setOverviewYear(Math.min(overviewYearMax, Math.max(overviewYearMin, entryYear)));
  }

  function openPlaceIndex() {
    setPage("places");
    setQuery("");
    setPlaceScopeFilter("all");
    setPlaceAreaFilter("all");
    setPlaceLevelFilter("all");
    setPlaceControllerFilter("all");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openChinaMapForPlace(blockId?: string) {
    if (blockId) {
      setSelectedChinaBlockId(blockId);
    }
    setSelectedRegion("china");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
    setChinaMapMode("political");
    setPage("china");
  }

  function openPeopleIndex() {
    setPage("people");
    setQuery("");
    setPersonPeriodScopeLocked(true);
    setSelectedRegion("china");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
    setSelectedPersonId((current) => current ?? "cao-cao");
  }

  function getPersonDetailEntryYear(person: PersonIndexItem) {
    const firstSubstantiveLifeYear = chinaPersonLifeEvents
      .filter(
        (lifeEvent) =>
          lifeEvent.personId === person.id &&
          Number.isInteger(lifeEvent.year) &&
          !["birth", "death", "later-tradition"].includes(lifeEvent.type),
      )
      .sort((left, right) => (left.year ?? Number.MAX_SAFE_INTEGER) - (right.year ?? Number.MAX_SAFE_INTEGER))[0]?.year;
    const relevantStartYear = person.activityStartYear ?? firstSubstantiveLifeYear ?? person.birthYear;
    const relevantEndYear = person.activityEndYear ?? person.deathYear ?? relevantStartYear;

    if (
      typeof relevantStartYear === "number" &&
      typeof relevantEndYear === "number" &&
      year >= relevantStartYear &&
      year <= relevantEndYear
    ) {
      return year;
    }

    return relevantStartYear ?? person.deathYear ?? year;
  }

  function syncPersonDetailContext(person: PersonIndexItem) {
    if (person.region === "all" || person.region === "india") {
      setPersonPeriodScopeLocked(false);
      return;
    }

    const entryYear = getPersonDetailEntryYear(person);
    const detailRegion = getPrimaryDetailRegion(person.region);
    const personMatchesCurrentPeriod =
      detailPeriodContext.regionId === detailRegion &&
      personOverlapsRange(person, yearMin, yearMax);

    if (personMatchesCurrentPeriod) {
      setYear(Math.min(yearMax, Math.max(yearMin, entryYear)));
    } else if (!syncDetailPeriodToRegion(person.region, entryYear)) {
      setPersonPeriodScopeLocked(false);
      return;
    }

    setSelectedRegion(detailRegion);
    setPersonPeriodScopeLocked(true);
  }

  function getRecommendedPersonDetailId() {
    if (selectedPersonId && personIndexItems.some((person) => person.id === selectedPersonId)) {
      return selectedPersonId;
    }

    return (
      personIndexItems.find((person) => person.id === "cao-cao")?.id ??
      selectedEventPersonIds.find((personId) => personIndexItems.some((person) => person.id === personId)) ??
      recommendedPersonDetailPeople[0]?.id ??
      visiblePersonIndex[0]?.id ??
      personIndexItems[0]?.id ??
      null
    );
  }

  function openPersonDetailPanel(personId?: string) {
    const targetPersonId = personId ? resolvePersonIndexId(personId) : getRecommendedPersonDetailId();
    const indexPerson = targetPersonId ? personIndexItems.find((person) => person.id === targetPersonId) : null;

    if (indexPerson?.source === "age-supplement") {
      setSelectedPersonId(indexPerson.id);
      setAgeRegionFilter(indexPerson.region);
      setQuery(indexPerson.name);
      setPage("age");
      return;
    }

    if (indexPerson) {
      setSelectedPersonId(indexPerson.id);
      syncPersonDetailContext(indexPerson);
    } else {
      setPersonPeriodScopeLocked(true);
    }
    setPage("person-detail");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openEventIndex() {
    setQuery("");
    setPage("events");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }
  function getRecommendedPlaceDetailBlockId() {
    if (!isChinaPlaceLayerAvailableForPeriod) {
      return null;
    }

    if (selectedChinaBlockId && chinaBlockById.has(selectedChinaBlockId)) {
      return selectedChinaBlockId;
    }

    const selectedEventBlockId = selectedEvent.mapFeatureIds?.find((featureId) => chinaBlockById.has(featureId));
    if (selectedEventBlockId) {
      return selectedEventBlockId;
    }

    return placeDetailSearchResults[0]?.block?.id ?? localPlaceIndexItems[0]?.block?.id ?? chinaBlocks[0]?.id ?? null;
  }

  function openPlaceDetailPanel(blockId?: string) {
    const targetBlockId = blockId ?? getRecommendedPlaceDetailBlockId();

    if (!blockId) {
      setQuery("");
      setPlaceLevelFilter("all");
      setPlaceControllerFilter("all");
    }

    openChinaPlaceDetail(targetBlockId);
  }

  function openChinaPlaceDetail(blockId?: string | null) {
    const targetBlockId = isChinaPlaceLayerAvailableForPeriod
      ? (blockId === undefined ? selectedChinaBlockId ?? chinaBlocks[0]?.id ?? null : blockId)
      : null;
    if (page !== "place-detail") {
      placeMapOrigin.current = page === "china" ? mapLocationRef.current : null;
      window.history.replaceState({ ...window.history.state, atlasPage: page }, "");
      window.history.pushState(
        { placePrevious: page, placePeriod: detailPeriodContext },
        "",
        chinaPlaceUrl({ year, block: targetBlockId, fromMap: placeMapOrigin.current }),
      );
    }

    setSelectedChinaBlockId(targetBlockId);
    setHoveredChinaBlockId(null);
    setSelectedRegion("china");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedRomanProvinceId(null);
    setChinaMapMode("political");
    setPage("place-detail");
  }

  function returnToChinaMapFromPlace() {
    setChinaMapMode("political");
    if (placeMapOrigin.current) {
      if (window.history.state?.placePrevious === "china") {
        window.history.back();
        return;
      }
      setDetailPeriodContext(mapPeriod.current);
      restoreMapLocation(placeMapOrigin.current);
      restoringMap.current = true;
    } else if (selectedPlaceBlock) {
      restoreChinaBlockId(selectedPlaceBlock.id);
    }
    setPage("china");
  }

  function openLearningGuide() {
    setPage("learning");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openAgeComparison() {
    setPage("age");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openEvidencePanel(options: { resetSearch?: boolean } = {}) {
    if (options.resetSearch) {
      setQuery("");
      setEvidenceRegionFilter(detailPeriodContext.regionId as EvidenceRegionFilter);
      setEvidenceSourceWorkFilter("all");
      setEvidenceYearRange({ startYear: year, endYear: year });
    }
    setPage("evidence");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openEvidenceSearch(term: string, region?: EvidenceRegionFilter) {
    setQuery(term);
    setEvidenceYearRange(null);
    if (region) {
      setEvidenceRegionFilter(region);
    }
    openEvidencePanel();
  }

  function openEventEvidence(event: HistoricalEvent) {
    setQuery(event.title);
    setEvidenceRegionFilter(event.region);
    setEvidenceYearRange({ startYear: event.startYear, endYear: event.endYear });
    openEvidencePanel();
  }

  function findEvidenceLinkedEvent(result: EvidenceSearchResult) {
    if (result.subjectTable === "events") {
      return events.find((event) => event.id === result.subjectId) ?? null;
    }

    const targetLabels = [result.eventLabel, result.macroEvent, result.title]
      .map(normalizeEvidenceEventText)
      .filter(Boolean);
    if (!targetLabels.length) {
      return null;
    }

    const candidates = events.filter((event) => {
      if (result.regionId && event.region !== result.regionId) {
        return false;
      }
      if (result.timeStart !== null && (result.timeStart < event.startYear || result.timeStart > event.endYear)) {
        return false;
      }

      const eventLabels = [event.title, event.titleZh, event.eventLabel, event.macroEvent]
        .map(normalizeEvidenceEventText)
        .filter(Boolean);
      if (targetLabels.some((label) => eventLabels.includes(label))) {
        return true;
      }

      const eventText = [event.title, event.titleZh, event.eventLabel, event.macroEvent, event.summary, ...(event.tags ?? [])]
        .map(normalizeEvidenceEventText)
        .join(" ");
      return targetLabels.some((label) => {
        const keywords = getEvidenceEventKeywords(label);
        return keywords.length >= 2 && keywords.every((keyword) => eventText.includes(keyword));
      });
    });

    return candidates.sort((left, right) => {
      const leftExact = targetLabels.includes(normalizeEvidenceEventText(left.eventLabel ?? left.title)) ? 0 : 1;
      const rightExact = targetLabels.includes(normalizeEvidenceEventText(right.eventLabel ?? right.title)) ? 0 : 1;
      return leftExact - rightExact || Math.abs(left.startYear - (result.timeStart ?? left.startYear)) - Math.abs(right.startYear - (result.timeStart ?? right.startYear));
    })[0] ?? null;
  }

  function findEvidenceLinkedEventByLabel(eventTitle: string, yearValue: number | null, regionId: string | null) {
    const target = normalizeEvidenceEventText(eventTitle);
    if (!target) {
      return null;
    }

    return events.find((event) => {
      if (regionId && event.region !== regionId) {
        return false;
      }
      if (yearValue !== null && (yearValue < event.startYear || yearValue > event.endYear)) {
        return false;
      }
      const eventLabels = [event.title, event.titleZh, event.eventLabel, event.macroEvent]
        .map(normalizeEvidenceEventText)
        .filter(Boolean);
      if (eventLabels.includes(target)) {
        return true;
      }

      const eventText = [event.title, event.titleZh, event.eventLabel, event.macroEvent, event.summary, ...(event.tags ?? [])]
        .map(normalizeEvidenceEventText)
        .join(" ");
      const keywords = getEvidenceEventKeywords(eventTitle);
      return keywords.length >= 2 && keywords.every((keyword) => eventText.includes(keyword));
    }) ?? null;
  }

  function openSourceLibrary(sourceId?: string | null) {
    if (sourceId) {
      setSelectedSourceLibraryId(sourceId);
      setSourceLibraryWorkFilter(getSourceLibraryWorkFilterForSourceId(sourceId));
    }
    setPage("source-library");
    setQuery("");
    setSourceLibraryQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openEvidenceGraph(event: HistoricalEvent = selectedEvent) {
    setEvidenceGraphTarget({ type: "event", id: event === emptyHistoricalEvent ? selectedId : event.id });
    setPage("evidence-graph");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openPersonEvidenceGraph(personId: string) {
    setEvidenceGraphTarget({ type: "person", id: personId });
    setPage("evidence-graph");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openEventComparison() {
    setPage("compare");
    setQuery("");
    setEventCompareScopeLocked(false);
    setEventCompareStartYear(yearMin);
    setEventCompareEndYear(yearMax);
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openCoveragePanel() {
    setPage("coverage");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openGovernanceWorkbench() {
    setPage("governance");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openMapDebugPanel() {
    setPage("map-debug");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openRagEvalPanel() {
    setPage("rag-eval");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  function openAiDebugPanel() {
    setPage("ai-debug");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
    setAiDebugYear(String(year));
    if (eventsStatus === "ready") {
      setAiDebugRegion(selectedEvent.region);
      setAiDebugEventId(selectedEvent.id);
      setAiDebugQuestion(`${getEventDisplayTitle(selectedEvent, locale).primary}${locale === "zh" ? "有哪些史料依据？" : ": what evidence supports this event?"}`);
      setAiDebugEventId("");
      setAiDebugPersonId("");
      setAiDebugRegion("all");
      setAiDebugQuestion(locale === "zh" ? "当前年份有哪些史料依据？" : "What evidence is available for the current year?");
    } else {
      setAiDebugRegion("all");
      setAiDebugEventId("");
      setAiDebugPersonId("");
      setAiDebugQuestion(locale === "zh" ? "当前年份有哪些史料依据？" : "What evidence is available for the current year?");
    }
  }

  function openAiHistoryPanel() {
    setPage("ai-history");
    setQuery("");
    setSummaryRegion(null);
    setHoveredRegion(null);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
    setSelectedRomanProvinceId(null);
  }

  async function runAiDebugRetrieve() {
    const trimmedQuestion = aiDebugQuestion.trim();
    if (!trimmedQuestion) {
      setAiDebugStatus("error");
      return;
    }

    setAiDebugStatus("loading");
    setAiDebugResult(null);
    const parsedYear = Number(aiDebugYear);
    const payload = {
      question: trimmedQuestion,
      locale,
      limit: 12,
      context: {
        eventId: aiDebugEventId.trim() || null,
        personId: aiDebugPersonId.trim() || null,
        region: aiDebugRegion === "all" ? null : aiDebugRegion,
        year: Number.isInteger(parsedYear) ? parsedYear : null,
      },
    };

    try {
      const response = await fetch("/api/ai/retrieve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`AI retrieve failed: ${response.status}`);
      }
      const result = await response.json() as AiRetrieveResult;
      setAiDebugResult(result);
      setAiDebugStatus("ready");
    } catch {
      setAiDebugResult(null);
      setAiDebugStatus("error");
    }
  }

  async function runAiEvidenceAnswer() {
    const trimmedQuestion = aiDebugQuestion.trim();
    if (!trimmedQuestion) {
      setAiAnswerStatus("error");
      setAiAnswerError(locale === "zh" ? "问题不能为空" : "Question is required");
      return;
    }

    setAiAnswerStatus("loading");
    setAiAnswerResult(null);
    setAiAnswerError(null);
    const parsedYear = Number(aiDebugYear);
    const payload = {
      question: trimmedQuestion,
      locale,
      limit: 10,
      context: {
        eventId: aiDebugEventId.trim() || null,
        personId: aiDebugPersonId.trim() || null,
        region: aiDebugRegion === "all" ? null : aiDebugRegion,
        year: Number.isInteger(parsedYear) ? parsedYear : null,
      },
    };

    try {
      const response = await fetch("/api/ai/evidence-answer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.error ?? `AI answer failed: ${response.status}`);
      }
      const answerResult = result as AiEvidenceAnswerResult;
      setAiAnswerResult(answerResult);
      setAiDebugResult(answerResult.retrieval);
      setAiDebugStatus("ready");
      setAiAnswerStatus("ready");
    } catch (error) {
      setAiAnswerResult(null);
      setAiAnswerStatus("error");
      setAiAnswerError(error instanceof Error ? error.message : "AI answer failed");
    }
  }

  async function runSelectedEventAiAnswer() {
    const question = `${getEventDisplayTitle(selectedEvent, locale).primary}${locale === "zh" ? "有哪些史料依据？" : ": what evidence supports this event?"}`;
    setAiDebugQuestion(question);
    setAiDebugEventId(selectedEvent.id);
    setAiDebugPersonId("");
    setAiDebugRegion(selectedEvent.region);
    setAiDebugYear(String(selectedEvent.startYear));
    setAiAnswerStatus("loading");
    setAiAnswerResult(null);
    setAiAnswerError(null);

    try {
      const response = await fetch("/api/ai/evidence-answer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          locale,
          limit: 10,
          context: {
            eventId: selectedEvent.id,
            personId: null,
            region: selectedEvent.region,
            year: selectedEvent.startYear,
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.error ?? `AI answer failed: ${response.status}`);
      }
      const answerResult = result as AiEvidenceAnswerResult;
      setAiAnswerResult(answerResult);
      setAiDebugResult(answerResult.retrieval);
      setAiDebugStatus("ready");
      setAiAnswerStatus("ready");
    } catch (error) {
      setAiAnswerResult(null);
      setAiAnswerStatus("error");
      setAiAnswerError(error instanceof Error ? error.message : "AI answer failed");
    }
  }

  function returnToReadingBlock() {
    if (!selectedChinaBlock) return;
    if (chinaMapMode !== "political" && chinaMapMode !== "commandery") setChinaMapMode("political");
    setChinaMapView(view => revealMapPoint(view, cmdProject(...selectedChinaBlock.center)));
    // Scroll to the polygon after the SVG has applied any change of viewport.
    requestAnimationFrame(() => {
      const block = document.querySelector<SVGPathElement>('#china-commandery-map .cmd[aria-pressed="true"]');
      if (block?.dataset.blockId !== selectedChinaBlock.id) return;
      block.focus({ preventScroll: true });
      block.scrollIntoView({ block: "center", inline: "nearest" });
    });
  }

  function changeChinaMapMode(mode: ChinaMapMode) {
    setChinaMapMode(mode);
    setSelectedChinaBlockId(null);
    setHoveredChinaBlockId(null);
  }

  function selectHistoricalEvent(event: HistoricalEvent) {
    setQuery("");
    setSelectedRegion(event.region);
    if (event.region !== "rome") {
      setSelectedRomanProvinceId(null);
    }
    if (event.region === "china") {
      setPage("china");
      setChinaMapMode("political");
      if (!matchesThreeKingdomsFilter(event, eventFilter)) {
        setEventFilter("all");
      }
    }

    setSelectedId(event.id);
    setYear(event.startYear);
    setPage("event-detail");
  }

  function openEventMapContext(event: HistoricalEvent) {
    setQuery("");
    setSelectedRegion(event.region);
    setSelectedId(event.id);
    setYear(Math.min(yearMax, Math.max(yearMin, event.startYear)));
    if (event.region === "china") {
      setChinaMapMode("political");
      if (!matchesThreeKingdomsFilter(event, eventFilter)) {
        setEventFilter("all");
      }
      setPage("china");
      return;
    }
    if (event.region === "rome") {
      setPage("rome");
      return;
    }
    setPage("world");
  }

  function selectPerson(personId: string) {
    if (page === "china") setMapPlaying(false);
    setSelectedPersonId(personId);
    const indexPerson = personIndexItems.find((person) => person.id === personId);
    if (indexPerson?.source === "age-supplement") {
      setAgeRegionFilter(indexPerson.region);
      setQuery(indexPerson.name);
      setPage("age");
    }
  }

  function openPersonProfile(personId: string) {
    const cleanPersonId = resolvePersonIndexId(personId);
    const indexPerson = personIndexItems.find((person) => person.id === cleanPersonId);
    if (!indexPerson) {
      return;
    }

    setSelectedPersonId(cleanPersonId);
    setQuery(indexPerson.name);
    if (indexPerson.source === "age-supplement") {
      setAgeRegionFilter(indexPerson.region);
      setPage("age");
      return;
    }

    syncPersonDetailContext(indexPerson);
    setPage("person-detail");
  }

  function addAgePerson(personId: string) {
    setSelectedAgePersonIds((current) => current.includes(personId) ? current : [...current, personId]);
  }

  function removeAgePerson(personId: string) {
    setSelectedAgePersonIds((current) => current.filter((id) => id !== personId));
  }

  function selectEventCompareType(compareType: EventCompareType) {
    setEventCompareType(compareType);
    setSelectedCompareEventIds([]);
  }

  function addCompareEvent(event: HistoricalEvent) {
    if (getEventCompareType(event) !== eventCompareType) {
      return;
    }

    setSelectedCompareEventIds((current) => {
      if (current.includes(event.id)) {
        return current.filter((eventId) => eventId !== event.id);
      }

      return [...current, event.id].slice(-3);
    });
  }

  function removeCompareEvent(eventId: string) {
    setSelectedCompareEventIds((current) => current.filter((id) => id !== eventId));
  }

  function getEventLinkedPersonIds(event: HistoricalEvent) {
    const ids = new Set<string>();
    event.personIds?.forEach((personId) => {
      if (chinaPersonById.has(personId) || agePersonById.has(personId)) {
        ids.add(personId);
      }
    });
    event.people.forEach((name) => {
      getLookupKeysFromText(name).forEach((key) => {
        personIdsByLookupKey.get(key)?.forEach((personId) => ids.add(personId));
      });
    });
    chinaPersonLifeEvents.forEach((lifeEvent) => {
      if (lifeEvent.relatedEventIds.includes(event.id)) {
        ids.add(lifeEvent.personId);
      }
    });
    return [...ids];
  }

  function getAgeEventPersonIds(event: HistoricalEvent) {
    const ids = new Set<string>();
    getEventLinkedPersonIds(event).forEach((personId) => {
      if (agePersonById.has(personId)) {
        ids.add(personId);
      }
    });
    return [...ids].filter((personId) => {
      const person = agePersonById.get(personId);
      return person ? getAgePersonState(person, event.startYear).category === "alive" : false;
    });
  }

  function addAgeEventPeople(event: HistoricalEvent) {
    const eventPersonIds = getAgeEventPersonIds(event);
    setYear(Math.min(yearMax, Math.max(yearMin, event.startYear)));
    setSelectedId(event.id);
    if (!eventPersonIds.length) {
      return;
    }
    setSelectedAgePersonIds((current) => {
      const next = [...current];
      eventPersonIds.forEach((personId) => {
        if (!next.includes(personId)) {
          next.push(personId);
        }
      });
      return next;
    });
  }

  function openAgePersonProfile(person: AgePerson) {
    setSelectedPersonId(person.id);
    setQuery(person.name);
    if (person.source === "age-supplement") {
      setAgeRegionFilter(person.region);
      setPage("age");
      return;
    }
    const indexPerson = personIndexItems.find((item) => item.id === person.id);
    if (indexPerson) {
      syncPersonDetailContext(indexPerson);
    }
    setPage("person-detail");
  }

  function openLearningEvent(eventId: string) {
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return;
    }
    selectHistoricalEvent(event);
  }

  function askLearningQuestion(question: string, region: EvidenceRegionFilter = "all", questionYear = year) {
    setAiDebugQuestion(question);
    setAiDebugRegion(region);
    setAiDebugYear(String(questionYear));
    setAiDebugEventId("");
    setAiDebugPersonId("");
    setAiDebugResult(null);
    setAiAnswerResult(null);
    setAiDebugStatus("idle");
    setAiAnswerStatus("idle");
    setPage("ai-debug");
  }

  const coverageTotals = coverageData?.regions.reduce(
    (totals, region) => ({
      gaps: totals.gaps + region.gaps.length,
      missingOriginal: totals.missingOriginal + region.metrics.evidenceMissingOriginal,
      missingEvidenceEvents: totals.missingEvidenceEvents + region.missingEvidenceEvents.length,
    }),
    { gaps: 0, missingOriginal: 0, missingEvidenceEvents: 0 },
  );
  const visibleCoverageRegions = coverageData?.regions.filter((region) => coverageRegionMatchesFilter(region, coverageGapFilter)) ?? [];
  const coverageFilterCounts = Object.fromEntries(
    coverageGapFilters.map((filter) => [
      filter.id,
      coverageData?.regions.filter((region) => coverageRegionMatchesFilter(region, filter.id)).length ?? 0,
    ]),
  ) as Record<CoverageGapFilter, number>;
  const coverageTemplateAudit = coverageData?.templateAudit;
  const coverageTemplateFailedChecks = coverageTemplateAudit?.checks.filter((check) => !check.pass) ?? [];
  const mapDebugDisplayFeatures = mapDebugData?.displayFeatures?.filter((feature) => feature.coordinates && feature.bounds) ?? [];
  const mapDebugBounds = mapDebugDisplayFeatures.reduce<[number, number, number, number] | null>((bounds, feature) => {
    if (!feature.bounds) {
      return bounds;
    }
    return bounds
      ? [
          Math.min(bounds[0], feature.bounds[0]),
          Math.min(bounds[1], feature.bounds[1]),
          Math.max(bounds[2], feature.bounds[2]),
          Math.max(bounds[3], feature.bounds[3]),
        ]
      : feature.bounds;
  }, null);
  const projectMapDebugPoint = (point: [number, number]) => {
    const bounds = mapDebugBounds ?? [94, 21, 126, 43];
    const width = 760;
    const height = 360;
    const pad = 24;
    const lonSpan = Math.max(1, bounds[2] - bounds[0]);
    const latSpan = Math.max(1, bounds[3] - bounds[1]);
    const x = pad + ((point[0] - bounds[0]) / lonSpan) * (width - pad * 2);
    const y = pad + ((bounds[3] - point[1]) / latSpan) * (height - pad * 2);
    return [x, y] as const;
  };
  const homeTitle = allPeriodsOpen ? t.pageTitle.home : (locale === "zh" ? "汉末三国至西晋初年与同期罗马" : "China and Rome, from the Late Han to Western Jin");
  const pageHeadingTitle =
    page === "home" ? homeTitle : page === "rome"
      ? `${locale === "zh" ? "罗马省份控制" : "Roman Provincial Control"} ${detailPeriodContext.startYear}-${detailPeriodContext.endYear} CE`
      : page === "world"
        ? `${locale === "zh" ? "中国、罗马与萨珊同年对照" : "China, Rome, and Sasanian same-year comparison"}`
        : t.pageTitle[page] ??
    (page === "ai-history"
      ? (locale === "zh" ? "AI 回答记录" : "AI Answer History")
      : (locale === "zh" ? "AI 问答" : "AI Q&A"));
  const previousPageLabel = previousPage
    ? (previousPage === "home" ? homeTitle : previousPage === "rome"
      ? `${locale === "zh" ? "罗马省份控制" : "Roman Provincial Control"} ${detailPeriodContext.startYear}-${detailPeriodContext.endYear} CE`
      : previousPage === "world"
        ? (locale === "zh" ? "同年对照" : "Same-year comparison")
        : t.pageTitle[previousPage] ?? (previousPage === "ai-history" ? (locale === "zh" ? "AI 回答记录" : "AI Answer History") : previousPage))
    : "";
  const visibleRagEvalResults = ragEvalDetail?.results.filter((result) => {
    if (ragEvalFilter === "failures") {
      return Boolean(result.failureType);
    }
    if (ragEvalFilter === "low-score") {
      return result.scoreTotal < 0.9;
    }
    return true;
  }) ?? [];
  const sourceLibraryPassageCount = sourceLibraryDetail?.passages.length ?? 0;
  const sourceLibraryTotalPages = Math.max(1, Math.ceil(sourceLibraryPassageCount / sourceLibraryPassagesPerPage));
  const sourceLibraryCurrentPage = Math.min(Math.max(sourceLibraryPage, 1), sourceLibraryTotalPages);
  const sourceLibraryPageStart = (sourceLibraryCurrentPage - 1) * sourceLibraryPassagesPerPage;
  const visibleSourceLibraryPassages = sourceLibraryDetail?.passages.slice(sourceLibraryPageStart, sourceLibraryPageStart + sourceLibraryPassagesPerPage) ?? [];
  const ragEvalTypeCounts = ragEvalDetail?.results.reduce<Record<string, number>>((counts, result) => {
    counts[result.questionType] = (counts[result.questionType] ?? 0) + 1;
    return counts;
  }, {}) ?? {};
  const showTimelineDock = page === "world" || page === "china" || page === "rome" || page === "age";
  const showDetailPanel = page === "world" || page === "china" || page === "rome" || page === "people";
  const showRegionalEventSections = page === "world" || page === "china" || page === "rome";
  const learningEventGroups = [
    {
      id: "china",
      label: locale === "zh" ? "中国主线" : "China",
      summary: locale === "zh" ? "东汉崩解、三国成形、魏晋统一，是本时期最完整的范例线。" : "Late Han collapse, Three Kingdoms formation, and Jin reunification are the most complete model line.",
      eventIds: [
        "china-190-coalition-against-dong-zhuo",
        "china-200-battle-of-guandu",
        "china-208-red-cliffs",
        "china-220-cao-pi-founds-wei",
        "china-263-shu-han-conquered",
        "china-280-jin-conquers-wu",
      ],
    },
    {
      id: "rome",
      label: locale === "zh" ? "罗马主线" : "Rome",
      summary: locale === "zh" ? "从塞维鲁王朝到三世纪危机，再到戴克里先改革和四帝共治。" : "From the Severans through the third-century crisis to Diocletian's reforms and the Tetrarchy.",
      eventIds: [
        "rome-193-didius-julianus-buys-the-throne-severus-proclaimed-in-pannonia",
        "rome-212-antonine-constitution",
        "rome-235-assassination-of-alexander-severus-beginning-of-the-third-century-crisis",
        "rome-260-capture-of-valerian-by-shapur-i",
        "rome-272-aurelian-defeats-zenobia-and-recovers-the-east",
        "rome-293-diocletian-creates-the-tetrarchy",
      ],
    },
    {
      id: "sasanian-persia",
      label: locale === "zh" ? "萨珊主线" : "Sasanian Persia",
      summary: locale === "zh" ? "安息旧秩序瓦解后，萨珊成为罗马东方最强对手。" : "After the fall of Parthia, the Sasanians became Rome's strongest eastern rival.",
      eventIds: [
        "sasanian-224-ardashir-defeats-parthians",
        "sasanian-230-ardashir-roman-frontier",
        "sasanian-244-battle-of-misiche",
        "rome-sasanian-260-valerian-captured",
        "sasanian-293-narseh-paikuli",
        "sasanian-298-peace-of-nisibis",
      ],
    },
  ].map((group) => ({
    ...group,
    events: group.eventIds.map((eventId) => events.find((event) => event.id === eventId)).filter((event): event is HistoricalEvent => Boolean(event)),
  }));
  const learningRequiredEvents = learningEventGroups.flatMap((group) => group.events);
  const learningPeopleTargets = [
    { id: "cao-cao", fallback: "曹操" },
    { id: "liu-bei", fallback: "刘备" },
    { id: "sun-quan", fallback: "孙权" },
    { id: "zhuge-liang", fallback: "诸葛亮" },
    { id: "diocletian", fallback: "Diocletian" },
    { id: "aurelian", fallback: "Aurelian" },
    { id: "shapur-i", fallback: "Shapur" },
    { id: "ardashir-i", fallback: "Ardashir" },
  ];
  const learningPeople = learningPeopleTargets
    .map((target) => (
      personIndexItems.find((person) => person.id === target.id) ??
      personIndexItems.find((person) => person.name.toLowerCase().includes(target.fallback.toLowerCase()))
    ))
    .reduce<PersonIndexItem[]>((people, person) => {
      if (person && !people.some((item) => item.id === person.id)) {
        people.push(person);
      }
      return people;
    }, []);
  const learningYearAnchors = [
    { year: 190, label: locale === "zh" ? "东汉失控" : "Late Han rupture" },
    { year: 208, label: locale === "zh" ? "赤壁之后" : "After Red Cliffs" },
    { year: 220, label: locale === "zh" ? "魏代汉" : "Wei replaces Han" },
    { year: 235, label: locale === "zh" ? "罗马危机起点" : "Roman crisis begins" },
    { year: 260, label: locale === "zh" ? "瓦勒良被俘" : "Valerian captured" },
    { year: 280, label: locale === "zh" ? "西晋统一" : "Jin reunifies China" },
    { year: 293, label: locale === "zh" ? "四帝共治" : "Tetrarchy" },
    { year: 310, label: locale === "zh" ? "范例终点" : "Model endpoint" },
  ];
  const learningQuestions = [
    {
      question: locale === "zh" ? "曹操死的时候，罗马处于什么政治阶段？" : "What was happening in Rome when Cao Cao died?",
      region: "all" as EvidenceRegionFilter,
      year: 220,
    },
    {
      question: locale === "zh" ? "260 年瓦勒良被俘为什么是罗马和萨珊关系的关键事件？" : "Why was Valerian's capture in 260 a key event in Roman-Sasanian relations?",
      region: "rome" as EvidenceRegionFilter,
      year: 260,
    },
    {
      question: locale === "zh" ? "三国到西晋统一这条线有哪些关键史料？" : "Which sources support the line from the Three Kingdoms to Jin reunification?",
      region: "china" as EvidenceRegionFilter,
      year: 280,
    },
  ];
  const detailRangeMiddleYear = Math.round((yearMin + yearMax) / 2);
  const detailRangeLabels = [
    yearMin,
    detailRangeMiddleYear,
    yearMax,
  ].filter((labelYear, index, labelYears) => labelYears.indexOf(labelYear) === index);
  const detailTimeline = getOverviewRegionTimeline(detailPeriodContext.timelineId);
  const detailTimelineEras = detailTimeline?.eras ?? [];
  const currentDetailEraIndex = detailTimelineEras.findIndex(
    (era) => era.startYear === detailPeriodContext.startYear && era.endYear === detailPeriodContext.endYear,
  );
  const currentDetailEra = currentDetailEraIndex >= 0 ? detailTimelineEras[currentDetailEraIndex] : null;
  const detailThemeEra = currentDetailEra ?? {
    id: detailPeriodContext.title,
    title: detailPeriodContext.title,
  };
  const historicalTheme = page === "home"
    ? getHistoricalTheme(activeOverviewTimelineEra, activeOverviewTimeline?.id ?? overviewTimelineId, activeOverviewTimelineEra?.color ?? activeOverviewPeriod.color)
    : getHistoricalTheme(detailThemeEra, detailPeriodContext.timelineId, currentDetailEra?.color ?? detailPeriodContext.color);
  const evidenceGraphHistoricalTheme = (() => {
    if (page !== "evidence-graph") {
      return historicalTheme;
    }

    if (evidenceGraphTarget.type === "person") {
      const targetPerson = personIndexItems.find((person) => person.id === evidenceGraphTarget.id);
      if (targetPerson) {
        return getEntityHistoricalTheme({
          fallback: historicalTheme,
          region: targetPerson.region,
          text: [
            targetPerson.id,
            targetPerson.name,
            ...(targetPerson.aliases ?? []),
            targetPerson.primaryPolity,
            ...targetPerson.roles,
            targetPerson.summary,
          ].join(" "),
          year: getPersonDetailEntryYear(targetPerson),
        });
      }

      const graphPerson = evidenceGraphData?.person?.id === evidenceGraphTarget.id
        ? evidenceGraphData.person
        : null;
      const graphPersonRegion = graphPerson?.region_id;
      if (
        graphPerson &&
        (graphPersonRegion === "china" || graphPersonRegion === "rome" || graphPersonRegion === "sasanian-persia" || graphPersonRegion === "india")
      ) {
        return getEntityHistoricalTheme({
          fallback: historicalTheme,
          region: graphPersonRegion,
          text: [graphPerson.id, graphPerson.label, graphPerson.summary].filter(Boolean).join(" "),
          year: graphPerson.time_start ?? year,
        });
      }
    }

    if (evidenceGraphTarget.type === "event") {
      const targetEvent = events.find((event) => event.id === evidenceGraphTarget.id);
      if (targetEvent) {
        return getEntityHistoricalTheme({
          fallback: historicalTheme,
          region: targetEvent.region,
          text: [
            targetEvent.id,
            targetEvent.title,
            targetEvent.titleZh,
            targetEvent.titleEn,
            targetEvent.eventLabel,
            targetEvent.summary,
            ...targetEvent.polities,
            ...targetEvent.tags,
            ...targetEvent.people,
          ].filter(Boolean).join(" "),
          year: targetEvent.startYear,
        });
      }

      const graphEvent = evidenceGraphData?.event?.id === evidenceGraphTarget.id
        ? evidenceGraphData.event
        : null;
      const graphEventRegion = graphEvent?.region_id;
      if (
        graphEvent &&
        (graphEventRegion === "china" || graphEventRegion === "rome" || graphEventRegion === "sasanian-persia" || graphEventRegion === "india")
      ) {
        return getEntityHistoricalTheme({
          fallback: historicalTheme,
          region: graphEventRegion,
          text: [graphEvent.id, graphEvent.title, graphEvent.summary].filter(Boolean).join(" "),
          year: graphEvent.time_start ?? year,
        });
      }
    }

    return historicalTheme;
  })();
  const entityHistoricalTheme =
    page === "person-detail" && selectedPersonIndexItem
      ? getEntityHistoricalTheme({
          fallback: historicalTheme,
          region: selectedPersonIndexItem.region,
          text: [
            selectedPersonIndexItem.id,
            selectedPersonIndexItem.name,
            ...(selectedPersonIndexItem.aliases ?? []),
            selectedPersonIndexItem.primaryPolity,
            ...selectedPersonIndexItem.roles,
            selectedPersonIndexItem.summary,
          ].join(" "),
          year: getPersonDetailEntryYear(selectedPersonIndexItem),
        })
      : page === "event-detail"
        ? getEntityHistoricalTheme({
            fallback: historicalTheme,
            region: selectedEvent.region,
            text: [
              selectedEvent.id,
              selectedEvent.title,
              selectedEvent.titleZh,
              selectedEvent.titleEn,
              selectedEvent.eventLabel,
              selectedEvent.summary,
              ...selectedEvent.polities,
              ...selectedEvent.tags,
              ...selectedEvent.people,
            ].filter(Boolean).join(" "),
            year: selectedEvent.startYear,
          })
        : page === "place-detail"
          ? getEntityHistoricalTheme({
              fallback: historicalTheme,
              region: "china",
              text: [
                selectedPlaceBlock?.id,
                selectedPlaceBlock?.name,
                selectedPlaceBlock?.parent,
                selectedPlaceControl?.controller,
              ].filter(Boolean).join(" "),
              year,
            })
          : page === "evidence" && evidenceRegionFilter !== "all"
            ? getEntityHistoricalTheme({
                fallback: historicalTheme,
                region: evidenceRegionFilter,
                text: regions.find((region) => region.id === evidenceRegionFilter)?.label ?? evidenceRegionFilter,
                year,
              })
        : page === "evidence-graph"
          ? evidenceGraphHistoricalTheme
          : historicalTheme;
  const shellHistoricalTheme =
    (page === "home" || page === "world" || page === "governance" || page === "compare" || page === "coverage") && presentationMode === "collector"
      ? worldUnityTheme
      : entityHistoricalTheme;
  // The topic has its own year rail, independent of the open map.
  const archiveYear = presentationMode === "collector" && page === "home" && !allPeriodsOpen ? focusEntryYear : year;
  const chinaArchiveEra = archiveYear < 190
    ? "late-han"
    : archiveYear < 220
      ? "warlords"
      : archiveYear < 263
        ? "three-kingdoms"
        : "jin-unification";
  const chinaArchiveEraLabel = locale === "zh"
    ? ({
        "late-han": "汉末衰世",
        warlords: "群雄割据",
        "three-kingdoms": "三国鼎立",
        "jin-unification": "三家归晋",
      } as const)[chinaArchiveEra]
    : ({
        "late-han": "Late Han",
        warlords: "Warlord Era",
        "three-kingdoms": "Three Kingdoms",
        "jin-unification": "Jin Unification",
      } as const)[chinaArchiveEra];
  const collectorPalette = getCollectorPalette(shellHistoricalTheme);
  const previousDetailEra = currentDetailEraIndex > 0 ? detailTimelineEras[currentDetailEraIndex - 1] : null;
  const nextDetailEra =
    currentDetailEraIndex >= 0 && currentDetailEraIndex < detailTimelineEras.length - 1
      ? detailTimelineEras[currentDetailEraIndex + 1]
      : null;

  function switchDetailPeriod(targetEra: OverviewRegionTimelineEra | null, direction: -1 | 1) {
    if (!targetEra || !detailTimeline) {
      return;
    }

    const detailStartYear = Math.max(targetEra.startYear, overviewYearMin);
    const detailEndYear = Math.min(targetEra.endYear, overviewYearMax);
    const rawEntryYear = direction < 0
      ? targetEra.endYear === detailPeriodContext.startYear
        ? targetEra.endYear - 1
        : targetEra.endYear
      : targetEra.startYear;
    const entryYear = Math.min(detailEndYear, Math.max(detailStartYear, rawEntryYear));
    const regionId = getDetailRegionIdFromTimeline(detailTimeline.id);

    setDetailPeriodContext({
      title: targetEra.title,
      summary: targetEra.summary ?? detailTimeline.label,
      startYear: detailStartYear,
      endYear: detailEndYear,
      timelineId: detailTimeline.id,
      regionId,
      regionLabel: detailTimeline.label,
      color: targetEra.color,
    });
    setOverviewTimelineId(detailTimeline.id);
    setOverviewYear(entryYear);
    setYear(entryYear);
    setEventCompareStartYear(detailStartYear);
    setEventCompareEndYear(detailEndYear);
    setSelectedRegion(regionId);
    setSummaryRegion(page === "world" ? regionId : null);
    setHoveredRegion(null);
  }

  function selectDetailPeriod(targetEra: OverviewRegionTimelineEra | null) {
    if (!targetEra || !detailTimeline) {
      return;
    }

    const detailStartYear = Math.max(targetEra.startYear, overviewYearMin);
    const detailEndYear = Math.min(targetEra.endYear, overviewYearMax);
    const entryYear = Math.min(detailEndYear, Math.max(detailStartYear, year));
    const regionId = getDetailRegionIdFromTimeline(detailTimeline.id);

    setDetailPeriodContext({
      title: targetEra.title,
      summary: targetEra.summary ?? detailTimeline.label,
      startYear: detailStartYear,
      endYear: detailEndYear,
      timelineId: detailTimeline.id,
      regionId,
      regionLabel: detailTimeline.label,
      color: targetEra.color,
    });
    setOverviewTimelineId(detailTimeline.id);
    setOverviewYear(entryYear);
    setYear(entryYear);
    setEventCompareStartYear(detailStartYear);
    setEventCompareEndYear(detailEndYear);
    setSelectedRegion(regionId);
    setSummaryRegion(page === "world" ? regionId : null);
    setHoveredRegion(null);
  }

  const [chinaTimelineMin, chinaTimelineMax] = timelineRange(chinaMapTimelinePeriods);
  function selectChinaSliderPeriod(periodId: string) {
    const period = chinaMapTimelinePeriods.find(candidate => candidate.id === periodId);
    if (!period) return;
    setMapPlaying(false);
    if (period.id === chinaSliderPeriod?.id) return;
    setChinaSliderPeriodId(period.id);
    setYear(chinaSliderLastYears.current[period.id] ?? period.startYear);
  }
  function stepChinaSliderYear(direction: -1 | 1) {
    setMapPlaying(false);
    setYear(current => stepTimelineYear(chinaMapTimelinePeriods, current, direction));
  }

  const timelineDock = (page === "china" || page === "rome") && yearMin === focusRange.start && yearMax === focusRange.end ? (
    <section className="atlas-map-rail" aria-label={locale === "zh" ? "时间轴" : "Timeline"}>
      <YearRail region={page} year={year} locale={locale} onPause={() => page === "rome" ? setRomePlaying(false) : setMapPlaying(false)}
        onSelect={next => {
          setReadingOrigin(null);
          setYear(next);
        }} />
    </section>
  ) : (
    <section className={`timeline-dock ${page === "age" ? "age-timeline-dock" : ""} ${page === "china" || page === "rome" ? "map-timeline-dock" : ""}`} aria-label="时间轴">
      <button
        className="icon-button"
        type="button"
        aria-label={page === "age" || chinaSliderPeriod ? "上一年" : "上一个时间段"}
        disabled={chinaSliderPeriod ? year <= chinaTimelineMin : page !== "age" && !previousDetailEra}
        title={page === "age" || chinaSliderPeriod ? "上一年" : previousDetailEra ? `上一个时间段：${previousDetailEra.title}` : "没有上一个时间段"}
        onClick={() => {
          if (chinaSliderPeriod) {
            stepChinaSliderYear(-1);
            return;
          }
          if (page === "age") {
            setYear((current) => Math.max(yearMin, current - 1));
            return;
          }

          switchDetailPeriod(previousDetailEra, -1);
        }}
      >
        <ChevronLeft size={20} />
      </button>
      <div className="year-control">
        <div className="year-readout">
          <CalendarDays size={19} aria-hidden="true" />
          <span>{year}</span>
          <small>CE</small>
        </div>
        {chinaSliderPeriod && (
          <div className="timeline-period-switch" role="group" aria-label="时期">
            {chinaMapTimelinePeriods.map(period => (
              <button
                key={period.id}
                type="button"
                className={period.id === chinaSliderPeriod.id ? "active" : ""}
                aria-pressed={period.id === chinaSliderPeriod.id}
                onClick={() => selectChinaSliderPeriod(period.id)}
              >
                {period.label}
                <small>{period.startYear}–{period.endYear}</small>
              </button>
            ))}
          </div>
        )}
        <div className="timeline-track">
          {page === "world" && (
            <div className="timeline-marker-layer" aria-hidden="true">
              {timelineMarkers.map((marker, index) => {
                const regionIndex = Math.max(0, worldComparisonRegionOrder.indexOf(marker.region.id));
                const offset = ((marker.year - yearMin) / (yearMax - yearMin)) * 100;

                return (
                  <span
                    className="timeline-marker"
                    key={`${marker.region.id}-${marker.year}-${index}`}
                    style={
                      {
                        "--marker-color": marker.region.accent,
                        "--marker-row": regionIndex,
                        left: `${offset}%`,
                      } as React.CSSProperties
                    }
                    title={`${marker.year} 年 · ${marker.region.label} · ${marker.titles.slice(0, 2).join("、")}${
                      marker.eventCount > 2 ? `?${marker.eventCount} 件` : ""
                    }`}
                  />
                );
              })}
            </div>
          )}
          {chinaSliderPeriod && <BattleFlags year={year} locale={locale} range={{ start: chinaSliderPeriod.startYear, end: chinaSliderPeriod.endYear }}
            offset={next => timelineTickOffset(chinaSliderPeriod, next)}
            onSelect={next => {
              setMapPlaying(false);
              setYear(next);
            }} />}
          <input
            aria-label="选择年份"
            type="range"
            onFocus={() => setMapPlaying(false)}
            onPointerDown={() => setMapPlaying(false)}
            min={sliderYearMin}
            max={sliderYearMax}
            step={1}
            value={year}
            onInput={(event) => setYear(Number(event.currentTarget.value))}
            onChange={(event) => setYear(Number(event.target.value))}
          />
          {chinaSliderPeriod ? (
            <div className="timeline-key-years" aria-label="关键年份">
              {chinaSliderPeriod.ticks.map(tick => {
                const offset = timelineTickOffset(chinaSliderPeriod, tick.year);
                return (
                  <button
                    key={tick.year}
                    type="button"
                    className={`${offset <= 0 ? "is-start" : offset >= 100 ? "is-end" : ""} ${tick.year === year ? "active" : ""}`}
                    style={{ left: `${offset}%` }}
                    title={`${tick.year} 年 · ${tick.label}`}
                    onClick={() => {
                      setMapPlaying(false);
                      setYear(tick.year);
                    }}
                  >
                    <strong>{tick.year}</strong>
                    <span>{tick.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="range-labels">
              {detailRangeLabels.map((labelYear) => (
                <span key={labelYear}>{labelYear}</span>
              ))}
            </div>
          )}
          {page === "world" && (
            <div className="timeline-region-legend" aria-label="区域颜色">
              {worldComparisonItems.map((item) => (
                <span key={item.region.id} style={{ "--accent": item.region.accent } as React.CSSProperties}>
                  <i aria-hidden="true" />
                  {item.region.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <button
        className="icon-button"
        type="button"
        aria-label={page === "age" || chinaSliderPeriod ? "下一年" : "下一个时间段"}
        disabled={chinaSliderPeriod ? year >= chinaTimelineMax : page !== "age" && !nextDetailEra}
        title={page === "age" || chinaSliderPeriod ? "下一年" : nextDetailEra ? `下一个时间段：${nextDetailEra.title}` : "没有下一个时间段"}
        onClick={() => {
          if (chinaSliderPeriod) {
            stepChinaSliderYear(1);
            return;
          }
          if (page === "age") {
            setYear((current) => Math.min(yearMax, current + 1));
            return;
          }

          switchDetailPeriod(nextDetailEra, 1);
        }}
      >
        <ChevronRight size={20} />
      </button>
    </section>
  );
  const showTopbarSearch = !(["home", "learning", "people", "person-detail", "places", "place-detail", "evidence", "source-library", "event-detail", "coverage", "governance", "map-debug", "rag-eval", "ai-debug", "ai-history"] as Page[]).includes(page);
  const mapHasPreviousDetail = previousPage && previousPage !== page && previousPage !== "home" && previousPage !== "world";
  const mapBackLabel = mapHasPreviousDetail ? (locale === "zh" ? "返回" : "Back")
    : previousPage === "world" ? t.common.worldOverview
    : allPeriodsOpen ? (locale === "zh" ? "返回总览" : "Back to overview") : (locale === "zh" ? "返回专题" : "Back to topic");
  const mapBackButton = (
    <button className={page === "china" ? "back-button china-world-return" : "back-button"} type="button"
      onClick={mapHasPreviousDetail ? returnToPreviousPage : previousPage === "world" ? returnToWorld : () => openHome(allPeriodsOpen)}
      title={mapHasPreviousDetail ? previousPageLabel : mapBackLabel}>
      <ArrowLeft size={18} />
      <span>{mapBackLabel}</span>
    </button>
  );
  const isCaoFamilyAtlas = page === "person-detail" && selectedPerson?.id === "cao-cao";
  const usesArchiveContextShell =
    (["world", "evidence", "source-library", "events", "event-detail", "compare", "coverage", "places", "place-detail", "evidence-graph"] as Page[]).includes(page)
    || (page === "person-detail" && !isCaoFamilyAtlas);

  return (
    <main
      className={`app-shell ${page === "home" || page === "learning" || page === "age" || page === "evidence" || page === "source-library" || page === "events" || page === "event-detail" || page === "person-detail" || page === "places" || page === "place-detail" || page === "evidence-graph" || page === "compare" || page === "coverage" || page === "governance" || page === "map-debug" || page === "rag-eval" || page === "ai-debug" || page === "ai-history" ? "wide-shell" : ""} ${page === "event-detail" || page === "person-detail" ? "entity-detail-shell" : ""} ${usesArchiveContextShell ? "archive-context-shell" : ""} ${page === "compare" ? "comparison-arena-shell" : ""} ${isCaoFamilyAtlas ? "family-atlas-shell" : ""}`}
      data-history-theme={shellHistoricalTheme.id}
      data-collector-theme={shellHistoricalTheme.id}
      data-archive-era={chinaArchiveEra}
      data-page={page}
      data-presentation-mode={presentationMode}
      style={{
        "--theme-accent": shellHistoricalTheme.accent,
        "--theme-deep": shellHistoricalTheme.deep,
        "--theme-paper": shellHistoricalTheme.paper,
        "--collector-canvas": collectorPalette.canvas,
        "--collector-canvas-soft": collectorPalette.canvasSoft,
        "--collector-surface": collectorPalette.surface,
        "--collector-surface-raised": collectorPalette.surfaceRaised,
        "--collector-surface-deep": collectorPalette.surfaceDeep,
        "--collector-line": collectorPalette.line,
        "--collector-foil": collectorPalette.foil,
        "--collector-foil-bright": collectorPalette.foilBright,
        "--collector-mark": collectorPalette.mark,
        "--collector-text": collectorPalette.text,
        "--collector-muted": collectorPalette.muted,
      } as React.CSSProperties}
    >
      <AtlasHeader zh={locale === "zh"} home={page === "home" && allPeriodsOpen} topic={page === "home" && !allPeriodsOpen}
        collector={presentationMode === "collector"}
        editionLabel={page === "china" || (page === "home" && !allPeriodsOpen)
          ? chinaArchiveEraLabel : locale === "zh" ? shellHistoricalTheme.labelZh : shellHistoricalTheme.labelEn}
        onHome={() => openHome(true)} onTopic={() => openHome(false)}
        onStyle={() => setPresentationMode(presentationMode === "simple" ? "collector" : "simple")}
        onLanguage={() => setLocale(locale === "zh" ? "en" : "zh")}
        sections={[
          {
            title: locale === "zh" ? "历史地图" : "Maps",
            active: ["china", "rome", "places", "place-detail", "world"].includes(page),
            items: [
              [hasOverviewMap("china", navYear) ? (locale === "zh" ? "中国地图" : "China") : (locale === "zh" ? "中国时期概览" : "Chinese periods"), () => openRegionFromNav("china")],
              [hasOverviewMap("rome", navYear) ? (locale === "zh" ? "罗马地图" : "Rome") : (locale === "zh" ? "地中海时期概览" : "Mediterranean periods"), () => openRegionFromNav("rome")],
              [locale === "zh" ? "地点索引" : "Place index", openPlaceIndex],
              [locale === "zh" ? "地点详情" : "Place details", () => openPlaceDetailPanel()],
              [t.common.worldOverview, () => {
                if (page !== "home") return returnToWorld();
                const timeline = allPeriodsOpen ? activeOverviewTimeline : getOverviewRegionTimeline("china");
                const era = getOverviewTimelineEra(timeline, navYear);
                if (timeline && era && (timeline.id === "china" || timeline.id === "rome")) enterOverviewEra(timeline, era, navYear);
                else openHome(true);
              }],
            ],
          },
          {
            title: locale === "zh" ? "人物" : "People", active: ["people", "person-detail", "age"].includes(page),
            items: [
              [t.nav.people, openPeopleIndex],
              [locale === "zh" ? "人物详情" : "Biography", () => openPersonDetailPanel()],
              [t.nav.age, openAgeComparison],
            ],
          },
          {
            title: locale === "zh" ? "事件" : "Events", active: ["events", "event-detail", "compare", "coverage"].includes(page),
            items: [
              [locale === "zh" ? "事件索引" : "Event index", openEventIndex],
              [t.nav.compare, openEventComparison], [t.nav.coverage, openCoveragePanel],
            ],
          },
          {
            title: locale === "zh" ? "史料" : "Sources", active: ["evidence", "source-library", "evidence-graph"].includes(page),
            items: [
              [t.nav.evidence, () => openEvidencePanel({ resetSearch: true })],
              [t.nav.sourceLibrary ?? (locale === "zh" ? "原文库" : "Original texts"), () => openSourceLibrary()],
              [t.nav.evidenceGraph, () => openEvidenceGraph(selectedEvent)],
            ],
          },
          {
            title: locale === "zh" ? "更多" : "More",
            active: ["learning", "ai-debug", "ai-history", "governance", "map-debug", "rag-eval"].includes(page),
            items: [
              [t.nav.learning, openLearningGuide],
              [t.nav.aiDebug ?? (locale === "zh" ? "AI 问答" : "AI Q&A"), openAiDebugPanel],
              [t.nav.aiHistory ?? (locale === "zh" ? "AI 记录" : "AI history"), openAiHistoryPanel],
              [t.nav.governance, openGovernanceWorkbench], [t.nav.mapDebug, openMapDebugPanel], [t.nav.ragEval, openRagEvalPanel],
            ],
          },
        ]}>
        {showTopbarSearch && <label className="atlas-query">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            aria-label={page === "age" ? t.search.people : t.search.default}
            placeholder={page === "age" ? t.search.people : t.search.default} />
        </label>}
      </AtlasHeader>
      <section className="map-workspace">
        <h1 className="atlas-page-heading">{pageHeadingTitle}</h1>
        {previousPage && previousPage !== page && page !== "home" && page !== "china" && page !== "rome" && (
          <div className="page-return-row">
            <button className="back-button" type="button" onClick={returnToPreviousPage} title={previousPageLabel}>
              <ArrowLeft size={16} />{locale === "zh" ? "返回" : "Back"}
            </button>
            <span>{pageHeadingTitle}</span>
          </div>
        )}

        {inJourney ? (
          <Suspense fallback={<div role="status">正在读取{journeyTitle(journey)}…</div>}>
            <PersonJourney cursor={journey} onTravel={travelTo} layer={journeyLayer} panel={journeyPanel} project={cmdProject}
              visit={historyVisit} readingNotice={guanduReadingNotice} onReveal={setRevealedAct}
              inspecting={Boolean(selectedChinaBlockId)} onView={setChinaMapView}
              onReading={() => {
                setJourney(null);
                focusReadingBlock({ featureId: "河南尹", year: 200 });
              }}
              onResume={() => setSelectedChinaBlockId(null)} onExit={exitJourney} onFinish={finishBattle} />
          </Suspense>
        ) : page === "china" && (
          <><div className="region-toolbar">
            <div className="china-region-heading">
              {mapBackButton}
              <div className="china-region-copy">
                <span>{locale === "zh" && atlas && year >= 184 && year <= 317 ? `中国 · ${atlas.chinaYearContext(year)}` : locale === "zh" ? "中国" : "China"}</span>
                <strong>{locale === "zh" ? "历史地图" : "Historical map"}</strong>
                {year >= 184 && year <= 317 && <small>{year < 190
                  ? (locale === "zh" ? "借约 262 年的郡界和地名定位汉末旧县" : "Later commanderies (c. 262) locate Han-era settlements")
                  : (locale === "zh" ? "地块轮廓参照约 262 年郡界" : "Approximate commandery boundaries, c. 262")}</small>}
              </div>
            </div>
            <div className="china-toolbar-actions">
              <div className="map-mode-control" role="group" aria-label="地图模式">
                {chinaMapModes.map(({ id, label, Icon }) => (
                  <button
                    className={`map-mode-button ${chinaMapMode === id ? "active" : ""}`}
                    key={id}
                    type="button"
                    aria-pressed={chinaMapMode === id}
                    title={`${label}地图`}
                    onClick={() => changeChinaMapMode(id)}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              {chinaMapMode !== "political" && chinaMapMode !== "commandery" &&
                <span className="map-record-count">{chinaMapLayer?.title ?? chinaRegionEra.title}</span>}
            </div>
          </div>
          <div className="main-map-location-search">
            <Search size={16} aria-hidden="true" />
            <input type="search" aria-label="在地图上查找地块" placeholder="查找地名" value={mapPlaceQuery} onChange={event => setMapPlaceQuery(event.target.value)} />
            <ChinaMapYearInput year={year} min={Math.min(184, yearMin)} max={Math.max(317, yearMax)} onEdit={() => setMapPlaying(false)} onSelect={next => {
              if (next < yearMin || next > yearMax) syncDetailPeriodToRegion("china", next);
              else setYear(next);
            }} />
            {year >= journeys.core.years[0] && year <= 280 && <>
              <select className="journey-start" aria-label={locale === "zh" ? "人物行迹" : "Journeys"} value=""
                onFocus={() => setMapPlaying(false)} onChange={event => startJourney(event.currentTarget.value as JourneyEntry)}>
                <option value="" disabled hidden>{locale === "zh" ? "人物行迹" : "Journeys"}</option>
                {mainRoutes.map(mode => {
                  const entry = journeyEntry(mode, year);
                  const start = journeyYear(entry);
                  return <option key={mode} value={mode}>{journeys[mode].name}行迹 · {start} 年{start === year ? "" : "起"}</option>;
                })}
              </select>
              <select className="journey-start battle-start" aria-label={locale === "zh" ? "战役推演" : "Battles"} value=""
                onFocus={() => setMapPlaying(false)} onChange={event => startJourney(event.currentTarget.value as BattleMode)}>
                <option value="" disabled hidden>{locale === "zh" ? "战役推演" : "Battles"}</option>
                {battleEntrances.map(battle =>
                  <option key={battle.mode} value={battle.mode}>
                    {battle === yearBattle && (battle.year === year
                      ? (locale === "zh" ? "当年 · " : "This year · ")
                      : (locale === "zh" ? "相关 · " : "Related · "))}
                    {battle.year} · {battle.title[locale]}{resumeNote(battle.mode)}
                  </option>)}
              </select>
            </>}
            {canPlayMap && <button type="button" className="map-playback" disabled={!mapPlaying && chinaControlDbStatus !== "ready"}
              onClick={toggleMapPlayback}>{mapPlaying ? "暂停播放" : year === playbackEnd ? `从 ${playbackStart} 年重播` : "逐年播放"}</button>}
            {(readingRoutes.length > 0 || ((chinaMapMode === "political" || chinaMapMode === "commandery") && year >= 184 && year <= 220)) && (
              <details className="map-more-filters">
                <summary>
                  {readingRoutes.length > 0 ? "阅读路线" : "黄巾部众"}{readingRoutes.length > 0 && (chinaMapMode === "political" || chinaMapMode === "commandery") && year >= 184 && year <= 220 ? <span className="map-filter-append"> · 部众</span> : null}
                  {readingRoutes.some(route => route.steps.some(step => stepKey(step) === selectedReadingStep)) && <span className="map-more-badge" aria-label="已选站点" />}
                </summary>
                <div className="map-more-filters-panel">
                {(chinaMapMode === "political" || chinaMapMode === "commandery") && year >= 184 && year <= 220 && (
                  <label className="map-activity-picker">黄巾部众
                    <select aria-label="按黄巾部众前往记载地点" value={selectedActivity?.key ?? ""} disabled={!chinaBlocks.length} onInput={event => {
                      const key = event.currentTarget.value;
                      const account = yellowTurbanAccounts.find(row => row.key === key)
                        ?? yellowTurbanUndatedAccounts.find(row => row.key === key);
                      const block = account && chinaBlockById.get(account.featureId);
                      if (!account || !block) return;
                      const targetYear = "year" in account ? account.year : Math.min(account.endYear, Math.max(account.startYear, year));
                      if (targetYear < yearMin || targetYear > yearMax) syncDetailPeriodToRegion("china", targetYear);
                      else setYear(targetYear);
                      setSelectedChinaBlockId(block.id);
                      setChinaMapView(view => revealMapPoint(view, cmdProject(...block.center)));
                    }}>
                      <option value="" disabled>按部众找地点</option>
                      {yellowTurbanGroups.map(group => <optgroup key={group.id} label={group.label}>
                        {yellowTurbanAccounts.filter(row => row.groupId === group.id).map(row =>
                          <option key={row.key} value={row.key}>{row.year} 年 · {row.place} · {row.kind}</option>
                        )}
                        {yellowTurbanUndatedAccounts.filter(row => row.groupId === group.id).map(row =>
                          <option key={row.key} value={row.key}>确年待考 · {row.place} · {row.kind}</option>
                        )}
                      </optgroup>)}
                    </select>
                  </label>
                )}
                <ReadingRoutePicker routes={readingRoutes} selected={selectedReadingStep} onSelect={visitReadingStep} />
                </div>
              </details>
            )}
          </div>
          {mapPlaceQuery.trim() && <div className="main-map-matches" aria-label="匹配地块">
            {mapPlaceMatches.map(({ blockId, label, link }) => <button key={blockId} type="button" onClick={() => {
              if (link) focusReadingBlock(link);
              else {
                setSelectedChinaBlockId(blockId);
                setMapPlaceQuery("");
              }
            }}>{label}</button>)}
            {!mapPlaceMatches.length && <span>没有匹配的地块</span>}
          </div>}
          </>
        )}

        {page === "place-detail" && (
          <div className="region-toolbar">
            <button className="back-button" type="button" onClick={returnToChinaMapFromPlace}>
              <ArrowLeft size={18} />
              {locale === "zh" ? "中国地图" : "China Map"}
            </button>
            <button className="back-button" type="button" onClick={returnToWorld}>
              <ArrowLeft size={18} />
              {t.common.worldOverview}
            </button>
            <span>
              {selectedPlaceBlock
                ? `${selectedPlaceName} · ${selectedPlaceControlLabel}`
                : (locale === "zh" ? "选择一个郡界地块" : "Select a commandery block")}
            </span>
          </div>
        )}

        {page === "places" && !loadingPlaceIndex && (
          <div className="region-toolbar">
            <button className="back-button" type="button" onClick={returnToWorld}>
              <ArrowLeft size={18} />
              {t.common.worldOverview}
            </button>
            <span>{visiblePlaceIndexTotal}/{globalPlaceIndexItems.length + localPlaceIndexItems.length} {locale === "zh" ? "个地理条目" : "geography entries"} · {year} {t.common.yearSuffix}</span>
          </div>
        )}

        {page === "people" && (
          <div className="region-toolbar">
            <button className="back-button" type="button" onClick={returnToWorld}>
              <ArrowLeft size={18} />
              {t.common.worldOverview}
            </button>
            <button className="back-button" type="button" onClick={() => selectRegion("china")}>
              <MapPinned size={18} />
              {t.common.chinaMap}
            </button>
            <span>{visiblePersonIndex.length}/{personIndexItems.length} {t.common.peopleCount}</span>
          </div>
        )}

        {page === "age" && (
          <div className="region-toolbar">
            <button className="back-button" type="button" onClick={returnToWorld}>
              <ArrowLeft size={18} />
              {t.common.worldOverview}
            </button>
            <button className="back-button" type="button" onClick={openPeopleIndex}>
              <UsersRound size={18} />
              {t.nav.people}
            </button>
            <span>{ageComparisonItems.length}/{agePeople.length} {t.common.calculablePeople} · {year} {t.common.yearSuffix}</span>
          </div>
        )}

        {page === "evidence" && (
          <div className="region-toolbar">
            <button className="back-button" type="button" onClick={returnToWorld}>
              <ArrowLeft size={18} />
              {t.common.worldOverview}
            </button>
            <button className="back-button" type="button" onClick={openPeopleIndex}>
              <UsersRound size={18} />
              {t.nav.people}
            </button>
            <span>
              {evidenceSearchTerm
                ? `${evidenceResults.length} ${locale === "zh" ? "条史料片段" : "evidence passages"}`
                : t.search.evidence}
            </span>
          </div>
        )}

        {page === "source-library" && (
          <div className="region-toolbar">
            <button className="back-button" type="button" onClick={returnToWorld}>
              <ArrowLeft size={18} />
              {t.common.worldOverview}
            </button>
            <button className="back-button" type="button" onClick={() => openEvidencePanel({ resetSearch: true })}>
              <BookOpen size={18} />
              {t.nav.evidence}
            </button>
            <span>{sourceLibrarySources.length} {locale === "zh" ? "卷 / 页原文" : "source volumes/pages"}</span>
          </div>
        )}

        {page === "compare" && (
          <div className="region-toolbar">
            <button className="back-button" type="button" onClick={returnToWorld}>
              <ArrowLeft size={18} />
              {t.common.worldOverview}
            </button>
            <div className="density-control compact" aria-label="事件密度">
              <Layers size={18} />
              {eventDensityOptions.map((option) => (
                <button
                  className={eventDensity === option.id ? "active" : ""}
                  key={option.id}
                  type="button"
                  aria-pressed={eventDensity === option.id}
                  onClick={() => setEventDensity(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <span>{compareStartYear}-{compareEndYear} 年 · {compareCandidateEvents.length} 条候选事件</span>
          </div>
        )}

        {page === "rome" && (
          <div className="region-toolbar">
            {mapBackButton}
            <div className="china-region-copy">
              <span>{locale === "zh" ? "罗马帝国" : "Roman Empire"}</span>
              <strong>{locale === "zh" ? "行省地图" : "Provinces"}</strong>
            </div>
            <span>
              {locale === "zh"
                ? `${romeProvinces.length} 个行省 · ${romeMapRange[0]}–${romeMapRange[1]} 年逐年归属`
                : `${romeProvinces.length} provinces · control by year, ${romeMapRange[0]}–${romeMapRange[1]}`}
            </span>
          </div>
        )}

        {!inJourney && (page === "china" || page === "rome") && timelineDock}
        {landing && <BattleLanding battle={landing} locale={locale} onNext={() => setYear(landing.end + 1)}
          onReview={() => startJourney(landing.mode)} onPlace={id => setSelectedChinaBlockId(id)} />}
        {page === "home" && !allPeriodsOpen ? (
          <ThreeKingdomsHome initialYear={focusEntryYear} onYearChange={setFocusEntryYear} locale={locale} geography={focusGeography} anchors={focusMapAnchors}
            outlines={overviewOutlines(focusEntryYear, focusMapViewBox)}
            readingLinks={readerMapLinks} onOpenReading={enterFocusReading}
            onOpen={enterFocusMap} onJourney={startJourney} onBrowseAll={() => openHome(true)} />
        ) : page === "home" ? (
          <WorldOverview locale={locale} status={overviewDataStatus} year={overviewYear} min={overviewYearMin} max={overviewYearMax}
            period={activeOverviewPeriod} periods={overviewPeriods} timelines={overviewRegionTimelines} anchors={overviewGlobalAnchors}
            timelineId={overviewTimelineId} geography={overviewGeography} outlines={overviewOutlines(overviewYear)}
            position={timeline => overviewPin(activeOverviewPeriod, timeline)}
            hasMap={hasOverviewMap} onSelectYear={setOverviewYear} onSelectRegion={setOverviewTimelineId}
            onSelectEra={focusOverviewTimelineEra} onMap={openRegionFromNav} onTopic={() => openHome(false)} onBattle={startJourney}
            onCompare={(timeline, era) => { window.scrollTo(0, 0); enterOverviewEra(timeline, era, overviewYear); }} />
        ) : page === "learning" ? (
          <section className="learning-stage" aria-label={locale === "zh" ? "190-310 学习模式" : "190-310 learning mode"}>
            <div className="learning-hero">
              <div>
                <p className="kicker">{locale === "zh" ? "范例时期" : "Model Period"}</p>
                <h2>{locale === "zh" ? "190-310：从三国形成到罗马三世纪危机" : "190-310: From the Three Kingdoms to Rome's Third-Century Crisis"}</h2>
                <p>
                  {locale === "zh"
                    ? "这个页面把地图、事件、人物、史料、AI 问答和覆盖度检查串成一条学习路径。后续每个正式时间段都应按这个结构复用。"
                    : "This page turns maps, events, people, evidence, AI Q&A, and coverage checks into one learning path. Future formal periods should reuse this structure."}
                </p>
              </div>
              <div className="learning-hero-metrics">
                <EvidenceField label={locale === "zh" ? "时间跨度" : "span"} value="120" />
                <EvidenceField label={locale === "zh" ? "主线" : "threads"} value={learningEventGroups.length} />
                <EvidenceField label={locale === "zh" ? "必看事件" : "core events"} value={eventsStatus === "ready" ? learningRequiredEvents.length : "…"} />
                <EvidenceField label={locale === "zh" ? "关键人物" : "people"} value={combineDataStatus(eventsStatus, peopleDataStatus) === "ready" ? learningPeople.length : "…"} />
              </div>
            </div>

            <div className="learning-layout">
              <div className="learning-main">
                <article className="learning-card learning-path-card">
                  <header>
                    <span>01</span>
                    <div>
                      <h3>{locale === "zh" ? "先看全局" : "Start with the whole picture"}</h3>
                      <p>{locale === "zh" ? "拖时间条理解同年格局，再进入事件对比。" : "Use the year slider to understand the same-year layout, then compare events."}</p>
                    </div>
                  </header>
                  <div className="learning-action-row">
                    <button className="primary-action" type="button" onClick={returnToWorld}>
                      <MapPinned size={18} aria-hidden="true" />
                      {locale === "zh" ? "打开同年地图" : "Open Year Map"}
                    </button>
                    <button className="secondary-action" type="button" onClick={openEventComparison}>
                      <CircleDot size={18} aria-hidden="true" />
                      {locale === "zh" ? "事件对比" : "Compare Events"}
                    </button>
                  </div>
                </article>

                <article className="learning-card">
                  <header>
                    <span>02</span>
                    <div>
                      <h3>{locale === "zh" ? "关键年份" : "Anchor Years"}</h3>
                      <p>{locale === "zh" ? "这些年份是本时期讲解、地图快照和问答的骨架。" : "These years form the backbone for maps, narration, and Q&A."}</p>
                    </div>
                  </header>
                  <div className="learning-year-grid">
                    {learningYearAnchors.map((anchor) => (
                      <button
                        key={`learning-year-${anchor.year}`}
                        type="button"
                        onClick={() => {
                          setYear(anchor.year);
                          setPage("world");
                        }}
                      >
                        <strong>{anchor.year}</strong>
                        <span>{anchor.label}</span>
                      </button>
                    ))}
                  </div>
                </article>

                <article className="learning-card">
                  <header>
                    <span>03</span>
                    <div>
                      <h3>{locale === "zh" ? "三条主线" : "Three Threads"}</h3>
                      <p>{locale === "zh" ? "每条线都能点进地图事件，也能进入证据图谱。" : "Each thread can open map events or the evidence graph."}</p>
                    </div>
                  </header>
                  <div className="learning-lanes">
                    {learningEventGroups.map((group) => (
                      <section className="learning-lane" key={group.id}>
                        <h4>{group.label}</h4>
                        <p>{group.summary}</p>
                        <div className="learning-event-list">
                          {group.events.map((event) => {
                            const display = getEventDisplayTitle(event, locale);
                            return (
                              <button key={event.id} type="button" onClick={() => openLearningEvent(event.id)}>
                                <span>{event.startYear}</span>
                                <strong>{display.primary}</strong>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                </article>
              </div>

              <aside className="learning-side">
                <article className="learning-card">
                  <header>
                    <span>04</span>
                    <div>
                      <h3>{locale === "zh" ? "关键人物" : "Key People"}</h3>
                      <p>{locale === "zh" ? "人物页可继续看生平、关系和年龄对比。" : "Open people pages for lives, relations, and age comparisons."}</p>
                    </div>
                  </header>
                  <div className="learning-people-grid">
                    {learningPeople.map((person) => (
                      <button
                        key={`learning-person-${person.id}`}
                        type="button"
                        onClick={() => {
                          selectPerson(person.id);
                          setPage("people");
                        }}
                      >
                        <strong>{person.name}</strong>
                        <span>{[person.life, person.primaryPolity].filter(Boolean).join(" · ")}</span>
                      </button>
                    ))}
                  </div>
                </article>

                <article className="learning-card">
                  <header>
                    <span>05</span>
                    <div>
                      <h3>{locale === "zh" ? "史料入口" : "Evidence Entry"}</h3>
                      <p>{locale === "zh" ? "先用史料证据页查原文，再用图谱看断言和出处绑定。" : "Use evidence search for texts, then the graph for claims and source links."}</p>
                    </div>
                  </header>
                  <div className="learning-action-stack">
                    <button className="secondary-action" type="button" onClick={() => openEvidenceSearch(locale === "zh" ? "三国 西晋 罗马 萨珊" : "Three Kingdoms Jin Rome Sasanian")}>
                      <BookOpen size={18} aria-hidden="true" />
                      {locale === "zh" ? "检索史料" : "Search Evidence"}
                    </button>
                    <button className="secondary-action" type="button" onClick={() => openEvidenceGraph(learningRequiredEvents[0] ?? selectedEvent)}>
                      <Network size={18} aria-hidden="true" />
                      {locale === "zh" ? "打开证据图谱" : "Open Evidence Graph"}
                    </button>
                    <button className="secondary-action" type="button" onClick={openCoveragePanel}>
                      <Grid3x3 size={18} aria-hidden="true" />
                      {locale === "zh" ? "查看覆盖度" : "View Coverage"}
                    </button>
                  </div>
                </article>

                <article className="learning-card">
                  <header>
                    <span>06</span>
                    <div>
                      <h3>{locale === "zh" ? "AI 提问 / 自测" : "AI Q&A / Self-Test"}</h3>
                      <p>{locale === "zh" ? "问题会带年份和区域上下文，回答优先使用 SQLite 证据。" : "Questions include year and region context; answers prioritize SQLite evidence."}</p>
                    </div>
                  </header>
                  <div className="learning-question-list">
                    {learningQuestions.map((item) => (
                      <button
                        key={item.question}
                        type="button"
                        onClick={() => askLearningQuestion(item.question, item.region, item.year)}
                      >
                        {item.question}
                      </button>
                    ))}
                  </div>
                </article>
              </aside>
            </div>
          </section>
        ) : page === "ai-history" ? (
          <section className="evidence-stage ai-history-stage" aria-label={locale === "zh" ? "AI 回答记录" : "AI answer history"}>
            <div className="evidence-summary">
              <div>
                <p className="kicker">{locale === "zh" ? "AI / RAG 记录" : "AI / RAG History"}</p>
                <h2>{locale === "zh" ? "历史提问、回答、引用与评分" : "Past Questions, Answers, Citations, and Scores"}</h2>
                <p>
                  {locale === "zh"
                    ? "这里读取 SQLite 中保存的 AI 回答，不会重新调用模型。用于复核每次回答是否基于内部证据，以及红黄绿质量状态。"
                    : "This reads saved AI answers from SQLite and does not call the model again. Use it to review evidence use and quality grades."}
                </p>
              </div>
              <div className="coverage-metrics">
                <EvidenceField label={locale === "zh" ? "记录总数" : "total"} value={aiHistory?.total ?? 0} />
                <EvidenceField label={locale === "zh" ? "当前显示" : "shown"} value={aiHistory?.answers.length ?? 0} />
              </div>
            </div>

            {aiHistoryStatus === "loading" ? (
              <div className="empty-state">{locale === "zh" ? "正在读取 AI 回答记录..." : "Loading AI answer history..."}</div>
            ) : aiHistoryStatus === "error" || !aiHistory ? (
              <div className="empty-state">{locale === "zh" ? "AI 回答记录 API 暂时不可用。" : "AI answer history API is unavailable."}</div>
            ) : aiHistory.answers.length === 0 ? (
              <div className="empty-state">{locale === "zh" ? "还没有保存过 AI 回答。" : "No saved AI answers yet."}</div>
            ) : (
              <div className="ai-history-list">
                {aiHistory.answers.map((answer) => (
                  <article className={`ai-history-card ${answer.qualityChecks?.grade ?? "legacy"}`} key={answer.id}>
                    <header>
                      <div>
                        <span>
                          {new Date(answer.createdAt).toLocaleString(locale === "zh" ? "zh-CN" : "en-US")} · {answer.provider ?? "local"} / {answer.model ?? "no model"}
                        </span>
                        <h3>{answer.question || answer.id}</h3>
                      </div>
                      <strong>
                        {answer.qualityChecks
                          ? `${answer.qualityChecks.grade ?? "green"} ${answer.qualityChecks.score ?? 0}`.toUpperCase()
                          : (locale === "zh" ? "未评分" : "LEGACY")}
                      </strong>
                    </header>
                    <div className="ai-source-policy">
                      <span>{locale === "zh" ? `内部证据 ${answer.citationCount}` : `Internal evidence ${answer.citationCount}`}</span>
                      <span>{locale === "zh" ? `未引用样本 ${answer.qualityChecks?.uncitedClaimSamples.length ?? 0}` : `Uncited samples ${answer.qualityChecks?.uncitedClaimSamples.length ?? 0}`}</span>
                      <span>{answer.context?.region ?? "all"} {answer.context?.year ?? ""}</span>
                    </div>
                    <p className="ai-answer-text">{answer.answer}</p>
                    {answer.warnings.length > 0 && (
                      <div className="ai-quality-list yellow">
                        <strong>{locale === "zh" ? "Warnings" : "Warnings"}</strong>
                        <ul>
                          {answer.warnings.map((warning, index) => <li key={`${answer.id}-warning-${index}`}>{warning}</li>)}
                        </ul>
                      </div>
                    )}
                    {answer.citations.length > 0 && (
                      <details className="ai-citation-details">
                        <summary>{locale === "zh" ? "查看引用" : "View citations"}</summary>
                        <div className="ai-citation-list">
                          {answer.citations.map((citation, index) => (
                            <article key={`${answer.id}-citation-${index}-${citation.ref}-${citation.sourceId}-${citation.locator}`}>
                              <header>
                                <strong>{citation.ref}</strong>
                                <span>{[citation.sourceTitle ?? citation.sourceId, citation.locator].filter(Boolean).join(" · ")}</span>
                              </header>
                              {citation.quote && (
                                <p>
                                  <b>{locale === "zh" ? "原文" : "Original"}</b>
                                  {citation.quote}
                                </p>
                              )}
                              {citation.translation && (
                                <p>
                                  <b>{locale === "zh" ? "译文" : "Translation"}</b>
                                  {citation.translation}
                                </p>
                              )}
                            </article>
                          ))}
                        </div>
                      </details>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : page === "ai-debug" ? (
          <section className="evidence-stage ai-debug-stage ai-answer-stage" aria-label={locale === "zh" ? "AI 问答" : "AI Q&A"}>
            <div className="evidence-summary">
              <div>
                <p className="kicker">{locale === "zh" ? "AI / RAG 问答" : "AI / RAG Q&A"}</p>
                <h2>{locale === "zh" ? "基于 ChronoAtlas 史料回答" : "Evidence-Bound ChronoAtlas Answers"}</h2>
                <p>
                  {locale === "zh"
                    ? "直接提问。页面只展示回答和相关证据摘要；技术检索细节不放在默认界面。"
                    : "Ask directly. This page shows the answer and relevant evidence only; technical retrieval details are kept out of the default view."}
                </p>
              </div>
              <div className="coverage-metrics">
                <EvidenceField label={locale === "zh" ? "相关证据" : "evidence"} value={aiDebugResult?.items.length ?? 0} />
                <EvidenceField label={locale === "zh" ? "外部网页" : "external web"} value={0} />
              </div>
            </div>

            <div className="ai-debug-form">
              <div className="ai-source-policy" aria-label={locale === "zh" ? "回答来源规则" : "answer source rules"}>
                <span>{locale === "zh" ? "主知识库：ChronoAtlas SQLite" : "Primary: ChronoAtlas SQLite"}</span>
                <span>{locale === "zh" ? "外部网页：默认 0" : "External web: 0 by default"}</span>
                <span>{locale === "zh" ? "背景常识：少量、标准、需标注" : "Background: brief, standard, labeled"}</span>
              </div>
              <label>
                <span>{locale === "zh" ? "问题" : "Question"}</span>
                <textarea
                  value={aiDebugQuestion}
                  onChange={(event) => {
                    setAiDebugQuestion(event.target.value);
                    setAiDebugEventId("");
                    setAiDebugPersonId("");
                  }}
                  rows={3}
                />
              </label>
              <div className="ai-debug-grid">
                <label>
                  <span>eventId</span>
                  <input
                    value={aiDebugEventId}
                    onChange={(event) => setAiDebugEventId(event.target.value)}
                    placeholder="china-208-red-cliffs"
                  />
                </label>
                <label>
                  <span>personId</span>
                  <input
                    value={aiDebugPersonId}
                    onChange={(event) => setAiDebugPersonId(event.target.value)}
                    placeholder="liu-bei / person:liu-bei"
                  />
                </label>
                <label>
                  <span>{locale === "zh" ? "区域" : "Region"}</span>
                  <select value={aiDebugRegion} onChange={(event) => setAiDebugRegion(event.target.value as EvidenceRegionFilter)}>
                    <option value="all">{locale === "zh" ? "不限制" : "Any"}</option>
                    {worldComparisonRegionOrder.map((regionId) => (
                      <option key={regionId} value={regionId}>{regions.find((region) => region.id === regionId)?.label ?? regionId}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{locale === "zh" ? "年份" : "Year"}</span>
                  <input
                    value={aiDebugYear}
                    onChange={(event) => setAiDebugYear(event.target.value)}
                    inputMode="numeric"
                    placeholder="208"
                  />
                </label>
              </div>
              <div className="ai-debug-actions">
                <button className="primary-action" type="button" onClick={runAiDebugRetrieve} disabled={aiDebugStatus === "loading"}>
                  <Search size={18} aria-hidden="true" />
                  {aiDebugStatus === "loading" ? (locale === "zh" ? "检索中..." : "Retrieving...") : (locale === "zh" ? "检索证据" : "Retrieve Evidence")}
                </button>
                <button className="primary-action" type="button" onClick={runAiEvidenceAnswer} disabled={aiAnswerStatus === "loading"}>
                  <Network size={18} aria-hidden="true" />
                  {aiAnswerStatus === "loading" ? (locale === "zh" ? "生成中..." : "Answering...") : (locale === "zh" ? "生成回答" : "Generate Answer")}
                </button>
                <button
                  className="secondary-action"
                  type="button"
                  onClick={() => {
                    setAiDebugQuestion(getEventDisplayTitle(selectedEvent, locale).primary);
                    setAiDebugEventId(selectedEvent.id);
                    setAiDebugRegion(selectedEvent.region);
                    setAiDebugYear(String(selectedEvent.startYear));
                  }}
                >
                  {locale === "zh" ? "使用当前事件" : "Use Current Event"}
                </button>
              </div>
            </div>

            {aiDebugStatus === "idle" ? (
              <div className="empty-state">{locale === "zh" ? "填写问题和上下文后检索证据。" : "Enter a question and context, then retrieve evidence."}</div>
            ) : aiDebugStatus === "error" ? (
              <div className="empty-state">{locale === "zh" ? "AI 检索 API 暂时不可用或问题为空。" : "AI retrieval API is unavailable or the question is empty."}</div>
            ) : aiDebugResult ? (
              <div className="ai-debug-results">
                {(aiAnswerStatus === "loading" || aiAnswerStatus === "error" || aiAnswerResult) && (
                  <article className="coverage-card ai-answer-card">
                    <header>
                      <div>
                        <span>{locale === "zh" ? "AI 回答" : "AI Answer"}</span>
                        <h3>{aiAnswerResult ? `${aiAnswerResult.provider ?? "local"} / ${aiAnswerResult.model ?? "no model"}` : aiAnswerStatus}</h3>
                      </div>
                      <strong>{aiAnswerResult?.citations.length ?? 0} refs</strong>
                    </header>
                    {aiAnswerStatus === "loading" ? (
                      <p>{locale === "zh" ? "正在基于召回证据生成回答..." : "Generating an evidence-bound answer..."}</p>
                    ) : aiAnswerStatus === "error" ? (
                      <p>{aiAnswerError ?? (locale === "zh" ? "生成回答失败" : "Answer generation failed")}</p>
                    ) : aiAnswerResult ? (
                      <>
                        <div className="ai-source-policy" aria-label={locale === "zh" ? "回答来源分级" : "answer source policy"}>
                          <span>{locale === "zh" ? `内部证据 ${aiAnswerResult.citations.length}` : `Internal evidence ${aiAnswerResult.citations.length}`}</span>
                          <span>{locale === "zh" ? "外部网页 0" : "External web 0"}</span>
                          <span>{locale === "zh" ? "背景常识 少量且需标注" : "Background brief and labeled"}</span>
                        </div>
                        {aiAnswerResult.qualityChecks && (
                          <div className={`ai-quality-list ${aiAnswerResult.qualityChecks.grade ?? (aiAnswerResult.qualityChecks.passed ? "green" : "yellow")}`}>
                            <strong>
                              {aiAnswerResult.qualityChecks.grade === "red"
                                ? (locale === "zh" ? "红：引用风险较高" : "Red: citation risk")
                                : aiAnswerResult.qualityChecks.grade === "yellow"
                                  ? (locale === "zh" ? "黄：需要复核" : "Yellow: review needed")
                                  : (locale === "zh" ? "绿：引用检查通过" : "Green: citation check passed")}
                            </strong>
                            <span>
                              {locale === "zh"
                                ? `评分 ${aiAnswerResult.qualityChecks.score ?? 0}；已引用 ${aiAnswerResult.qualityChecks.internalEvidenceCitationCount} 条内部证据，外部网页 ${aiAnswerResult.qualityChecks.externalWebSourceCount}`
                                : `Score ${aiAnswerResult.qualityChecks.score ?? 0}; ${aiAnswerResult.qualityChecks.internalEvidenceCitationCount} internal refs cited, ${aiAnswerResult.qualityChecks.externalWebSourceCount} external web sources`}
                            </span>
                            {aiAnswerResult.qualityChecks.uncitedClaimSamples.length > 0 && (
                              <ul>
                                {aiAnswerResult.qualityChecks.uncitedClaimSamples.map((sample, index) => (
                                  <li key={`uncited-claim-${index}`}>{sample}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                        <p className="ai-answer-text">{aiAnswerResult.answer}</p>
                        {aiAnswerResult.citations.length > 0 && (
                          <div className="coverage-examples">
                            <div>
                              <span>citations</span>
                              {aiAnswerResult.citations.slice(0, 8).map((citation, index) => (
                                <p key={`answer-citation-${index}-${citation.ref}-${citation.sourceId}-${citation.locator}`}>
                                  {citation.ref}: {[citation.sourceId, citation.locator].filter(Boolean).join(" · ") || citation.subjectId}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : null}
                  </article>
                )}
                {aiDebugResult.items.length > 0 && (
                  <details className="ai-related-evidence">
                    <summary>{locale === "zh" ? `相关证据 ${aiDebugResult.items.length}` : `Relevant Evidence ${aiDebugResult.items.length}`}</summary>
                    <div className="ai-related-list">
                      {aiDebugResult.items.slice(0, 6).map((item, index) => (
                        <article key={`related-${index}-${item.rank}-${item.chunkId ?? item.subjectId ?? item.sourceId}`}>
                          <header>
                            <strong>{item.title ?? item.sourceTitle ?? item.subjectId ?? item.chunkId}</strong>
                            <span>{item.regionId ?? "n/a"} {item.timeStart ?? ""}</span>
                          </header>
                          <p>{item.translation ?? item.quote ?? item.snippet ?? item.locator ?? ""}</p>
                        </article>
                      ))}
                    </div>
                  </details>
                )}
                <article className="coverage-card ai-technical-panel">
                  <header>
                    <div>
                      <span>{locale === "zh" ? "检索策略" : "Query Plan"}</span>
                      <h3>{aiDebugResult.queryPlan.strategy}</h3>
                    </div>
                    <strong>{aiDebugResult.locale}</strong>
                  </header>
                  <div className="coverage-examples">
                    <div>
                      <span>steps</span>
                      <p>{aiDebugResult.queryPlan.steps.join(" -> ") || "none"}</p>
                    </div>
                    {aiDebugResult.warnings.length > 0 && (
                      <div>
                        <span>warnings</span>
                        {aiDebugResult.warnings.map((warning, index) => <p key={`ai-warning-${index}`}>{warning}</p>)}
                      </div>
                    )}
                  </div>
                </article>

                <div className="evidence-results ai-technical-panel">
                  {aiDebugResult.items.length ? aiDebugResult.items.map((item, index) => (
                    <article className="evidence-card" key={`debug-result-${index}-${item.rank}-${item.chunkId ?? item.subjectId ?? item.sourceId}`}>
                      <div className="evidence-card-heading">
                        <div>
                          <span>#{item.rank} · {item.reason ?? "unknown"} · score {item.score ?? "n/a"}</span>
                          <h3>{item.title ?? item.sourceTitle ?? item.subjectId ?? item.chunkId}</h3>
                        </div>
                        <strong>{item.regionId ?? "n/a"} {item.timeStart ?? ""}</strong>
                      </div>
                      <div className="evidence-card-standard">
                        <EvidenceField label="subject" value={[item.subjectTable, item.subjectId].filter(Boolean).join(": ")} />
                        <EvidenceField label="source_id" value={item.sourceId ?? "未绑定"} />
                        <EvidenceField label="source" value={[item.sourceTitle, item.locator].filter(Boolean).join(" · ")} />
                        <EvidenceField label="confidence" value={item.confidence ?? "unmarked"} />
                      </div>
                      {(item.quote || item.translation || item.snippet) && (
                        <details className="evidence-source-detail" open>
                          <summary>{locale === "zh" ? "证据内容" : "Evidence Content"}</summary>
                          {item.quote && <blockquote>{item.quote}</blockquote>}
                          {item.translation && <p>{item.translation}</p>}
                          {!item.translation && item.snippet && <p>{item.snippet}</p>}
                        </details>
                      )}
                    </article>
                  )) : (
                    <div className="empty-state">{locale === "zh" ? "没有召回证据。" : "No evidence retrieved."}</div>
                  )}
                </div>
              </div>
            ) : null}
          </section>
        ) : page === "map-debug" ? (
          <section className="coverage-stage" aria-label="地图几何调试">
            <div className="coverage-summary">
              <div>
                <p className="kicker">SQLite map runtime</p>
                <h2>地图几何调试</h2>
                <p>只读检查通用 map_* 表里的 feature、geometry、control timeline 和 source 片段。</p>
              </div>
              <div className="age-index-metrics">
                <div>
                  <span>Feature</span>
                  <strong>{mapDebugData?.summary.features ?? 0}</strong>
                </div>
                <div>
                  <span>Control</span>
                  <strong>{mapDebugData?.summary.controlRecords ?? 0}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{mapDebugDataStatus === "ready" ? "ready" : mapDebugDataStatus}</strong>
                </div>
              </div>
            </div>

            {mapDebugDataStatus === "loading" ? (
              <div className="empty-state">正在读取地图几何调试数据...</div>
            ) : mapDebugDataStatus === "error" || !mapDebugData ? (
              <div className="empty-state">地图几何调试 API 暂时不可用。</div>
            ) : (
              <>
                <article className="coverage-card map-debug-visual-card">
                  <header>
                    <div>
                      <span>{mapDebugData.controlDataset?.label ?? "control timeline"}</span>
                      <h3>{mapDebugYear} 年势力区块</h3>
                    </div>
                    <strong>{mapDebugDisplayFeatures.length} zones</strong>
                  </header>
                  <div className="map-debug-year-control">
                    <input
                      type="range"
                      min={mapDebugData.controlDataset?.time_start ?? 310}
                      max={mapDebugData.controlDataset?.time_end ?? 589}
                      value={mapDebugYear}
                      onChange={(event) => setMapDebugYear(Number(event.target.value))}
                      aria-label="地图调试年份"
                    />
                    <span>{mapDebugYear}</span>
                  </div>
                  <svg className="map-debug-preview" viewBox="0 0 760 360" role="img" aria-label={`${mapDebugYear} 年中国粗略势力区块`}>
                    <rect x="0" y="0" width="760" height="360" rx="8" />
                    {mapDebugDisplayFeatures.map((feature) => {
                      const ring = feature.coordinates?.[0] ?? [];
                      const points = ring
                        .map((point) => projectMapDebugPoint([point[0], point[1]]))
                        .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
                        .join(" ");
                      const labelPoint = feature.center ? projectMapDebugPoint(feature.center) : null;
                      return (
                        <g key={feature.id}>
                          <polygon
                            points={points}
                            fill={feature.activeControl?.color ?? "#8b8a80"}
                            stroke="#2b2217"
                            strokeWidth="1.4"
                            opacity={feature.approximate ? 0.82 : 0.95}
                          />
                          {labelPoint && (
                            <>
                              <text x={labelPoint[0]} y={labelPoint[1] - 5} textAnchor="middle">
                                {feature.name}
                              </text>
                              <text x={labelPoint[0]} y={labelPoint[1] + 12} textAnchor="middle" className="map-debug-controller-label">
                                {feature.activeControl?.controller ?? "无记录"}
                              </text>
                            </>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </article>
                <div className="coverage-grid">
                <article className="coverage-card">
                  <header>
                    <div>
                      <span>{mapDebugData.dataset.model}</span>
                      <h3>{mapDebugData.dataset.label}</h3>
                    </div>
                    <strong>{mapDebugData.dataset.review_status}</strong>
                  </header>
                  <div className="coverage-metrics">
                    <EvidenceField label="features" value={mapDebugData.summary.features} />
                    <EvidenceField label="geometries" value={mapDebugData.summary.geometries} />
                    <EvidenceField label="feature sources" value={mapDebugData.summary.sources} />
                    <EvidenceField label="controllers" value={mapDebugData.summary.controllers} />
                    <EvidenceField label="records" value={mapDebugData.summary.controlRecords} />
                    <EvidenceField label="record sources" value={mapDebugData.summary.controlSources} />
                  </div>
                  <div className="coverage-examples">
                    <span>Feature samples</span>
                    {mapDebugData.features.slice(0, 24).map((featureRow) => (
                      <button key={featureRow.id} type="button">
                        <strong>{featureRow.name}</strong>
                        <small>
                          {featureRow.feature_type} · {featureRow.admin_level ?? "n/a"} · {featureRow.point_count ?? 0} pts · {featureRow.source_count} sources
                        </small>
                      </button>
                    ))}
                  </div>
                </article>

                <article className="coverage-card">
                  <header>
                    <div>
                      <span>{mapDebugData.controlDataset?.model ?? "no control dataset"}</span>
                      <h3>{mapDebugData.controlDataset?.label ?? "控制时间线"}</h3>
                    </div>
                    <strong>{mapDebugData.controllers.length} controllers</strong>
                  </header>
                  <div className="coverage-examples">
                    <span>Controllers</span>
                    {mapDebugData.controllers.map((controller) => (
                      <button key={controller.id} type="button" style={{ "--controller-color": controller.color } as React.CSSProperties}>
                        <strong>{controller.label}</strong>
                        <small>{controller.color}</small>
                      </button>
                    ))}
                  </div>
                  <div className="coverage-examples">
                    <span>Control record samples</span>
                    {mapDebugData.controlRecords.slice(0, 30).map((record) => (
                      <button key={record.id} type="button">
                        <strong>{record.feature_name ?? record.feature_id}</strong>
                        <small>
                          {record.start_year}-{record.end_year} · {record.controller} · {record.status} · {record.source_count} sources
                        </small>
                      </button>
                    ))}
                  </div>
                </article>

                <article className="coverage-card">
                  <header>
                    <div>
                      <span>Sources</span>
                      <h3>几何来源样例</h3>
                    </div>
                    <strong>{mapDebugData.sourceSamples.length} samples</strong>
                  </header>
                  <div className="coverage-examples">
                    {mapDebugData.sourceSamples.map((source, index) => (
                      <button key={`${source.feature_id}-${source.source_role}-${index}`} type="button">
                        <strong>{source.feature_id}</strong>
                        <small>
                          {source.source_role} · {source.confidence} · {source.note ?? "no note"}
                        </small>
                      </button>
                    ))}
                  </div>
                </article>
              </div>
              </>
            )}
          </section>
        ) : page === "rag-eval" ? (
          <section className="coverage-stage rag-eval-stage" aria-label={locale === "zh" ? "RAG 评测" : "RAG evaluation"}>
            <div className="coverage-summary">
              <div>
                <p className="kicker">RAG eval</p>
                <h2>{locale === "zh" ? "证据召回质量仪表盘" : "Evidence Retrieval Quality Dashboard"}</h2>
                <p>
                  {locale === "zh"
                    ? "读取 SQLite 中保存的评测结果，查看每题分数、命中证据、失败原因和检索路径。"
                    : "Review saved SQLite evaluation runs, per-question scores, evidence hits, failure reasons, and retrieval plans."}
                </p>
              </div>
              <div className="coverage-metrics compact">
                <EvidenceField label={locale === "zh" ? "题目" : "questions"} value={ragEvalDetail?.summary.results ?? 0} />
                <EvidenceField label={locale === "zh" ? "均分" : "avg"} value={ragEvalDetail?.summary.averageScore ?? "n/a"} />
                <EvidenceField label={locale === "zh" ? "失败" : "failures"} value={ragEvalDetail?.summary.failures ?? 0} />
                <EvidenceField label={locale === "zh" ? "显示" : "shown"} value={visibleRagEvalResults.length} />
              </div>
            </div>

            <div className="rag-eval-toolbar">
              <div className="coverage-filter-bar compact" role="group" aria-label={locale === "zh" ? "选择评测 run" : "Select evaluation run"}>
                {ragEvalRuns.map((run) => (
                  <button
                    className={selectedRagEvalRunId === run.id ? "selected" : ""}
                    key={run.id}
                    type="button"
                    onClick={() => setSelectedRagEvalRunId(run.id)}
                  >
                    {new Date(run.createdAt).toLocaleString(locale === "zh" ? "zh-CN" : "en-US")}
                    <small>{run.resultCount} / {run.averageScore ?? "n/a"}</small>
                  </button>
                ))}
              </div>
              <div className="coverage-filter-bar compact" role="group" aria-label={locale === "zh" ? "筛选结果" : "Filter results"}>
                {[
                  { id: "all", label: locale === "zh" ? "全部" : "All" },
                  { id: "failures", label: locale === "zh" ? "失败" : "Failures" },
                  { id: "low-score", label: locale === "zh" ? "低分" : "Low Score" },
                ].map((filter) => (
                  <button
                    className={ragEvalFilter === filter.id ? "selected" : ""}
                    key={filter.id}
                    type="button"
                    onClick={() => setRagEvalFilter(filter.id as typeof ragEvalFilter)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {ragEvalStatus === "loading" ? (
              <div className="empty-state">{locale === "zh" ? "正在读取评测结果..." : "Loading evaluation results..."}</div>
            ) : ragEvalStatus === "error" || !ragEvalDetail ? (
              <div className="empty-state">{locale === "zh" ? "RAG 评测 API 暂时不可用。" : "RAG evaluation API is unavailable."}</div>
            ) : (
              <>
                <div className="rag-eval-type-strip">
                  {Object.entries(ragEvalTypeCounts).map(([type, count]) => (
                    <span key={type}>
                      {type}
                      <strong>{count}</strong>
                    </span>
                  ))}
                </div>

                <div className="rag-eval-list">
                  {visibleRagEvalResults.map((result) => {
                    const scoreClass = result.failureType ? "fail" : result.scoreTotal >= 0.95 ? "pass" : "review";
                    const expectedSources = result.raw.expectedSources ?? [];
                    const retrievedSources = result.raw.retrievedSources ?? [];
                    const retrievedSubjects = result.raw.retrievedSubjects ?? [];
                    return (
                      <article className={`rag-eval-card ${scoreClass}`} key={result.questionId}>
                        <header>
                          <div>
                            <span>{result.questionType} · {result.regionId ?? "all"} · {result.questionId}</span>
                            <h3>{locale === "zh" ? result.questionZh : (result.questionEn ?? result.questionZh)}</h3>
                          </div>
                          <strong>{result.scoreTotal.toFixed(3)}</strong>
                        </header>
                        <div className="rag-eval-score-grid">
                          <EvidenceField label="retrieval" value={result.scoreRetrieval.toFixed(2)} />
                          <EvidenceField label="citation" value={result.scoreCitation.toFixed(2)} />
                          <EvidenceField label="factuality" value={result.scoreFactuality.toFixed(2)} />
                          <EvidenceField label="coverage" value={result.scoreCoverage.toFixed(2)} />
                        </div>
                        <div className="rag-eval-note-row">
                          <span>{result.failureType ?? (locale === "zh" ? "通过" : "pass")}</span>
                          <small>{result.judgeNote}</small>
                        </div>
                        <details className="rag-eval-detail">
                          <summary>{locale === "zh" ? "命中证据与检索路径" : "Evidence hits and query plan"}</summary>
                          <div className="rag-eval-detail-grid">
                            <div>
                              <span>expected</span>
                              <p>{[result.expectedSubjectId, ...(result.raw.expectedClaims ?? [])].filter(Boolean).join(" · ") || "none"}</p>
                            </div>
                            <div>
                              <span>expected sources</span>
                              <p>{expectedSources.length ? expectedSources.join(" · ") : "none"}</p>
                            </div>
                            <div>
                              <span>retrieved subjects</span>
                              <p>{retrievedSubjects.slice(0, 10).join(" · ") || "none"}</p>
                            </div>
                            <div>
                              <span>retrieved sources</span>
                              <p>{retrievedSources.slice(0, 10).join(" · ") || "none"}</p>
                            </div>
                            <div className="wide">
                              <span>query plan</span>
                              <p>{result.raw.queryPlan?.steps?.join(" -> ") || result.raw.queryPlan?.strategy || "none"}</p>
                            </div>
                          </div>
                        </details>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        ) : page === "governance" ? (
          <ContentGovernanceWorkbench
            locale={locale}
            onOpenCoverage={(period) => {
              setCoveragePeriodId(period);
              openCoveragePanel();
            }}
          />
        ) : page === "coverage" ? (
          <section className="coverage-stage" aria-label={t.coverage.aria}>
            <div className="coverage-summary">
              <div>
                <p className="kicker">{t.coverage.kicker}</p>
                <h2>{t.coverage.title}</h2>
                <p>{t.coverage.summary}</p>
                <div className="coverage-filter-bar compact" role="group" aria-label={t.coverage.aria}>
                  {coveragePeriods.map((period) => (
                    <button
                      className={`event-filter-button ${coveragePeriodId === period.id ? "selected" : ""}`}
                      key={period.id}
                      type="button"
                      aria-pressed={coveragePeriodId === period.id}
                      onClick={() => setCoveragePeriodId(period.id)}
                    >
                      <span>{period.label[locale]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="age-index-metrics">
                <div>
                  <span>{t.coverage.regions}</span>
                  <strong>{coverageData?.regions.length ?? 0}</strong>
                </div>
                <div>
                  <span>{t.coverage.gaps}</span>
                  <strong>{coverageTotals?.gaps ?? 0}</strong>
                </div>
                <div>
                  <span>{t.coverage.missingOriginal}</span>
                  <strong>{coverageTotals?.missingOriginal ?? 0}</strong>
                </div>
              </div>
            </div>

            {coverageDataStatus === "loading" ? (
              <div className="empty-state">{t.coverage.loading}</div>
            ) : coverageDataStatus === "error" || !coverageData ? (
              <div className="empty-state">{t.coverage.error}</div>
            ) : (
              <>
                {coverageTemplateAudit && (
                  <article className={`coverage-template-card ${coverageTemplateAudit.pass ? "ok" : "warn"}`}>
                    <div>
                      <p className="kicker">{locale === "zh" ? "模板期验收" : "Template Audit"}</p>
                      <h3>{locale === "zh" ? "190-310 范例标准" : "190-310 Model Period Standard"}</h3>
                      <p>
                        {coverageTemplateAudit.pass
                          ? (locale === "zh"
                              ? "当前时期已满足事件、人物、证据、地图控制和 RAG 评测的模板期最低标准。"
                              : "This period meets the baseline standard for events, people, evidence, map control, and RAG evaluation.")
                          : (locale === "zh"
                              ? "当前时期还有模板期验收项未达标，优先处理下方失败项。"
                              : "This period still has failed template checks. Fix the failed items first.")}
                      </p>
                    </div>
                    <div className="coverage-template-metrics">
                      <EvidenceField
                        label={locale === "zh" ? "通过项" : "passed"}
                        value={`${coverageTemplateAudit.checks.length - coverageTemplateFailedChecks.length}/${coverageTemplateAudit.checks.length}`}
                      />
                      <EvidenceField
                        label="RAG"
                        value={`${coverageTemplateAudit.metrics.latestRagRun?.passed_questions ?? 0}/${coverageTemplateAudit.metrics.latestRagRun?.total_questions ?? coverageTemplateAudit.metrics.ragQuestions}`}
                      />
                      <EvidenceField
                        label={locale === "zh" ? "均分" : "avg"}
                        value={(coverageTemplateAudit.metrics.latestRagRun?.average_score ?? 0).toFixed(2)}
                      />
                      <EvidenceField
                        label={locale === "zh" ? "地图控制" : "map control"}
                        value={coverageTemplateAudit.metrics.mapControlRecords}
                      />
                    </div>
                    {coverageTemplateFailedChecks.length > 0 && (
                      <div className="coverage-template-failures">
                        {coverageTemplateFailedChecks.slice(0, 4).map((check) => (
                          <span key={check.id}>
                            {check.label}: {check.actual}/{check.threshold}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                )}

                <div className="coverage-filter-bar" role="group" aria-label={t.coverage.filterAria}>
                  {coverageGapFilters.map((filter) => (
                    <button
                      className={`event-filter-button ${coverageGapFilter === filter.id ? "selected" : ""}`}
                      key={filter.id}
                      type="button"
                      aria-pressed={coverageGapFilter === filter.id}
                      onClick={() => setCoverageGapFilter(filter.id)}
                    >
                      <span>{filter.label[locale]}</span>
                      <small>{coverageFilterCounts[filter.id]}</small>
                    </button>
                  ))}
                </div>

                <div className="coverage-stack">
                {visibleCoverageRegions.length ? visibleCoverageRegions.map((region) => {
                  const metrics = region.metrics;
                  const eventEvidencePercent = metrics.events ? Math.round((metrics.eventsWithEvidence / metrics.events) * 100) : 0;
                  const evidenceSourcePercent = metrics.evidenceDocuments ? Math.round((metrics.evidenceWithSource / metrics.evidenceDocuments) * 100) : 0;
                  const eventTargetPercent = Math.min(100, Math.round((metrics.events / region.minimums.events) * 100));
                  const entityTargetPercent = Math.min(100, Math.round((metrics.peopleEntities / region.minimums.entities) * 100));
                  const evidenceTargetPercent = Math.min(100, Math.round((metrics.evidenceDocuments / region.minimums.evidence) * 100));
                  const statusLabel = region.gaps.length ? t.coverage.statusNeedsWork : t.coverage.statusOk;

                  return (
                    <article className="coverage-card" key={region.id}>
                      <header>
                        <div>
                          <span>{region.expectedPeriodIds.join(" / ")}</span>
                          <h3>{region.label}</h3>
                        </div>
                        <strong className={region.gaps.length ? "coverage-status warn" : "coverage-status ok"}>
                          {statusLabel}
                        </strong>
                      </header>

                      <div className="coverage-card-body">
                        <div className="coverage-progress-panel" aria-label={`${region.label} ${t.coverage.progressAriaSuffix}`}>
                          <div className="coverage-progress-row">
                            <div>
                              <span>{t.coverage.eventCount}</span>
                              <strong>{metrics.events} / {region.minimums.events}</strong>
                            </div>
                            <i><b style={{ width: `${eventTargetPercent}%` }} /></i>
                          </div>
                          <div className="coverage-progress-row">
                            <div>
                              <span>{t.coverage.peopleEntities}</span>
                              <strong>{metrics.peopleEntities} / {region.minimums.entities}</strong>
                            </div>
                            <i><b style={{ width: `${entityTargetPercent}%` }} /></i>
                          </div>
                          <div className="coverage-progress-row">
                            <div>
                              <span>{t.coverage.evidenceCards}</span>
                              <strong>{metrics.evidenceDocuments} / {region.minimums.evidence}</strong>
                            </div>
                            <i><b style={{ width: `${evidenceTargetPercent}%` }} /></i>
                          </div>
                        </div>

                        <div className="coverage-check-panel">
                          <span>{t.coverage.evidenceIntegrity}</span>
                          <div className="coverage-metrics compact">
                            <EvidenceField label={t.coverage.eventEvidence} value={`${metrics.eventsWithEvidence}/${metrics.events} (${eventEvidencePercent}%)`} />
                            <EvidenceField label={t.coverage.sourceLocator} value={`${metrics.evidenceWithSource}/${metrics.evidenceDocuments} (${evidenceSourcePercent}%)`} />
                            <EvidenceField label={t.coverage.missingOriginal} value={metrics.evidenceMissingOriginal} />
                            <EvidenceField label={t.coverage.periodMismatch} value={metrics.periodMismatch} />
                            <EvidenceField label={t.coverage.peopleEntities} value={metrics.peopleWithEvidence} />
                            <EvidenceField label={t.coverage.participants} value={metrics.participantNames} />
                          </div>
                        </div>

                        <div className="coverage-gap-list">
                          <span>{t.coverage.currentGaps}</span>
                          {region.gaps.length ? (
                            region.gaps.map((gap, index) => <p key={`${region.id}-gap-${index}`}>{gap}</p>)
                          ) : (
                            <p>{t.coverage.noGaps}</p>
                          )}
                        </div>
                      </div>

                      <div className="coverage-examples">
                        <div>
                          <span>{t.coverage.noEventEvidence}</span>
                          {region.missingEvidenceEvents.length ? (
                            region.missingEvidenceEvents.map((event) => (
                              <button key={event.id} type="button" onClick={() => openEvidenceSearch(event.title, region.id)}>
                                {event.year ?? "?"} · {event.title}
                              </button>
                            ))
                          ) : (
                            <small>{t.coverage.none}</small>
                          )}
                        </div>
                        <div>
                          <span>{t.coverage.missingOriginalExamples}</span>
                          {region.missingOriginalExamples.length ? (
                            region.missingOriginalExamples.map((item) => (
                              <button key={item.id} type="button" onClick={() => openEvidenceSearch(item.title, region.id)}>
                                {item.year ?? "?"} · {item.title}
                              </button>
                            ))
                          ) : (
                            <small>{t.coverage.none}</small>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                }) : (
                  <div className="empty-state">{t.coverage.noFilteredGaps}</div>
                )}
                </div>
              </>
            )}
          </section>
        ) : loadingPlaceIndex ? (
          <DataLoadState status="loading" label={locale === "zh" ? "地点索引" : "places"} locale={locale} />
        ) : page === "places" ? (
          <section className="person-index-stage place-index-stage" aria-label={locale === "zh" ? "地理地点索引" : "Geography place index"}>
            <div className="person-index-summary place-index-summary">
              <div>
                <p className="kicker">{locale === "zh" ? "地理资料" : "Geography"}</p>
                <h2>{locale === "zh" ? "地理索引" : "Geography Index"}</h2>
                <p>
                  {locale === "zh"
                    ? "先按大陆/宏区、国家/政权、区域和郡县/省份分层浏览。国家级地图入口只出现在对应国家或地点卡片里。"
                    : "Browse geography by macro-region, polity, region, and local administrative places."}
                </p>
              </div>
              <div className="person-index-metrics">
                <div>
                  <span>{locale === "zh" ? "当前结果" : "Results"}</span>
                  <strong>{visiblePlaceIndexTotal}</strong>
                </div>
                <div>
                  <span>{locale === "zh" ? "全球层级" : "Global"}</span>
                  <strong>{globalPlaceIndexItems.length}</strong>
                </div>
                <div>
                  <span>{locale === "zh" ? "郡县/省份" : "Local"}</span>
                  <strong>{localPlaceIndexItems.length}</strong>
                </div>
              </div>
            </div>

            <label className="person-index-search-panel place-index-search-panel">
              <Search size={18} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={locale === "zh" ? "搜索大陆、国家、区域、郡县、省份或控制方，例如：东亚、中国、太原、下邳" : "Search continent, polity, region, province, or commandery"}
              />
              {query && (
                <button type="button" onClick={() => setQuery("")}>
                  {locale === "zh" ? "清空" : "Clear"}
                </button>
              )}
            </label>

            <div className="context-scope-bar">
              <span>
                {locale === "zh" ? "当前范围" : "Current scope"}：
                <strong>{detailPeriodContext.title} · {formatHistoricalYear(yearMin)}-{formatHistoricalYear(yearMax)} · {year} 年</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPlaceScopeFilter("all");
                  setPlaceAreaFilter("all");
                  setPlaceLevelFilter("all");
                  setPlaceControllerFilter("all");
                }}
              >
                {locale === "zh" ? "清空筛选" : "Clear filters"}
              </button>
            </div>

            <div className="person-filter-bar place-filter-bar" role="group" aria-label={locale === "zh" ? "地理层级筛选" : "Geography scope filter"}>
              {placeScopeFilters.map((filter) => (
                <button
                  className={`person-filter-button ${placeScopeFilter === filter.id ? "selected" : ""}`}
                  key={filter.id}
                  type="button"
                  aria-pressed={placeScopeFilter === filter.id}
                  onClick={() => setPlaceScopeFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{placeScopeCounts[filter.id]}</small>
                </button>
              ))}
            </div>

            <div className="person-filter-bar place-area-filter-bar" role="group" aria-label={locale === "zh" ? "地理范围筛选" : "Geography area filter"}>
              {placeAreaOptions.map((filter) => (
                <button
                  className={`person-filter-button ${placeAreaFilter === filter.id ? "selected" : ""}`}
                  key={filter.id}
                  type="button"
                  aria-pressed={placeAreaFilter === filter.id}
                  onClick={() => setPlaceAreaFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{filter.count}</small>
                </button>
              ))}
            </div>

            {(placeScopeFilter === "all" || placeScopeFilter === "local") && (
              <div className="place-local-filter-panel">
                <div className="person-filter-bar place-filter-bar" role="group" aria-label={locale === "zh" ? "地点层级筛选" : "Place level filter"}>
                  {placeLevelFilters.map((filter) => (
                    <button
                      className={`person-filter-button ${placeLevelFilter === filter.id ? "selected" : ""}`}
                      key={filter.id}
                      type="button"
                      aria-pressed={placeLevelFilter === filter.id}
                      onClick={() => setPlaceLevelFilter(filter.id)}
                    >
                      <span>{filter.label}</span>
                      <small>{placeLevelCounts[filter.id]}</small>
                    </button>
                  ))}
                </div>

                <div className="person-filter-bar place-controller-filter-bar" role="group" aria-label={locale === "zh" ? "当前控制方筛选" : "Controller filter"}>
                  {placeControllerOptions.map((filter) => (
                    <button
                      className={`person-filter-button ${placeControllerFilter === filter.id ? "selected" : ""}`}
                      key={filter.id}
                      type="button"
                      aria-pressed={placeControllerFilter === filter.id}
                      onClick={() => setPlaceControllerFilter(filter.id)}
                    >
                      <span>{filter.label}</span>
                      <small>{filter.count}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="place-section-heading">
              <div>
                <span>{locale === "zh" ? "大陆 / 国家 / 区域" : "Continents / Polities / Regions"}</span>
                <p>
                  {locale === "zh"
                    ? "先选中国家、政权或区域，再从卡片动作进入该国家的省级地图或时期详情。"
                    : "Choose a polity or region first, then open its administrative map or period view from the card."}
                </p>
              </div>
              <strong>{visibleGlobalPlaceIndex.length}</strong>
            </div>

            <div className="place-index-grid">
              {visibleGlobalPlaceIndex.length ? (
                visibleGlobalPlaceIndex.map((item) => (
                  <article className={`place-index-card ${item.selected ? "selected" : ""}`} key={item.id}>
                    <header>
                      <span>{getPlaceScopeLabel(item.kind)}</span>
                      <h3>{item.label}</h3>
                    </header>
                    <p>{item.summary}</p>
                    <div className="place-index-card-stats">
                      {item.meta.map((metaItem) => <span key={`${item.id}-${metaItem}`}>{metaItem}</span>)}
                      <span>{item.eventCount} {locale === "zh" ? "事件" : "events"}</span>
                      <span>{item.personCount} {locale === "zh" ? "人物" : "people"}</span>
                    </div>
                    <div className="place-index-card-actions">
                      {item.timelineId ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!item.timelineId) {
                              return;
                            }
                            const timeline = getOverviewRegionTimeline(item.timelineId);
                            enterOverviewEra(timeline, getOverviewTimelineEra(timeline, year), year);
                          }}
                        >
                          <Globe2 size={15} aria-hidden="true" />
                          {locale === "zh" ? "进入时期" : "Open Period"}
                        </button>
                      ) : (
                        <button type="button" onClick={() => setPlaceAreaFilter(item.areaId)}>
                          <Search size={15} aria-hidden="true" />
                          {locale === "zh" ? "按此筛选" : "Filter"}
                        </button>
                      )}
                      {item.regionId === "china" && (
                        <button type="button" onClick={() => selectRegion("china")}>
                          <MapPinned size={15} aria-hidden="true" />
                          {locale === "zh" ? "省级地图" : "Admin Map"}
                        </button>
                      )}
                      {item.regionId === "rome" && (
                        <button type="button" onClick={() => selectRegion("rome")}>
                          <MapPinned size={15} aria-hidden="true" />
                          {locale === "zh" ? "省级地图" : "Province Map"}
                        </button>
                      )}
                      <button type="button" onClick={() => openEvidenceSearch(item.label, item.regionId ?? undefined)}>
                        <BookOpen size={15} aria-hidden="true" />
                        {locale === "zh" ? "史料" : "Sources"}
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="empty-state">{locale === "zh" ? "暂无匹配的大陆、国家或区域。" : "No matching macro geography."}</div>
              )}
            </div>

            {(placeScopeFilter === "all" || placeScopeFilter === "local") && (
              <div className="place-local-section">
                <div className="place-section-heading">
                  <div>
                    <span>{locale === "zh" ? "推荐郡县 / 省份" : "Recommended Local Places"}</span>
                    <p>
                      {locale === "zh"
                        ? "默认先显示当前年份和当前时期下较相关的三国郡界地块；点卡片内按钮才进入具体地图。"
                        : "A scoped recommendation list of local map blocks for the current year and period."}
                    </p>
                  </div>
                  <strong>{displayedLocalPlaceIndex.length}/{visibleLocalPlaceIndex.length}</strong>
                </div>
                <div className="place-index-grid">
                  {displayedLocalPlaceIndex.length ? (
                    displayedLocalPlaceIndex.map(({ block, control, label, eventCount, personCount }) => (
                      <article className={`place-index-card ${selectedChinaBlockId === block.id ? "selected" : ""}`} key={block.id}>
                        <header>
                          <span>{getChinaBlockLevelLabel(block.level)}</span>
                          <h3>{label}</h3>
                        </header>
                        <p>
                          {block.parent ?? "上级未标注"} · {control?.controller ?? "控制方待补"} · {formatChinaControlRange(control)}
                        </p>
                        <div className="place-index-card-stats">
                          <span>{getChinaControlStatusLabel(control?.status)}</span>
                          <span>{eventCount} {locale === "zh" ? "事件" : "events"}</span>
                          <span>{personCount} {locale === "zh" ? "人物" : "people"}</span>
                          <span>{placeConfidenceLabel(control, block)}</span>
                        </div>
                        <div className="place-index-card-actions">
                          <button type="button" onClick={() => openChinaPlaceDetail(block.id)}>
                            <MapPinned size={15} aria-hidden="true" />
                            {locale === "zh" ? "地点详情" : "Detail"}
                          </button>
                          <button type="button" onClick={() => openChinaMapForPlace(block.id)}>
                            <Compass size={15} aria-hidden="true" />
                            {locale === "zh" ? "地图定位" : "Locate"}
                          </button>
                          <button type="button" onClick={() => openEvidenceSearch(block.name, "china")}>
                            <BookOpen size={15} aria-hidden="true" />
                            {locale === "zh" ? "史料" : "Sources"}
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="empty-state">{locale === "zh" ? "暂无匹配的郡县或省份。" : "No matching local places."}</div>
                  )}
                </div>
              </div>
            )}
          </section>
        ) : page === "evidence-graph" ? (
          <section className="evidence-stage evidence-graph-stage" aria-label={locale === "zh" ? "证据图谱" : "Evidence graph"}>
            <div className="evidence-summary">
              <div>
                <p className="kicker">{locale === "zh" ? "证据图谱" : "Evidence Graph"}</p>
                <h2>{evidenceGraphData?.person?.label ?? evidenceGraphData?.event?.title ?? (locale === "zh" ? "证据图谱" : "Evidence Graph")}</h2>
                <p>
                  {locale === "zh"
                    ? "把事件或人物拆成可核查断言，并连接到原始出处、人物、政权和事件。"
                    : "Break an event or person into verifiable claims linked to source evidence, people, polities, and events."}
                </p>
              </div>
              <div className="evidence-quick-searches" aria-label={locale === "zh" ? "图谱事件切换" : "Evidence graph event switcher"}>
                <button type="button" onClick={() => openEvidenceGraph(selectedEvent)}>
                  {locale === "zh"
                    ? evidenceGraphTarget.type === "event" && evidenceGraphTarget.id === selectedEvent.id
                      ? "当前事件"
                      : "切换至事件"
                    : evidenceGraphTarget.type === "event" && evidenceGraphTarget.id === selectedEvent.id
                      ? "Current event"
                      : "Switch to event"}: {getEventDisplayTitle(selectedEvent, locale).primary}
                </button>
                {selectedPersonIndexItem && (
                  <button type="button" onClick={() => openPersonEvidenceGraph(selectedPersonIndexItem.id)}>
                    {locale === "zh"
                      ? evidenceGraphTarget.type === "person" && evidenceGraphTarget.id === selectedPersonIndexItem.id
                        ? "当前人物"
                        : "切换至人物"
                      : evidenceGraphTarget.type === "person" && evidenceGraphTarget.id === selectedPersonIndexItem.id
                        ? "Current person"
                        : "Switch to person"}: {selectedPersonIndexItem.name}
                  </button>
                )}
                {events
                  .filter((event) => ["china-208-red-cliffs", "rome-260-capture-of-valerian-by-shapur-i", "rome-sasanian-260-valerian-captured", "china-383-fei-river", "china-420-liu-yu-founds-song", "china-589-sui-conquers-chen"].includes(event.id))
                  .map((event) => (
                    <button key={event.id} type="button" onClick={() => openEvidenceGraph(event)}>
                      {getEventDisplayTitle(event, locale).primary}
                    </button>
                  ))}
              </div>
            </div>

            <div className="evidence-graph-search-panel" role="search" aria-label={locale === "zh" ? "证据图谱搜索" : "Evidence graph search"}>
              <Search size={18} />
              <input
                value={evidenceGraphQuery}
                onChange={(event) => setEvidenceGraphQuery(event.target.value)}
                placeholder={locale === "zh" ? "搜索断言、出处、人物、政权" : "Search claims, sources, people, polities"}
              />
              {evidenceGraphQuery && (
                <button type="button" onClick={() => setEvidenceGraphQuery("")}>
                  {locale === "zh" ? "清空" : "Clear"}
                </button>
              )}
            </div>

            <div className="person-filter-bar evidence-graph-filter-bar" aria-label={locale === "zh" ? "图谱内容筛选" : "Graph content filter"}>
              {[
                { id: "all" as const, label: locale === "zh" ? "全部" : "All", count: visibleEvidenceGraphClaims.length + visibleEvidenceGraphSources.length + visibleEvidenceGraphSubjects.length },
                { id: "claims" as const, label: locale === "zh" ? "断言" : "Claims", count: visibleEvidenceGraphClaims.length },
                { id: "sources" as const, label: locale === "zh" ? "出处" : "Sources", count: visibleEvidenceGraphSources.length },
                { id: "subjects" as const, label: locale === "zh" ? "关联对象" : "Subjects", count: visibleEvidenceGraphSubjects.length },
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={`person-filter-button ${evidenceGraphPanelFilter === filter.id ? "selected" : ""}`}
                  onClick={() => setEvidenceGraphPanelFilter(filter.id)}
                >
                  {filter.label}
                  <small>{filter.count}</small>
                </button>
              ))}
            </div>

            <div className="person-filter-bar evidence-graph-filter-bar" aria-label={locale === "zh" ? "断言状态筛选" : "Claim status filter"}>
              {[
                { id: "all" as const, label: locale === "zh" ? "全部断言" : "All claims" },
                { id: "reviewed" as const, label: locale === "zh" ? "已审" : "Reviewed" },
                { id: "draft" as const, label: locale === "zh" ? "待审" : "Draft" },
                { id: "disputed" as const, label: locale === "zh" ? "有争议" : "Disputed" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={`person-filter-button ${evidenceGraphClaimStatusFilter === filter.id ? "selected" : ""}`}
                  onClick={() => setEvidenceGraphClaimStatusFilter(filter.id)}
                >
                  {filter.label}
                  <small>{evidenceGraphStatusCounts[filter.id]}</small>
                </button>
              ))}
            </div>

            {evidenceGraphStatus === "loading" ? (
              <div className="empty-state">{locale === "zh" ? "正在读取证据图谱..." : "Loading evidence graph..."}</div>
            ) : evidenceGraphStatus === "error" || !evidenceGraphData ? (
              <div className="empty-state">{locale === "zh" ? "证据图谱 API 暂时不可用。" : "Evidence graph API is not available."}</div>
            ) : (
              <>
                <div className="coverage-metrics evidence-graph-metrics">
                  <EvidenceField label={locale === "zh" ? "断言" : "claims"} value={evidenceGraphData.summary.claims} />
                  <EvidenceField label={locale === "zh" ? "出处" : "sources"} value={evidenceGraphData.summary.sources} />
                  <EvidenceField label={locale === "zh" ? "关联对象" : "linked subjects"} value={evidenceGraphData.summary.linkedSubjects} />
                  {evidenceGraphData.person && <EvidenceField label={locale === "zh" ? "关联事件" : "linked events"} value={evidenceGraphData.summary.linkedEvents ?? evidenceGraphData.events?.length ?? 0} />}
                  <EvidenceField label={locale === "zh" ? "已审断言" : "reviewed"} value={evidenceGraphData.summary.reviewedClaims} />
                </div>

                <div className="evidence-graph-grid">
                  <article className="coverage-card evidence-graph-panel">
                    <header>
                      <div>
                        <span>{evidenceGraphData.person ? (locale === "zh" ? "人物" : "Person") : (locale === "zh" ? "事件" : "Event")}</span>
                        <h3>{evidenceGraphData.person?.label ?? evidenceGraphData.event?.title}</h3>
                      </div>
                    </header>
                    <p>{evidenceGraphData.person?.summary ?? evidenceGraphData.event?.summary}</p>
                    <div className="coverage-metrics compact">
                      <EvidenceField label={locale === "zh" ? "年份" : "year"} value={evidenceGraphData.person?.time_start ?? evidenceGraphData.event?.time_start ?? "?"} />
                      <EvidenceField label={locale === "zh" ? "区域" : "region"} value={regions.find((region) => region.id === (evidenceGraphData.person?.region_id ?? evidenceGraphData.event?.region_id))?.label ?? evidenceGraphData.person?.region_id ?? evidenceGraphData.event?.region_id} />
                      <EvidenceField label={locale === "zh" ? "状态" : "status"} value={evidenceGraphData.person?.review_status ?? evidenceGraphData.event?.review_status} />
                    </div>
                    {evidenceGraphData.person && evidenceGraphData.events?.length ? (
                      <div className="evidence-graph-mini-events">
                        {evidenceGraphData.events.map((event) => (
                          <button key={event.id} type="button" onClick={() => setEvidenceGraphTarget({ type: "event", id: event.id })}>
                            <span>{event.time_start ?? "?"}</span>
                            {event.title}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </article>

                  {(evidenceGraphPanelFilter === "all" || evidenceGraphPanelFilter === "claims") && (
                  <article className="coverage-card evidence-graph-panel evidence-graph-claims">
                    <header>
                      <div>
                        <span>{locale === "zh" ? "历史断言" : "Claims"}</span>
                        <h3>{evidenceGraphData.person ? (locale === "zh" ? "此人物牵涉哪些可核查断言" : "Verifiable claims involving this person") : (locale === "zh" ? "该事件能被哪些话支撑" : "What this event asserts")}</h3>
                      </div>
                    </header>
                    <div className="evidence-graph-list">
                      {visibleEvidenceGraphClaims.length ? visibleEvidenceGraphClaims.map((claim) => (
                        <div className="evidence-graph-claim" key={claim.id}>
                          <strong>{claim.statement}</strong>
                          <div>
                            <span>{claim.claimType}</span>
                            <span>{claim.confidence}</span>
                            <span>{claim.reviewStatus}</span>
                          </div>
                        </div>
                      )) : <div className="empty-state compact">{locale === "zh" ? "没有匹配断言" : "No matching claims"}</div>}
                    </div>
                  </article>
                  )}

                  {(evidenceGraphPanelFilter === "all" || evidenceGraphPanelFilter === "sources") && (
                  <article className="coverage-card evidence-graph-panel">
                    <header>
                      <div>
                        <span>{locale === "zh" ? "出处" : "Sources"}</span>
                        <h3>{locale === "zh" ? "原文与定位" : "Text and locator"}</h3>
                      </div>
                    </header>
                    <div className="evidence-graph-list">
                      {visibleEvidenceGraphSources.length ? visibleEvidenceGraphSources.map((source, index) => (
                        <div className="evidence-graph-source" key={`${source.claimId}-${source.sourceId ?? "source"}-${source.locator ?? index}`}>
                          <strong>{source.citationShort ?? source.sourceTitle ?? source.sourceId}</strong>
                          <span>{source.locator}</span>
                          {source.quote && <p>{source.quote}</p>}
                          {source.translation && <small>{source.translation}</small>}
                        </div>
                      )) : <div className="empty-state compact">{locale === "zh" ? "没有匹配出处" : "No matching sources"}</div>}
                    </div>
                  </article>
                  )}

                  {(evidenceGraphPanelFilter === "all" || evidenceGraphPanelFilter === "subjects") && (
                  <article className="coverage-card evidence-graph-panel">
                    <header>
                      <div>
                        <span>{locale === "zh" ? "关联对象" : "Linked Subjects"}</span>
                        <h3>{locale === "zh" ? "人物、政权、事件节点" : "People, polities, and event nodes"}</h3>
                      </div>
                    </header>
                    <div className="evidence-graph-subjects">
                      {visibleEvidenceGraphSubjects.length ? (
                        visibleEvidenceGraphSubjects.map((subject) => (
                          <span key={`${subject.claimId}-${subject.subjectTable}-${subject.subjectId}-${subject.subjectRole}`}>
                            {subject.label}
                            <small>{subject.subjectRole}</small>
                          </span>
                        ))
                      ) : <div className="empty-state compact">{locale === "zh" ? "没有匹配关联对象" : "No matching subjects"}</div>}
                    </div>
                  </article>
                  )}
                </div>
              </>
            )}
          </section>
        ) : page === "source-library" ? (
          <section className="evidence-stage source-library-stage" aria-label={locale === "zh" ? "史料原文库" : "Original text library"}>
            <div className="evidence-summary">
              <div>
                <p className="kicker">{locale === "zh" ? "史料原文库" : "Original Text Library"}</p>
                <h2>{locale === "zh" ? "按书与卷查看完整原文" : "Read source texts by work and volume"}</h2>
                <p>
                  {locale === "zh"
                    ? "读取 SQLite 中已归档的正史与编年原文；章节时间范围用于检索和 AI 定位，不代表逐句断年。"
                    : "Browse archived primary texts from SQLite; chapter ranges support retrieval and AI grounding, not line-level dating."}
                </p>
              </div>
              <div className="age-index-metrics">
                <div>
                  <span>{locale === "zh" ? "当前卷页" : "sources"}</span>
                  <strong>{sourceLibrarySources.length}</strong>
                </div>
                <div>
                  <span>{locale === "zh" ? "当前段落" : "passages"}</span>
                  <strong>{sourceLibraryDetail?.passages.length ?? 0}</strong>
                </div>
                <div>
                  <span>{locale === "zh" ? "书目" : "work"}</span>
                  <strong>{evidenceSourceWorkFilters.find((filter) => filter.id === sourceLibraryWorkFilter)?.label[locale] ?? "All"}</strong>
                </div>
              </div>
            </div>

            <label className="evidence-search-panel">
              <Search size={18} aria-hidden="true" />
              <input
                value={sourceLibraryQuery}
                onChange={(event) => setSourceLibraryQuery(event.target.value)}
                placeholder={locale === "zh" ? "搜索原文、卷名、人物或地名，例如：臣松之、官渡、司马懿" : "Search original text, volume names, people, or places"}
              />
              {sourceLibraryQuery && (
                <button type="button" onClick={() => setSourceLibraryQuery("")}>
                  {locale === "zh" ? "清空" : "Clear"}
                </button>
              )}
            </label>

            <div className="evidence-source-filter" role="group" aria-label={locale === "zh" ? "原文书目筛选" : "Source work filter"}>
              {evidenceSourceWorkFilters.map((filter) => (
                <button
                  className={`person-filter-button ${sourceLibraryWorkFilter === filter.id ? "selected" : ""}`}
                  key={filter.id}
                  type="button"
                  aria-pressed={sourceLibraryWorkFilter === filter.id}
                  onClick={() => setSourceLibraryWorkFilter(filter.id)}
                >
                  <span>{filter.label[locale]}</span>
                </button>
              ))}
            </div>

            <div className="source-library-layout">
              <aside className="source-library-list" aria-label={locale === "zh" ? "卷列表" : "Volume list"}>
                {sourceLibraryStatus === "loading" ? (
                  <div className="empty-state">{locale === "zh" ? "正在读取原文目录..." : "Loading source catalog..."}</div>
                ) : sourceLibraryStatus === "error" ? (
                  <div className="empty-state">{locale === "zh" ? "原文库 API 暂时不可用。" : "Source library API is not available."}</div>
                ) : sourceLibrarySources.length ? (
                  sourceLibrarySources.map((source) => {
                    const yearLabel = source.yearStart === null && source.yearEnd === null
                      ? (locale === "zh" ? "未定年" : "undated")
                      : source.yearStart === source.yearEnd
                        ? `${source.yearStart}`
                        : `${source.yearStart ?? "?"}-${source.yearEnd ?? "?"}`;
                    return (
                      <button
                        className={`source-library-list-item ${selectedSourceLibraryId === source.id ? "selected" : ""}`}
                        key={source.id}
                        type="button"
                        onClick={() => setSelectedSourceLibraryId(source.id)}
                      >
                        <strong>{source.title}</strong>
                        <span>{source.citationShort ?? source.id}</span>
                        <small>
                          {yearLabel} · {source.passageCount} {locale === "zh" ? "段" : "passages"}
                          {source.peizhuPassageCount > 0 ? ` · 裴注 ${source.peizhuPassageCount}` : ""}
                        </small>
                      </button>
                    );
                  })
                ) : (
                  <div className="empty-state">{locale === "zh" ? "没有匹配卷页。" : "No matching source volumes."}</div>
                )}
              </aside>

              <article className="source-library-reader" ref={sourceLibraryReaderRef}>
                {sourceLibraryDetailStatus === "loading" ? (
                  <div className="empty-state">{locale === "zh" ? "正在读取原文..." : "Loading original text..."}</div>
                ) : sourceLibraryDetailStatus === "error" ? (
                  <div className="empty-state">{locale === "zh" ? "无法读取该卷原文。" : "Could not load this source."}</div>
                ) : sourceLibraryDetail ? (
                  <>
                    <header className="source-library-reader-header">
                      <div>
                        <p className="kicker">{sourceLibraryDetail.source.citationShort ?? sourceLibraryDetail.source.type}</p>
                        <h2>{sourceLibraryDetail.source.title}</h2>
                        <p>
                          {[sourceLibraryDetail.source.author, sourceLibraryDetail.source.chronology?.granularity, sourceLibraryDetail.source.chronology?.method]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      {sourceLibraryDetail.source.url && (
                        <a className="evidence-meta-action" href={sourceLibraryDetail.source.url} target="_blank" rel="noreferrer">
                          {locale === "zh" ? "来源链接" : "Source Link"}
                        </a>
                      )}
                    </header>
                    {sourceLibraryDetail.passages.length > 0 && (
                      <nav className="source-library-pagination" aria-label={locale === "zh" ? "原文翻页" : "Source pagination"}>
                        <button
                          type="button"
                          disabled={sourceLibraryCurrentPage <= 1}
                          onClick={() => setSourceLibraryPage((current) => Math.max(1, current - 1))}
                        >
                          <ChevronLeft size={16} aria-hidden="true" />
                          {locale === "zh" ? "上一页" : "Previous"}
                        </button>
                        <span>
                          {locale === "zh"
                            ? `第 ${sourceLibraryCurrentPage} / ${sourceLibraryTotalPages} 页 · ${sourceLibraryPageStart + 1}-${Math.min(sourceLibraryPageStart + sourceLibraryPassagesPerPage, sourceLibraryPassageCount)} / ${sourceLibraryPassageCount} 段`
                            : `Page ${sourceLibraryCurrentPage} / ${sourceLibraryTotalPages} · ${sourceLibraryPageStart + 1}-${Math.min(sourceLibraryPageStart + sourceLibraryPassagesPerPage, sourceLibraryPassageCount)} / ${sourceLibraryPassageCount} passages`}
                        </span>
                        <button
                          type="button"
                          disabled={sourceLibraryCurrentPage >= sourceLibraryTotalPages}
                          onClick={() => setSourceLibraryPage((current) => Math.min(sourceLibraryTotalPages, current + 1))}
                        >
                          {locale === "zh" ? "下一页" : "Next"}
                          <ChevronRight size={16} aria-hidden="true" />
                        </button>
                      </nav>
                    )}
                    <div className="source-library-passages">
                      {sourceLibraryDetail.passages.length ? (
                        visibleSourceLibraryPassages.map((passage) => {
                          const passageYear = passage.yearStart === null && passage.yearEnd === null
                            ? (locale === "zh" ? "未定年" : "undated")
                            : passage.yearStart === passage.yearEnd
                              ? `${passage.yearStart}`
                              : `${passage.yearStart ?? "?"}-${passage.yearEnd ?? "?"}`;
                          return (
                            <section className={`source-library-passage ${passage.hasPeiAnnotation ? "has-pei-note" : ""}`} key={passage.id}>
                              <header>
                                <span>{passage.locator}</span>
                                <small>{passageYear}{passage.hasPeiAnnotation ? " · 裴松之注" : ""}</small>
                              </header>
                              <p>{passage.text}</p>
                              {passage.translation && <blockquote>{passage.translation}</blockquote>}
                            </section>
                          );
                        })
                      ) : (
                        <div className="empty-state">{locale === "zh" ? "本卷没有匹配当前搜索的段落。" : "No passages in this source match the current search."}</div>
                      )}
                    </div>
                    {sourceLibraryDetail.passages.length > sourceLibraryPassagesPerPage && (
                      <nav className="source-library-pagination bottom" aria-label={locale === "zh" ? "原文底部翻页" : "Bottom source pagination"}>
                        <button
                          type="button"
                          disabled={sourceLibraryCurrentPage <= 1}
                          onClick={() => setSourceLibraryPage((current) => Math.max(1, current - 1))}
                        >
                          <ChevronLeft size={16} aria-hidden="true" />
                          {locale === "zh" ? "上一页" : "Previous"}
                        </button>
                        <span>{locale === "zh" ? `第 ${sourceLibraryCurrentPage} 页` : `Page ${sourceLibraryCurrentPage}`}</span>
                        <button
                          type="button"
                          disabled={sourceLibraryCurrentPage >= sourceLibraryTotalPages}
                          onClick={() => setSourceLibraryPage((current) => Math.min(sourceLibraryTotalPages, current + 1))}
                        >
                          {locale === "zh" ? "下一页" : "Next"}
                          <ChevronRight size={16} aria-hidden="true" />
                        </button>
                      </nav>
                    )}
                  </>
                ) : (
                  <div className="empty-state">{locale === "zh" ? "从左侧选择一卷查看原文。" : "Select a source volume to read."}</div>
                )}
              </article>
            </div>
          </section>
        ) : choosingPlace ? (
          <DataLoadState status="loading" label={locale === "zh" ? "地点" : "place"} locale={locale} />
        ) : page === "place-detail" ? (
          <section className="event-detail-stage place-detail-stage" aria-label={locale === "zh" ? "地点详情" : "Place detail"}>
            <div className="event-detail-hero place-detail-hero">
              <div>
                <p className="kicker">{locale === "zh" ? "地点详情" : "Place Detail"}</p>
                <h2>{selectedPlaceName ?? (locale === "zh" ? "选择地块" : "Select a place")}</h2>
                <p>
                  {selectedPlaceBlock
                    ? `${year} 年 · ${selectedPlaceControlLabel}`
                    : (isChinaPlaceLayerAvailableForPeriod
                      ? (locale === "zh" ? "从中国郡界地图选择一个地块后查看详情。" : "Select a commandery block on the China map to inspect it.")
                      : (locale === "zh"
                        ? `暂无本时期的地图。可查看 ${chinaPlaceLayerRangeLabel} 的地点。`
                        : `No map for this period. Places are available for ${chinaPlaceLayerRangeLabel}.`))}
                </p>
              </div>
              <div className="event-detail-actions place-detail-actions">
                <button type="button" onClick={returnToChinaMapFromPlace}>
                  <MapPinned size={16} aria-hidden="true" />
                  {locale === "zh" ? "地图上下文" : "Map Context"}
                </button>
                {selectedPlaceBlock && (
                  <button type="button" onClick={() => openEvidenceSearch(selectedPlaceBlock.name, "china")}>
                    <BookOpen size={16} aria-hidden="true" />
                    {locale === "zh" ? "史料证据" : "Evidence"}
                  </button>
                )}
              </div>
            </div>

            {timelineDock}

            <div className="place-detail-workbench">
              <aside className="person-detail-browser place-detail-browser">
                <label className="person-detail-search place-detail-search">
                  <Search size={17} aria-hidden="true" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={locale === "zh" ? "搜索地点、上级区划、控制方" : "Search places, parent regions, controllers"}
                  />
                </label>

                <label className="place-detail-period-select">
                  <span>{locale === "zh" ? "时间段" : "Period"}</span>
                  <select
                    value={currentDetailEraIndex >= 0 ? currentDetailEraIndex : ""}
                    onChange={(event) => {
                      const index = Number(event.target.value);
                      selectDetailPeriod(Number.isInteger(index) ? detailTimelineEras[index] ?? null : null);
                    }}
                  >
                    {currentDetailEraIndex < 0 && (
                      <option value="" disabled>
                        {detailPeriodContext.title} · {formatHistoricalYear(yearMin)}-{formatHistoricalYear(yearMax)}
                      </option>
                    )}
                    {detailTimelineEras.map((era, index) => (
                      <option key={era.id} value={index}>
                        {era.title} · {formatHistoricalYear(era.startYear)}-{formatHistoricalYear(era.endYear)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="place-current-status-card">
                  <span>{isChinaPlaceLayerAvailableForPeriod ? (locale === "zh" ? `${year} 年状态` : `${year} Status`) : `${formatHistoricalYear(yearMin)}-${formatHistoricalYear(yearMax)}`}</span>
                  <strong>{!isChinaPlaceLayerAvailableForPeriod ? (locale === "zh" ? "暂无本时期的地图" : "No map for this period")
                    : placeDataStatus === "loading" ? (locale === "zh" ? "正在读取……" : "Loading…")
                    : placeDataStatus === "error" ? (locale === "zh" ? "地图数据读取失败" : "Map data failed to load")
                    : selectedPlaceControlLabel}</strong>
                  {selectedPlaceControl && <small>{selectedPlaceControlStatusLabel} · {selectedPlaceControlRangeLabel}</small>}
                  <p>
                    {!isChinaPlaceLayerAvailableForPeriod
                      ? (locale === "zh"
                        ? `可查看的时期为 ${chinaPlaceLayerRangeLabel}。`
                        : `Available period: ${chinaPlaceLayerRangeLabel}.`)
                      : locale === "zh"
                      ? `本年事件 ${selectedPlaceCurrentYearEvents.length} 条，人物行迹 ${selectedPlaceCurrentYearLifeEvents.length} 条。`
                      : `${selectedPlaceCurrentYearEvents.length} events and ${selectedPlaceCurrentYearLifeEvents.length} biographical entries.`}
                  </p>
                </div>

                <div className="person-filter-bar compact place-filter-bar" role="group" aria-label={locale === "zh" ? "地点层级筛选" : "Place level filter"}>
                  {placeLevelFilters.map((filter) => (
                    <button
                      className={`person-filter-button ${placeLevelFilter === filter.id ? "selected" : ""}`}
                      key={filter.id}
                      type="button"
                      onClick={() => setPlaceLevelFilter(filter.id)}
                    >
                      <span>{filter.label}</span>
                      <small>{placeLevelCounts[filter.id]}</small>
                    </button>
                  ))}
                </div>

                <div className="person-filter-bar compact place-controller-filter-bar" role="group" aria-label={locale === "zh" ? "控制方筛选" : "Controller filter"}>
                  {placeControllerOptions.map((filter) => (
                    <button
                      className={`person-filter-button ${placeControllerFilter === filter.id ? "selected" : ""}`}
                      key={filter.id}
                      type="button"
                      onClick={() => setPlaceControllerFilter(filter.id)}
                    >
                      <span>{filter.label}</span>
                      <small>{filter.count}</small>
                    </button>
                  ))}
                </div>

                <div className="person-detail-result-list place-detail-result-list">
                  <div className="person-event-heading">
                    <MapPinned size={16} aria-hidden="true" />
                    <span>{normalizedQuery ? (locale === "zh" ? "搜索地点" : "Search Results") : (locale === "zh" ? "推荐地点" : "Recommended")}</span>
                    <strong>{placeDetailSearchResults.length}</strong>
                  </div>
                  {placeDetailSearchResults.length ? (
                    placeDetailSearchResults.map((item) => (
                      <button
                        className={`person-result ${selectedChinaBlockId === item.block?.id ? "selected" : ""}`}
                        key={item.id}
                        type="button"
                        onClick={() => item.block && openChinaPlaceDetail(item.block.id)}
                      >
                        <span>{item.label}</span>
                        <small>{item.summary}</small>
                      </button>
                    ))
                  ) : (
                    <div className="empty-state">
                      {isChinaPlaceLayerAvailableForPeriod
                        ? (locale === "zh" ? "暂无匹配地点。" : "No matching places.")
                        : (locale === "zh"
                          ? "当前时间段没有已接入的郡县/省份地点。"
                          : "No commandery/province places are connected for this period.")}
                    </div>
                  )}
                </div>
              </aside>

              {selectedPlaceBlock ? (
              <div className="event-detail-page-layout place-detail-page-layout">
                <article className="event-detail-main place-detail-main">
                  <div className="event-detail-facts-row place-detail-facts-row">
                    <EvidenceField label={locale === "zh" ? "当年州属" : "Province"} value={selectedPlaceAffiliation?.mapLabel ?? "州属待核实"} />
                    <EvidenceField label={locale === "zh" ? "当前控制" : "Control"} value={selectedPlaceControlLabel} />
                    <EvidenceField label={locale === "zh" ? "控制状态" : "Status"} value={selectedPlaceControlStatusLabel} />
                    <EvidenceField label={locale === "zh" ? "中心点" : "Center"} value={getChinaBlockCenterLabel(selectedPlaceBlock)} />
                    <EvidenceField
                      label={locale === "zh" ? "边界可信度" : "Boundary"}
                      value={`${getConfidenceLabel(selectedPlaceBlock.confidence)} · ${selectedPlaceBlock.approximate ? "近似地块" : "较确定地块"}`}
                    />
                  </div>

                  <section className="event-detail-page-section place-current-year-section">
                    <h3>{locale === "zh" ? `${year} 年本地状态` : `${year} Local Status`}</h3>
                    <div className="place-current-year-grid">
                      <div>
                        <span>{locale === "zh" ? "控制权" : "Control"}</span>
                        <strong>{selectedPlaceControlLabel}</strong>
                        <small>{selectedPlaceControlStatusLabel} · {selectedPlaceControlRangeLabel}</small>
                      </div>
                      <div>
                        <span>{locale === "zh" ? "本年关联" : "This Year"}</span>
                        <strong>{selectedPlaceCurrentYearEvents.length + selectedPlaceCurrentYearLifeEvents.length}</strong>
                        <small>{selectedPlaceCurrentYearEvents.length} {locale === "zh" ? "事件" : "events"} · {selectedPlaceCurrentYearLifeEvents.length} {locale === "zh" ? "人物节点" : "people notes"}</small>
                      </div>
                    </div>
                  </section>

                  {selectedPlaceEventCategoryCounts.length > 0 && (
                    <section className="event-detail-page-section">
                      <h3>{locale === "zh" ? "相关事件分类" : "Event categories"}</h3>
                      <div className="place-category-strip">
                        {selectedPlaceEventCategoryCounts.map(([category, count]) => (
                          <span key={category}>{categoryLabels[category]} {count}</span>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="event-detail-page-section lead">
                    <h3>{locale === "zh" ? "地理说明" : "Geography"}</h3>
                    <p>
                      {selectedPlaceName}的轮廓为近似范围。
                    </p>
                    {MapControlNotes && <MapControlNotes blockId={selectedPlaceBlock.id} year={year} unresolved={selectedUnresolved} />}
                    {selectedPlaceAffiliation && <ProvinceAffiliation affiliation={selectedPlaceAffiliation} year={year} showProvince />}
                  </section>

                  <section className="event-detail-page-section">
                    <h3>{locale === "zh" ? "控制权变更" : "Control Timeline"}</h3>
                    {selectedPlaceControlRecords.length ? (
                      <div className="place-control-timeline">
                        {selectedPlaceControlRecords.map((record) => (
                          <article
                            className={`place-control-item ${record.startYear <= year && record.endYear >= year ? "active" : ""}`}
                            key={`${record.blockId}-${record.startYear}-${record.endYear}-${record.controller}`}
                          >
                            <span>{formatChinaControlRange(record)}</span>
                            <strong>{record.controller}</strong>
                            <small>{getChinaControlStatusLabel(record.status)} · {getConfidenceLabel(record.confidence)}</small>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p>{locale === "zh" ? "暂无控制权记录。" : "No control records yet."}</p>
                    )}
                  </section>

                  <section className="event-detail-page-section">
                    <h3>{locale === "zh" ? "相关事件" : "Related Events"}</h3>
                    {selectedPlaceCurrentYearEvents.length ? (
                      <div className="place-year-event-strip">
                        {selectedPlaceCurrentYearEvents.map((event) => (
                          <button key={`place-current-${event.id}`} type="button" onClick={() => selectHistoricalEvent(event)}>
                            <span>{formatYearRange(event)}</span>
                            {getEventDisplayTitle(event, locale).primary}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p>{locale === "zh" ? "本年暂无已绑定事件；下方显示当前时期附近事件。" : "No linked events in this exact year; nearby period events are listed below."}</p>
                    )}
                    {selectedPlaceEvents.length ? (
                      <div className="place-related-grid">
                        {selectedPlaceEvents.map((event) => {
                          const eventTitle = getEventDisplayTitle(event, locale);
                          return (
                            <button className="place-related-card" key={event.id} type="button" onClick={() => selectHistoricalEvent(event)}>
                              <span>{formatYearRange(event)} · {eventImportanceLabels[getEventImportance(event)]}</span>
                              <strong>{eventTitle.primary}</strong>
                              <small>{event.locationName ?? event.places?.join("、") ?? "地点待补"} · {categoryLabels[event.category]}</small>
                              <p>{event.summary}</p>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p>{locale === "zh" ? "暂无匹配事件；可以切换年份，或从史料证据继续查找。" : "No matched events yet."}</p>
                    )}
                  </section>

                  <section className="event-detail-page-section">
                    <h3>{locale === "zh" ? "人物节点" : "People Notes"}</h3>
                    {selectedPlaceCurrentYearLifeEvents.length ? (
                      <div className="place-year-event-strip">
                        {selectedPlaceCurrentYearLifeEvents.map((lifeEvent) => {
                          const person = personIndexItems.find((item) => item.id === lifeEvent.personId);
                          return (
                            <button key={`place-current-life-${lifeEvent.id}`} type="button" onClick={() => openPersonProfile(lifeEvent.personId)}>
                              <span>{lifeEvent.displayYear}</span>
                              {person?.name ?? lifeEvent.personId}：{lifeEvent.title}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p>{locale === "zh" ? "本年暂无已绑定人物节点；下方显示当前时期附近人物节点。" : "No linked people notes in this exact year; nearby period notes are listed below."}</p>
                    )}
                    {selectedPlaceLifeEvents.length ? (
                      <div className="person-life-timeline place-life-timeline">
                        {selectedPlaceLifeEvents.map((lifeEvent) => {
                          const person = personIndexItems.find((item) => item.id === lifeEvent.personId);
                          const linkedEvent = lifeEvent.relatedEventIds
                            .map((eventId) => events.find((event) => event.id === eventId))
                            .find((event): event is HistoricalEvent => Boolean(event));
                          return (
                            <button
                              className="place-life-event"
                              key={lifeEvent.id}
                              type="button"
                              onClick={() => linkedEvent ? selectHistoricalEvent(linkedEvent) : openPersonProfile(lifeEvent.personId)}
                            >
                              <span>{lifeEvent.displayYear}</span>
                              <strong>{person?.name ?? lifeEvent.personId}：{lifeEvent.title}</strong>
                              <small>{lifeEvent.summary}</small>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p>{locale === "zh" ? "暂无直接匹配人物节点。" : "No matched person notes yet."}</p>
                    )}
                  </section>
                </article>

                <aside className="event-detail-side place-detail-side">
                  <section>
                    <h3>{locale === "zh" ? "相关人物" : "People"}</h3>
                    <div className="event-detail-person-list">
                      {selectedPlacePeople.length ? (
                        selectedPlacePeople.map((person) => (
                          <button key={person.id} type="button" onClick={() => openPersonProfile(person.id)}>
                            <strong>{person.name}</strong>
                            <span>{person.life ?? (locale === "zh" ? "生卒未详" : "life unknown")}</span>
                            <small>{person.primaryPolity} · {personIndexEventCounts.get(person.id) ?? 0} {locale === "zh" ? "事件" : "events"}</small>
                          </button>
                        ))
                      ) : (
                        <p>{locale === "zh" ? "暂无人物绑定。" : "No linked people."}</p>
                      )}
                    </div>
                  </section>

                  <section>
                    <h3>{locale === "zh" ? "关联地点" : "Related Places"}</h3>
                    <div className="event-detail-chip-list place-neighbor-list">
                      {selectedPlaceRelatedBlocks.length ? (
                        selectedPlaceRelatedBlocks.map(({ block, control, displayName, eventCount }) => (
                          <button key={block.id} type="button" onClick={() => openChinaPlaceDetail(block.id)}>
                            {displayName}
                            <small>{control?.controller ?? (locale === "zh" ? "控制方待补" : "controller TBD")} · {eventCount} {locale === "zh" ? "事件" : "events"}</small>
                          </button>
                        ))
                      ) : (
                        <p>{locale === "zh" ? "暂无同级地点绑定。" : "No peer places linked yet."}</p>
                      )}
                    </div>
                  </section>

                  <section>
                    <h3>{locale === "zh" ? "地块来源" : "Map Sources"}</h3>
                    <div className="event-detail-chip-list">
                      {selectedPlaceBlock.sources.length ? (
                        selectedPlaceBlock.sources.map((source) => <span key={source}>{source}</span>)
                      ) : (
                        <p>{locale === "zh" ? "待补充地图来源。" : "Map sources pending."}</p>
                      )}
                    </div>
                  </section>

                  <section>
                    <h3>{locale === "zh" ? "出处" : "Sources"}</h3>
                    <div className="source-list">
                      {selectedPlaceSourceRefs.length ? (
                        selectedPlaceSourceRefs.map((ref, index) => (
                          <article className="source-item" key={`place-source-${index}-${ref.sourceId}-${ref.locator ?? ""}`}>
                            <SourceRefLink className="source-title-link" sourceRef={ref} />
                            <SourceExcerpt quote={ref.quote} />
                          </article>
                        ))
                      ) : (
                        <p>{locale === "zh" ? "暂无事件或人物节点出处。" : "No event or person sources yet."}</p>
                      )}
                    </div>
                  </section>

                  <section>
                    <h3>{locale === "zh" ? "资料范围" : "Data Scope"}</h3>
                    <p>
                      {locale === "zh"
                        ? "本页汇总当前已经标注到该地名附近的事件、人物节点和出处；没有出现在列表中，不代表该地没有相关史事。"
                        : "This page summarizes currently linked events, people notes, and sources near this place name."}
                    </p>
                  </section>
                </aside>
              </div>
            ) : isChinaPlaceLayerAvailableForPeriod && placeDataStatus !== "ready" ? (
              <DataLoadState status={placeDataStatus} label={locale === "zh" ? "地块" : "places"} locale={locale} />
            ) : (
              <div className="empty-state">
                {isChinaPlaceLayerAvailableForPeriod
                  ? (locale === "zh" ? "当前没有可用的郡县/省份地块。" : "No commandery/province blocks are available.")
                  : (locale === "zh"
                    ? `当前时间段（${formatHistoricalYear(yearMin)}-${formatHistoricalYear(yearMax)}）暂未接入郡县/省份图层；不会显示 ${chinaPlaceLayerRangeLabel} 的地块、控制权变更或来源。`
                    : `No commandery/province layer is connected for ${formatHistoricalYear(yearMin)}-${formatHistoricalYear(yearMax)}; blocks, control records, and sources from ${chinaPlaceLayerRangeLabel} are hidden.`)}
              </div>
            )}
            </div>
          </section>
        ) : page === "events" ? (
          <section className="event-index-stage" aria-label={locale === "zh" ? "事件索引" : "Event index"}>
            <div className="event-index-summary">
              <div>
                <p className="kicker">{locale === "zh" ? "事件索引" : "Event Index"}</p>
                <h2>{locale === "zh" ? "按年份查看独立事件" : "Independent events grouped by year"}</h2>
                <p>
                  {locale === "zh"
                    ? `${detailPeriodContext.title} · ${formatHistoricalYear(yearMin)} 至 ${formatHistoricalYear(yearMax)}。同一年保留不同人物、地点和行动下的独立事件；选择具体事件后再进入详情。`
                    : `${detailPeriodContext.title} · ${formatHistoricalYear(yearMin)} to ${formatHistoricalYear(yearMax)}. Distinct events remain separate within each year; select one to open its detail.`}
                </p>
              </div>
              <div className="event-index-metrics">
                <div>
                  <span>{locale === "zh" ? "事件" : "Events"}</span>
                  <strong>{eventsStatus === "ready" ? eventIndexEvents.length : "…"}</strong>
                </div>
                <div>
                  <span>{locale === "zh" ? "有事件年份" : "Years"}</span>
                  <strong>{eventsStatus === "ready" ? eventIndexYearGroups.length : "…"}</strong>
                </div>
                <div>
                  <span>{locale === "zh" ? "涉及人物" : "People"}</span>
                  <strong>{eventsStatus === "ready" ? eventIndexPeopleCount : "…"}</strong>
                </div>
              </div>
            </div>

            {normalizedQuery && (
              <div className="event-index-query-note">
                <Search size={16} aria-hidden="true" />
                <span>{locale === "zh" ? `正在筛选“${query.trim()}”` : `Filtering “${query.trim()}”`}</span>
                <button type="button" onClick={() => setQuery("")}>{locale === "zh" ? "清除" : "Clear"}</button>
              </div>
            )}

            {eventIndexYearGroups.length ? (
              <div className="event-index-timeline">
                {eventIndexYearGroups.map((group) => (
                  <section
                    className={`event-index-year-group ${group.year === year ? "current" : ""}`}
                    data-event-year={group.year}
                    key={group.year}
                  >
                    <header className="event-index-year-heading">
                      <strong>{formatHistoricalYear(group.year)}</strong>
                      <span>{group.events.length} {locale === "zh" ? "事件" : "events"}</span>
                    </header>
                    <div className="event-index-year-events">
                      {group.events.map((event) => {
                        const eventTitle = getEventDisplayTitle(event, locale);
                        const peopleLabel = event.people.slice(0, 4).join("、");
                        return (
                          <button
                            className="event-index-card"
                            data-event-id={event.id}
                            key={event.id}
                            type="button"
                            onClick={() => selectHistoricalEvent(event)}
                          >
                            <span className="event-index-card-type">{categoryLabels[event.category]}</span>
                            <strong>{eventTitle.primary}</strong>
                            {eventTitle.secondary && <small>{eventTitle.secondary}</small>}
                            <p>{event.summary}</p>
                            <span className="event-index-card-meta">
                              <UsersRound size={14} aria-hidden="true" />
                              {peopleLabel || (locale === "zh" ? "集体主体或人物待绑定" : "Collective or unbound people")}
                              {event.people.length > 4 ? ` +${event.people.length - 4}` : ""}
                            </span>
                            <span className="event-index-card-meta">
                              <MapPinned size={14} aria-hidden="true" />
                              {event.locationName || event.places?.[0] || (locale === "zh" ? "地点待补" : "Location pending")}
                            </span>
                            <span className="event-index-card-footer">
                              <span>{formatYearRange(event)}</span>
                              <span>{event.relatedEvents.length} {locale === "zh" ? "相关事件" : "related"}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : eventsStatus !== "ready" ? (
              <DataLoadState status={eventsStatus} label={locale === "zh" ? "事件" : "events"} locale={locale} />
            ) : (
              <div className="empty-state">
                {locale === "zh" ? "当前时期没有匹配事件。可清除搜索词或返回时期总览。" : "No matching events in this period. Clear the search or return to the period overview."}
              </div>
            )}
          </section>
        ) : page === "event-detail" ? (
          <section className="event-detail-stage" aria-label={locale === "zh" ? "事件详情" : "Event detail"}>
            <div className="event-detail-hero">
              <div>
                <p className="kicker">{locale === "zh" ? "事件详情" : "Event Detail"}</p>
                <h2>{selectedEventTitle.primary}</h2>
                {selectedEventTitle.secondary && <p className="detail-subtitle">{selectedEventTitle.secondary}</p>}
                <p>{selectedEventDetail?.overview ?? selectedEvent.summary}</p>
              </div>
              <div className="event-detail-actions">
                <button type="button" onClick={openEventIndex}>
                  <CalendarDays size={16} aria-hidden="true" />
                  {locale === "zh" ? "事件索引" : "Event Index"}
                </button>
                <button type="button" onClick={() => openEventEvidence(selectedEvent)}>
                  <BookOpen size={16} aria-hidden="true" />
                  {locale === "zh" ? "史料证据" : "Evidence"}
                </button>
                <button type="button" onClick={() => openEvidenceGraph(selectedEvent)}>
                  <Network size={16} aria-hidden="true" />
                  {locale === "zh" ? "证据图谱" : "Evidence Graph"}
                </button>
                <button type="button" onClick={() => openEventMapContext(selectedEvent)}>
                  <MapPinned size={16} aria-hidden="true" />
                  {locale === "zh" ? "地图上下文" : "Map Context"}
                </button>
                {battleOfEvent(selectedEvent.id) && (
                  <button type="button" onClick={() => startJourney(battleOfEvent(selectedEvent.id)!.mode)}>
                    <Swords size={16} aria-hidden="true" />
                    {locale === "zh" ? `推演 · ${battleOfEvent(selectedEvent.id)!.name.zh}` : `Play · ${battleOfEvent(selectedEvent.id)!.name.en}`}
                  </button>
                )}
                {selectedEventPrimaryPlaceBlock && (
                  <button type="button" onClick={() => openChinaPlaceDetail(selectedEventPrimaryPlaceBlock.id)}>
                    <Compass size={16} aria-hidden="true" />
                    {locale === "zh" ? "地点详情" : "Place Detail"}
                  </button>
                )}
              </div>
            </div>

            <div className="event-detail-page-layout">
              <article className="event-detail-main">
                <div className="event-detail-facts-row">
                  <EvidenceField label={locale === "zh" ? "时间" : "Time"} value={formatYearRange(selectedEvent)} />
                  <EvidenceField label={locale === "zh" ? "地点" : "Location"} value={selectedEvent.locationName || selectedEvent.places?.join("、") || (locale === "zh" ? "待补" : "TBD")} />
                  <EvidenceField label={locale === "zh" ? "区域" : "Region"} value={regions.find((region) => region.id === selectedEvent.region)?.label ?? selectedEvent.region} />
                  <EvidenceField label={locale === "zh" ? "类型" : "Type"} value={categoryLabels[selectedEvent.category]} />
                  <EvidenceField label={locale === "zh" ? "可信度" : "Confidence"} value={getConfidenceLabel(selectedEvent.confidence)} />
                  <EvidenceField label={locale === "zh" ? "政权/阵营" : "Polities"} value={<CompactEvidenceList values={selectedEvent.polities} />} />
                </div>

                <section className="event-detail-page-section lead">
                  <h3>{locale === "zh" ? "事件概要" : "Overview"}</h3>
                  <p>{selectedEvent.summary}</p>
                </section>

                <section className="event-detail-page-section">
                  <h3>{locale === "zh" ? "起因 / 背景" : "Causes / Background"}</h3>
                  {hasDetailItems(selectedEventDetail?.background) ? (
                    <ol>
                      {selectedEventDetail!.background!.map((item, index) => (
                        <li key={`event-detail-bg-${index}-${item}`}>{item}</li>
                      ))}
                    </ol>
                  ) : (
                    <p>{locale === "zh" ? "当前资料尚未拆出独立背景段，先以概要作为背景线索。" : "No separate background notes yet; using the overview as context."}</p>
                  )}
                </section>

                <section className="event-detail-page-section">
                  <h3>{locale === "zh" ? "经过" : "Process"}</h3>
                  {hasDetailItems(selectedEventDetail?.process) ? (
                    <ol>
                      {selectedEventDetail!.process!.map((item, index) => (
                        <li key={`event-detail-process-${index}-${item}`}>{item}</li>
                      ))}
                    </ol>
                  ) : (
                    <p>{locale === "zh" ? "当前资料尚未拆出逐步经过，可从史料证据继续补充。" : "No step-by-step process notes yet; continue from evidence."}</p>
                  )}
                </section>

                <div className="event-detail-two-columns">
                  <section className="event-detail-page-section">
                    <h3>{locale === "zh" ? "结果" : "Result"}</h3>
                    {hasDetailItems(selectedEventDetail?.result) ? (
                      <ul>
                        {selectedEventDetail!.result!.map((item, index) => (
                          <li key={`event-detail-result-${index}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>{locale === "zh" ? "待补结构化结果。" : "Structured result pending."}</p>
                    )}
                  </section>

                  <section className="event-detail-page-section">
                    <h3>{locale === "zh" ? "影响" : "Impact"}</h3>
                    {hasDetailItems(selectedEventDetail?.impact) ? (
                      <ul>
                        {selectedEventDetail!.impact!.map((item, index) => (
                          <li key={`event-detail-impact-${index}-${item}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>{locale === "zh" ? "待补后续影响。" : "Impact notes pending."}</p>
                    )}
                  </section>
                </div>

                <section className="event-detail-page-section">
                  <h3>{locale === "zh" ? "史料说明与不确定性" : "Sources and Uncertainty"}</h3>
                  <div className="event-detail-two-columns">
                    <div>
                      <strong>{locale === "zh" ? "史料说明" : "Source Notes"}</strong>
                      {hasDetailItems(selectedEventDetail?.sourceNotes) ? (
                        <ul>
                          {selectedEventDetail!.sourceNotes!.map((item, index) => (
                            <li key={`event-detail-source-note-${index}-${item}`}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>{locale === "zh" ? "暂无单独史料说明。" : "No separate source notes."}</p>
                      )}
                    </div>
                    <div>
                      <strong>{locale === "zh" ? "不确定性" : "Uncertainty"}</strong>
                      {hasDetailItems(selectedEventDetail?.uncertainty) ? (
                        <ul>
                          {selectedEventDetail!.uncertainty!.map((item, index) => (
                            <li key={`event-detail-uncertainty-${index}-${item}`}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>{locale === "zh" ? "当前未标注明显争议。" : "No explicit uncertainty marked."}</p>
                      )}
                    </div>
                  </div>
                </section>
              </article>

              <aside className="event-detail-side">
                <section>
                  <h3>{locale === "zh" ? "相关人物" : "People"}</h3>
                  <div className="event-detail-person-list">
                    {selectedEventPersonIds.length ? (
                      selectedEventPersonIds.map((personId) => {
                        const person = personIndexItems.find((item) => item.id === personId);
                        return (
                          <button key={personId} type="button" onClick={() => openPersonProfile(personId)}>
                            <strong>{person?.name ?? personId}</strong>
                            {person && (
                              <>
                                <span>{person.life ?? (locale === "zh" ? "生卒未详" : "life unknown")}</span>
                                <small>{person.primaryPolity} · {personIndexEventCounts.get(person.id) ?? 0} {locale === "zh" ? "事件" : "events"}</small>
                              </>
                            )}
                          </button>
                        );
                      })
                    ) : selectedEvent.people.length ? (
                      selectedEvent.people.map((person) => <span key={person}>{person}</span>)
                    ) : (
                      <p>{locale === "zh" ? "暂无人物绑定。" : "No linked people."}</p>
                    )}
                  </div>
                </section>

                <section>
                  <h3>{locale === "zh" ? "相关地点" : "Places"}</h3>
                  <div className="event-detail-chip-list">
                    {selectedEventPlaceLinks.length ? (
                      selectedEventPlaceLinks.map((placeLink) => placeLink.block ? (
                        <button
                          className={`event-place-chip place-role-${getEventPlaceRoleStrength(placeLink.role)}`}
                          key={placeLink.block.id}
                          type="button"
                          onClick={() => openChinaPlaceDetail(placeLink.block!.id)}
                        >
                          <span>{placeLink.label}{placeLink.control?.controller ? ` · ${placeLink.control.controller}` : ""}</span>
                          <small>{getEventPlaceRoleLabel(placeLink.role, locale)}</small>
                        </button>
                      ) : (
                        <span
                          className={`event-place-chip place-role-${getEventPlaceRoleStrength(placeLink.role)}`}
                          key={`${placeLink.label}-${placeLink.role}`}
                        >
                          <span>{placeLink.label}</span>
                          <small>{getEventPlaceRoleLabel(placeLink.role, locale)}</small>
                        </span>
                      ))
                    ) : (
                      <p>{locale === "zh" ? "暂无地点绑定。" : "No linked places."}</p>
                    )}
                  </div>
                </section>

                <section>
                  <h3>{locale === "zh" ? "相关事件" : "Related Events"}</h3>
                  <div className="related-list">
                    {relatedEvents.length ? (
                      relatedEvents.map((event) => (
                        <button key={event.id} type="button" onClick={() => selectHistoricalEvent(event)}>
                          <span>{formatYearRange(event)}</span>
                          <strong>{getEventDisplayTitle(event, locale).primary}</strong>
                          {selectedRelatedEventRefs.get(event.id) && (
                            <small title={selectedRelatedEventRefs.get(event.id)!.basis}>
                              {getRelatedEventRelationLabel(selectedRelatedEventRefs.get(event.id)!.relationType, locale)}
                            </small>
                          )}
                        </button>
                      ))
                    ) : (
                      <p>{locale === "zh" ? "暂无关联事件。" : "No related events."}</p>
                    )}
                  </div>
                </section>

                <section>
                  <h3>{locale === "zh" ? "出处" : "Sources"}</h3>
                  <div className="source-list">
                    {selectedEventSourceRefs.length ? (
                      selectedEventSourceRefs.map((ref, index) => (
                        <article className="source-item" key={`event-detail-source-${index}-${ref.sourceId}-${ref.locator ?? ""}`}>
                          <SourceRefLink className="source-title-link" sourceRef={ref} />
                          <SourceExcerpt quote={ref.quote} />
                        </article>
                      ))
                    ) : selectedEvent.sources.length ? (
                      selectedEvent.sources.map((source, index) => (
                        <article className="source-item" key={`event-detail-source-string-${index}-${source}`}>
                          <strong>{source}</strong>
                        </article>
                      ))
                    ) : (
                      <p>{locale === "zh" ? "待补充出处。" : "Sources pending."}</p>
                    )}
                  </div>
                </section>
              </aside>
            </div>
          </section>
        ) : page === "person-detail" ? (
          peopleDataStatus !== "ready" ? (
            <DataLoadState status={peopleDataStatus} label={locale === "zh" ? "人物" : "people"} locale={locale} />
          ) : selectedPerson?.id === "cao-cao" ? (
            <CaoFamilyAtlas
              year={year}
              onOpenPerson={openPersonDetailPanel}
              onOpenPeopleIndex={openPeopleIndex}
              onOpenEvidence={() => openEvidenceSearch(selectedPerson.name, "china")}
              onOpenGraph={() => openPersonEvidenceGraph(selectedPerson.id)}
            />
          ) : (
            <section className="person-detail-stage" aria-label={locale === "zh" ? "人物详情" : "Person detail"}>
            <div className="person-detail-hero">
              <div>
                <p className="kicker">{locale === "zh" ? "人物详情" : "Person Detail"}</p>
                <h2>
                  {selectedPersonIndexItem?.name ?? (locale === "zh" ? "选择人物" : "Select a person")}
                  {selectedPerson?.courtesyName ? ` · ${selectedPerson.courtesyName}` : ""}
                </h2>
                <p>
                  {selectedPerson?.summary ??
                    (locale === "zh"
                      ? "从左侧搜索或筛选人物。若从地图、事件或史料进入，会优先锁定当前选择的人物。"
                      : "Search or filter people on the left. Entering from a map, event, or source keeps the current selection first.")}
                </p>
              </div>
              <div className="person-detail-actions">
                <button type="button" onClick={openPeopleIndex}>
                  <UsersRound size={16} aria-hidden="true" />
                  {locale === "zh" ? "人物索引" : "People Index"}
                </button>
                {selectedPersonIndexItem && (
                  <button
                    type="button"
                    onClick={() => openEvidenceSearch(selectedPersonIndexItem.name, selectedPersonIndexItem.region === "all" ? "all" : selectedPersonIndexItem.region)}
                  >
                    <BookOpen size={16} aria-hidden="true" />
                    {locale === "zh" ? "史料" : "Sources"}
                  </button>
                )}
                {selectedPerson && (
                  <button type="button" onClick={() => openPersonEvidenceGraph(selectedPerson.id)}>
                    <Network size={16} aria-hidden="true" />
                    {locale === "zh" ? "图谱" : "Graph"}
                  </button>
                )}
                {activeSelectedPersonId && agePersonById.has(activeSelectedPersonId) && (
                  <button
                    type="button"
                    onClick={() => {
                      addAgePerson(activeSelectedPersonId);
                      setPage("age");
                    }}
                  >
                    <CalendarDays size={16} aria-hidden="true" />
                    {locale === "zh" ? "年龄对比" : "Age"}
                  </button>
                )}
              </div>
            </div>

            {timelineDock}

            <div className="person-detail-layout">
              <aside className="person-detail-browser">
                <label className="person-detail-search">
                  <Search size={17} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label={locale === "zh" ? "搜索人物、字、势力或角色" : "Search people, names, polities, or roles"}
                    placeholder={locale === "zh" ? "搜索人物、字、势力、角色" : "Search people, names, polities, roles"}
                  />
                </label>
                <button
                  className={`scope-toggle ${personPeriodScopeLocked ? "active" : ""}`}
                  type="button"
                  onClick={() => setPersonPeriodScopeLocked((current) => !current)}
                >
                  {personPeriodScopeLocked
                    ? (locale === "zh" ? `当前时期：${activeScopeLabel}` : `Current period: ${activeScopeLabel}`)
                    : (locale === "zh" ? "全部人物" : "All people")}
                </button>
                <details className="person-filter-disclosure">
                  <summary>
                    <Grid3x3 size={16} aria-hidden="true" />
                    <span>{locale === "zh" ? "筛选人物" : "Filter people"}</span>
                    <small>{visiblePersonIndex.length}</small>
                  </summary>
                  <div className="person-filter-content">
                    <span className="person-filter-caption">{locale === "zh" ? "人物分组" : "Person groups"}</span>
                    <div className="person-filter-bar compact" role="group" aria-label={t.peoplePage.filterAria}>
                      {personIndexFilters.map((filter) => (
                        <button
                          className={`person-filter-button ${personIndexFilter === filter.id ? "selected" : ""}`}
                          data-person-filter={filter.id}
                          key={filter.id}
                          type="button"
                          onClick={() => setPersonIndexFilter(filter.id)}
                        >
                          <span>{filter.label}</span>
                          <small>{personIndexCounts[filter.id]}</small>
                        </button>
                      ))}
                    </div>
                    <span className="person-filter-caption">{locale === "zh" ? "人物性质" : "Person roles"}</span>
                    <div className="person-filter-bar compact person-role-filter-bar" role="group" aria-label={locale === "zh" ? "人物性质筛选" : "Person role filter"}>
                      {personRoleFilters.map((filter) => (
                        <button
                          className={`person-filter-button ${personRoleFilter === filter.id ? "selected" : ""}`}
                          data-person-role-filter={filter.id}
                          key={filter.id}
                          type="button"
                          onClick={() => setPersonRoleFilter(filter.id)}
                        >
                          <span>{filter.label}</span>
                          <small>{personRoleCounts[filter.id]}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                </details>
                <div className="person-detail-result-list">
                  <div className="person-event-heading">
                    <UsersRound size={16} aria-hidden="true" />
                    <span>{normalizedQuery ? (locale === "zh" ? "搜索结果" : "Search Results") : (locale === "zh" ? "推荐人物" : "Recommended")}</span>
                    <strong>{personDetailSearchResults.length}</strong>
                  </div>
                  {personDetailSearchResults.length ? (
                    personDetailSearchResults.map((person) => (
                      <button
                        className={`person-result ${activeSelectedPersonId === person.id ? "selected" : ""}`}
                        data-person-id={person.id}
                        key={person.id}
                        type="button"
                        onClick={() => openPersonDetailPanel(person.id)}
                      >
                        <span>{person.name}</span>
                        <small>{[person.life ?? (locale === "zh" ? "生卒未详" : "life unknown"), person.primaryPolity].filter(Boolean).join(" · ")}</small>
                      </button>
                    ))
                  ) : (
                    <div className="empty-state">{t.peoplePage.empty}</div>
                  )}
                </div>
              </aside>

              <article className="person-detail-main">
                {selectedPerson ? (
                  <>
                    <section className="person-detail-card person-detail-overview">
                      <div className="person-card-header">
                        <div>
                          <span>{locale === "zh" ? "人物档案" : "Profile"}</span>
                          <h4>
                            {selectedPerson.name}
                            {selectedPerson.courtesyName ? ` · ${selectedPerson.courtesyName}` : ""}
                          </h4>
                        </div>
                        <div className="person-card-actions">
                          <strong>{selectedPerson.life ?? (locale === "zh" ? "生卒未详" : "life unknown")}</strong>
                          <button type="button" onClick={() => openPersonEvidenceGraph(selectedPerson.id)}>
                            {locale === "zh" ? "图谱" : "Graph"}
                          </button>
                        </div>
                      </div>
                      <p>{selectedPerson.summary}</p>
                      <div className="person-meta">
                        <span>{selectedPerson.primaryPolity}</span>
                        {selectedPerson.roles.map((role, index) => (
                          <span key={`${selectedPerson.id}-person-detail-role-${index}-${role}`}>{role}</span>
                        ))}
                      </div>
                      <div className="person-stats">
                        <div>
                          <span>{locale === "zh" ? "生平节点" : "Life Events"}</span>
                          <strong>{selectedPersonLifeEvents.length}</strong>
                        </div>
                        <div>
                          <span>{locale === "zh" ? "人物关系" : "Relations"}</span>
                          <strong>{selectedPersonRelations.length}</strong>
                        </div>
                        <div>
                          <span>{locale === "zh" ? "参与事件" : "Events"}</span>
                          <strong>{selectedPersonDirectEvents.length}</strong>
                        </div>
                      </div>
                    </section>

                    <section className="person-detail-card">
                      <div className="person-event-heading">
                        <CalendarDays size={16} aria-hidden="true" />
                        <span>{locale === "zh" ? `${year} 年节点` : `${year} CE Context`}</span>
                        <strong>{selectedPersonCurrentYearLifeEvents.length + selectedPersonCurrentYearEvents.length}</strong>
                      </div>
                      <div className="person-current-year-grid">
                        {selectedPersonCurrentYearLifeEvents.length ? (
                          selectedPersonCurrentYearLifeEvents.map((lifeEvent) => {
                            const linkedEvent = lifeEvent.relatedEventIds
                              .map((eventId) => events.find((event) => event.id === eventId))
                              .find((event): event is HistoricalEvent => Boolean(event));
                            const content = (
                              <>
                                <span>{lifeEvent.displayYear}</span>
                                <strong>{lifeEvent.title}</strong>
                                <p>{lifeEvent.summary}</p>
                              </>
                            );

                            return linkedEvent ? (
                              <button
                                className="person-current-year-item event"
                                key={lifeEvent.id}
                                type="button"
                                onClick={() => selectHistoricalEvent(linkedEvent)}
                              >
                                {content}
                              </button>
                            ) : (
                              <div className="person-current-year-item" key={lifeEvent.id}>
                                {content}
                              </div>
                            );
                          })
                        ) : (
                          <div className="person-current-year-item muted">
                            <span>{locale === "zh" ? "生平" : "Life"}</span>
                            <strong>{locale === "zh" ? "本年暂无已整理生平节点" : "No recorded life event this year"}</strong>
                            <p>{locale === "zh" ? "移动时间条或查看下方完整生平年表。" : "Move the timeline or review the full life timeline below."}</p>
                          </div>
                        )}
                        {selectedPersonCurrentYearEvents.map((event) => (
                          <button className="person-current-year-item event" key={event.id} type="button" onClick={() => selectHistoricalEvent(event)}>
                            <span>{formatYearRange(event)}</span>
                            <strong>{getEventDisplayTitle(event, locale).primary}</strong>
                            <p>{event.summary}</p>
                          </button>
                        ))}
                      </div>
                    </section>

                    <section className="person-detail-card">
                      <div className="person-event-heading">
                        <CalendarDays size={16} aria-hidden="true" />
                        <span>{locale === "zh" ? "生平年表" : "Life Timeline"}</span>
                        <strong>{selectedPersonLifeEvents.length}</strong>
                      </div>
                      <div className="person-life-timeline">
                        {selectedPersonLifeEvents.length ? (
                          selectedPersonLifeEvents.map((lifeEvent) => {
                            const linkedEvent = lifeEvent.relatedEventIds
                              .map((eventId) => events.find((event) => event.id === eventId))
                              .find((event): event is HistoricalEvent => Boolean(event));

                            return (
                              <PersonLifeEventCard
                                key={lifeEvent.id}
                                lifeEvent={lifeEvent}
                                linkedEvent={linkedEvent}
                                selectedEventId={selectedEvent.id}
                                onSelectEvent={selectHistoricalEvent}
                              />
                            );
                          })
                        ) : (
                          <p>{locale === "zh" ? "待补充生平年表" : "Life timeline pending."}</p>
                        )}
                      </div>
                    </section>

                    <section className="person-detail-card">
                      <div className="relation-heading">
                        <Network size={16} aria-hidden="true" />
                        <span>{locale === "zh" ? "关联人物" : "Related People"}</span>
                      </div>
                      {relationshipGraphNodes.length > 0 && (
                        <div className="relationship-graph" aria-label={`${selectedPerson.name}的人物关系图`}>
                          <svg className="relationship-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                            {relationshipGraphNodes.map((node) => (
                              <line
                                key={node.relation.id}
                                x1="50"
                                y1="50"
                                x2={node.x}
                                y2={node.y}
                                style={{ "--relation-color": getRelationColor(node.relation.type) } as React.CSSProperties}
                              />
                            ))}
                          </svg>
                          <div className="graph-node center">
                            <strong>{selectedPerson.name}</strong>
                            <small>{selectedPerson.primaryPolity}</small>
                          </div>
                          {relationshipGraphNodes.map((node) => (
                            <button
                              className="graph-node relation"
                              data-person-id={node.counterpartId}
                              key={node.relation.id}
                              type="button"
                              style={
                                {
                                  "--node-x": `${node.x}%`,
                                  "--node-y": `${node.y}%`,
                                  "--relation-color": getRelationColor(node.relation.type),
                                } as React.CSSProperties
                              }
                              onClick={() => openPersonProfile(node.counterpartId)}
                            >
                              <small>{getRelationTypeLabel(node.relation.type)}</small>
                              <strong>{node.counterpart?.name ?? node.counterpartId}</strong>
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="relationship-list">
                        {selectedPersonRelations.length ? (
                          selectedPersonRelations.map((relation) => {
                            const isSource = relation.sourcePersonId === selectedPerson.id;
                            const counterpartId = isSource ? relation.targetPersonId : relation.sourcePersonId;
                            const counterpart = chinaPersonById.get(counterpartId);

                            return (
                              <button
                                className="relationship-item"
                                data-person-relation-id={relation.id}
                                key={relation.id}
                                type="button"
                                onClick={() => openPersonProfile(counterpartId)}
                              >
                                <span className="relationship-title">
                                  <span>{getRelationTypeLabel(relation.type)}</span>
                                  <strong>{counterpart?.name ?? counterpartId}</strong>
                                </span>
                                {counterpart && (
                                  <span className="relationship-counterpart-meta">
                                    {getPersonRegionLabel(counterpart)} · {counterpart.primaryPolity}
                                  </span>
                                )}
                                <small>{formatYearSpan(relation.startYear, relation.endYear)}</small>
                                <span className="relationship-summary">{relation.summary}</span>
                              </button>
                            );
                          })
                        ) : (
                          <p>{locale === "zh" ? "待补充人物关系" : "Relations pending."}</p>
                        )}
                      </div>
                    </section>

                    <section className="person-detail-card">
                      <div className="person-event-heading">
                        <CircleDot size={16} aria-hidden="true" />
                        <span>{locale === "zh" ? "关联事件" : "Related Events"}</span>
                        <strong>
                          {selectedPersonDirectEvents.length}
                          {selectedPersonContextEvents.length > 0
                            ? ` + ${selectedPersonContextEvents.length} ${locale === "zh" ? "背景" : "context"}`
                            : ""}
                        </strong>
                      </div>
                      <div className="person-event-timeline">
                        {selectedPersonEvents.length ? (
                          selectedPersonEvents.map((event) => (
                            <button
                              className={`person-event-item ${personIsContextOnlyInEvent(event, selectedPerson.id) ? "context" : ""} ${event.id === selectedEvent.id ? "selected" : ""}`}
                              data-person-event-id={event.id}
                              key={event.id}
                              type="button"
                              onClick={() => selectHistoricalEvent(event)}
                            >
                              <span>{formatYearRange(event)}</span>
                              <strong>{getEventDisplayTitle(event, locale).primary}</strong>
                              <small>{event.locationName ?? (locale === "zh" ? "地点待补" : "location pending")}</small>
                              <span className="person-event-tags">
                                {personIsContextOnlyInEvent(event, selectedPerson.id) && (
                                  <span className="person-event-context-label">
                                    {locale === "zh" ? "背景提及" : "Context mention"}
                                  </span>
                                )}
                                <span>{categoryLabels[event.category]}</span>
                                {event.polities.slice(0, 2).map((polity, index) => (
                                  <span key={`${event.id}-person-detail-polity-${index}-${polity}`}>{polity}</span>
                                ))}
                              </span>
                            </button>
                          ))
                        ) : (
                          <p>{locale === "zh" ? "待补充人物事件" : "Related events pending."}</p>
                        )}
                      </div>
                    </section>

                    <section className="person-detail-card">
                      <PersonSourceMentionPanel mentions={selectedPersonSourceMentions} />
                    </section>
                  </>
                ) : (
                  <div className="empty-state">
                    {locale === "zh" ? "从左侧选择一个人物。" : "Select a person from the left."}
                  </div>
                )}
              </article>
            </div>
            </section>
          )
        ) : page === "evidence" ? (
          <section className="evidence-stage" aria-label={t.evidencePage.aria}>
            <div className="evidence-summary">
              <div>
                <p className="kicker">{t.evidencePage.kicker}</p>
                <h2>
                  {evidenceSearchTerm
                    ? `${t.evidencePage.searchTitle}: ${evidenceSearchTerm}`
                    : evidenceYearRangeLabel
                      ? `${t.evidencePage.title} · ${evidenceYearRangeLabel}`
                      : t.evidencePage.title}
                </h2>
                <p>{t.evidencePage.summary}</p>
              </div>
              <div className="evidence-quick-searches" aria-label={locale === "zh" ? "常用检索" : "Quick searches"}>
                <button type="button" onClick={() => openEventEvidence(selectedEvent)}>
                  {t.evidencePage.currentEvent}: {getEventDisplayTitle(selectedEvent, locale).primary}
                </button>
                {selectedPersonIndexItem && (
                  <button type="button" onClick={() => openEvidenceSearch(selectedPersonIndexItem.name, selectedPersonIndexItem.region === "all" ? "all" : selectedPersonIndexItem.region)}>
                    {t.evidencePage.currentPerson}: {selectedPersonIndexItem.name}
                  </button>
                )}
                {["高平陵", "关羽斩颜良", "陆抗病重上疏", "赤壁", "沙普尔", "瓦勒良", "Paikuli"].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      setEvidenceYearRange(null);
                    }}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            <label className="evidence-search-panel">
              <Search size={18} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setEvidenceYearRange(null);
                }}
                placeholder={locale === "zh" ? "搜索原文、事件、人物或出处，例如：官渡、曹操、资治通鉴" : "Search original text, events, people, or sources"}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setEvidenceYearRange(null);
                  }}
                >
                  {locale === "zh" ? "清空" : "Clear"}
                </button>
              )}
            </label>

            {evidenceYearRangeLabel && (
              <div className="context-scope-bar evidence-context-bar">
                <span>
                  {locale === "zh" ? "当前史料范围" : "Evidence scope"}：
                  <strong>{evidenceYearRangeLabel} · {evidenceRegionFilter === "all" ? t.evidencePage.all : (regions.find((region) => region.id === evidenceRegionFilter)?.label ?? evidenceRegionFilter)}</strong>
                </span>
                <button type="button" onClick={() => setEvidenceYearRange(null)}>
                  {locale === "zh" ? "取消年份范围" : "Clear year scope"}
                </button>
              </div>
            )}

            <div className="person-filter-bar" role="group" aria-label={t.evidencePage.regionFilterAria}>
              {(["all", ...worldComparisonRegionOrder] as EvidenceRegionFilter[]).map((filter) => {
                const region = filter === "all" ? null : regions.find((item) => item.id === filter);
                return (
                  <button
                    className={`person-filter-button ${evidenceRegionFilter === filter ? "selected" : ""}`}
                    key={filter}
                    type="button"
                    aria-pressed={evidenceRegionFilter === filter}
                    onClick={() => setEvidenceRegionFilter(filter)}
                  >
                    <span>{region?.label ?? t.evidencePage.all}</span>
                    <small>{evidenceRegionCounts[filter] ?? 0}</small>
                  </button>
                );
              })}
            </div>

            <div className="evidence-source-filter" role="group" aria-label={locale === "zh" ? "史书筛选" : "Source text filter"}>
              {evidenceSourceWorkFilters.map((filter) => (
                <button
                  className={`person-filter-button ${evidenceSourceWorkFilter === filter.id ? "selected" : ""}`}
                  key={filter.id}
                  type="button"
                  aria-pressed={evidenceSourceWorkFilter === filter.id}
                  onClick={() => setEvidenceSourceWorkFilter(filter.id)}
                >
                  <span>{filter.label[locale]}</span>
                </button>
              ))}
            </div>

            <div className="evidence-results">
              {evidenceStatus === "idle" ? (
                <div className="empty-state">{t.evidencePage.idle}</div>
              ) : evidenceStatus === "loading" ? (
                <div className="empty-state">{t.evidencePage.loading}</div>
              ) : evidenceStatus === "error" ? (
                <div className="empty-state">{t.evidencePage.error}</div>
              ) : evidenceDisplayItems.length ? (
                evidenceDisplayItems.map((item) => {
                  if (item.kind === "collapsed-event") {
                    const linkedEvent = findEvidenceLinkedEventByLabel(item.eventTitle, item.timeStart, item.regionId);
                    return (
                      <article className="evidence-card evidence-card-collapsed" key={`collapsed-event-${item.key}`}>
                        <div className="evidence-card-heading">
                          <div>
                            <span>{item.timeStart ?? (locale === "zh" ? "年代未详" : "undated")}</span>
                            <h3>{item.eventTitle}</h3>
                          </div>
                          <strong>{locale === "zh" ? "同事件证据" : "same event"}</strong>
                        </div>
                        <p>
                          {locale === "zh"
                            ? `还有 ${item.hiddenCount} 条同年同事件证据已折叠。打开事件可查看事件脉络，再回到史料继续查出处。`
                            : `${item.hiddenCount} more evidence cards for the same event and year are collapsed.`}
                        </p>
                        <div className="evidence-card-actions">
                          {linkedEvent && (
                            <button className="evidence-meta-action" type="button" onClick={() => selectHistoricalEvent(linkedEvent)}>
                              {t.evidencePage.openEvent}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  }

                  if (item.kind === "collapsed-source") {
                    return (
                      <article className="evidence-card evidence-card-collapsed" key={`collapsed-${item.key}`}>
                        <div className="evidence-card-heading">
                          <div>
                            <span>{item.timeStart ?? (locale === "zh" ? "年代未详" : "undated")}</span>
                            <h3>{item.sourceTitle}</h3>
                          </div>
                          <strong>{locale === "zh" ? "已折叠" : "collapsed"}</strong>
                        </div>
                        <p>
                          {locale === "zh"
                            ? `还有 ${item.hiddenCount} 段同卷同年原文已折叠。完整阅读请进入原文库。`
                            : `${item.hiddenCount} more passages from this source and year are collapsed. Open the source library for full text.`}
                        </p>
                        <div className="evidence-card-actions">
                          {isSourceLibrarySourceId(item.sourceId) && (
                            <button className="evidence-meta-action" type="button" onClick={() => openSourceLibrary(item.sourceId)}>
                              {locale === "zh" ? "查看本卷原文" : "Open source volume"}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  }

                  const result = item.result;
                  const linkedEvent = findEvidenceLinkedEvent(result);
                  const region = regions.find((item) => item.id === result.regionId);
                  const peopleByLabel = new Map<string, { label: string; personId: string | null }>();
                  result.entities
                    .filter((entity) => entity.entityType === "person")
                    .forEach((entity) => {
                      const personId = resolvePersonIndexId(entity.id);
                      peopleByLabel.set(entity.label, {
                        label: entity.label,
                        personId: personIndexItems.some((person) => person.id === personId) ? personId : null,
                      });
                    });
                  [...(result.peopleCore ?? []), ...(result.peopleMentioned ?? [])].forEach((label) => {
                    if (peopleByLabel.has(label)) {
                      return;
                    }
                    const lookupIds = getLookupKeysFromText(label).flatMap((key) => personIdsByLookupKey.get(key) ?? []);
                    const personId = lookupIds.find((id) => personIndexItems.some((person) => person.id === id)) ?? null;
                    peopleByLabel.set(label, { label, personId });
                  });
                  const relatedPeople = [...peopleByLabel.values()];
                  return (
                    <article className="evidence-card" key={result.id}>
                      <div className="evidence-card-heading">
                        <div>
                          <span>{region?.label ?? result.regionId ?? "未分区"} · {result.timeStart ?? "年代未详"}</span>
                          <h3>{result.title}</h3>
                        </div>
                        <strong>{result.topicId ?? "source"}</strong>
                      </div>
                      <p>{result.snippet}</p>
                      <div className="evidence-card-standard">
                        <EvidenceField label={t.evidencePage.source} value={[result.sourceTitle, result.locator].filter(Boolean).join(" · ")} />
                        <EvidenceField label={t.evidencePage.year} value={result.timeStart ?? (locale === "zh" ? "未定年" : "undated")} />
                        <EvidenceField
                          label={t.evidencePage.people}
                          value={relatedPeople.length ? (
                            <span className="evidence-chip-list">
                              {relatedPeople.slice(0, 8).map((person) => (
                                person.personId ? (
                                  <button key={person.label} type="button" onClick={() => openPersonProfile(person.personId!)}>
                                    {person.label}
                                  </button>
                                ) : (
                                  <span key={person.label}>{person.label}</span>
                                )
                              ))}
                              {relatedPeople.length > 8 && <span>+{relatedPeople.length - 8}</span>}
                            </span>
                          ) : null}
                        />
                        {(result.eventLabel || result.macroEvent) && <EvidenceField label={t.evidencePage.event} value={result.eventLabel ?? result.macroEvent} />}
                        <EvidenceField label={t.evidencePage.places} value={<CompactEvidenceList values={result.places} />} />
                        <EvidenceField label={t.evidencePage.confidence} value={result.confidence ? getConfidenceLabel(result.confidence) : (locale === "zh" ? "未标注" : "unmarked")} />
                        <EvidenceField label={t.evidencePage.dispute} value={result.disputeNote ?? (locale === "zh" ? "未标注" : "unmarked")} />
                      </div>
                      {(result.quote || result.translation) && (
                        <details className="evidence-source-detail">
                          <summary>{t.evidencePage.originalTranslation}</summary>
                          {result.quote && <blockquote>{result.quote}</blockquote>}
                          {result.translation && <p>{result.translation}</p>}
                        </details>
                      )}
                      <div className="evidence-card-actions">
                        {linkedEvent && (
                          <button
                            className="evidence-meta-action"
                            type="button"
                            onClick={() => selectHistoricalEvent(linkedEvent)}
                          >
                            {t.evidencePage.openEvent}
                          </button>
                        )}
                        {isSourceLibrarySourceId(result.sourceId) && (
                          <button className="evidence-meta-action" type="button" onClick={() => openSourceLibrary(result.sourceId)}>
                            {locale === "zh" ? "查看本卷原文" : "Open source volume"}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="empty-state">{t.evidencePage.noResults}</div>
              )}
            </div>
          </section>
        ) : page === "compare" ? (
          <section
            className="event-compare-stage"
            aria-label="事件对比"
            data-compare-type={eventCompareType}
            data-compare-count={displayedCompareEvents.length}
          >
            <div className="event-compare-summary">
              <div>
                <p className="kicker">事件对比</p>
                <h2>{year} 年同类事件对比</h2>
                <p>先选事件类型，再选择 2-3 个具体事件。不同类型不混比，概览性阶段条目不进入默认候选。</p>
              </div>
              <div className="age-index-metrics">
                <div>
                  <span>候选事件</span>
                  <strong>{compareCandidateEvents.length}</strong>
                </div>
                <div>
                  <span>已选对比</span>
                  <strong>{displayedCompareEvents.length}</strong>
                </div>
                <div>
                  <span>对比口径</span>
                  <strong>{eventCompareTypes.find((type) => type.id === eventCompareType)?.label}</strong>
                </div>
              </div>
            </div>

            <div className="event-compare-type-bar" role="group" aria-label="事件类型">
              {eventCompareTypes.map((type) => (
                <button
                  className={eventCompareType === type.id ? "selected" : ""}
                  key={type.id}
                  type="button"
                  aria-pressed={eventCompareType === type.id}
                  onClick={() => selectEventCompareType(type.id)}
                >
                  <strong>{type.label}</strong>
                  <span>{type.hint}</span>
                  <small>{compareCandidateCounts[type.id]}</small>
                </button>
              ))}
            </div>

            <div className="event-compare-filter-bar" aria-label="事件对比筛选">
              <label className="event-compare-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={eventCompareQuery}
                  placeholder="搜索事件、地点、人物、政权"
                  onChange={(event) => setEventCompareQuery(event.target.value)}
                />
              </label>
              <label>
                <span>起始</span>
                <input
                  type="number"
                  min={yearMin}
                  max={yearMax}
                  value={eventCompareStartYear}
                  onChange={(event) => setEventCompareStartYear(Number(event.target.value))}
                />
              </label>
              <label>
                <span>结束</span>
                <input
                  type="number"
                  min={yearMin}
                  max={yearMax}
                  value={eventCompareEndYear}
                  onChange={(event) => setEventCompareEndYear(Number(event.target.value))}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setEventCompareStartYear(Math.max(yearMin, year - 5));
                  setEventCompareEndYear(Math.min(yearMax, year + 5));
                }}
              >
                当前年前后 5 年
              </button>
              <button
                type="button"
                onClick={() => {
                  setEventCompareStartYear(yearMin);
                  setEventCompareEndYear(yearMax);
                }}
              >
                当前时期全段
              </button>
              <button
                type="button"
                onClick={() => setEventCompareScopeLocked((current) => !current)}
              >
                {eventCompareScopeLocked ? "取消区域限制" : "限制当前区域"}
              </button>
            </div>

            <div className="context-scope-bar">
              <span>
                当前范围：
                <strong>{compareStartYear}-{compareEndYear} 年 · {eventCompareScopeLocked ? activeScopeRegionLabel : "全部区域"}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setEventCompareScopeLocked(true);
                  setEventCompareStartYear(yearMin);
                  setEventCompareEndYear(yearMax);
                }}
              >
                套用当前时期和区域
              </button>
            </div>

            <div className="event-compare-workbench">
              <aside className="event-compare-picker">
                <header>
                  <span>{compareStartYear}-{compareEndYear} 年候选</span>
                  <strong>{eventCompareTypes.find((type) => type.id === eventCompareType)?.label}</strong>
                </header>
                <div className="event-compare-list">
                  {compareCandidateEvents.length ? (
                    compareCandidateEvents.slice(0, 18).map((event) => {
                      const region = regions.find((item) => item.id === event.region);
                      const isSelected = selectedCompareEventIds.includes(event.id);
                      return (
                        <article className={`event-compare-picker-item ${isSelected ? "selected" : ""}`} key={event.id}>
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => addCompareEvent(event)}
                          >
                            <span>{event.startYear} · {region?.label ?? event.region}</span>
                            <strong>{getEventDisplayTitle(event, locale).primary}</strong>
                            <small>{isSelected ? "再次点击取消选择" : "点击加入对比"} · {getComparableEventKind(event)} · {event.locationName ?? event.places?.[0] ?? "地点未标注"}</small>
                          </button>
                          <button className="event-card-link" type="button" onClick={() => selectHistoricalEvent(event)}>
                            详情
                          </button>
                        </article>
                      );
                    })
                  ) : (
                    <div className="event-compare-empty">
                      <strong>暂无同类候选</strong>
                      <span>调整年份或打开“含小事件”再试。</span>
                    </div>
                  )}
                </div>
              </aside>

              <div className="event-compare-board event-compare-arena" data-count={displayedCompareEvents.length}>
                {displayedCompareEvents.length ? (
                  <>
                    <div className="event-compare-axis" aria-hidden="true">
                      <small>{eventCompareTypes.find((type) => type.id === eventCompareType)?.label}</small>
                      <strong>
                        {displayedCompareEvents.length === 1
                          ? "待选对手"
                          : displayedCompareEvents.length === 2
                            ? "两方对观"
                            : "列国并观"}
                      </strong>
                      <span>{compareStartYear}-{compareEndYear}</span>
                    </div>
                    {displayedCompareEvents.map((event, index) => {
                      const region = regions.find((item) => item.id === event.region);
                      const fields = getEventCompareFields(event, eventCompareType);
                      const isManual = selectedCompareEventIds.includes(event.id);
                      const compareSlot = index === 0 ? "left" : index === 1 ? "right" : "third";
                      return (
                        <article
                          className="event-compare-detail-card"
                          data-region={event.region}
                          data-slot={compareSlot}
                          key={event.id}
                          style={{ "--accent": region?.accent ?? "#b94f32" } as React.CSSProperties}
                        >
                          <header>
                            <div>
                              <span>{region?.label ?? event.region} · {formatYearRange(event)}</span>
                              <h3>{getEventDisplayTitle(event, locale).primary}</h3>
                            </div>
                            {isManual && (
                              <button type="button" onClick={() => removeCompareEvent(event.id)} aria-label={`移除对比：${getEventDisplayTitle(event, locale).primary}`}>
                                <X size={16} aria-hidden="true" />
                              </button>
                            )}
                          </header>
                          <div className="event-compare-field-grid">
                            {fields.map((field) => (
                              <div className={field.label === "结果" || field.label === "影响" || field.label === "后果" || field.label === "政策/行动" || field.label === "交涉内容" ? "wide" : ""} key={`${event.id}-${field.label}`}>
                                <span>{field.label}</span>
                                <p>{field.value}</p>
                              </div>
                            ))}
                          </div>
                          <div className="event-compare-actions">
                            <button className="event-card-link" type="button" onClick={() => openEventEvidence(event)}>
                              史料
                            </button>
                            <button className="event-card-link" type="button" onClick={() => selectHistoricalEvent(event)}>
                              打开事件
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </>
                ) : (
                  <div className="event-compare-empty">
                    <strong>选择左侧事件开始对比</strong>
                    <span>同类事件最多保留 3 个，便于横向看地点、人物、结果和影响。</span>
                  </div>
                )}
              </div>
            </div>
          </section>
        ) : page === "age" ? (
          <section className="age-comparison-stage" aria-label={t.agePage.aria}>
            <div className="age-comparison-summary">
              <div>
                <p className="kicker">{t.agePage.kicker}</p>
                <h2>{year} {t.agePage.titleSuffix}</h2>
                <p>{t.agePage.summary}</p>
              </div>
              <div className="age-index-metrics">
                <div>
                  <span>{t.agePage.currentResults}</span>
                  <strong>{peopleDataStatus === "ready" ? livingAgeComparisonItems.length : "…"}</strong>
                </div>
                <div>
                  <span>{t.agePage.selectedPeople}</span>
                  <strong>{selectedAgeComparisonItems.length}</strong>
                </div>
                <div>
                  <span>{t.agePage.currentYearEvents}</span>
                  <strong>{eventsStatus === "ready" ? currentYearEvents.length : "…"}</strong>
                </div>
              </div>
            </div>

            {timelineDock}

            <label className="age-search-panel">
              <Search size={18} aria-hidden="true" />
              <input
                value={ageQuery}
                onChange={(event) => setAgeQuery(event.target.value)}
                placeholder={locale === "zh" ? "搜索姓名、字、别名、势力或角色，例如：曹操、孟德、谋士、罗马皇帝" : "Search name, alias, polity, or role"}
              />
              {ageQuery && (
                <button
                  type="button"
                  onClick={() => setAgeQuery("")}
                >
                  {locale === "zh" ? "清空" : "Clear"}
                </button>
              )}
            </label>

            <div className="person-filter-bar" role="group" aria-label={t.agePage.scopeAria}>
              {ageRegionFilters.map((filter) => (
                <button
                  className={`person-filter-button ${ageRegionFilter === filter.id ? "selected" : ""}`}
                  key={filter.id}
                  type="button"
                  aria-pressed={ageRegionFilter === filter.id}
                  onClick={() => setAgeRegionFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{ageRegionCounts[filter.id]}</small>
                </button>
              ))}
            </div>

            <div className="person-filter-bar" role="group" aria-label={locale === "zh" ? "年龄对比势力筛选" : "Age comparison faction filter"}>
              {personIndexFilters.map((filter) => (
                <button
                  className={`person-filter-button ${ageLineFilter === filter.id ? "selected" : ""}`}
                  key={`age-line-${filter.id}`}
                  type="button"
                  aria-pressed={ageLineFilter === filter.id}
                  onClick={() => setAgeLineFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{ageLineCounts[filter.id]}</small>
                </button>
              ))}
            </div>

            <div className="person-filter-bar person-role-filter-bar" role="group" aria-label={locale === "zh" ? "年龄对比人物性质筛选" : "Age comparison role filter"}>
              {personRoleFilters.map((filter) => (
                <button
                  className={`person-filter-button ${ageRoleFilter === filter.id ? "selected" : ""}`}
                  key={`age-role-${filter.id}`}
                  type="button"
                  aria-pressed={ageRoleFilter === filter.id}
                  onClick={() => setAgeRoleFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{ageRoleCounts[filter.id]}</small>
                </button>
              ))}
            </div>

            <div className="age-event-strip" aria-label={`${year} ${t.agePage.eventAriaSuffix}`}>
              {currentYearEvents.length ? (
                currentYearEvents.slice(0, 8).map((event) => {
                  const eventAgePersonIds = getAgeEventPersonIds(event);
                  const eventLinkedPersonCount = getEventLinkedPersonIds(event).length;
                  return (
                    <button
                      className="age-event-chip"
                      key={event.id}
                      type="button"
                      onClick={() => addAgeEventPeople(event)}
                    >
                      <strong>{event.title}</strong>
                      <span>{event.startYear} {t.common.yearSuffix} · {regions.find((region) => region.id === event.region)?.label ?? event.region}</span>
                      <small>
                        {locale === "zh"
                          ? `关联 ${eventLinkedPersonCount} 人 · 可算 ${eventAgePersonIds.length} 人`
                          : `${eventLinkedPersonCount} linked · ${eventAgePersonIds.length} age-ready`}
                      </small>
                    </button>
                  );
                })
              ) : (
                <span className="age-event-empty">{t.agePage.noEvents}</span>
              )}
            </div>

            <div className="age-workbench">
              <section className="age-selected-panel" aria-label={t.agePage.selectedPeople}>
                <header>
                  <div>
                    <span>{t.agePage.selectedPeople}</span>
                    <strong>{selectedAgeComparisonItems.length}</strong>
                  </div>
                  <p>{t.agePage.compareHint}</p>
                </header>
                {selectedAgeComparisonItems.length ? (
                  <div className="age-selected-list">
                    {selectedAgeComparisonItems.map(({ person, state }) => {
                      const lifeContext = ageLifeContextByPersonId.get(person.id);
                      return (
                        <article className={`age-card age-card-compact age-card-${state.category} ${state.precision === "estimated" ? "age-card-estimated" : ""}`} key={`selected-${person.id}`}>
                          <div className="age-card-heading">
                            <div>
                              <strong>{person.name}</strong>
                              <span>{getAgeRegionLabel(person.region)} · {person.polity}</span>
                            </div>
                            <em>{state.label}</em>
                          </div>
                          <div className="age-card-years">
                            <span>
                              {person.birthYearRange
                                ? `推断生年 ${person.birthYearRange.min}-${person.birthYearRange.max}`
                                : `${t.agePage.birthYear} ${person.birthYear}`}
                            </span>
                            <span>{person.deathYear ? `${t.agePage.deathYear} ${person.deathYear}` : t.agePage.unknownDeath}</span>
                          </div>
                          {person.agePrecision === "estimated" && <p className="age-estimate-note">{person.ageNote ?? "推断年龄，非精确生卒年"}</p>}
                          <div className="age-life-context">
                            <span>{lifeContext?.label ?? t.agePage.recentLife}</span>
                            <strong>{lifeContext ? `${lifeContext.year ?? "?"} ${t.common.yearSuffix} · ${lifeContext.title}` : t.agePage.noLifeContext}</strong>
                            {lifeContext && <p>{lifeContext.summary}</p>}
                          </div>
                          <div className="age-card-actions">
                            <button type="button" onClick={() => openAgePersonProfile(person)} title={t.agePage.openProfile} aria-label={`${t.agePage.openProfile}: ${person.name}`}>
                              <UserRound size={15} aria-hidden="true" />
                              <span>{t.agePage.openProfile}</span>
                            </button>
                            <button type="button" onClick={() => openEvidenceSearch(person.name, person.region === "all" ? "all" : person.region)} title={t.agePage.openEvidence} aria-label={`${t.agePage.openEvidence}: ${person.name}`}>
                              <BookOpen size={15} aria-hidden="true" />
                              <span>{t.agePage.openEvidence}</span>
                            </button>
                            <button type="button" onClick={() => openPersonEvidenceGraph(person.id)} title={t.agePage.openGraph} aria-label={`${t.agePage.openGraph}: ${person.name}`}>
                              <Network size={15} aria-hidden="true" />
                              <span>{t.agePage.openGraph}</span>
                            </button>
                            <button type="button" className="danger" onClick={() => removeAgePerson(person.id)} title={t.agePage.removePerson} aria-label={`${t.agePage.removePerson}: ${person.name}`}>
                              <X size={15} aria-hidden="true" />
                              <span>{t.agePage.removePerson}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state">{t.agePage.compareHint}</div>
                )}
              </section>

              <aside className="age-pool-panel" aria-label={t.agePage.livingPool}>
                <header>
                  <div>
                    <span>{t.agePage.livingPool}</span>
                    <strong>{peopleDataStatus === "ready" ? candidateAgeComparisonItems.length : "…"}</strong>
                  </div>
                  <p>{t.agePage.poolHint}</p>
                </header>
                <div className="age-pool-list">
                  {candidateAgeComparisonItems.length ? (
                    candidateAgeComparisonItems.map(({ person, state }) => (
                      <article className={`age-pool-item ${state.precision === "estimated" ? "estimated" : ""}`} key={person.id}>
                        <div>
                          <strong>{person.name}</strong>
                          <span>{state.label} · {getAgeRegionLabel(person.region)} · {person.polity}</span>
                        </div>
                        <button type="button" onClick={() => addAgePerson(person.id)} title={t.agePage.addPerson} aria-label={`${t.agePage.addPerson}: ${person.name}`}>
                          <Plus size={15} aria-hidden="true" />
                          <span>{t.agePage.addPerson}</span>
                        </button>
                      </article>
                    ))
                  ) : peopleDataStatus !== "ready" ? (
                    <DataLoadState status={peopleDataStatus} label={locale === "zh" ? "人物" : "people"} locale={locale} />
                  ) : (
                    <div className="empty-state">{t.agePage.empty}</div>
                  )}
                </div>
              </aside>
            </div>
          </section>
        ) : page === "people" ? (
          <section className="person-index-stage" aria-label={t.peoplePage.aria}>
            <div className="person-index-summary">
              <div>
                <p className="kicker">{t.peoplePage.kicker}</p>
                <h2>{t.peoplePage.title}</h2>
              </div>
              <div className="person-index-metrics">
                <div>
                  <span>{t.peoplePage.currentResults}</span>
                  <strong>{visiblePersonIndex.length}</strong>
                </div>
                <div>
                  <span>{t.peoplePage.dataPeople}</span>
                  <strong>{personIndexItems.length}</strong>
                </div>
                <div>
                  <span>{t.peoplePage.crossRegionPeople}</span>
                  <strong>{personIndexItems.filter((person) => person.region !== "china").length}</strong>
                </div>
              </div>
            </div>

            <label className="person-index-search-panel">
              <Search size={18} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={locale === "zh" ? "搜索姓名、字、势力、派系或角色，例如：曹操、孟德、谋士、曹魏" : "Search name, courtesy name, polity, faction, or role"}
              />
              {query && (
                <button type="button" onClick={() => setQuery("")}>
                  {locale === "zh" ? "清空" : "Clear"}
                </button>
              )}
            </label>

            <div className="context-scope-bar">
              <span>
                {locale === "zh" ? "当前范围" : "Current scope"}：
                <strong>{personPeriodScopeLocked ? activeScopeLabel : locale === "zh" ? "全时期 / 全区域" : "All periods / regions"}</strong>
              </span>
              <button
                type="button"
                onClick={() => setPersonPeriodScopeLocked((current) => !current)}
              >
                {personPeriodScopeLocked ? (locale === "zh" ? "取消当前范围" : "Clear scope") : (locale === "zh" ? "套用当前时期" : "Use current period")}
              </button>
            </div>

            <div className="person-filter-bar" role="group" aria-label={t.peoplePage.filterAria}>
              {personIndexFilters.map((filter) => (
                <button
                  className={`person-filter-button ${personIndexFilter === filter.id ? "selected" : ""}`}
                  key={filter.id}
                  type="button"
                  aria-pressed={personIndexFilter === filter.id}
                  onClick={() => setPersonIndexFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{personIndexCounts[filter.id]}</small>
                </button>
              ))}
            </div>

            <div className="person-filter-bar person-role-filter-bar" role="group" aria-label={locale === "zh" ? "人物性质筛选" : "Person role filter"}>
              {personRoleFilters.map((filter) => (
                <button
                  className={`person-filter-button ${personRoleFilter === filter.id ? "selected" : ""}`}
                  key={filter.id}
                  type="button"
                  aria-pressed={personRoleFilter === filter.id}
                  onClick={() => setPersonRoleFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{personRoleCounts[filter.id]}</small>
                </button>
              ))}
            </div>

            <div className="person-index-grid">
              {visiblePersonIndex.length ? (
                visiblePersonIndex.map((person) => {
                  const periodRelevance = personPeriodScopeLocked
                    ? (personPeriodRelevanceById.get(person.id) ?? "life-context")
                    : "active";
                  const periodEventCount = personIndexPeriodEventCounts.get(person.id) ?? 0;
                  const totalEventCount = personIndexEventCounts.get(person.id) ?? 0;
                  const relevanceLabel = periodRelevance === "later-context"
                    ? locale === "zh" ? "后续时期主角" : "Prominent later"
                    : periodRelevance === "earlier-context"
                      ? locale === "zh" ? "前期延续人物" : "Earlier-period legacy"
                      : locale === "zh" ? "生涯跨期" : "Cross-period life";
                  const relevanceDetail = periodRelevance === "later-context" && typeof person.activityStartYear === "number"
                    ? locale === "zh"
                      ? `主要活动始于 ${formatHistoricalYear(person.activityStartYear)} 年`
                      : `Main activity begins ${formatHistoricalYear(person.activityStartYear)}`
                    : periodRelevance === "later-context"
                      ? locale === "zh" ? "主要经历在本期之后" : "Main career follows this period"
                    : periodRelevance === "earlier-context" && typeof person.activityEndYear === "number"
                      ? locale === "zh"
                        ? `主要活动止于 ${formatHistoricalYear(person.activityEndYear)} 年`
                        : `Main activity ends ${formatHistoricalYear(person.activityEndYear)}`
                      : periodRelevance === "earlier-context"
                        ? locale === "zh" ? "主要经历在本期之前" : "Main career precedes this period"
                      : locale === "zh" ? "因生卒年代与当前范围相交" : "Included because the lifespan overlaps this period";

                  return (
                    <button
                      className={`person-index-card person-period-${periodRelevance} ${activeSelectedPersonId === person.id ? "selected" : ""}`}
                      data-person-id={person.id}
                      data-period-relevance={periodRelevance}
                      key={person.id}
                      type="button"
                      onClick={() => selectPerson(person.id)}
                      onDoubleClick={() => openPersonEvidenceGraph(person.id)}
                    >
                      <span className="person-index-name">
                        <strong>{person.name}</strong>
                        {person.courtesyName && <small>字{person.courtesyName}</small>}
                      </span>
                      <span className="person-index-life">{person.life ?? "生卒未详"}</span>
                      <span className="person-index-polity">{[getAgeRegionLabel(person.region), person.primaryPolity].filter(Boolean).join(" · ")}</span>
                      {periodRelevance !== "active" && (
                        <span className="person-period-relevance">
                          <strong>{relevanceLabel}</strong>
                          <small>{relevanceDetail}</small>
                        </span>
                      )}
                      <span className="person-index-summary-text">{person.summary}</span>
                      <span className="person-index-card-stats">
                        <span>{person.source === "person-index" ? `${personLifeEventCounts.get(person.id) ?? 0} ${t.peoplePage.lifeEvents}` : t.peoplePage.calculableAge}</span>
                        <span>{person.source === "person-index" ? `${personRelationCounts.get(person.id) ?? 0} ${t.peoplePage.relations}` : getAgeRegionLabel(person.region)}</span>
                        <span>
                          {personPeriodScopeLocked
                            ? locale === "zh"
                              ? `${periodEventCount} 本期 / ${totalEventCount} 全部事件`
                              : `${periodEventCount} in period / ${totalEventCount} total`
                            : `${totalEventCount} ${t.peoplePage.eventCount}`}
                        </span>
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="empty-state">{t.peoplePage.empty}</div>
              )}
            </div>
          </section>
        ) : (
          <section className={`map-stage ${page === "world" ? "world-map-stage" : ""}`}>
          {page === "world" ? (
            <WorldMap
              activeRegion={selectedRegion}
              hoveredRegion={hoveredRegion}
              onHover={setHoveredRegion}
              onSelect={previewRegion}
              onEnter={selectRegion}
              onClearSummary={() => setSummaryRegion(null)}
              year={year}
            />
          ) : page === "rome" ? (
            <Suspense fallback={<div className="empty-state" role="status">{locale === "zh" ? "正在载入地图…" : "Loading map…"}</div>}>
              <RomeProvinceMap
                year={year}
                playing={romePlaying}
                setPlaying={setRomePlaying}
                onYearChange={setYear}
                selectedId={selectedRomanProvinceId}
                onSelect={(provinceId) => {
                  setHoveredRegion(null);
                  setSelectedRomanProvinceId(provinceId);
                }}
                locale={locale}
              />
            </Suspense>
          ) : (
            needsPhysical && chinaPhysicalStatus !== "ready" ? (
              <DataLoadState status={chinaPhysicalStatus} label={locale === "zh" ? "自然地理" : "physical map"} locale={locale} />
            ) : atlas && chinaBlocks.length ? (
              <ChinaRegionMap
                journeyLayer={inJourney ? setJourneyLayer : undefined}
                sealed={mapSealed}
                battle={landing || !yearBattle ? undefined : {
                  lon: yearBattle.site[0], lat: yearBattle.site[1],
                  label: yearBattle.name[locale] + (locale === "zh" ? " · " : ": ") + (resumeLabel(yearBattle.mode, locale === "zh") ?? (locale === "zh" ? "进入推演" : "enter")),
                  onEnter: () => startJourney(yearBattle.mode),
                }}
                result={battleResult}
                atlas={atlas}
                affiliations={chinaAffiliations}
                readingIds={readingIds}
                yearChanges={chinaYearChanges}
                comparisonMode={mapSealed ? "off" : comparisonMode}
                onToggleComparison={() => {
                  setMapPlaying(false);
                  setComparisonMode(current => current === "all" ? "off" : "all");
                }}
                activeBlockId={selectedChinaBlockId}
                blocks={chinaBlocks}
                cities={runtimeChinaMap.cities}
                controllerColorMap={chinaControllerColorMap}
                viewBox={chinaMapView}
                onViewChange={setChinaMapView}
                selectedController={mapSealed ? "" : chinaMapFaction}
                onSelectController={setChinaMapFaction}
                colorMode={chinaMapColorMode}
                onColorModeChange={setChinaMapColorMode}
                selectedProvince={chinaMapProvince}
                onSelectProvince={setChinaMapProvince}
                hoveredBlockId={hoveredChinaBlockId}
                mapMode={chinaMapMode === "political" ? "commandery" : chinaMapMode}
                onSelectBlock={journey?.mode === "guandu" ? (id, people) => {
                  if (id === "河南尹" && guanduReadingNotice.current) guanduReadingNotice.current.showModal();
                  else setSelectedChinaBlockId(id, people);
                } : setSelectedChinaBlockId}
                onHoverBlock={setHoveredChinaBlockId}
                onClearSummary={() => {
                  setSelectedChinaBlockId(null);
                  setHoveredChinaBlockId(null);
                }}
                physical={runtimeNaturalEarthChinaPhysical}
                year={year}
              />
            ) : (
              <div className="empty-state">
                {chinaControlDbStatus === "loading" ? "正在载入地图…" : "地图暂时无法载入，请刷新重试。"}
              </div>
            )
          )}

          {page === "world" && inspectedRegion && inspectedEra && (
            <aside
              className="hover-summary"
              style={{ "--accent": inspectedRegion.accent } as React.CSSProperties}
              aria-live="polite"
            >
              <div className="summary-heading">
                <MapPinned size={18} aria-hidden="true" />
                <span>{hoverRegionInfo ? "悬停区域" : "选中区域"}</span>
                <button
                  className="summary-close"
                  type="button"
                  aria-label="关闭区域信息"
                  title="关闭区域信息"
                  onClick={() => setSummaryRegion(null)}
                >
                  <X size={16} />
                </button>
              </div>
              <h2>{inspectedRegion.label}</h2>
              <p>
                {getRegionSummary(
                  inspectedRegion,
                  matchingEvents.filter((event) => event.region === inspectedRegion.id),
                  year,
                  eventDensity,
                )}
              </p>
              <div className="summary-meta">
                <span>{inspectedEra.title}</span>
                <strong>{inspectedRegionMetaLabel}</strong>
              </div>
            </aside>
          )}

          {page === "china" && (chinaMapMode === "political" || chinaMapMode === "commandery") && inspectedChinaBlock && false && (
            <aside
              className="hover-summary regional-summary"
              style={
                {
                  "--accent": getChinaControllerColor(chinaControllerColorMap, inspectedChinaControl?.controller),
                } as React.CSSProperties
              }
              aria-live="polite"
            >
              <div className="summary-heading">
                <MapPinned size={18} aria-hidden="true" />
                <span>{hoveredChinaBlock ? "悬停控制区块" : "选中控制区块"}</span>
                <button
                  className="summary-close"
                  type="button"
                  aria-label="关闭区域信息"
                  title="关闭区域信息"
                  onClick={() => {
                    setSelectedChinaBlockId(null);
                    setHoveredChinaBlockId(null);
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              <h2>{inspectedChinaBlock!.name}</h2>
              <p>
                {inspectedChinaControl?.controller ?? "待补"} · {formatChinaControlRange(inspectedChinaControl)}
                对此区块为{getChinaControlStatusLabel(inspectedChinaControl?.status)}。此层为控制区块与势力范围近似，不是精确国界。
              </p>
              <div className="summary-meta">
                <span>
                  {getChinaBlockLevelLabel(inspectedChinaBlock.level)} ·{" "}
                  {getChinaControlStatusLabel(inspectedChinaControl?.status)}
                </span>
                <strong>{placeConfidenceLabel(inspectedChinaControl, inspectedChinaBlock)}</strong>
              </div>
            </aside>
          )}
          </section>
        )}

        {page === "world" && (
          <section className="world-comparison" aria-label={`${year} 年中国、罗马与萨珊同年对照`}>
            <div className="world-comparison-heading">
              <div>
                <p className="kicker">同年对照</p>
                <h2>{year} 年的{detailPeriodContext.title}</h2>
                <p>
                  {detailPeriodContext.regionLabel}时间条 · {formatHistoricalYear(yearMin)}-{formatHistoricalYear(yearMax)}
                </p>
              </div>
              <div className="comparison-controls">
                <span>事件密度控制本年对照和详情栏展示；时间线锚点仍优先标大型事件。</span>
                <div className="density-control" aria-label="事件密度">
                  {eventDensityOptions.map((option) => (
                    <button
                      className={eventDensity === option.id ? "active" : ""}
                      key={option.id}
                      type="button"
                      aria-pressed={eventDensity === option.id}
                      onClick={() => setEventDensity(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="comparison-grid">
              {worldComparisonItems.map((item) => {
                const isSelected = item.region.id === selectedRegion;
                const actionLabel = item.region.id === "china" ? "进入中国地图" : "进入罗马详情";

                return (
                  <article
                    className={`comparison-card ${isSelected ? "selected" : ""}`}
                    key={item.region.id}
                    role="button"
                    tabIndex={0}
                    style={{ "--accent": item.region.accent } as React.CSSProperties}
                    onClick={() => selectRegion(item.region.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        selectRegion(item.region.id);
                      }
                    }}
                  >
                    <div className="comparison-card-header">
                      <span>{item.region.label}</span>
                      <strong>
                        {item.yearEvents.length
                          ? `${item.yearEvents.length} 件本年事件`
                          : item.hiddenMediumEvents.length
                            ? `${item.hiddenMediumEvents.length} 件已折叠`
                            : item.focusLifeEvents.length
                              ? "曹孙刘动向"
                              : "时代背景"}
                      </strong>
                    </div>
                    <div className="comparison-era">
                      <small>{item.era.title}</small>
                      <p>{item.era.summary}</p>
                    </div>
                    <div className={`comparison-event ${item.yearEvents.length ? "" : "empty"}`}>
                      <span>
                        {item.yearEvents.length
                          ? "本年事件"
                          : item.hiddenMediumEvents.length
                            ? "已折叠事件"
                            : item.focusLifeEvents.length
                              ? "曹孙刘动向"
                              : "时代背景"}
                      </span>
                      {item.yearEvents.length ? (
                        <div className="comparison-event-list">
                          {item.yearEvents.slice(0, 3).map((event) => (
                            <div className="comparison-event-item" key={event.id}>
                              <strong>{event.title}</strong>
                              <small>
                                {formatYearRange(event)} · {eventImportanceLabels[getEventImportance(event)]} · {categoryLabels[event.category]}
                              </small>
                            </div>
                          ))}
                          {item.yearEvents.length > 3 && <small>另有 {item.yearEvents.length - 3} 件</small>}
                        </div>
                      ) : item.hiddenMediumEvents.length ? (
                        <>
                          <strong>有更细事件可显示</strong>
                          <small>切换到更高事件密度查看；时间条仍优先标大型事件。</small>
                        </>
                      ) : item.focusLifeEvents.length ? (
                        <div className="comparison-event-list">
                          {item.focusLifeEvents.map(({ inferred, lifeEvent, person }) => (
                            <div className="comparison-event-item focus-note" key={lifeEvent.id}>
                              <strong>
                                {person.name}：{lifeEvent.title}
                              </strong>
                              <small>
                                {inferred ? "延续上一阶段：" : ""}
                                {lifeEvent.summary}
                              </small>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <>
                          <strong>{item.era.title}</strong>
                          <small>{item.era.summary}</small>
                        </>
                      )}
                    </div>
                    {item.region.id === "rome" && romeAssociatedRegion && (
                      <div className="comparison-associated-region">
                        <span>关联势力</span>
                        <strong>{romeAssociatedRegion.label}</strong>
                        <small>
                          {romeAssociatedEvents.length
                            ? `${romeAssociatedEvents.length} 件本年事件：${romeAssociatedEvents.slice(0, 2).map((event) => event.title).join("、")}`
                            : romeAssociatedHiddenMediumEvents.length
                              ? `${romeAssociatedHiddenMediumEvents.length} 件更细事件可展开`
                              : `${getRegionEra(romeAssociatedRegion, year).title} · 作为罗马东线压力与对照势力显示`}
                        </small>
                      </div>
                    )}
                    <button
                      className="comparison-action"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        selectRegion(item.region.id);
                      }}
                    >
                      {actionLabel}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {showTimelineDock && page !== "age" && page !== "china" && page !== "rome" && timelineDock}
      </section>

      {showDetailPanel && (inJourney && !selectedChinaBlockId ? (
        <aside className="detail-panel journey-panel" key="journey" aria-label={journeyTitle(journey)} ref={setJourneyPanel} />
      ) : page === "china" && isPublishedMapSelection ? (
        <aside className="detail-panel map-reading-detail" aria-label="区域与事件详情" onClickCapture={mapPlaying ? pauseForMapSource : undefined}>
          {selectedChinaAffiliation && <ProvinceAffiliation affiliation={selectedChinaAffiliation} year={year} showProvince={chinaMapColorMode === "province"} />}
          {publishedContent.release && publishedPlace ? <MapReadingPanel key={publishedContent.release.id + "/" + publishedPlace} release={publishedContent.release} year={year} placeId={publishedPlace}
            trail={mapReadingTrail} onTrailChange={trail => setReadingOrigin({ block: selectedChinaBlockId, year, trail })}
            onOpenReading={() => setMapPlaying(false)}
            onReturnToMap={returnToReadingBlock}
            yearChange={MapYearChangeNotice && <MapYearChangeNotice change={selectedYearChange} year={year} />}
            routeNavigation={<ReadingRouteNeighbors routes={readingRoutes} selected={selectedReadingStep} onSelect={visitReadingStep} />} /> : <div role={publishedContent.error ? "alert" : "status"}><h2>{selectedPlaceName ?? selectedChinaBlockId}</h2><p>{publishedContent.error ? "这段记载暂时无法载入，请重试。" : "正在载入记载…"}</p>{publishedContent.error && <button type="button" onClick={publishedContent.retry}>重新载入</button>}</div>}
          {yearBattle && !landing && <BattleLine battle={yearBattle} locale={locale} onEnter={() => startJourney(yearBattle.mode)} />}
        </aside>
      ) : (
      <aside className="detail-panel" aria-label="区域与事件详情" onClickCapture={page === "china" && mapPlaying ? pauseForMapSource : undefined}>
        {showNortheastReading ? <NortheastPeoplesPanel year={year} selectedId={selectedPeopleId}
          onSelect={id => setSelectedChinaBlockId(selectedChinaBlockId, id ?? undefined)} /> : <div className="region-detail">
          <div
            className="detail-eyebrow"
            style={{ color: page === "china" || page === "people" ? "#b94f32" : selectedRegionInfo.accent }}
          >
            {page === "people" ? <UsersRound size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
            <span>{page === "people" ? "人物档案" : page === "china" ? "中国" : selectedRegionInfo.label}</span>
          </div>
          <h2>
            {page === "people"
              ? (selectedPerson?.name ?? "人物索引")
              : page === "china" && (chinaMapMode === "political" || chinaMapMode === "commandery")
              ? (selectedChinaName ?? "中国地图")
              : page === "china"
                ? (chinaMapLayer?.title ?? chinaRegionEra.title)
                : selectedRegionEra.title}
          </h2>
          {!(page === "china" && selectedChinaBlock && chinaMapColorMode === "province") && <p className="detail-summary">
            {page === "people"
              ? (selectedPerson?.summary ?? "暂无选中人物")
              : page === "china" && (chinaMapMode === "political" || chinaMapMode === "commandery")
              ? (selectedChinaBlock ? `${year} 年 · ${selectedPlaceControlLabel}` : `点击地块查看当地信息，点击图例查看${chinaMapColorMode === "province" ? "州属分布" : "势力范围"}。`)
              : page === "china"
                ? (chinaMapLayer?.summary ?? chinaRegionEra.summary)
                : selectedRegionEra.summary}
          </p>}
        </div>}

        {yearBattle && !landing && (selectedChinaBlock
          ? <BattleLine battle={yearBattle} locale={locale} onEnter={() => startJourney(yearBattle.mode)} />
          : <BattleCard battle={yearBattle} year={year} locale={locale}
              onEnter={() => startJourney(yearBattle.mode)} onLocate={() => locateBattle(yearBattle)} />)}
        {page === "china" && selectedChinaBlock && !showNortheastReading && <div id="china-map-local-notes" tabIndex={-1}>
          {MapYearChangeNotice && <MapYearChangeNotice change={selectedYearChange} year={year} />}
          {MapControlNotes && <MapControlNotes blockId={selectedChinaBlock.id} year={year} unresolved={selectedUnresolved} showActivityArea={chinaMapColorMode === "faction"} />}
          {(chinaMapMode === "political" || chinaMapMode === "commandery") &&
            (selectedActivities.length > 0 || yellowTurbanPeriodActivities(year, selectedChinaBlock.id).length > 0) &&
            <button type="button" className="map-activity-back" onClick={() => document.getElementById("china-commandery-map")?.focus()}>返回本年地图 ↑</button>}
        </div>}
        {page === "china" && atlas && chinaMapColorMode === "faction" && chinaMapFaction === "shared" &&
          chinaBlocks.some(block => atlas.mapPeriodAt(block.id, year)?.type === "shared") &&
          <div className="main-map-matches" aria-label="本年双方分据的地块">
            {chinaBlocks.filter(block => atlas.mapPeriodAt(block.id, year)?.type === "shared").map(block =>
              <button type="button" key={block.id} aria-pressed={selectedChinaBlockId === block.id}
                onClick={() => setSelectedChinaBlockId(block.id)}>{mapPlaceName(block, chinaAffiliations.get(block.id)?.displayName)}</button>)}
          </div>}
        {page === "china" && selectedChinaAffiliation && !showNortheastReading && <ProvinceAffiliation affiliation={selectedChinaAffiliation} year={year} showProvince={chinaMapColorMode === "province"} />}

        {page === "people" && (
          <section className="detail-section person-detail-section standalone-person-detail">
            {selectedPerson ? (
              <article className="person-card">
                <div className="person-card-header">
                  <div>
                    <span>人物档案</span>
                    <h4>
                      {selectedPerson.name}
                      {selectedPerson.courtesyName ? ` · ${selectedPerson.courtesyName}` : ""}
                    </h4>
                  </div>
                  <div className="person-card-actions">
                    <strong>{selectedPerson.life ?? "生卒未详"}</strong>
                    <button type="button" onClick={() => openPersonEvidenceGraph(selectedPerson.id)}>
                      {locale === "zh" ? "图谱" : "Graph"}
                    </button>
                  </div>
                </div>
                <div className="person-meta">
                  <span>{selectedPerson.primaryPolity}</span>
                  {selectedPerson.roles.map((role, index) => (
                    <span key={`${selectedPerson.id}-role-${index}-${role}`}>{role}</span>
                  ))}
                </div>
                <div className="person-annual-panel">
                  <div className="person-event-heading">
                    <CalendarDays size={16} aria-hidden="true" />
                    <span>逐年年表</span>
                    <strong>{selectedPersonAnnualTimeline.length} 段 · {selectedPersonAnnualYearCount} 年</strong>
                  </div>
                  <div className="person-annual-timeline">
                    {selectedPersonAnnualTimeline.length ? (
                      selectedPersonAnnualTimeline.map((item) => (
                        <div
                          className={`person-annual-row ${item.activities.length ? "recorded" : item.inferredFrom ? "inferred" : "unknown"}`}
                          key={`${selectedPerson.id}-${item.startYear}-${item.endYear}`}
                        >
                          <span>
                            {item.startYear === item.endYear
                              ? formatHistoricalYear(item.startYear)
                              : `${formatHistoricalYear(item.startYear)}–${formatHistoricalYear(item.endYear)}`}
                          </span>
                          <div>
                            {item.activities.length ? (
                              item.activities.map((activity) => (
                                <p key={activity.id}>
                                  <strong>
                                    {activity.title}
                                    {activity.source === "event" && <small className="person-annual-source-label">事件</small>}
                                  </strong>
                                  {activity.summary}
                                </p>
                              ))
                            ) : item.inferredFrom ? (
                              <p>
                                <strong>延续：{item.inferredFrom.title}</strong>
                                {item.inferredFrom.summary}
                              </p>
                            ) : (
                              <p>
                                <strong>史料未详</strong>
                                当前资料库尚未整理这一时段的明确事迹。
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p>待补充逐年年表</p>
                    )}
                  </div>
                </div>
                <div className="person-stats">
                  <div>
                    <span>生平节点</span>
                    <strong>{selectedPersonLifeEvents.length}</strong>
                  </div>
                  <div>
                    <span>人物关系</span>
                    <strong>{selectedPersonRelations.length}</strong>
                  </div>
                  <div>
                    <span>参与事件</span>
                    <strong>{selectedPersonDirectEvents.length}</strong>
                  </div>
                </div>

                <PersonSourceMentionPanel mentions={selectedPersonSourceMentions} />

                <div className="person-event-heading">
                  <CalendarDays size={16} aria-hidden="true" />
                  <span>生平年表</span>
                  <strong>{selectedPersonLifeEvents.length}</strong>
                </div>
                <div className="person-life-timeline">
                  {selectedPersonLifeEvents.length ? (
                    selectedPersonLifeEvents.map((lifeEvent) => {
                      const linkedEvent = lifeEvent.relatedEventIds
                        .map((eventId) => events.find((event) => event.id === eventId))
                        .find((event): event is HistoricalEvent => Boolean(event));

                      return (
                        <PersonLifeEventCard
                          key={lifeEvent.id}
                          lifeEvent={lifeEvent}
                          linkedEvent={linkedEvent}
                          selectedEventId={selectedEvent.id}
                          onSelectEvent={selectHistoricalEvent}
                        />
                      );
                    })
                  ) : (
                    <p>待补充生平年表</p>
                  )}
                </div>

                <div className="relation-heading">
                  <Network size={16} aria-hidden="true" />
                  <span>人物关系</span>
                </div>
                <div className="relationship-list">
                  {selectedPersonRelations.length ? (
                    selectedPersonRelations.map((relation) => {
                      const isSource = relation.sourcePersonId === selectedPerson.id;
                      const counterpartId = isSource ? relation.targetPersonId : relation.sourcePersonId;
                      const counterpart = chinaPersonById.get(counterpartId);

                      return (
                        <button
                          className="relationship-item"
                          data-person-relation-id={relation.id}
                          key={relation.id}
                          type="button"
                          onClick={() => selectPerson(counterpartId)}
                        >
                          <span className="relationship-title">
                            <span>{getRelationTypeLabel(relation.type)}</span>
                            <strong>{counterpart?.name ?? counterpartId}</strong>
                          </span>
                          {counterpart && (
                            <span className="relationship-counterpart-meta">
                              {getPersonRegionLabel(counterpart)} · {counterpart.primaryPolity}
                            </span>
                          )}
                          <small>{formatYearSpan(relation.startYear, relation.endYear)}</small>
                          <span className="relationship-summary">{relation.summary}</span>
                        </button>
                      );
                    })
                  ) : (
                    <p>待补充人物关系</p>
                  )}
                </div>

                <div className="person-event-heading">
                  <CalendarDays size={16} aria-hidden="true" />
                  <span>关联大事</span>
                  <strong>{selectedPersonDirectEvents.length} + {selectedPersonContextEvents.length} 背景</strong>
                </div>
                <div className="person-event-timeline">
                  {selectedPersonEvents.length ? (
                    selectedPersonEvents.map((event) => (
                      <button
                        className={`person-event-item ${personIsContextOnlyInEvent(event, selectedPerson.id) ? "context" : ""} ${event.id === selectedEvent.id ? "selected" : ""}`}
                        data-person-event-id={event.id}
                        key={event.id}
                        type="button"
                        onClick={() => selectHistoricalEvent(event)}
                      >
                        <span>{formatYearRange(event)}</span>
                        <strong>{event.title}</strong>
                        <small>{event.locationName ?? "地点待补"}</small>
                        {personIsContextOnlyInEvent(event, selectedPerson.id) && (
                          <span className="person-event-context-label">背景提及</span>
                        )}
                      </button>
                    ))
                  ) : (
                    <p>待补充人物事件</p>
                  )}
                </div>

                <div className="source-list compact">
                  {selectedPerson.sourceRefs.map((ref, index) => (
                    <SourceRefLink key={`${selectedPerson.id}-source-ref-${index}-${ref.sourceId}-${ref.locator ?? ""}`} sourceRef={ref} />
                  ))}
                </div>
              </article>
            ) : (
              <div className="empty-state">暂无匹配人物</div>
            )}
          </section>
        )}

        {showRegionalEventSections && page === "china" && atlas && (chinaMapMode === "political" || chinaMapMode === "commandery") && (
          <section className="event-list">
            {selectedChinaBlock && (
              <article className="selected-place-card">
                <button type="button" onClick={() => openChinaPlaceDetail(selectedChinaBlock.id)}>
                  <MapPinned size={16} aria-hidden="true" />
                  地点详情
                </button>
              </article>
            )}
            <details
              className="block-index-disclosure"
              open={isBlockIndexOpen}
              onToggle={(event) => setIsBlockIndexOpen(event.currentTarget.open)}
            >
              <summary>
                <span>{locale === "zh" ? "郡界浏览" : "Browse commanderies"}</span>
                <small>{chinaBlockSnapshots.length}</small>
              </summary>
              <div className="block-index-controls">
                <label className="block-index-search">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="search"
                    value={blockIndexQuery}
                    aria-label={locale === "zh" ? "筛选郡界名称" : "Filter commandery names"}
                    placeholder={locale === "zh" ? "搜索郡国或控制方" : "Search name or controller"}
                    onChange={(event) => setBlockIndexQuery(event.target.value)}
                  />
                </label>
                <label className="block-index-select">
                  <span>{locale === "zh" ? "区域" : "Region"}</span>
                  <select
                    value={blockIndexRegion}
                    aria-label={locale === "zh" ? "按浏览区域筛选郡界" : "Filter commanderies by browse region"}
                    onChange={(event) => setBlockIndexRegion(event.target.value as ChinaBlockBrowseRegion | "all")}
                  >
                    <option value="all">{locale === "zh" ? "全部区域" : "All regions"}</option>
                    {chinaBlockBrowseRegionOrder.map((region) => (
                      <option key={region} value={region}>
                        {getChinaBlockBrowseRegionLabel(region, locale)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block-index-select">
                  <span>{locale === "zh" ? "控制方" : "Controller"}</span>
                  <select
                    value={blockIndexController}
                    aria-label={locale === "zh" ? "按控制方筛选郡界" : "Filter commanderies by controller"}
                    onChange={(event) => setBlockIndexController(event.target.value)}
                  >
                    <option value="all">{locale === "zh" ? "全部控制方" : "All controllers"}</option>
                    {chinaBlockIndexControllers.map((controller) => (
                      <option key={controller} value={controller}>
                        {atlas.mapControllerName(controller, year)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="block-index-result-meta">
                <span>
                  {locale === "zh"
                    ? `显示 ${filteredChinaBlockSnapshots.length} / ${chinaBlockSnapshots.length}`
                    : `Showing ${filteredChinaBlockSnapshots.length} / ${chinaBlockSnapshots.length}`}
                </span>
                {hasChinaBlockIndexFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setBlockIndexQuery("");
                      setBlockIndexRegion("all");
                      setBlockIndexController("all");
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                    {locale === "zh" ? "清除筛选" : "Clear"}
                  </button>
                )}
              </div>
              <div className="block-index-groups">
                {groupedChinaBlockSnapshots.length ? (
                  groupedChinaBlockSnapshots.map(({ region, items }) => (
                    <details
                      className="block-index-group"
                      key={region}
                      open={hasChinaBlockIndexFilters || openBlockIndexRegions.includes(region)}
                      onToggle={(event) => {
                        if (hasChinaBlockIndexFilters) {
                          return;
                        }

                        const isOpen = event.currentTarget.open;
                        setOpenBlockIndexRegions((current) =>
                          isOpen
                            ? [...new Set([...current, region])]
                            : current.filter((item) => item !== region),
                        );
                      }}
                    >
                      <summary className="block-index-group-heading">
                        <strong>{getChinaBlockBrowseRegionLabel(region, locale)}</strong>
                        <small>{items.length}</small>
                      </summary>
                      <div className="chips block-chip-list">
                        {items.map(({ block, control, displayName }) => (
                          <button
                            className={`chip-button block-chip ${selectedChinaBlockId === block.id ? "selected" : ""}`}
                            key={block.id}
                            type="button"
                            style={{ "--controller-color": getChinaControllerColor(chinaControllerColorMap, control?.controller) } as React.CSSProperties}
                            onMouseEnter={() => setHoveredChinaBlockId(block.id)}
                            onMouseLeave={() => setHoveredChinaBlockId(null)}
                            onClick={() => setSelectedChinaBlockId(block.id)}
                            onDoubleClick={() => openChinaPlaceDetail(block.id)}
                          >
                            <span className="controller-swatch" aria-hidden="true" />
                            <span>{displayName}</span>
                            <small>{atlas.mapDisplayLabel(atlas.mapPeriodAt(block.id, year), year, block.id)}</small>
                          </button>
                        ))}
                      </div>
                    </details>
                  ))
                ) : (
                  <div className="empty-state block-index-empty">
                    {locale === "zh" ? "没有匹配的郡界" : "No matching commanderies"}
                  </div>
                )}
              </div>
            </details>
          </section>
        )}

        {showRegionalEventSections && (selectedRegionEra !== emptyRegionEra || filteredRegionEvents.length > 0) && (
          <section className="event-list">
          <div className="event-list-heading">
            <h3>区域事件</h3>
            <div className="event-list-heading-meta">
              <span>
                {detailRegionId === "china"
                  ? visibleRegionDisplayCountLabel
                  : detailRegionEventCountLabel}
              </span>
              <label className="event-display-control">
                <span>{locale === "zh" ? "每次显示" : "Show"}</span>
                <select
                  value={regionalEventLimit}
                  aria-label={locale === "zh" ? "区域事件显示数量" : "Regional event display count"}
                  onChange={(event) => setRegionalEventLimit(event.target.value as RegionalEventLimit)}
                >
                  <option value="6">{locale === "zh" ? "6 条" : "6"}</option>
                  <option value="12">{locale === "zh" ? "12 条" : "12"}</option>
                  <option value="24">{locale === "zh" ? "24 条" : "24"}</option>
                  <option value="all">{locale === "zh" ? "全部" : "All"}</option>
                </select>
              </label>
            </div>
          </div>
          {detailRegionId === "china" && (
            <div className="event-filter-bar" role="group" aria-label="三国事件筛选">
              {threeKingdomsFilters.map((filter) => (
                <button
                  className={`event-filter-button ${eventFilter === filter.id ? "selected" : ""}`}
                  data-event-filter={filter.id}
                  key={filter.id}
                  type="button"
                  aria-pressed={eventFilter === filter.id}
                  onClick={() => setEventFilter(filter.id)}
                >
                  <span>{filter.label}</span>
                  <small>{eventFilterCounts[filter.id]}</small>
                </button>
              ))}
            </div>
          )}
          {detailRegionId === "rome" && selectedRomanProvince && (
            <div className="event-filter-note">
              <span>{t.roman.provinceFilter}</span>
              <strong>{locale === "zh" ? selectedRomanProvince.zh : selectedRomanProvince.name}</strong>
              <button type="button" onClick={() => setSelectedRomanProvinceId(null)}>
                {t.roman.showAllEvents}
              </button>
            </div>
          )}
          <div className="event-stack">
            {listsYearFirst && filteredRegionEvents.length > 0 && selectedRegionFallbackLifeEvents.length > 0 && <>
              <h4 className="event-year-heading">{locale === "zh" ? `${year} 年 · 人物` : `${year} CE · People`}</h4>
              <LifeEventNotes items={selectedRegionFallbackLifeEvents} />
            </>}
            {filteredRegionEvents.length ? (
              visibleFilteredRegionEvents.map((event, index) => {
                const eventTitle = getEventDisplayTitle(event, locale);
                const battle = battleOfEvent(event.id);
                const inYear = isActiveInYear(event, year);
                const opensGroup = listsYearFirst && (index === 0 || inYear !== isActiveInYear(visibleFilteredRegionEvents[index - 1], year));
                const inYearCount = opensGroup && inYear ? filteredRegionEvents.filter((item) => isActiveInYear(item, year)).length : 0;

                return (
                  <Fragment key={event.id}>
                  {opensGroup && <h4 className="event-year-heading">{inYear
                    ? (locale === "zh" ? `${year} 年 · ${inYearCount} 件` : `${year} CE · ${inYearCount}`)
                    : (locale === "zh" ? "前后几年" : "Nearby years")}</h4>}
                  <button
                    className={`event-card ${event.id === selectedEvent.id ? "selected" : ""}`}
                    type="button"
                    onClick={() => selectHistoricalEvent(event)}
                  >
                    <span className="event-year">{formatYearRange(event)}</span>
                    <strong>{eventTitle.primary}{battle?.events[0] === event.id && <i className="battle-tag">{locale === "zh" ? "推演" : "Play"}</i>}</strong>
                    {eventTitle.secondary && <small>{eventTitle.secondary}</small>}
                    <span>{event.summary}</span>
                  </button>
                  </Fragment>
                );
              })
            ) : selectedRegionHiddenMediumEvents.length ? (
              <div className="empty-state event-stack-note">
                {selectedRegionHiddenMediumEvents.length} 个更细事件已折叠，切换到更高事件密度后显示。
              </div>
            ) : selectedRegionFocusLifeEvents.length ? (
              <LifeEventNotes items={selectedRegionFocusLifeEvents} />
            ) : (
              <div className="empty-state event-stack-note">
                {selectedRegionEra.title}：{selectedRegionEra.summary}
              </div>
            )}
          </div>
          {hiddenFilteredRegionEventCount > 0 && (
            <div className="event-list-overflow-note">
              <span>
                {locale === "zh"
                  ? `已收起 ${hiddenFilteredRegionEventCount} 条事件`
                  : `${hiddenFilteredRegionEventCount} events hidden`}
              </span>
              <button type="button" onClick={() => setRegionalEventLimit("all")}>
                {locale === "zh" ? "显示全部" : "Show all"}
              </button>
            </div>
          )}
          </section>
        )}

        {page === "china" && normalizedQuery && (
          <section className="event-list person-search-panel">
            <div className="event-list-heading">
              <h3>人物结果</h3>
              <span>{personSearchResults.length}</span>
            </div>
            {personSearchResults.length ? (
              <div className="person-result-grid">
                {personSearchResults.map((person) => (
                  <button
                    className={`person-result ${activeSelectedPersonId === person.id ? "selected" : ""}`}
                    data-person-id={person.id}
                    key={person.id}
                    type="button"
                    onClick={() => selectPerson(person.id)}
                  >
                    <span>{person.name}</span>
                    <small>{person.life ?? "生卒未详"} · {person.primaryPolity}</small>
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty-state">暂无匹配人物</div>
            )}
          </section>
        )}

        {showRegionalEventSections && filteredRegionEvents.length > 0 && (
          <section className="event-detail">
          <div className="detail-eyebrow">
            <CircleDot size={18} aria-hidden="true" />
            <span>{categoryLabels[selectedEvent.category]}</span>
          </div>
          <h2>{selectedEventTitle.primary}</h2>
          {selectedEventTitle.secondary && <p className="detail-subtitle">{selectedEventTitle.secondary}</p>}
          <p className="detail-summary">{selectedEvent.summary}</p>

          <div className="facts">
            <div>
              <span>时间</span>
              <strong>{formatYearRange(selectedEvent)}</strong>
            </div>
            <div>
              <span>地点</span>
              <strong>{selectedEvent.locationName || "待补"}</strong>
            </div>
            <div>
              <span>可信度</span>
              <strong>{getConfidenceLevelLabel(selectedEvent.confidence, locale)}</strong>
            </div>
          </div>

          <section className="detail-section ai-event-answer-panel">
            <div className="person-section-heading">
              <h3>
                <Network size={17} aria-hidden="true" />
                {locale === "zh" ? "AI 史料回答" : "AI Evidence Answer"}
              </h3>
              <button
                className="text-action"
                type="button"
                onClick={runSelectedEventAiAnswer}
                disabled={aiAnswerStatus === "loading"}
              >
                {aiAnswerStatus === "loading"
                  ? (locale === "zh" ? "生成中..." : "Answering...")
                  : (locale === "zh" ? "生成当前事件回答" : "Answer This Event")}
              </button>
            </div>
            {aiAnswerStatus === "error" ? (
              <p className="ai-event-answer-error">{aiAnswerError ?? (locale === "zh" ? "AI 回答生成失败" : "AI answer failed")}</p>
            ) : selectedEventAiAnswer ? (
              <div className="ai-event-answer">
                <div className="ai-source-policy" aria-label={locale === "zh" ? "回答来源分级" : "answer source policy"}>
                  <span>{locale === "zh" ? `内部证据 ${selectedEventAiAnswer.citations.length}` : `Internal evidence ${selectedEventAiAnswer.citations.length}`}</span>
                  <span>{locale === "zh" ? "外部网页 0" : "External web 0"}</span>
                  <span>
                    {selectedEventAiAnswer.qualityChecks?.passed
                      ? (locale === "zh" ? "引用检查通过" : "Citation check passed")
                      : (locale === "zh" ? "引用检查需复核" : "Citation check needs review")}
                  </span>
                </div>
                <p className="ai-answer-text">{selectedEventAiAnswer.answer}</p>
                {selectedEventAiAnswer.citations.length > 0 && (
                  <details className="ai-citation-details">
                    <summary>{locale === "zh" ? "查看引用原文/译文" : "View quoted evidence"}</summary>
                    <div className="ai-citation-list">
                      {selectedEventAiAnswer.citations.map((citation) => (
                        <article key={`${citation.ref}-${citation.sourceId}-${citation.locator}`}>
                          <header>
                            <strong>{citation.ref}</strong>
                            <span>{[citation.sourceTitle ?? citation.sourceId, citation.locator].filter(Boolean).join(" · ")}</span>
                          </header>
                          {citation.quote && (
                            <p>
                              <b>{locale === "zh" ? "原文" : "Original"}</b>
                              {citation.quote}
                            </p>
                          )}
                          {citation.translation && (
                            <p>
                              <b>{locale === "zh" ? "译文" : "Translation"}</b>
                              {citation.translation}
                            </p>
                          )}
                        </article>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            ) : (
              <p className="ai-event-answer-empty">
                {locale === "zh" ? "根据当前事件的史料记载生成。" : "Based on the sources recorded for this event."}
              </p>
            )}
          </section>

          {selectedEventDetail && (
            <section className="detail-section event-deep-detail">
              <div className="event-detail-heading">
                <h3>
                  <BookOpen size={17} aria-hidden="true" />
                  事件详解
                </h3>
                <span>{formatYearRange(selectedEvent)}</span>
              </div>
              <div className="event-detail-overview-card">
                <span>核心判断</span>
                <p>{selectedEventDetail.overview ?? selectedEvent.summary}</p>
                {hasDetailItems(selectedEventDetail.result) && (
                  <div className="event-detail-result-strip">
                    {selectedEventDetail.result!.slice(0, 2).map((item, index) => (
                      <strong key={`summary-result-${index}-${item}`}>{item}</strong>
                    ))}
                  </div>
                )}
              </div>
              <div className="event-detail-tabs" role="tablist" aria-label={`${selectedEvent.title}结构化详情`}>
                {eventDetailTabs.map((tab) => (
                  <button
                    className={`event-detail-tab ${eventDetailTab === tab.id ? "selected" : ""}`}
                    data-event-detail-tab={tab.id}
                    key={tab.id}
                    type="button"
                    aria-selected={eventDetailTab === tab.id}
                    role="tab"
                    onClick={() => setEventDetailTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="event-detail-panel" role="tabpanel">
                {eventDetailTab === "overview" && (
                  <div className="event-detail-flow">
                    {hasDetailItems(selectedEventDetail.background) && (
                      <article className="event-detail-flow-card">
                        <span>背景</span>
                        <p>{selectedEventDetail.background![0]}</p>
                      </article>
                    )}
                    {hasDetailItems(selectedEventDetail.result) && (
                      <article className="event-detail-flow-card">
                        <span>结果</span>
                        <ul>
                          {selectedEventDetail.result!.slice(0, 3).map((item, index) => (
                            <li key={`overview-result-${index}-${item}`}>{item}</li>
                          ))}
                        </ul>
                      </article>
                    )}
                    {hasDetailItems(selectedEventDetail.impact) && (
                      <article className="event-detail-flow-card">
                        <span>影响</span>
                        <p>{selectedEventDetail.impact![0]}</p>
                      </article>
                    )}
                  </div>
                )}

                {eventDetailTab === "background" && (
                  <div className="event-detail-flow">
                    {selectedEventDetail.background?.map((item, index) => (
                      <article className="event-detail-flow-card" key={`background-${index}-${item}`}>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <p>{item}</p>
                      </article>
                    ))}
                  </div>
                )}

                {eventDetailTab === "process" && (
                  <div className="event-detail-flow">
                    {selectedEventDetail.process?.map((item, index) => (
                      <article className="event-detail-flow-card" key={`process-${index}-${item}`}>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <p>{item}</p>
                      </article>
                    ))}
                  </div>
                )}

                {eventDetailTab === "impact" && (
                  <div className="event-detail-grid two-column">
                    {hasDetailItems(selectedEventDetail.result) && (
                      <article>
                        <span>直接结果</span>
                        <ul>
                          {selectedEventDetail.result!.map((item, index) => (
                            <li key={`impact-result-${index}-${item}`}>{item}</li>
                          ))}
                        </ul>
                      </article>
                    )}
                    {hasDetailItems(selectedEventDetail.impact) && (
                      <article>
                        <span>后续影响</span>
                        <ul>
                          {selectedEventDetail.impact!.map((item, index) => (
                            <li key={`impact-${index}-${item}`}>{item}</li>
                          ))}
                        </ul>
                      </article>
                    )}
                  </div>
                )}

                {eventDetailTab === "sources" && (
                  <div className="event-detail-grid">
                    {hasDetailItems(selectedEventDetail.sourceNotes) && (
                      <article>
                        <span>史料说明</span>
                        <ul>
                          {selectedEventDetail.sourceNotes!.map((item, index) => (
                            <li key={`source-note-${index}-${item}`}>{item}</li>
                          ))}
                        </ul>
                      </article>
                    )}
                    {hasDetailItems(selectedEventDetail.uncertainty) && (
                      <article>
                        <span>不确定性</span>
                        <ul>
                          {selectedEventDetail.uncertainty!.map((item, index) => (
                            <li key={`uncertainty-${index}-${item}`}>{item}</li>
                          ))}
                        </ul>
                      </article>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="detail-section person-detail-section">
            <div className="person-section-heading">
              <h3>
                <UsersRound size={17} aria-hidden="true" />
                人物详情
              </h3>
              {selectedPerson && !selectedPersonIsInEvent && selectedEventPersonIds.length > 0 && (
                <button className="text-action" type="button" onClick={() => openPersonProfile(selectedEventPersonIds[0])}>
                  回到事件人物
                </button>
              )}
            </div>
            <div className="chips">
              {selectedEventPersonIds.length ? (
                selectedEventPersonIds.map((personId) => {
                  const person = personIndexItems.find((item) => item.id === personId);

                  return (
                    <button
                      className={`chip-button person-chip ${activeSelectedPersonId === personId ? "selected" : ""}`}
                      data-person-id={personId}
                      key={personId}
                      type="button"
                      onClick={() => openPersonProfile(personId)}
                    >
                      <span>{person?.name ?? personId}</span>
                      {person && <small>{person.primaryPolity}</small>}
                    </button>
                  );
                })
              ) : selectedEvent.people.length ? (
                selectedEvent.people.map((person, index) => <span key={`${person}-${index}`}>{person}</span>)
              ) : (
                <span>待补充</span>
              )}
            </div>

            {selectedPerson && (
              <article className="person-card">
                <div className="person-card-header">
                  <div>
                    <span>人物档案</span>
                    <h4>
                      {selectedPerson.name}
                      {selectedPerson.courtesyName ? ` · ${selectedPerson.courtesyName}` : ""}
                    </h4>
                  </div>
                  <div className="person-card-actions">
                    <strong>{selectedPerson.life ?? "生卒未详"}</strong>
                    <button type="button" onClick={() => openPersonEvidenceGraph(selectedPerson.id)}>
                      {locale === "zh" ? "图谱" : "Graph"}
                    </button>
                  </div>
                </div>
                <p>{selectedPerson.summary}</p>
                <div className="person-meta">
                  <span>{selectedPerson.primaryPolity}</span>
                  {selectedPerson.roles.map((role, index) => (
                    <span key={`${selectedPerson.id}-detail-role-${index}-${role}`}>{role}</span>
                  ))}
                </div>
                <div className="person-stats">
                  <div>
                    <span>生平节点</span>
                    <strong>{selectedPersonLifeEvents.length}</strong>
                  </div>
                  <div>
                    <span>人物关系</span>
                    <strong>{selectedPersonRelations.length}</strong>
                  </div>
                  <div>
                    <span>参与事件</span>
                    <strong>{selectedPersonDirectEvents.length}</strong>
                  </div>
                </div>

                <PersonSourceMentionPanel collapsible mentions={selectedPersonSourceMentions} />

                <div className="person-event-heading">
                  <CalendarDays size={16} aria-hidden="true" />
                  <span>生平年表</span>
                  <strong>{selectedPersonLifeEvents.length}</strong>
                </div>
                <div className="person-life-timeline">
                  {selectedPersonLifeEvents.length ? (
                    selectedPersonLifeEvents.map((lifeEvent) => {
                      const linkedEvent = lifeEvent.relatedEventIds
                        .map((eventId) => events.find((event) => event.id === eventId))
                        .find((event): event is HistoricalEvent => Boolean(event));
                      return (
                        <PersonLifeEventCard
                          key={lifeEvent.id}
                          lifeEvent={lifeEvent}
                          linkedEvent={linkedEvent}
                          selectedEventId={selectedEvent.id}
                          onSelectEvent={selectHistoricalEvent}
                        />
                      );
                    })
                  ) : (
                    <p>待补充生平年表</p>
                  )}
                </div>

                <div className="relation-heading">
                  <Network size={16} aria-hidden="true" />
                  <span>人物关系</span>
                </div>
                {relationshipGraphNodes.length > 0 && (
                  <div className="relationship-graph" aria-label={`${selectedPerson.name}的人物关系图`}>
                    <svg className="relationship-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                      {relationshipGraphNodes.map((node) => (
                        <line
                          key={node.relation.id}
                          x1="50"
                          y1="50"
                          x2={node.x}
                          y2={node.y}
                          style={{ "--relation-color": getRelationColor(node.relation.type) } as React.CSSProperties}
                        />
                      ))}
                    </svg>
                    <div className="graph-node center">
                      <strong>{selectedPerson.name}</strong>
                      <small>{selectedPerson.primaryPolity}</small>
                    </div>
                    {relationshipGraphNodes.map((node) => (
                      <button
                        className="graph-node relation"
                        data-person-id={node.counterpartId}
                        key={node.relation.id}
                        type="button"
                        style={
                          {
                            "--node-x": `${node.x}%`,
                            "--node-y": `${node.y}%`,
                            "--relation-color": getRelationColor(node.relation.type),
                          } as React.CSSProperties
                        }
                        onClick={() => selectPerson(node.counterpartId)}
                      >
                        <small>{getRelationTypeLabel(node.relation.type)}</small>
                        <strong>{node.counterpart?.name ?? node.counterpartId}</strong>
                      </button>
                    ))}
                  </div>
                )}
                <div className="relationship-list">
                  {selectedPersonRelations.length ? (
                    selectedPersonRelations.map((relation) => {
                      const isSource = relation.sourcePersonId === selectedPerson.id;
                      const counterpartId = isSource ? relation.targetPersonId : relation.sourcePersonId;
                      const counterpart = chinaPersonById.get(counterpartId);

                      return (
                        <button
                          className="relationship-item"
                          data-person-relation-id={relation.id}
                          key={relation.id}
                          type="button"
                          onClick={() => selectPerson(counterpartId)}
                        >
                          <span className="relationship-title">
                            <span>{getRelationTypeLabel(relation.type)}</span>
                            <strong>{counterpart?.name ?? counterpartId}</strong>
                          </span>
                          {counterpart && (
                            <span className="relationship-counterpart-meta">
                              {getPersonRegionLabel(counterpart)} · {counterpart.primaryPolity}
                            </span>
                          )}
                          <small>{formatYearSpan(relation.startYear, relation.endYear)}</small>
                          <span className="relationship-summary">{relation.summary}</span>
                          <span className="relationship-sources">
                            {relation.sourceRefs.slice(0, 2).map((ref, index) => (
                              <SourceRefLink interactive={false} key={`${relation.id}-ref-${index}-${ref.sourceId}-${ref.locator ?? ""}`} sourceRef={ref} />
                            ))}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <p>待补充人物关系</p>
                  )}
                </div>

                <div className="person-event-heading">
                  <CalendarDays size={16} aria-hidden="true" />
                  <span>关联大事</span>
                  <strong>{selectedPersonDirectEvents.length} + {selectedPersonContextEvents.length} 背景</strong>
                </div>
                <div className="person-event-timeline">
                  {selectedPersonEvents.length ? (
                    selectedPersonEvents.map((event) => (
                      <button
                        className={`person-event-item ${personIsContextOnlyInEvent(event, selectedPerson.id) ? "context" : ""} ${event.id === selectedEvent.id ? "selected" : ""}`}
                        data-person-event-id={event.id}
                        key={event.id}
                        type="button"
                        onClick={() => selectHistoricalEvent(event)}
                      >
                        <span>{formatYearRange(event)}</span>
                        <strong>{event.title}</strong>
                        <small>{event.locationName ?? "地点待补"}</small>
                        <span className="person-event-tags">
                          {personIsContextOnlyInEvent(event, selectedPerson.id) && (
                            <span className="person-event-context-label">背景提及</span>
                          )}
                          <span>{categoryLabels[event.category]}</span>
                          {event.polities.slice(0, 2).map((polity, index) => (
                            <span key={`${event.id}-polity-${index}-${polity}`}>{polity}</span>
                          ))}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p>待补充人物事件</p>
                  )}
                </div>

                <div className="source-list compact">
                  {selectedPerson.sourceRefs.map((ref, index) => (
                    <SourceRefLink key={`${selectedPerson.id}-detail-source-ref-${index}-${ref.sourceId}-${ref.locator ?? ""}`} sourceRef={ref} />
                  ))}
                </div>
              </article>
            )}
          </section>

          <section className="detail-section">
            <h3>
              <Compass size={17} aria-hidden="true" />
              政权与标签
            </h3>
            <div className="chips">
              {[...selectedEvent.polities, ...selectedEvent.tags].map((tag, index) => (
                <span key={`${tag}-${index}`}>{tag}</span>
              ))}
            </div>
          </section>

          <section className="detail-section">
            <h3>
              <Link2 size={17} aria-hidden="true" />
              关联事件
            </h3>
            <div className="related-list">
              {relatedEvents.length ? (
                relatedEvents.map((event) => (
                  <button key={event.id} type="button" onClick={() => selectHistoricalEvent(event)}>
                    <span>{formatYearRange(event)}</span>
                    <strong>{getEventDisplayTitle(event, locale).primary}</strong>
                    {getEventDisplayTitle(event, locale).secondary && <small>{getEventDisplayTitle(event, locale).secondary}</small>}
                  </button>
                ))
              ) : (
                <p>暂无关联事件</p>
              )}
            </div>
          </section>

          <section className="detail-section">
            <h3>
              <BookOpen size={17} aria-hidden="true" />
              出处
            </h3>
            <div className="source-list">
              {selectedEventSourceRefs.length ? (
                selectedEventSourceRefs.map((ref, index) => {
                  const source = chinaSourceById.get(ref.sourceId);

                  return (
                    <article className="source-item" key={`${selectedEvent.id}-source-ref-${index}-${ref.sourceId}-${ref.locator ?? ""}`}>
                      <SourceRefLink className="source-title-link" sourceRef={ref} />
                      <SourceExcerpt quote={ref.quote} />
                      {source?.note && <span>{source.note}</span>}
                    </article>
                  );
                })
              ) : selectedEvent.sources.length ? (
                selectedEvent.sources.map((source, index) => (
                  <article className="source-item" key={`${source}-${index}`}>
                    <strong>{source}</strong>
                  </article>
                ))
              ) : (
                <p>待补充出处</p>
              )}
            </div>
          </section>
          </section>
        )}

        {showRegionalEventSections && selectedRegionEra !== emptyRegionEra && filteredRegionEvents.length === 0 && (
          <section className="event-detail empty-event-detail">
            <div className="detail-eyebrow">
              <CircleDot size={18} aria-hidden="true" />
              <span>
                {selectedRegionFocusLifeEvents.length
                  ? "曹孙刘动向"
                  : selectedRegionHiddenMediumEvents.length
                    ? "已折叠事件"
                    : "时代背景"}
              </span>
            </div>
            <h2>
              {selectedRegionFocusLifeEvents.length
                ? `${year} 年曹孙刘动向`
                : selectedRegionHiddenMediumEvents.length
                  ? `${year} 年事件已折叠`
                  : `${year} 年 ${selectedRegionEra.title}`}
            </h2>
            {selectedRegionFocusLifeEvents.length ? (
              <div className="comparison-event-list detail-focus-list">
                {selectedRegionFocusLifeEvents.map(({ inferred, lifeEvent, person }) => (
                  <article className="comparison-event-item focus-note" key={lifeEvent.id}>
                    <strong>
                      {person.name}：{lifeEvent.title}
                    </strong>
                    <small>
                      {inferred ? "延续上一阶段：" : ""}
                      {lifeEvent.summary}
                    </small>
                  </article>
                ))}
              </div>
            ) : selectedRegionHiddenMediumEvents.length ? (
              <p className="detail-summary">
                {selectedRegionHiddenMediumEvents.length} 个更细事件暂未展开，切换到更高事件密度后在本年对照中显示。
              </p>
            ) : (
              <p className="detail-summary">{selectedRegionEra.summary}</p>
            )}
          </section>
        )}
      </aside>
      ))}
    </main>
  );
}

type ChronoAtlasWindow = Window & {
  __chronoAtlasRoot?: ReturnType<typeof createRoot>;
};

const rootElement = document.getElementById("root")!;
const chronoAtlasWindow = window as ChronoAtlasWindow;
const root = chronoAtlasWindow.__chronoAtlasRoot ?? createRoot(rootElement);
chronoAtlasWindow.__chronoAtlasRoot = root;

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);

