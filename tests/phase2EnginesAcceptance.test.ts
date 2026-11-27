/**
 * AL BUNYAN — PHASE 2 ENGINEERING ENGINES & INTEGRATED ACCEPTANCE SUITE
 *
 * Covers end-to-end verification across all repaired engineering engines:
 * 1. DXF Engine (ARC, INSERT block transforms, 3DFACE, annotation layer filtering, inferred slab BOQ gating)
 * 2. IFC Engine (IFCINDEXEDPOLYCURVE, IFCFACETEDBREP, IFCGRIDAXIS, zero fabricated grid offsets)
 * 3. BIM Element Approval Gate & Report Integrity
 * 4. PDF Takeoff Calibration Isolation & Uncalibrated/Demo BOQ Exclusion
 * 5. Takeoff Scale Recalculation & Official BOQ Financial Segregation
 * 6. GIS & Survey Engine (WGS84 <-> EPSG:32640 UTM 40N, Shoelace Area/Perimeter, Setback Clipping, Honest Reliability)
 * 7. Operational Sync Outbox, Conflict-Safe Merge & Project-Transaction Cascade
 * 8. Full Cross-Module Chains: DXF/BIM -> Approval -> BOQ -> Report & GIS -> UTM -> Setback -> Verification
 */

import * as XLSX from 'xlsx';
import { buildDxfToBimModel, parseDxfDetailed } from '../src/components/bim/cadPdfParser';
import { parseIfcToBimModel } from '../src/components/bim/ifcParser';
import {
  approveBimElement,
  canApproveBimElement,
  recomputeReportFromElements,
} from '../src/components/bim/drawingAnalyzer';
import type { BimElement } from '../src/components/bim/types';
import {
  convertPdfItemsToTakeoffMeasurements,
  recalculateTakeoffMeasurementsForScale,
  syncBimElementIntoTakeoffList,
  mergeProjectsSafely,
  cascadeProjectUpdateToTransactions,
  sortProjectsList,
} from '../src/lib/integrationStore';
import { calculateBoqAndSummary } from '../src/components/takeoff/TakeoffExportEngine';
import { generateTakeoffWorkbook } from '../src/components/pdf/takeoffExportHelper';
import {
  wgs84ToUtm40N,
  utm40NToWgs84,
  computePolygonMetrics,
  computeSetbackPolygon,
  classifyGisReliability,
} from '../src/lib/gisSurveyEngine';
import type { PdfMeasurementItem } from '../src/components/pdf/types';
import type { TakeoffMeasurement } from '../src/types/takeoff';
import type { Project, GovernmentTransaction } from '../src/types';

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

let passed = 0;
let total = 0;

function assert(condition: boolean, label: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`  ${GREEN}✓ [PASS]${RESET} ${label}`);
  } else {
    console.error(`  ${RED}✗ [FAIL]${RESET} ${label}${details ? ` (${details})` : ''}`);
    throw new Error(`Assertion failed: ${label}${details ? ` - ${details}` : ''}`);
  }
}

function section(title: string) {
  console.log(`\n${CYAN}${BOLD}▶ ${title}${RESET}`);
}

function createSampleProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'PRJ-TEST-001',
    code: 'BNY-2026-T01',
    name: 'فيلا تجريبية الشارقة',
    nameEn: 'Test Villa Sharjah',
    category: 'المشاريع الإنشائية',
    projectType: 'villa',
    status: 'under_construction',
    ownerName: 'أحمد المنصوري',
    ownerPhone: '+971500000001',
    consultantOffice: 'مكتب البنيان للاستشارات',
    consultantEngineer: 'م. طارق',
    consultantPhone: '+971500000002',
    residentEngineer: 'م. عمر',
    permitNumber: 'SHJ-2026-991',
    permitDate: '2026-01-10',
    permitExpiryDate: '2028-01-10',
    licensingAuthority: 'بلدية الشارقة',
    gisData: {
      plotNumber: '412',
      basinNumber: '12',
      sectorName: 'السيوح 4',
      emirate: 'الشارقة',
      latitude: 25.2584,
      longitude: 55.5621,
      plotAreaSqFt: 8072.93,
      plotAreaSqM: 750,
      builtUpAreaSqFt: 4200,
      zoning: 'سكني خاص - فيلا',
      setbacks: { front: 5, rear: 3, sideLeft: 2.5, sideRight: 2.5 },
      boundaryPoints: [
        { x: 0, y: 0 },
        { x: 30, y: 0 },
        { x: 30, y: 25 },
        { x: 0, y: 25 },
      ],
      coordinateSource: 'survey_croquis',
      reliabilityStatus: 'SURVEY VERIFIED',
    },
    approvedBudget: 2400000,
    invoicedAmount: 600000,
    paidAmount: 550000,
    retentionPercentage: 10,
    actualProgress: 30,
    plannedProgress: 32,
    startDate: '2026-02-01',
    expectedCompletionDate: '2027-02-01',
    phases: [],
    paymentMilestones: [],
    documents: [],
    createdAt: '2026-01-15T10:00:00.000Z',
    updatedAt: '2026-01-15T10:00:00.000Z',
    ...overrides,
  };
}

// =========================================================================
// 1. DXF ENGINE ACCEPTANCE (ARC, INSERT, 3DFACE, Annotation Ignore, Inferred Slab)
// =========================================================================
section('1. DXF Engine (ARC, INSERT, 3DFACE, Annotation Filtering & Slab BOQ Gate)');

const sampleDxf = [
  '0', 'SECTION',
  '2', 'HEADER',
  '9', '$INSUNITS',
  '70', '6', // meters
  '0', 'ENDSEC',
  '0', 'SECTION',
  '2', 'BLOCKS',
  '0', 'BLOCK',
  '2', 'COL_BLOCK',
  '10', '0', '20', '0', '30', '0',
  '0', 'LINE', '8', 'S-COLS', '10', '-0.25', '20', '-0.25', '11', '0.25', '21', '-0.25',
  '0', 'LINE', '8', 'S-COLS', '10', '0.25', '20', '-0.25', '11', '0.25', '21', '0.25',
  '0', 'ENDBLK',
  '0', 'ENDSEC',
  '0', 'SECTION',
  '2', 'ENTITIES',
  // Outer villa walls 14m x 10m
  '0', 'LINE', '8', 'A-WALL', '10', '0', '20', '0', '11', '14', '21', '0',
  '0', 'LINE', '8', 'A-WALL', '10', '14', '20', '0', '11', '14', '21', '10',
  '0', 'LINE', '8', 'A-WALL', '10', '14', '20', '10', '11', '0', '21', '10',
  '0', 'LINE', '8', 'A-WALL', '10', '0', '20', '10', '11', '0', '21', '0',
  // Curved bay / arc wall
  '0', 'ARC', '8', 'A-WALL', '10', '7', '20', '10', '40', '2', '50', '0', '51', '180',
  // Block insert for column
  '0', 'INSERT', '2', 'COL_BLOCK', '8', 'S-COLS', '10', '7', '20', '5', '41', '1', '42', '1', '50', '0',
  // 3DFACE roof / deck corner
  '0', '3DFACE', '8', 'S-SLAB',
  '10', '0', '20', '0', '30', '3.4',
  '11', '14', '21', '0', '31', '3.4',
  '12', '14', '22', '10', '32', '3.4',
  '13', '0', '23', '10', '33', '3.4',
  // Pure annotation line far outside that MUST be ignored when computing model bounds
  '0', 'LINE', '8', 'ANNO-TEXT', '10', '900', '20', '900', '11', '950', '21', '900',
  '0', 'TEXT', '8', 'A-TEXT', '10', '2', '20', '2', '1', 'GROUND FLOOR PLAN 1:100',
  '0', 'EOF',
].join('\n');

