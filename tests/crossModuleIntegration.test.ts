import { Project, GovernmentTransaction } from '../src/types';
import { TakeoffMeasurement } from '../src/types/takeoff';
import { PdfMeasurementItem } from '../src/components/pdf/types';
import { BimElement } from '../src/components/bim/types';
import {
  enqueueSyncMutation,
  readSyncOutbox,
  removeSyncOutboxKeys,
  mergeProjectsSafely,
  cascadeProjectUpdateToTransactions,
  convertPdfItemsToTakeoffMeasurements,
  syncPdfMeasurementsIntoTakeoffList,
  computeBimElementQuantityAndUnit,
  computeBimElementCostImpact,
  syncBimElementIntoTakeoffList,
  summarizeProjectBimModel,
  calculateRealProjectIpc,
  STORAGE_KEY_SYNC_OUTBOX,
} from '../src/lib/integrationStore';
import {
  extractIdbDocId,
  isIdbUrl,
  loadDocumentBytes,
  encodeBytesToBase64Chunks,
  decodeBase64ChunksToBytes,
} from '../src/lib/documentStorage';
import {
  extractProjectFilterOptions,
  filterAndSortProjects,
  computeProjectPortfolioSummary,
  validateProjectFormInput,
  analyzeProjectsJsonImport,
} from '../src/lib/projectPortfolioHelpers';
import {
  createCustomRateLibraryItem,
  updateRateLibraryItemField,
} from '../src/lib/rateLibraryHelpers';

// Setup minimal in-memory localStorage polyfill for Node execution
const memoryStore = new Map<string, string>();
if (typeof (globalThis as any).localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => (memoryStore.has(k) ? memoryStore.get(k)! : null),
    setItem: (k: string, v: string) => {
      memoryStore.set(k, String(v));
    },
    removeItem: (k: string) => {
      memoryStore.delete(k);
    },
    clear: () => {
      memoryStore.clear();
    },
  };
}

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

let passed = 0;
let failed = 0;

function assert(cond: boolean, message: string) {
  if (cond) {
    console.log(`  ${GREEN}✓ [PASS]${RESET} ${message}`);
    passed++;
  } else {
    console.error(`  ${RED}✗ [FAIL]${RESET} ${message}`);
    failed++;
  }
}

function assertClose(actual: number, expected: number, tol = 0.01, message: string) {
  const diff = Math.abs(actual - expected);
  if (diff <= tol) {
    console.log(`  ${GREEN}✓ [PASS]${RESET} ${message} (${actual} ≈ ${expected})`);
    passed++;
  } else {
    console.error(`  ${RED}✗ [FAIL]${RESET} ${message} (expected=${expected}, actual=${actual})`);
    failed++;
  }
}

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'PRJ-TEST-1',
    code: 'BNY-001',
    name: 'فيلا تجريبية - الشارقة',
    nameEn: 'Test Villa - Sharjah',
    category: 'المشاريع الإنشائية',
    projectType: 'villa',
    status: 'under_construction',
    ownerName: 'مالك تجريبي',
    ownerPhone: '+971500000000',
    consultantOffice: 'مكتب استشاري',
    consultantEngineer: 'م. استشاري',
    consultantPhone: '+971500000001',
    residentEngineer: 'م. مقيم',
    permitNumber: '101/2026',
    permitDate: '2026-01-01',
    permitExpiryDate: '2027-01-01',
    licensingAuthority: 'بلدية الشارقة',
    startDate: '2026-01-01',
    expectedCompletionDate: '2026-12-31',
    plannedProgress: 40,
    actualProgress: 35,
    approvedBudget: 1000000,
    invoicedAmount: 200000,
    paidAmount: 200000,
    retentionPercentage: 10,
    gisData: {
      plotNumber: '15',
      basinNumber: '1',
      sectorName: 'المدام',
      emirate: 'الشارقة',
      latitude: 24.958,
      longitude: 55.762,
      plotAreaSqFt: 10000,
      plotAreaSqM: 929,
      builtUpAreaSqFt: 6000,
      zoning: 'سكني خاص',
      setbacks: { front: 3, rear: 3, sideLeft: 2, sideRight: 2 },
      boundaryPoints: [],
    },
    phases: [],
    paymentMilestones: [],
    documents: [],
    createdAt: '2026-02-01T10:00:00.000Z',
    updatedAt: '2026-02-01T10:00:00.000Z',
    ...overrides,
  };
}

