import { importedOngoingProjects } from '../src/data/importedProjects';
import {
  buildBimModelForProject,
  adaptBimModelForProject,
  detectProjectTypologyAndStoreys,
} from '../src/components/bim/bimModelData';
import {
  analyzeDrawingFile,
  auditModelAgainstDrawing,
  recalibrateBimModel,
  approveBimElement,
  recomputeReportFromElements,
} from '../src/components/bim/drawingAnalyzer';
import {
  parseIfcToBimModel,
  classifyModelVerificationStatus,
} from '../src/components/bim/ifcParser';
import { computeModelBounds } from '../src/components/bim/BimModelGenerator';
import {
  summarizeProjectBimModel,
  computeBimElementQuantityAndUnit,
} from '../src/lib/integrationStore';
import type { Project } from '../src/types';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ✓ [PASS] ${msg}`);
    passed++;
  } else {
    console.error(`  ✗ [FAIL] ${msg}`);
    failed++;
  }
}

function assertClose(actual: number, expected: number, tol: number, msg: string) {
  if (Math.abs(actual - expected) <= tol) {
    console.log(`  ✓ [PASS] ${msg} (${actual} ≈ ${expected})`);
    passed++;
  } else {
    console.error(`  ✗ [FAIL] ${msg} (Expected ${expected}, Got ${actual})`);
    failed++;
  }
}

async function run() {
  console.log('\n========================================================================');
  console.log('   NEXUS CONSTRUCT — SOURCE-ACCURATE BIM ENGINE ISOLATION & ACCURACY TEST');
  console.log('========================================================================\n');

  // -------------------------------------------------------------------------
  // 1. PROJECT 1: SINGLE-STOREY VILLA (proj-02: فيلا طابق ارضي) + REAL DXF
  // -------------------------------------------------------------------------
  console.log('1. TEST PROJECT 1: SINGLE-STOREY VILLA (فيلا طابق ارضي)');
  const projVilla1F = importedOngoingProjects.find((p) => p.id === 'proj-02') || importedOngoingProjects[0];
  const spec1F = detectProjectTypologyAndStoreys(projVilla1F);
  assert(spec1F.floorCount === 1, `Project "${projVilla1F.name}" detected as 1 storey (not 4). Got: ${spec1F.floorCount}`);
  assert(spec1F.typology === 'villa_1f', `Typology is villa_1f. Got: ${spec1F.typology}`);

  const built1F = buildBimModelForProject(projVilla1F);
  assert(built1F.report.storeysCount === 1, `Report storeysCount = 1. Got: ${built1F.report.storeysCount}`);
  assert(built1F.report.overallDimensions.aboveGroundHeight < 5.0, `Villa 1F height is < 5.0m (Got: ${built1F.report.overallDimensions.aboveGroundHeight}m, not 12m)`);
  assert(!built1F.elements.some((e) => e.category === 'stair'), 'Single-storey villa has NO phantom multi-storey staircase');
  assert(built1F.elements.some((e) => e.category === 'door_window' && e.openingType === 'door'), 'Single-storey villa includes main entrance door');
  assert(built1F.elements.some((e) => e.category === 'door_window' && e.openingType === 'window'), 'Single-storey villa includes architectural windows');
  assert(built1F.elements.every((e) => e.projectId === projVilla1F.id), 'All elements isolated with proj-02 projectId');

  const summary1F = summarizeProjectBimModel(built1F.elements, built1F.report);
  assert(summary1F.unconfirmedElementsCount === built1F.elements.length, 'Project-params baseline holds items as unconfirmed until CAD/IFC calibrated');

  // Now upload a real 1-storey DXF Villa Plan (14m x 11m in mm)
  const dxfVilla1F = `0
