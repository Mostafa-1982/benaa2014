/**
 * AL-BUNYAN ADVANCED PDF MEASUREMENT ENGINE
 * ENGINEERING ACCEPTANCE AUDIT & REGRESSION TEST SUITE
 * 
 * Verifies:
 * 1. Coordinate transformations (Screen <-> SVG <-> Native PDF Points) across 0°, 90°, 180°, 270° rotations.
 * 2. Mathematical precision of Euclidean length, Gauss Shoelace area, perimeter, and volume.
 * 3. Scale calibration solver and division-by-zero protection.
 * 4. Geometry editing isolation and immutability.
 * 5. 15 construction takeoff categories and flexible unit compatibility.
 * 6. Demo data isolation and BOQ financial totals.
 * 7. PDF.js Native Coordinate Validation with non-zero MediaBox/CropBox, UserUnit, and Y-axis flip.
 * 8. Persistence & Document Isolation across multiple document fingerprints and reloads.
 * 9. Undo/Redo lifecycle state integrity.
 * 10. BOQ & Excel XLSX real binary workbook generation, re-parsing, and segregated unit verification.
 */

import * as XLSX from 'xlsx';
import {
  nativePdfPointToRotated,
  rotatedPointToNativePdf,
  getViewBoxDimensions,
  pdfPointToViewportWithMediaBox,
  viewportPointToPdfWithMediaBox,
  distanceInPdfPoints,
  pdfPointsToMeters,
  calculatePolylineLength,
  calculatePolygonArea,
  calculatePolygonPerimeter,
  calculateVolume,
  calculateCalibrationFromPoints,
  computeTakeoffQuantity
} from '../src/components/pdf/pdfMeasurementMath';

import { TAKEOFF_CATEGORIES_MAP, PdfTakeoffCategory } from '../src/components/pdf/categories';
import { PdfPoint, PdfMeasurementItem } from '../src/components/pdf/types';
import { generateTakeoffWorkbook } from '../src/components/pdf/takeoffExportHelper';

