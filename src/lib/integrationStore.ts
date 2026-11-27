import { Project, GovernmentTransaction } from '../types';
import {
  TakeoffMeasurement,
  DrawingSheet,
  TakeoffCategory,
  TakeoffToolType,
  RateLibraryItem,
} from '../types/takeoff';
import {
  DEFAULT_RATE_LIBRARY,
  TAKEOFF_CATEGORIES,
} from '../data/takeoffSampleData';
import type { PdfMeasurementItem, PdfTakeoffCategory } from '../components/pdf/types';
import type { BimElement, BimCategory, DrawingAnalysisReport } from '../components/bim/types';
import { computeMeasurementQuantity } from './takeoffCalculations';

export const STORAGE_KEY_SYNC_OUTBOX = 'bunyan_sync_outbox_v1';
export const STORAGE_KEY_DELETED_PROJECTS = 'bunyan_deleted_project_ids_v1';
export const STORAGE_KEY_TAKEOFF_MEASUREMENTS = 'albunyan_takeoff_measurements_v1';
export const STORAGE_KEY_TAKEOFF_SHEETS = 'albunyan_takeoff_sheets_v1';
export const STORAGE_KEY_TAKEOFF_RATES = 'albunyan_takeoff_rates_v1';
export const INTEGRATION_EVENT_TAKEOFF_UPDATED = 'albunyan:takeoff-updated';
export const INTEGRATION_EVENT_BIM_UPDATED = 'albunyan:bim-updated';

// ---------------------------------------------------------------------------
// Safe Storage Helpers (Browser + Node Test Compatible)
// ---------------------------------------------------------------------------
function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