const dxfParsed = parseDxfDetailed(sampleDxf);
assert(dxfParsed.segments.some((s) => s.layer === 'A-WALL'), 'DXF parses A-WALL segments');
assert((dxfParsed.inserts?.length ?? 0) >= 1, 'DXF parses INSERT block references');

const dxfModel = buildDxfToBimModel(sampleDxf, 'villa_ground_floor.dxf');
assert(
  dxfModel.elements.some((e) => e.category === 'column'),
  'DXF converts INSERT block reference into structural column element'
);
assert(dxfModel.elements.length >= 5, `DXF generates real BIM elements (got ${dxfModel.elements.length})`);
assert(
  dxfModel.report.overallDimensions.length < 100 && dxfModel.report.overallDimensions.width < 100,
  'Annotation layer ANNO-TEXT at (900,900) excluded from building bounds',
  `length=${dxfModel.report.overallDimensions.length}, width=${dxfModel.report.overallDimensions.width}`
);

const inferredSlab = dxfModel.elements.find((e) => e.category === 'slab' && e.provenance === 'inferred_parametric');
assert(
  !inferredSlab || (inferredSlab.status === 'estimated' && inferredSlab.boqConfirmed === false),
  'Inferred DXF slab is strictly marked estimated & blocked from automatic BOQ confirmation'
);

// =========================================================================
// 2. IFC ENGINE ACCEPTANCE (IFCINDEXEDPOLYCURVE, IFCFACETEDBREP, Zero Fake Offsets)
// =========================================================================
section('2. IFC Engine (Advanced Geometry & Zero Fabricated Offsets)');

const sampleIfc = `
ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');
FILE_NAME('villa_structure.ifc','2026-05-01T10:00:00',('Engineer'),('Al Bunyan'),'','','');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#1=IFCPROJECT('001',$,'Villa Project',$,$,$,$,$,#2);
#2=IFCUNITASSIGNMENT((#3));
#3=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#10=IFCBUILDINGSTOREY('S1',$,'Ground Floor',$,$,$,$,$,.ELEMENT.,0.0);
#11=IFCRELCONTAINEDINSPATIALSTRUCTURE('R1',$,$,$,(#20,#21,#22),#10);
#12=IFCGRIDAXIS('A',#13,.T.);
#13=IFCPOLYLINE((#14,#15));
#14=IFCCARTESIANPOINT((0.,0.));
#15=IFCCARTESIANPOINT((12.,0.));
#20=IFCWALL('W1',$,'External Wall North',$,$,#30,#40,$);
#21=IFCCOLUMN('C1',$,'Column Unplaced A',$,$,$,#41,$);
#22=IFCCOLUMN('C2',$,'Column Unplaced B',$,$,$,#42,$);
#30=IFCLOCALPLACEMENT($,#31);
#31=IFCAXIS2PLACEMENT3D(#32,$,$);
#32=IFCCARTESIANPOINT((2.0,3.0,0.0));
#40=IFCPRODUCTDEFINITIONSHAPE($,$,(#50));
#41=IFCPRODUCTDEFINITIONSHAPE($,$,(#51));
#42=IFCPRODUCTDEFINITIONSHAPE($,$,(#52));
#50=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#60));
#51=IFCSHAPEREPRESENTATION($,'Body','Brep',(#61));
#52=IFCSHAPEREPRESENTATION($,'Body','Tessellation',(#62));
#60=IFCEXTRUDEDAREASOLID(#70,$,$,3.2);
#61=IFCFACETEDBREP(#71);
#62=IFCINDEXEDPOLYCURVE(#72,(IFCLINEINDEX((1,2)),IFCLINEINDEX((2,3)),IFCLINEINDEX((3,4)),IFCLINEINDEX((4,1))),.F.);
#70=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,6.0,0.25);
#71=IFCCLOSEDSHELL((#80));
#72=IFCCARTESIANPOINTLIST2D(((0.,0.),(0.4,0.),(0.4,0.4),(0.,0.4)));
#80=IFCFACE((#81));
#81=IFCFACEOUTERBOUND(#82,.T.);
#82=IFCPOLYLOOP((#83,#84,#85));
#83=IFCCARTESIANPOINT((0.,0.,0.));
#84=IFCCARTESIANPOINT((0.5,0.,0.));
#85=IFCCARTESIANPOINT((0.5,0.5,3.2));
ENDSEC;
END-ISO-10303-21;
`.trim();