console.log(`\n${BOLD}${CYAN}========================================================================${RESET}`);
console.log(`${BOLD}${CYAN}   BUNYAN SYSTEM - CROSS-MODULE INTEGRATION TEST SUITE                  ${RESET}`);
console.log(`${BOLD}${CYAN}========================================================================${RESET}\n`);

// 1. Offline Outbox & Conflict-Safe Merging
console.log(`${BOLD}${YELLOW}1. OFFLINE OUTBOX & CONFLICT-SAFE PROJECT MERGE${RESET}`);
{
  localStorage.removeItem(STORAGE_KEY_SYNC_OUTBOX);
  enqueueSyncMutation({
    collection: 'projects',
    docId: 'PRJ-OFF-1',
    op: 'set',
    payload: { id: 'PRJ-OFF-1', name: 'Initial Name', actualProgress: 10 },
  });
  enqueueSyncMutation({
    collection: 'projects',
    docId: 'PRJ-OFF-1',
    op: 'update',
    payload: { name: 'Edited Offline Name', actualProgress: 25 },
  });
  enqueueSyncMutation({
    collection: 'projects',
    docId: 'PRJ-OFF-1',
    op: 'update',
    payload: { ownerName: 'Edited Owner' },
  });

  const outbox = readSyncOutbox();
  assert(outbox.length === 1, 'Repeated offline mutations on same docId coalesce into 1 outbox entry');
  assert(outbox[0].op === 'set', 'Coalescing update onto pending set keeps op="set"');
  assert(
    outbox[0].payload?.name === 'Edited Offline Name' &&
      outbox[0].payload?.ownerName === 'Edited Owner' &&
      outbox[0].payload?.actualProgress === 25,
    'Coalesced outbox payload merges all offline edits cleanly'
  );

  const localEdited = makeProject({ id: 'PRJ-OFF-1', name: 'Edited Offline Name', actualProgress: 25 });
  const staleRemote = makeProject({ id: 'PRJ-OFF-1', name: 'Stale Server Name', actualProgress: 10 });
  const seedDeleted = makeProject({ id: 'proj-01', name: 'Deleted Seed Project' });
  const seedKept = makeProject({ id: 'proj-02', name: 'Kept Seed Project', permitNumber: 'P-2', gisData: { ...makeProject().gisData, plotNumber: '20' } });

  const merged = mergeProjectsSafely({
    remoteProjects: [staleRemote],
    localProjects: [localEdited],
    seedProjects: [seedDeleted, seedKept],
    outbox,
    deletedIds: ['proj-01'],
  });

  const mergedTarget = merged.find((p) => p.id === 'PRJ-OFF-1');
  assert(
    mergedTarget?.name === 'Edited Offline Name' && mergedTarget?.actualProgress === 25,
    'mergeProjectsSafely preserves pending offline edits instead of overwriting with stale snapshot'
  );
  assert(!merged.some((p) => p.id === 'proj-01'), 'mergeProjectsSafely does not resurrect deleted seed project');
  assert(merged.some((p) => p.id === 'proj-02'), 'mergeProjectsSafely retains non-deleted missing seed project');

  removeSyncOutboxKeys(['projects:PRJ-OFF-1']);
  assert(readSyncOutbox().length === 0, 'removeSyncOutboxKeys clears synced outbox entry');
}

// 2. Project -> Government Transaction Cascade
console.log(`\n${BOLD}${YELLOW}2. PROJECT UPDATE CASCADE TO GOVERNMENT TRANSACTIONS${RESET}`);
{
  const txs: GovernmentTransaction[] = [
    {
      id: 'TX-1',
      projectId: 'PRJ-A',
      projectCode: 'OLD-CODE',
      projectName: 'Old Project Name',
      authority: 'sharjah_municipality',
      transactionNumber: 'MUN-100',
      serviceName: 'رخصة بناء',
      submissionDate: '2026-01-10',
      lastUpdateDate: '2026-01-10',
      status: 'in_review',
      reviewEngineer: 'م. أحمد',
      notes: '',
      officialPortalUrl: 'https://shjmun.gov.ae',
    },
    {
      id: 'TX-2',
      projectId: 'PRJ-B',
      projectCode: 'OTHER-CODE',
      projectName: 'Other Project',
      authority: 'sewa',
      transactionNumber: 'SEWA-200',
      serviceName: 'اعتماد كهرباء',
      submissionDate: '2026-01-11',
      lastUpdateDate: '2026-01-11',
      status: 'approved',
      reviewEngineer: 'م. سارة',
      notes: '',
      officialPortalUrl: 'https://sewa.gov.ae',
    },
  ];

  const { updatedTransactions, changedTransactions } = cascadeProjectUpdateToTransactions(
    txs,
    'PRJ-A',
    { name: 'Renamed Project Name', code: 'NEW-CODE' }
  );

  assert(changedTransactions.length === 1 && changedTransactions[0].id === 'TX-1', 'Only matching project transactions are flagged as changed');
  assert(
    updatedTransactions[0].projectName === 'Renamed Project Name' && updatedTransactions[0].projectCode === 'NEW-CODE',
    'Linked transaction reflects updated project name and code'
  );
  assert(updatedTransactions[1].projectName === 'Other Project', 'Unrelated transactions stay untouched');
}