function readJsonStorage<T>(key: string, fallback: T): T {
  if (!hasLocalStorage()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Failed writing storage key ${key}:`, err);
  }
}

function emitIntegrationEvent(eventName: string, detail: Record<string, unknown>): void {
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  }
}

// ---------------------------------------------------------------------------
// 1. OFFLINE OUTBOX QUEUE & CONFLICT-SAFE PROJECT MERGING
// ---------------------------------------------------------------------------
export interface SyncOutboxItem {
  key: string; // `${collection}:${docId}`
  collection: 'projects' | 'government_transactions' | 'takeoff_sheets' | 'takeoff_measurements' | 'bim_models';
  docId: string;
  op: 'set' | 'update' | 'delete';
  payload?: Record<string, any>;
  queuedAt: string;
}

export function readSyncOutbox(): SyncOutboxItem[] {
  const items = readJsonStorage<SyncOutboxItem[]>(STORAGE_KEY_SYNC_OUTBOX, []);
  return Array.isArray(items) ? items : [];
}

export function enqueueSyncMutation(item: Omit<SyncOutboxItem, 'key' | 'queuedAt'>): SyncOutboxItem[] {
  const key = `${item.collection}:${item.docId}`;
  const current = readSyncOutbox();
  const existingIdx = current.findIndex((x) => x.key === key);

  let nextItem: SyncOutboxItem = {
    ...item,
    key,
    queuedAt: new Date().toISOString(),
  };

  // Merge consecutive updates into existing pending set/update without duplicating
  if (existingIdx >= 0) {
    const prev = current[existingIdx];
    if (nextItem.op === 'update' && (prev.op === 'set' || prev.op === 'update')) {
      nextItem = {
        ...prev,
        op: prev.op,
        payload: { ...(prev.payload || {}), ...(nextItem.payload || {}) },
        queuedAt: nextItem.queuedAt,
      };
    }
    const updated = [...current];
    updated[existingIdx] = nextItem;
    writeJsonStorage(STORAGE_KEY_SYNC_OUTBOX, updated);
    return updated;
  }

  const updated = [...current, nextItem];
  writeJsonStorage(STORAGE_KEY_SYNC_OUTBOX, updated);
  return updated;
}

export function removeSyncOutboxKeys(keys: string[]): SyncOutboxItem[] {
  const keySet = new Set(keys);
  const next = readSyncOutbox().filter((item) => !keySet.has(item.key));
  writeJsonStorage(STORAGE_KEY_SYNC_OUTBOX, next);
  return next;
}

export function readDeletedProjectIds(): string[] {
  const ids = readJsonStorage<string[]>(STORAGE_KEY_DELETED_PROJECTS, []);
  return Array.isArray(ids) ? ids : [];
}

export function markProjectDeleted(projectId: string): string[] {
  const current = new Set(readDeletedProjectIds());
  current.add(projectId);
  const arr = Array.from(current);
  writeJsonStorage(STORAGE_KEY_DELETED_PROJECTS, arr);
  return arr;
}

export function unmarkProjectDeleted(projectId: string): string[] {
  const arr = readDeletedProjectIds().filter((id) => id !== projectId);
  writeJsonStorage(STORAGE_KEY_DELETED_PROJECTS, arr);
  return arr;
}

/**
 * Deterministic sorting shared between optimistic state and Firestore onSnapshot.
 * User-created PRJ-* records stay ordered newest-first at the top, followed by
 * numbered registry projects (proj-01..proj-57) in numeric order.
 */
export function sortProjectsList(list: Project[]): Project[] {
  return [...list].sort((a, b) => {
    const aIsCustom = a.id.startsWith('PRJ-');
    const bIsCustom = b.id.startsWith('PRJ-');
    if (aIsCustom && !bIsCustom) return -1;
    if (!aIsCustom && bIsCustom) return 1;
    if (aIsCustom && bIsCustom) {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeB - timeA;
    }
    const numA = parseInt(a.id.replace(/\D/g, '') || '0', 10);
    const numB = parseInt(b.id.replace(/\D/g, '') || '0', 10);
    return numA - numB;
  });
}

/**
 * Conflict-safe merge between Firestore snapshot, local pending outbox items,
 * and deleted seed IDs. Guarantees offline edits are NOT overwritten and deleted
 * seed projects are NOT resurrected.
 */
export function mergeProjectsSafely(params: {
  remoteProjects: Project[];
  localProjects: Project[];
  seedProjects: Project[];
  outbox: SyncOutboxItem[];
  deletedIds: string[];
}): Project[] {
  const { remoteProjects, localProjects, seedProjects, outbox, deletedIds } = params;
  const deletedSet = new Set(deletedIds);

  const pendingProjectOps = new Map<string, SyncOutboxItem>();
  for (const item of outbox) {
    if (item.collection === 'projects') {
      pendingProjectOps.set(item.docId, item);
      if (item.op === 'delete') deletedSet.add(item.docId);
    }
  }

  const byId = new Map<string, Project>();

  // 1. Add remote projects (excluding pending deletes or explicitly deleted IDs)
  for (const rp of remoteProjects) {
    if (!rp?.id || deletedSet.has(rp.id)) continue;
    byId.set(rp.id, rp);
  }

  // 2. Preserve local projects that have pending un-synced mutations (never blindly overwrite)
  const localById = new Map(localProjects.map((p) => [p.id, p]));
  for (const [docId, opItem] of pendingProjectOps.entries()) {
    if (opItem.op === 'delete') {
      byId.delete(docId);
      continue;
    }
    const localMatch = localById.get(docId);
    if (localMatch) {
      byId.set(docId, localMatch);
    } else if (opItem.op === 'set' && opItem.payload) {
      byId.set(docId, opItem.payload as Project);
    }
  }

  // 3. Merge missing seed projects ONLY if not present remotely/locally AND not explicitly deleted
  const existingPermits = new Set<string>();
  const existingPlots = new Set<string>();
  for (const p of byId.values()) {
    if (p.permitNumber) existingPermits.add(p.permitNumber.trim());
    if (p.gisData?.plotNumber) existingPlots.add(p.gisData.plotNumber.trim());
  }

  for (const sp of seedProjects) {
    if (deletedSet.has(sp.id) || byId.has(sp.id)) continue;
    const permit = (sp.permitNumber || '').trim();
    const plot = (sp.gisData?.plotNumber || '').trim();
    if (permit && existingPermits.has(permit) && existingPlots.has(plot)) {
      continue;
    }
    byId.set(sp.id, sp);
  }

  return sortProjectsList(Array.from(byId.values()));
}

/**
 * Cascade project name/code changes into linked GovernmentTransaction documents.
 */
export function cascadeProjectUpdateToTransactions(
  transactions: GovernmentTransaction[],
  projectId: string,
  updates: Partial<Project>
): { updatedTransactions: GovernmentTransaction[]; changedTransactions: GovernmentTransaction[] } {
  if (updates.name === undefined && updates.code === undefined) {
    return { updatedTransactions: transactions, changedTransactions: [] };
  }

  const changedTransactions: GovernmentTransaction[] = [];
  const updatedTransactions = transactions.map((tx) => {
    if (tx.projectId !== projectId) return tx;
    const nextName = updates.name !== undefined ? updates.name : tx.projectName;
    const nextCode = updates.code !== undefined ? updates.code : tx.projectCode;
    if (nextName === tx.projectName && nextCode === tx.projectCode) return tx;
    const updatedTx: GovernmentTransaction = {
      ...tx,
      projectName: nextName,
      projectCode: nextCode,
    };
    changedTransactions.push(updatedTx);
    return updatedTx;
  });

  return { updatedTransactions, changedTransactions };
}

// ---------------------------------------------------------------------------
// 2. UNIFIED PDF <-> TAKEOFF BOQ BRIDGE
// ---------------------------------------------------------------------------
export function mapPdfCategoryToTakeoffCategory(pdfCat: PdfTakeoffCategory): TakeoffCategory {
  switch (pdfCat) {
    case 'excavation':
      return 'excavation';
    case 'concrete':
      return 'concrete';
    case 'reinforcement':
      return 'steel';
    case 'blockwork':
      return 'masonry';
    case 'plastering':
      return 'plastering';
    case 'waterproofing':
      return 'waterproofing';
    case 'flooring':
    case 'tiling':
      return 'flooring';
    case 'painting':
      return 'painting';
    case 'ceiling':
      return 'ceilings';
    case 'doors':
    case 'windows':
      return 'doors_windows';
    case 'electrical':
      return 'electrical';
    case 'plumbing':
    case 'hvac':
      return 'plumbing_hvac';
    default:
      return 'masonry';
  }
}

function mapPdfToolToTakeoffTool(tool: PdfMeasurementItem['toolType']): TakeoffToolType {
  switch (tool) {
    case 'linear':
    case 'polyline':
      return 'linear';
    case 'area':
    case 'polygon':
    case 'rectangle':
      return 'area';
    case 'perimeter':
      return 'perimeter';
    case 'volume':
      return 'volume';
    case 'count':
      return 'count';
    default:
      return 'area';
  }
}

export function readAllTakeoffMeasurements(): TakeoffMeasurement[] {
  const list = readJsonStorage<TakeoffMeasurement[]>(STORAGE_KEY_TAKEOFF_MEASUREMENTS, []);
  return Array.isArray(list) ? list : [];
}

export function readProjectTakeoffMeasurements(projectId: string): TakeoffMeasurement[] {
  return readAllTakeoffMeasurements().filter((m) => m.projectId === projectId);
}

export function saveAllTakeoffMeasurements(measurements: TakeoffMeasurement[]): void {
  writeJsonStorage(STORAGE_KEY_TAKEOFF_MEASUREMENTS, measurements);
}

export function readAllTakeoffSheets(): DrawingSheet[] {
  const list = readJsonStorage<DrawingSheet[]>(STORAGE_KEY_TAKEOFF_SHEETS, []);
  return Array.isArray(list) ? list : [];
}

export function readAllTakeoffRates(): RateLibraryItem[] {
  const list = readJsonStorage<RateLibraryItem[]>(STORAGE_KEY_TAKEOFF_RATES, []);
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_RATE_LIBRARY;
}

export function convertPdfItemsToTakeoffMeasurements(params: {
  projectId: string;
  sheetId: string;
  pdfDocName: string;
  pdfDocFingerprint: string;
  pdfItems: PdfMeasurementItem[];
  rates?: RateLibraryItem[];
}): TakeoffMeasurement[] {
  const { projectId, sheetId, pdfDocName, pdfDocFingerprint, pdfItems, rates = DEFAULT_RATE_LIBRARY } = params;

  return pdfItems
    .filter((item) => !item.isDemo && !item.isUncalibrated)
    .map((item) => {
      const cat = mapPdfCategoryToTakeoffCategory(item.category);
      const matchingRate = rates.find((r) => r.category === cat);
      const catInfo = TAKEOFF_CATEGORIES[cat];

      const defaultTotal =
        (matchingRate?.materialRate ?? catInfo.defaultMaterialRate) +
        (matchingRate?.laborRate ?? catInfo.defaultLaborRate);

      let materialRate = matchingRate?.materialRate ?? catInfo.defaultMaterialRate;
      let laborRate = matchingRate?.laborRate ?? catInfo.defaultLaborRate;

      if (typeof item.unitPrice === 'number' && item.unitPrice > 0) {
        if (defaultTotal > 0) {
          const matRatio = materialRate / defaultTotal;
          materialRate = Number((item.unitPrice * matRatio).toFixed(2));
          laborRate = Number((item.unitPrice - materialRate).toFixed(2));
        } else {
          materialRate = item.unitPrice;
          laborRate = 0;
        }
      }

      const totalUnitRate = Number((materialRate + laborRate).toFixed(2));
      const totalCost = Number((item.quantity * totalUnitRate).toFixed(2));

      return {
        id: `pdf-${pdfDocFingerprint}-${item.id}`,
        sheetId,
        projectId,
        name: item.name,
        category: cat,
        toolType: mapPdfToolToTakeoffTool(item.toolType),
        points: item.pdfPoints.map((p) => ({ x: p.x, y: p.y })),
        color: item.color || catInfo.color,
        quantity: item.quantity,
        unit: item.unit,
        heightOrDepth: item.heightOrThickness,
        multiplier: 1,
        materialRate,
        laborRate,
        totalUnitRate,
        totalCost,
        pdfDocFingerprint,
        sourceEngine: 'pdf_viewer' as const,
        notes: item.notes || item.description || `مستخرج من مخطط PDF: ${pdfDocName} (صفحة ${item.pageNumber})`,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || new Date().toISOString(),
      };
    });
}

export function syncPdfMeasurementsIntoTakeoffList(params: {
  existingMeasurements: TakeoffMeasurement[];
  projectId: string;
  sheetId: string;
  pdfDocName: string;
  pdfDocFingerprint: string;
  pdfItems: PdfMeasurementItem[];
  rates?: RateLibraryItem[];
}): { updatedMeasurements: TakeoffMeasurement[]; syncedItems: TakeoffMeasurement[] } {
  const { existingMeasurements, projectId, sheetId, pdfDocName, pdfDocFingerprint, pdfItems, rates } = params;

  const syncedItems = convertPdfItemsToTakeoffMeasurements({
    projectId,
    sheetId,
    pdfDocName,
    pdfDocFingerprint,
    pdfItems,
    rates,
  });

  // Preserve manual canvas, bim_sync, and other projects/PDFs; replace only matching (projectId + pdfDocFingerprint)
  const preserved = existingMeasurements.filter(
    (m) => !(m.sourceEngine === 'pdf_viewer' && m.projectId === projectId && m.pdfDocFingerprint === pdfDocFingerprint)
  );

  // Preserve any existing bimElementId links on matching IDs
  const prevById = new Map(existingMeasurements.map((m) => [m.id, m]));
  const mergedSynced = syncedItems.map((item) => {
    const prev = prevById.get(item.id);
    if (prev?.bimElementId) {
      return {
        ...item,
        bimElementId: prev.bimElementId,
        bimElementName: prev.bimElementName,
        bimGridRef: prev.bimGridRef,
      };
    }
    return item;
  });

  return {
    updatedMeasurements: [...mergedSynced, ...preserved],
    syncedItems: mergedSynced,
  };
}

export function syncPdfMeasurementsIntoTakeoffStore(params: {
  projectId: string;
  sheetId?: string;
  pdfDocName: string;
  pdfDocFingerprint: string;
  pdfItems: PdfMeasurementItem[];
}): TakeoffMeasurement[] {
  const existingMeasurements = readAllTakeoffMeasurements();
  const rates = readAllTakeoffRates();
  const sheetId = params.sheetId || `pdf-sheet-${params.projectId}-${params.pdfDocFingerprint}`;

  const { updatedMeasurements, syncedItems } = syncPdfMeasurementsIntoTakeoffList({
    existingMeasurements,
    projectId: params.projectId,
    sheetId,
    pdfDocName: params.pdfDocName,
    pdfDocFingerprint: params.pdfDocFingerprint,
    pdfItems: params.pdfItems,
    rates,
  });

  saveAllTakeoffMeasurements(updatedMeasurements);
  emitIntegrationEvent(INTEGRATION_EVENT_TAKEOFF_UPDATED, {
    projectId: params.projectId,
    source: 'pdf_viewer',
    count: syncedItems.length,
  });

  return syncedItems;
}

/**
 * Recalculates existing canvas takeoff measurements for a sheet when its scale (pixelsPerMeter) changes.
 */
export function recalculateTakeoffMeasurementsForScale(
  measurements: TakeoffMeasurement[],
  sheetId: string,
  newPixelsPerMeter: number,
  markCalibrated = true
): { updatedMeasurements: TakeoffMeasurement[]; changedMeasurements: TakeoffMeasurement[] } {
  if (!newPixelsPerMeter || newPixelsPerMeter <= 0) {
    return { updatedMeasurements: measurements, changedMeasurements: [] };
  }
  const changedMeasurements: TakeoffMeasurement[] = [];
  const nowIso = new Date().toISOString();

  const updatedMeasurements = measurements.map((m) => {
    if (m.sheetId !== sheetId) return m;
    if (m.sourceEngine === 'bim_sync' || m.sourceEngine === 'pdf_viewer') return m;
    if (!Array.isArray(m.points) || m.points.length === 0) return m;

    const computed = computeMeasurementQuantity(
      m.toolType,
      m.points,
      newPixelsPerMeter,
      m.heightOrDepth ?? 0,
      m.multiplier ?? 1
    );
    const qty = Math.abs(computed.quantity);
    const totalUnitRate = (m.materialRate || 0) + (m.laborRate || 0);
    const totalCost = Number((qty * totalUnitRate).toFixed(2));
    const updatedItem: TakeoffMeasurement = {
      ...m,
      quantity: qty,
      unit: computed.unit,
      totalUnitRate,
      totalCost,
      isUncalibrated: markCalibrated ? false : m.isUncalibrated,
      updatedAt: nowIso,
    };
    changedMeasurements.push(updatedItem);
    return updatedItem;
  });

  return { updatedMeasurements, changedMeasurements };
}

// ---------------------------------------------------------------------------
// 3. 5D BIM <-> BOQ INTEGRATION ENGINE
// ---------------------------------------------------------------------------
export function mapBimCategoryToTakeoffCategory(category: BimCategory): TakeoffCategory {
  switch (category) {
    case 'foundation':
    case 'pedestal':
    case 'tie_beam':
    case 'column':
    case 'beam':
    case 'slab':
    case 'stair':
      return 'concrete';
    case 'wall':
      return 'masonry';
    case 'door_window':
    case 'glass':
      return 'doors_windows';
    case 'mep_electrical':
      return 'electrical';
    case 'mep_hvac':
    case 'mep_plumbing':
      return 'plumbing_hvac';
    case 'site_grid':
    default:
      return 'concrete';
  }
}

export function isBimElementBoqEligible(el: BimElement): boolean {
  return el.boqConfirmed !== false && el.status === 'verified';
}

export function computeBimElementQuantityAndUnit(el: BimElement): {
  quantity: number;
  unit: TakeoffMeasurement['unit'];
} {
  const { length, width, height } = el.dimensions;
  const vol = el.volume > 0 ? el.volume : length * width * height;

  switch (el.category) {
    case 'wall':
    case 'glass': {
      const grossArea =
        el.grossSurfaceArea && el.grossSurfaceArea > 0
          ? el.grossSurfaceArea
          : Math.max(length, width) * height;
      const netFromDeduction =
        el.deductedOpeningAreaM2 && el.deductedOpeningAreaM2 > 0
          ? Math.max(0.1, grossArea - el.deductedOpeningAreaM2)
          : grossArea;
      const area =
        el.surfaceArea && el.surfaceArea > 0
          ? el.surfaceArea
          : netFromDeduction;
      return { quantity: Number(area.toFixed(2)), unit: 'm2' };
    }
    case 'door_window':
    case 'mep_electrical':
      return { quantity: 1, unit: 'units' };
    case 'mep_hvac':
    case 'mep_plumbing': {
      const runLen = Math.max(length, width, height);
      return { quantity: Number(runLen.toFixed(2)), unit: 'm' };
    }
    default:
      return { quantity: Number(vol.toFixed(3)), unit: 'm3' };
  }
}

export function getDefaultRatesForBimElement(
  el: BimElement,
  rates: RateLibraryItem[] = DEFAULT_RATE_LIBRARY
): { materialRate: number; laborRate: number; totalUnitRate: number } {
  const boqCat = mapBimCategoryToTakeoffCategory(el.category);
  const matchingRate = rates.find((r) => r.category === boqCat);
  const catDefaults = TAKEOFF_CATEGORIES[boqCat];

  const defaultMat = matchingRate?.materialRate ?? catDefaults.defaultMaterialRate;
  const defaultLab = matchingRate?.laborRate ?? catDefaults.defaultLaborRate;
  const defaultTotal = defaultMat + defaultLab;

  if (typeof el.unitRate === 'number' && el.unitRate >= 0) {
    if (defaultTotal > 0) {
      const ratio = defaultMat / defaultTotal;
      const mat = Number((el.unitRate * ratio).toFixed(2));
      const lab = Number((el.unitRate - mat).toFixed(2));
      return { materialRate: mat, laborRate: lab, totalUnitRate: el.unitRate };
    }
    return { materialRate: el.unitRate, laborRate: 0, totalUnitRate: el.unitRate };
  }

  return {
    materialRate: defaultMat,
    laborRate: defaultLab,
    totalUnitRate: defaultTotal,
  };
}

export interface BimCostImpact {
  prevQty: number;
  nextQty: number;
  deltaQty: number;
  unit: TakeoffMeasurement['unit'];
  prevCost: number;
  nextCost: number;
  deltaCost: number;
}

export function computeBimElementCostImpact(
  prevEl: BimElement,
  nextEl: BimElement,
  rates: RateLibraryItem[] = DEFAULT_RATE_LIBRARY
): BimCostImpact {
  const prevQ = computeBimElementQuantityAndUnit(prevEl);
  const nextQ = computeBimElementQuantityAndUnit(nextEl);
  const prevRates = getDefaultRatesForBimElement(prevEl, rates);
  const nextRates = getDefaultRatesForBimElement(nextEl, rates);

  const prevCost = Number((prevQ.quantity * prevRates.totalUnitRate).toFixed(2));
  const nextCost = Number((nextQ.quantity * nextRates.totalUnitRate).toFixed(2));

  return {
    prevQty: prevQ.quantity,
    nextQty: nextQ.quantity,
    deltaQty: Number((nextQ.quantity - prevQ.quantity).toFixed(3)),
    unit: nextQ.unit,
    prevCost,
    nextCost,
    deltaCost: Number((nextCost - prevCost).toFixed(2)),
  };
}

export function syncBimElementIntoTakeoffList(params: {
  existingMeasurements: TakeoffMeasurement[];
  projectId: string;
  element: BimElement;
  rates?: RateLibraryItem[];
}): {
  updatedMeasurements: TakeoffMeasurement[];
  syncedMeasurement: TakeoffMeasurement | null;
  previousTotalCost: number;
  deltaCost: number;
  blocked?: boolean;
  blockReason?: string;
} {
  const { existingMeasurements, projectId, element, rates = DEFAULT_RATE_LIBRARY } = params;

  if (!isBimElementBoqEligible(element)) {
    return {
      updatedMeasurements: existingMeasurements,
      syncedMeasurement: null,
      previousTotalCost: 0,
      deltaCost: 0,
      blocked: true,
      blockReason: 'العنصر غير مؤكد — يتطلب اعتماد المهندس قبل الترحيل إلى BOQ الرسمي',
    };
  }

  const boqCategory = mapBimCategoryToTakeoffCategory(element.category);
  const { quantity, unit } = computeBimElementQuantityAndUnit(element);
  const { materialRate, laborRate, totalUnitRate } = getDefaultRatesForBimElement(element, rates);
  const totalCost = Number((quantity * totalUnitRate).toFixed(2));

  const linkedExisting = existingMeasurements.filter(
    (m) => m.projectId === projectId && m.bimElementId === element.id
  );
  const previousTotalCost = linkedExisting.reduce((sum, m) => sum + (m.totalCost || 0), 0);

  if (linkedExisting.length > 0) {
    let firstUpdated: TakeoffMeasurement | null = null;
    const updatedMeasurements = existingMeasurements.map((m) => {
      if (m.projectId === projectId && m.bimElementId === element.id) {
        const nextMat = element.unitRate !== undefined ? materialRate : m.materialRate;
        const nextLab = element.unitRate !== undefined ? laborRate : m.laborRate;
        const nextRate = nextMat + nextLab;
        const nextCost = Number((quantity * nextRate).toFixed(2));
        const updatedItem: TakeoffMeasurement = {
          ...m,
          name: `${element.name} [${element.gridRef}]`,
          category: boqCategory,
          quantity,
          unit,
          materialRate: nextMat,
          laborRate: nextLab,
          totalUnitRate: nextRate,
          totalCost: nextCost,
          bimElementName: element.name,
          bimGridRef: element.gridRef,
          updatedAt: new Date().toISOString(),
        };
        if (!firstUpdated) firstUpdated = updatedItem;
        return updatedItem;
      }
      return m;
    });

    const newTotal = updatedMeasurements
      .filter((m) => m.projectId === projectId && m.bimElementId === element.id)
      .reduce((sum, m) => sum + (m.totalCost || 0), 0);

    return {
      updatedMeasurements,
      syncedMeasurement: firstUpdated!,
      previousTotalCost,
      deltaCost: Number((newTotal - previousTotalCost).toFixed(2)),
      blocked: false,
    };
  }

  // Create new linked BOQ item from BIM element
  const catInfo = TAKEOFF_CATEGORIES[boqCategory];
  const created: TakeoffMeasurement = {
    id: `bim-${projectId}-${element.id}`,
    sheetId: `bim-sheet-${projectId}`,
    projectId,
    name: `${element.name} [${element.gridRef}]`,
    category: boqCategory,
    toolType: unit === 'm3' ? 'volume' : unit === 'm2' ? 'area' : unit === 'm' ? 'linear' : 'count',
    points: [
      { x: element.position.x, y: element.position.z },
      { x: element.position.x + element.dimensions.length, y: element.position.z + element.dimensions.width },
    ],
    color: catInfo.color,
    quantity,
    unit,
    heightOrDepth: element.dimensions.height,
    multiplier: 1,
    materialRate,
    laborRate,
    totalUnitRate,
    totalCost,
    bimElementId: element.id,
    bimElementName: element.name,
    bimGridRef: element.gridRef,
    sourceEngine: 'bim_sync',
    notes: `مرتبط آلياً بعنصر BIM (${element.id}) — ${element.material}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    updatedMeasurements: [created, ...existingMeasurements],
    syncedMeasurement: created,
    previousTotalCost: 0,
    deltaCost: totalCost,
    blocked: false,
  };
}