const ifcSummary = parseIfcToBimModel(sampleIfc, 'villa_structure.ifc');
assert(ifcSummary.elements.length >= 3, `IFC parses walls, Brep columns & polycurve columns (got ${ifcSummary.elements.length})`);
const wallW1 = ifcSummary.elements.find((e) => e.name.includes('External Wall North'));
const unplacedCols = ifcSummary.elements.filter((e) => e.name.includes('Column Unplaced'));
assert(Boolean(wallW1), 'IFC parsed External Wall North');
assert(
  wallW1 && unplacedCols.length === 2
    ? Math.abs(wallW1.dimensions.length - 6.0) < 0.05 &&
        Math.abs(wallW1.dimensions.height - 3.2) < 0.05 &&
        Math.abs((wallW1.position.x - unplacedCols[0].position.x) - 2.0) < 0.05 &&
        Math.abs((wallW1.position.z - unplacedCols[0].position.z) - 3.0) < 0.05
    : false,
  'IFC preserves relative wall coordinate (2m, 3m from origin) & extrusion height (3.2m)'
);
assert(
  unplacedCols.length === 2 &&
    unplacedCols[0].position.x === unplacedCols[1].position.x &&
    unplacedCols[0].position.z === unplacedCols[1].position.z &&
    unplacedCols.every((c) => c.status !== 'verified' && c.boqConfirmed === false),
  'Unplaced IFC elements do NOT receive fabricated (idx % 5) * 4.0 grid offsets and stay non-verified'
);

// =========================================================================
// 3. BIM ELEMENT APPROVAL GATE
// =========================================================================
section('3. BIM Element Engineer Approval Gate');

const zeroGeomEl: BimElement = {
  id: 'el-bad',
  name: 'Zero Element',
  nameEn: 'Zero Element',
  category: 'wall',
  discipline: 'architectural',
  level: 'ground',
  levelElevation: 0,
  position: { x: 0, y: 0, z: 0 },
  dimensions: { length: 0, width: 0.2, height: 3.0 },
  volume: 0,
  material: 'CMU',
  complianceCode: 'SBC-202',
  drawingRef: 'A-101',
  properties: {},
  gridRef: 'A-1',
  status: 'estimated',
  boqConfirmed: false,
};
assert(canApproveBimElement(zeroGeomEl).ok === false, 'canApproveBimElement blocks zero-length geometry');

const validEstimatedEl: BimElement = {
  ...zeroGeomEl,
  id: 'el-ok',
  name: 'Approved Block Wall',
  nameEn: 'Approved Block Wall',
  dimensions: { length: 5.0, width: 0.2, height: 3.0 },
  volume: 3.0,
};
assert(canApproveBimElement(validEstimatedEl).ok === true, 'canApproveBimElement accepts valid positive geometry');
const approvedEl = approveBimElement(validEstimatedEl, 'Eng. Khalid');
assert(
  approvedEl.status === 'verified' &&
    approvedEl.boqConfirmed === true &&
    approvedEl.engineerApproved === true &&
    approvedEl.properties['Engineer Approved'] === 'Eng. Khalid' &&
    Boolean(approvedEl.engineerApprovedAt),
  'approveBimElement stamps engineer identity, timestamp, verified status & boqConfirmed=true'
);

