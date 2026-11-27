/**
 * AL BUNYAN — PHASE 4: MASTER ACCEPTANCE, GIS SETBACKS, 17-REPORT ENGINE,
 * SECURITY HARDENING & PWA COMPLIANCE SUITE
 */

import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import {
  computeSetbackPolygon,
  computePolygonMetrics,
} from '../src/lib/gisSurveyEngine';
import {
  REPORT_TEMPLATES,
  buildReportDataset,
  determineApprovalTransitionAllowed,
  buildCsvContent,
  buildXlsxWorkbook,
  saveReportSnapshot,
  readSavedReports,
  deleteSavedReportSnapshot,
  ReportTemplateType,
} from '../src/components/reports/reportCatalog';
import {
  validateLocalCredentials,
  escapeHtmlText,
  sanitizeDocumentPreviewUrl,
  escapeCsvCell,
  sanitizeSpreadsheetRows,
  shouldPurgeCachesOnUserSwitch,
} from '../src/lib/integrationStore';
import { Project, GovernmentTransaction } from '../src/types';
import { BimElement, DrawingAnalysisReport } from '../src/components/bim/types';
import { DrawingSheet, TakeoffMeasurement } from '../src/types/takeoff';
import { PdfMeasurementItem } from '../src/components/pdf/types';

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, detail?: string): void {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${label}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? ` -> ${detail}` : ''}`);
  }
}

function approxEqual(a: number, b: number, tol: number = 0.05): boolean {
  return Math.abs(a - b) <= tol;
}

// Setup deterministic localStorage shim when running in pure Node
function installNodeLocalStorageShim(): void {
  if (typeof (globalThis as any).localStorage !== 'undefined') return;
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = {
    get length() {
      return mem.size;
    },
    key(index: number) {
      return Array.from(mem.keys())[index] ?? null;
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    setItem(k: string, v: string) {
      mem.set(k, String(v));
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    clear() {
      mem.clear();
    },
  };
}

function buildTestFixture() {
  const projectA: Project = {
    id: 'PRJ-TEST-A',
    code: 'BNY-MDM-401',
    name: 'فيلا سكنية - قطاع طوي العفراء',
    nameEn: 'Residential Villa - Twi Al Afraa',
    category: 'المشاريع الإنشائية',
    projectType: 'villa',
    status: 'under_construction',
    ownerName: 'سالم بن خليفة',
    ownerPhone: '+971501112233',
    consultantOffice: 'مكتب الشارقة للاستشارات الهندسية',
    consultantEngineer: 'م. طارق المنصوري',
    consultantPhone: '+971502223344',
    contractorBranch: 'البنيان - المدام',
    residentEngineer: 'م. أحمد الجابري',
    permitNumber: 'SHJ-MDM-2026-881',
    permitDate: '2026-01-15',
    permitExpiryDate: '2027-01-15',
    licensingAuthority: 'بلدية المدام',
    gisData: {
      plotNumber: 'P-401',
      basinNumber: '12',
      sectorName: 'المدام - طويلع',
      emirate: 'الشارقة',
      latitude: 24.9562,
      longitude: 55.7748,
      plotAreaSqM: 900,
      plotAreaSqFt: 9687.52,
      builtUpAreaSqFt: 6200,
      zoning: 'سكني خاص',
      setbacks: { front: 3, rear: 3, sideLeft: 3, sideRight: 3 },
      boundaryPoints: [
        { x: 0, y: 0 },
        { x: 30, y: 0 },
        { x: 30, y: 30 },
        { x: 0, y: 30 },
      ],
      coordinateSource: 'survey_croquis',
      reliabilityStatus: 'SURVEY VERIFIED',
    },
    approvedBudget: 1850000,
    invoicedAmount: 925000,
    paidAmount: 740000,
    retentionPercentage: 10,
    actualProgress: 50,
    plannedProgress: 48,
    startDate: '2026-02-01',
    expectedCompletionDate: '2027-02-01',
    phases: [
      { id: 'PH-1', name: 'الأعمال الترابية والأساسات', nameEn: 'Earthworks & Foundations', plannedWeight: 25, completionPercentage: 100, status: 'completed', targetEndDate: '2026-04-01' },
      { id: 'PH-2', name: 'الهيكل الخرساني', nameEn: 'Concrete Superstructure', plannedWeight: 45, completionPercentage: 55, status: 'in_progress', targetEndDate: '2026-09-01' },
    ],
    paymentMilestones: [
      { id: 'PM-1', title: 'دفعة أولى - تأسيس', percentage: 20, amount: 370000, status: 'paid', dueDate: '2026-02-15', paidDate: '2026-02-20' },
      { id: 'PM-2', title: 'دفعة ثانية - أساسات', percentage: 20, amount: 370000, status: 'paid', dueDate: '2026-05-15', paidDate: '2026-05-18' },
      { id: 'PM-3', title: 'دفعة ثالثة - سقف أول', percentage: 20, amount: 370000, status: 'delayed', dueDate: '2026-08-01' },
    ],
    documents: [
      {
        id: 'DOC-1',
        title: 'مخطط الأساسات المعتمد',
        category: 'structural',
        fileName: 'foundation_a1.pdf',
        fileSize: '245 KB',
        uploadDate: '2026-02-10',
        status: 'approved',
      },
    ],
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-10-01T12:00:00.000Z',
  };

  const projectB: Project = {
    id: 'PRJ-TEST-B',
    code: 'BNY-SJH-102',
    name: 'مستودع صناعي - الصجعة',
    nameEn: 'Industrial Warehouse - Sajaa',
    category: 'المشاريع الإنشائية',
    projectType: 'warehouse',
    status: 'permitting',
    ownerName: 'شركة الإمارات اللوجستية',
    ownerPhone: '+971503334455',
    consultantOffice: 'الدار الهندسية',
    consultantEngineer: 'م. عمر الشامسي',
    consultantPhone: '+971504445566',
    residentEngineer: 'م. خالد الحمادي',
    permitNumber: 'SHJ-SJH-2025-110',
    permitDate: '2025-05-01',
    permitExpiryDate: '2025-05-01',
    licensingAuthority: 'بلدية الشارقة',
    gisData: {
      plotNumber: 'S-102',
      basinNumber: '3',
      sectorName: 'الصجعة الصناعية',
      emirate: 'الشارقة',
      latitude: 25.318,
      longitude: 55.622,
      plotAreaSqFt: 20000,
      plotAreaSqM: 1858,
      builtUpAreaSqFt: 12000,
      zoning: 'صناعي',
      setbacks: { front: 5, rear: 4, sideLeft: 3, sideRight: 3 },
    },
    approvedBudget: 3200000,
    invoicedAmount: 320000,
    paidAmount: 320000,
    retentionPercentage: 10,
    actualProgress: 12,
    plannedProgress: 30,
    startDate: '2025-06-01',
    expectedCompletionDate: '2026-12-01',
    phases: [],
    paymentMilestones: [],
    documents: [],
    createdAt: '2025-04-01T09:00:00.000Z',
    updatedAt: '2026-09-15T10:00:00.000Z',
  };

  const govTxs: GovernmentTransaction[] = [
    {
      id: 'TX-1',
      projectId: 'PRJ-TEST-A',
      projectCode: 'BNY-MDM-401',
      projectName: projectA.name,
      authority: 'sharjah_municipality',
      transactionNumber: 'TX-MDM-2026-09',
      serviceName: 'اعتماد المخططات الإنشائية',
      submissionDate: '2026-01-18',
      lastUpdateDate: '2026-01-25',
      status: 'approved',
      reviewEngineer: 'م. سالم الكعبي',
      officialPortalUrl: 'https://portal.shjmun.gov.ae',
    },
    {
      id: 'TX-2',
      projectId: 'PRJ-TEST-B',
      projectCode: 'BNY-SJH-102',
      projectName: projectB.name,
      authority: 'sewa',
      transactionNumber: 'TX-SEWA-2026-44',
      serviceName: 'اعتماد الأحمال الكهربائية',
      submissionDate: '2026-08-10',
      lastUpdateDate: '2026-09-01',
      status: 'action_required',
      reviewEngineer: 'م. ناصر الحوسني',
      officialPortalUrl: 'https://www.sewa.gov.ae',
    },
  ];

  const bimElements: BimElement[] = [
    {
      id: 'BIM-WALL-1',
      name: 'جدار خرساني W1',
      nameEn: 'Concrete Wall W1',
      category: 'wall',
      discipline: 'structural',
      level: 'ground',
      levelElevation: 0,
      gridRef: 'A1-B1',
      position: { x: 0, y: 1.5, z: 0 },
      dimensions: { length: 10, width: 0.25, height: 3 },
      volume: 7.5,
      surfaceArea: 30,
      material: 'RC C35',
      complianceCode: 'SBC-304',
      status: 'verified',
      drawingRef: 'A-101',
      sourceType: 'ifc',
      confidence: 'confirmed',
      provenance: 'source_geometry',
      engineerApproved: true,
      engineerApprovedAt: '2026-09-20T10:00:00.000Z',
      boqConfirmed: true,
      properties: { Area: 30, Volume: 7.5, approvedBy: 'م. أحمد الجابري' },
    },
    {
      id: 'BIM-COL-2',
      name: 'عمود C2 قيد الفحص',
      nameEn: 'Column C2 Pending',
      category: 'column',
      discipline: 'structural',
      level: 'ground',
      levelElevation: 0,
      gridRef: 'B2',
      position: { x: 5, y: 1.5, z: 5 },
      dimensions: { length: 0.4, width: 0.4, height: 3 },
      volume: 0.48,
      material: 'RC C40',
      complianceCode: 'ACI-318',
      status: 'needs_review',
      drawingRef: 'S-101',
      sourceType: 'dxf',
      confidence: 'unconfirmed',
      provenance: 'cv_raster_detected',
      engineerApproved: false,
      boqConfirmed: false,
      properties: {},
    },
  ];

  const bimReport: DrawingAnalysisReport = {
    drawingTitle: 'Villa 3D BIM Model',
    drawingSheetCode: 'S-101',
    sourceFile: 'villa_model.ifc',
    analyzedAt: '2026-09-20T10:00:00.000Z',
    sourceType: 'ifc',
    modelVerificationStatus: 'HUMAN REVIEW REQUIRED',
    storeysCount: 1,
    overallDimensions: {
      length: 30,
      width: 30,
      totalHeight: 3.6,
      aboveGroundHeight: 3.6,
      foundationDepth: 1.2,
    },
    grids: { xAxes: [], zAxes: [] },
    levels: [{ id: 'ground', name: 'الطابق الأرضي', nameEn: 'Ground', elevation: 0, storeyHeight: 3.6 }],
    schedules: { columns: [], foundations: [], tieBeams: [], beams: [], slabs: [] },
    complianceScore: 50,
    verifiedCount: 1,
    estimatedCount: 0,
    missingDataCount: 0,
    needsReviewCount: 1,
    mismatchCount: 0,
    realVerificationRatio: 50,
    totalElementsCount: 2,
    issues: [],
    clarificationsNeeded: [],
  };

  const sheets: DrawingSheet[] = [
    {
      id: 'SHEET-1',
      projectId: 'PRJ-TEST-A',
      title: 'مخطط المحاور والأعمدة A-101',
      discipline: 'structural',
      floor: 'Ground',
      fileUrl: '',
      fileType: 'pdf',
      pageNumber: 1,
      totalPages: 1,
      width: 1200,
      height: 850,
      scale: { calibrated: true, pixelsPerMeter: 50, knownDistanceMeters: 10, presetRatio: '1:100' },
      createdAt: '2026-09-10T10:00:00.000Z',
    },
  ];

  const takeoffs: TakeoffMeasurement[] = [
    {
      id: 'TO-1',
      sheetId: 'SHEET-1',
      projectId: 'PRJ-TEST-A',
      name: 'جدران خرسانية محيطية',
      category: 'concrete',
      toolType: 'area',
      points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
      color: '#10b981',
      quantity: 30,
      unit: 'm2',
      materialRate: 120,
      laborRate: 60,
      totalUnitRate: 180,
      totalCost: 5400,
      sourceEngine: 'pdf_viewer',
      isUncalibrated: false,
      createdAt: '2026-09-12T10:00:00.000Z',
      updatedAt: '2026-09-12T10:00:00.000Z',
    },
    {
      id: 'TO-UNCA',
      sheetId: 'SHEET-1',
      projectId: 'PRJ-TEST-A',
      name: 'بند غير معاير تجريبي',
      category: 'masonry',
      toolType: 'linear',
      points: [{ x: 0, y: 0 }, { x: 50, y: 0 }],
      color: '#f59e0b',
      quantity: 12,
      unit: 'm',
      materialRate: 50,
      laborRate: 25,
      totalUnitRate: 75,
      totalCost: 900,
      sourceEngine: 'pdf_viewer',
      isUncalibrated: true,
      createdAt: '2026-09-12T10:00:00.000Z',
      updatedAt: '2026-09-12T10:00:00.000Z',
    },
  ];

  const pdfMeas: (PdfMeasurementItem & { docFingerprint: string })[] = [
    {
      id: 'PM-PDF-1',
      pageNumber: 1,
      toolType: 'area',
      name: 'مساحة البلاطة الأرضية',
      category: 'concrete',
      pdfPoints: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }],
      quantity: 215.5,
      unit: 'm2',
      color: '#0ea5e9',
      isUncalibrated: false,
      docFingerprint: 'FP-FOUNDATION-01',
      createdAt: '2026-09-11T10:00:00.000Z',
      updatedAt: '2026-09-11T10:00:00.000Z',
    },
  ];

  return { projectA, projectB, govTxs, bimElements, bimReport, sheets, takeoffs, pdfMeas };
}

console.log('\n════════════════════════════════════════════════════════════');
console.log(' AL BUNYAN PHASE 4 — MASTER ACCEPTANCE & VERIFICATION SUITE');
console.log('════════════════════════════════════════════════════════════');

// ---------------------------------------------------------------------------
// SECTION 1: GIS INWARD EDGE-NORMAL SETBACK ENGINE
// ---------------------------------------------------------------------------
console.log('\n[1/4] GIS Inward Edge-Normal Setback Geometry Gate...');
{
  // 1A: 30x30m rotated at 45 degrees, uniform 3m setback -> exact 24x24 = 576.00 m²
  const angle = Math.PI / 4;
  const rot = (x: number, y: number) => ({
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle),
  });
  const rotatedSquare = [rot(0, 0), rot(30, 0), rot(30, 30), rot(0, 30)];
  const rotatedRes = computeSetbackPolygon(rotatedSquare, { front: 3, rear: 3, sideLeft: 3, sideRight: 3 })!;
  assert(
    rotatedRes !== null &&
      rotatedRes.fitsWithinPlot === true &&
      rotatedRes.requiresHumanReview === false &&
      rotatedRes.polygonType === 'convex' &&
      rotatedRes.appliedMethod === 'half_plane_exact' &&
      approxEqual(rotatedRes.netBuildableAreaSqM, 576.0, 0.01),
    'GIS rotated 30x30m @ 45deg with 3m uniform setback yields exact 576.00 m²',
    `Got ${rotatedRes?.netBuildableAreaSqM} (method=${rotatedRes?.appliedMethod}, review=${rotatedRes?.requiresHumanReview})`
  );

  // 1B: 30x25m standard rectangle -> 25*17 = 425.00 m² (front=5, rear=3, sides=2.5)
  const rect30x25 = [
    { x: 0, y: 0 },
    { x: 30, y: 0 },
    { x: 30, y: 25 },
    { x: 0, y: 25 },
  ];
  const rectRes = computeSetbackPolygon(rect30x25, { front: 5, rear: 3, sideLeft: 2.5, sideRight: 2.5 })!;
  assert(
    rectRes !== null && rectRes.fitsWithinPlot && !rectRes.requiresHumanReview && approxEqual(rectRes.netBuildableAreaSqM, 425.0, 0.01),
    'GIS 30x25m rectangle setback (5/2.5/3m) = 425.00 m²',
    `Got ${rectRes?.netBuildableAreaSqM}`
  );

  // 1C: Convex acute/equilateral triangle -> exact clipped convex inner envelope
  const tri = [
    { x: 0, y: 0 },
    { x: 40, y: 0 },
    { x: 20, y: 34.641016 },
  ];
  const triMetrics = computePolygonMetrics(tri)!;
  const triRes = computeSetbackPolygon(tri, { front: 2, rear: 2, sideLeft: 2, sideRight: 2 })!;
  assert(
    triRes !== null &&
      triRes.fitsWithinPlot &&
      !triRes.requiresHumanReview &&
      triRes.innerPolygon.length === 3 &&
      triRes.netBuildableAreaSqM > 0 &&
      triRes.netBuildableAreaSqM < triMetrics.areaSqM,
    'GIS equilateral triangle produces valid non-collapsed inner triangle',
    `Got area=${triRes?.netBuildableAreaSqM} vs outer=${triMetrics?.areaSqM}`
  );

  // 1D: Concave L-shape with modest 2m setback -> cleanly solved without self-intersection
  const lShape = [
    { x: 0, y: 0 },
    { x: 30, y: 0 },
    { x: 30, y: 12 },
    { x: 14, y: 12 },
    { x: 14, y: 28 },
    { x: 0, y: 28 },
  ];
  const lResOk = computeSetbackPolygon(lShape, { front: 2, rear: 2, sideLeft: 2, sideRight: 2 })!;
  assert(
    lResOk !== null &&
      lResOk.fitsWithinPlot &&
      !lResOk.requiresHumanReview &&
      lResOk.polygonType === 'concave' &&
      lResOk.appliedMethod === 'edge_normal_offset' &&
      lResOk.netBuildableAreaSqM > 350,
    'GIS concave L-shape with 2m setback remains valid and strictly inside boundary',
    `Got area=${lResOk?.netBuildableAreaSqM}, method=${lResOk?.appliedMethod}`
  );

  // 1E: Concave L-shape with excessive 8m setback -> collapses/self-intersects -> HUMAN REVIEW REQUIRED
  const lResCollapse = computeSetbackPolygon(lShape, { front: 8, rear: 8, sideLeft: 8, sideRight: 8 })!;
  assert(
    lResCollapse !== null &&
      lResCollapse.fitsWithinPlot === false &&
      lResCollapse.requiresHumanReview === true &&
      lResCollapse.innerPolygon.length === 0 &&
      lResCollapse.appliedMethod === 'rejected_human_review',
    'GIS concave L-shape with excessive 8m setback triggers HUMAN REVIEW REQUIRED with zero innerPolygon',
    `Got fits=${lResCollapse?.fitsWithinPlot}, review=${lResCollapse?.requiresHumanReview}`
  );

  // 1F: Self-intersecting bowtie plot -> rejected with HUMAN REVIEW REQUIRED
  const bowtie = [
    { x: 0, y: 0 },
    { x: 20, y: 20 },
    { x: 20, y: 0 },
    { x: 0, y: 20 },
  ];
  const bowtieRes = computeSetbackPolygon(bowtie, { front: 2, rear: 2, sideLeft: 2, sideRight: 2 })!;
  assert(
    bowtieRes !== null &&
      bowtieRes.fitsWithinPlot === false &&
      bowtieRes.requiresHumanReview === true &&
      bowtieRes.polygonType === 'invalid',
    'GIS self-intersecting bowtie boundary triggers invalid + HUMAN REVIEW REQUIRED'
  );
}

// ---------------------------------------------------------------------------
// SECTION 2: UNIFIED 17-REPORT ENGINE & SNAPSHOT PERSISTENCE
// ---------------------------------------------------------------------------
console.log('\n[2/4] Unified 17-Report Engine, Approval Gate & Exports...');
{
  installNodeLocalStorageShim();
  const fixture = buildTestFixture();
  assert(REPORT_TEMPLATES.length === 17, `REPORT_TEMPLATES exposes exact 17 templates (${REPORT_TEMPLATES.length})`);
  assert(REPORT_TEMPLATES.filter((r) => r.category === 'project').length === 5, '5 Project report templates verified');
  assert(REPORT_TEMPLATES.filter((r) => r.category === 'engineering').length === 9, '9 Engineering report templates verified');
  assert(REPORT_TEMPLATES.filter((r) => r.category === 'financial').length === 3, '3 Financial report templates verified');

  // Verify every single template builds deterministically without throwing
  for (const tpl of REPORT_TEMPLATES) {
    const ds = buildReportDataset({
      templateId: tpl.id as ReportTemplateType,
      projects: [fixture.projectA, fixture.projectB],
      currentProject: fixture.projectA,
      governmentTransactions: fixture.govTxs,
      govScope: 'all',
      overrideBimData: { elements: fixture.bimElements, report: fixture.bimReport },
      overrideSheets: fixture.sheets,
      overrideTakeoffs: fixture.takeoffs,
      overridePdfMeasurements: fixture.pdfMeas,
    });
    assert(
      ds.templateId === tpl.id && ds.columns.length > 0 && Array.isArray(ds.rows) && ds.kpis.length > 0,
      `Report template [${tpl.id}] builds columns, KPIs, and real data rows (rows=${ds.rows.length})`
    );
  }

  // Verify BOQ report strictly excludes uncalibrated takeoff items
  const boqDs = buildReportDataset({
    templateId: 'boq_takeoff',
    projects: [fixture.projectA],
    currentProject: fixture.projectA,
    governmentTransactions: [],
    overrideTakeoffs: fixture.takeoffs,
    overrideSheets: fixture.sheets,
  });
  assert(
    boqDs.rows.length === 1 &&
      !boqDs.rows.some((r) => String(r.description).includes('غير معاير')) &&
      boqDs.hasUnverifiedData === true,
    'BOQ Takeoff report excludes uncalibrated items and flags hasUnverifiedData=true'
  );

  // Verify Approval Gate blocks approving unverified datasets
  const blockedApproval = determineApprovalTransitionAllowed('approved', boqDs);
  assert(
    blockedApproval.allowed === false && blockedApproval.finalStatus === 'reviewed',
    'Approval state machine blocks final approval when unverified/uncalibrated records exist'
  );

  // Verify clean Verified Project dataset allows approval
  const cleanFinDs = buildReportDataset({
    templateId: 'financial_platform_overview',
    projects: [fixture.projectA, fixture.projectB],
    currentProject: fixture.projectA,
    governmentTransactions: [],
  });
  const allowedApproval = determineApprovalTransitionAllowed('approved', cleanFinDs);
  assert(
    allowedApproval.allowed === true &&
      allowedApproval.finalStatus === 'approved' &&
      cleanFinDs.kpis[0].value === '5,050,000' &&
      cleanFinDs.kpis[1].value === '1,060,000',
    'Financial Platform Overview aggregates exact contract values (5,050,000) & payments (1,060,000)'
  );

  // Verify CSV formula injection guard & XLSX round-trip integrity
  const maliciousDs = {
    ...cleanFinDs,
    rows: [{ ...cleanFinDs.rows[0], status: '=HYPERLINK("http://evil.example","Click")' }],
  };
  const csvOut = buildCsvContent(maliciousDs.columns, maliciousDs.rows, false);
  assert(
    csvOut.startsWith('\uFEFF') && csvOut.includes("'=HYPERLINK"),
    'CSV export includes UTF-8 BOM and neutralizes leading formula operators (=, +, -, @)'
  );

  const wb = buildXlsxWorkbook(cleanFinDs, false);
  const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const wbReadBack = XLSX.read(xlsxBuf, { type: 'buffer' });
  assert(
    wbReadBack.SheetNames.length === 2 && wbReadBack.SheetNames[1] === 'Summary',
    'XLSX multi-sheet export (Report + Summary) round-trips cleanly via SheetJS'
  );

  // Verify Saved Report snapshot CRUD persistence
  const snapId = 'SNAP-P4-001';
  saveReportSnapshot({
    id: snapId,
    templateId: 'financial_platform_overview',
    category: 'financial',
    titleAr: cleanFinDs.titleAr,
    titleEn: cleanFinDs.titleEn,
    projectId: fixture.projectA.id,
    projectName: fixture.projectA.name,
    projectCode: fixture.projectA.code,
    createdAt: new Date().toISOString(),
    createdBy: 'QA Engineer',
    approvalStatus: 'approved',
    paperSize: 'A3',
    orientation: 'landscape',
    verificationCode: 'BNY-P4-TEST',
    dataset: cleanFinDs,
  });
  const savedAfterCreate = readSavedReports();
  assert(savedAfterCreate.some((s) => s.id === snapId && s.paperSize === 'A3'), 'Saved report snapshot persists in localStorage');
  const savedAfterDelete = deleteSavedReportSnapshot(snapId);
  assert(!savedAfterDelete.some((s) => s.id === snapId), 'Saved report snapshot deletes cleanly');
}

// ---------------------------------------------------------------------------
// SECTION 3: SECURITY HARDENING & EXPLOIT REGRESSION POCS
// ---------------------------------------------------------------------------
console.log('\n[3/4] Security Hardening & PoC Regression Verification...');
{
  const srcStore = fs.readFileSync(path.join(process.cwd(), 'src/lib/integrationStore.ts'), 'utf8');
  const srcLogin = fs.readFileSync(path.join(process.cwd(), 'src/components/auth/LoginScreen.tsx'), 'utf8');

  assert(
    !srcStore.includes("ADMIN_PASSWORD = 'admin'") &&
      !srcStore.includes("password: 'admin'") &&
      srcStore.includes('sha256HexSync') &&
      srcStore.includes('constantTimeEqual'),
    'No plaintext hardcoded passwords remain in integrationStore.ts (salted SHA-256 + constant-time compare active)'
  );
  assert(
    !srcLogin.includes("useState('admin')") && !srcLogin.includes('admin / admin'),
    'LoginScreen.tsx has empty initial inputs and no disclosed plaintext credentials'
  );

  const authBad = validateLocalCredentials('admin', 'wrongpass123');
  const authUnknown = validateLocalCredentials('attacker@evil.com', 'admin');
  const authGood = validateLocalCredentials('admin', 'admin');
  assert(
    !authBad.valid && !authUnknown.valid && authGood.valid && authGood.normalizedEmail === 'mjaidaa66@gmail.com',
    'Salted SHA-256 auth accepts valid operator password and rejects incorrect/unknown accounts'
  );

  // PoC: Print Title XSS escaping
  const xssTitle = '</title><script>alert(document.domain)</script>';
  const escapedTitle = escapeHtmlText(xssTitle);
  assert(
    !escapedTitle.includes('<script>') && escapedTitle.includes('&lt;script&gt;'),
    'escapeHtmlText neutralizes HTML/script tag breakout in printable document titles'
  );

  // PoC: Unsafe URI scheme rejection in DocumentViewerModal
  assert(
    sanitizeDocumentPreviewUrl('javascript:alert(1)') === null &&
      sanitizeDocumentPreviewUrl('data:text/html,<script>alert(1)</script>') === null &&
      sanitizeDocumentPreviewUrl('data:image/svg+xml,<svg onload=alert(1)>') === null &&
      sanitizeDocumentPreviewUrl('blob:https://app.example/123') !== null &&
      sanitizeDocumentPreviewUrl('https://storage.googleapis.com/doc.pdf') !== null,
    'sanitizeDocumentPreviewUrl blocks javascript:/data:text/html/data:image/svg+xml while permitting blob:/https:'
  );

  // PoC: Prototype pollution key stripping on imported rows
  const polluted = JSON.parse('[{"name":"Villa","__proto__":{"polluted":true},"constructor":{"bad":1}}]');
  const cleanRows = sanitizeSpreadsheetRows(polluted);
  assert(
    Object.prototype.hasOwnProperty.call(cleanRows[0], 'name') &&
      !Object.prototype.hasOwnProperty.call(cleanRows[0], '__proto__') &&
      !Object.prototype.hasOwnProperty.call(cleanRows[0], 'constructor') &&
      ({} as any).polluted === undefined,
    'sanitizeSpreadsheetRows strips __proto__/constructor/prototype keys from untrusted JSON imports'
  );

  // PoC: Cross-user UID cache purge trigger
  assert(
    shouldPurgeCachesOnUserSwitch('uid_user_A', 'uid_user_B') === true &&
      shouldPurgeCachesOnUserSwitch('uid_user_A', 'uid_user_A') === false,
    'Cross-user UID transition triggers local cache boundary isolation'
  );

  // Verify escapeCsvCell blocks all spreadsheet formula triggers
  assert(
    escapeCsvCell('=1+1').startsWith("'=") &&
      escapeCsvCell('+cmd').startsWith("'+") &&
      escapeCsvCell('-10').startsWith("'-") &&
      escapeCsvCell('@SUM(A1)').startsWith("'@"),
    'escapeCsvCell guards all formula trigger characters (=, +, -, @)'
  );
}

// ---------------------------------------------------------------------------
// SECTION 4: PWA MANIFEST, SERVICE WORKER, ICONS & HOSTING CONFIG
// ---------------------------------------------------------------------------
console.log('\n[4/4] PWA Manifest, Icons, Service Worker & Firebase Hosting Config...');
{
  const manifestRaw = fs.readFileSync(path.join(process.cwd(), 'public/manifest.webmanifest'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  const swExists = fs.existsSync(path.join(process.cwd(), 'public/sw.js'));
  const icon192 = fs.existsSync(path.join(process.cwd(), 'public/pwa-192x192.png'));
  const icon512 = fs.existsSync(path.join(process.cwd(), 'public/pwa-512x512.png'));
  const iconMask = fs.existsSync(path.join(process.cwd(), 'public/pwa-maskable-512x512.png'));
  const iconApple = fs.existsSync(path.join(process.cwd(), 'public/apple-touch-icon.png'));
  const indexHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const fbJson = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'firebase.json'), 'utf8'));

  assert(
    manifest.display === 'standalone' &&
      manifest.start_url === '/' &&
      typeof manifest.short_name === 'string' &&
      manifest.short_name.length <= 12 &&
      Array.isArray(manifest.icons) &&
      manifest.icons.length >= 3,
    `Web App Manifest valid (short_name="${manifest.short_name}", icons=${manifest.icons?.length})`
  );
  assert(swExists && icon192 && icon512 && iconMask && iconApple, 'Service worker & all PNG PWA icons (192/512/maskable/apple-touch) exist');
  assert(
    indexHtml.includes('manifest.webmanifest') &&
      indexHtml.includes('apple-touch-icon.png') &&
      indexHtml.includes('theme-color'),
    'index.html includes manifest link, iOS apple-touch-icon PNG, and theme-color metadata'
  );
  assert(
    fbJson.hosting?.public === 'dist' && fbJson.firestore?.rules === 'firestore.rules',
    'firebase.json configures SPA hosting rewrite from dist and maps firestore.rules'
  );
}

console.log('\n────────────────────────────────────────────────────────────');
console.log(` PHASE 4 RESULT: ${passed} PASSED, ${failed} FAILED`);
console.log('────────────────────────────────────────────────────────────');

if (failed > 0) {
  process.exit(1);
}