// 3. PDF -> Takeoff BOQ Bridge
console.log(`\n${BOLD}${YELLOW}3. PDF VIEWER -> TAKEOFF BOQ BRIDGE${RESET}`);
{
  const pdfItems: PdfMeasurementItem[] = [
    {
      id: 'm1',
      pageNumber: 1,
      toolType: 'area',
      category: 'concrete',
      name: 'صب لبشة خرسانية',
      unitPrice: 400,
      color: '#06b6d4',
      pdfPoints: [{ x: 10, y: 10 }, { x: 110, y: 10 }, { x: 110, y: 60 }, { x: 10, y: 60 }],
      quantity: 120.5,
      unit: 'm2',
      createdAt: '2026-02-01T00:00:00Z',
      updatedAt: '2026-02-01T00:00:00Z',
      isDemo: false,
    },
    {
      id: 'demo1',
      pageNumber: 1,
      toolType: 'area',
      category: 'concrete',
      name: 'عنصر تجريبي استرشادي',
      color: '#ff0000',
      pdfPoints: [{ x: 0, y: 0 }, { x: 10, y: 10 }],
      quantity: 999,
      unit: 'm2',
      createdAt: '2026-02-01T00:00:00Z',
      updatedAt: '2026-02-01T00:00:00Z',
      isDemo: true,
    },
  ];

  const converted = convertPdfItemsToTakeoffMeasurements({
    projectId: 'PRJ-1',
    sheetId: 'S-1',
    pdfDocName: 'Foundation.pdf',
    pdfDocFingerprint: 'fp-abc',
    pdfItems,
  });

  assert(converted.length === 1, 'convertPdfItemsToTakeoffMeasurements strictly excludes isDemo items');
  assert(converted[0].id === 'pdf-fp-abc-m1' && converted[0].sourceEngine === 'pdf_viewer', 'Converted PDF item carries deterministic ID and pdf_viewer sourceEngine');
  assertClose(converted[0].totalCost, 120.5 * 400, 0.01, 'Converted PDF item calculates totalCost from quantity * unitPrice');

  const existingManual: TakeoffMeasurement = {
    id: 'manual-1',
    sheetId: 'S-1',
    projectId: 'PRJ-1',
    name: 'Manual Canvas Measure',
    category: 'masonry',
    toolType: 'linear',
    points: [],
    color: '#fff',
    quantity: 50,
    unit: 'm',
    multiplier: 1,
    materialRate: 50,
    laborRate: 20,
    totalUnitRate: 70,
    totalCost: 3500,
    sourceEngine: 'canvas',
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-02-01T00:00:00Z',
  };

  const existingLinkedPdf: TakeoffMeasurement = {
    ...converted[0],
    bimElementId: 'COL-ground-1-A',
    bimElementName: 'عمود C-01',
    bimGridRef: '1-A',
  };

  const synced = syncPdfMeasurementsIntoTakeoffList({
    existingMeasurements: [existingManual, existingLinkedPdf],
    projectId: 'PRJ-1',
    sheetId: 'S-1',
    pdfDocName: 'Foundation.pdf',
    pdfDocFingerprint: 'fp-abc',
    pdfItems,
  });

  assert(synced.updatedMeasurements.length === 2, 'Syncing PDF items preserves manual canvas items and replaces matching PDF items cleanly');
  const reSyncedPdf = synced.updatedMeasurements.find((m) => m.id === 'pdf-fp-abc-m1');
  assert(reSyncedPdf?.bimElementId === 'COL-ground-1-A', 'Re-syncing PDF measurement preserves existing BIM element link');
}