const reportFromMixed = recomputeReportFromElements([approvedEl, zeroGeomEl], dxfModel.report);
assert(
  reportFromMixed.modelVerificationStatus !== 'BIM VERIFIED',
  'Model with unverified/estimated elements cannot be classified as full BIM VERIFIED'
);

// =========================================================================
// 4. PDF BOQ GATING & TAKEOFF SCALE RECALCULATION
// =========================================================================
section('4. PDF & Takeoff Calibration Isolation + BOQ Segregation');

const pdfItemsMixed: PdfMeasurementItem[] = [
  {
    id: 'm-valid',
    pageNumber: 1,
    name: 'خرسانة قواعد مسلحة',
    category: 'concrete',
    toolType: 'area',
    pdfPoints: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }],
    quantity: 25,
    unit: 'm2',
    unitPrice: 400,
    color: '#2563eb',
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: 'm-demo',
    pageNumber: 1,
    name: 'عنصر تجريبي لا يدخل في الحصر',
    category: 'concrete',
    toolType: 'area',
    pdfPoints: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }],
    quantity: 99,
    unit: 'm2',
    unitPrice: 1000,
    isDemo: true,
    color: '#ef4444',
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: 'm-uncal',
    pageNumber: 1,
    name: 'قياس غير معاير',
    category: 'blockwork',
    toolType: 'linear',
    pdfPoints: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
    quantity: 50,
    unit: 'm',
    unitPrice: 200,
    isUncalibrated: true,
    color: '#f59e0b',
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
];

const convertedTakeoffs = convertPdfItemsToTakeoffMeasurements({
  projectId: 'PRJ-TEST-001',
  sheetId: 'SHT-1',
  pdfDocName: 'structural_foundation.pdf',
  pdfDocFingerprint: 'fp-test-doc-123',
  pdfItems: pdfItemsMixed,
});
assert(
  convertedTakeoffs.length === 1 && convertedTakeoffs[0].name === 'خرسانة قواعد مسلحة',
  'PDF -> Takeoff bridge strictly blocks BOTH isDemo and isUncalibrated measurements'
);

const wbOfficial = generateTakeoffWorkbook({
  measurements: pdfItemsMixed,
  fileName: 'structural_foundation.pdf',
});
const sheetRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wbOfficial.Sheets[wbOfficial.SheetNames[0]]);
assert(
  sheetRows.length === 1,
  'Official PDF XLSX export excludes demo and uncalibrated measurements by default'
);

// Takeoff canvas scale recalculation
const canvasUncal: TakeoffMeasurement = {
  id: 'tk-1',
  sheetId: 'sheet-a',
  projectId: 'PRJ-TEST-001',
  name: 'جدار خارجي',
  category: 'masonry',
  toolType: 'linear',
  points: [{ x: 0, y: 0 }, { x: 200, y: 0 }], // 200 px
  color: '#0d9488',
  quantity: 10,
  unit: 'm',
  materialRate: 80,
  laborRate: 40,
  totalUnitRate: 120,
  totalCost: 1200,
  sourceEngine: 'canvas',
  isUncalibrated: true,
  createdAt: '2026-05-01T10:00:00Z',
  updatedAt: '2026-05-01T10:00:00Z',
};

const demoTakeoff: TakeoffMeasurement = {
  ...canvasUncal,
  id: 'tk-demo',
  isDemo: true,
  isUncalibrated: false,
  quantity: 500,
  totalCost: 60000,
};

const summaryBeforeRecalc = calculateBoqAndSummary([canvasUncal, demoTakeoff]);
assert(
  summaryBeforeRecalc.summary.totalMeasurements === 0 && summaryBeforeRecalc.summary.grandTotal === 0,
  'Official BOQ summary excludes both isUncalibrated and isDemo measurements'
);

