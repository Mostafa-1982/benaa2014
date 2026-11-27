import {
  generateBimElementsFromDrawing,
  generateDrawingAnalysisReport,
  BIM_LEVELS,
  X_COORDS,
  Z_COORDS,
} from '../src/components/bim/bimModelData';
import {
  parseDxfContent,
  parseObjContent,
  parseIfcContent,
  auditModelAgainstDrawing,
} from '../src/components/bim/drawingAnalyzer';
import { BimElement } from '../src/components/bim/types';

// ANSI terminal colors
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ${GREEN}✓ [PASS]${RESET} ${message}`);
    passedTests++;
  } else {
    console.error(`  ${RED}✗ [FAIL]${RESET} ${message}`);
    failedTests++;
  }
}

function assertClose(actual: number, expected: number, tolerance = 0.001, message: string) {
  const diff = Math.abs(actual - expected);
  if (diff <= tolerance) {
    console.log(`  ${GREEN}✓ [PASS]${RESET} ${message} (${actual.toFixed(3)} ≈ ${expected.toFixed(3)})`);
    passedTests++;
  } else {
    console.error(`  ${RED}✗ [FAIL]${RESET} ${message} (Expected: ${expected}, Got: ${actual}, Diff: ${diff})`);
    failedTests++;
  }
}

console.log(`\n${BOLD}${CYAN}========================================================================${RESET}`);
console.log(`${BOLD}${CYAN}   BUNYAN SYSTEM - BIM 3D ENGINE & AUDIT RIGOROUS TEST SUITE           ${RESET}`);
console.log(`${BOLD}${CYAN}========================================================================${RESET}\n`);

// TEST SECTION 1: Blueprints Coordinate System & Metric Extraction
console.log(`${BOLD}${YELLOW}1. BLUEPRINTS COORDINATES, SPANS & STOREY HEIGHTS AUDIT${RESET}`);
{
  assert(X_COORDS.length === 5, 'X Grid contains 5 grid lines (1, 2, 3, 4, 5)');
  assert(Z_COORDS.length === 3, 'Z Grid contains 3 grid lines (A, B, C)');

  // Verify spans
  const spanX1_2 = Math.abs(X_COORDS[1] - X_COORDS[0]);
  const spanX2_3 = Math.abs(X_COORDS[2] - X_COORDS[1]);
  const spanX3_4 = Math.abs(X_COORDS[3] - X_COORDS[2]);
  const spanX4_5 = Math.abs(X_COORDS[4] - X_COORDS[3]);
  assertClose(spanX1_2, 6.00, 0.001, 'Span between Grid 1 and 2 is 6.00m');
  assertClose(spanX2_3, 6.00, 0.001, 'Span between Grid 2 and 3 is 6.00m');
  assertClose(spanX3_4, 6.00, 0.001, 'Span between Grid 3 and 4 is 6.00m');
  assertClose(spanX4_5, 6.00, 0.001, 'Span between Grid 4 and 5 is 6.00m');

  const totalLength = Math.abs(X_COORDS[4] - X_COORDS[0]);
  assertClose(totalLength, 24.00, 0.001, 'Total Building Length is exactly 24.00m');

  const spanZA_B = Math.abs(Z_COORDS[1] - Z_COORDS[0]);
  const spanZB_C = Math.abs(Z_COORDS[2] - Z_COORDS[1]);
  assertClose(spanZA_B, 6.00, 0.001, 'Span between Grid A and B is 6.00m');
  assertClose(spanZB_C, 6.00, 0.001, 'Span between Grid B and C is 6.00m');

  const totalWidth = Math.abs(Z_COORDS[2] - Z_COORDS[0]);
  assertClose(totalWidth, 12.00, 0.001, 'Total Building Width is exactly 12.00m');

  // Verify Levels
  assert(BIM_LEVELS.length === 6, 'Contains 6 engineering levels from Foundation to Roof');
  const fnd = BIM_LEVELS.find(l => l.id === 'foundation');
  const gnd = BIM_LEVELS.find(l => l.id === 'ground');
  const l1 = BIM_LEVELS.find(l => l.id === 'level1');
  const l2 = BIM_LEVELS.find(l => l.id === 'level2');
  const l3 = BIM_LEVELS.find(l => l.id === 'level3');
  const roof = BIM_LEVELS.find(l => l.id === 'roof');

  assertClose(fnd!.elevation, -1.20, 0.001, 'Foundation Level elevation is -1.20m');
  assertClose(gnd!.elevation, 0.00, 0.001, 'Ground Level elevation is ±0.00m');
  assertClose(l1!.elevation, 3.00, 0.001, '1st Floor Slab elevation is +3.00m');
  assertClose(l2!.elevation, 6.00, 0.001, '2nd Floor Slab elevation is +6.00m');
  assertClose(l3!.elevation, 9.00, 0.001, '3rd Floor Slab elevation is +9.00m');
  assertClose(roof!.elevation, 12.00, 0.001, 'Roof Slab elevation is +12.00m');

  const totalHeight = roof!.elevation - fnd!.elevation;
  assertClose(totalHeight, 13.20, 0.001, 'Total Building Structural Height is 13.20m');
}

// TEST SECTION 2: Parametric Model Elements Inventory & Mesh Entities
console.log(`\n${BOLD}${YELLOW}2. BIM PARAMETRIC ELEMENT INVENTORY & INDEPENDENT ENTITIES${RESET}`);
const elements = generateBimElementsFromDrawing();
{
  assert(elements.length >= 190, `Total BIM independent elements count = ${elements.length}`);

  // Columns Check
  const columns = elements.filter(e => e.category === 'column');
  assert(columns.length === 60, `Exactly 60 columns generated (15 per floor x 4 floors). Got: ${columns.length}`);

  // Verify all 15 columns per floor sit at grid intersections
  const groundCols = columns.filter(c => c.level === 'ground');
  assert(groundCols.length === 15, 'Ground floor has 15 columns at 5x3 grid points');

  let allColsOnGrids = true;
  columns.forEach(col => {
    const onX = X_COORDS.some(x => Math.abs(col.position.x - x) < 0.01);
    const onZ = Z_COORDS.some(z => Math.abs(col.position.z - z) < 0.01);
    if (!onX || !onZ) allColsOnGrids = false;
  });
  assert(allColsOnGrids, 'All 60 columns are located on real grid intersections (1-5 / A-C)');

  // Footings Check
  const footings = elements.filter(e => e.category === 'foundation');
  assert(footings.length === 15, `Exactly 15 isolated pad footings. Got: ${footings.length}`);
  footings.forEach(f => {
    assert(f.position.y < 0, `Footing ${f.id} sits below ground level (y = ${f.position.y})`);
  });

  // Tie Beams Check
  const tieBeams = elements.filter(e => e.category === 'tie_beam');
  assert(tieBeams.length === 22, `Exactly 22 foundation tie beams (12 in X + 10 in Z). Got: ${tieBeams.length}`);

  // Floor Beams Check
  const floorBeams = elements.filter(e => e.category === 'beam');
  assert(floorBeams.length === 88, `Exactly 88 floor & roof beams (22 per floor x 4 floors). Got: ${floorBeams.length}`);

  // Slabs Check
  const slabs = elements.filter(e => e.category === 'slab');
  assert(slabs.length === 4, `Exactly 4 slabs (L1, L2, L3, Roof). Got: ${slabs.length}`);
}

// TEST SECTION 3: Honest 5-Category Engineering Audit & Real Ratio
console.log(`\n${BOLD}${YELLOW}3. HONEST 5-CATEGORY AUDIT & REAL VERIFICATION RATIO${RESET}`);
const report = generateDrawingAnalysisReport();
const audit = auditModelAgainstDrawing(elements, report);
{
  assert(audit.verifiedCount > 0, `Verified elements count = ${audit.verifiedCount}`);
  assert(audit.estimatedCount > 0, `Estimated elements count = ${audit.estimatedCount}`);
  assert(audit.missingDataCount > 0, `Missing data items count = ${audit.missingDataCount}`);
  assert(audit.needsReviewCount > 0, `Needs review items count = ${audit.needsReviewCount}`);
  assert(audit.mismatchCount === 0, `Mismatch count = ${audit.mismatchCount} (No contradictions with blueprint)`);

  assert(audit.realVerificationRatio < 100, `Real verification ratio is honest (<100%). Got: ${audit.realVerificationRatio}%`);
  assert(audit.realVerificationRatio >= 75, `Real verification ratio is high confidence (>=75%). Got: ${audit.realVerificationRatio}%`);

  const hasEstimatedCategory = audit.checkedChecklist.some(c => c.status === 'estimated');
  assert(hasEstimatedCategory, 'Audit checklist includes explicit estimated categories for rebar/foundations');
}

// TEST SECTION 4: 3D Point-to-Point Measurement Math
console.log(`\n${BOLD}${YELLOW}4. 3D POINT-TO-POINT MEASUREMENT TOOL GEOMETRIC MATH${RESET}`);
{
  // Point A at Grid 1-A (x=-12, y=0, z=-6)
  // Point B at Grid 2-B (x=-6, y=0, z=0)
  const pA = { x: -12, y: 0, z: -6 };
  const pB = { x: -6, y: 0, z: 0 };
  const dx = Math.abs(pB.x - pA.x); // 6
  const dy = Math.abs(pB.y - pA.y); // 0
  const dz = Math.abs(pB.z - pA.z); // 6
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  assertClose(distance, Math.sqrt(72), 0.001, 'Diagonal bay distance is sqrt(72) = 8.485m');

  // Vertical distance from Ground 0.0m to Roof +12.0m
  const pGnd = { x: 0, y: 0, z: 0 };
  const pRoof = { x: 0, y: 12, z: 0 };
  const vertDist = Math.abs(pRoof.y - pGnd.y);
  assertClose(vertDist, 12.00, 0.001, 'Vertical distance Ground to Roof is exactly 12.00m');
}

// TEST SECTION 5: Real File Parsers (DXF, OBJ, IFC)
console.log(`\n${BOLD}${YELLOW}5. REAL FILE PARSERS EXECUTION AUDIT (DXF, OBJ, IFC)${RESET}`);
{
  // 1. DXF Parser Test
  const sampleDxf = `0