// 4. 5D BIM <-> BOQ Cost & Quantity Impact Engine
console.log(`\n${BOLD}${YELLOW}4. 5D BIM <-> BOQ COST & QUANTITY IMPACT ENGINE${RESET}`);
{
  const baseCol: BimElement = {
    id: 'COL-ground-1-A',
    name: 'عمود خرساني C-01',
    nameEn: 'RC Column C-01',
    category: 'column',
    discipline: 'structural',
    level: 'ground',
    levelElevation: 0,
    gridRef: '1-A',
    dimensions: { length: 0.4, width: 0.6, height: 3.0 },
    position: { x: -12, y: 1.5, z: -6 },
    volume: 0.4 * 0.6 * 3.0, // 0.72 m³
    material: 'C40',
    complianceCode: 'SBC',
    status: 'verified',
    drawingRef: 'S-01',
    properties: {},
    unitRate: 450,
  };

  const enlargedCol: BimElement = {
    ...baseCol,
    dimensions: { length: 0.5, width: 0.6, height: 3.0 },
    volume: 0.5 * 0.6 * 3.0, // 0.90 m³
  };

  const qtyBefore = computeBimElementQuantityAndUnit(baseCol);
  assertClose(qtyBefore.quantity, 0.72, 0.001, 'Base column quantity is 0.72 m³');
  assert(qtyBefore.unit === 'm3', 'Structural column unit is m3');

  const impact = computeBimElementCostImpact(baseCol, enlargedCol);
  assertClose(impact.deltaQty, 0.18, 0.001, 'Enlarging column length 0.4->0.5 increases volume by +0.18 m³');
  assertClose(impact.deltaCost, 0.18 * 450, 0.01, '5D cost impact equals +81.00 AED');

  const firstSync = syncBimElementIntoTakeoffList({
    existingMeasurements: [],
    projectId: 'PRJ-1',
    element: baseCol,
  });
  assert(!firstSync.blocked && firstSync.syncedMeasurement !== null, 'Verified BIM element is eligible for BOQ sync');
  assert(firstSync.updatedMeasurements.length === 1, 'First BIM sync creates 1 BOQ row');
  assertClose(firstSync.syncedMeasurement!.totalCost, 0.72 * 450, 0.01, 'Created BOQ row cost equals 324.00 AED');

  const secondSync = syncBimElementIntoTakeoffList({
    existingMeasurements: firstSync.updatedMeasurements,
    projectId: 'PRJ-1',
    element: enlargedCol,
  });
  assert(secondSync.updatedMeasurements.length === 1, 'Subsequent BIM edit updates existing BOQ row in-place without duplication');
  assertClose(secondSync.syncedMeasurement!.totalCost, 0.90 * 450, 0.01, 'Updated BOQ row cost equals 405.00 AED');
  assertClose(secondSync.deltaCost, 81.0, 0.01, 'BOQ deltaCost matches exact +81.00 AED change');

  // Strict BOQ Gate: block estimated, needs_review, and boqConfirmed=false items
  const estimatedBlock = syncBimElementIntoTakeoffList({
    existingMeasurements: secondSync.updatedMeasurements,
    projectId: 'PRJ-1',
    element: { ...baseCol, id: 'EST-COL', status: 'estimated', boqConfirmed: false },
  });
  assert(estimatedBlock.blocked === true && estimatedBlock.syncedMeasurement === null, 'Estimated BIM element is blocked from official BOQ sync');
  assert(estimatedBlock.updatedMeasurements.length === 1, 'Blocked estimated element does not add rows to BOQ list');

  const reviewBlock = syncBimElementIntoTakeoffList({
    existingMeasurements: secondSync.updatedMeasurements,
    projectId: 'PRJ-1',
    element: { ...baseCol, id: 'REV-COL', status: 'needs_review', boqConfirmed: false },
  });
  assert(reviewBlock.blocked === true && reviewBlock.syncedMeasurement === null, 'Needs-review BIM element is blocked from official BOQ sync');

  // Net area opening deduction reflected in BOQ quantity
  const wallWithDeduction: BimElement = {
    ...baseCol,
    id: 'WALL-NET-1',
    category: 'wall',
    discipline: 'architectural',
    dimensions: { length: 14.0, width: 0.2, height: 3.2 },
    grossSurfaceArea: 44.8,
    deductedOpeningAreaM2: 3.68,
    surfaceArea: 41.12,
    volume: 8.224,
  };
  const netWallQty = computeBimElementQuantityAndUnit(wallWithDeduction);
  assertClose(netWallQty.quantity, 41.12, 0.01, 'BOQ wall quantity uses net area after opening deductions (41.12 m² < 44.80 m²)');

  const summary = summarizeProjectBimModel([enlargedCol]);
  assertClose(summary.structuralConcreteVolumeM3, 0.9, 0.01, 'summarizeProjectBimModel computes structural concrete m3');
  assert(summary.totalEstimatedCostAed === 405, 'summarizeProjectBimModel computes total 5D AED cost');
}

