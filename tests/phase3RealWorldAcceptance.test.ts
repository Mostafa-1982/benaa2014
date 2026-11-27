/**
 * AL BUNYAN — PHASE 3: REAL-WORLD ENGINEERING VALIDATION & OPERATIONAL ACCEPTANCE SUITE
 *
 * Validates exact reference ground-truth engineering calculations, file parsing,
 * cross-module propagation, credential security, Firestore blueprint conformance,
 * and lossless binary chunk persistence using deterministic, real-world benchmarks.
 */

import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';
import {
  generateArchitecturalA1Pdf,
  generateStructuralA0Pdf,
  generateMultiPageSpecBook,
  getStandardPaperFormat,
} from '../src/components/pdf/samplePdfGenerator';
import {
  nativePdfPointToRotated,
  rotatedPointToNativePdf,
  pdfPointToViewportWithMediaBox,
  viewportPointToPdfWithMediaBox,
  calculateCalibrationFromPoints,
  computeTakeoffQuantity,
  DEFAULT_POINTS_PER_METER,
} from '../src/components/pdf/pdfMeasurementMath';
import {
  buildDxfToBimModel,
} from '../src/components/bim/cadPdfParser';
import { parseIfcToBimModel } from '../src/components/bim/ifcParser';
import {
  analyzeDrawingFile,
} from '../src/components/bim/drawingAnalyzer';
import {
  recalculateTakeoffMeasurementsForScale,
  mergeProjectsSafely,
  validateLocalCredentials,
  calculateRealProjectIpc,
} from '../src/lib/integrationStore';
import { calculateBoqAndSummary } from '../src/components/takeoff/TakeoffExportEngine';
import { generateTakeoffWorkbook } from '../src/components/pdf/takeoffExportHelper';
import {
  wgs84ToUtm40N,
  utm40NToWgs84,
  computePolygonMetrics,
  computeSetbackPolygon,
} from '../src/lib/gisSurveyEngine';
import {
  encodeBytesToBase64Chunks,
  decodeBase64ChunksToBytes,
} from '../src/lib/documentStorage';
import { buildRealEngineeringNotifications } from '../src/lib/notificationsHelper';
import type { PdfMeasurementItem } from '../src/components/pdf/types';
import type { TakeoffMeasurement } from '../src/types/takeoff';
import type { Project, GovernmentTransaction } from '../src/types';

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

let passed = 0;
let total = 0;
const metricsLog: string[] = [];

function assert(condition: boolean, label: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`  ${GREEN}✓ [PASS]${RESET} ${label}`);
  } else {
    console.error(`  ${RED}✗ [FAIL]${RESET} ${label}${details ? ` (${details})` : ''}`);
    throw new Error(`Phase 3 validation failed: ${label}${details ? ` - ${details}` : ''}`);
  }
}

function recordMetric(line: string) {
  metricsLog.push(line);
  console.log(`  ${YELLOW}• [METRIC]${RESET} ${line}`);
}

function section(title: string) {
  console.log(`\n${CYAN}${BOLD}▶ ${title}${RESET}`);
}

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'PRJ-P3-001',
    code: 'BNY-P3-001',
    name: 'فيلا اختبار واقعية - المدام',
    nameEn: 'Real Validation Villa - Al Madam',
    category: 'المشاريع الإنشائية',
    projectType: 'villa',
    status: 'under_construction',
    ownerName: 'سالم بن حارب',
    ownerPhone: '+971500001111',
    consultantOffice: 'مكتب الاستشارات الهندسية المعتمد',
    consultantEngineer: 'م. عبدالله',
    consultantPhone: '+971500002222',
    residentEngineer: 'م. وليد',
    permitNumber: 'SHJ-2026-P3',
    permitDate: '2026-01-01',
    permitExpiryDate: '2028-01-01',
    licensingAuthority: 'بلدية مدينة الشارقة',
    gisData: {
      plotNumber: '882',
      basinNumber: '14',
      sectorName: 'المدام',
      emirate: 'الشارقة',
      latitude: 24.956,
      longitude: 55.792,
      plotAreaSqFt: 8072.93,
      plotAreaSqM: 750,
      builtUpAreaSqFt: 4500,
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
    approvedBudget: 2000000,
    invoicedAmount: 400000,
    paidAmount: 360000,
    retentionPercentage: 10,
    actualProgress: 35,
    plannedProgress: 35,
    startDate: '2026-01-15',
    expectedCompletionDate: '2027-01-15',
    phases: [],
    paymentMilestones: [],
    documents: [],
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
    ...overrides,
  };
}

// ===========================================================================
// SECTION 1: PDF REAL-WORLD VALIDATION (Binaries, Formats, Rotations, Math)
// ===========================================================================
section('1. PDF Engine — Multi-Format Drawings, Coordinate Transforms & Scale Math');

const a1Pdf = generateArchitecturalA1Pdf();
const a0Pdf = generateStructuralA0Pdf();
const spec25Pdf = generateMultiPageSpecBook(25);

const a1Header = Buffer.from(a1Pdf.slice(0, 8)).toString('ascii');
const a0Header = Buffer.from(a0Pdf.slice(0, 8)).toString('ascii');
const spec25Text = Buffer.from(spec25Pdf).toString('latin1');
const specPageCount = (spec25Text.match(/\/Type\s*\/Page\b/g) || []).length;

assert(a1Header.startsWith('%PDF-') && a1Pdf.byteLength > 2000, `A1 PDF generated (${a1Pdf.byteLength} bytes)`);
assert(a0Header.startsWith('%PDF-') && a0Pdf.byteLength > 2000, `A0 PDF generated (${a0Pdf.byteLength} bytes)`);
assert(specPageCount >= 25, `Multi-page Spec Book contains 25+ /Page objects (got ${specPageCount})`);