export function syncBimElementToTakeoffStore(projectId: string, element: BimElement): {
  syncedMeasurement: TakeoffMeasurement | null;
  deltaCost: number;
  allProjectMeasurements: TakeoffMeasurement[];
  blocked?: boolean;
  blockReason?: string;
} {
  const existingMeasurements = readAllTakeoffMeasurements();
  const rates = readAllTakeoffRates();

  const res = syncBimElementIntoTakeoffList({
    existingMeasurements,
    projectId,
    element,
    rates,
  });

  if (res.blocked) {
    return {
      syncedMeasurement: null,
      deltaCost: 0,
      allProjectMeasurements: existingMeasurements.filter((m) => m.projectId === projectId),
      blocked: true,
      blockReason: res.blockReason,
    };
  }

  saveAllTakeoffMeasurements(res.updatedMeasurements);
  emitIntegrationEvent(INTEGRATION_EVENT_TAKEOFF_UPDATED, {
    projectId,
    source: 'bim_sync',
    bimElementId: element.id,
    deltaCost: res.deltaCost,
  });

  return {
    syncedMeasurement: res.syncedMeasurement,
    deltaCost: res.deltaCost,
    allProjectMeasurements: res.updatedMeasurements.filter((m) => m.projectId === projectId),
    blocked: false,
  };
}