SECTION
2
HEADER
9
$INSUNITS
70
4
0
ENDSEC
0
SECTION
2
ENTITIES
0
LWPOLYLINE
8
A-WALL
70
1
10
0
20
0
10
14000
20
0
10
14000
20
11000
10
0
20
11000
0
LINE
8
A-DOOR
10
6000
20
0
11
7600
21
0
0
LINE
8
A-WINDOW
10
2000
20
0
11
4200
21
0
0
CIRCLE
8
S-COLS
10
0
20
0
40
200
0
CIRCLE
8
S-COLS
10
14000
20
0
40
200
0
CIRCLE
8
S-COLS
10
14000
20
11000
40
200
0
TEXT
8
A-TEXT
1
Ground Floor Villa Plan Scale 1:100 H=3.5m
10
1000
20
1000
0
ENDSEC
0
EOF`;

  const dxfFile = new File([dxfVilla1F], 'villa_1f_plan.dxf', { type: 'text/plain' });
  const dxfParsed = await analyzeDrawingFile(dxfFile);
  assert(dxfParsed.report.storeysCount === 1, `Real 1F Villa DXF produces 1 storey. Got: ${dxfParsed.report.storeysCount}`);
  assertClose(dxfParsed.report.overallDimensions.length, 14.0, 0.2, 'DXF Villa Length converted from 14000mm to 14.00m');
  assertClose(dxfParsed.report.overallDimensions.width, 11.0, 0.2, 'DXF Villa Width converted from 11000mm to 11.00m');
  assert(dxfParsed.generatedElements.some((e) => e.category === 'wall'), 'DXF extracted real wall elements');
  assert(dxfParsed.generatedElements.some((e) => e.category === 'door_window' && e.openingType === 'door'), 'DXF extracted A-DOOR opening');
  assert(dxfParsed.generatedElements.some((e) => e.category === 'door_window' && e.openingType === 'window'), 'DXF extracted A-WINDOW opening');
  assert(dxfParsed.generatedElements.filter((e) => e.category === 'column').length === 3, 'DXF extracted 3 CIRCLE columns');

  // Check DXF 2D plan strict reliability classification & opening deduction
  assert(
    dxfParsed.report.modelVerificationStatus === 'HUMAN REVIEW REQUIRED' ||
      dxfParsed.report.modelVerificationStatus === 'PARTIALLY EXTRACTED',
    `2D DXF with estimated/needs_review slabs is never classified BIM VERIFIED. Got: ${dxfParsed.report.modelVerificationStatus}`
  );
  const deductedDxfWall = dxfParsed.generatedElements.find(
    (e) => e.category === 'wall' && (e.deductedOpeningAreaM2 || 0) > 0
  );
  assert(
    Boolean(deductedDxfWall && deductedDxfWall.surfaceArea! < deductedDxfWall.grossSurfaceArea!),
    'DXF wall opening deductions subtract co-located door/window areas from gross surface area'
  );

  const dxfAudit = auditModelAgainstDrawing(dxfParsed.generatedElements, dxfParsed.report);
  assert(dxfAudit.mismatchCount === 0, `1F Villa DXF audit mismatchCount = 0. Got: ${dxfAudit.mismatchCount}`);

  // -------------------------------------------------------------------------
  // 2. PROJECT 2: TWO-STOREY VILLA (G+1) & CALIBRATION BOQ FLOW
  // -------------------------------------------------------------------------
  console.log('\n2. TEST PROJECT 2: TWO-STOREY VILLA (فيلا دورين G+1) & CALIBRATION GATE');
  const projVilla2F: Project = {
    ...projVilla1F,
    id: 'proj-villa-2f-test',
    code: 'BNY-V2F-01',
    name: 'فيلا سكنية دورين G+1 حسب التصميم',
    nameEn: 'Two Storey Villa G+1',
    projectType: 'villa',
    gisData: {
      ...projVilla1F.gisData,
      plotAreaSqM: 800,
      builtUpAreaSqFt: 4800,
      zoning: 'سكني خاص (G+1)',
    },
  };

  const built2F = buildBimModelForProject(projVilla2F);
  assert(built2F.report.storeysCount === 2, `Two-storey villa storeysCount = 2. Got: ${built2F.report.storeysCount}`);
  assertClose(built2F.report.overallDimensions.aboveGroundHeight, 6.8, 0.3, 'Two-storey villa height is ~6.80m');
  assert(built2F.elements.some((e) => e.category === 'stair'), 'Two-storey villa includes staircase');
  assert(
    built2F.elements.some((e) => e.category === 'slab' && Array.isArray(e.voidCutouts) && e.voidCutouts.length > 0),
    'Two-storey intermediate slab includes dynamic stairwell void cutout'
  );

  // Calibrate an unscaled raster image -> scale updated ONLY, BOQ remains locked pending engineer approval
  const imgFile = new File(['PNGDATA'], 'villa_2f_scan.png', { type: 'image/png' });
  const imgResult = await analyzeDrawingFile(imgFile);
  assert(imgResult.report.modelVerificationStatus === 'CALIBRATION REQUIRED', 'Raster image strictly enforces CALIBRATION REQUIRED');
  assert(imgResult.generatedElements.every((e) => e.boqConfirmed === false), 'Uncalibrated raster elements are locked from final BOQ confirmation');
  assert(
    !imgResult.generatedElements.some((e) => e.category === 'column' || e.category === 'foundation'),
    'Uncalibrated raster proxy emits zero fabricated structural columns or footings'
  );

  const calibrated2F = recalibrateBimModel({
    fileName: 'villa_2f_scan.png',
    lengthM: 18.0,
    widthM: 13.5,
    floorCount: 2,
    storeyHeightM: 3.4,
    projectId: projVilla2F.id,
    projectName: projVilla2F.name,
  });
  assert(
    calibrated2F.report.modelVerificationStatus === 'HUMAN REVIEW REQUIRED',
    `Manual calibration requires HUMAN REVIEW REQUIRED (never BIM VERIFIED). Got: ${calibrated2F.report.modelVerificationStatus}`
  );
  assertClose(calibrated2F.report.overallDimensions.length, 18.0, 0.01, 'Calibrated Length = 18.00m');
  assertClose(calibrated2F.report.overallDimensions.width, 13.5, 0.01, 'Calibrated Width = 13.50m');
  assert(
    calibrated2F.elements.every((e) => e.boqConfirmed === false),
    'Manual calibration leaves all elements boqConfirmed=false pending independent engineer review'
  );

  const summaryCal2F = summarizeProjectBimModel(calibrated2F.elements, calibrated2F.report);
  assert(
    summaryCal2F.confirmedCostAed === 0 && summaryCal2F.unconfirmedElementsCount === calibrated2F.elements.length,
    'BOQ Summary holds 100% of calibrated-only items as unconfirmed until per-element approval'
  );

  // Single-element Engineer Approval unlocks BOQ ONLY for the approved element
  const approvedFirst = approveBimElement(calibrated2F.elements[0], 'Audit Engineer');
  const updatedAfterOneApproval = calibrated2F.elements.map((el, i) => (i === 0 ? approvedFirst : el));
  const reportAfterOneApproval = recomputeReportFromElements(updatedAfterOneApproval, calibrated2F.report);
  assert(approvedFirst.boqConfirmed === true && approvedFirst.engineerApproved === true, 'approveBimElement stamps engineerApproved and boqConfirmed=true');
  assert(approvedFirst.provenance === 'engineer_approved' && Boolean(approvedFirst.engineerApprovedAt), 'approveBimElement records engineer_approved provenance & timestamp');
  assert(
    reportAfterOneApproval.modelVerificationStatus === 'HUMAN REVIEW REQUIRED',
    'Model remains HUMAN REVIEW REQUIRED when only 1 of N elements is approved'
  );
  const summaryOneApproved = summarizeProjectBimModel(updatedAfterOneApproval, reportAfterOneApproval);
  assert(
    summaryOneApproved.unconfirmedElementsCount === calibrated2F.elements.length - 1 && summaryOneApproved.confirmedCostAed > 0,
    'BOQ Summary unlocks cost ONLY for the single engineer-approved element'
  );

  // -------------------------------------------------------------------------
  // 3. PROJECT 3: MULTI-STOREY RESIDENTIAL BUILDING (REAL IFC STEP PARSE)
  // -------------------------------------------------------------------------
  console.log('\n3. TEST PROJECT 3: REAL 5-STOREY IFC STEP GEOMETRY EXTRACTION');
  const ifcMultiStorey = `ISO-10303-21;