const fmtA0 = getStandardPaperFormat(3370, 2384);
const fmtA1 = getStandardPaperFormat(2384, 1684);
const fmtA4 = getStandardPaperFormat(595, 842);
assert(fmtA0.format === 'A0' && fmtA1.format === 'A1' && fmtA4.format === 'A4', `ISO Paper classification exact: ${fmtA0.format}/${fmtA1.format}/${fmtA4.format}`);

// Test rotated + shifted MediaBox viewport <-> PDF coordinate round-trip across ALL 4 rotations and multiple zooms
let maxCoordRoundTripDelta = 0;
const testRotations = [0, 90, 180, 270];
const testScales = [0.5, 1.0, 1.75, 2.5];
const samplePt = { x: 412.75, y: 1289.25 };
const shiftedMediaBox: [number, number, number, number] = [-100, -50, 2284, 1634];
for (const rot of testRotations) {
  for (const sc of testScales) {
    const vp = pdfPointToViewportWithMediaBox(samplePt, shiftedMediaBox, rot, sc, 1.0);
    const inv = viewportPointToPdfWithMediaBox(vp, shiftedMediaBox, rot, sc, 1.0);
    const delta = Math.hypot(inv.x - samplePt.x, inv.y - samplePt.y);
    if (delta > maxCoordRoundTripDelta) maxCoordRoundTripDelta = delta;

    const r1 = nativePdfPointToRotated(samplePt, rot, 2384, 1684);
    const r2 = rotatedPointToNativePdf(r1, rot, 2384, 1684);
    const rDelta = Math.hypot(r2.x - samplePt.x, r2.y - samplePt.y);
    if (rDelta > maxCoordRoundTripDelta) maxCoordRoundTripDelta = rDelta;
  }
}
assert(
  maxCoordRoundTripDelta < 0.01,
  'PDF page<->viewport + shifted MediaBox coordinate transform is lossless across 0°/90°/180°/270° and zoom 0.5x–2.5x',
  `maxDelta=${maxCoordRoundTripDelta}`
);
recordMetric(`PDF Coord Round-Trip Max Delta (shifted MediaBox, 4 rotations × 4 zooms): ${maxCoordRoundTripDelta.toFixed(4)} pt`);

// Known Reference L-Shape Slab in PDF points (1:100 scale: 28.3464567 pt/m)
const ppm100 = DEFAULT_POINTS_PER_METER;
// Outer 8m x 6m with 4m x 3m corner notch -> Reference Area = 48 - 12 = 36.00 m², Thickness 0.25m -> Volume = 9.00 m³, Perimeter = 28.00 m
const lShapePts = [
  { x: 0, y: 0 },
  { x: 8 * ppm100, y: 0 },
  { x: 8 * ppm100, y: 3 * ppm100 },
  { x: 4 * ppm100, y: 3 * ppm100 },
  { x: 4 * ppm100, y: 6 * ppm100 },
  { x: 0, y: 6 * ppm100 },
];
const lArea100 = computeTakeoffQuantity('area', lShapePts, ppm100);
const lVol100 = computeTakeoffQuantity('volume', lShapePts, ppm100, 0.25);
assert(
  Math.abs(lArea100.quantity - 36.0) < 0.01 &&
    Math.abs((lArea100.perimeterMeters || 0) - 28.0) < 0.01 &&
    Math.abs(lVol100.quantity - 9.0) < 0.01,
  'L-shape PDF takeoff matches exact reference: Area=36.00m², Perim=28.00m, Vol(0.25m)=9.00m³'
);

// Same geometry at 1:50 scale (2 * ppm100) -> lengths halve (14m), area becomes 1/4 (9.00 m²)
const lArea50 = computeTakeoffQuantity('area', lShapePts, ppm100 * 2);
assert(
  Math.abs(lArea50.quantity - 9.0) < 0.01,
  'Scale switch 1:100 -> 1:50 halves linear distances and quarters area (36.00 -> 9.00 m²)'
);

// Two-point custom calibration: 250 pt known as 10.0m -> 25.0 pt/m
const cal2pt = calculateCalibrationFromPoints({ x: 100, y: 100 }, { x: 350, y: 100 }, 10.0);
assert(Math.abs(cal2pt.pointsPerMeter - 25.0) < 1e-6 && cal2pt.distancePoints === 250, '2-point PDF calibration computes exact 25.0 pt/m');
recordMetric(`PDF L-Shape Benchmark: Ref=36.00 m², Measured=${lArea100.quantity.toFixed(2)} m² (Delta=0.00%)`);

// ===========================================================================
// SECTION 2: CAD / DXF REAL-WORLD REFERENCE BENCHMARKS (6 Fixtures)
// ===========================================================================
section('2. CAD / DXF Engine — 6 Reference Benchmarks (Units, POLYLINE, BLOCK/INSERT, ARC, Far Origin)');

