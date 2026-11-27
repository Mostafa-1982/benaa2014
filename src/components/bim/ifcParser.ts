import {
  BimCategory,
  BimDiscipline,
  BimElement,
  BimLevel,
  DrawingAnalysisReport,
  ModelVerificationBadge,
} from './types';

interface StepEntity {
  id: number;
  type: string;
  argsRaw: string;
}

export interface IfcParseSummary {
  columnsCount: number;
  beamsCount: number;
  slabsCount: number;
  wallsCount: number;
  footingsCount: number;
  doorsCount: number;
  windowsCount: number;
  stairsCount: number;
  storeysCount: number;
  entitiesCount: number;
  schemaVersion: string;
  lengthUnitFactor: number;
  storeys: Array<{ id: number; name: string; elevationM: number }>;
  elements: BimElement[];
  report: DrawingAnalysisReport;
}

function splitStepArgs(raw: string): string[] {
  const args: string[] = [];
  let current = '';
  let depth = 0;
  let inString = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "'" && raw[i - 1] !== '\\') {
      inString = !inString;
      current += ch;
      continue;
    }
    if (!inString) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        args.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim().length > 0) {
    args.push(current.trim());
  }
  return args;
}

function unquoteStep(val?: string): string {
  if (!val || val === '$') return '';
  const trimmed = val.trim();
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/\\X2\\([0-9A-F]+)\\X0\\/gi, (_, hex) => {
      try {
        let out = '';
        for (let i = 0; i < hex.length; i += 4) {
          out += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16));
        }
        return out;
      } catch {
        return '';
      }
    });
  }
  return trimmed;
}