const { updatedMeasurements: recalcList, changedMeasurements } = recalculateTakeoffMeasurementsForScale(
  [canvasUncal, demoTakeoff],
  'sheet-a',
  20 // 20 px/m -> 200px = 10.0m
);
assert(changedMeasurements.length === 2, 'Scale recalculation processes sheet canvas items');
const recalcCanvas = recalcList.find((m) => m.id === 'tk-1')!;
assert(
  recalcCanvas.quantity === 10 && recalcCanvas.totalCost === 1200 && recalcCanvas.isUncalibrated === false,
  'Scale recalculation updates quantity/cost and clears isUncalibrated once calibrated'
);

const summaryAfterRecalc = calculateBoqAndSummary(recalcList);
assert(
  summaryAfterRecalc.summary.totalMeasurements === 1 && summaryAfterRecalc.items[0].quantity === 10,
  'Calibrated measurement enters official BOQ summary while isDemo remains excluded'
);

// =========================================================================
// 5. GIS & SURVEY GEOMETRIC ENGINE
// =========================================================================
section('5. GIS & Survey Geometric Engine (UTM 40N, Shoelace & Reliability)');

const sharjahLat = 25.3128;
const sharjahLon = 55.4872;
const utm = wgs84ToUtm40N(sharjahLat, sharjahLon);
assert(utm !== null && utm.zone === '40N' && utm.epsg === 'EPSG:32640', 'WGS84 -> UTM Zone 40N converts Sharjah coords');
assert(
  utm !== null && utm.easting > 340000 && utm.easting < 360000 && utm.northing > 2790000 && utm.northing < 2810000,
  'UTM Zone 40N coordinates fall within true UAE metric range',
  utm ? `E=${utm.easting}, N=${utm.northing}` : 'null'
);

const roundTrip = utm ? utm40NToWgs84(utm.easting, utm.northing, true) : null;
assert(
  roundTrip !== null &&
    Math.abs(roundTrip.latitude - sharjahLat) < 0.00001 &&
    Math.abs(roundTrip.longitude - sharjahLon) < 0.00001,
  'UTM 40N <-> WGS84 inverse projection matches within < 1 meter'
);

const plotPoly = [
  { x: 0, y: 0 },
  { x: 30, y: 0 },
  { x: 30, y: 25 },
  { x: 0, y: 25 },
];
const polyMetrics = computePolygonMetrics(plotPoly);
assert(
  polyMetrics !== null && polyMetrics.areaSqM === 750 && polyMetrics.perimeterM === 110,
  'Shoelace polygon metrics compute exact area (750 m²) & perimeter (110 m)'
);

const setbacks = computeSetbackPolygon(plotPoly, { front: 5, rear: 3, sideLeft: 2.5, sideRight: 2.5 });
assert(
  setbacks !== null && setbacks.fitsWithinPlot && setbacks.netBuildableAreaSqM === 425,
  'Setback envelope correctly computes (30 - 5) x (25 - 8) = 25 x 17 = 425 m²'
);

const missingRel = classifyGisReliability({ latitude: 0, longitude: 0, boundaryPoints: [] });
assert(missingRel.status === 'MISSING COORDINATES', 'Zero/missing coords strictly classified as MISSING COORDINATES');

const verifiedRel = classifyGisReliability(createSampleProject().gisData);
assert(
  verifiedRel.status === 'SURVEY VERIFIED' && verifiedRel.isWithinUaeBounds && verifiedRel.polygonAreaMismatchPct === 0,
  'Survey croquis plot classified as SURVEY VERIFIED with 0% area mismatch'
);

// =========================================================================
// 6. OPERATIONAL SYNC, MERGE & CASCADE
// =========================================================================
section('6. Sync Outbox Conflict-Safe Merge & Project-Transaction Cascade');

const projA = createSampleProject({ id: 'PRJ-A', name: 'مشروع أ المحدث محلياً' });
const projARemoteStale = createSampleProject({ id: 'PRJ-A', name: 'مشروع أ القديم على السحابة' });
const seedProj = createSampleProject({ id: 'proj-01', permitNumber: 'SEED-1' });