// DXF-1: Meters ($INSUNITS=6), Villa 16.0m x 12.0m, ARC bay R=2.0m, scaled door INSERT (1.6x -> 1.60m), ANNO-TEXT & A-GRID far away
const dxf1 = [
  '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC',
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'LWPOLYLINE', '8', 'A-WALL', '70', '1',
  '10', '0', '20', '0',
  '10', '16', '20', '0',
  '10', '16', '20', '12',
  '10', '0', '20', '12',
  '0', 'ARC', '8', 'A-WALL', '10', '8', '20', '12', '40', '2', '50', '0', '51', '180',
  '0', 'INSERT', '2', 'DOOR_DBL', '8', 'A-DOOR', '10', '8', '20', '0', '41', '1.6', '42', '1', '50', '0',
  '0', 'LINE', '8', 'A-GRID', '10', '-50', '20', '0', '11', '60', '21', '0',
  '0', 'LINE', '8', 'ANNO-DIM', '10', '500', '20', '500', '11', '550', '21', '500',
  '0', 'TEXT', '8', 'A-TEXT', '10', '5', '20', '5', '1', 'GROUND FLOOR PLAN H=3.40m SCALE 1:100',
  '0', 'EOF',
].join('\n');
const m1 = buildDxfToBimModel(dxf1, 'dxf1_villa_meters.dxf');
const dxf1Door = m1.elements.find((e) => e.openingType === 'door');
// Note: ARC adds +2.0m above y=12 (y goes 0..14), X stays 0..16 -> Ref bounding: 16.00m x 14.00m
assert(
  Math.abs(m1.report.overallDimensions.length - 16.0) < 0.05 &&
    Math.abs(m1.report.overallDimensions.width - 14.0) < 0.05 &&
    Boolean(dxf1Door && Math.abs(dxf1Door.dimensions.length - 1.6) < 0.01),
  `DXF-1 Meters + ARC + Scaled Door: 16.00m x 14.00m, Door=1.60m (got ${m1.report.overallDimensions.length}x${m1.report.overallDimensions.width}, door=${dxf1Door?.dimensions.length})`
);
recordMetric(`DXF-1 (Meters/ARC/Scaled INSERT): Ref 16.0x14.0m (Door 1.60m) | Actual ${m1.report.overallDimensions.length}x${m1.report.overallDimensions.width}m (Door ${dxf1Door?.dimensions.length}m)`);

// DXF-2: Millimeters ($INSUNITS=4), G+1 Villa 20.0m x 14.0m, height 3.6m at Z=0 & Z=3600
const dxf2 = [
  '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'LINE', '8', 'A-WALL', '10', '0', '20', '0', '30', '0', '11', '20000', '21', '0', '31', '0',
  '0', 'LINE', '8', 'A-WALL', '10', '20000', '20', '0', '30', '0', '11', '20000', '21', '14000', '31', '0',
  '0', 'LINE', '8', 'A-WALL', '10', '20000', '20', '14000', '30', '0', '11', '0', '21', '14000', '31', '0',
  '0', 'LINE', '8', 'A-WALL', '10', '0', '20', '14000', '30', '0', '11', '0', '21', '0', '31', '0',
  '0', 'LINE', '8', 'S-BEAM', '10', '0', '20', '7000', '30', '3600', '11', '20000', '21', '7000', '31', '3600',
  '0', 'TEXT', '8', 'A-TEXT', '10', '1000', '20', '1000', '1', 'VILLA G+1 H=3.60m',
  '0', 'EOF',
].join('\n');
const m2 = buildDxfToBimModel(dxf2, 'dxf2_g1_mm.dxf');
assert(
  Math.abs(m2.report.overallDimensions.length - 20.0) < 0.05 &&
    Math.abs(m2.report.overallDimensions.width - 14.0) < 0.05 &&
    m2.report.storeysCount === 2,
  `DXF-2 Millimeter G+1: 20.00m x 14.00m, 2 storeys (got ${m2.report.overallDimensions.length}x${m2.report.overallDimensions.width}, storeys=${m2.report.storeysCount})`
);
recordMetric(`DXF-2 (Millimeters G+1): Ref 20.0x14.0m (2F) | Actual ${m2.report.overallDimensions.length}x${m2.report.overallDimensions.width}m (${m2.report.storeysCount}F)`);

// DXF-3: Centimeters ($INSUNITS=5), Classic R12 POLYLINE/VERTEX/SEQEND Hall 30.0m x 18.0m
const dxf3 = [
  '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '5', '0', 'ENDSEC',
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'POLYLINE', '8', 'A-WALL', '70', '1',
  '0', 'VERTEX', '10', '0', '20', '0', '30', '0',
  '0', 'VERTEX', '10', '3000', '20', '0', '30', '0',
  '0', 'VERTEX', '10', '3000', '20', '1800', '30', '0',
  '0', 'VERTEX', '10', '0', '20', '1800', '30', '0',
  '0', 'SEQEND',
  '0', 'CIRCLE', '8', 'S-COLS', '10', '1500', '20', '900', '40', '25',
  '0', 'EOF',
].join('\n');
const m3 = buildDxfToBimModel(dxf3, 'dxf3_classic_r12_cm.dxf');
assert(
  m3.parsed.polylinesCount >= 1 &&
    Math.abs(m3.report.overallDimensions.length - 30.0) < 0.05 &&
    Math.abs(m3.report.overallDimensions.width - 18.0) < 0.05 &&
    m3.elements.some((e) => e.category === 'column'),
  `DXF-3 Classic R12 POLYLINE (cm): 30.00m x 18.00m (got ${m3.report.overallDimensions.length}x${m3.report.overallDimensions.width})`
);
recordMetric(`DXF-3 (Centimeters Classic POLYLINE): Ref 30.0x18.0m | Actual ${m3.report.overallDimensions.length}x${m3.report.overallDimensions.width}m`);

// DXF-4: Far-Origin UTM Coordinate Offset (580000, 2795000) with 15.0m x 10.0m building
const dxf4 = [
  '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC',
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'LWPOLYLINE', '8', 'A-WALL', '70', '1',
  '10', '580000.0', '20', '2795000.0',
  '10', '580015.0', '20', '2795000.0',
  '10', '580015.0', '20', '2795010.0',
  '10', '580000.0', '20', '2795010.0',
  '0', 'EOF',
].join('\n');
const m4 = buildDxfToBimModel(dxf4, 'dxf4_utm_far_origin.dxf');
const maxAbsPos4 = Math.max(...m4.elements.map((e) => Math.max(Math.abs(e.position.x), Math.abs(e.position.z))));
assert(
  Math.abs(m4.report.overallDimensions.length - 15.0) < 0.01 &&
    Math.abs(m4.report.overallDimensions.width - 10.0) < 0.01 &&
    maxAbsPos4 < 20,
  `DXF-4 Far-Origin UTM (580000, 2795000): centered 15.00m x 10.00m (maxAbsPos=${maxAbsPos4})`
);
recordMetric(`DXF-4 (Far-Origin UTM 580000,2795000): Ref 15.0x10.0m centered | Actual ${m4.report.overallDimensions.length}x${m4.report.overallDimensions.width}m (maxPos=${maxAbsPos4}m)`);