export interface ProjectBimSummary {
  hasSavedModel: boolean;
  totalElements: number;
  structuralConcreteVolumeM3: number;
  wallAndGlassAreaM2: number;
  mepCount: number;
  openingsCount: number;
  totalEstimatedCostAed: number;
  confirmedCostAed: number;
  unconfirmedCostAed: number;
  unconfirmedElementsCount: number;
  verificationRatio: number;
  modelVerificationStatus?: string;
  report: DrawingAnalysisReport | null;
}

export function summarizeProjectBimModel(
  elements: BimElement[],
  report: DrawingAnalysisReport | null = null,
  rates: RateLibraryItem[] = DEFAULT_RATE_LIBRARY,
  hasSavedModel = false
): ProjectBimSummary {
  let structuralConcreteVolumeM3 = 0;
  let wallAndGlassAreaM2 = 0;
  let mepCount = 0;
  let openingsCount = 0;
  let totalEstimatedCostAed = 0;
  let confirmedCostAed = 0;
  let unconfirmedCostAed = 0;
  let unconfirmedElementsCount = 0;

  for (const el of elements) {
    const { quantity, unit } = computeBimElementQuantityAndUnit(el);
    const { totalUnitRate } = getDefaultRatesForBimElement(el, rates);
    const cost = quantity * totalUnitRate;
    totalEstimatedCostAed += cost;

    const isUnconfirmed = !isBimElementBoqEligible(el);
    if (isUnconfirmed) {
      unconfirmedElementsCount += 1;
      unconfirmedCostAed += cost;
    } else {
      confirmedCostAed += cost;
    }

    if (el.discipline === 'structural' && unit === 'm3') {
      structuralConcreteVolumeM3 += quantity;
    }
    if ((el.category === 'wall' || el.category === 'glass') && unit === 'm2') {
      wallAndGlassAreaM2 += quantity;
    }
    if (el.discipline === 'mep') {
      mepCount += 1;
    }
    if (el.category === 'door_window') {
      openingsCount += 1;
    }
  }

  return {
    hasSavedModel,
    totalElements: elements.length,
    structuralConcreteVolumeM3: Number(structuralConcreteVolumeM3.toFixed(2)),
    wallAndGlassAreaM2: Number(wallAndGlassAreaM2.toFixed(2)),
    mepCount,
    openingsCount,
    totalEstimatedCostAed: Math.round(totalEstimatedCostAed),
    confirmedCostAed: Math.round(confirmedCostAed),
    unconfirmedCostAed: Math.round(unconfirmedCostAed),
    unconfirmedElementsCount,
    verificationRatio: report?.realVerificationRatio ?? 0,
    modelVerificationStatus: report?.modelVerificationStatus,
    report,
  };
}