// 5. Real Project IPC Calculator
console.log(`\n${BOLD}${YELLOW}5. REAL PROJECT IPC FINANCIAL CALCULATOR${RESET}`);
{
  const prjProgress = makeProject({
    approvedBudget: 1000000,
    actualProgress: 35,
    invoicedAmount: 200000,
    retentionPercentage: 10,
  });
  const ipcProgress = calculateRealProjectIpc(prjProgress, []);
  assert(ipcProgress.calculationBasis === 'progress_delta', 'IPC uses progress_delta when earned > invoiced');
  assertClose(ipcProgress.currentClaimGross, 150000, 0.01, 'Gross claim = 35% of 1M (350k) - 200k invoiced = 150,000');
  assertClose(ipcProgress.retentionDeduction, 15000, 0.01, 'Retention = 10% of 150,000 = 15,000');
  assertClose(ipcProgress.netPayable, 135000, 0.01, 'Net payable = 135,000');

  const prjMilestone = makeProject({
    approvedBudget: 1000000,
    actualProgress: 20,
    invoicedAmount: 200000,
    retentionPercentage: 5,
    paymentMilestones: [
      { id: 'PM-1', title: 'دفعة 1', percentage: 20, amount: 200000, dueDate: '2026-01-01', status: 'paid' },
      { id: 'PM-2', title: 'دفعة 2', percentage: 12, amount: 120000, dueDate: '2026-03-01', status: 'pending' },
    ],
  });
  const ipcMilestone = calculateRealProjectIpc(prjMilestone, []);
  assert(ipcMilestone.calculationBasis === 'pending_milestone', 'IPC falls back to next pending milestone when progressDelta == 0');
  assertClose(ipcMilestone.currentClaimGross, 120000, 0.01, 'Gross claim equals pending milestone 120,000');
  assertClose(ipcMilestone.retentionDeduction, 6000, 0.01, 'Uses project custom 5% retention (6,000)');
  assertClose(ipcMilestone.netPayable, 114000, 0.01, 'Net payable = 114,000');

  const prjBoqOnly = makeProject({
    approvedBudget: 1000000,
    actualProgress: 0,
    invoicedAmount: 50000,
    retentionPercentage: 10,
    paymentMilestones: [],
  });
  const boqRows: TakeoffMeasurement[] = [
    {
      id: 'B1',
      sheetId: 'S1',
      projectId: prjBoqOnly.id,
      name: 'Item 1',
      category: 'concrete',
      toolType: 'volume',
      points: [],
      color: '#000',
      quantity: 100,
      unit: 'm3',
      multiplier: 1,
      materialRate: 1000,
      laborRate: 200,
      totalUnitRate: 1200,
      totalCost: 120000,
      createdAt: '',
      updatedAt: '',
    },
  ];
  const ipcBoq = calculateRealProjectIpc(prjBoqOnly, boqRows);
  assert(ipcBoq.calculationBasis === 'boq_takeoff', 'IPC falls back to boq_takeoff when no progress delta or pending milestone exists');
  assertClose(ipcBoq.currentClaimGross, 70000, 0.01, 'Gross claim = BOQ 120k - Invoiced 50k = 70,000');
  assertClose(ipcBoq.budgetVsBoqVariance, 880000, 0.01, 'Budget vs BOQ variance computed accurately');
}