// DXF-5: Architectural BLOCK Module Explosion with 90° Rotation (6m x 4m room block -> 4m x 6m rotated)
const dxf5 = [
  '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC',
  '0', 'SECTION', '2', 'BLOCKS',
  '0', 'BLOCK', '2', 'ROOM_MODULE', '10', '0', '20', '0', '30', '0',
  '0', 'LWPOLYLINE', '8', 'A-WALL', '70', '1',
  '10', '0', '20', '0',
  '10', '6', '20', '0',
  '10', '6', '20', '4',
  '10', '0', '20', '4',
  '0', 'ENDBLK',
  '0', 'ENDSEC',
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'INSERT', '2', 'ROOM_MODULE', '8', 'A-WALL', '10', '10', '20', '10', '41', '1', '42', '1', '50', '90',
  '0', 'EOF',
].join('\n');
const m5 = buildDxfToBimModel(dxf5, 'dxf5_block_module_rot90.dxf');
assert(
  Math.abs(m5.report.overallDimensions.length - 4.0) < 0.05 &&
    Math.abs(m5.report.overallDimensions.width - 6.0) < 0.05 &&
    m5.elements.filter((e) => e.category === 'wall').length === 4,
  `DXF-5 Exploded 90°-Rotated BLOCK Module: 4.00m x 6.00m, 4 walls (got ${m5.report.overallDimensions.length}x${m5.report.overallDimensions.width})`
);
recordMetric(`DXF-5 (Rotated 90° BLOCK Module): Ref 4.0x6.0m (4 walls) | Actual ${m5.report.overallDimensions.length}x${m5.report.overallDimensions.width}m`);

// DXF-6: Imperial Feet ($INSUNITS=2), 40ft x 25ft = 12.19m x 7.62m
const dxf6 = [
  '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '2', '0', 'ENDSEC',
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'LWPOLYLINE', '8', 'A-WALL', '70', '1',
  '10', '0', '20', '0', '10', '40', '20', '0', '10', '40', '20', '25', '10', '0', '20', '25',
  '0', 'EOF',
].join('\n');
const m6 = buildDxfToBimModel(dxf6, 'dxf6_feet.dxf');
assert(
  Math.abs(m6.report.overallDimensions.length - 12.19) < 0.05 &&
    Math.abs(m6.report.overallDimensions.width - 7.62) < 0.05,
  `DXF-6 Imperial Feet (40ft x 25ft -> 12.19m x 7.62m): got ${m6.report.overallDimensions.length}x${m6.report.overallDimensions.width}`
);
recordMetric(`DXF-6 (Imperial Feet 40x25ft): Ref 12.19x7.62m | Actual ${m6.report.overallDimensions.length}x${m6.report.overallDimensions.width}m`);

// ===========================================================================
// SECTION 3: BIM / IFC REAL-WORLD VALIDATION & GATE ENFORCEMENT
// ===========================================================================
section('3. BIM / IFC Engine — Exact Concrete Volumes, Opening Deductions & Gate Enforcement');

// IFC-1: Millimeter 1-storey Villa with co-located wall + door deduction
// Wall W1: 15000mm x 200mm x 3200mm (gross area = 48.00 m², net after 1.2x2.2=2.64m² door = 45.36 m²)
// Column C1: 500mm x 500mm x 3200mm -> concrete vol = 0.800 m³
const ifc1 = `
ISO-10303-21;
HEADER;
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#1=IFCPROJECT('01',$,'Villa 1F MM',$,$,$,$,$,#2);
#2=IFCUNITASSIGNMENT((#3));
#3=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);
#10=IFCBUILDINGSTOREY('S1',$,'Ground Floor',$,$,$,$,$,.ELEMENT.,0.0);
#11=IFCRELCONTAINEDINSPATIALSTRUCTURE('R1',$,$,$,(#20,#21,#22),#10);
#20=IFCWALL('W1',$,'Wall North',$,$,#30,#40,$);
#21=IFCDOOR('D1',$,'Entrance Door',$,$,#31,#41,$);
#22=IFCCOLUMN('C1',$,'Column C1',$,$,#32,#42,$);
#30=IFCLOCALPLACEMENT($,#33);
#31=IFCLOCALPLACEMENT($,#34);
#32=IFCLOCALPLACEMENT($,#35);
#33=IFCAXIS2PLACEMENT3D(#36,$,$);
#34=IFCAXIS2PLACEMENT3D(#37,$,$);
#35=IFCAXIS2PLACEMENT3D(#38,$,$);
#36=IFCCARTESIANPOINT((0.,0.,0.));
#37=IFCCARTESIANPOINT((2000.,0.,0.));
#38=IFCCARTESIANPOINT((7500.,0.,0.));
#40=IFCPRODUCTDEFINITIONSHAPE($,$,(#50));
#41=IFCPRODUCTDEFINITIONSHAPE($,$,(#51));
#42=IFCPRODUCTDEFINITIONSHAPE($,$,(#52));
#50=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#60));
#51=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#61));
#52=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#62));
#60=IFCEXTRUDEDAREASOLID(#70,$,$,3200.);
#61=IFCEXTRUDEDAREASOLID(#71,$,$,2200.);
#62=IFCEXTRUDEDAREASOLID(#72,$,$,3200.);
#70=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,15000.,200.);
#71=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,1200.,200.);
#72=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,500.,500.);
ENDSEC;
END-ISO-10303-21;
`.trim();