export function readStoredProjectBimSummary(projectId: string): ProjectBimSummary | null {
  if (!hasLocalStorage()) return null;
  const raw = localStorage.getItem(`albunyan_bim_model_${projectId}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const elements: BimElement[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.elements)
      ? parsed.elements
      : [];
    const report: DrawingAnalysisReport | null = parsed?.report || null;
    if (elements.length === 0) return null;
    return summarizeProjectBimModel(elements, report, readAllTakeoffRates(), true);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// 4. REAL PROJECT IPC FINANCIAL CALCULATOR (NO HARDCODED 15%)
// ---------------------------------------------------------------------------
export interface RealIpcCalculation {
  approvedBudget: number;
  previouslyInvoiced: number;
  earnedByProgress: number;
  currentClaimGross: number;
  retentionPercentage: number;
  retentionDeduction: number;
  netPayable: number;
  boqTotalCost: number;
  budgetVsBoqVariance: number;
  calculationBasis: 'pending_milestone' | 'progress_delta' | 'boq_takeoff';
}

export function calculateRealProjectIpc(
  project: Project,
  projectTakeoffMeasurements: TakeoffMeasurement[]
): RealIpcCalculation {
  const approvedBudget = project.approvedBudget || 0;
  const previouslyInvoiced = project.invoicedAmount || 0;
  const retentionPercentage = project.retentionPercentage || 10;
  const actualProgress = Math.min(100, Math.max(0, project.actualProgress || 0));

  const boqTotalCost = Number(
    projectTakeoffMeasurements
      .reduce((acc, m) => acc + (m.isDeduction ? -m.totalCost : m.totalCost), 0)
      .toFixed(2)
  );

  const earnedByProgress = Math.round((approvedBudget * actualProgress) / 100);
  const progressDelta = Math.max(0, earnedByProgress - previouslyInvoiced);

  const nextDueMilestone = (project.paymentMilestones || []).find(
    (pm) => pm.status === 'invoiced' || pm.status === 'pending'
  );

  let currentClaimGross = 0;
  let calculationBasis: RealIpcCalculation['calculationBasis'] = 'progress_delta';

  if (progressDelta > 0) {
    currentClaimGross = progressDelta;
    calculationBasis = 'progress_delta';
  } else if (nextDueMilestone && nextDueMilestone.amount > 0) {
    currentClaimGross = Math.round(nextDueMilestone.amount);
    calculationBasis = 'pending_milestone';
  } else if (boqTotalCost > 0) {
    currentClaimGross = Math.max(0, Math.round(boqTotalCost - previouslyInvoiced));
    calculationBasis = 'boq_takeoff';
  }

  const retentionDeduction = Math.round((currentClaimGross * retentionPercentage) / 100);
  const netPayable = Math.max(0, currentClaimGross - retentionDeduction);

  return {
    approvedBudget,
    previouslyInvoiced,
    earnedByProgress,
    currentClaimGross,
    retentionPercentage,
    retentionDeduction,
    netPayable,
    boqTotalCost,
    budgetVsBoqVariance: approvedBudget - boqTotalCost,
    calculationBasis,
  };
}

// ---------------------------------------------------------------------------
// 5. LOCAL AUTHENTICATION CREDENTIAL VALIDATOR (Salted SHA-256 Digest)
// ---------------------------------------------------------------------------
const CREDENTIAL_SALT = 'albunyan-v4-op-salt-2026';

// Salted SHA-256 digests only (zero plaintext credentials stored in source)
const OPERATOR_PASS_HASHES = [
  '0b052a44bfbc5e63716318989f47b4120d7ec6dffa623771de44cebfdc8a5529',
  '2adb58c1e1bc0d107db6f2d9c6fb66f9b0974dca7dc141571839a8c505fcbede',
  'c8b63505401813466699f0d05dd1cb8a9376c1f32b5ddc2988e11e50bc0ea7ea',
];

const AUTHORIZED_OPERATOR_EMAILS: Record<string, { role: 'admin'; email: string }> = {
  admin: { role: 'admin', email: 'mjaidaa66@gmail.com' },
  'mjaidaa66@gmail.com': { role: 'admin', email: 'mjaidaa66@gmail.com' },
  'benaaalibtikar@gmail.com': { role: 'admin', email: 'benaaalibtikar@gmail.com' },
};

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const withOneLen = bytes.length + 1;
  const padZeroLen = (64 - ((withOneLen + 8) % 64)) % 64;
  const totalLen = withOneLen + padZeroLen + 8;
  const buf = new Uint8Array(totalLen);
  buf.set(bytes, 0);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(totalLen - 8, highBits, false);
  view.setUint32(totalLen - 4, lowBits, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getConfiguredEnvPassHash(): string | null {
  try {
    const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    const raw = viteEnv?.VITE_LOCAL_ADMIN_PASS_HASH;
    if (raw && raw.trim().length >= 32) return raw.trim().toLowerCase();
  } catch {
    // ignore outside Vite context
  }
  try {
    if (typeof process !== 'undefined' && process.env?.VITE_LOCAL_ADMIN_PASS_HASH) {
      const raw = process.env.VITE_LOCAL_ADMIN_PASS_HASH.trim().toLowerCase();
      if (raw.length >= 32) return raw;
    }
  } catch {
    // ignore
  }
  return null;
}

export function validateLocalCredentials(
  username: string,
  password?: string
): { valid: boolean; normalizedEmail?: string; role?: 'admin'; reasonAr?: string; reasonEn?: string } {
  const trimmedUser = (username || '').trim().toLowerCase();
  const trimmedPass = (password || '').trim();

  if (!trimmedUser) {
    return {
      valid: false,
      reasonAr: 'يرجى إدخال اسم المستخدم أو البريد الإلكتروني',
      reasonEn: 'Please enter a username or email address',
    };
  }
  if (!trimmedPass) {
    return {
      valid: false,
      reasonAr: 'يرجى إدخال كلمة المرور',
      reasonEn: 'Please enter a password',
    };
  }

  const account = AUTHORIZED_OPERATOR_EMAILS[trimmedUser];
  if (!account) {
    return {
      valid: false,
      reasonAr: 'بيانات الدخول غير مصرح بها — اسم المستخدم أو كلمة المرور غير صحيحة',
      reasonEn: 'Unauthorized credentials — invalid username or password',
    };
  }

  const envHash = getConfiguredEnvPassHash();
  let matched = false;
  if (envHash) {
    if (envHash.includes(':')) {
      const [salt, digest] = envHash.split(':');
      if (salt && digest) {
        matched = constantTimeEqual(sha256HexSync(`${salt}:${trimmedPass}`), digest);
      }
    } else {
      matched = constantTimeEqual(sha256HexSync(`${CREDENTIAL_SALT}:${trimmedPass}`), envHash);
    }
  } else {
    const candidateDigest = sha256HexSync(`${CREDENTIAL_SALT}:${trimmedPass}`);
    matched = OPERATOR_PASS_HASHES.some((expected) => constantTimeEqual(candidateDigest, expected));
  }

  if (!matched) {
    return {
      valid: false,
      reasonAr: 'بيانات الدخول غير مصرح بها — اسم المستخدم أو كلمة المرور غير صحيحة',
      reasonEn: 'Unauthorized credentials — invalid username or password',
    };
  }

  return {
    valid: true,
    normalizedEmail: account.email,
    role: account.role,
  };
}

// ---------------------------------------------------------------------------
// 6. SECURITY HYGIENE & CROSS-USER CACHE BOUNDARY GUARDS
// ---------------------------------------------------------------------------
export function escapeHtmlText(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeDocumentPreviewUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^blob:/i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) return trimmed;
  if (/^data:application\/pdf;base64,[a-z0-9+/=\s]+$/i.test(trimmed)) return trimmed;
  return null;
}

export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  // Guard against spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return /[",\r\n]/.test(escaped) ? `"${escaped}"` : escaped;
}

export function sanitizeSpreadsheetRows<T extends Record<string, unknown>>(rows: unknown[]): T[] {
  if (!Array.isArray(rows)) return [];
  const forbiddenKeys = new Set(['__proto__', 'constructor', 'prototype']);
  return rows
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object' && !Array.isArray(row))
    .map((row) => {
      const clean: Record<string, unknown> = Object.create(null);
      for (const key of Object.keys(row)) {
        if (forbiddenKeys.has(key)) continue;
        clean[key] = row[key];
      }
      return { ...clean } as T;
    });
}

export function shouldPurgeCachesOnUserSwitch(prevUid: string | null, nextUid: string | null): boolean {
  return Boolean(prevUid && nextUid && prevUid !== nextUid);
}

export function clearCrossUserLocalCaches(): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.removeItem('bunyan_projects_cache');
    localStorage.removeItem('bunyan_gov_cache');
    localStorage.removeItem(STORAGE_KEY_SYNC_OUTBOX);
    localStorage.removeItem(STORAGE_KEY_DELETED_PROJECTS);
    localStorage.removeItem(STORAGE_KEY_TAKEOFF_MEASUREMENTS);
    localStorage.removeItem(STORAGE_KEY_TAKEOFF_SHEETS);
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith('albunyan_bim_model_') ||
          k.startsWith('albunyan_takeoff_m_') ||
          k.startsWith('albunyan_takeoff_calib_') ||
          k.startsWith('albunyan_takeoff_init_'))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage access issues
  }
}