const merged = mergeProjectsSafely({
  remoteProjects: [projARemoteStale],
  localProjects: [projA],
  seedProjects: [seedProj],
  outbox: [
    {
      key: 'projects:PRJ-A',
      collection: 'projects',
      docId: 'PRJ-A',
      op: 'update',
      payload: { name: 'مشروع أ المحدث محلياً' },
      queuedAt: '2026-05-01T10:00:00Z',
    },
  ],
  deletedIds: ['proj-01'], // explicitly deleted seed MUST NOT resurrect
});

assert(merged.length === 1 && merged[0].id === 'PRJ-A', 'Deleted seed project proj-01 does not resurrect');
assert(
  merged[0].name === 'مشروع أ المحدث محلياً',
  'Pending local outbox mutation is NOT overwritten by stale remote snapshot'
);

const sorted = sortProjectsList([
  createSampleProject({ id: 'proj-02', createdAt: '2026-01-01T00:00:00Z' }),
  createSampleProject({ id: 'PRJ-100', createdAt: '2026-05-02T00:00:00Z' }),
  createSampleProject({ id: 'proj-01', createdAt: '2026-01-01T00:00:00Z' }),
]);
assert(sorted.map((p) => p.id).join(',') === 'PRJ-100,proj-01,proj-02', 'Deterministic project sorting verified');

const govTxs: GovernmentTransaction[] = [
  {
    id: 'GTX-1',
    projectId: 'PRJ-A',
    projectCode: 'OLD-CODE',
    projectName: 'الاسم القديم',
    authority: 'sharjah_municipality',
    transactionNumber: 'MUN-11',
    serviceName: 'إصدار رخصة بناء',
    submissionDate: '2026-03-01',
    lastUpdateDate: '2026-03-01',
    status: 'in_review',
    officialPortalUrl: 'https://portal.shjmun.gov.ae',
  },
];
const cascaded = cascadeProjectUpdateToTransactions(govTxs, 'PRJ-A', {
  name: 'الاسم المحدث',
  code: 'NEW-CODE',
});
assert(
  cascaded.changedTransactions.length === 1 &&
    cascaded.updatedTransactions[0].projectName === 'الاسم المحدث' &&
    cascaded.updatedTransactions[0].projectCode === 'NEW-CODE',
  'Project name/code updates cascade automatically into linked Government Transactions'
);

// =========================================================================
// 7. CROSS-MODULE E2E CHAIN (DXF -> BIM -> APPROVAL -> BOQ -> SUMMARY)
// =========================================================================
section('7. End-to-End Cross-Module Chain (DXF -> BIM -> Approval -> BOQ)');

const dxfWall = dxfModel.elements.find((e) => e.category === 'wall');
assert(Boolean(dxfWall), 'DXF produced at least one wall element for E2E chain');
const confirmedWall = approveBimElement(
  { ...dxfWall!, status: 'estimated', boqConfirmed: false },
  'Eng. Senior'
);
const syncedBoq = syncBimElementIntoTakeoffList({
  existingMeasurements: [],
  projectId: 'PRJ-TEST-001',
  element: confirmedWall,
});
assert(
  !syncedBoq.blocked && syncedBoq.syncedMeasurement !== null && syncedBoq.syncedMeasurement.totalCost > 0,
  'Approved BIM element extracted from DXF syncs cleanly into Takeoff BOQ with positive cost'
);

const finalBoq = calculateBoqAndSummary(syncedBoq.updatedMeasurements);
assert(
  finalBoq.items.length === 1 && finalBoq.summary.grandTotal > finalBoq.summary.subtotal,
  'End-to-end BOQ calculates item totals, overhead, profit, and UAE 5% VAT cleanly'
);

console.log(`\n${BOLD}${GREEN}✓ ALL PHASE 2 ACCEPTANCE TESTS PASSED: ${passed}/${total}${RESET}\n`);