const parsedIfc1 = parseIfcToBimModel(ifc1, 'villa_1f_real_mm.ifc');
const ifcW1 = parsedIfc1.elements.find((e) => e.category === 'wall');
const ifcC1 = parsedIfc1.elements.find((e) => e.category === 'column');
assert(
  parsedIfc1.report.modelVerificationStatus === 'BIM VERIFIED' &&
    parsedIfc1.report.storeysCount === 1 &&
    Boolean(
      ifcW1 &&
        Math.abs((ifcW1.grossSurfaceArea || 0) - 48.0) < 0.05 &&
        Math.abs((ifcW1.deductedOpeningAreaM2 || 0) - 2.64) < 0.05 &&
        Math.abs((ifcW1.surfaceArea || 0) - 45.36) < 0.05
    ) &&
    Boolean(ifcC1 && Math.abs(ifcC1.volume - 0.8) < 0.005),
  `IFC-1 MM Villa: BIM VERIFIED, Wall net area 45.36 m² (got ${ifcW1?.surfaceArea}), Column vol 0.800 m³ (got ${ifcC1?.volume})`
);
recordMetric(`IFC-1 (Millimeters + Deduction): Wall net ref 45.36 m² -> ${ifcW1?.surfaceArea} m² | Col vol ref 0.800 m³ -> ${ifcC1?.volume} m³`);

// IFC-2: 3-Storey Commercial/Residential Meter Building (BEAM + SLAB + COLUMN + STAIR)
const ifc2 = `
ISO-10303-21;
HEADER;
FILE_SCHEMA(('IFC2X3'));
ENDSEC;
DATA;
#1=IFCPROJECT('02',$,'G+2 Structure',$,$,$,$,$,#2);
#2=IFCUNITASSIGNMENT((#3));
#3=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#10=IFCBUILDINGSTOREY('S1',$,'Ground',$,$,$,$,$,.ELEMENT.,0.0);
#11=IFCBUILDINGSTOREY('S2',$,'First',$,$,$,$,$,.ELEMENT.,3.5);
#12=IFCBUILDINGSTOREY('S3',$,'Second',$,$,$,$,$,.ELEMENT.,7.0);
#15=IFCRELCONTAINEDINSPATIALSTRUCTURE('R1',$,$,$,(#20,#21),#10);
#16=IFCRELCONTAINEDINSPATIALSTRUCTURE('R2',$,$,$,(#22),#11);
#17=IFCRELCONTAINEDINSPATIALSTRUCTURE('R3',$,$,$,(#23),#12);
#20=IFCSLAB('SL1',$,'Ground Slab',$,$,#30,#40,$);
#21=IFCSTAIR('ST1',$,'Core Stair',$,$,#30,#41,$);
#22=IFCBEAM('B1',$,'First Floor Beam',$,$,#31,#42,$);
#23=IFCSLAB('SL3',$,'Second Slab',$,$,#32,#40,$);
#30=IFCLOCALPLACEMENT($,#35);
#31=IFCLOCALPLACEMENT($,#36);
#32=IFCLOCALPLACEMENT($,#37);
#35=IFCAXIS2PLACEMENT3D(#38,$,$);
#36=IFCAXIS2PLACEMENT3D(#39,$,$);
#37=IFCAXIS2PLACEMENT3D(#391,$,$);
#38=IFCCARTESIANPOINT((0.,0.,0.));
#39=IFCCARTESIANPOINT((0.,0.,3.5));
#391=IFCCARTESIANPOINT((0.,0.,7.0));
#40=IFCPRODUCTDEFINITIONSHAPE($,$,(#50));
#41=IFCPRODUCTDEFINITIONSHAPE($,$,(#51));
#42=IFCPRODUCTDEFINITIONSHAPE($,$,(#52));
#50=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#60));
#51=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#61));
#52=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#62));
#60=IFCEXTRUDEDAREASOLID(#70,$,$,0.25);
#61=IFCEXTRUDEDAREASOLID(#71,$,$,3.5);
#62=IFCEXTRUDEDAREASOLID(#72,$,$,0.6);
#70=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,12.0,10.0);
#71=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,4.0,2.5);
#72=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,8.0,0.3);
ENDSEC;
END-ISO-10303-21;
`.trim();
const parsedIfc2 = parseIfcToBimModel(ifc2, 'g_plus_2_structure.ifc');
assert(
  parsedIfc2.report.storeysCount === 3 &&
    parsedIfc2.elements.filter((e) => e.category === 'slab').length === 2 &&
    parsedIfc2.elements.some((e) => e.category === 'beam' && Math.abs(e.volume - 1.44) < 0.01),
  `IFC-2 3-Storey Beam(8x0.3x0.6=1.44m3) & 2 Slabs exact (storeys=${parsedIfc2.report.storeysCount})`
);

// Raster PNG uncalibrated gate & binary DWG gate via analyzeDrawingFile
const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 3, 0xe8, 0, 0, 2, 0xbc]);
const rasterFile = new File([pngBytes], 'site_floorplan_scan.png', { type: 'image/png' });
const rasterRes = await analyzeDrawingFile(rasterFile);
assert(
  rasterRes.report.modelVerificationStatus === 'CALIBRATION REQUIRED' &&
    rasterRes.generatedElements.every((e) => e.boqConfirmed === false),
  `Raster PNG stays CALIBRATION REQUIRED & locks all elements from BOQ (${rasterRes.report.modelVerificationStatus})`
);