HEADER;
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#1=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);
#10=IFCCARTESIANPOINT((0.,0.,0.));
#11=IFCDIRECTION((0.,0.,1.));
#12=IFCDIRECTION((1.,0.,0.));
#13=IFCAXIS2PLACEMENT3D(#10,#11,#12);
#20=IFCLOCALPLACEMENT($,#13);
#30=IFCBUILDINGSTOREY('G',$,'Ground Floor',$,$,#20,$,$,$,0.);
#31=IFCBUILDINGSTOREY('1F',$,'1st Floor',$,$,#20,$,$,$,3200.);
#32=IFCBUILDINGSTOREY('2F',$,'2nd Floor',$,$,#20,$,$,$,6400.);
#33=IFCBUILDINGSTOREY('3F',$,'3rd Floor',$,$,#20,$,$,$,9600.);
#34=IFCBUILDINGSTOREY('RF',$,'Roof',$,$,#20,$,$,$,12800.);
#40=IFCRECTANGLEPROFILEDEF(.AREA.,'ColProf',$,500.,500.);
#41=IFCEXTRUDEDAREASOLID(#40,#13,#11,3200.);
#42=IFCPRODUCTDEFINITIONSHAPE($,$,(#43));
#43=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#41));
#50=IFCCARTESIANPOINT((2000.,3000.,0.));
#51=IFCAXIS2PLACEMENT3D(#50,#11,#12);
#52=IFCLOCALPLACEMENT($,#51);
#60=IFCCOLUMN('C1-G',$,'Column C1',$,$,#52,#42,'C1');
#70=IFCCARTESIANPOINT((12000.,3000.,3200.));
#71=IFCAXIS2PLACEMENT3D(#70,#11,#12);
#72=IFCLOCALPLACEMENT($,#71);
#80=IFCCOLUMN('C2-1F',$,'Column C2',$,$,#72,#42,'C2');
#90=IFCRECTANGLEPROFILEDEF(.AREA.,'SlabProf',$,16000.,10000.);
#91=IFCEXTRUDEDAREASOLID(#90,#13,#11,220.);
#92=IFCPRODUCTDEFINITIONSHAPE($,$,(#93));
#93=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#91));
#94=IFCSLAB('S-RF',$,'Roof Slab',$,$,#20,#92,'SLAB-RF');
#100=IFCRECTANGLEPROFILEDEF(.AREA.,'WallProf',$,14000.,200.);
#101=IFCEXTRUDEDAREASOLID(#100,#13,#11,3000.);
#102=IFCPRODUCTDEFINITIONSHAPE($,$,(#103));
#103=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#101));
#104=IFCWALLSTANDARDCASE('W1',$,'Front Facade Wall',$,$,#52,#102,'W1');
#110=IFCRECTANGLEPROFILEDEF(.AREA.,'DoorProf',$,1200.,180.);
#111=IFCEXTRUDEDAREASOLID(#110,#13,#11,2200.);
#112=IFCPRODUCTDEFINITIONSHAPE($,$,(#113));
#113=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#111));
#114=IFCDOOR('D1',$,'Main Entrance',$,$,#52,#112,'D1');
ENDSEC;
END-ISO-10303-21;`;

  const ifcParsed = parseIfcToBimModel(ifcMultiStorey, 'tower_5f.ifc');
  assert(ifcParsed.storeysCount === 5, `IFC extracted exact 5 storeys (not hardcoded 4). Got: ${ifcParsed.storeysCount}`);
  assert(ifcParsed.lengthUnitFactor === 0.001, 'IFC recognized MILLIMETRE unit -> 0.001 factor');
  assert(ifcParsed.columnsCount === 2, 'IFC extracted 2 columns');
  assert(ifcParsed.wallsCount === 1, 'IFC extracted 1 wall');
  assert(ifcParsed.doorsCount === 1, 'IFC extracted 1 door');
  assert(ifcParsed.slabsCount === 1, 'IFC extracted 1 slab');
  assert(ifcParsed.report.modelVerificationStatus === 'BIM VERIFIED', `IFC model badge = BIM VERIFIED. Got: ${ifcParsed.report.modelVerificationStatus}`);

  const col1 = ifcParsed.elements.find((e) => e.gridRef === 'C1');
  assert(Boolean(col1), 'IFC Column C1 exists in generated elements');
  if (col1) {
    assertClose(col1.dimensions.length, 0.5, 0.01, 'IFC Column C1 width extracted as 0.50m');
    assertClose(col1.dimensions.height, 3.2, 0.01, 'IFC Column C1 height extracted as 3.20m');
    const qty = computeBimElementQuantityAndUnit(col1);
    assertClose(qty.quantity, 0.8, 0.01, 'IFC Column C1 concrete volume BOQ quantity = 0.80 m3');
  }

  // -------------------------------------------------------------------------
  // 4. DWG HONEST REVIEW & CROSS-PROJECT ISOLATION VERIFICATION
  // -------------------------------------------------------------------------
  console.log('\n4. TEST BINARY DWG GATE & PROJECT ISOLATION');
  const dwgFile = new File(['AC1032BINARYMOCKDATA A-WALL S-COLS'], 'legacy_plan.dwg', { type: 'application/acad' });
  const dwgParsed = await analyzeDrawingFile(dwgFile);
  assert(dwgParsed.report.modelVerificationStatus === 'HUMAN REVIEW REQUIRED', 'Binary DWG triggers HUMAN REVIEW REQUIRED without fabricating fake 4-storey template');

  // Verify adaptBimModelForProject preserves imported IFC when attached to a project
  const adaptedIfc = adaptBimModelForProject(ifcParsed.elements, ifcParsed.report, projVilla1F);
  assert(adaptedIfc.elements.length === ifcParsed.elements.length, 'adaptBimModelForProject preserves imported IFC geometry');
  assert(adaptedIfc.report.storeysCount === 5, 'adaptBimModelForProject preserves IFC 5 storeys instead of overwriting');

  const boundsIfc = computeModelBounds(ifcParsed.elements);
  assert(boundsIfc.sizeX >= 10 && boundsIfc.sizeY >= 3, 'computeModelBounds computes valid positive 3D bounding dimensions');

  // -------------------------------------------------------------------------
  // 5. SCANNED 0-VECTOR PDF & STRICT ACCEPTANCE CLASSIFICATION
  // -------------------------------------------------------------------------
  console.log('\n5. TEST SCANNED 0-VECTOR PDF GATE & STRICT CLASSIFICATION');
  const emptyPdf = new File(['%PDF-1.4\n%EmptyScanWithoutVectors\n'], 'scanned_blank.pdf', { type: 'application/pdf' });
  const emptyPdfParsed = await analyzeDrawingFile(emptyPdf);
  assert(
    emptyPdfParsed.generatedElements.length === 0,
    `0-vector/0-CV scanned PDF generates ZERO fabricated elements (Got: ${emptyPdfParsed.generatedElements.length})`
  );
  assert(
    emptyPdfParsed.report.modelVerificationStatus === 'EXTRACTION FAILED',
    `0-vector/0-CV scanned PDF classifies as EXTRACTION FAILED (Got: ${emptyPdfParsed.report.modelVerificationStatus})`
  );

  const mixedBadge = classifyModelVerificationStatus(
    [
      { ...ifcParsed.elements[0], status: 'verified' },
      { ...ifcParsed.elements[1], status: 'estimated' },
    ],
    { hasReliableScale: true }
  );
  assert(mixedBadge === 'PARTIALLY EXTRACTED', `Model with even 1 estimated item cannot be BIM VERIFIED (Got: ${mixedBadge})`);

  console.log('\n========================================================================');
  console.log(`   SOURCE-ACCURATE BIM RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================================\n');

  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