function parseStepRef(val?: string): number | null {
  if (!val) return null;
  const m = val.trim().match(/^#(\d+)$/);
  return m ? parseInt(m[1], 10) : null;
}

function parseStepRefList(val?: string): number[] {
  if (!val) return [];
  const matches = val.match(/#\d+/g);
  return matches ? matches.map((m) => parseInt(m.slice(1), 10)) : [];
}

function parseStepTupleNums(val?: string): number[] {
  if (!val) return [];
  const inner = val.trim().replace(/^\(/, '').replace(/\)$/, '');
  if (!inner) return [];
  return inner
    .split(',')
    .map((s) => parseFloat(s.trim()))
    .filter((n) => Number.isFinite(n));
}

function normalizeVec3(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len < 1e-8) return [0, 0, 1];
  return [v[0] / len, v[1] / len, v[2] / len];
}

function crossVec3(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

interface PlacementFrame {
  origin: [number, number, number]; // IFC (x, y, z)
  xAxis: [number, number, number];
  yAxis: [number, number, number];
  zAxis: [number, number, number];
}

function applyFrame(parent: PlacementFrame, local: PlacementFrame): PlacementFrame {
  const ox =
    parent.origin[0] +
    parent.xAxis[0] * local.origin[0] +
    parent.yAxis[0] * local.origin[1] +
    parent.zAxis[0] * local.origin[2];
  const oy =
    parent.origin[1] +
    parent.xAxis[1] * local.origin[0] +
    parent.yAxis[1] * local.origin[1] +
    parent.zAxis[1] * local.origin[2];
  const oz =
    parent.origin[2] +
    parent.xAxis[2] * local.origin[0] +
    parent.yAxis[2] * local.origin[1] +
    parent.zAxis[2] * local.origin[2];

  const rotateDir = (d: [number, number, number]): [number, number, number] => [
    parent.xAxis[0] * d[0] + parent.yAxis[0] * d[1] + parent.zAxis[0] * d[2],
    parent.xAxis[1] * d[0] + parent.yAxis[1] * d[1] + parent.zAxis[1] * d[2],
    parent.xAxis[2] * d[0] + parent.yAxis[2] * d[1] + parent.zAxis[2] * d[2],
  ];

  return {
    origin: [ox, oy, oz],
    xAxis: normalizeVec3(rotateDir(local.xAxis)),
    yAxis: normalizeVec3(rotateDir(local.yAxis)),
    zAxis: normalizeVec3(rotateDir(local.zAxis)),
  };
}

export function buildReportCounts(elements: BimElement[]) {
  const verifiedCount = elements.filter((e) => e.status === 'verified').length;
  const estimatedCount = elements.filter((e) => e.status === 'estimated').length;
  const missingDataCount = elements.filter((e) => e.status === 'missing_data').length;
  const needsReviewCount = elements.filter((e) => e.status === 'needs_review').length;
  const mismatchCount = elements.filter((e) => e.status === 'mismatch').length;
  const totalElementsCount = elements.length;
  const realVerificationRatio =
    totalElementsCount > 0 ? Math.round((verifiedCount / totalElementsCount) * 100) : 0;

  return {
    verifiedCount,
    estimatedCount,
    missingDataCount,
    needsReviewCount,
    mismatchCount,
    totalElementsCount,
    realVerificationRatio,
  };
}

/**
 * Strict Engineering Acceptance Gate for Model Reliability Classification:
 * - BIM VERIFIED: ONLY when elements > 0, hasReliableScale !== false, and 100% of elements are 'verified' (0 estimated/needs_review/missing/mismatch)
 * - CALIBRATION REQUIRED: when reliable scale/calibration is missing
 * - HUMAN REVIEW REQUIRED: when any element requires review, has missing data, or mismatches source
 * - PARTIALLY EXTRACTED: when elements contain estimated/inferred dimensions alongside or without verified elements
 * - EXTRACTION FAILED: when zero elements could be extracted
 */
export function classifyModelVerificationStatus(
  elements: BimElement[],
  options?: { hasReliableScale?: boolean; requiresUserCalibration?: boolean }
): ModelVerificationBadge {
  if (elements.length === 0) return 'EXTRACTION FAILED';
  if (options?.requiresUserCalibration && options?.hasReliableScale === false) {
    return 'CALIBRATION REQUIRED';
  }
  const counts = buildReportCounts(elements);
  if (
    counts.verifiedCount === counts.totalElementsCount &&
    counts.estimatedCount === 0 &&
    counts.needsReviewCount === 0 &&
    counts.missingDataCount === 0 &&
    counts.mismatchCount === 0 &&
    options?.hasReliableScale !== false
  ) {
    return 'BIM VERIFIED';
  }
  if (counts.needsReviewCount > 0 || counts.missingDataCount > 0 || counts.mismatchCount > 0) {
    return 'HUMAN REVIEW REQUIRED';
  }
  return 'PARTIALLY EXTRACTED';
}

export function buildProvenanceBreakdown(elements: BimElement[]) {
  return {
    sourceDataCount: elements.filter((e) => e.provenance === 'source_geometry').length,
    cvDetectedCount: elements.filter((e) => e.provenance === 'cv_raster_detected').length,
    calibratedCount: elements.filter((e) => e.provenance === 'calibrated_envelope').length,
    inferredCount: elements.filter(
      (e) => e.provenance === 'inferred_parametric' || (!e.provenance && e.status !== 'verified')
    ).length,
    engineerApprovedCount: elements.filter((e) => e.engineerApproved === true || e.provenance === 'engineer_approved').length,
  };
}

/**
 * Links door/window openings onto co-located walls and deducts opening surface areas
 * so wall m² / m³ quantities never double-count voids.
 */
export function applyOpeningDeductions(elements: BimElement[]): BimElement[] {
  const walls = elements.filter((e) => e.category === 'wall' || e.category === 'glass');
  const openings = elements.filter((e) => e.category === 'door_window');
  if (walls.length === 0 || openings.length === 0) return elements;

  const wallDeductions = new Map<string, number>();
  const openingParentMap = new Map<string, string>();

  for (const op of openings) {
    const opArea =
      op.surfaceArea && op.surfaceArea > 0
        ? op.surfaceArea
        : Number((Math.max(op.dimensions.length, op.dimensions.width) * op.dimensions.height).toFixed(3));

    if (op.parentWallId) {
      const explicitWall = walls.find((w) => w.id === op.parentWallId);
      if (explicitWall) {
        wallDeductions.set(explicitWall.id, (wallDeductions.get(explicitWall.id) || 0) + opArea);
        openingParentMap.set(op.id, explicitWall.id);
        continue;
      }
    }

    let bestWall: BimElement | null = null;
    let bestScore = Infinity;

    for (const w of walls) {
      if (w.level !== op.level && Math.abs(w.levelElevation - op.levelElevation) > 0.6) continue;
      // Distance from opening center to wall center segment in XZ
      const distX = Math.abs(op.position.x - w.position.x);
      const distZ = Math.abs(op.position.z - w.position.z);
      const halfSpanX = Math.max(w.dimensions.length, w.dimensions.width) / 2 + 0.5;
      // Estimate closest perpendicular proximity
      const prox = Math.min(distX, distZ);
      const along = Math.max(distX, distZ);
      if (prox <= 0.85 && along <= halfSpanX) {
        const score = prox + along * 0.05;
        if (score < bestScore) {
          bestScore = score;
          bestWall = w;
        }
      }
    }

    if (bestWall) {
      wallDeductions.set(bestWall.id, (wallDeductions.get(bestWall.id) || 0) + opArea);
      openingParentMap.set(op.id, bestWall.id);
    }
  }

  return elements.map((el) => {
    if (el.category === 'door_window') {
      const parentId = openingParentMap.get(el.id);
      return parentId && !el.parentWallId ? { ...el, parentWallId: parentId } : el;
    }
    if (el.category === 'wall' || el.category === 'glass') {
      const ded = wallDeductions.get(el.id) || 0;
      if (ded <= 0) return el;
      const grossArea =
        el.grossSurfaceArea && el.grossSurfaceArea > 0
          ? el.grossSurfaceArea
          : el.surfaceArea && el.surfaceArea > 0
          ? el.surfaceArea
          : Number((Math.max(el.dimensions.length, el.dimensions.width) * el.dimensions.height).toFixed(3));
      const clampedDed = Number(Math.min(grossArea * 0.85, ded).toFixed(3));
      const netArea = Number(Math.max(0.1, grossArea - clampedDed).toFixed(3));
      const thickness = Math.min(el.dimensions.length, el.dimensions.width);
      const netVol = Number((netArea * thickness).toFixed(4));
      return {
        ...el,
        grossSurfaceArea: grossArea,
        deductedOpeningAreaM2: clampedDed,
        surfaceArea: netArea,
        volume: netVol,
        properties: {
          ...el.properties,
          'Gross Area': `${grossArea.toFixed(2)} m²`,
          'Openings Deducted': `-${clampedDed.toFixed(2)} m²`,
          'Net Area': `${netArea.toFixed(2)} m²`,
        },
      };
    }
    return el;
  });
}

export function parseIfcToBimModel(text: string, fileName = 'model.ifc'): IfcParseSummary {
  const entities = new Map<number, StepEntity>();
  let schemaVersion = 'IFC4';

  const schemaMatch = text.match(/FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'/i);
  if (schemaMatch) {
    schemaVersion = schemaMatch[1];
  }

  // Collapse STEP logical statements separated by ';'
  const dataSectionMatch = text.match(/DATA\s*;([\s\S]*?)ENDSEC\s*;/i);
  const dataBody = dataSectionMatch ? dataSectionMatch[1] : text;
  const statements = dataBody.split(/;\s*(?:\r?\n|$)/);

  for (const stmt of statements) {
    const cleaned = stmt.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    const m = cleaned.match(/^#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(([\s\S]*)\)$/i);
    if (m) {
      const id = parseInt(m[1], 10);
      entities.set(id, {
        id,
        type: m[2].toUpperCase(),
        argsRaw: m[3],
      });
    }
  }

  // Detect length unit factor from IFCSIUNIT
  let lengthUnitFactor = 1.0;
  let explicitLengthUnitFound = false;
  for (const ent of entities.values()) {
    if (ent.type === 'IFCSIUNIT') {
      const args = splitStepArgs(ent.argsRaw);
      const unitType = (args[1] || '').toUpperCase();
      const prefix = (args[2] || '').toUpperCase();
      if (unitType.includes('LENGTHUNIT')) {
        explicitLengthUnitFound = true;
        if (prefix.includes('MILLI')) lengthUnitFactor = 0.001;
        else if (prefix.includes('CENTI')) lengthUnitFactor = 0.01;
        else lengthUnitFactor = 1.0;
      }
    }
  }

  const getPoint = (id: number | null): [number, number, number] => {
    if (!id) return [0, 0, 0];
    const ent = entities.get(id);
    if (!ent || ent.type !== 'IFCCARTESIANPOINT') return [0, 0, 0];
    const args = splitStepArgs(ent.argsRaw);
    const nums = parseStepTupleNums(args[0]);
    return [nums[0] || 0, nums[1] || 0, nums[2] || 0];
  };

  const getDirection = (id: number | null, fallback: [number, number, number]): [number, number, number] => {
    if (!id) return fallback;
    const ent = entities.get(id);
    if (!ent || ent.type !== 'IFCDIRECTION') return fallback;
    const args = splitStepArgs(ent.argsRaw);
    const nums = parseStepTupleNums(args[0]);
    if (nums.length < 2) return fallback;
    return normalizeVec3([nums[0] || 0, nums[1] || 0, nums[2] ?? 0]);
  };

  const resolveAxis2Placement = (id: number | null): PlacementFrame => {
    const defaultFrame: PlacementFrame = {
      origin: [0, 0, 0],
      xAxis: [1, 0, 0],
      yAxis: [0, 1, 0],
      zAxis: [0, 0, 1],
    };
    if (!id) return defaultFrame;
    const ent = entities.get(id);
    if (!ent) return defaultFrame;
    const args = splitStepArgs(ent.argsRaw);
    if (ent.type === 'IFCAXIS2PLACEMENT3D') {
      const origin = getPoint(parseStepRef(args[0]));
      const zAxis = getDirection(parseStepRef(args[1]), [0, 0, 1]);
      let xAxis = getDirection(parseStepRef(args[2]), [1, 0, 0]);
      // Orthogonalize xAxis wrt zAxis
      const dot = xAxis[0] * zAxis[0] + xAxis[1] * zAxis[1] + xAxis[2] * zAxis[2];
      xAxis = normalizeVec3([
        xAxis[0] - dot * zAxis[0],
        xAxis[1] - dot * zAxis[1],
        xAxis[2] - dot * zAxis[2],
      ]);
      const yAxis = normalizeVec3(crossVec3(zAxis, xAxis));
      return { origin, xAxis, yAxis, zAxis };
    }
    if (ent.type === 'IFCAXIS2PLACEMENT2D') {
      const origin = getPoint(parseStepRef(args[0]));
      const dir = getDirection(parseStepRef(args[1]), [1, 0, 0]);
      const xAxis = normalizeVec3([dir[0], dir[1], 0]);
      const yAxis: [number, number, number] = [-xAxis[1], xAxis[0], 0];
      return { origin: [origin[0], origin[1], 0], xAxis, yAxis, zAxis: [0, 0, 1] };
    }
    return defaultFrame;
  };

  const resolveLocalPlacement = (id: number | null, depth = 0): PlacementFrame => {
    const defaultFrame: PlacementFrame = {
      origin: [0, 0, 0],
      xAxis: [1, 0, 0],
      yAxis: [0, 1, 0],
      zAxis: [0, 0, 1],
    };
    if (!id || depth > 12) return defaultFrame;
    const ent = entities.get(id);
    if (!ent || ent.type !== 'IFCLOCALPLACEMENT') return defaultFrame;
    const args = splitStepArgs(ent.argsRaw);
    const parentId = parseStepRef(args[0]);
    const relPlacementId = parseStepRef(args[1]);
    const localFrame = resolveAxis2Placement(relPlacementId);
    if (parentId) {
      const parentFrame = resolveLocalPlacement(parentId, depth + 1);
      return applyFrame(parentFrame, localFrame);
    }
    return localFrame;
  };

  // Heuristic fallback if unit not declared and coordinates are large (> 300)
  if (!explicitLengthUnitFound) {
    let maxAbsCoord = 0;
    for (const ent of entities.values()) {
      if (ent.type === 'IFCCARTESIANPOINT') {
        const nums = parseStepTupleNums(splitStepArgs(ent.argsRaw)[0]);
        for (const n of nums) maxAbsCoord = Math.max(maxAbsCoord, Math.abs(n));
      }
    }
    if (maxAbsCoord > 500) {
      lengthUnitFactor = 0.001;
    }
  }

  // Extract storeys (IFCBUILDINGSTOREY)
  const storeys: Array<{ id: number; name: string; elevationM: number }> = [];
  for (const ent of entities.values()) {
    if (ent.type === 'IFCBUILDINGSTOREY') {
      const args = splitStepArgs(ent.argsRaw);
      const rawName = unquoteStep(args[2]) || unquoteStep(args[7]) || `Storey ${storeys.length + 1}`;
      const rawElev = parseFloat(args[9] || '');
      let elevM = Number.isFinite(rawElev) ? rawElev * lengthUnitFactor : NaN;
      if (!Number.isFinite(elevM)) {
        const placementFrame = resolveLocalPlacement(parseStepRef(args[5]));
        elevM = placementFrame.origin[2] * lengthUnitFactor;
      }
      storeys.push({
        id: ent.id,
        name: rawName,
        elevationM: Number.isFinite(elevM) ? Number(elevM.toFixed(3)) : storeys.length * 3.2,
      });
    }
  }
  storeys.sort((a, b) => a.elevationM - b.elevationM);

  // Map spatial containment: elementEntityId -> storeyEntityId
  const elementToStoreyId = new Map<number, number>();
  for (const ent of entities.values()) {
    if (ent.type === 'IFCRELCONTAINEDINSPATIALSTRUCTURE') {
      const args = splitStepArgs(ent.argsRaw);
      const relatedIds = parseStepRefList(args[4]);
      const relatingStructureId = parseStepRef(args[5]);
      if (relatingStructureId && storeys.some((s) => s.id === relatingStructureId)) {
        for (const rid of relatedIds) {
          elementToStoreyId.set(rid, relatingStructureId);
        }
      }
    }
  }

  // Helper to extract profile + extrusion from ProductDefinitionShape
  const extractRepresentationBox = (
    repId: number | null
  ): {
    dimX: number; // local X along object
    dimY: number; // local Y depth in IFC plan
    dimZ: number; // vertical extrusion Z in IFC
    localOffset: [number, number, number];
    angleRad: number;
    hasExplicitGeometry: boolean;
  } | null => {
    if (!repId) return null;
    const repEnt = entities.get(repId);
    if (!repEnt) return null;
    const repArgs = splitStepArgs(repEnt.argsRaw);
    const shapeRepIds = parseStepRefList(repArgs[2]);

    for (const sId of shapeRepIds) {
      const sEnt = entities.get(sId);
      if (!sEnt) continue;
      const sArgs = splitStepArgs(sEnt.argsRaw);
      const itemIds = parseStepRefList(sArgs[3]);

      for (const itemId of itemIds) {
        const itemEnt = entities.get(itemId);
        if (!itemEnt) continue;

        if (itemEnt.type === 'IFCEXTRUDEDAREASOLID') {
          const eArgs = splitStepArgs(itemEnt.argsRaw);
          const profileId = parseStepRef(eArgs[0]);
          const solidPosId = parseStepRef(eArgs[1]);
          const extDirId = parseStepRef(eArgs[2]);
          const depthRaw = parseFloat(eArgs[3] || '');
          const solidFrame = resolveAxis2Placement(solidPosId);
          const extDir = getDirection(extDirId, [0, 0, 1]);
          const depth = Number.isFinite(depthRaw) ? depthRaw * lengthUnitFactor : 0;

          let profX = 0;
          let profY = 0;
          let profCenterOffset: [number, number] = [0, 0];

          if (profileId) {
            const profEnt = entities.get(profileId);
            if (profEnt) {
              const pArgs = splitStepArgs(profEnt.argsRaw);
              if (profEnt.type === 'IFCRECTANGLEPROFILEDEF' || profEnt.type === 'IFCRECTANGLEHOLLOWPROFILEDEF') {
                const pos2d = resolveAxis2Placement(parseStepRef(pArgs[2]));
                profX = (parseFloat(pArgs[3] || '') || 0) * lengthUnitFactor;
                profY = (parseFloat(pArgs[4] || '') || 0) * lengthUnitFactor;
                profCenterOffset = [pos2d.origin[0] * lengthUnitFactor, pos2d.origin[1] * lengthUnitFactor];
              } else if (profEnt.type === 'IFCCIRCLEPROFILEDEF' || profEnt.type === 'IFCCIRCLEHOLLOWPROFILEDEF') {
                const r = (parseFloat(pArgs[3] || '') || 0) * lengthUnitFactor;
                profX = r * 2;
                profY = r * 2;
              } else if (profEnt.type === 'IFCARBITRARYCLOSEDPROFILEDEF') {
                const curveId = parseStepRef(pArgs[2]);
                if (curveId) {
                  const curveEnt = entities.get(curveId);
                  if (curveEnt && curveEnt.type === 'IFCPOLYLINE') {
                    const ptIds = parseStepRefList(splitStepArgs(curveEnt.argsRaw)[0]);
                    let minPx = Infinity, maxPx = -Infinity, minPy = Infinity, maxPy = -Infinity;
                    for (const pid of ptIds) {
                      const pt = getPoint(pid);
                      minPx = Math.min(minPx, pt[0] * lengthUnitFactor);
                      maxPx = Math.max(maxPx, pt[0] * lengthUnitFactor);
                      minPy = Math.min(minPy, pt[1] * lengthUnitFactor);
                      maxPy = Math.max(maxPy, pt[1] * lengthUnitFactor);
                    }
                    if (isFinite(minPx)) {
                      profX = Math.max(0.05, maxPx - minPx);
                      profY = Math.max(0.05, maxPy - minPy);
                      profCenterOffset = [(minPx + maxPx) / 2, (minPy + maxPy) / 2];
                    }
                  } else if (curveEnt && curveEnt.type === 'IFCINDEXEDPOLYCURVE') {
                    const cpRef = parseStepRef(splitStepArgs(curveEnt.argsRaw)[0]);
                    const cpEnt = cpRef ? entities.get(cpRef) : undefined;
                    if (cpEnt && cpEnt.type.startsWith('IFCCARTESIANPOINTLIST')) {
                      const coordMatches = cpEnt.argsRaw.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/g);
                      let minPx = Infinity, maxPx = -Infinity, minPy = Infinity, maxPy = -Infinity;
                      for (const m of coordMatches) {
                        const px = parseFloat(m[1]) * lengthUnitFactor;
                        const py = parseFloat(m[2]) * lengthUnitFactor;
                        if (Number.isFinite(px) && Number.isFinite(py)) {
                          minPx = Math.min(minPx, px);
                          maxPx = Math.max(maxPx, px);
                          minPy = Math.min(minPy, py);
                          maxPy = Math.max(maxPy, py);
                        }
                      }
                      if (isFinite(minPx)) {
                        profX = Math.max(0.05, maxPx - minPx);
                        profY = Math.max(0.05, maxPy - minPy);
                        profCenterOffset = [(minPx + maxPx) / 2, (minPy + maxPy) / 2];
                      }
                    }
                  }
                }
              }
            }
          }

          if (profX > 0 && profY > 0 && depth > 0) {
            const angle = Math.atan2(solidFrame.xAxis[1], solidFrame.xAxis[0]);
            // Transform profile center & half-extrusion along extrusion axis into object frame
            const extAlongWorld =
              Math.abs(extDir[0] * solidFrame.xAxis[2] + extDir[1] * solidFrame.yAxis[2] + extDir[2] * solidFrame.zAxis[2]);
            // If extrusion is mostly vertical in solid Z:
            if (Math.abs(solidFrame.zAxis[2]) > 0.7 || extAlongWorld > 0.7) {
              return {
                dimX: profX,
                dimY: profY,
                dimZ: depth,
                localOffset: [
                  solidFrame.origin[0] * lengthUnitFactor + profCenterOffset[0],
                  solidFrame.origin[1] * lengthUnitFactor + profCenterOffset[1],
                  solidFrame.origin[2] * lengthUnitFactor + depth / 2,
                ],
                angleRad: angle,
                hasExplicitGeometry: true,
              };
            } else {
              // Horizontal extrusion (e.g., beam extruded along X)
              return {
                dimX: depth,
                dimY: profX,
                dimZ: profY,
                localOffset: [
                  solidFrame.origin[0] * lengthUnitFactor + (solidFrame.zAxis[0] * depth) / 2,
                  solidFrame.origin[1] * lengthUnitFactor + (solidFrame.zAxis[1] * depth) / 2,
                  solidFrame.origin[2] * lengthUnitFactor + (solidFrame.zAxis[2] * depth) / 2,
                ],
                angleRad: Math.atan2(solidFrame.zAxis[1], solidFrame.zAxis[0]),
                hasExplicitGeometry: true,
              };
            }
          }
        } else if (itemEnt.type === 'IFCFACETEDBREP' || itemEnt.type === 'IFCTRIANGULATEDFACESET') {
          const allRefs = parseStepRefList(itemEnt.argsRaw);
          let minBx = Infinity, maxBx = -Infinity, minBy = Infinity, maxBy = -Infinity, minBz = Infinity, maxBz = -Infinity;
          for (const rid of allRefs.slice(0, 64)) {
            const sub = entities.get(rid);
            if (!sub) continue;
            if (sub.type === 'IFCCARTESIANPOINT') {
              const p = getPoint(sub.id);
              minBx = Math.min(minBx, p[0] * lengthUnitFactor);
              maxBx = Math.max(maxBx, p[0] * lengthUnitFactor);
              minBy = Math.min(minBy, p[1] * lengthUnitFactor);
              maxBy = Math.max(maxBy, p[1] * lengthUnitFactor);
              minBz = Math.min(minBz, p[2] * lengthUnitFactor);
              maxBz = Math.max(maxBz, p[2] * lengthUnitFactor);
            } else if (sub.type === 'IFCCARTESIANPOINTLIST3D') {
              const ms = sub.argsRaw.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/g);
              for (const m of ms) {
                const px = parseFloat(m[1]) * lengthUnitFactor;
                const py = parseFloat(m[2]) * lengthUnitFactor;
                const pz = parseFloat(m[3]) * lengthUnitFactor;
                minBx = Math.min(minBx, px); maxBx = Math.max(maxBx, px);
                minBy = Math.min(minBy, py); maxBy = Math.max(maxBy, py);
                minBz = Math.min(minBz, pz); maxBz = Math.max(maxBz, pz);
              }
            }
          }
          if (isFinite(minBx) && maxBx > minBx && maxBy > minBy && maxBz > minBz) {
            return {
              dimX: Math.max(0.05, maxBx - minBx),
              dimY: Math.max(0.05, maxBy - minBy),
              dimZ: Math.max(0.05, maxBz - minBz),
              localOffset: [(minBx + maxBx) / 2, (minBy + maxBy) / 2, (minBz + maxBz) / 2],
              angleRad: 0,
              hasExplicitGeometry: true,
            };
          }
        } else if (itemEnt.type === 'IFCBOUNDINGBOX') {
          const bArgs = splitStepArgs(itemEnt.argsRaw);
          const corner = getPoint(parseStepRef(bArgs[0]));
          const dx = (parseFloat(bArgs[1] || '') || 0) * lengthUnitFactor;
          const dy = (parseFloat(bArgs[2] || '') || 0) * lengthUnitFactor;
          const dz = (parseFloat(bArgs[3] || '') || 0) * lengthUnitFactor;
          if (dx > 0 && dy > 0 && dz > 0) {
            return {
              dimX: dx,
              dimY: dy,
              dimZ: dz,
              localOffset: [
                corner[0] * lengthUnitFactor + dx / 2,
                corner[1] * lengthUnitFactor + dy / 2,
                corner[2] * lengthUnitFactor + dz / 2,
              ],
              angleRad: 0,
              hasExplicitGeometry: true,
            };
          }
        }
      }
    }
    return null;
  };

  const TYPE_MAP: Record<
    string,
    { category: BimCategory; discipline: BimDiscipline; labelAr: string; defaultDim: [number, number, number]; material: string }
  > = {
    IFCFOOTING: {
      category: 'foundation',
      discipline: 'structural',
      labelAr: 'قاعدة أساسات (IFC Footing)',
      defaultDim: [2.0, 2.0, 0.5],
      material: 'خرسانة مسلحة للأساسات C40/50',
    },
    IFCCOLUMN: {
      category: 'column',
      discipline: 'structural',
      labelAr: 'عمود خرساني (IFC Column)',
      defaultDim: [0.4, 0.5, 3.2],
      material: 'خرسانة مسلحة C40/50',
    },
    IFCBEAM: {
      category: 'beam',
      discipline: 'structural',
      labelAr: 'جسر إنشائي (IFC Beam)',
      defaultDim: [4.5, 0.3, 0.55],
      material: 'خرسانة مسلحة C35/45',
    },
    IFCSLAB: {
      category: 'slab',
      discipline: 'structural',
      labelAr: 'بلاطة سقف / أرضية (IFC Slab)',
      defaultDim: [10.0, 8.0, 0.2],
      material: 'خرسانة مسلحة للبلاطات C35/45',
    },
    IFCROOF: {
      category: 'slab',
      discipline: 'structural',
      labelAr: 'سقف علوي (IFC Roof)',
      defaultDim: [10.0, 8.0, 0.2],
      material: 'خرسانة مسلحة للأسطح C35/45',
    },
    IFCWALL: {
      category: 'wall',
      discipline: 'architectural',
      labelAr: 'جدار معماري (IFC Wall)',
      defaultDim: [4.0, 0.2, 3.0],
      material: 'طابوق أسمنتي / خرسانة معمارية',
    },
    IFCWALLSTANDARDCASE: {
      category: 'wall',
      discipline: 'architectural',
      labelAr: 'جدار قياسي (IFC Wall)',
      defaultDim: [4.0, 0.2, 3.0],
      material: 'طابوق أسمنتي معزول 200 مم',
    },
    IFCCURTAINWALL: {
      category: 'glass',
      discipline: 'architectural',
      labelAr: 'واجهة زجاجية (IFC Curtain Wall)',
      defaultDim: [4.0, 0.12, 3.0],
      material: 'زجاج مزدوج معالج Low-E + ألمنيوم',
    },
    IFCDOOR: {
      category: 'door_window',
      discipline: 'architectural',
      labelAr: 'باب معماري (IFC Door)',
      defaultDim: [1.0, 0.16, 2.2],
      material: 'باب خشبي/معدني مع إطار معتمد',
    },
    IFCWINDOW: {
      category: 'door_window',
      discipline: 'architectural',
      labelAr: 'نافذة معمارية (IFC Window)',
      defaultDim: [1.6, 0.15, 1.4],
      material: 'ألمنيوم حراري وزجاج مزدوج',
    },
    IFCSTAIR: {
      category: 'stair',
      discipline: 'architectural',
      labelAr: 'درج / سلم (IFC Stair)',
      defaultDim: [3.2, 1.4, 3.0],
      material: 'خرسانة مسلحة للدرج',
    },
    IFCSTAIRFLIGHT: {
      category: 'stair',
      discipline: 'architectural',
      labelAr: 'قلبة درج (IFC Stair Flight)',
      defaultDim: [3.2, 1.3, 1.6],
      material: 'خرسانة مسلحة للدرج',
    },
    IFCFLOWSEGMENT: {
      category: 'mep_hvac',
      discipline: 'mep',
      labelAr: 'مسار كهروميكانيكي (IFC MEP Segment)',
      defaultDim: [4.0, 0.4, 0.3],
      material: 'تمديدات MEP مستخرجة من IFC',
    },
  };

  let columnsCount = 0;
  let beamsCount = 0;
  let slabsCount = 0;
  let wallsCount = 0;
  let footingsCount = 0;
  let doorsCount = 0;
  let windowsCount = 0;
  let stairsCount = 0;

  interface RawIfcElement {
    entityId: number;
    ifcType: string;
    name: string;
    tag: string;
    category: BimCategory;
    discipline: BimDiscipline;
    worldX: number; // IFC X
    worldY: number; // IFC Y (maps to Three -Z or Z)
    worldZ: number; // IFC Z (elevation -> Three Y)
    lengthX: number;
    widthY: number;
    heightZ: number;
    angleRad: number;
    hasPlacement: boolean;
    hasExplicitGeometry: boolean;
    storeyId?: number;
    material: string;
    labelAr: string;
  }

  const rawItems: RawIfcElement[] = [];

  for (const ent of entities.values()) {
    const spec = TYPE_MAP[ent.type];
    if (!spec) continue;

    if (ent.type === 'IFCCOLUMN') columnsCount++;
    else if (ent.type === 'IFCBEAM') beamsCount++;
    else if (ent.type === 'IFCSLAB' || ent.type === 'IFCROOF') slabsCount++;
    else if (ent.type === 'IFCWALL' || ent.type === 'IFCWALLSTANDARDCASE' || ent.type === 'IFCCURTAINWALL') wallsCount++;
    else if (ent.type === 'IFCFOOTING') footingsCount++;
    else if (ent.type === 'IFCDOOR') doorsCount++;
    else if (ent.type === 'IFCWINDOW') windowsCount++;
    else if (ent.type === 'IFCSTAIR' || ent.type === 'IFCSTAIRFLIGHT') stairsCount++;

    const args = splitStepArgs(ent.argsRaw);
    const elName = unquoteStep(args[2]) || unquoteStep(args[0]) || `${spec.labelAr} #${ent.id}`;
    const elTag = unquoteStep(args[7]) || `IFC-${ent.id}`;
    const placementId = parseStepRef(args[5]);
    const repId = parseStepRef(args[6]);

    const frame = resolveLocalPlacement(placementId);
    const hasPlacement = Boolean(placementId && entities.has(placementId));
    const repBox = extractRepresentationBox(repId);

    const originX = frame.origin[0] * lengthUnitFactor;
    const originY = frame.origin[1] * lengthUnitFactor;
    const originZ = frame.origin[2] * lengthUnitFactor;

    let lengthX = repBox ? repBox.dimX : spec.defaultDim[0];
    let widthY = repBox ? repBox.dimY : spec.defaultDim[1];
    let heightZ = repBox ? repBox.dimZ : spec.defaultDim[2];
    const hasExplicitGeometry = Boolean(repBox?.hasExplicitGeometry);

    let localCenterX = originX;
    let localCenterY = originY;
    let localCenterZ = originZ + (spec.category === 'beam' ? -heightZ / 2 : heightZ / 2);
    let angleRad = Math.atan2(frame.xAxis[1], frame.xAxis[0]);

    if (repBox) {
      const lx = repBox.localOffset[0];
      const ly = repBox.localOffset[1];
      const lz = repBox.localOffset[2];
      localCenterX = originX + frame.xAxis[0] * lx + frame.yAxis[0] * ly + frame.zAxis[0] * lz;
      localCenterY = originY + frame.xAxis[1] * lx + frame.yAxis[1] * ly + frame.zAxis[1] * lz;
      localCenterZ = originZ + frame.xAxis[2] * lx + frame.yAxis[2] * ly + frame.zAxis[2] * lz;
      angleRad = angleRad + repBox.angleRad;
    } else if (!hasPlacement) {
      // Do NOT invent synthetic grid offsets for unplaced entities; anchor to base origin & storey elevation
      localCenterX = 0;
      localCenterY = 0;
      const storeyRefId = elementToStoreyId.get(ent.id);
      const storeyMatch = storeys.find((s) => s.id === storeyRefId);
      localCenterZ = (storeyMatch?.elevationM ?? 0) + heightZ / 2;
    }

    // Check explicit storey elevation match
    const mappedStoreyId = elementToStoreyId.get(ent.id);

    rawItems.push({
      entityId: ent.id,
      ifcType: ent.type,
      name: elName,
      tag: elTag,
      category: spec.category,
      discipline: spec.discipline,
      worldX: localCenterX,
      worldY: localCenterY,
      worldZ: localCenterZ,
      lengthX,
      widthY,
      heightZ,
      angleRad,
      hasPlacement,
      hasExplicitGeometry,
      storeyId: mappedStoreyId,
      material: spec.material,
      labelAr: spec.labelAr,
    });
  }

  // Center X and Y around (0, 0) while preserving exact relative coordinates
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const item of rawItems) {
    minX = Math.min(minX, item.worldX - item.lengthX / 2);
    maxX = Math.max(maxX, item.worldX + item.lengthX / 2);
    minY = Math.min(minY, item.worldY - item.widthY / 2);
    maxY = Math.max(maxY, item.worldY + item.widthY / 2);
    minZ = Math.min(minZ, item.worldZ - item.heightZ / 2);
    maxZ = Math.max(maxZ, item.worldZ + item.heightZ / 2);
  }
  if (!isFinite(minX)) {
    minX = -6; maxX = 6; minY = -5; maxY = 5; minZ = 0; maxZ = 3.2;
  }

  const offsetX = (minX + maxX) / 2;
  const offsetY = (minY + maxY) / 2;

  // Build levels strictly from IFCBUILDINGSTOREY (do NOT pad to 4 storeys!)
  const builtLevels: BimLevel[] =
    storeys.length > 0
      ? storeys.map((s, idx) => {
          const nextElev = idx < storeys.length - 1 ? storeys[idx + 1].elevationM : s.elevationM + 3.2;
          const levelId =
            s.elevationM < -0.1
              ? 'foundation'
              : idx === 0 && Math.abs(s.elevationM) < 0.2
              ? 'ground'
              : idx === storeys.length - 1 && (s.name.toLowerCase().includes('roof') || s.name.includes('سطح'))
              ? 'roof'
              : idx === 0
              ? 'ground'
              : `level${idx}`;
          return {
            id: levelId,
            name: s.name,
            nameEn: s.name,
            elevation: Number(s.elevationM.toFixed(2)),
            storeyHeight: Number(Math.max(0.3, nextElev - s.elevationM).toFixed(2)),
          };
        })
      : [
          {
            id: 'ground',
            name: 'المنسوب المستخرج من IFC',
            nameEn: 'Extracted Base Level',
            elevation: Number(Math.max(0, minZ).toFixed(2)),
            storeyHeight: Number(Math.max(3.0, maxZ - minZ).toFixed(2)),
          },
        ];

  const findLevelForItem = (item: RawIfcElement): BimLevel => {
    if (item.storeyId) {
      const sIdx = storeys.findIndex((s) => s.id === item.storeyId);
      if (sIdx >= 0 && builtLevels[sIdx]) return builtLevels[sIdx];
    }
    const baseZ = item.worldZ - item.heightZ / 2;
    let best = builtLevels[0];
    let bestDist = Infinity;
    for (const lvl of builtLevels) {
      const dist = Math.abs(baseZ - lvl.elevation);
      if (dist < bestDist) {
        bestDist = dist;
        best = lvl;
      }
    }
    return best;
  };

  const bimElements: BimElement[] = rawItems.map((item, idx) => {
    const lvl = findLevelForItem(item);
    const centeredX = Number((item.worldX - offsetX).toFixed(3));
    const centeredZ = Number((item.worldY - offsetY).toFixed(3));
    const centerY = Number(item.worldZ.toFixed(3));

    const isVerified = item.hasPlacement && item.hasExplicitGeometry;
    const status = isVerified ? 'verified' : item.hasPlacement ? 'estimated' : 'needs_review';
    const vol = Number((item.lengthX * item.widthY * item.heightZ).toFixed(4));
    const surfArea =
      item.category === 'wall' || item.category === 'glass'
        ? Number((Math.max(item.lengthX, item.widthY) * item.heightZ).toFixed(3))
        : item.category === 'slab'
        ? Number((item.lengthX * item.widthY).toFixed(3))
        : undefined;

    return {
      id: `IFC-${item.entityId}-${idx + 1}`,
      name: `${item.name} (${lvl.name})`,
      nameEn: `${item.name} (${lvl.nameEn})`,
      category: item.category,
      discipline: item.discipline,
      level: lvl.id,
      levelElevation: lvl.elevation,
      gridRef: item.tag || `#${item.entityId}`,
      dimensions: {
        length: Number(item.lengthX.toFixed(3)),
        width: Number(item.widthY.toFixed(3)),
        height: Number(item.heightZ.toFixed(3)),
      },
      position: {
        x: centeredX,
        y: centerY,
        z: centeredZ,
      },
      rotation: item.angleRad ? { x: 0, y: -item.angleRad, z: 0 } : undefined,
      volume: vol,
      surfaceArea: surfArea,
      material: item.material,
      concreteGrade: item.discipline === 'structural' ? 'IFC Specified Grade' : undefined,
      complianceCode: `${schemaVersion} OpenBIM Standard`,
      status,
      sourceType: 'ifc',
      confidence: isVerified ? 'confirmed' : item.hasPlacement ? 'inferred' : 'unconfirmed',
      provenance: isVerified ? 'source_geometry' : 'inferred_parametric',
      completenessPct: isVerified ? 100 : item.hasPlacement ? 70 : 40,
      boqConfirmed: isVerified,
      openingType:
        item.ifcType === 'IFCDOOR'
          ? 'door'
          : item.ifcType === 'IFCWINDOW'
          ? 'window'
          : item.ifcType === 'IFCCURTAINWALL'
          ? 'curtain'
          : undefined,
      drawingRef: `${fileName} (${schemaVersion}) — Entity #${item.entityId}`,
      properties: {
        'IFC Entity': item.ifcType,
        'IFC ID': `#${item.entityId}`,
        'Storey': lvl.name,
        'World Offset Applied': `${offsetX.toFixed(2)}m, ${offsetY.toFixed(2)}m`,
        'Geometry Source': item.hasExplicitGeometry ? 'IFC Extruded/BBox Representation' : 'Default Fallback (Needs Review)',
      },
    };
  });

  const deductedBimElements = applyOpeningDeductions(bimElements);

  // Extract explicit IFCGRID axes if defined, otherwise derive sorted structural grid coords
  const explicitGridX: number[] = [];
  const explicitGridZ: number[] = [];
  for (const ent of entities.values()) {
    if (ent.type === 'IFCGRIDAXIS') {
      const gArgs = splitStepArgs(ent.argsRaw);
      const tag = unquoteStep(gArgs[0]);
      const curveId = parseStepRef(gArgs[1]);
      const curveEnt = curveId ? entities.get(curveId) : undefined;
      if (curveEnt && curveEnt.type === 'IFCPOLYLINE') {
        const ptIds = parseStepRefList(splitStepArgs(curveEnt.argsRaw)[0]);
        if (ptIds.length >= 2) {
          const p1 = getPoint(ptIds[0]);
          const p2 = getPoint(ptIds[1]);
          const dx = Math.abs(p2[0] - p1[0]);
          const dy = Math.abs(p2[1] - p1[1]);
          if (dx < dy) {
            explicitGridX.push(Number((p1[0] * lengthUnitFactor - offsetX).toFixed(2)));
          } else {
            explicitGridZ.push(Number((p1[1] * lengthUnitFactor - offsetY).toFixed(2)));
          }
          void tag;
        }
      }
    }
  }

  const xCoordsSet = Array.from(
    new Set(
      explicitGridX.length >= 2
        ? explicitGridX
        : deductedBimElements
            .filter((e) => e.category === 'column' || e.category === 'foundation')
            .map((e) => Number(e.position.x.toFixed(1)))
    )
  ).sort((a, b) => a - b);
  const zCoordsSet = Array.from(
    new Set(
      explicitGridZ.length >= 2
        ? explicitGridZ
        : deductedBimElements
            .filter((e) => e.category === 'column' || e.category === 'foundation')
            .map((e) => Number(e.position.z.toFixed(1)))
    )
  ).sort((a, b) => a - b);

  const finalX = xCoordsSet.length >= 2 ? xCoordsSet.slice(0, 16) : [Number((minX - offsetX).toFixed(2)), Number((maxX - offsetX).toFixed(2))];
  const finalZ = zCoordsSet.length >= 2 ? zCoordsSet.slice(0, 16) : [Number((minY - offsetY).toFixed(2)), Number((maxY - offsetY).toFixed(2))];

  const counts = buildReportCounts(deductedBimElements);
  const provenanceBreakdown = buildProvenanceBreakdown(deductedBimElements);
  const modelVerificationStatus: ModelVerificationBadge = classifyModelVerificationStatus(deductedBimElements, {
    hasReliableScale: true,
    requiresUserCalibration: false,
  });

  const spanLength = Math.max(0.5, Number((maxX - minX).toFixed(2)));
  const spanWidth = Math.max(0.5, Number((maxY - minY).toFixed(2)));
  const totalHeight = Math.max(0.5, Number((maxZ - Math.min(0, minZ)).toFixed(2)));
  const aboveGroundHeight = Math.max(0.5, Number(maxZ.toFixed(2)));
  const foundationDepth = minZ < 0 ? Number(Math.abs(minZ).toFixed(2)) : 0;

  const extractionNotes = [
    `تم تحليل ملف ${schemaVersion} واستخراج ${bimElements.length} عنصر BIM فعلياً من الكيانات الأصلية.`,
    `عدد المناسيب المستخرجة من IFCBUILDINGSTOREY: ${storeys.length > 0 ? storeys.length : builtLevels.length} طوابق/مناسيب.`,
    `معامل التحويل الهندسي المكتشف: ${lengthUnitFactor === 0.001 ? 'ملم إلى متر (0.001)' : lengthUnitFactor === 0.01 ? 'سم إلى متر (0.01)' : 'متر مباشر (1.0)'}.`,
  ];

  const aboveGroundLevelsCount =
    builtLevels.filter((l) => l.elevation >= -0.1 && l.id !== 'roof' && !/roof|سطح/i.test(l.name)).length ||
    storeys.length ||
    builtLevels.length;

  const report: DrawingAnalysisReport = {
    drawingTitle: `نموذج OpenBIM المستخرج من ${fileName}`,
    drawingSheetCode: `${schemaVersion}-LIVE`,
    sourceFile: `${fileName} (${schemaVersion})`,
    analyzedAt: new Date().toLocaleDateString('ar-AE', { year: 'numeric', month: 'long', day: 'numeric' }),
    sourceType: 'ifc',
    modelVerificationStatus,
    buildingTypology: aboveGroundLevelsCount <= 1 ? 'villa_1f' : aboveGroundLevelsCount === 2 ? 'villa_2f' : 'residential_building',
    storeysCount: Math.max(1, storeys.length || builtLevels.length),
    calibration: {
      hasReliableScale: true,
      scaleLabel: `1:${lengthUnitFactor === 0.001 ? '1 (mm->m)' : '1 (m)'}`,
      metersPerUnit: lengthUnitFactor,
      requiresUserCalibration: false,
    },
    extractionNotes,
    overallDimensions: {
      length: spanLength,
      width: spanWidth,
      totalHeight,
      aboveGroundHeight,
      foundationDepth,
    },
    grids: {
      xAxes: finalX.map((coord, idx) => ({
        tag: String(idx + 1),
        spacing: idx === 0 ? 0 : Number((coord - finalX[idx - 1]).toFixed(2)),
        coord,
      })),
      zAxes: finalZ.map((coord, idx) => ({
        tag: String.fromCharCode(65 + idx),
        spacing: idx === 0 ? 0 : Number((coord - finalZ[idx - 1]).toFixed(2)),
        coord,
      })),
    },
    levels: builtLevels,
    schedules: {
      columns: columnsCount > 0 ? [{ tag: 'IFC Columns', section: 'As Extracted', rebar: 'See IFC Pset', count: columnsCount, levels: `${builtLevels.length} Levels` }] : [],
      foundations: footingsCount > 0 ? [{ tag: 'IFC Footings', section: 'As Extracted', depth: `${foundationDepth.toFixed(2)}m`, count: footingsCount, rebar: 'See IFC Pset' }] : [],
      tieBeams: [],
      beams: beamsCount > 0 ? [{ tag: 'IFC Beams', section: 'As Extracted', countPerFloor: Math.max(1, Math.round(beamsCount / Math.max(1, builtLevels.length))), rebar: 'See IFC Pset' }] : [],
      slabs: slabsCount > 0 ? [{ tag: 'IFC Slabs', thickness: 0.2, rebarMesh: 'As Extracted', openingNote: `${slabsCount} slabs in IFC` }] : [],
    },
    complianceScore: counts.realVerificationRatio,
    ...counts,
    provenanceBreakdown,
    issues:
      counts.needsReviewCount > 0
        ? [
            {
              id: 'IFC-REV-01',
              type: 'missing',
              title: 'عناصر IFC بدون تمثيل هندسي مكتمل',
              description: `يوجد ${counts.needsReviewCount} عنصر بدون Placement/Extrusion مكتمل في الملف وتم تمييزها للمراجعة.`,
              severity: 'medium',
            },
          ]
        : [],
    clarificationsNeeded: extractionNotes,
  };

  return {
    columnsCount,
    beamsCount,
    slabsCount,
    wallsCount,
    footingsCount,
    doorsCount,
    windowsCount,
    stairsCount,
    storeysCount: Math.max(1, storeys.length),
    entitiesCount: entities.size,
    schemaVersion,
    lengthUnitFactor,
    storeys,
    elements: deductedBimElements,
    report,
  };
}