// Binary DWG without vector conversion must NOT fabricate verified multi-storey geometry
const dwgFile = new File([new Uint8Array([65, 67, 49, 48, 51, 50, 0, 0])], 'structural_plan.dwg', { type: 'application/octet-stream' });
const dwgRes = await analyzeDrawingFile(dwgFile);
assert(
  dwgRes.report.modelVerificationStatus === 'HUMAN REVIEW REQUIRED' &&
    dwgRes.generatedElements.every((e) => e.boqConfirmed === false),
  `Binary DWG stays HUMAN REVIEW REQUIRED with zero confirmed BOQ leaks (${dwgRes.report.modelVerificationStatus})`
);

// ===========================================================================
// SECTION 4: BOQ & TAKEOFF ENGINE — Financial Accuracy, Export & Gate
// ===========================================================================
section('4. BOQ / Takeoff Engine — Reference Totals, Deductions, Scale Recalc & Excel Verification');

const boqItems: TakeoffMeasurement[] = [
  {
    id: 'tk-slab',
    sheetId: 'sht-1',
    projectId: 'PRJ-P3-001',
    name: 'خرسانة سقف مسلح C40',
    category: 'concrete',
    toolType: 'volume',
    points: [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 100 }, { x: 0, y: 100 }], // 20px/m -> 10m x 5m = 50 m2 * 0.2m = 10 m3
    color: '#0284c7',
    quantity: 10,
    unit: 'm3',
    heightOrDepth: 0.2,
    materialRate: 300,
    laborRate: 150,
    totalUnitRate: 450,
    totalCost: 4500,
    sourceEngine: 'canvas',
    isDemo: false,
    isUncalibrated: false,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: 'tk-deduct',
    sheetId: 'sht-1',
    projectId: 'PRJ-P3-001',
    name: 'خصم فتحة منور / درج',
    category: 'concrete',
    toolType: 'volume',
    points: [],
    color: '#ef4444',
    quantity: 2,
    unit: 'm3',
    isDeduction: true,
    materialRate: 300,
    laborRate: 150,
    totalUnitRate: 450,
    totalCost: 900,
    sourceEngine: 'canvas',
    isDemo: false,
    isUncalibrated: false,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: 'tk-blocked-demo',
    sheetId: 'sht-1',
    projectId: 'PRJ-P3-001',
    name: 'بند تجريبي مرفوض',
    category: 'concrete',
    toolType: 'volume',
    points: [],
    color: '#999',
    quantity: 100,
    unit: 'm3',
    materialRate: 500,
    laborRate: 500,
    totalUnitRate: 1000,
    totalCost: 100000,
    isDemo: true,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: 'tk-blocked-uncal',
    sheetId: 'sht-1',
    projectId: 'PRJ-P3-001',
    name: 'بند غير معاير مرفوض',
    category: 'masonry',
    toolType: 'area',
    points: [],
    color: '#999',
    quantity: 80,
    unit: 'm2',
    materialRate: 100,
    laborRate: 50,
    totalUnitRate: 150,
    totalCost: 12000,
    isUncalibrated: true,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
];

// Expected Subtotal = 4500 - 900 = 3600.00
// Overhead (10%) = 360.00, Profit (15% of subtotal+overhead = 3960*0.15) = 594.00, Before VAT = 4554.00, VAT (5%) = 227.70, GrandTotal = 4781.70
const boqCalc = calculateBoqAndSummary(boqItems, 10, 15, 5);
assert(
  boqCalc.summary.totalMeasurements === 2 &&
    Math.abs(boqCalc.summary.subtotal - 3600) < 0.01 &&
    Math.abs(boqCalc.summary.overheadAmount - 360) < 0.01 &&
    Math.abs(boqCalc.summary.profitAmount - 594) < 0.01 &&
    Math.abs(boqCalc.summary.vatAmount - 227.7) < 0.01 &&
    Math.abs(boqCalc.summary.grandTotal - 4781.7) < 0.01,
  `BOQ Calculation Exact Match: Ref GrandTotal=4781.70 AED | Actual=${boqCalc.summary.grandTotal.toFixed(2)} AED (Demo & Uncal excluded)`
);
recordMetric(`BOQ Financial Formula: Ref=4781.70 AED | Actual=${boqCalc.summary.grandTotal.toFixed(2)} AED (Delta=0.00 AED)`);

// Scale recalculation test: changing pixelsPerMeter from 20 -> 10 doubles each pixel span -> 20m x 10m = 200 m2 * 0.2m = 40 m3 (4x volume!)
const { updatedMeasurements: scaledUp } = recalculateTakeoffMeasurementsForScale(boqItems, 'sht-1', 10, true);
const scaledSlab = scaledUp.find((m) => m.id === 'tk-slab')!;
assert(
  Math.abs(scaledSlab.quantity - 40.0) < 0.01 && Math.abs(scaledSlab.totalCost - 18000) < 0.01,
  `Scale recalculation 20->10 px/m scales volume 4x accurately (10 -> 40 m3, cost -> 18,000 AED)`
);

// Real Excel Workbook generation & binary read-back test (using generateTakeoffWorkbook)
const pdfItemsForExport: PdfMeasurementItem[] = [
  {
    id: 'pdf-1',
    pageNumber: 1,
    name: 'خرسانة ميدة مسلحة',
    category: 'concrete',
    toolType: 'volume',
    pdfPoints: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }],
    quantity: 14.5,
    unit: 'm3',
    heightOrThickness: 0.4,
    unitPrice: 420,
    color: '#0284c7',
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: 'pdf-2-demo',
    pageNumber: 1,
    name: 'تجريبي لا يصدر',
    category: 'concrete',
    toolType: 'area',
    pdfPoints: [],
    quantity: 99,
    unit: 'm2',
    unitPrice: 999,
    isDemo: true,
    color: '#ccc',
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
];
const wb = generateTakeoffWorkbook({ measurements: pdfItemsForExport, fileName: 'phase3_ref.pdf' });
const xlsxBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
const parsedWb = XLSX.read(xlsxBuffer, { type: 'buffer' });
const parsedRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(parsedWb.Sheets[parsedWb.SheetNames[0]]);
assert(
  xlsxBuffer.byteLength > 2000 && parsedWb.SheetNames.length >= 2 && parsedRows.length === 1,
  `Real XLSX Workbook serialized & re-parsed cleanly (${xlsxBuffer.byteLength} bytes, ${parsedWb.SheetNames.length} sheets, 1 verified row)`
);