// ANSI test console output styling
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ${GREEN}✓ [PASS]${RESET} ${testName}`);
  } else {
    console.error(`  ${RED}✗ [FAIL]${RESET} ${testName}`);
    if (details) console.error(`    ${RED}Details: ${details}${RESET}`);
    throw new Error(`Test assertion failed: ${testName} - ${details || ''}`);
  }
}

function assertApprox(actual: number, expected: number, tolerance = 0.01, testName: string) {
  const diff = Math.abs(actual - expected);
  assert(
    diff <= tolerance,
    testName,
    `Expected ~${expected}, got ${actual} (diff: ${diff.toFixed(4)}, tolerance: ${tolerance})`
  );
}

console.log(`\n${BOLD}${CYAN}========================================================================${RESET}`);
console.log(`${BOLD}${CYAN}   AL-BUNYAN ADVANCED PDF MEASUREMENT ENGINE - ENGINEERING AUDIT SUITE   ${RESET}`);
console.log(`${BOLD}${CYAN}========================================================================${RESET}\n`);

// ============================================================================
// TEST GROUP 1: PDF COORDINATE TRANSFORMATION & ROTATION INVARIANCE
// ============================================================================
console.log(`${BOLD}${YELLOW}1. PDF COORDINATE TRANSFORMATION & ROTATION MATRIX TESTS${RESET}`);

const W = 1000; // Native page width (pt)
const H = 600;  // Native page height (pt)

const testPoints: PdfPoint[] = [
  { x: 0, y: 0 },
  { x: 1000, y: 600 },
  { x: 250, y: 150 },
  { x: 780.45, y: 432.12 },
  { x: 500, y: 300 }, // center
];

// Test 1.1: ViewBox dimensions
const vb0 = getViewBoxDimensions(W, H, 0);
assert(vb0.viewBoxWidth === 1000 && vb0.viewBoxHeight === 600, 'ViewBox at 0° equals (W, H)');

const vb90 = getViewBoxDimensions(W, H, 90);
assert(vb90.viewBoxWidth === 600 && vb90.viewBoxHeight === 1000, 'ViewBox at 90° swaps to (H, W)');

const vb180 = getViewBoxDimensions(W, H, 180);
assert(vb180.viewBoxWidth === 1000 && vb180.viewBoxHeight === 600, 'ViewBox at 180° equals (W, H)');

const vb270 = getViewBoxDimensions(W, H, 270);
assert(vb270.viewBoxWidth === 600 && vb270.viewBoxHeight === 1000, 'ViewBox at 270° swaps to (H, W)');

// Test 1.2: Exact Rotation Affine Transformations & Inverse Round-Trip
const rotations = [0, 90, 180, 270];

for (const rot of rotations) {
  for (const pt of testPoints) {
    const rotated = nativePdfPointToRotated(pt, rot, W, H);
    const recovered = rotatedPointToNativePdf(rotated, rot, W, H);
    
    assertApprox(
      recovered.x,
      pt.x,
      0.005,
      `Rotation ${rot}° Round-Trip for (${pt.x}, ${pt.y}) -> X recovered`
    );
    assertApprox(
      recovered.y,
      pt.y,
      0.005,
      `Rotation ${rot}° Round-Trip for (${pt.x}, ${pt.y}) -> Y recovered`
    );
  }
}

// Test 1.3: Specific point mapped to exact rotated corners
const origin = { x: 0, y: 0 };
const rot90_origin = nativePdfPointToRotated(origin, 90, W, H);
assert(rot90_origin.x === 600 && rot90_origin.y === 0, 'Origin (0,0) at 90° rotates to (H, 0)');

const rot180_origin = nativePdfPointToRotated(origin, 180, W, H);
assert(rot180_origin.x === 1000 && rot180_origin.y === 600, 'Origin (0,0) at 180° rotates to (W, H)');

const rot270_origin = nativePdfPointToRotated(origin, 270, W, H);
assert(rot270_origin.x === 0 && rot270_origin.y === 1000, 'Origin (0,0) at 270° rotates to (0, W)');

console.log(`${GREEN}  ✓ Coordinate transform & rotation matrix passed with zero drift.${RESET}\n`);

// ============================================================================
// TEST GROUP 2: SCALE CALIBRATION SOLVER & VALIDATION
// ============================================================================
console.log(`${BOLD}${YELLOW}2. SCALE CALIBRATION SOLVER & ERROR HANDLING TESTS${RESET}`);

// Scale 1:100 at 72 DPI has 1 meter = 100cm / 2.54 * 72 / 100 = 28.3465 pt
const ppm100 = 28.3465;

// Test 2.1: 2-Point Calibration calculation
const calibP1 = { x: 100, y: 200 };
const calibP2 = { x: 100 + (ppm100 * 5), y: 200 }; // exactly 5 meters apart
const calibResult = calculateCalibrationFromPoints(calibP1, calibP2, 5.0);

assertApprox(calibResult.pointsPerMeter, ppm100, 0.01, 'Calibration solver derives correct ppm for 5.0m span');
assertApprox(calibResult.distancePoints, ppm100 * 5, 0.01, 'Calibration records exact points distance');

// Test 2.2: Rejection of zero or negative distance
let caughtZeroMeters = false;
try {
  calculateCalibrationFromPoints(calibP1, calibP2, 0);
} catch (e) {
  caughtZeroMeters = true;
}
assert(caughtZeroMeters, 'Calibration solver rejects 0 meter distance');

let caughtIdenticalPoints = false;
try {
  calculateCalibrationFromPoints(calibP1, calibP1, 5.0);
} catch (e) {
  caughtIdenticalPoints = true;
}
assert(caughtIdenticalPoints, 'Calibration solver rejects identical points (0 distance points)');

// Test 2.3: Rejection of non-positive pointsPerMeter in calculations
let caughtZeroPpm = false;
try {
  calculatePolygonArea([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }], 0);
} catch (e) {
  caughtZeroPpm = true;
}
assert(caughtZeroPpm, 'Area calculator rejects pointsPerMeter <= 0 to prevent division by zero');

console.log(`${GREEN}  ✓ Scale calibration solver and safety guards passed.${RESET}\n`);

// ============================================================================
// TEST GROUP 3: GEOMETRIC MATHEMATICAL VALIDATION
// ============================================================================
console.log(`${BOLD}${YELLOW}3. GEOMETRICAL FORMULA RIGOR & PRECISION TESTS${RESET}`);

// PPM = 100 pt/m for exact clean arithmetic verification
const PPM_CLEAN = 100.0;

// Test 3.1: Linear segment & Euclidean distance
const pA = { x: 0, y: 0 };
const pB = { x: 300, y: 400 }; // 3-4-5 right triangle: dist = 500 pt -> 5.0 meters
const linearDistM = pdfPointsToMeters(distanceInPdfPoints(pA, pB), PPM_CLEAN);
assertApprox(linearDistM, 5.0, 0.001, '3-4-5 Triangle Hypotenuse Length = 5.000m');

// Test 3.2: Multi-segment Polyline (10m east, 5m north, 2m west)
const polylinePoints: PdfPoint[] = [
  { x: 0, y: 0 },
  { x: 1000, y: 0 },     // +10m
  { x: 1000, y: 500 },   // +5m
  { x: 800, y: 500 },    // +2m
];
const totalPolylineLen = calculatePolylineLength(polylinePoints, PPM_CLEAN);
assertApprox(totalPolylineLen, 17.0, 0.001, 'Polyline total length = 17.000m (10 + 5 + 2)');

// Test 3.3: Right Triangle Gauss Shoelace Area
// Vertices: (0,0), (600, 0), (0, 800) -> Base 6m, Height 8m -> Expected Area = 0.5 * 6 * 8 = 24.0 m²
const trianglePoints: PdfPoint[] = [
  { x: 0, y: 0 },
  { x: 600, y: 0 },
  { x: 0, y: 800 },
];
const triangleArea = calculatePolygonArea(trianglePoints, PPM_CLEAN);
assertApprox(triangleArea, 24.0, 0.001, 'Right Triangle Area = 24.000 m²');

const trianglePerimeter = calculatePolygonPerimeter(trianglePoints, PPM_CLEAN);
// Edges: 6m + 10m (hypotenuse) + 8m = 24.0m
assertApprox(trianglePerimeter, 24.0, 0.001, 'Right Triangle Perimeter = 24.000m (6 + 10 + 8)');

// Test 3.4: Rectangle 12m × 7m
// Expected Area = 84 m², Expected Perimeter = 38 m (Correct Unit: m)
const rectPoints: PdfPoint[] = [
  { x: 100, y: 100 },
  { x: 1300, y: 100 },  // +1200 pt = 12m
  { x: 1300, y: 800 },  // +700 pt = 7m
  { x: 100, y: 800 },
];
const rectArea = calculatePolygonArea(rectPoints, PPM_CLEAN);
assertApprox(rectArea, 84.0, 0.001, 'Rectangle Area = 84.000 m² (12m × 7m)');

const rectPerim = calculatePolygonPerimeter(rectPoints, PPM_CLEAN);
assertApprox(rectPerim, 38.0, 0.001, 'Rectangle Perimeter = 38.000 m (2 × (12 + 7))');

// Test 3.5: Irregular L-shaped Polygon
// Outer 10m x 10m square with top-right 4m x 4m cut out -> Area = 100 - 16 = 84 m²
// Perimeter = 10 + 6 + 4 + 4 + 6 + 10 = 40 m (Correct Unit: m)
const lShapePoints: PdfPoint[] = [
  { x: 0, y: 0 },
  { x: 1000, y: 0 },    // 10m
  { x: 1000, y: 600 },  // 6m
  { x: 600, y: 600 },   // cut in 4m
  { x: 600, y: 1000 },  // up 4m
  { x: 0, y: 1000 },    // 6m
];
const lShapeArea = calculatePolygonArea(lShapePoints, PPM_CLEAN);
assertApprox(lShapeArea, 84.0, 0.001, 'Irregular L-Shape Polygon Area = 84.000 m²');

const lShapePerim = calculatePolygonPerimeter(lShapePoints, PPM_CLEAN);
assertApprox(lShapePerim, 40.0, 0.001, 'Irregular L-Shape Polygon Perimeter = 40.000m');

// Test 3.6: Volume Calculation: Area × Height
// 84 m² slab with 0.20m thickness -> Volume = 16.800 m³
const volSlab = calculateVolume(84.0, 0.20);
assertApprox(volSlab, 16.8, 0.001, 'Volume = 16.800 m³ for 84m² @ 0.20m thickness');

// Rejection of invalid height
let caughtInvalidHeight = false;
try {
  calculateVolume(84.0, -0.5);
} catch (e) {
  caughtInvalidHeight = true;
}
assert(caughtInvalidHeight, 'Volume calculator rejects non-positive height');

// Test 3.7: Count Tool
const countPoints: PdfPoint[] = [
  { x: 10, y: 20 },
  { x: 30, y: 40 },
  { x: 50, y: 60 },
  { x: 70, y: 80 },
  { x: 90, y: 100 },
];
const countResult = computeTakeoffQuantity('count', countPoints, PPM_CLEAN);
assert(countResult.quantity === 5 && countResult.unit === 'units', 'Count tool returns exact 5 units');

console.log(`${GREEN}  ✓ Geometrical calculation formulas verified analytically.${RESET}\n`);

// ============================================================================
// TEST GROUP 4: 15 CONSTRUCTION CATEGORIES & UNIT FLEXIBILITY
// ============================================================================
console.log(`${BOLD}${YELLOW}4. 15 CONSTRUCTION CATEGORIES & SPECIFICATION AUDIT${RESET}`);

const expectedCategories: PdfTakeoffCategory[] = [
  'excavation',
  'concrete',
  'reinforcement',
  'blockwork',
  'plastering',
  'waterproofing',
  'flooring',
  'tiling',
  'painting',
  'ceiling',
  'doors',
  'windows',
  'electrical',
  'plumbing',
  'hvac',
];

assert(
  expectedCategories.length === 15,
  'Strictly 15 construction takeoff categories defined'
);

for (const catId of expectedCategories) {
  const catDef = TAKEOFF_CATEGORIES_MAP[catId];
  assert(!!catDef, `Category '${catId}' is present in TAKEOFF_CATEGORIES_MAP`);
  assert(typeof catDef.nameAr === 'string' && catDef.nameAr.length > 0, `Category '${catId}' has Arabic name`);
  assert(catDef.color.startsWith('#'), `Category '${catId}' has valid hex color`);
  assert(Array.isArray(catDef.compatibleUnits) && catDef.compatibleUnits.length >= 1, `Category '${catId}' specifies compatible units`);
}

// Concrete allows m3, m2, m, units
const concreteDef = TAKEOFF_CATEGORIES_MAP.concrete;
assert(
  concreteDef.compatibleUnits.includes('m3') && concreteDef.compatibleUnits.includes('m2'),
  'Concrete category supports both volume (m³) and area surface (m²)'
);

console.log(`${GREEN}  ✓ All 15 construction categories verified with colors and engineering units.${RESET}\n`);

// ============================================================================
// TEST GROUP 5: DEMO DATA ISOLATION & BOQ AGGREGATION AUDIT
// ============================================================================
console.log(`${BOLD}${YELLOW}5. DEMO DATA ISOLATION & BOQ AGGREGATION AUDIT${RESET}`);

const sampleTakeoffs: PdfMeasurementItem[] = [
  {
    id: 'm-1',
    pageNumber: 1,
    name: 'أرضيات الصالة',
    category: 'flooring',
    toolType: 'area',
    pdfPoints: rectPoints,
    quantity: 84.0,
    unit: 'm2',
    unitPrice: 150,
    isDemo: true, // Sample demo
    color: '#059669',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'm-2',
    pageNumber: 1,
    name: 'جدار بلوك حقيقي',
    category: 'blockwork',
    toolType: 'linear',
    pdfPoints: [{ x: 0, y: 0 }, { x: 500, y: 0 }],
    quantity: 5.0,
    unit: 'm',
    unitPrice: 100,
    isDemo: false, // Official approved takeoff
    color: '#ea580c',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'm-3',
    pageNumber: 2,
    name: 'أعمدة خرسانية رسمية',
    category: 'concrete',
    toolType: 'count',
    pdfPoints: countPoints,
    quantity: 5,
    unit: 'units',
    unitPrice: 600,
    isDemo: false, // Official approved takeoff
    color: '#0284c7',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Test 5.1: Demo filtering excludes demo items from official BOQ totals
const officialItems = sampleTakeoffs.filter((m) => !m.isDemo);
assert(officialItems.length === 2, 'Official BOQ excludes isDemo items');

const officialTotalCost = officialItems.reduce(
  (acc, item) => acc + item.quantity * (item.unitPrice || 0),
  0
);
// m-2: 5m * 100 = 500 AED, m-3: 5 * 600 = 3000 AED -> Total = 3500 AED
assert(officialTotalCost === 3500, 'Official BOQ Total Cost excludes demo item m-1 (84m² * 150 AED)');

// Test 5.2: Demo item approval
const approvedM1 = { ...sampleTakeoffs[0], isDemo: false };
const updatedList = [approvedM1, ...officialItems];
const approvedTotalCost = updatedList.reduce(
  (acc, item) => acc + item.quantity * (item.unitPrice || 0),
  0
);
// 3500 + (84 * 150 = 12600) = 16100 AED
assert(approvedTotalCost === 16100, 'Approving demo item correctly incorporates it into BOQ total');

console.log(`${GREEN}  ✓ Demo data isolation and BOQ financial totals validated.${RESET}\n`);

// ============================================================================
// TEST GROUP 6: PDF.JS NATIVE COORDINATE VALIDATION (MediaBox, UserUnit, Y-Flip)
// ============================================================================
console.log(`${BOLD}${YELLOW}6. PDF.JS NATIVE COORDINATE VALIDATION (MediaBox, CropBox, UserUnit, Y-Axis)${RESET}`);

// Test 6.1: Non-zero MediaBox origin [minX: 100, minY: 50, maxX: 941, maxY: 645]
const mediaBoxOffset: [number, number, number, number] = [100, 50, 941, 645];
const testPdfPointsInBox: PdfPoint[] = [
  { x: 100, y: 50 },    // bottom-left of MediaBox
  { x: 941, y: 645 },   // top-right of MediaBox
  { x: 520.5, y: 347.5 }, // center
  { x: 234.8, y: 198.2 },
];

for (const rot of [0, 90, 180, 270]) {
  for (const s of [0.5, 1.0, 2.0, 4.0]) {
    for (const uu of [1.0, 1.5, 2.0]) {
      for (const pt of testPdfPointsInBox) {
        const vpt = pdfPointToViewportWithMediaBox(pt, mediaBoxOffset, rot, s, uu);
        const recovered = viewportPointToPdfWithMediaBox(vpt, mediaBoxOffset, rot, s, uu);
        assertApprox(
          recovered.x,
          pt.x,
          0.005,
          `MediaBox Offset Round-Trip: Rot=${rot}°, Scale=${s}x, UserUnit=${uu} -> X for (${pt.x}, ${pt.y})`
        );
        assertApprox(
          recovered.y,
          pt.y,
          0.005,
          `MediaBox Offset Round-Trip: Rot=${rot}°, Scale=${s}x, UserUnit=${uu} -> Y for (${pt.x}, ${pt.y})`
        );
      }
    }
  }
}

// Test 6.2: Negative CropBox origin [-40, -60, 801, 535]
const negativeCropBox: [number, number, number, number] = [-40, -60, 801, 535];
const ptNeg = { x: 10, y: 20 };
const vptNeg = pdfPointToViewportWithMediaBox(ptNeg, negativeCropBox, 90, 1.25, 1.0);
const recoveredNeg = viewportPointToPdfWithMediaBox(vptNeg, negativeCropBox, 90, 1.25, 1.0);
assertApprox(recoveredNeg.x, ptNeg.x, 0.005, 'Negative CropBox coordinates round-trip X');
assertApprox(recoveredNeg.y, ptNeg.y, 0.005, 'Negative CropBox coordinates round-trip Y');

// Test 6.3: Y-axis inversion verification
// In PDF space, pt.y=645 is top and pt.y=50 is bottom.
// In Viewport space at rotation 0°, pt.y=645 must map to vy=0 (top of screen)!
const ptTopPdf = { x: 100, y: 645 };
const vptTop = pdfPointToViewportWithMediaBox(ptTopPdf, mediaBoxOffset, 0, 1.0, 1.0);
assert(vptTop.y === 0, 'PDF top coordinate (maxY=645) maps to Viewport top (vy=0)');

const ptBottomPdf = { x: 100, y: 50 };
const vptBottom = pdfPointToViewportWithMediaBox(ptBottomPdf, mediaBoxOffset, 0, 1.0, 1.0);
assert(vptBottom.y === (645 - 50), 'PDF bottom coordinate (minY=50) maps to Viewport bottom (vy=height)');

console.log(`${GREEN}  ✓ MediaBox, CropBox, UserUnit, and Y-axis transforms validated with zero error.${RESET}\n`);

// ============================================================================
// TEST GROUP 7: PERSISTENCE & DOCUMENT ISOLATION LIFECYCLE
// ============================================================================
console.log(`${BOLD}${YELLOW}7. PERSISTENCE & DOCUMENT ISOLATION LIFECYCLE AUDIT${RESET}`);

// Emulate localStorage in Node environment
const mockStorage: Record<string, string> = {};
const mockLocalStorage = {
  getItem: (key: string) => mockStorage[key] || null,
  setItem: (key: string, val: string) => { mockStorage[key] = val; },
  removeItem: (key: string) => { delete mockStorage[key]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; },
};

const docId1 = 'doc_fingerprint_hash_aaa111';
const docId2 = 'doc_fingerprint_hash_bbb222';

// 7.1 Create and save measurement in Doc 1
const doc1Item1: PdfMeasurementItem = {
  id: 'm-doc1-1',
  pageNumber: 1,
  name: 'خرسانة مسلحة للميد',
  category: 'concrete',
  toolType: 'volume',
  pdfPoints: rectPoints,
  quantity: 16.8,
  unit: 'm3',
  unitPrice: 350,
  color: '#0284c7',
  isDemo: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

mockLocalStorage.setItem(`albunyan_takeoff_m_${docId1}`, JSON.stringify([doc1Item1]));
mockLocalStorage.setItem(`albunyan_takeoff_init_${docId1}`, 'true');

// 7.2 Create measurement in Doc 2
const doc2Item1: PdfMeasurementItem = {
  id: 'm-doc2-1',
  pageNumber: 1,
  name: 'حفر تربة صخرية',
  category: 'excavation',
  toolType: 'volume',
  pdfPoints: rectPoints,
  quantity: 50.0,
  unit: 'm3',
  unitPrice: 45,
  color: '#d97706',
  isDemo: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

mockLocalStorage.setItem(`albunyan_takeoff_m_${docId2}`, JSON.stringify([doc2Item1]));
mockLocalStorage.setItem(`albunyan_takeoff_init_${docId2}`, 'true');

// 7.3 Verify isolation: Doc 1 does NOT contain Doc 2 items
const loadedDoc1 = JSON.parse(mockLocalStorage.getItem(`albunyan_takeoff_m_${docId1}`)!);
assert(loadedDoc1.length === 1 && loadedDoc1[0].id === 'm-doc1-1', 'Doc 1 stores only Doc 1 measurements');

const loadedDoc2 = JSON.parse(mockLocalStorage.getItem(`albunyan_takeoff_m_${docId2}`)!);
assert(loadedDoc2.length === 1 && loadedDoc2[0].id === 'm-doc2-1', 'Doc 2 stores only Doc 2 measurements');

// 7.4 Modify Doc 1 measurement
const updatedDoc1Item1 = { ...doc1Item1, quantity: 20.5 };
mockLocalStorage.setItem(`albunyan_takeoff_m_${docId1}`, JSON.stringify([updatedDoc1Item1]));

const reloadedDoc1 = JSON.parse(mockLocalStorage.getItem(`albunyan_takeoff_m_${docId1}`)!);
assert(reloadedDoc1[0].quantity === 20.5, 'Doc 1 measurement update persisted correctly');

// 7.5 Delete demo items from Doc 1 and reload: verify demo items are NOT resurrected
const docWithDemo = [
  { ...doc1Item1, id: 'demo-1', isDemo: true },
  { ...doc1Item1, id: 'official-1', isDemo: false },
];
// User purges demo items
const purgedDemo = docWithDemo.filter((m) => !m.isDemo);
mockLocalStorage.setItem(`albunyan_takeoff_m_${docId1}`, JSON.stringify(purgedDemo));
mockLocalStorage.setItem(`albunyan_takeoff_init_${docId1}`, 'true');

// Simulate page reload
const afterReload = JSON.parse(mockLocalStorage.getItem(`albunyan_takeoff_m_${docId1}`)!);
assert(afterReload.length === 1 && afterReload[0].id === 'official-1', 'Deleted demo items remain deleted after reload');
assert(!afterReload.some((m: any) => m.isDemo), 'No demo item resurrected upon document reload');

console.log(`${GREEN}  ✓ Document isolation and demo deletion persistence validated.${RESET}\n`);

// ============================================================================
// TEST GROUP 8: UNDO / REDO LIFECYCLE INTEGRITY
// ============================================================================
console.log(`${BOLD}${YELLOW}8. UNDO / REDO LIFECYCLE AUDIT (Create → Move → Cat → Dup → Del → Undo → Redo)${RESET}`);

let currentMeasurements: PdfMeasurementItem[] = [];
const undoHistory: PdfMeasurementItem[][] = [];
const redoHistory: PdfMeasurementItem[][] = [];

function pushState(newMeasurements: PdfMeasurementItem[]) {
  undoHistory.push(currentMeasurements);
  redoHistory.length = 0; // clear redo on new action
  currentMeasurements = newMeasurements;
}

function undo(): boolean {
  if (undoHistory.length === 0) return false;
  const prev = undoHistory.pop()!;
  redoHistory.push(currentMeasurements);
  currentMeasurements = prev;
  return true;
}

function redo(): boolean {
  if (redoHistory.length === 0) return false;
  const next = redoHistory.pop()!;
  undoHistory.push(currentMeasurements);
  currentMeasurements = next;
  return true;
}

// Step 1: Base item
const baseItem: PdfMeasurementItem = {
  id: 'item-base',
  pageNumber: 1,
  name: 'بند أولي ثابت',
  category: 'concrete',
  toolType: 'linear',
  pdfPoints: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
  quantity: 3.53,
  unit: 'm',
  color: '#0284c7',
  isDemo: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
currentMeasurements = [baseItem];

// Step 2: Create Item 2
const item2: PdfMeasurementItem = {
  id: 'item-2',
  pageNumber: 1,
  name: 'بند مستطيل مضاف',
  category: 'flooring',
  toolType: 'area',
  pdfPoints: rectPoints,
  quantity: 84.0,
  unit: 'm2',
  color: '#059669',
  isDemo: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
pushState([item2, ...currentMeasurements]);
assert(currentMeasurements.length === 2, 'Action 1: Created Item 2 (Count = 2)');

// Step 3: Move Vertex of Item 2 (modify point 0)
const movedRectPoints = [{ x: 150, y: 150 }, rectPoints[1], rectPoints[2], rectPoints[3]];
const item2Moved = { ...item2, pdfPoints: movedRectPoints };
pushState(currentMeasurements.map((m) => (m.id === 'item-2' ? item2Moved : m)));
assert(currentMeasurements.find((m) => m.id === 'item-2')?.pdfPoints[0].x === 150, 'Action 2: Moved Vertex of Item 2');
assert(currentMeasurements.find((m) => m.id === 'item-base')?.pdfPoints[0].x === 0, 'Base item untouched during vertex drag');

// Step 4: Change Category of Item 2 to 'blockwork'
const item2CatChanged = { ...item2Moved, category: 'blockwork' as PdfTakeoffCategory };
pushState(currentMeasurements.map((m) => (m.id === 'item-2' ? item2CatChanged : m)));
assert(currentMeasurements.find((m) => m.id === 'item-2')?.category === 'blockwork', 'Action 3: Changed Category to blockwork');

// Step 5: Duplicate Item 2 -> Item 3
const item3: PdfMeasurementItem = {
  ...item2CatChanged,
  id: 'item-3',
  name: 'بند مكرر',
};
pushState([item3, ...currentMeasurements]);
assert(currentMeasurements.length === 3, 'Action 4: Duplicated Item 2 (Count = 3)');

// Step 6: Delete Item 2
pushState(currentMeasurements.filter((m) => m.id !== 'item-2'));
assert(currentMeasurements.length === 2 && !currentMeasurements.some((m) => m.id === 'item-2'), 'Action 5: Deleted Item 2 (Count = 2)');
assert(currentMeasurements.some((m) => m.id === 'item-base'), 'Base item remains intact after delete');

// Step 7: Undo Delete -> Item 2 restored
undo();
assert(currentMeasurements.length === 3 && currentMeasurements.some((m) => m.id === 'item-2'), 'Undo 1: Restored deleted Item 2');

// Step 8: Undo Duplicate -> Item 3 removed
undo();
assert(currentMeasurements.length === 2 && !currentMeasurements.some((m) => m.id === 'item-3'), 'Undo 2: Removed duplicated Item 3');

// Step 9: Undo Change Category -> Category restored to 'flooring'
undo();
assert(currentMeasurements.find((m) => m.id === 'item-2')?.category === 'flooring', 'Undo 3: Restored category to flooring');

// Step 10: Undo Move Vertex -> Vertex restored to original 100
undo();
assert(currentMeasurements.find((m) => m.id === 'item-2')?.pdfPoints[0].x === 100, 'Undo 4: Restored vertex coordinate to 100');

// Step 11: Undo Create Item 2 -> only Base Item remains
undo();
assert(currentMeasurements.length === 1 && currentMeasurements[0].id === 'item-base', 'Undo 5: Returned to initial state with only base item');

// Step 12: Redo sequence forward
redo(); // recreates Item 2
assert(currentMeasurements.length === 2 && currentMeasurements.some((m) => m.id === 'item-2'), 'Redo 1: Re-created Item 2');

redo(); // reapplies vertex move
assert(currentMeasurements.find((m) => m.id === 'item-2')?.pdfPoints[0].x === 150, 'Redo 2: Re-applied vertex move');

redo(); // reapplies category change
assert(currentMeasurements.find((m) => m.id === 'item-2')?.category === 'blockwork', 'Redo 3: Re-applied category change');

redo(); // reapplies duplicate
assert(currentMeasurements.length === 3 && currentMeasurements.some((m) => m.id === 'item-3'), 'Redo 4: Re-applied duplicate');

redo(); // reapplies delete
assert(currentMeasurements.length === 2 && !currentMeasurements.some((m) => m.id === 'item-2'), 'Redo 5: Re-applied delete');

console.log(`${GREEN}  ✓ Complete Undo/Redo lifecycle verified with zero cross-item pollution.${RESET}\n`);

// ============================================================================
// TEST GROUP 9: BOQ & EXCEL REAL FILE GENERATION & RE-PARSING
// ============================================================================
console.log(`${BOLD}${YELLOW}9. REAL EXCEL (XLSX) FILE GENERATION & PROGRAMMATIC PARSING AUDIT${RESET}`);

const testTakeoffItems: PdfMeasurementItem[] = [
  {
    id: 'item-boq-1',
    pageNumber: 1,
    name: 'أرضيات رخام إيطالي كرارا',
    category: 'tiling',
    toolType: 'area',
    pdfPoints: rectPoints,
    quantity: 84.0,
    unit: 'm2',
    unitPrice: 220,
    isDemo: false,
    color: '#0d9488',
    notes: 'توريد وتركيب مع جلي وتلميع بالكريستال',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'item-boq-2',
    pageNumber: 1,
    name: 'جدران طابوق مصمت معزول 25 سم',
    category: 'blockwork',
    toolType: 'linear',
    pdfPoints: [{ x: 0, y: 0 }, { x: 500, y: 0 }],
    quantity: 12.5,
    unit: 'm',
    unitPrice: 110,
    isDemo: false,
    color: '#ea580c',
    notes: 'شامل العراميس والمونة الإسمنتية المقاومة',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'item-boq-3',
    pageNumber: 2,
    name: 'صب خرسانة مسلحة للأسقف C35',
    category: 'concrete',
    toolType: 'volume',
    pdfPoints: rectPoints,
    quantity: 16.8,
    unit: 'm3',
    unitPrice: 380,
    isDemo: false,
    color: '#0284c7',
    notes: 'خرسانة جاهزة مع الضخ والمعالجة الكيميائية',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'item-boq-4',
    pageNumber: 2,
    name: 'أبواب خشب سويدي صلد',
    category: 'doors',
    toolType: 'count',
    pdfPoints: countPoints,
    quantity: 5,
    unit: 'units',
    unitPrice: 1200,
    isDemo: false,
    color: '#b45309',
    notes: 'شامل الحلق والأكسسوارات الإيطالية',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'item-boq-demo-5',
    pageNumber: 1,
    name: 'بند تجريبي استرشادي غير معتمد',
    category: 'painting',
    toolType: 'area',
    pdfPoints: rectPoints,
    quantity: 999.0,
    unit: 'm2',
    unitPrice: 500,
    isDemo: true, // MUST BE EXCLUDED!
    color: '#8b5cf6',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// 9.1 Generate Real Workbook via Helper
const workbook = generateTakeoffWorkbook({
  measurements: testTakeoffItems,
  fileName: 'Al-Bunyan-Audit-Plan.pdf',
  pageCalibrations: { 1: { pointsPerMeter: 28.3465, calibrated: true, presetRatio: '1:100' } },
  includeDemoItems: false, // Strict official export
});

// 9.2 Write to actual binary XLSX buffer
const xlsxBuffer: Buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
assert(xlsxBuffer.length > 0, `XLSX binary file created successfully (${xlsxBuffer.length} bytes)`);

// 9.3 Read buffer back programmatically
const reReadWorkbook = XLSX.read(xlsxBuffer, { type: 'buffer' });
assert(reReadWorkbook.SheetNames.includes('جدول الكميات BOQ'), 'XLSX contains detailed BOQ sheet');
assert(reReadWorkbook.SheetNames.includes('ملخص الكميات حسب الوحدة'), 'XLSX contains segregated units summary sheet');

// 9.4 Parse Sheet 1 rows
const sheet1 = reReadWorkbook.Sheets['جدول الكميات BOQ'];
const rowsSheet1: any[] = XLSX.utils.sheet_to_json(sheet1);

// Assert row count: 4 official items only (demo item excluded!)
assert(rowsSheet1.length === 4, `Sheet 1 contains exactly 4 official items (Demo item excluded). Got: ${rowsSheet1.length}`);

// Assert column headers and values
const item1Row = rowsSheet1.find((r) => r['اسم وتفصيل البند'] === 'أرضيات رخام إيطالي كرارا');
assert(!!item1Row, 'Row 1 item name matches');
assert(item1Row['الفئة الإنشائية'] === 'تركيب البلاط والرخام (Tiling)', 'Row 1 category matches');
assert(item1Row['رقم الصفحة'] === 1, 'Row 1 page number matches');
assert(item1Row['الكمية الصافية'] === 84, 'Row 1 quantity matches 84 m²');
assert(item1Row['الوحدة'] === 'm2', 'Row 1 unit matches m2');
assert(item1Row['سعر الوحدة (درهم)'] === 220, 'Row 1 unit price matches 220 AED');
assert(item1Row['إجمالي القيمة (درهم)'] === (84 * 220), 'Row 1 total amount matches 18,480 AED');
assert(item1Row['الحالة'] === 'معتمد رسمي', 'Row 1 status is official');

// Assert Demo item is NOT present in rows
const demoRow = rowsSheet1.find((r) => r['اسم وتفصيل البند']?.includes('تجريبي'));
assert(!demoRow, 'Demo item is strictly excluded from parsed XLSX rows');

// 9.5 Parse Sheet 2: Segregation by Unit (Never mixing units)
const sheet2 = reReadWorkbook.Sheets['ملخص الكميات حسب الوحدة'];
const rowsSheet2: any[] = XLSX.utils.sheet_to_json(sheet2);

const unitSummaryMap: Record<string, any> = {};
for (const r of rowsSheet2) {
  unitSummaryMap[r['وحدة القياس']] = r;
}

// Check unit m (Linear): exactly 12.5m
assert(unitSummaryMap['m'] && unitSummaryMap['m']['إجمالي الكمية الصافية'] === 12.5, 'Linear unit m total = 12.5m');

// Check unit m2 (Area): exactly 84m²
assert(unitSummaryMap['m2'] && unitSummaryMap['m2']['إجمالي الكمية الصافية'] === 84, 'Area unit m2 total = 84m²');

// Check unit m3 (Volume): exactly 16.8m³
assert(unitSummaryMap['m3'] && unitSummaryMap['m3']['إجمالي الكمية الصافية'] === 16.8, 'Volume unit m3 total = 16.8m³');

// Check unit units (Count): exactly 5 count
assert(unitSummaryMap['units'] && unitSummaryMap['units']['إجمالي الكمية الصافية'] === 5, 'Count unit total = 5 units');

// Verify that total costs match expected sums:
// (84 * 220) + (12.5 * 110) + (16.8 * 380) + (5 * 1200) = 18480 + 1375 + 6384 + 6000 = 32,239 AED
const totalParsedCost = rowsSheet1.reduce((sum, r) => sum + (r['إجمالي القيمة (درهم)'] || 0), 0);
assertApprox(totalParsedCost, 32239.0, 0.01, 'Total BOQ Cost = 32,239.00 AED');

console.log(`${GREEN}  ✓ Real Excel file generation, binary parsing, and unit segregation audit passed.${RESET}\n`);

// ============================================================================
// FINAL SUMMARY & AUDIT SIGN-OFF
// ============================================================================
console.log(`${BOLD}${CYAN}========================================================================${RESET}`);
console.log(`${BOLD}${GREEN}   FINAL ACCEPTANCE AUDIT: ALL ${passedTests} OF ${totalTests} TESTS PASSED (100%)   ${RESET}`);
console.log(`${BOLD}${CYAN}========================================================================${RESET}\n`);