// 6. IndexedDB URI (idb://) Resolution & Graceful Fallback
console.log(`\n${BOLD}${YELLOW}6. INDEXEDDB URI (idb://) RESOLUTION & FALLBACK${RESET}`);
async function runIdbTests() {
  assert(
    extractIdbDocId('idb://DOC-1794636223181') === 'DOC-1794636223181',
    'extractIdbDocId extracts DOC-1794636223181 cleanly'
  );
  assert(
    extractIdbDocId('  idb://sheet-1794636992744  ') === 'sheet-1794636992744',
    'extractIdbDocId trims surrounding whitespace for sheet-1794636992744'
  );
  assert(extractIdbDocId('https://example.com/a.pdf') === null, 'extractIdbDocId returns null for HTTP URLs');
  assert(extractIdbDocId('data:application/pdf;base64,AAAA') === null, 'extractIdbDocId returns null for Data URLs');
  assert(extractIdbDocId('idb://   ') === null, 'extractIdbDocId returns null for empty idb:// ref');
  assert(isIdbUrl('idb://DOC-1794636223181') === true, 'isIdbUrl returns true for valid idb:// URI');
  assert(isIdbUrl('/assets/sample.pdf') === false, 'isIdbUrl returns false for asset path');

  const missingBytes = await loadDocumentBytes('DOC-1794636223181');
  assert(missingBytes === null, 'loadDocumentBytes gracefully returns null when IndexedDB is unavailable or empty');

  // Chunked binary persistence round-trip test (> 350 KB multi-chunk payload)
  const syntheticSize = 760 * 1024 + 17; // 3 chunks with default 350 KB chunk size
  const originalBytes = new Uint8Array(syntheticSize);
  const pdfHeader = new TextEncoder().encode('%PDF-1.4\n%BunyanSyntheticChunkTest\n');
  originalBytes.set(pdfHeader, 0);
  for (let i = pdfHeader.length; i < syntheticSize; i++) {
    originalBytes[i] = (i * 31 + 7) & 0xff;
  }

  const chunks = encodeBytesToBase64Chunks('DOC-TEST-CHUNKS', originalBytes);
  assert(chunks.length === 3, 'encodeBytesToBase64Chunks splits 760KB PDF payload into 3 Firestore-safe chunks');
  assert(
    chunks.every((c) => c.dataBase64.length < 800000),
    'Each Base64 chunk remains safely under 800 KB (< 1 MiB Firestore document limit)'
  );

  // Decode even if chunks arrive out of order
  const reversedChunks = [chunks[2], chunks[0], chunks[1]];
  const restored = decodeBase64ChunksToBytes(reversedChunks, originalBytes.length);
  assert(restored !== null && restored.length === originalBytes.length, 'decodeBase64ChunksToBytes restores exact byte length regardless of chunk order');
  let byteMismatch = false;
  if (restored) {
    for (let i = 0; i < originalBytes.length; i++) {
      if (restored[i] !== originalBytes[i]) {
        byteMismatch = true;
        break;
      }
    }
  }
  assert(!byteMismatch, 'decodeBase64ChunksToBytes performs 100% lossless binary reconstruction');
  assert(decodeBase64ChunksToBytes(chunks.slice(0, 2), originalBytes.length) === null, 'decodeBase64ChunksToBytes rejects incomplete chunks via expectedTotalBytes guard');
}