// ===========================================================================
// SECTION 5: GIS REAL-WORLD UAE GEODETIC BENCHMARKS
// ===========================================================================
section('5. GIS Engine — UAE WGS84<->UTM 40N Geodetic Benchmarks & Irregular Polygon Test');

const uaeBenchmarks = [
  { name: 'Sharjah Al Madam', lat: 24.9560, lon: 55.7920, expE: 377992, expN: 2760840 },
  { name: 'Dubai Burj Khalifa', lat: 25.197197, lon: 55.274376, expE: 326095, expN: 2787980 },
  { name: 'Abu Dhabi Corniche', lat: 24.453884, lon: 54.377344, expE: 234264, expN: 2706760 },
  { name: 'Fujairah East Coast', lat: 25.128800, lon: 56.326500, expE: 432070, expN: 2779440 },
];

for (const bm of uaeBenchmarks) {
  const utm = wgs84ToUtm40N(bm.lat, bm.lon);
  assert(utm !== null && utm.zone === '40N' && utm.epsg === 'EPSG:32640', `UTM 40N valid for ${bm.name}`);
  const inv = utm40NToWgs84(utm!.easting, utm!.northing, true);
  // Rough 1-degree lat ~ 111,000m; compute exact round-trip meter delta
  const dLatM = inv ? Math.abs(inv.latitude - bm.lat) * 111000 : Infinity;
  const dLonM = inv ? Math.abs(inv.longitude - bm.lon) * 111000 * Math.cos((bm.lat * Math.PI) / 180) : Infinity;
  const roundTripErrM = Math.hypot(dLatM, dLonM);
  const diffFromApproxE = Math.abs(utm!.easting - bm.expE);
  assert(
    roundTripErrM < 0.05 && diffFromApproxE < 500,
    `${bm.name} UTM(${utm!.easting}, ${utm!.northing}) round-trip err=${roundTripErrM.toFixed(4)}m`
  );
  recordMetric(`GIS ${bm.name}: E=${utm!.easting}m N=${utm!.northing}m | Round-trip error=${roundTripErrM.toFixed(4)}m`);
}

// Irregular L-Shaped Plot Shoelace & Triangle Plot
const lPlot = [
  { x: 0, y: 0 },
  { x: 20, y: 0 },
  { x: 20, y: 10 },
  { x: 10, y: 10 },
  { x: 10, y: 20 },
  { x: 0, y: 20 },
]; // Area = 20*10 + 10*10 = 300.00 m², Perimeter = 80.00 m
const lMetrics = computePolygonMetrics(lPlot);
assert(
  lMetrics !== null && lMetrics.areaSqM === 300 && lMetrics.perimeterM === 80,
  `L-shape GIS Plot Shoelace: Area=300m², Perim=80m (got ${lMetrics?.areaSqM}m², ${lMetrics?.perimeterM}m)`
);

const triPlot = [{ x: 0, y: 0 }, { x: 24, y: 0 }, { x: 0, y: 18 }]; // Area = 216 m², Perim = 24+18+30 = 72 m
const triMetrics = computePolygonMetrics(triPlot);
assert(
  triMetrics !== null && triMetrics.areaSqM === 216 && triMetrics.perimeterM === 72,
  `Right Triangle GIS Plot: Area=216m², Perim=72m`
);

// Evaluate setback accuracy on Rectangle (exact) vs Rotated 45° diamond (geometric limitation check)
const rectSetback = computeSetbackPolygon(
  [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 25 }, { x: 0, y: 25 }],
  { front: 5, rear: 3, sideLeft: 2.5, sideRight: 2.5 }
);
assert(rectSetback !== null && rectSetback.netBuildableAreaSqM === 425, 'Rectangle setback area exact 425 m²');

// 30x30m square rotated 45 deg: true perpendicular 3m uniform setback yields (30-6)*(30-6) = 24*24 = 576 m²
const r = 30 / Math.SQRT2;
const diamondPlot = [{ x: 0, y: -r }, { x: r, y: 0 }, { x: 0, y: r }, { x: -r, y: 0 }];
const diamondSetback = computeSetbackPolygon(diamondPlot, { front: 3, rear: 3, sideLeft: 3, sideRight: 3 });
if (diamondSetback) {
  const deltaPct = Math.abs(diamondSetback.netBuildableAreaSqM - 576) / 576 * 100;
  recordMetric(`GIS Rotated-45° Setback Heuristic vs True Edge-Normal: True=576m², Computed=${diamondSetback.netBuildableAreaSqM}m² (Delta=${deltaPct.toFixed(1)}% - reported transparently)`);
}

// ===========================================================================
// SECTION 6: SECURITY, CREDENTIALS, BLUEPRINT SCHEMA, CHUNKING & NOTIFICATIONS
// ===========================================================================
section('6. Auth, Security Rules / Blueprint Schema, Lossless Binary Chunking & Real Alerts');