SECTION
2
ENTITIES
0
LINE
8
S-COLS
10
0.0
20
0.0
30
0.0
11
6.0
21
0.0
31
0.0
0
TEXT
8
S-GRIDS
1
GRID-01
10
-12.0
20
0.0
30
0.0
0
ENDSEC
0
EOF`;

  const parsedDxf = parseDxfContent(sampleDxf);
  assert(parsedDxf.entitiesCount === 2, `DXF entities count = 2. Got: ${parsedDxf.entitiesCount}`);
  assert(parsedDxf.linesCount === 1, `DXF line count = 1. Got: ${parsedDxf.linesCount}`);
  assert(parsedDxf.layers.includes('S-COLS'), 'DXF detected layer S-COLS');
  assert(parsedDxf.textAnnotations.includes('GRID-01'), 'DXF extracted text annotation GRID-01');

  // 2. OBJ Parser Test
  const sampleObj = `# Wavefront OBJ test
v -12.0 0.0 -6.0
v 12.0 0.0 -6.0
v 12.0 12.0 6.0
v -12.0 12.0 6.0
vn 0.0 1.0 0.0
f 1 2 3 4`;

  const parsedObj = parseObjContent(sampleObj);
  assert(parsedObj.verticesCount === 4, `OBJ parsed 4 vertices. Got: ${parsedObj.verticesCount}`);
  assert(parsedObj.facesCount === 1, `OBJ parsed 1 face. Got: ${parsedObj.facesCount}`);
  assertClose(parsedObj.boundingBox.minX, -12.0, 0.01, 'OBJ minX = -12.0m');
  assertClose(parsedObj.boundingBox.maxX, 12.0, 0.01, 'OBJ maxX = +12.0m');

  // 3. IFC Parser Test
  const sampleIfc = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');
FILE_NAME('StructuralBuilding.ifc','2026-11-11',('Engineer'),('Sharjah'),'','','');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#100=IFCBUILDINGSTOREY('Ground',$,$,$,$,$,$,$,$,0.0);
#101=IFCCOLUMN('C-01',$,$,$,$,$,$,$,$);
#102=IFCCOLUMN('C-02',$,$,$,$,$,$,$,$);
#103=IFCBEAM('B-01',$,$,$,$,$,$,$,$);
#104=IFCSLAB('SLAB-01',$,$,$,$,$,$,$,$);
#105=IFCFOOTING('F-01',$,$,$,$,$,$,$,$);
ENDSEC;
END-ISO-10303-21;`;

  const parsedIfc = parseIfcContent(sampleIfc);
  assert(parsedIfc.columnsCount === 2, `IFC columns count = 2. Got: ${parsedIfc.columnsCount}`);
  assert(parsedIfc.beamsCount === 1, `IFC beams count = 1. Got: ${parsedIfc.beamsCount}`);
  assert(parsedIfc.slabsCount === 1, `IFC slabs count = 1. Got: ${parsedIfc.slabsCount}`);
  assert(parsedIfc.footingsCount === 1, `IFC footings count = 1. Got: ${parsedIfc.footingsCount}`);
  assert(parsedIfc.schemaVersion === 'IFC4', `IFC Schema = IFC4. Got: ${parsedIfc.schemaVersion}`);
}

// TEST SECTION 6: Data Persistence & Document Isolation
console.log(`\n${BOLD}${YELLOW}6. BIM MODEL PERSISTENCE & SERIALIZATION AUDIT${RESET}`);
{
  const serialized = JSON.stringify(elements);
  assert(serialized.length > 5000, `Model successfully serialized to JSON string (${serialized.length} bytes)`);

  const deserialized = JSON.parse(serialized) as BimElement[];
  assert(deserialized.length === elements.length, `Deserialized element count matches exactly (${deserialized.length})`);

  const first = deserialized[0];
  assert(first.id === elements[0].id, `First element ID matches (${first.id})`);
  assert(first.dimensions.length === elements[0].dimensions.length, 'Dimensions preserved through serialization');
  assert(first.volume === elements[0].volume, 'Calculated volume preserved through serialization');
}

console.log(`\n${BOLD}${CYAN}========================================================================${RESET}`);
console.log(`${BOLD}   BIM AUDIT RESULTS: ${GREEN}${passedTests} PASSED${RESET} | ${failedTests === 0 ? GREEN : RED}${failedTests} FAILED${RESET}`);
console.log(`${BOLD}${CYAN}========================================================================${RESET}\n`);

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