// 7. Construction Projects Portfolio Filtering, Validation & JSON Import Safety
console.log(`\n${BOLD}${YELLOW}7. PROJECTS PORTFOLIO FILTERING, VALIDATION & JSON IMPORT SAFETY${RESET}`);
{
  const samplePortfolio: Project[] = [
    makeProject({
      id: 'P-ALPHA',
      code: 'BNY-001',
      name: 'فيلا المدام الشمالية',
      nameEn: 'Al Madam North Villa',
      projectType: 'villa',
      status: 'under_construction',
      ownerName: 'خالد الكتبي',
      approvedBudget: 1200000,
      invoicedAmount: 600000,
      paidAmount: 500000,
      actualProgress: 60,
      gisData: {
        plotNumber: '11',
        basinNumber: '1',
        sectorName: 'المدام',
        emirate: 'الشارقة',
        latitude: 24.95,
        longitude: 55.76,
        plotAreaSqFt: 9000,
        plotAreaSqM: 836,
        builtUpAreaSqFt: 5000,
        zoning: 'G+1',
        setbacks: { front: 3, rear: 3, sideLeft: 2, sideRight: 2 },
        boundaryPoints: [],
      },
    }),
    makeProject({
      id: 'P-BETA',
      code: 'BNY-002',
      name: 'برج مويلح التجاري',
      nameEn: 'Muwailih Commercial Tower',
      projectType: 'commercial_tower',
      status: 'completed',
      ownerName: 'شركة الأفق',
      approvedBudget: 4800000,
      invoicedAmount: 4800000,
      paidAmount: 4800000,
      actualProgress: 100,
      gisData: {
        plotNumber: '88',
        basinNumber: '4',
        sectorName: 'مويلح التجارية',
        emirate: 'الشارقة',
        latitude: 25.31,
        longitude: 55.48,
        plotAreaSqFt: 15000,
        plotAreaSqM: 1393,
        builtUpAreaSqFt: 30000,
        zoning: 'G+6',
        setbacks: { front: 4, rear: 4, sideLeft: 3, sideRight: 3 },
        boundaryPoints: [],
      },
    }),
  ];

  const options = extractProjectFilterOptions(samplePortfolio);
  assert(options.locations.includes('المدام') && options.locations.includes('مويلح التجارية'), 'extractProjectFilterOptions collects unique sectors');
  assert(options.clients.includes('خالد الكتبي') && options.clients.includes('شركة الأفق'), 'extractProjectFilterOptions collects unique owners');

  const byLocation = filterAndSortProjects(samplePortfolio, { location: 'مويلح التجارية' });
  assert(byLocation.length === 1 && byLocation[0].id === 'P-BETA', 'filterAndSortProjects filters by location sector');

  const byClient = filterAndSortProjects(samplePortfolio, { client: 'خالد الكتبي' });
  assert(byClient.length === 1 && byClient[0].id === 'P-ALPHA', 'filterAndSortProjects filters by client/owner');

  const sortedBudgetDesc = filterAndSortProjects(samplePortfolio, { sortBy: 'budget_desc' });
  assert(sortedBudgetDesc[0].id === 'P-BETA', 'filterAndSortProjects sorts by highest budget descending');

  const summary = computeProjectPortfolioSummary(samplePortfolio);
  assert(summary.totalCount === 2 && summary.activeCount === 1 && summary.completedCount === 1, 'computeProjectPortfolioSummary counts statuses accurately');
  assertClose(summary.totalBudget, 6000000, 0.01, 'computeProjectPortfolioSummary sums approved budgets (6,000,000)');
  assert(summary.avgProgress === 80, 'computeProjectPortfolioSummary calculates average progress (80%)');

  // Form validation checks
  const dupCodeValidation = validateProjectFormInput(
    {
      name: 'مشروع جديد',
      code: 'bny-001',
      plotNumber: '44',
      ownerEmail: 'valid@bunyan.ae',
      approvedBudget: 500000,
      invoicedAmount: 100000,
      plotAreaSqFt: 5000,
      builtUpAreaSqFt: 3000,
      actualProgress: 10,
      plannedProgress: 15,
      startDate: '2026-01-01',
      expectedCompletionDate: '2026-12-31',
    },
    samplePortfolio,
    null,
    true
  );
  assert(!dupCodeValidation.valid && Boolean(dupCodeValidation.errors.code), 'validateProjectFormInput blocks duplicate project code (case-insensitive)');

  const badDatesAndBudget = validateProjectFormInput(
    {
      name: 'مشروع سليم',
      code: 'BNY-099',
      plotNumber: '99',
      ownerEmail: 'bad-email',
      approvedBudget: 500000,
      invoicedAmount: 750000,
      plotAreaSqFt: 5000,
      builtUpAreaSqFt: 3000,
      actualProgress: 120,
      plannedProgress: 10,
      startDate: '2026-06-01',
      expectedCompletionDate: '2026-05-01',
    },
    samplePortfolio,
    null,
    false
  );
  assert(
    !badDatesAndBudget.valid &&
      Boolean(badDatesAndBudget.errors.ownerEmail) &&
      Boolean(badDatesAndBudget.errors.invoicedAmount) &&
      Boolean(badDatesAndBudget.errors.actualProgress) &&
      Boolean(badDatesAndBudget.errors.expectedCompletionDate),
    'validateProjectFormInput catches invalid email, over-invoicing, out-of-range progress, and inverted dates'
  );

  const validSelfEdit = validateProjectFormInput(
    {
      name: 'فيلا المدام الشمالية - محدثة',
      code: 'BNY-001',
      plotNumber: '11',
      ownerEmail: 'owner@bunyan.ae',
      approvedBudget: 1200000,
      invoicedAmount: 600000,
      plotAreaSqFt: 9000,
      builtUpAreaSqFt: 5000,
      actualProgress: 65,
      plannedProgress: 70,
      startDate: '2026-01-01',
      expectedCompletionDate: '2026-12-31',
    },
    samplePortfolio,
    'P-ALPHA',
    true
  );
  assert(validSelfEdit.valid, 'validateProjectFormInput permits retaining same code when editing own project');

  // Strict JSON Import analyzer checks
  const mixedPayload = JSON.stringify({
    projects: [
      { code: 'BNY-001', name: 'مكرر مع الموجود', approvedBudget: 500000 },
      { code: 'BNY-NEW-1', name: 'مشروع جديد صالح', approvedBudget: 950000, projectType: 'villa' },
      { code: 'BNY-NEW-1', name: 'مكرر داخل الملف', approvedBudget: 950000 },
      { code: 'BNY-BAD', name: '', approvedBudget: 500000 },
      { code: 'BNY-BAD2', name: 'نوع غير صحيح', projectType: 'spaceship', approvedBudget: 500000 },
    ],
  });
  const analysis = analyzeProjectsJsonImport(mixedPayload, samplePortfolio, false);
  assert(analysis.ok, 'analyzeProjectsJsonImport parses valid multi-project wrapper');
  assert(analysis.validNewProjects.length === 1 && analysis.validNewProjects[0].code === 'BNY-NEW-1', 'analyzeProjectsJsonImport accepts unique valid project');
  assert(analysis.duplicateItems.length === 2, 'analyzeProjectsJsonImport flags both portfolio duplicate and intra-file duplicate');
  assert(analysis.invalidItems.length === 2, 'analyzeProjectsJsonImport flags missing name and invalid projectType rows');
}