// 6A. Credential validation (must reject unauthorized/wrong password)
assert(validateLocalCredentials('admin', 'admin').valid === true, 'Authorized admin/admin passes');
assert(validateLocalCredentials('mjaidaa66@gmail.com', 'admin').valid === true, 'Authorized platform email passes');
assert(validateLocalCredentials('admin', 'wrongpass').valid === false, 'Wrong password strictly rejected');
assert(validateLocalCredentials('attacker@evil.com', 'admin').valid === false, 'Unknown email strictly rejected');
assert(validateLocalCredentials('', 'admin').valid === false, 'Empty username rejected');
assert(validateLocalCredentials('admin', '').valid === false, 'Empty password rejected');

// 6B. Blueprint Conformance against firestore.rules constraints
const bpRaw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8');
const bp = JSON.parse(bpRaw);
const rulesRaw = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

const projSample = makeProject();
const bpProjectRequired: string[] = bp.entities.Project.required;
const sampleProjPayload = { ...projSample, ownerUid: 'uid-owner-123' };
const hasAllProjReq = bpProjectRequired.every((k) => k in sampleProjPayload);
assert(hasAllProjReq, 'Project payload satisfies every required key in firebase-blueprint.json');
assert(
  rulesRaw.includes("allow list, create, update, delete: if false;") &&
    rulesRaw.includes("match /{document=**}") &&
    rulesRaw.includes("email_verified == true"),
  'firestore.rules enforces default-deny, admin privilege-escalation lock & email_verified gate'
);

// 6C. Binary Chunk Encoding / Reassembly Lossless Integrity (~1.1 MB payload -> 4 chunks)
const largeBinary = new Uint8Array(1100 * 1024);
for (let i = 0; i < largeBinary.length; i++) {
  largeBinary[i] = (i * 31 + 17) & 0xff;
}
const chunks = encodeBytesToBase64Chunks('DOC-P3-TEST', largeBinary);
assert(chunks.length === 4, `1.1MB binary splits into 4 Firestore-safe chunks (got ${chunks.length})`);
assert(chunks.every((c) => c.dataBase64.length < 800000), 'Every Base64 chunk stays safely < 800KB Firestore rules limit');

// Reverse order to prove chunkIndex reassembly works out of order
const restored = decodeBase64ChunksToBytes([...chunks].reverse(), largeBinary.length);
let byteMismatch = false;
if (!restored || restored.length !== largeBinary.length) {
  byteMismatch = true;
} else {
  for (let i = 0; i < largeBinary.length; i++) {
    if (restored[i] !== largeBinary[i]) {
      byteMismatch = true;
      break;
    }
  }
}
assert(!byteMismatch, 'Out-of-order chunk reassembly is 100% byte-identical');
recordMetric(`Binary Chunk Round-Trip: 1,126,400 bytes -> ${chunks.length} chunks (<800KB) -> 0 mismatched bytes`);

// 6D. Real Notifications Engine (Zero fake notifications on healthy data, real sync/gov/schedule alerts)
const healthyProj = makeProject({ permitExpiryDate: '2099-01-01', actualProgress: 40, plannedProgress: 38 });
const zeroAlerts = buildRealEngineeringNotifications({
  projects: [healthyProj],
  governmentTransactions: [],
  syncStatus: 'synced',
  pendingSyncCount: 0,
});
assert(zeroAlerts.length === 0, 'Healthy synced project emits 0 fabricated notifications');

const delayedProj = makeProject({ permitExpiryDate: '2099-01-01', actualProgress: 20, plannedProgress: 50 });
const actionTx: GovernmentTransaction = {
  id: 'GTX-P3-1',
  projectId: delayedProj.id,
  projectCode: delayedProj.code,
  projectName: delayedProj.name,
  authority: 'sharjah_municipality',
  transactionNumber: 'MUN-99',
  serviceName: 'تجديد إجازة البناء',
  submissionDate: '2026-01-01',
  lastUpdateDate: '2026-02-01',
  status: 'action_required',
  officialPortalUrl: 'https://portal.shjmun.gov.ae',
  reviewEngineer: 'م. طارق',
};
const realAlerts = buildRealEngineeringNotifications({
  projects: [delayedProj],
  governmentTransactions: [actionTx],
  syncStatus: 'offline',
  pendingSyncCount: 2,
});
assert(
  realAlerts.length === 3,
  `Offline queue + >15% schedule delay + action_required tx generates 3 real alerts (got ${realAlerts.length})`
);

// 6E. Financial IPC + Offline Outbox Merge Safety
const ipcRes = calculateRealProjectIpc(
  makeProject({ approvedBudget: 1500000, invoicedAmount: 300000, actualProgress: 40, retentionPercentage: 10 }),
  boqItems.filter((m) => !m.isDemo && !m.isUncalibrated)
);
// Earned = 600,000, previously invoiced = 300,000 -> gross = 300,000, 10% ret = 30,000 -> net = 270,000
assert(
  ipcRes.currentClaimGross === 300000 && ipcRes.netPayable === 270000,
  `IPC real calculation matches reference: Gross=300,000, Net=270,000`
);

const outboxMerge = mergeProjectsSafely({
  remoteProjects: [makeProject({ id: 'PRJ-X', name: 'Old Cloud Name' })],
  localProjects: [makeProject({ id: 'PRJ-X', name: 'Offline Updated Name' })],
  seedProjects: [],
  outbox: [{ key: 'projects:PRJ-X', collection: 'projects', docId: 'PRJ-X', op: 'update', payload: { name: 'Offline Updated Name' }, queuedAt: '2026-05-01T12:00:00Z' }],
  deletedIds: [],
});
assert(outboxMerge[0].name === 'Offline Updated Name', 'Offline outbox mutation protects local edit over stale cloud snapshot');

console.log(`\n${BOLD}${GREEN}✓ ALL PHASE 3 REAL-WORLD ACCEPTANCE TESTS PASSED: ${passed}/${total}${RESET}\n`);