// 8. Rate Library Custom Equipment Rate Creation & Inline Editing
console.log(`\n${BOLD}${YELLOW}8. RATE LIBRARY CUSTOM EQUIPMENT RATE CREATION & INLINE EDITING${RESET}`);
{
  const createdRate = createCustomRateLibraryItem({
    category: 'concrete',
    code: 'CON-EQ-88',
    descriptionAr: 'خرسانة مضغوطة بمضخة برجية',
    unit: 'm3',
    materialRate: 280,
    laborRate: 60,
    equipmentRate: 75,
    existingCount: 10,
  });
  assert(createdRate.code === 'CON-EQ-88', 'createCustomRateLibraryItem preserves custom code');
  assertClose(createdRate.equipmentRate ?? -1, 75, 0.001, 'createCustomRateLibraryItem stores custom equipmentRate (75)');
  assertClose(createdRate.totalUnitRate, 415, 0.001, 'createCustomRateLibraryItem calculates totalUnitRate = 280 + 60 + 75 = 415');

  const clampedNegative = createCustomRateLibraryItem({
    category: 'steel',
    code: '',
    descriptionAr: 'حديد تسليح مقيد',
    unit: 'ton',
    materialRate: 2500,
    laborRate: 400,
    equipmentRate: -50,
    existingCount: 4,
  });
  assert(clampedNegative.code === 'CUST-5', 'createCustomRateLibraryItem generates sequential fallback code when blank');
  assertClose(clampedNegative.equipmentRate ?? -1, 0, 0.001, 'createCustomRateLibraryItem clamps negative equipmentRate to 0');
  assertClose(clampedNegative.totalUnitRate, 2900, 0.001, 'createCustomRateLibraryItem computes totalUnitRate cleanly after clamping');

  const editedRate = updateRateLibraryItemField(createdRate, 'equipmentRate', 125);
  assertClose(editedRate.equipmentRate ?? -1, 125, 0.001, 'updateRateLibraryItemField updates equipmentRate inline to 125');
  assertClose(editedRate.totalUnitRate, 465, 0.001, 'updateRateLibraryItemField recalculates totalUnitRate = 280 + 60 + 125 = 465');
}

runIdbTests().then(() => {
  console.log(`\n${BOLD}${CYAN}========================================================================${RESET}`);
  console.log(`${BOLD}CROSS-MODULE TEST RESULTS:${RESET} ${GREEN}${passed} PASSED${RESET}, ${failed > 0 ? RED : GREEN}${failed} FAILED${RESET}`);
  console.log(`${BOLD}${CYAN}========================================================================${RESET}\n`);

  process.exit(failed > 0 ? 1 : 0);
});
