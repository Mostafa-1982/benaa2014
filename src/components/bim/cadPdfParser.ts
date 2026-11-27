import {
  BimCategory,
  BimDiscipline,
  BimElement,
  BimElementProvenance,
  BimLevel,
  BimSourceType,
  BuildingTypology,
  DrawingAnalysisReport,
  ModelVerificationBadge,
} from './types';
import {
  buildReportCounts,
  classifyModelVerificationStatus,
  buildProvenanceBreakdown,
  applyOpeningDeductions,
} from './ifcParser';
import { ensurePdfWorker } from '../../lib/pdfWorkerConfig';

export interface DxfSegment {
  layer: string;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
}

export interface DxfCircle {
  layer: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface DxfTextNote {
  layer: string;
  text: string;
  x: number;
  y: number;
  z: number;
}

export interface DxfDetailedParse {
  layers: string[];
  entitiesCount: number;
  linesCount: number;
  polylinesCount: number;
  circlesCount: number;
  textAnnotations: string[];
  insUnitsCode: number;
  unitFactor: number;
  segments: DxfSegment[];
  circles: DxfCircle[];
  texts: DxfTextNote[];
  inserts?: DxfInsert[];
  boundingBox: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
}

export interface CalibratedEnvelopeOptions {
  fileName: string;
  sourceType: BimSourceType;
  lengthM: number;
  widthM: number;
  floorCount: number;
  storeyHeightM: number;
  typology?: BuildingTypology;
  calibrationReason?: string;
  hasReliableScale: boolean;
  scaleLabel?: string;
  imagePreviewDataUrl?: string;
  imageAspectRatio?: number;
  verifiedStatus?: 'verified' | 'estimated' | 'needs_review';
  provenance?: BimElementProvenance;
  extractedNotes?: string[];
}

export interface DxfInsert {
  layer: string;
  blockName: string;
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
}

function classifyDxfLayer(layerRaw: string): {
  kind: 'wall' | 'column' | 'beam' | 'slab' | 'foundation' | 'door' | 'window' | 'stair' | 'grid' | 'mep' | 'ignore' | 'other';
  category: BimCategory;
  discipline: BimDiscipline;
} {
  const u = layerRaw.trim().toUpperCase();
  if (
    u === '0' ||
    /DEFPOINTS|DIM|DIMENSION|TEXT|MTEXT|NOTE|ANNO|TITLE|BORDER|FRAME|SHEET|VPORT|VIEWPORT|HATCH|PAT|FURN|FURNITURE|LEADER|SYMB|STAMP|LOGO|NORTH|SCALE|LEGEND|CLOUD|REV/.test(
      u
    )
  ) {
    return { kind: 'ignore', category: 'wall', discipline: 'architectural' };
  }
  if (/COL|COLUMN|PILLAR|عمود/.test(u)) return { kind: 'column', category: 'column', discipline: 'structural' };
  if (/BEAM|TIE|GIRD|PLINTH|LINTEL|جسر|كمر|ميد/.test(u)) return { kind: 'beam', category: 'beam', discipline: 'structural' };
  if (/SLAB|ROOF|FLOOR|DECK|بلاط|سقف/.test(u)) return { kind: 'slab', category: 'slab', discipline: 'structural' };
  if (/FOUND|FOOT|FTG|PILE|RAFT|قاعد|أساس/.test(u)) return { kind: 'foundation', category: 'foundation', discipline: 'structural' };
  if (/DOOR|DR|باب/.test(u)) return { kind: 'door', category: 'door_window', discipline: 'architectural' };
  if (/WIN|GLAZ|CURTAIN|نافذ|شباك|زجاج/.test(u)) return { kind: 'window', category: 'door_window', discipline: 'architectural' };
  if (/STAIR|STR|STEP|درج|سلم/.test(u)) return { kind: 'stair', category: 'stair', discipline: 'architectural' };
  if (/GRID|AXIS|AXES|محور/.test(u)) return { kind: 'grid', category: 'site_grid', discipline: 'site' };
  if (/HVAC|DUCT|PLUMB|ELEC|MEP|PIPE|SAN|DRAIN|POWER|LIGHT/.test(u)) return { kind: 'mep', category: 'mep_hvac', discipline: 'mep' };
  if (/WALL|PART|BLK|MASON|ARCH|STRUC|EXT|INT|جدار|حائط/.test(u)) return { kind: 'wall', category: 'wall', discipline: 'architectural' };
  return { kind: 'ignore', category: 'wall', discipline: 'architectural' };
}

function detectStoreysAndHeightFromTexts(texts: string[]): {
  floorCount: number | null;
  floorHeightM: number | null;
  scaleRatio: number | null;
  typology: BuildingTypology | null;
  explicitDims: number[];
} {
  const joined = texts.join(' \n ');
  let floorCount: number | null = null;
  let floorHeightM: number | null = null;
  let scaleRatio: number | null = null;
  let typology: BuildingTypology | null = null;
  const explicitDims: number[] = [];

  // Scale pattern like 1:100, 1:50, 1:200
  const scaleMatch = joined.match(/(?:scale|مقياس)?\s*1\s*[:/]\s*(25|50|75|100|125|150|200|250|500)\b/i);
  if (scaleMatch) {
    scaleRatio = parseInt(scaleMatch[1], 10);
  }

  // Height hint like H=3.20m or 3.40m height
  const heightMatch = joined.match(/(?:H|HEIGHT|STOREY|FLOOR\s*HEIGHT|ارتفاع)\s*[:=]?\s*(\d(?:\.\d{1,2})?)\s*m?/i);
  if (heightMatch) {
    const h = parseFloat(heightMatch[1]);
    if (h >= 2.4 && h <= 8.0) floorHeightM = h;
  }

  // Storey keywords
  const gPlusMatch = joined.match(/G\s*\+\s*(\d+)/i);
  if (gPlusMatch) {
    const extra = parseInt(gPlusMatch[1], 10);
    if (extra >= 0 && extra <= 30) floorCount = 1 + extra;
  } else if (/2ND\s*FLOOR|SECOND\s*FLOOR|الدور\s*الثاني|3\s*STOREY/i.test(joined)) {
    floorCount = 3;
  } else if (/1ST\s*FLOOR|FIRST\s*FLOOR|دورين|طابقين|أرضي\s*\+\s*أول|الدور\s*الأول/i.test(joined)) {
    floorCount = 2;
  } else if (/GROUND\s*FLOOR|طابق\s*ارضي|طابق\s*أرضي|دور\s*واحد|SINGLE\s*STOREY/i.test(joined)) {
    floorCount = 1;
  }

  if (/WAREHOUSE|INDUSTRIAL|مستودع|مخزن|صناعي/i.test(joined)) typology = 'industrial_building';
  else if (/TOWER|COMMERCIAL|برج|تجاري/i.test(joined)) typology = 'commercial_building';
  else if (/VILLA|فيلا/i.test(joined)) {
    typology = floorCount === 2 ? 'villa_2f' : floorCount && floorCount > 2 ? 'villa_multi' : 'villa_1f';
  }

  // Extract explicit metric dimensions e.g. 12.50 m or 18.0m
  const dimMatches = joined.matchAll(/\b(\d{1,2}(?:\.\d{1,2})?)\s*(?:m|م)\b/gi);
  for (const m of dimMatches) {
    const val = parseFloat(m[1]);
    if (val >= 2 && val <= 80) explicitDims.push(val);
  }

  return { floorCount, floorHeightM, scaleRatio, typology, explicitDims };
}

export function parseDxfDetailed(text: string): DxfDetailedParse {
  const lines = text.split(/\r?\n/);
  const layers = new Set<string>();
  const textAnnotations: string[] = [];
  const segments: DxfSegment[] = [];
  const circles: DxfCircle[] = [];
  const texts: DxfTextNote[] = [];
  const inserts: DxfInsert[] = [];

  let linesCount = 0;
  let polylinesCount = 0;
  let circlesCount = 0;
  let entitiesCount = 0;
  let insUnitsCode = 0;

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  let inHeaderVar = '';
  let inSection = '';
  let inBlockDef = false;
  let currentBlockDefName = '';
  let currentBlockDefLayer = '0';
  let currentBlockBase = { x: 0, y: 0, z: 0 };
  const blockDefs = new Map<
    string,
    {
      baseX: number;
      baseY: number;
      baseZ: number;
      segments: DxfSegment[];
      circles: DxfCircle[];
    }
  >();

  let currentEntity = '';
  let currentLayer = '0';
  let x1 = NaN, y1 = NaN, z1 = 0, x2 = NaN, y2 = NaN, z2 = 0;
  let x3 = NaN, y3 = NaN, z3 = 0, x4 = NaN, y4 = NaN, z4 = 0;
  let radius = 0;
  let startAngleDeg = 0;
  let endAngleDeg = 0;
  let blockName = '';
  let scaleX = 1;
  let scaleY = 1;
  let rotationDeg = 0;
  let entityText = '';
  let polyVertices: Array<{ x: number; y: number; z: number }> = [];
  let activePolyVertex: { x?: number; y?: number; z?: number } | null = null;
  let polyClosed = false;

  // Classic AutoCAD R12/R14 POLYLINE -> VERTEX -> SEQEND state
  let inClassicPolyline = false;
  let classicPolyLayer = '0';
  let classicPolyClosed = false;
  let classicPolyVertices: Array<{ x: number; y: number; z: number }> = [];

  const trackCoord = (x?: number, y?: number, z?: number, layerName?: string) => {
    const cls = layerName ? classifyDxfLayer(layerName).kind : 'other';
    if (inBlockDef || cls === 'ignore' || cls === 'grid') return;
    if (x !== undefined && Number.isFinite(x)) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
    if (y !== undefined && Number.isFinite(y)) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    if (z !== undefined && Number.isFinite(z)) {
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
  };

  const trackExplicitWorldPoint = (wx: number, wy: number, wz: number, layerName: string) => {
    const cls = classifyDxfLayer(layerName).kind;
    if (cls === 'ignore' || cls === 'grid') return;
    if (Number.isFinite(wx)) {
      minX = Math.min(minX, wx);
      maxX = Math.max(maxX, wx);
    }
    if (Number.isFinite(wy)) {
      minY = Math.min(minY, wy);
      maxY = Math.max(maxY, wy);
    }
    if (Number.isFinite(wz)) {
      minZ = Math.min(minZ, wz);
      maxZ = Math.max(maxZ, wz);
    }
  };

  const commitActivePolyVertex = () => {
    if (activePolyVertex && Number.isFinite(activePolyVertex.x) && Number.isFinite(activePolyVertex.y)) {
      polyVertices.push({
        x: activePolyVertex.x as number,
        y: activePolyVertex.y as number,
        z: Number.isFinite(activePolyVertex.z) ? (activePolyVertex.z as number) : 0,
      });
    }
    activePolyVertex = null;
  };

  const pushSegmentTarget = (seg: DxfSegment) => {
    if (inBlockDef && currentBlockDefName) {
      const def = blockDefs.get(currentBlockDefName);
      if (def) def.segments.push(seg);
      return;
    }
    segments.push(seg);
  };

  const pushCircleTarget = (c: DxfCircle) => {
    if (inBlockDef && currentBlockDefName) {
      const def = blockDefs.get(currentBlockDefName);
      if (def) def.circles.push(c);
      return;
    }
    circles.push(c);
  };

  const flushEntity = () => {
    if (!currentEntity) return;
    commitActivePolyVertex();

    if (currentEntity === 'BLOCK') {
      const key = (blockName || currentBlockDefName || '').trim();
      if (key) {
        currentBlockDefName = key;
        currentBlockBase = {
          x: Number.isFinite(x1) ? x1 : 0,
          y: Number.isFinite(y1) ? y1 : 0,
          z: Number.isFinite(z1) ? z1 : 0,
        };
        if (!blockDefs.has(key)) {
          blockDefs.set(key, {
            baseX: currentBlockBase.x,
            baseY: currentBlockBase.y,
            baseZ: currentBlockBase.z,
            segments: [],
            circles: [],
          });
        }
      }
    } else if (currentEntity === 'POLYLINE') {
      inClassicPolyline = true;
      classicPolyLayer = currentLayer || '0';
      classicPolyClosed = polyClosed;
      classicPolyVertices = [];
    } else if (currentEntity === 'VERTEX' && inClassicPolyline) {
      if (Number.isFinite(x1) && Number.isFinite(y1)) {
        classicPolyVertices.push({ x: x1, y: y1, z: Number.isFinite(z1) ? z1 : 0 });
      }
    } else if (currentEntity === 'SEQEND' && inClassicPolyline) {
      if (classicPolyVertices.length >= 2) {
        if (!inBlockDef) {
          for (const v of classicPolyVertices) {
            trackExplicitWorldPoint(v.x, v.y, v.z, classicPolyLayer);
          }
        }
        for (let k = 0; k < classicPolyVertices.length - 1; k++) {
          const a = classicPolyVertices[k];
          const b = classicPolyVertices[k + 1];
          pushSegmentTarget({ layer: classicPolyLayer, x1: a.x, y1: a.y, z1: a.z, x2: b.x, y2: b.y, z2: b.z });
        }
        if (classicPolyClosed && classicPolyVertices.length >= 3) {
          const last = classicPolyVertices[classicPolyVertices.length - 1];
          const first = classicPolyVertices[0];
          pushSegmentTarget({
            layer: classicPolyLayer,
            x1: last.x,
            y1: last.y,
            z1: last.z,
            x2: first.x,
            y2: first.y,
            z2: first.z,
          });
        }
      }
      inClassicPolyline = false;
      classicPolyVertices = [];
      classicPolyClosed = false;
      classicPolyLayer = '0';
    } else if (currentEntity === 'LINE' && Number.isFinite(x1) && Number.isFinite(y1) && Number.isFinite(x2) && Number.isFinite(y2)) {
      const effectiveLayer = inBlockDef && currentLayer === '0' ? currentBlockDefLayer : currentLayer;
      pushSegmentTarget({ layer: effectiveLayer, x1, y1, z1, x2, y2, z2 });
    } else if (currentEntity === 'LWPOLYLINE' && polyVertices.length >= 2) {
      const effectiveLayer = inBlockDef && currentLayer === '0' ? currentBlockDefLayer : currentLayer;
      for (let k = 0; k < polyVertices.length - 1; k++) {
        const a = polyVertices[k];
        const b = polyVertices[k + 1];
        pushSegmentTarget({ layer: effectiveLayer, x1: a.x, y1: a.y, z1: a.z, x2: b.x, y2: b.y, z2: b.z });
      }
      if (polyClosed && polyVertices.length >= 3) {
        const last = polyVertices[polyVertices.length - 1];
        const first = polyVertices[0];
        pushSegmentTarget({ layer: effectiveLayer, x1: last.x, y1: last.y, z1: last.z, x2: first.x, y2: first.y, z2: first.z });
      }
    } else if (currentEntity === 'ARC' && Number.isFinite(x1) && Number.isFinite(y1) && radius > 0) {
      const effectiveLayer = inBlockDef && currentLayer === '0' ? currentBlockDefLayer : currentLayer;
      let sweep = endAngleDeg - startAngleDeg;
      if (sweep <= 0) sweep += 360;
      const steps = Math.max(4, Math.min(16, Math.ceil(sweep / 22.5)));
      for (let s = 0; s < steps; s++) {
        const a1 = ((startAngleDeg + (sweep * s) / steps) * Math.PI) / 180;
        const a2 = ((startAngleDeg + (sweep * (s + 1)) / steps) * Math.PI) / 180;
        const px1 = x1 + radius * Math.cos(a1);
        const py1 = y1 + radius * Math.sin(a1);
        const px2 = x1 + radius * Math.cos(a2);
        const py2 = y1 + radius * Math.sin(a2);
        trackCoord(px1, py1, z1, effectiveLayer);
        trackCoord(px2, py2, z1, effectiveLayer);
        pushSegmentTarget({ layer: effectiveLayer, x1: px1, y1: py1, z1, x2: px2, y2: py2, z2: z1 });
      }
    } else if (!inBlockDef && currentEntity === '3DFACE' && Number.isFinite(x1) && Number.isFinite(y1) && Number.isFinite(x2) && Number.isFinite(y2)) {
      const pts: Array<{ x: number; y: number; z: number }> = [
        { x: x1, y: y1, z: z1 },
        { x: x2, y: y2, z: z2 },
      ];
      if (Number.isFinite(x3) && Number.isFinite(y3)) pts.push({ x: x3, y: y3, z: z3 });
      if (Number.isFinite(x4) && Number.isFinite(y4) && (x4 !== x3 || y4 !== y3)) pts.push({ x: x4, y: y4, z: z4 });
      for (let p = 0; p < pts.length; p++) {
        const a = pts[p];
        const b = pts[(p + 1) % pts.length];
        segments.push({ layer: currentLayer, x1: a.x, y1: a.y, z1: a.z, x2: b.x, y2: b.y, z2: b.z });
      }
    } else if (!inBlockDef && currentEntity === 'INSERT' && Number.isFinite(x1) && Number.isFinite(y1)) {
      const resolvedBlockName = blockName || currentLayer;
      const sx = Math.abs(scaleX) > 0.01 ? Math.abs(scaleX) : 1;
      const sy = Math.abs(scaleY) > 0.01 ? Math.abs(scaleY) : 1;
      inserts.push({
        layer: currentLayer,
        blockName: resolvedBlockName,
        x: x1,
        y: y1,
        z: z1,
        scaleX: sx,
        scaleY: sy,
        rotationDeg,
      });

      // Expand non-symbol architectural/structural BLOCK definitions into world coordinates
      const def = blockDefs.get(resolvedBlockName);
      const clsBlock = classifyDxfLayer(resolvedBlockName).kind;
      if (
        def &&
        clsBlock !== 'column' &&
        clsBlock !== 'door' &&
        clsBlock !== 'window' &&
        (def.segments.length > 0 || def.circles.length > 0)
      ) {
        const rad = (rotationDeg * Math.PI) / 180;
        const cosR = Math.cos(rad);
        const sinR = Math.sin(rad);
        const transformPt = (lx: number, ly: number, lz: number) => {
          const px = (lx - def.baseX) * scaleX;
          const py = (ly - def.baseY) * scaleY;
          return {
            wx: x1 + px * cosR - py * sinR,
            wy: y1 + px * sinR + py * cosR,
            wz: z1 + (lz - def.baseZ),
          };
        };
        for (const bs of def.segments) {
          const lay = bs.layer === '0' ? currentLayer : bs.layer;
          const p1 = transformPt(bs.x1, bs.y1, bs.z1);
          const p2 = transformPt(bs.x2, bs.y2, bs.z2);
          trackExplicitWorldPoint(p1.wx, p1.wy, p1.wz, lay);
          trackExplicitWorldPoint(p2.wx, p2.wy, p2.wz, lay);
          segments.push({ layer: lay, x1: p1.wx, y1: p1.wy, z1: p1.wz, x2: p2.wx, y2: p2.wy, z2: p2.wz });
        }
        for (const bc of def.circles) {
          const lay = bc.layer === '0' ? currentLayer : bc.layer;
          const pc = transformPt(bc.x, bc.y, bc.z);
          trackExplicitWorldPoint(pc.wx, pc.wy, pc.wz, lay);
          circles.push({
            layer: lay,
            x: pc.wx,
            y: pc.wy,
            z: pc.wz,
            radius: bc.radius * Math.max(sx, sy),
          });
        }
      }
    } else if (currentEntity === 'CIRCLE' && Number.isFinite(x1) && Number.isFinite(y1)) {
      const effectiveLayer = inBlockDef && currentLayer === '0' ? currentBlockDefLayer : currentLayer;
      pushCircleTarget({ layer: effectiveLayer, x: x1, y: y1, z: z1, radius: radius || 0.25 });
    } else if (!inBlockDef && (currentEntity === 'TEXT' || currentEntity === 'MTEXT') && entityText) {
      texts.push({ layer: currentLayer, text: entityText, x: Number.isFinite(x1) ? x1 : 0, y: Number.isFinite(y1) ? y1 : 0, z: z1 });
    }

    currentEntity = '';
    currentLayer = '0';
    x1 = NaN; y1 = NaN; z1 = 0; x2 = NaN; y2 = NaN; z2 = 0;
    x3 = NaN; y3 = NaN; z3 = 0; x4 = NaN; y4 = NaN; z4 = 0;
    radius = 0;
    startAngleDeg = 0;
    endAngleDeg = 0;
    blockName = '';
    scaleX = 1;
    scaleY = 1;
    rotationDeg = 0;
    entityText = '';
    polyVertices = [];
    activePolyVertex = null;
    polyClosed = false;
  };

  for (let i = 0; i < lines.length - 1; i += 2) {
    const code = parseInt(lines[i].trim(), 10);
    const value = lines[i + 1]?.trim() || '';

    if (code === 9 && value === '$INSUNITS') {
      inHeaderVar = '$INSUNITS';
      continue;
    }
    if (inHeaderVar === '$INSUNITS' && code === 70) {
      insUnitsCode = parseInt(value, 10) || 0;
      inHeaderVar = '';
      continue;
    }

    if (code === 0) {
      flushEntity();
      const nextVal = value.toUpperCase();
      if (nextVal === 'ENDSEC') {
        inSection = '';
        inBlockDef = false;
        currentBlockDefName = '';
      } else if (nextVal === 'BLOCK') {
        inBlockDef = true;
        currentBlockDefName = '';
        currentBlockDefLayer = '0';
      } else if (nextVal === 'ENDBLK') {
        inBlockDef = false;
        currentBlockDefName = '';
        currentBlockDefLayer = '0';
      }
      currentEntity = nextVal;
      if (!inBlockDef && ['LINE', 'LWPOLYLINE', 'POLYLINE', 'TEXT', 'MTEXT', 'CIRCLE', '3DFACE', 'POINT', 'ARC', 'INSERT', 'DIMENSION'].includes(currentEntity)) {
        entitiesCount++;
        if (currentEntity === 'LINE') linesCount++;
        if (currentEntity === 'LWPOLYLINE' || currentEntity === 'POLYLINE') polylinesCount++;
        if (currentEntity === 'CIRCLE') circlesCount++;
      }
      continue;
    }

    if (code === 2 && currentEntity === 'SECTION') {
      inSection = value.toUpperCase();
      if (inSection === 'BLOCKS') inBlockDef = true;
      continue;
    }

    if (code === 8 && value) {
      currentLayer = value;
      if (currentEntity === 'BLOCK') currentBlockDefLayer = value;
      layers.add(value);
    } else if (code === 2 && (currentEntity === 'INSERT' || currentEntity === 'BLOCK') && value) {
      blockName = value;
      if (currentEntity === 'BLOCK') currentBlockDefName = value.trim();
    } else if (code === 1 || code === 3) {
      if (value) {
        entityText = entityText ? `${entityText} ${value}` : value;
        if (textAnnotations.length < 80) textAnnotations.push(value);
      }
    } else if (code === 70 && (currentEntity === 'LWPOLYLINE' || currentEntity === 'POLYLINE')) {
      polyClosed = ((parseInt(value, 10) || 0) & 1) === 1;
    } else if (code === 40 && (currentEntity === 'CIRCLE' || currentEntity === 'ARC')) {
      radius = parseFloat(value) || 0.25;
    } else if (code === 41 && currentEntity === 'INSERT') {
      scaleX = parseFloat(value) || 1;
    } else if (code === 42 && currentEntity === 'INSERT') {
      scaleY = parseFloat(value) || 1;
    } else if (code === 50) {
      const ang = parseFloat(value);
      if (Number.isFinite(ang)) {
        if (currentEntity === 'ARC') startAngleDeg = ang;
        else if (currentEntity === 'INSERT') rotationDeg = ang;
      }
    } else if (code === 51 && currentEntity === 'ARC') {
      endAngleDeg = parseFloat(value) || 0;
    } else if (code === 10) {
      const val = parseFloat(value);
      if (currentEntity === 'LWPOLYLINE' && Number.isFinite(val)) {
        if (activePolyVertex && activePolyVertex.x !== undefined) {
          commitActivePolyVertex();
        }
        activePolyVertex = { ...(activePolyVertex || {}), x: val };
      } else {
        x1 = val;
      }
      trackCoord(val, undefined, undefined, currentLayer);
    } else if (code === 20) {
      const val = parseFloat(value);
      if (currentEntity === 'LWPOLYLINE' && Number.isFinite(val)) {
        if (activePolyVertex && activePolyVertex.y !== undefined) {
          commitActivePolyVertex();
        }
        activePolyVertex = { ...(activePolyVertex || {}), y: val };
        if (activePolyVertex.x !== undefined) {
          commitActivePolyVertex();
        }
      } else {
        y1 = val;
      }
      trackCoord(undefined, val, undefined, currentLayer);
    } else if (code === 30) {
      const val = parseFloat(value);
      if (currentEntity === 'LWPOLYLINE' && Number.isFinite(val)) {
        if (activePolyVertex) activePolyVertex.z = val;
        else if (polyVertices.length > 0) polyVertices[polyVertices.length - 1].z = val;
      } else if (Number.isFinite(val)) {
        z1 = val;
      }
      trackCoord(undefined, undefined, val, currentLayer);
    } else if (code === 11) {
      const val = parseFloat(value);
      x2 = val;
      trackCoord(val, undefined, undefined, currentLayer);
    } else if (code === 21) {
      const val = parseFloat(value);
      y2 = val;
      trackCoord(undefined, val, undefined, currentLayer);
    } else if (code === 31) {
      const val = parseFloat(value);
      if (Number.isFinite(val)) z2 = val;
      trackCoord(undefined, undefined, val, currentLayer);
    } else if (code === 12) {
      x3 = parseFloat(value);
      trackCoord(x3, undefined, undefined, currentLayer);
    } else if (code === 22) {
      y3 = parseFloat(value);
      trackCoord(undefined, y3, undefined, currentLayer);
    } else if (code === 32) {
      const val = parseFloat(value);
      if (Number.isFinite(val)) z3 = val;
      trackCoord(undefined, undefined, val, currentLayer);
    } else if (code === 13) {
      x4 = parseFloat(value);
      trackCoord(x4, undefined, undefined, currentLayer);
    } else if (code === 23) {
      y4 = parseFloat(value);
      trackCoord(undefined, y4, undefined, currentLayer);
    } else if (code === 33) {
      const val = parseFloat(value);
      if (Number.isFinite(val)) z4 = val;
      trackCoord(undefined, undefined, val, currentLayer);
    }
  }
  flushEntity();

  // Keep inserts attached internally via non-breaking property extension
  void inserts;

  // Compute unit factor: INSUNITS (1=in, 2=ft, 4=mm, 5=cm, 6=m) or heuristic from span
  let unitFactor = 1.0;
  if (insUnitsCode === 4) unitFactor = 0.001;
  else if (insUnitsCode === 5) unitFactor = 0.01;
  else if (insUnitsCode === 6) unitFactor = 1.0;
  else if (insUnitsCode === 1) unitFactor = 0.0254;
  else if (insUnitsCode === 2) unitFactor = 0.3048;
  else if (isFinite(minX) && Math.max(maxX - minX, maxY - minY) > 500) {
    unitFactor = 0.001; // Millimeter CAD coordinates heuristic
  } else if (isFinite(minX) && Math.max(maxX - minX, maxY - minY) > 150) {
    unitFactor = 0.01; // Centimeter heuristic
  }

  if (!isFinite(minX)) { minX = 0; maxX = 12.0; }
  if (!isFinite(minY)) { minY = 0; maxY = 10.0; }
  if (!isFinite(minZ)) { minZ = 0; maxZ = 0; }

  return {
    layers: Array.from(layers),
    entitiesCount,
    linesCount,
    polylinesCount,
    circlesCount,
    textAnnotations,
    insUnitsCode,
    unitFactor,
    segments,
    circles,
    texts,
    inserts,
    boundingBox: { minX, maxX, minY, maxY, minZ, maxZ },
  };
}

/**
 * Generates an accurate parametric BIM building envelope (1-storey, 2-storey, multi-storey, or industrial)
 * strictly matching real footprint, storey count, floor height, doors/windows, slabs, and grids.
 */
export function buildCalibratedEnvelopeModel(opts: CalibratedEnvelopeOptions): {
  elements: BimElement[];
  report: DrawingAnalysisReport;
} {
  const lengthM = Math.max(3.0, Math.min(120, Number(opts.lengthM.toFixed(2))));
  const widthM = Math.max(3.0, Math.min(120, Number(opts.widthM.toFixed(2))));
  const floorCount = Math.max(1, Math.min(20, Math.round(opts.floorCount)));
  const storeyHeightM = Math.max(2.6, Math.min(9.0, Number(opts.storeyHeightM.toFixed(2))));
  const typology: BuildingTypology =
    opts.typology ||
    (floorCount === 1 ? 'villa_1f' : floorCount === 2 ? 'villa_2f' : 'residential_building');

  const elements: BimElement[] = [];
  const status = opts.verifiedStatus || (opts.hasReliableScale ? 'estimated' : 'needs_review');
  const boqConfirmed = status === 'verified';
  const confidence = status === 'verified' ? 'confirmed' : status === 'estimated' ? 'inferred' : 'unconfirmed';
  const provenance: BimElementProvenance =
    opts.provenance || (status === 'verified' ? 'source_geometry' : 'inferred_parametric');
  const completenessPct = status === 'verified' ? 100 : status === 'estimated' ? 75 : 40;

  // Grid bays (~4m to 6m spacing derived from real footprint)
  const xBays = Math.max(2, Math.min(6, Math.round(lengthM / 5.0)));
  const zBays = Math.max(2, Math.min(5, Math.round(widthM / 4.8)));
  const xCoords: number[] = [];
  const zCoords: number[] = [];
  for (let i = 0; i <= xBays; i++) {
    xCoords.push(Number((-lengthM / 2 + (lengthM * i) / xBays).toFixed(2)));
  }
  for (let j = 0; j <= zBays; j++) {
    zCoords.push(Number((-widthM / 2 + (widthM * j) / zBays).toFixed(2)));
  }
  const xTags = xCoords.map((_, idx) => String(idx + 1));
  const zTags = zCoords.map((_, idx) => String.fromCharCode(65 + idx));

  const levels: BimLevel[] = [
    {
      id: 'foundation',
      name: 'منسوب الأساسات (-1.00 م)',
      nameEn: 'Foundation Level (-1.00m)',
      elevation: -1.0,
      storeyHeight: 1.0,
    },
    {
      id: 'ground',
      name: 'الدور الأرضي (±0.00 م)',
      nameEn: 'Ground Floor (±0.00m)',
      elevation: 0.0,
      storeyHeight: storeyHeightM,
    },
  ];

  for (let f = 1; f < floorCount; f++) {
    const elev = Number((f * storeyHeightM).toFixed(2));
    levels.push({
      id: `level${f}`,
      name: `الدور ${f === 1 ? 'الأول' : f === 2 ? 'الثاني' : f === 3 ? 'الثالث' : f} (+${elev.toFixed(2)} م)`,
      nameEn: `Floor ${f} (+${elev.toFixed(2)}m)`,
      elevation: elev,
      storeyHeight: storeyHeightM,
    });
  }

  const roofElev = Number((floorCount * storeyHeightM).toFixed(2));
  levels.push({
    id: 'roof',
    name: `سقف السطح (+${roofElev.toFixed(2)} م)`,
    nameEn: `Roof Slab (+${roofElev.toFixed(2)}m)`,
    elevation: roofElev,
    storeyHeight: 0.3,
  });

  // 1. Footings & Tie Beams at Foundation/Ground
  const footingSize = typology === 'villa_1f' ? 1.5 : typology === 'villa_2f' ? 1.8 : 2.1;
  xCoords.forEach((x, xi) => {
    zCoords.forEach((z, zi) => {
      const gridTag = `${xTags[xi]}-${zTags[zi]}`;
      elements.push({
        id: `FTG-${gridTag}`,
        name: `قاعدة منفصلة F-${gridTag}`,
        nameEn: `Isolated Footing F-${gridTag}`,
        category: 'foundation',
        discipline: 'structural',
        level: 'foundation',
        levelElevation: -1.0,
        gridRef: gridTag,
        dimensions: { length: footingSize, width: footingSize, height: 0.45 },
        position: { x, y: -0.775, z },
        volume: Number((footingSize * footingSize * 0.45).toFixed(3)),
        material: 'خرسانة مسلحة للأساسات C40/50',
        concreteGrade: 'C40/50 MPa',
        complianceCode: 'SBC-2024 Foundations',
        status,
        sourceType: opts.sourceType,
        confidence,
        provenance,
        completenessPct,
        boqConfirmed,
        drawingRef: opts.fileName,
        properties: { Length: `${lengthM}m`, Width: `${widthM}m`, Storeys: floorCount },
      });
    });
  });

  // Perimeter Tie Beams
  zCoords.forEach((z, zi) => {
    for (let i = 0; i < xCoords.length - 1; i++) {
      const span = Number((xCoords[i + 1] - xCoords[i]).toFixed(2));
      const midX = Number(((xCoords[i] + xCoords[i + 1]) / 2).toFixed(2));
      elements.push({
        id: `TB-X-${xTags[i]}_${xTags[i + 1]}-${zTags[zi]}`,
        name: `ميدة رابطة TB (${xTags[i]}-${xTags[i + 1]} / ${zTags[zi]})`,
        nameEn: `Tie Beam TB (${xTags[i]}-${xTags[i + 1]} / ${zTags[zi]})`,
        category: 'tie_beam',
        discipline: 'structural',
        level: 'ground',
        levelElevation: 0.0,
        gridRef: `${xTags[i]}-${xTags[i + 1]} / ${zTags[zi]}`,
        dimensions: { length: span, width: 0.25, height: 0.5 },
        position: { x: midX, y: -0.25, z },
        volume: Number((span * 0.25 * 0.5).toFixed(3)),
        material: 'خرسانة مسلحة C35/45',
        concreteGrade: 'C35/45 MPa',
        complianceCode: 'SBC-2024',
        status,
        sourceType: opts.sourceType,
        confidence,
        provenance,
        completenessPct,
        boqConfirmed,
        drawingRef: opts.fileName,
        properties: { Span: `${span} m` },
      });
    }
  });

  // Ground Grade Slab
  elements.push({
    id: 'SLAB-GRADE',
    name: `أرضية الدور الأرضي (${lengthM.toFixed(1)}×${widthM.toFixed(1)} م)`,
    nameEn: `Ground Slab (${lengthM.toFixed(1)}x${widthM.toFixed(1)}m)`,
    category: 'slab',
    discipline: 'structural',
    level: 'ground',
    levelElevation: 0.0,
    gridRef: `1-${xTags[xTags.length - 1]} / A-${zTags[zTags.length - 1]}`,
    dimensions: { length: lengthM, width: widthM, height: 0.15 },
    position: { x: 0, y: 0.075, z: 0 },
    volume: Number((lengthM * widthM * 0.15).toFixed(3)),
    surfaceArea: Number((lengthM * widthM).toFixed(2)),
    material: 'خرسانة أرضية مسلحة C30/37 (Slab on Grade)',
    concreteGrade: 'C30/37 MPa',
    complianceCode: 'SBC-2024',
    status,
    sourceType: opts.sourceType,
    confidence,
    completenessPct,
    boqConfirmed,
    drawingRef: opts.fileName,
    properties: { Area: `${(lengthM * widthM).toFixed(1)} m²` },
  });

  // 2. For each floor: Columns, Beams, Perimeter Walls, Doors/Windows, Slab, Stair (if floorCount >= 2)
  const colW = floorCount <= 2 ? 0.3 : 0.4;
  const colD = floorCount <= 2 ? 0.45 : 0.55;

  for (let f = 0; f < floorCount; f++) {
    const floorLevel = f === 0 ? 'ground' : `level${f}`;
    const baseY = Number((f * storeyHeightM).toFixed(2));
    const topY = Number(((f + 1) * storeyHeightM).toFixed(2));
    const topSlabLevel = f === floorCount - 1 ? 'roof' : `level${f + 1}`;
    const floorTitle = f === 0 ? 'الدور الأرضي' : `الدور ${f}`;

    // Columns
    xCoords.forEach((x, xi) => {
      zCoords.forEach((z, zi) => {
        const gridTag = `${xTags[xi]}-${zTags[zi]}`;
        elements.push({
          id: `COL-${floorLevel}-${gridTag}`,
          name: `عمود خرساني (${floorTitle}) - ${gridTag}`,
          nameEn: `Column (${floorLevel}) - Grid ${gridTag}`,
          category: 'column',
          discipline: 'structural',
          level: floorLevel,
          levelElevation: baseY,
          gridRef: gridTag,
          dimensions: { length: colW, width: colD, height: storeyHeightM },
          position: { x, y: Number((baseY + storeyHeightM / 2).toFixed(3)), z },
          volume: Number((colW * colD * storeyHeightM).toFixed(3)),
          material: 'خرسانة مسلحة C40/50',
          concreteGrade: 'C40/50 MPa',
          complianceCode: 'SBC-2024 / ACI 318',
          status,
          sourceType: opts.sourceType,
          confidence,
          completenessPct,
          boqConfirmed,
          drawingRef: opts.fileName,
          properties: { Floor: floorTitle, Height: `${storeyHeightM}m` },
        });
      });
    });

    // Top Beams at topY
    zCoords.forEach((z, zi) => {
      for (let i = 0; i < xCoords.length - 1; i++) {
        const span = Number((xCoords[i + 1] - xCoords[i]).toFixed(2));
        const midX = Number(((xCoords[i] + xCoords[i + 1]) / 2).toFixed(2));
        elements.push({
          id: `BM-X-${topSlabLevel}-${xTags[i]}_${xTags[i + 1]}-${zTags[zi]}`,
          name: `جسر خرساني ${topSlabLevel} (${xTags[i]}-${xTags[i + 1]}/${zTags[zi]})`,
          nameEn: `Beam ${topSlabLevel} (${xTags[i]}-${xTags[i + 1]}/${zTags[zi]})`,
          category: 'beam',
          discipline: 'structural',
          level: topSlabLevel,
          levelElevation: topY,
          gridRef: `${xTags[i]}-${xTags[i + 1]} / ${zTags[zi]}`,
          dimensions: { length: span, width: 0.25, height: 0.5 },
          position: { x: midX, y: Number((topY - 0.25).toFixed(3)), z },
          volume: Number((span * 0.25 * 0.5).toFixed(3)),
          material: 'خرسانة مسلحة C35/45',
          concreteGrade: 'C35/45 MPa',
          complianceCode: 'SBC-2024',
          status,
          sourceType: opts.sourceType,
          confidence,
          completenessPct,
          boqConfirmed,
          drawingRef: opts.fileName,
          properties: { Span: `${span} m` },
        });
      }
    });

    // Slab at topY (if multi-storey and not roof, add stair void)
    const hasStairVoid = floorCount >= 2 && f < floorCount - 1;
    const stairVoidLength = Math.min(3.4, lengthM * 0.28);
    const stairVoidWidth = Math.min(2.6, widthM * 0.28);

    elements.push({
      id: `SLAB-${topSlabLevel}`,
      name: f === floorCount - 1 ? `سقف السطح (${lengthM.toFixed(1)}×${widthM.toFixed(1)} م)` : `بلاطة سقف الدور ${f + 1}`,
      nameEn: f === floorCount - 1 ? 'Roof Slab' : `Floor ${f + 1} Slab`,
      category: 'slab',
      discipline: 'structural',
      level: topSlabLevel,
      levelElevation: topY,
      gridRef: `1-${xTags[xTags.length - 1]} / A-${zTags[zTags.length - 1]}`,
      dimensions: { length: lengthM, width: widthM, height: 0.2 },
      position: { x: 0, y: Number((topY + 0.1).toFixed(3)), z: 0 },
      volume: Number(((lengthM * widthM - (hasStairVoid ? stairVoidLength * stairVoidWidth : 0)) * 0.2).toFixed(3)),
      surfaceArea: Number((lengthM * widthM - (hasStairVoid ? stairVoidLength * stairVoidWidth : 0)).toFixed(2)),
      material: 'خرسانة مسلحة للبلاطات C35/45',
      concreteGrade: 'C35/45 MPa',
      complianceCode: 'SBC-2024 Slabs',
      status,
      sourceType: opts.sourceType,
      confidence,
      completenessPct,
      boqConfirmed,
      voidCutouts: hasStairVoid
        ? [{ offsetX: lengthM * 0.2, offsetZ: 0, length: stairVoidLength, width: stairVoidWidth }]
        : undefined,
      drawingRef: opts.fileName,
      properties: {
        Thickness: '200 mm',
        Area: `${(lengthM * widthM).toFixed(1)} m²`,
        Void: hasStairVoid ? `${stairVoidLength.toFixed(1)}x${stairVoidWidth.toFixed(1)}m Stairwell` : 'None',
      },
    });

    // Perimeter Walls + Architectural Doors & Windows
    const wallH = Math.max(2.2, storeyHeightM - 0.2);
    const wallY = Number((baseY + wallH / 2).toFixed(3));
    const wallDefs = [
      { id: 'SOUTH', name: 'الواجهة الأمامية (جنوب)', l: lengthM, w: 0.2, x: 0, z: widthM / 2 },
      { id: 'NORTH', name: 'الواجهة الخلفية (شمال)', l: lengthM, w: 0.2, x: 0, z: -widthM / 2 },
      { id: 'WEST', name: 'الجدار الغربي', l: 0.2, w: widthM, x: -lengthM / 2, z: 0 },
      { id: 'EAST', name: 'الجدار الشرقي', l: 0.2, w: widthM, x: lengthM / 2, z: 0 },
    ];
    wallDefs.forEach((wd) => {
      elements.push({
        id: `WALL-${floorLevel}-${wd.id}`,
        name: `جدار ${wd.name} (${floorTitle})`,
        nameEn: `Wall ${wd.id} (${floorLevel})`,
        category: 'wall',
        discipline: 'architectural',
        level: floorLevel,
        levelElevation: baseY,
        gridRef: wd.id,
        dimensions: { length: wd.l, width: wd.w, height: wallH },
        position: { x: Number(wd.x.toFixed(2)), y: wallY, z: Number(wd.z.toFixed(2)) },
        volume: Number((wd.l * wd.w * wallH).toFixed(3)),
        surfaceArea: Number((Math.max(wd.l, wd.w) * wallH).toFixed(2)),
        material: 'طابوق أسمنتي معزول حرارياً 200 مم',
        complianceCode: 'Sharjah Thermal Insulation Code',
        status,
        sourceType: opts.sourceType,
        confidence,
        provenance,
        completenessPct,
        boqConfirmed,
        drawingRef: opts.fileName,
        properties: { Thickness: '200 mm', Floor: floorTitle },
      });
    });

    // Main Entrance Door on Ground Floor South facade
    if (f === 0) {
      elements.push({
        id: `DOOR-${floorLevel}-MAIN`,
        name: 'باب المدخل الرئيسي (Main Entrance Door)',
        nameEn: 'Main Entrance Door',
        category: 'door_window',
        discipline: 'architectural',
        level: floorLevel,
        levelElevation: baseY,
        gridRef: 'SOUTH-CENTER',
        dimensions: { length: Math.min(1.6, lengthM * 0.14), width: 0.24, height: 2.3 },
        position: { x: 0, y: Number((baseY + 1.15).toFixed(3)), z: Number((widthM / 2 + 0.02).toFixed(2)) },
        volume: 0.85,
        surfaceArea: 3.68,
        material: 'باب رئيسي معماري ألمنيوم/خشب معالج',
        complianceCode: 'Architectural Schedule',
        status,
        sourceType: opts.sourceType,
        confidence,
        provenance,
        completenessPct,
        boqConfirmed,
        openingType: 'door',
        drawingRef: opts.fileName,
        properties: { Opening: '1600 × 2300 mm', Type: 'Double Entrance Door' },
      });
    }

    // Front & Rear Architectural Windows
    const winPositions = [-lengthM * 0.28, lengthM * 0.28];
    winPositions.forEach((wx, wIdx) => {
      elements.push({
        id: `WIN-${floorLevel}-S${wIdx + 1}`,
        name: `نافذة الواجهة الأمامية W-${wIdx + 1} (${floorTitle})`,
        nameEn: `Front Window W-${wIdx + 1} (${floorLevel})`,
        category: 'door_window',
        discipline: 'architectural',
        level: floorLevel,
        levelElevation: baseY,
        gridRef: `SOUTH-W${wIdx + 1}`,
        dimensions: { length: Math.min(2.0, lengthM * 0.16), width: 0.22, height: 1.4 },
        position: { x: Number(wx.toFixed(2)), y: Number((baseY + 1.65).toFixed(3)), z: Number((widthM / 2 + 0.02).toFixed(2)) },
        volume: 0.6,
        surfaceArea: 2.8,
        material: 'ألمنيوم عازل للحرارة + زجاج مزدوج Double Glazed',
        complianceCode: 'Green Building Glazing',
        status,
        sourceType: opts.sourceType,
        confidence,
        provenance,
        completenessPct,
        boqConfirmed,
        openingType: 'window',
        drawingRef: opts.fileName,
        properties: { Sill: '0.95 m', Size: '2000 × 1400 mm' },
      });
    });

    // Staircase ONLY if floorCount >= 2 and not top floor
    if (floorCount >= 2 && f < floorCount - 1) {
      elements.push({
        id: `STAIR-${floorLevel}`,
        name: `درج الدور (${floorTitle})`,
        nameEn: `Staircase (${floorLevel})`,
        category: 'stair',
        discipline: 'architectural',
        level: floorLevel,
        levelElevation: baseY,
        gridRef: 'STAIR-CORE',
        dimensions: { length: stairVoidLength, width: stairVoidWidth, height: storeyHeightM },
        position: { x: Number((lengthM * 0.2).toFixed(2)), y: Number((baseY + storeyHeightM / 2).toFixed(3)), z: 0 },
        volume: Number((stairVoidLength * stairVoidWidth * 0.35).toFixed(3)),
        material: 'خرسانة مسلحة للدرج مع تكسية رخام',
        concreteGrade: 'C35/45 MPa',
        complianceCode: 'SBC-2024 Egress',
        status,
        sourceType: opts.sourceType,
        confidence,
        provenance,
        completenessPct,
        boqConfirmed,
        drawingRef: opts.fileName,
        properties: { Rise: `${storeyHeightM} m` },
      });
    }
  }

  // Roof parapet for villas & residential buildings
  if (typology !== 'industrial_building') {
    const parapetY = Number((roofElev + 0.55).toFixed(3));
    elements.push({
      id: 'PARAPET-SOUTH',
      name: 'دروة السطح الأمامية (Roof Parapet)',
      nameEn: 'Front Roof Parapet',
      category: 'wall',
      discipline: 'architectural',
      level: 'roof',
      levelElevation: roofElev,
      gridRef: 'ROOF-S',
      dimensions: { length: lengthM, width: 0.2, height: 0.9 },
      position: { x: 0, y: parapetY, z: Number((widthM / 2).toFixed(2)) },
      volume: Number((lengthM * 0.2 * 0.9).toFixed(3)),
      surfaceArea: Number((lengthM * 0.9).toFixed(2)),
      material: 'طابوق معماري وتشطيب واجهات خارجي',
      complianceCode: 'SBC Parapet Safety >= 0.90m',
      status,
      sourceType: opts.sourceType,
      confidence,
      completenessPct,
      boqConfirmed,
      drawingRef: opts.fileName,
      properties: { Height: '900 mm' },
    });
  }

  const provenanceTagged = elements.map((el) => ({
    ...el,
    provenance: el.provenance || provenance,
  }));
  const deductedElements = applyOpeningDeductions(provenanceTagged);
  const counts = buildReportCounts(deductedElements);
  const provenanceBreakdown = buildProvenanceBreakdown(deductedElements);
  const modelVerificationStatus: ModelVerificationBadge = classifyModelVerificationStatus(deductedElements, {
    hasReliableScale: opts.hasReliableScale,
    requiresUserCalibration: !opts.hasReliableScale,
  });

  const notes = opts.extractedNotes || [
    `تم توليد نموذج مطابق لعدد الطوابق (${floorCount} ${floorCount === 1 ? 'طابق أرضي' : 'طوابق'}) وأبعاد المسقط (${lengthM.toFixed(1)}×${widthM.toFixed(1)} م).`,
    ...(opts.hasReliableScale ? [] : [opts.calibrationReason || 'يلزم تأكيد مقياس الرسم (Scale) وارتفاع الطابق قبل اعتماد حصر الكميات النهائي BOQ.']),
  ];

  const report: DrawingAnalysisReport = {
    drawingTitle: `${opts.fileName} (${floorCount === 1 ? 'طابق واحد' : `${floorCount} طوابق`})`,
    drawingSheetCode: opts.sourceType.toUpperCase(),
    sourceFile: opts.fileName,
    analyzedAt: new Date().toLocaleDateString('ar-AE', { year: 'numeric', month: 'long', day: 'numeric' }),
    sourceType: opts.sourceType,
    modelVerificationStatus,
    buildingTypology: typology,
    storeysCount: floorCount,
    calibration: {
      hasReliableScale: opts.hasReliableScale,
      scaleLabel: opts.scaleLabel,
      metersPerUnit: 1,
      targetLengthM: lengthM,
      targetWidthM: widthM,
      floorCount,
      storeyHeightM,
      requiresUserCalibration: !opts.hasReliableScale,
      calibrationReason: opts.calibrationReason,
      imagePreviewDataUrl: opts.imagePreviewDataUrl,
      imageAspectRatio: opts.imageAspectRatio,
    },
    extractionNotes: notes,
    overallDimensions: {
      length: lengthM,
      width: widthM,
      totalHeight: Number((roofElev + 1.0).toFixed(2)),
      aboveGroundHeight: roofElev,
      foundationDepth: 1.0,
    },
    grids: {
      xAxes: xCoords.map((coord, idx) => ({
        tag: xTags[idx],
        spacing: idx === 0 ? 0 : Number((coord - xCoords[idx - 1]).toFixed(2)),
        coord,
      })),
      zAxes: zCoords.map((coord, idx) => ({
        tag: zTags[idx],
        spacing: idx === 0 ? 0 : Number((coord - zCoords[idx - 1]).toFixed(2)),
        coord,
      })),
    },
    levels,
    schedules: {
      columns: [
        {
          tag: 'C1 (Main)',
          section: `${Math.round(colW * 1000)} × ${Math.round(colD * 1000)} mm`,
          rebar: floorCount <= 2 ? '8 T16 (Estimated)' : '10 T20 (Estimated)',
          count: deductedElements.filter((e) => e.category === 'column').length,
          levels: `${floorCount} Storey`,
        },
      ],
      foundations: [
        {
          tag: 'F1 (Pad)',
          section: `${Math.round(footingSize * 1000)} × ${Math.round(footingSize * 1000)} × 450 mm`,
          depth: '-1.00 m',
          count: deductedElements.filter((e) => e.category === 'foundation').length,
          rebar: 'T14 @ 150mm B/W',
        },
      ],
      tieBeams: [
        {
          tag: 'TB Perimeter',
          section: '250 × 500 mm',
          lengthTotal: Number(
            deductedElements
              .filter((e) => e.category === 'tie_beam')
              .reduce((acc, e) => acc + e.dimensions.length, 0)
              .toFixed(1)
          ),
          rebar: '3 T16 Top + 3 T16 Bot',
        },
      ],
      beams: [
        {
          tag: 'Floor Beams',
          section: '250 × 500 mm',
          countPerFloor: Math.round(deductedElements.filter((e) => e.category === 'beam').length / floorCount),
          rebar: '3 T16 Top + 4 T16 Bot',
        },
      ],
      slabs: [
        {
          tag: 'Slabs',
          thickness: 0.2,
          rebarMesh: 'T12 @ 150mm',
          openingNote: floorCount >= 2 ? 'Includes Stairwell Opening' : 'Single Storey Roof Slab',
        },
      ],
    },
    complianceScore: counts.realVerificationRatio,
    ...counts,
    provenanceBreakdown,
    issues: opts.hasReliableScale
      ? []
      : [
          {
            id: 'CAL-REQ-01',
            type: 'dimension',
            title: 'مقياس الرسم يحتاج معايرة يدوية',
            description:
              opts.calibrationReason ||
              'المصدر المرفوع لا يحتوي على أبعاد هندسية صريحة لكل العناصر — يرجى إدخال الطول والعرض وعدد الأدوار للتأكيد.',
            severity: 'high',
          },
        ],
    clarificationsNeeded: notes,
  };

  return { elements: deductedElements, report };
}

/**
 * Builds real BIM elements directly from parsed DXF geometry + text hints.
 */
export function buildDxfToBimModel(text: string, fileName: string): {
  parsed: DxfDetailedParse;
  elements: BimElement[];
  report: DrawingAnalysisReport;
} {
  const parsed = parseDxfDetailed(text);
  const uf = parsed.unitFactor;
  const rawBb = parsed.boundingBox;

  // Compute true building footprint bounds excluding A-GRID extension & annotation/ignore layers
  let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity, bMinZ = Infinity, bMaxZ = -Infinity;
  for (const seg of parsed.segments) {
    const k = classifyDxfLayer(seg.layer).kind;
    if (k === 'grid' || k === 'ignore') continue;
    bMinX = Math.min(bMinX, seg.x1, seg.x2);
    bMaxX = Math.max(bMaxX, seg.x1, seg.x2);
    bMinY = Math.min(bMinY, seg.y1, seg.y2);
    bMaxY = Math.max(bMaxY, seg.y1, seg.y2);
    bMinZ = Math.min(bMinZ, seg.z1, seg.z2);
    bMaxZ = Math.max(bMaxZ, seg.z1, seg.z2);
  }
  for (const c of parsed.circles) {
    const k = classifyDxfLayer(c.layer).kind;
    if (k === 'grid' || k === 'ignore') continue;
    bMinX = Math.min(bMinX, c.x);
    bMaxX = Math.max(bMaxX, c.x);
    bMinY = Math.min(bMinY, c.y);
    bMaxY = Math.max(bMaxY, c.y);
    bMinZ = Math.min(bMinZ, c.z);
    bMaxZ = Math.max(bMaxZ, c.z);
  }
  const bb = isFinite(bMinX) && isFinite(bMinY)
    ? {
        minX: bMinX,
        maxX: bMaxX,
        minY: bMinY,
        maxY: bMaxY,
        minZ: isFinite(bMinZ) ? bMinZ : rawBb.minZ,
        maxZ: isFinite(bMaxZ) ? bMaxZ : rawBb.maxZ,
      }
    : rawBb;

  const spanX = Math.max(2.0, Number(((bb.maxX - bb.minX) * uf).toFixed(2)));
  const spanY = Math.max(2.0, Number(((bb.maxY - bb.minY) * uf).toFixed(2)));
  const zSpan = Number(((bb.maxZ - bb.minZ) * uf).toFixed(2));
  const offsetX = ((bb.minX + bb.maxX) * uf) / 2;
  const offsetY = ((bb.minY + bb.maxY) * uf) / 2;

  const hints = detectStoreysAndHeightFromTexts(parsed.textAnnotations);
  const storeyHeightM = hints.floorHeightM ?? 3.4;
  // Strictly do NOT invent 4 storeys if DXF is a 2D plan!
  let floorCount = hints.floorCount ?? 1;
  if (!hints.floorCount && zSpan > 4.0) {
    floorCount = Math.max(1, Math.min(12, Math.round(zSpan / storeyHeightM)));
  }

  const elements: BimElement[] = [];
  const hasRealSegments = parsed.segments.length >= 3 || parsed.circles.length >= 2;
  const hasZHeights = zSpan > 0.5 || hints.floorHeightM !== null;

  if (!hasRealSegments) {
    // Thin/empty DXF -> return honest fallback requiring review/calibration
    const env = buildCalibratedEnvelopeModel({
      fileName,
      sourceType: 'dxf',
      lengthM: spanX,
      widthM: spanY,
      floorCount,
      storeyHeightM,
      typology: hints.typology || (floorCount === 1 ? 'villa_1f' : 'villa_2f'),
      hasReliableScale: false,
      calibrationReason: 'ملف DXF يحتوي على كيانات قليلة جداً — يلزم مراجعة الطبقات ومعايرة المقياس.',
      verifiedStatus: 'needs_review',
    });
    return { parsed, ...env };
  }

  // Convert actual DXF segments into wall / beam / grid elements at their real coordinates!
  let wallIdx = 1;
  let beamIdx = 1;
  let doorWinIdx = 1;
  let colIdx = 1;
  const gridXCoords = new Set<number>();
  const gridZCoords = new Set<number>();

  for (const seg of parsed.segments.slice(0, 2500)) {
    const sx1 = seg.x1 * uf - offsetX;
    const sz1 = seg.y1 * uf - offsetY;
    const sy1 = seg.z1 * uf;
    const sx2 = seg.x2 * uf - offsetX;
    const sz2 = seg.y2 * uf - offsetY;
    const sy2 = seg.z2 * uf;

    const dx = sx2 - sx1;
    const dz = sz2 - sz1;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.25) continue;

    const midX = Number(((sx1 + sx2) / 2).toFixed(3));
    const midZ = Number(((sz1 + sz2) / 2).toFixed(3));
    const baseElev = Number(Math.max(0, Math.min(sy1, sy2)).toFixed(2));
    const angle = Math.atan2(dz, dx);

    const cls = classifyDxfLayer(seg.layer);
    if (cls.kind === 'ignore' || cls.kind === 'other') {
      continue;
    }
    if (cls.kind === 'grid') {
      if (Math.abs(dx) < 0.05) gridXCoords.add(Number(midX.toFixed(1)));
      if (Math.abs(dz) < 0.05) gridZCoords.add(Number(midZ.toFixed(1)));
      continue;
    }

    const levelId = baseElev < 0.2 ? 'ground' : `level${Math.max(1, Math.round(baseElev / storeyHeightM))}`;

    if (cls.kind === 'door' || cls.kind === 'window') {
      const h = cls.kind === 'door' ? 2.2 : 1.4;
      const yCenter = cls.kind === 'door' ? baseElev + 1.1 : baseElev + 1.65;
      elements.push({
        id: `DXF-OPN-${doorWinIdx++}`,
        name: `${cls.kind === 'door' ? 'باب' : 'نافذة'} (${seg.layer})`,
        nameEn: `${cls.kind === 'door' ? 'Door' : 'Window'} (${seg.layer})`,
        category: 'door_window',
        discipline: 'architectural',
        level: levelId,
        levelElevation: baseElev,
        gridRef: seg.layer,
        dimensions: { length: Number(segLen.toFixed(3)), width: 0.22, height: h },
        position: { x: midX, y: Number(yCenter.toFixed(3)), z: midZ },
        rotation: { x: 0, y: -angle, z: 0 },
        volume: Number((segLen * 0.22 * h).toFixed(3)),
        surfaceArea: Number((segLen * h).toFixed(2)),
        material: cls.kind === 'door' ? 'باب معماري مستخرج من DXF' : 'نافذة ألمنيوم مستخرجة من DXF',
        complianceCode: 'DXF Layer Extraction',
        status: 'verified',
        sourceType: 'dxf',
        confidence: 'confirmed',
        provenance: 'source_geometry',
        completenessPct: 90,
        boqConfirmed: true,
        openingType: cls.kind,
        drawingRef: `${fileName} — Layer ${seg.layer}`,
        properties: { Layer: seg.layer, Length: `${segLen.toFixed(2)}m` },
      });
    } else if (cls.kind === 'beam') {
      elements.push({
        id: `DXF-BM-${beamIdx++}`,
        name: `جسر إنشائي (${seg.layer})`,
        nameEn: `Beam (${seg.layer})`,
        category: 'beam',
        discipline: 'structural',
        level: levelId,
        levelElevation: baseElev || storeyHeightM,
        gridRef: seg.layer,
        dimensions: { length: Number(segLen.toFixed(3)), width: 0.25, height: 0.5 },
        position: { x: midX, y: Number(((baseElev || storeyHeightM) - 0.25).toFixed(3)), z: midZ },
        rotation: { x: 0, y: -angle, z: 0 },
        volume: Number((segLen * 0.25 * 0.5).toFixed(3)),
        material: 'خرسانة مسلحة C35/45 (DXF Beam)',
        concreteGrade: 'C35/45 MPa',
        complianceCode: 'DXF Structural Layer',
        status: hasZHeights ? 'verified' : 'estimated',
        sourceType: 'dxf',
        confidence: hasZHeights ? 'confirmed' : 'inferred',
        provenance: 'source_geometry',
        completenessPct: hasZHeights ? 95 : 70,
        boqConfirmed: hasZHeights,
        drawingRef: `${fileName} — Layer ${seg.layer}`,
        properties: { Layer: seg.layer, Span: `${segLen.toFixed(2)}m` },
      });
    } else {
      // Wall segment from real DXF line coordinates
      const wallH = Number((storeyHeightM - 0.2).toFixed(2));
      elements.push({
        id: `DXF-WALL-${wallIdx++}`,
        name: `جدار معماري (${seg.layer}) #${wallIdx - 1}`,
        nameEn: `DXF Wall (${seg.layer})`,
        category: 'wall',
        discipline: 'architectural',
        level: levelId,
        levelElevation: baseElev,
        gridRef: seg.layer,
        dimensions: { length: Number(segLen.toFixed(3)), width: 0.2, height: wallH },
        position: { x: midX, y: Number((baseElev + wallH / 2).toFixed(3)), z: midZ },
        rotation: { x: 0, y: -angle, z: 0 },
        volume: Number((segLen * 0.2 * wallH).toFixed(3)),
        surfaceArea: Number((segLen * wallH).toFixed(2)),
        material: 'جدار طابوق مستخرج من مسقط DXF',
        complianceCode: 'DXF Plan Geometry',
        status: hasZHeights ? 'verified' : 'estimated',
        sourceType: 'dxf',
        confidence: hasZHeights ? 'confirmed' : 'inferred',
        provenance: 'source_geometry',
        completenessPct: hasZHeights ? 95 : 75,
        boqConfirmed: hasZHeights,
        drawingRef: `${fileName} — Layer ${seg.layer}`,
        properties: {
          Layer: seg.layer,
          Length: `${segLen.toFixed(2)}m`,
          HeightNote: hasZHeights ? 'From DXF Z/Text' : 'Default 3.2m (Review if 2D plan)',
        },
      });
    }
  }

  // Convert DXF circles / column layers into real columns
  for (const c of parsed.circles.slice(0, 200)) {
    const cx = Number((c.x * uf - offsetX).toFixed(3));
    const cz = Number((c.y * uf - offsetY).toFixed(3));
    const cyBase = Number(Math.max(0, c.z * uf).toFixed(2));
    const dia = Math.max(0.3, Math.min(1.2, c.radius * 2 * uf || 0.4));
    gridXCoords.add(Number(cx.toFixed(1)));
    gridZCoords.add(Number(cz.toFixed(1)));

    const colLevel = cyBase < 0.2 ? 'ground' : `level${Math.max(1, Math.round(cyBase / storeyHeightM))}`;

    elements.push({
      id: `DXF-COL-${colIdx++}`,
      name: `عمود خرساني DXF C-${colIdx - 1} (${c.layer})`,
      nameEn: `DXF Column C-${colIdx - 1}`,
      category: 'column',
      discipline: 'structural',
      level: colLevel,
      levelElevation: cyBase,
      gridRef: c.layer,
      dimensions: { length: dia, width: dia, height: storeyHeightM },
      position: { x: cx, y: Number((cyBase + storeyHeightM / 2).toFixed(3)), z: cz },
      volume: Number((dia * dia * storeyHeightM).toFixed(3)),
      material: 'خرسانة مسلحة C40/50',
      concreteGrade: 'C40/50 MPa',
      complianceCode: 'DXF Column Extraction',
      status: hasZHeights ? 'verified' : 'estimated',
      sourceType: 'dxf',
      confidence: hasZHeights ? 'confirmed' : 'inferred',
      provenance: 'source_geometry',
      completenessPct: 80,
      boqConfirmed: hasZHeights,
      drawingRef: `${fileName} — Layer ${c.layer}`,
      properties: { Layer: c.layer, Diameter: `${Math.round(dia * 1000)} mm` },
    });
  }

  // Add base slab & roof slab matching real extracted spanX × spanY
  elements.push({
    id: 'DXF-SLAB-GROUND',
    name: `بلاطة أرضية DXF (${spanX.toFixed(1)}×${spanY.toFixed(1)} م)`,
    nameEn: 'DXF Ground Slab',
    category: 'slab',
    discipline: 'structural',
    level: 'ground',
    levelElevation: 0,
    gridRef: 'BOUND-PLAN',
    dimensions: { length: spanX, width: spanY, height: 0.16 },
    position: { x: 0, y: 0.08, z: 0 },
    volume: Number((spanX * spanY * 0.16).toFixed(3)),
    surfaceArea: Number((spanX * spanY).toFixed(2)),
    material: 'بلاطة خرسانية مطابقة لحدود مسقط DXF',
    concreteGrade: 'C35/45 MPa',
    complianceCode: 'DXF Bounding Envelope',
    status: 'estimated',
    sourceType: 'dxf',
    confidence: 'inferred',
    provenance: 'inferred_parametric',
    completenessPct: 75,
    boqConfirmed: false,
    drawingRef: fileName,
    properties: { Footprint: `${spanX}m × ${spanY}m` },
  });

  for (const ins of (parsed.inserts || []).slice(0, 300)) {
    const clsLayer = classifyDxfLayer(ins.layer);
    const clsBlock = classifyDxfLayer(ins.blockName);
    const resolvedKind =
      clsBlock.kind !== 'ignore' && clsBlock.kind !== 'other' ? clsBlock.kind : clsLayer.kind;
    if (resolvedKind !== 'door' && resolvedKind !== 'window' && resolvedKind !== 'column') continue;

    const ix = Number((ins.x * uf - offsetX).toFixed(3));
    const iz = Number((ins.y * uf - offsetY).toFixed(3));
    const iyBase = Number(Math.max(0, ins.z * uf).toFixed(2));
    const levId = iyBase < 0.2 ? 'ground' : `level${Math.max(1, Math.round(iyBase / storeyHeightM))}`;

    if (resolvedKind === 'column') {
      const colL = Number(Math.max(0.25, Math.min(1.5, 0.4 * (ins.scaleX >= 0.25 && ins.scaleX <= 3.5 ? ins.scaleX : 1))).toFixed(3));
      const colW = Number(Math.max(0.25, Math.min(1.5, 0.4 * (ins.scaleY >= 0.25 && ins.scaleY <= 3.5 ? ins.scaleY : 1))).toFixed(3));
      elements.push({
        id: `DXF-COL-${colIdx++}`,
        name: `عمود بلوك DXF C-${colIdx - 1} (${ins.blockName})`,
        nameEn: `DXF Block Column C-${colIdx - 1}`,
        category: 'column',
        discipline: 'structural',
        level: levId,
        levelElevation: iyBase,
        gridRef: ins.layer,
        dimensions: { length: colL, width: colW, height: storeyHeightM },
        position: { x: ix, y: Number((iyBase + storeyHeightM / 2).toFixed(3)), z: iz },
        rotation: ins.rotationDeg ? { x: 0, y: (-ins.rotationDeg * Math.PI) / 180, z: 0 } : undefined,
        volume: Number((colL * colW * storeyHeightM).toFixed(3)),
        material: 'خرسانة مسلحة (بلوك DXF)',
        complianceCode: 'DXF Insert Block',
        status: 'needs_review',
        sourceType: 'dxf',
        confidence: 'inferred',
        provenance: 'source_geometry',
        completenessPct: 65,
        boqConfirmed: false,
        drawingRef: `${fileName} — INSERT ${ins.blockName}`,
        properties: { Block: ins.blockName, Layer: ins.layer, Scale: `${ins.scaleX}x${ins.scaleY}` },
      });
    } else {
      const baseOpW = resolvedKind === 'door' ? 1.0 : 1.4;
      const opH = resolvedKind === 'door' ? 2.2 : 1.4;
      const effScale = ins.scaleX >= 0.4 && ins.scaleX <= 4.0 ? ins.scaleX : 1;
      const opW = Number((baseOpW * effScale).toFixed(3));
      const yCenter = resolvedKind === 'door' ? iyBase + 1.1 : iyBase + 1.65;
      elements.push({
        id: `DXF-OPN-${doorWinIdx++}`,
        name: `${resolvedKind === 'door' ? 'باب بلوك' : 'نافذة بلوك'} (${ins.blockName})`,
        nameEn: `${resolvedKind === 'door' ? 'Door Block' : 'Window Block'} (${ins.blockName})`,
        category: 'door_window',
        discipline: 'architectural',
        level: levId,
        levelElevation: iyBase,
        gridRef: ins.layer,
        dimensions: { length: opW, width: 0.22, height: opH },
        position: { x: ix, y: Number(yCenter.toFixed(3)), z: iz },
        rotation: ins.rotationDeg ? { x: 0, y: (-ins.rotationDeg * Math.PI) / 180, z: 0 } : undefined,
        volume: Number((opW * 0.22 * opH).toFixed(3)),
        surfaceArea: Number((opW * opH).toFixed(2)),
        material: resolvedKind === 'door' ? 'باب مستخرج من بلوك DXF' : 'نافذة مستخرجة من بلوك DXF',
        complianceCode: 'DXF Insert Block',
        status: 'verified',
        sourceType: 'dxf',
        confidence: 'confirmed',
        provenance: 'source_geometry',
        completenessPct: 85,
        boqConfirmed: true,
        openingType: resolvedKind,
        drawingRef: `${fileName} — INSERT ${ins.blockName}`,
        properties: { Block: ins.blockName, Layer: ins.layer, Width: `${opW}m` },
      });
    }
  }

  const roofElev = Number((floorCount * storeyHeightM).toFixed(2));
  elements.push({
    id: 'DXF-SLAB-ROOF',
    name: `سقف السطح DXF (+${roofElev.toFixed(2)} م)`,
    nameEn: 'DXF Roof Slab',
    category: 'slab',
    discipline: 'structural',
    level: 'roof',
    levelElevation: roofElev,
    gridRef: 'ROOF-PLAN',
    dimensions: { length: spanX, width: spanY, height: 0.2 },
    position: { x: 0, y: Number((roofElev + 0.1).toFixed(3)), z: 0 },
    volume: Number((spanX * spanY * 0.2).toFixed(3)),
    surfaceArea: Number((spanX * spanY).toFixed(2)),
    material: 'خرسانة السقف (مقدرة من حدود المسقط — يلزم اعتماد المهندس)',
    concreteGrade: 'C35/45 MPa',
    complianceCode: 'DXF Roof Envelope (Inferred)',
    status: 'needs_review',
    sourceType: 'dxf',
    confidence: 'inferred',
    provenance: 'inferred_parametric',
    completenessPct: 60,
    boqConfirmed: false,
    drawingRef: fileName,
    properties: { RoofElevation: `+${roofElev}m` },
  });

  const deductedElements = applyOpeningDeductions(elements);

  const sortedX = Array.from(gridXCoords).sort((a, b) => a - b);
  const sortedZ = Array.from(gridZCoords).sort((a, b) => a - b);
  const xAxesCoords = sortedX.length >= 2 ? sortedX.slice(0, 12) : [Number((-spanX / 2).toFixed(2)), Number((spanX / 2).toFixed(2))];
  const zAxesCoords = sortedZ.length >= 2 ? sortedZ.slice(0, 12) : [Number((-spanY / 2).toFixed(2)), Number((spanY / 2).toFixed(2))];

  const levels: BimLevel[] = [
    { id: 'ground', name: 'الدور الأرضي (±0.00 م)', nameEn: 'Ground Floor (±0.00m)', elevation: 0, storeyHeight: storeyHeightM },
  ];
  for (let f = 1; f < floorCount; f++) {
    const e = Number((f * storeyHeightM).toFixed(2));
    levels.push({ id: `level${f}`, name: `الدور ${f} (+${e} م)`, nameEn: `Floor ${f} (+${e}m)`, elevation: e, storeyHeight: storeyHeightM });
  }
  levels.push({ id: 'roof', name: `سقف السطح (+${roofElev} م)`, nameEn: `Roof (+${roofElev}m)`, elevation: roofElev, storeyHeight: 0.25 });

  const counts = buildReportCounts(deductedElements);
  const provenanceBreakdown = buildProvenanceBreakdown(deductedElements);
  const modelVerificationStatus: ModelVerificationBadge = classifyModelVerificationStatus(deductedElements, {
    hasReliableScale: true,
    requiresUserCalibration: !hasZHeights,
  });

  const notes = [
    `تم استخراج ${parsed.segments.length} خط/مضلع و ${parsed.circles.length} أعمدة/دوائر من ${parsed.layers.length} طبقة في ملف DXF.`,
    `الأبعاد الفعلية للمسقط المستخرج: ${spanX.toFixed(2)}م × ${spanY.toFixed(2)}م (معامل الوحدة: ${uf}).`,
    hasZHeights
      ? `تم قراءة ارتفاع الأدوار (${storeyHeightM}م) وعدد الطوابق (${floorCount}) من المخطط.`
      : `ملاحظة هندسية: ملف DXF ثنائي الأبعاد (2D) — تم تمثيل المسقط الحقيقي بارتفاع افتراضي ${storeyHeightM}م وعدد طوابق ${floorCount} لحين تأكيد المناسيب من جدول الارتفاعات.`,
  ];

  const report: DrawingAnalysisReport = {
    drawingTitle: `نموذج CAD المستخرج من ${fileName}`,
    drawingSheetCode: 'DXF-CAD',
    sourceFile: fileName,
    analyzedAt: new Date().toLocaleDateString('ar-AE', { year: 'numeric', month: 'long', day: 'numeric' }),
    sourceType: 'dxf',
    modelVerificationStatus,
    buildingTypology: hints.typology || (floorCount === 1 ? 'villa_1f' : floorCount === 2 ? 'villa_2f' : 'custom'),
    storeysCount: floorCount,
    calibration: {
      hasReliableScale: true,
      scaleLabel: uf === 0.001 ? 'DXF mm -> m' : uf === 0.01 ? 'DXF cm -> m' : 'DXF Meters',
      metersPerUnit: uf,
      targetLengthM: spanX,
      targetWidthM: spanY,
      floorCount,
      storeyHeightM,
      requiresUserCalibration: !hasZHeights,
      calibrationReason: hasZHeights ? undefined : 'المسقط الأفقي مستخرج بدقة، ويمكنك تأكيد عدد الأدوار وارتفاع الطابق من نافذة المعايرة.',
    },
    extractionNotes: notes,
    overallDimensions: {
      length: spanX,
      width: spanY,
      totalHeight: roofElev,
      aboveGroundHeight: roofElev,
      foundationDepth: 0,
    },
    grids: {
      xAxes: xAxesCoords.map((coord, i) => ({
        tag: String(i + 1),
        spacing: i === 0 ? 0 : Number((coord - xAxesCoords[i - 1]).toFixed(2)),
        coord,
      })),
      zAxes: zAxesCoords.map((coord, i) => ({
        tag: String.fromCharCode(65 + i),
        spacing: i === 0 ? 0 : Number((coord - zAxesCoords[i - 1]).toFixed(2)),
        coord,
      })),
    },
    levels,
    schedules: {
      columns: colIdx > 1 ? [{ tag: 'DXF Cols', section: 'From DXF Circle/Layer', rebar: 'Needs Schedule', count: colIdx - 1, levels: 'Extracted' }] : [],
      foundations: [],
      tieBeams: [],
      beams: beamIdx > 1 ? [{ tag: 'DXF Beams', section: 'From DXF Layer', countPerFloor: beamIdx - 1, rebar: 'Needs Schedule' }] : [],
      slabs: [{ tag: 'DXF Envelope Slabs', thickness: 0.2, rebarMesh: 'Needs Schedule', openingNote: `${spanX}×${spanY}m` }],
    },
    complianceScore: counts.realVerificationRatio,
    ...counts,
    provenanceBreakdown,
    issues: hasZHeights
      ? []
      : [
          {
            id: 'DXF-2D-Z',
            type: 'level',
            title: 'مخطط DXF ثنائي الأبعاد بدون مناسيب Z صريحة',
            description: 'المسقط X/Y حقيقي 100% من DXF، بينما الارتفاعات الرأسية تحتاج تأكيداً من المقطع المعماري.',
            severity: 'medium',
          },
        ],
    clarificationsNeeded: notes,
  };

  return { parsed, elements: deductedElements, report };
}

/**
 * Orthogonal Computer Vision Dark-Pixel Line/Wall Segment Detector
 * Detects dark ink horizontal/vertical structural wall runs on raster images and rendered PDF pages.
 * NEVER fabricates structural columns, footings, or tie-beams from pixels alone.
 */
export function detectOrthogonalWallsFromPixelBuffer(params: {
  imgData: Uint8ClampedArray;
  width: number;
  height: number;
  naturalWidth: number;
  naturalHeight: number;
  targetLengthM: number;
  targetWidthM: number;
  fileName: string;
  storeyHeightM: number;
  sourceType: BimSourceType;
}): {
  walls: BimElement[];
  contourAspect: number;
  darkPixelCount: number;
  detectedSegmentsCount: number;
} {
  const {
    imgData,
    width: sw,
    height: sh,
    naturalWidth,
    naturalHeight,
    targetLengthM,
    targetWidthM,
    fileName,
    storeyHeightM,
    sourceType,
  } = params;

  const isDark = (x: number, y: number): boolean => {
    const idx = (y * sw + x) * 4;
    if (idx + 2 >= imgData.length) return false;
    const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
    const alpha = idx + 3 < imgData.length ? imgData[idx + 3] : 255;
    return alpha > 80 && lum < 145;
  };

  let minPx = sw, maxPx = 0, minPy = sh, maxPy = 0, darkPixelCount = 0;
  for (let y = 2; y < sh - 2; y++) {
    for (let x = 2; x < sw - 2; x++) {
      if (isDark(x, y)) {
        darkPixelCount++;
        if (x < minPx) minPx = x;
        if (x > maxPx) maxPx = x;
        if (y < minPy) minPy = y;
        if (y > maxPy) maxPy = y;
      }
    }
  }

  const defaultAspect = Math.max(0.5, Math.min(2.4, naturalWidth / Math.max(1, naturalHeight)));
  if (darkPixelCount < 25 || maxPx <= minPx + 8 || maxPy <= minPy + 8) {
    return { walls: [], contourAspect: defaultAspect, darkPixelCount, detectedSegmentsCount: 0 };
  }

  const bboxW = maxPx - minPx;
  const bboxH = maxPy - minPy;
  const contourAspect = Math.max(
    0.5,
    Math.min(2.4, ((bboxW / sw) * (naturalWidth / Math.max(1, naturalHeight))) / (bboxH / sh))
  );

  interface RawSeg {
    orient: 'H' | 'V';
    fixed: number; // y for H, x for V
    start: number;
    end: number;
  }
  const rawHoriz: RawSeg[] = [];
  const rawVert: RawSeg[] = [];
  const minRunH = Math.max(8, Math.round(bboxW * 0.14));
  const minRunV = Math.max(8, Math.round(bboxH * 0.14));

  for (let y = minPy; y <= maxPy; y++) {
    let runStart = -1;
    let gap = 0;
    for (let x = minPx; x <= maxPx + 1; x++) {
      const dark = x <= maxPx && isDark(x, y);
      if (dark) {
        if (runStart < 0) runStart = x;
        gap = 0;
      } else if (runStart >= 0) {
        gap++;
        if (gap > 2 || x > maxPx) {
          const runEnd = x - gap;
          if (runEnd - runStart >= minRunH) {
            rawHoriz.push({ orient: 'H', fixed: y, start: runStart, end: runEnd });
          }
          runStart = -1;
          gap = 0;
        }
      }
    }
  }

  for (let x = minPx; x <= maxPx; x++) {
    let runStart = -1;
    let gap = 0;
    for (let y = minPy; y <= maxPy + 1; y++) {
      const dark = y <= maxPy && isDark(x, y);
      if (dark) {
        if (runStart < 0) runStart = y;
        gap = 0;
      } else if (runStart >= 0) {
        gap++;
        if (gap > 2 || y > maxPy) {
          const runEnd = y - gap;
          if (runEnd - runStart >= minRunV) {
            rawVert.push({ orient: 'V', fixed: x, start: runStart, end: runEnd });
          }
          runStart = -1;
          gap = 0;
        }
      }
    }
  }

  const clusterSegs = (segs: RawSeg[]): RawSeg[] => {
    const sorted = [...segs].sort((a, b) => a.fixed - b.fixed || a.start - b.start);
    const merged: RawSeg[] = [];
    for (const s of sorted) {
      const match = merged.find(
        (m) =>
          Math.abs(m.fixed - s.fixed) <= 4 &&
          Math.min(m.end, s.end) - Math.max(m.start, s.start) >= 0.4 * Math.min(m.end - m.start, s.end - s.start)
      );
      if (match) {
        match.fixed = Math.round((match.fixed + s.fixed) / 2);
        match.start = Math.min(match.start, s.start);
        match.end = Math.max(match.end, s.end);
      } else {
        merged.push({ ...s });
      }
    }
    return merged;
  };

  const clustered = [...clusterSegs(rawHoriz), ...clusterSegs(rawVert)]
    .sort((a, b) => (b.end - b.start) - (a.end - a.start))
    .slice(0, 32);

  const wallH = Number(Math.max(2.4, storeyHeightM - 0.2).toFixed(2));
  const walls: BimElement[] = clustered.map((seg, idx) => {
    const isH = seg.orient === 'H';
    const nx1 = ((isH ? seg.start : seg.fixed) - minPx) / Math.max(1, bboxW) - 0.5;
    const nx2 = ((isH ? seg.end : seg.fixed) - minPx) / Math.max(1, bboxW) - 0.5;
    const nz1 = ((isH ? seg.fixed : seg.start) - minPy) / Math.max(1, bboxH) - 0.5;
    const nz2 = ((isH ? seg.fixed : seg.end) - minPy) / Math.max(1, bboxH) - 0.5;

    const lenM = isH
      ? Number(Math.max(0.6, (nx2 - nx1) * targetLengthM).toFixed(2))
      : Number(Math.max(0.6, (nz2 - nz1) * targetWidthM).toFixed(2));
    const cx = Number((((nx1 + nx2) / 2) * targetLengthM).toFixed(2));
    const cz = Number((((nz1 + nz2) / 2) * targetWidthM).toFixed(2));
    const dims = isH
      ? { length: lenM, width: 0.2, height: wallH }
      : { length: 0.2, width: lenM, height: wallH };
    const area = Number((lenM * wallH).toFixed(2));

    return {
      id: `CV-WALL-${idx + 1}`,
      name: `جدار مرصود بصرياً CV-${idx + 1}`,
      nameEn: `CV Detected Wall #${idx + 1}`,
      category: 'wall',
      discipline: 'architectural',
      level: 'ground',
      levelElevation: 0,
      gridRef: isH ? `H-Z=${cz}m` : `V-X=${cx}m`,
      dimensions: dims,
      position: { x: cx, y: Number((wallH / 2).toFixed(3)), z: cz },
      volume: Number((lenM * 0.2 * wallH).toFixed(3)),
      surfaceArea: area,
      grossSurfaceArea: area,
      material: 'جدار مرصود من خطوط المسقط (يلزم تأكيد المقياس والسمك)',
      complianceCode: 'CV Raster Detection (Unconfirmed)',
      status: 'needs_review',
      sourceType,
      confidence: 'unconfirmed',
      provenance: 'cv_raster_detected',
      completenessPct: 45,
      boqConfirmed: false,
      drawingRef: fileName,
      properties: {
        Extraction: 'CV Orthogonal Dark-Pixel Run',
        LengthRatio: `${lenM}m (Scaled to ${targetLengthM}x${targetWidthM}m)`,
      },
    };
  });

  return {
    walls,
    contourAspect,
    darkPixelCount,
    detectedSegmentsCount: clustered.length,
  };
}

function buildHonestCvOrEmptyModel(params: {
  fileName: string;
  sourceType: BimSourceType;
  walls: BimElement[];
  lengthM: number;
  widthM: number;
  floorCount: number;
  storeyHeightM: number;
  typology: BuildingTypology;
  hasReliableScale: boolean;
  scaleLabel: string;
  calibrationReason: string;
  imagePreviewDataUrl?: string;
  imageAspectRatio?: number;
  extractedNotes: string[];
}): { elements: BimElement[]; report: DrawingAnalysisReport } {
  const counts = buildReportCounts(params.walls);
  const provenanceBreakdown = buildProvenanceBreakdown(params.walls);
  const modelVerificationStatus: ModelVerificationBadge =
    params.walls.length === 0
      ? 'EXTRACTION FAILED'
      : classifyModelVerificationStatus(params.walls, {
          hasReliableScale: params.hasReliableScale,
          requiresUserCalibration: !params.hasReliableScale,
        });

  const roofElev = Number((params.floorCount * params.storeyHeightM).toFixed(2));
  const report: DrawingAnalysisReport = {
    drawingTitle:
      params.walls.length > 0
        ? `${params.fileName} (جدران مرصودة بصرياً CV — بانتظار المعايرة)`
        : `${params.fileName} (تعذر استخراج هندسة موثوقة)`,
    drawingSheetCode: params.sourceType.toUpperCase(),
    sourceFile: params.fileName,
    analyzedAt: new Date().toLocaleDateString('ar-AE', { year: 'numeric', month: 'long', day: 'numeric' }),
    sourceType: params.sourceType,
    modelVerificationStatus,
    buildingTypology: params.typology,
    storeysCount: params.floorCount,
    calibration: {
      hasReliableScale: params.hasReliableScale,
      scaleLabel: params.scaleLabel,
      metersPerUnit: 1,
      targetLengthM: params.lengthM,
      targetWidthM: params.widthM,
      floorCount: params.floorCount,
      storeyHeightM: params.storeyHeightM,
      requiresUserCalibration: true,
      calibrationReason: params.calibrationReason,
      imagePreviewDataUrl: params.imagePreviewDataUrl,
      imageAspectRatio: params.imageAspectRatio,
    },
    extractionNotes: params.extractedNotes,
    overallDimensions: {
      length: params.lengthM,
      width: params.widthM,
      totalHeight: roofElev,
      aboveGroundHeight: roofElev,
      foundationDepth: 0,
    },
    grids: {
      xAxes: [
        { tag: '1', spacing: 0, coord: Number((-params.lengthM / 2).toFixed(2)) },
        { tag: '2', spacing: params.lengthM, coord: Number((params.lengthM / 2).toFixed(2)) },
      ],
      zAxes: [
        { tag: 'A', spacing: 0, coord: Number((-params.widthM / 2).toFixed(2)) },
        { tag: 'B', spacing: params.widthM, coord: Number((params.widthM / 2).toFixed(2)) },
      ],
    },
    levels: [
      { id: 'ground', name: 'الدور الأرضي (مرجعي فقط)', nameEn: 'Ground Level (Reference)', elevation: 0, storeyHeight: params.storeyHeightM },
    ],
    schedules: { columns: [], foundations: [], tieBeams: [], beams: [], slabs: [] },
    complianceScore: counts.realVerificationRatio,
    ...counts,
    provenanceBreakdown,
    issues: [
      {
        id: params.walls.length === 0 ? 'EXT-FAIL-01' : 'CAL-CV-01',
        type: params.walls.length === 0 ? 'missing' : 'dimension',
        title: params.walls.length === 0 ? 'لم يتم رصد هندسة متجهة أو بصرية صالحة' : 'المقياس والأعمدة والأساسات غير متوفرة في المصدر الصوري',
        description: params.calibrationReason,
        severity: 'high',
      },
    ],
    clarificationsNeeded: params.extractedNotes,
  };

  return { elements: params.walls, report };
}

/**
 * Inspects a PDF File in browser (via pdfjs-dist) with real Page 1 offscreen canvas rendering + CV detection,
 * distinguishes Vector PDF vs Scanned Image PDF, NEVER invents 66 synthetic structural elements on unparsed scans.
 */
export async function parsePdfToBimModel(file: File): Promise<{
  isVectorPdf: boolean;
  vectorOpsCount: number;
  imageOpsCount: number;
  extractedTexts: string[];
  elements: BimElement[];
  report: DrawingAnalysisReport;
}> {
  let vectorOpsCount = 0;
  let imageOpsCount = 0;
  let extractedTexts: string[] = [];
  let pageWidthPt = 842; // A3/A4 default landscape pt
  let pageHeightPt = 595;
  const vectorRects: Array<{ x: number; y: number; w: number; h: number }> = [];
  let renderedPreviewUrl: string | undefined;
  let renderedCvResult: ReturnType<typeof detectOrthogonalWallsFromPixelBuffer> | null = null;

  try {
    const buffer = await file.arrayBuffer();
    if (typeof window !== 'undefined') {
      const pdfjsLib = await ensurePdfWorker();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
      const pdfDoc = await loadingTask.promise;
      const pagesToScan = Math.min(pdfDoc.numPages, 3);

      for (let p = 1; p <= pagesToScan; p++) {
        const page = await pdfDoc.getPage(p);
        const vp = page.getViewport({ scale: 1.0 });
        if (p === 1) {
          pageWidthPt = vp.width;
          pageHeightPt = vp.height;
        }
        const textContent = await page.getTextContent();
        for (const item of textContent.items as Array<{ str?: string }>) {
          if (item.str && item.str.trim()) {
            extractedTexts.push(item.str.trim());
          }
        }

        const opList = await page.getOperatorList();
        const OPS = pdfjsLib.OPS;
        for (let i = 0; i < opList.fnArray.length; i++) {
          const fn = opList.fnArray[i];
          if (
            fn === OPS.moveTo ||
            fn === OPS.lineTo ||
            fn === OPS.curveTo ||
            fn === OPS.rectangle ||
            fn === OPS.stroke ||
            fn === OPS.fill ||
            fn === OPS.constructPath
          ) {
            vectorOpsCount++;
            if (fn === OPS.rectangle && Array.isArray(opList.argsArray[i]) && opList.argsArray[i].length >= 4) {
              const [rx, ry, rw, rh] = opList.argsArray[i] as number[];
              if (Math.abs(rw) > 8 && Math.abs(rh) > 8 && Math.abs(rw) < pageWidthPt * 0.92) {
                vectorRects.push({ x: rx, y: ry, w: Math.abs(rw), h: Math.abs(rh) });
              }
            }
          } else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
            imageOpsCount++;
          }
        }

        // Real offscreen canvas Page 1 Rendering for Computer Vision inspection
        if (p === 1 && typeof document !== 'undefined') {
          try {
            const targetW = Math.min(480, Math.max(240, Math.round(vp.width)));
            const renderScale = targetW / Math.max(1, vp.width);
            const renderVp = page.getViewport({ scale: renderScale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(renderVp.width));
            canvas.height = Math.max(1, Math.round(renderVp.height));
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvasContext: ctx, viewport: renderVp, canvas } as any).promise;
              renderedPreviewUrl = canvas.toDataURL('image/png');
              const pixelData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
              const hintsPre = detectStoreysAndHeightFromTexts(extractedTexts);
              const approxAspect = Math.max(0.5, Math.min(2.2, pageWidthPt / Math.max(1, pageHeightPt)));
              const preW = 12.0;
              const preL = Number((preW * approxAspect).toFixed(2));
              renderedCvResult = detectOrthogonalWallsFromPixelBuffer({
                imgData: pixelData,
                width: canvas.width,
                height: canvas.height,
                naturalWidth: canvas.width,
                naturalHeight: canvas.height,
                targetLengthM: preL,
                targetWidthM: preW,
                fileName: file.name,
                storeyHeightM: hintsPre.floorHeightM ?? 3.4,
                sourceType: 'raster_image',
              });
            }
          } catch (renderErr) {
            console.warn('PDF page 1 canvas CV render skipped:', renderErr);
          }
        }
      }
      await pdfDoc.cleanup();
      await loadingTask.destroy();
    } else {
      // Pure Node fallback check on ASCII PDF bytes
      const ascii = new TextDecoder('latin1').decode(new Uint8Array(buffer));
      const textParens = ascii.match(/\(([^()]{2,80})\)\s*Tj/g) || [];
      extractedTexts = textParens.map((t) => t.replace(/^\(|\)\s*Tj$/g, '').trim());
      vectorOpsCount = (ascii.match(/\s(?:re|l|m|S|f)\s/g) || []).length;
      imageOpsCount = (ascii.match(/\/Image\b/g) || []).length;
    }
  } catch (err) {
    console.warn('PDF inspection error:', err);
  }

  const isVectorPdf = vectorOpsCount >= 25 && vectorOpsCount > imageOpsCount * 2;
  const hints = detectStoreysAndHeightFromTexts(extractedTexts);

  const ptToPaperM = 0.000352778;
  let hasReliableScale = false;
  let scaleLabel = 'غير محدد (يلزم المعايرة)';
  let lengthM = 16.0;
  let widthM = 12.0;

  if (hints.scaleRatio) {
    hasReliableScale = true;
    scaleLabel = `1:${hints.scaleRatio}`;
    const factorM = ptToPaperM * hints.scaleRatio;
    if (vectorRects.length >= 2) {
      let minRx = Infinity, maxRx = -Infinity, minRy = Infinity, maxRy = -Infinity;
      for (const r of vectorRects) {
        minRx = Math.min(minRx, r.x);
        maxRx = Math.max(maxRx, r.x + r.w);
        minRy = Math.min(minRy, r.y);
        maxRy = Math.max(maxRy, r.y + r.h);
      }
      lengthM = Math.max(4, Math.min(80, Number(((maxRx - minRx) * factorM).toFixed(2))));
      widthM = Math.max(4, Math.min(80, Number(((maxRy - minRy) * factorM).toFixed(2))));
    } else {
      lengthM = Number((pageWidthPt * 0.62 * factorM).toFixed(2));
      widthM = Number((pageHeightPt * 0.62 * factorM).toFixed(2));
    }
  } else if (hints.explicitDims.length >= 2) {
    const sorted = [...hints.explicitDims].sort((a, b) => b - a);
    lengthM = sorted[0];
    widthM = sorted[1];
    hasReliableScale = true;
    scaleLabel = 'مستخرج من أبعاد النص الصريحة';
  } else {
    const aspect = renderedCvResult?.contourAspect ?? Math.max(0.5, Math.min(2.2, pageWidthPt / Math.max(1, pageHeightPt)));
    lengthM = Number((12.0 * aspect).toFixed(2));
    widthM = 12.0;
    hasReliableScale = false;
  }

  const floorCount = hints.floorCount ?? 1;
  const storeyHeightM = hints.floorHeightM ?? 3.4;
  const typology = hints.typology || (floorCount === 1 ? 'villa_1f' : floorCount === 2 ? 'villa_2f' : 'residential_building');

  // SCANNED / RASTER PDF: Never invent 66 synthetic structural elements!
  if (!isVectorPdf) {
    const cvWalls = renderedCvResult?.walls || [];
    if (cvWalls.length >= 2) {
      const builtCv = buildHonestCvOrEmptyModel({
        fileName: file.name,
        sourceType: 'raster_image',
        walls: cvWalls,
        lengthM,
        widthM,
        floorCount,
        storeyHeightM,
        typology,
        hasReliableScale: false,
        scaleLabel,
        imagePreviewDataUrl: renderedPreviewUrl,
        imageAspectRatio: renderedCvResult?.contourAspect,
        calibrationReason: `ملف PDF صوري (${vectorOpsCount} مسار متجه / ${imageOpsCount} صورة). تم استخراج ${cvWalls.length} جدار فقط عبر الرؤية الحاسوبية (CV) بعد تصيير الصفحة، دون اختلاق أعمدة أو قواعد غير موجودة.`,
        extractedNotes: [
          `نوع PDF: Scanned/Raster (${vectorOpsCount} مسار متجه / ${imageOpsCount} صورة).`,
          `الرؤية الحاسوبية CV: تم رصد ${cvWalls.length} جدار متعامد من ${renderedCvResult?.darkPixelCount || 0} بكسل داكن — كافة الأعمدة/الأساسات مستبعدة لعدم ثبوتها في المصدر.`,
          ...(extractedTexts.length > 0 ? [`نصوص مستخرجة (${extractedTexts.length}): ${extractedTexts.slice(0, 6).join(' | ')}`] : ['لا توجد نصوص أبعاد صريحة.']),
        ],
      });
      return {
        isVectorPdf: false,
        vectorOpsCount,
        imageOpsCount,
        extractedTexts: extractedTexts.slice(0, 30),
        ...builtCv,
      };
    }

    // 0 vector paths AND 0 CV wall lines -> Honest EXTRACTION FAILED with 0 fabricated elements!
    const failedModel = buildHonestCvOrEmptyModel({
      fileName: file.name,
      sourceType: 'raster_image',
      walls: [],
      lengthM,
      widthM,
      floorCount,
      storeyHeightM,
      typology,
      hasReliableScale: false,
      scaleLabel: 'غير قابل للاستخراج الآلي',
      imagePreviewDataUrl: renderedPreviewUrl,
      imageAspectRatio: renderedCvResult?.contourAspect,
      calibrationReason: `تعذر استخراج هندسة موثوقة: سجل الملف ${vectorOpsCount} مسار متجه، و${imageOpsCount} صورة مضمنة، و0 جدار متعامد من تصيير CV — تم رفض اختلاق 66 عنصراً إنشائياً وهمياً.`,
      extractedNotes: [
        `تم تصيير الصفحة الأولى وفحصها: ${vectorOpsCount} مسار متجه، ${imageOpsCount} صورة، ${renderedCvResult?.darkPixelCount || 0} بكسل داكن، 0 جدار CV صالح.`,
        'القرار الهندسي: EXTRACTION FAILED — يلزم رفع مخطط DXF/IFC أو معايرة المقياس يدوياً مع مراجعة المهندس.',
      ],
    });
    return {
      isVectorPdf: false,
      vectorOpsCount,
      imageOpsCount,
      extractedTexts: extractedTexts.slice(0, 30),
      ...failedModel,
    };
  }

  // VECTOR PDF: Build ONLY scaled vector rectangles / perimeter walls (never unverified slabs/columns if missing)
  const vectorWalls: BimElement[] = [];
  const wallH = Number((storeyHeightM - 0.2).toFixed(2));
  if (vectorRects.length >= 2) {
    let minRx = Infinity, maxRx = -Infinity, minRy = Infinity, maxRy = -Infinity;
    for (const r of vectorRects) {
      minRx = Math.min(minRx, r.x);
      maxRx = Math.max(maxRx, r.x + r.w);
      minRy = Math.min(minRy, r.y);
      maxRy = Math.max(maxRy, r.y + r.h);
    }
    const spanPxW = Math.max(1, maxRx - minRx);
    const spanPxH = Math.max(1, maxRy - minRy);
    vectorRects.slice(0, 36).forEach((r, idx) => {
      const rl = Number(Math.max(0.4, (r.w / spanPxW) * lengthM).toFixed(2));
      const rw = Number(Math.max(0.2, (r.h / spanPxH) * widthM).toFixed(2));
      const cx = Number((((r.x + r.w / 2 - minRx) / spanPxW - 0.5) * lengthM).toFixed(2));
      const cz = Number((((r.y + r.h / 2 - minRy) / spanPxH - 0.5) * widthM).toFixed(2));
      const area = Number((Math.max(rl, rw) * wallH).toFixed(2));
      vectorWalls.push({
        id: `PDF-VEC-${idx + 1}`,
        name: `عنصر متجه PDF #${idx + 1}`,
        nameEn: `Vector PDF Entity #${idx + 1}`,
        category: 'wall',
        discipline: 'architectural',
        level: 'ground',
        levelElevation: 0,
        gridRef: `VEC-${idx + 1}`,
        dimensions: { length: rl, width: rw, height: wallH },
        position: { x: cx, y: Number((wallH / 2).toFixed(3)), z: cz },
        volume: Number((rl * rw * wallH).toFixed(3)),
        surfaceArea: area,
        grossSurfaceArea: area,
        material: 'جدار/عنصر مستخرج من مسارات Vector PDF (الارتفاع تقديري)',
        complianceCode: 'Vector PDF Extraction',
        status: hasReliableScale ? 'estimated' : 'needs_review',
        sourceType: 'vector_pdf',
        confidence: hasReliableScale ? 'inferred' : 'unconfirmed',
        provenance: 'source_geometry',
        completenessPct: hasReliableScale ? 70 : 40,
        boqConfirmed: false,
        drawingRef: file.name,
        properties: { VectorRect: `${r.w.toFixed(1)}×${r.h.toFixed(1)} pt`, Scale: scaleLabel },
      });
    });
  }

  const finalVecElements =
    vectorWalls.length > 0 ? vectorWalls : renderedCvResult?.walls || [];
  const counts = buildReportCounts(finalVecElements);
  const provenanceBreakdown = buildProvenanceBreakdown(finalVecElements);
  const modelVerificationStatus: ModelVerificationBadge = classifyModelVerificationStatus(finalVecElements, {
    hasReliableScale,
    requiresUserCalibration: !hasReliableScale,
  });

  const vecReport: DrawingAnalysisReport = {
    drawingTitle: `${file.name} (Vector PDF)`,
    drawingSheetCode: 'VECTOR_PDF',
    sourceFile: file.name,
    analyzedAt: new Date().toLocaleDateString('ar-AE', { year: 'numeric', month: 'long', day: 'numeric' }),
    sourceType: 'vector_pdf',
    modelVerificationStatus,
    buildingTypology: typology,
    storeysCount: floorCount,
    calibration: {
      hasReliableScale,
      scaleLabel,
      metersPerUnit: 1,
      targetLengthM: lengthM,
      targetWidthM: widthM,
      floorCount,
      storeyHeightM,
      requiresUserCalibration: !hasReliableScale,
      calibrationReason: hasReliableScale ? undefined : 'ملف PDF متجهي بدون مقياس رسم صريح — يلزم تأكيد المقياس.',
      imagePreviewDataUrl: renderedPreviewUrl,
      imageAspectRatio: renderedCvResult?.contourAspect,
    },
    extractionNotes: [
      `Vector PDF: تم استخراج ${finalVecElements.length} عنصر هندسي حقيقي من ${vectorOpsCount} مسار متجه.`,
      ...(extractedTexts.length > 0 ? [`نصوص مستخرجة (${extractedTexts.length}): ${extractedTexts.slice(0, 6).join(' | ')}`] : []),
    ],
    overallDimensions: {
      length: lengthM,
      width: widthM,
      totalHeight: Number((floorCount * storeyHeightM).toFixed(2)),
      aboveGroundHeight: Number((floorCount * storeyHeightM).toFixed(2)),
      foundationDepth: 0,
    },
    grids: {
      xAxes: [
        { tag: '1', spacing: 0, coord: Number((-lengthM / 2).toFixed(2)) },
        { tag: '2', spacing: lengthM, coord: Number((lengthM / 2).toFixed(2)) },
      ],
      zAxes: [
        { tag: 'A', spacing: 0, coord: Number((-widthM / 2).toFixed(2)) },
        { tag: 'B', spacing: widthM, coord: Number((widthM / 2).toFixed(2)) },
      ],
    },
    levels: [
      { id: 'ground', name: 'الدور الأرضي', nameEn: 'Ground Floor', elevation: 0, storeyHeight: storeyHeightM },
    ],
    schedules: { columns: [], foundations: [], tieBeams: [], beams: [], slabs: [] },
    complianceScore: counts.realVerificationRatio,
    ...counts,
    provenanceBreakdown,
    issues: [],
    clarificationsNeeded: [],
  };

  return {
    isVectorPdf: true,
    vectorOpsCount,
    imageOpsCount,
    extractedTexts: extractedTexts.slice(0, 30),
    elements: finalVecElements,
    report: vecReport,
  };
}

/**
 * Inspects Raster Image (PNG/JPG) via Canvas Computer Vision dark-pixel wall detector,
 * strictly returning CALIBRATION REQUIRED + ONLY CV-detected walls (ZERO fabricated footings/columns).
 */
export async function parseRasterImageToBimModel(file: File): Promise<{
  elements: BimElement[];
  report: DrawingAnalysisReport;
}> {
  let aspectRatio = 1.35;
  let pixelW = 1200;
  let pixelH = 900;
  let previewDataUrl: string | undefined;
  let cvResult: ReturnType<typeof detectOrthogonalWallsFromPixelBuffer> | null = null;

  const hints = detectStoreysAndHeightFromTexts([file.name]);
  const floorCount = hints.floorCount ?? 1;
  const storeyHeightM = hints.floorHeightM ?? 3.4;

  if (typeof window !== 'undefined' && typeof Image !== 'undefined' && file.size > 20) {
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('FileReader failed'));
        reader.readAsDataURL(file);
      });
      previewDataUrl = dataUrl;

      const imgDims = await new Promise<{
        w: number;
        h: number;
        contourAspect: number;
        cv: ReturnType<typeof detectOrthogonalWallsFromPixelBuffer> | null;
      }>((resolve) => {
        const img = new window.Image();
        img.onload = () => {
          const w = img.naturalWidth || 1200;
          const h = img.naturalHeight || 900;
          let contourAspect = Math.max(0.5, Math.min(2.4, w / Math.max(1, h)));
          let cv: ReturnType<typeof detectOrthogonalWallsFromPixelBuffer> | null = null;
          try {
            const canvas = document.createElement('canvas');
            const scale = Math.min(1, 360 / Math.max(w, h));
            const sw = Math.max(24, Math.round(w * scale));
            const sh = Math.max(24, Math.round(h * scale));
            canvas.width = sw;
            canvas.height = sh;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, sw, sh);
              const imgData = ctx.getImageData(0, 0, sw, sh).data;
              const provisionalW = 12.0;
              const provisionalL = Number((provisionalW * contourAspect).toFixed(2));
              cv = detectOrthogonalWallsFromPixelBuffer({
                imgData,
                width: sw,
                height: sh,
                naturalWidth: w,
                naturalHeight: h,
                targetLengthM: provisionalL,
                targetWidthM: provisionalW,
                fileName: file.name,
                storeyHeightM,
                sourceType: 'raster_image',
              });
              contourAspect = cv.contourAspect;
            }
          } catch {
            // Canvas taint / headless fallback
          }
          resolve({ w, h, contourAspect, cv });
        };
        img.onerror = () => resolve({ w: 1200, h: 900, contourAspect: 1.33, cv: null });
        img.src = dataUrl;
      });

      pixelW = imgDims.w;
      pixelH = imgDims.h;
      aspectRatio = imgDims.contourAspect;
      cvResult = imgDims.cv;
    } catch {
      // fallback
    }
  }

  const widthM = 12.0;
  const lengthM = Number((widthM * aspectRatio).toFixed(2));
  const typology = hints.typology || (floorCount === 1 ? 'villa_1f' : 'villa_2f');

  // If browser CV detected orthogonal walls, emit ONLY those CV walls (zero fake footings/columns!)
  if (cvResult && cvResult.walls.length >= 2) {
    return buildHonestCvOrEmptyModel({
      fileName: file.name,
      sourceType: 'raster_image',
      walls: cvResult.walls,
      lengthM,
      widthM,
      floorCount,
      storeyHeightM,
      typology,
      hasReliableScale: false,
      scaleLabel: 'يتطلب معايرة يدوية (Raster Image + CV)',
      imagePreviewDataUrl: previewDataUrl,
      imageAspectRatio: aspectRatio,
      calibrationReason: `صورة المخطط (${pixelW}×${pixelH} px) لا تحتوي على مقياس متري — تم استخراج ${cvResult.walls.length} جدار بالرؤية الحاسوبية فقط بدون اختلاق أعمدة أو قواعد.`,
      extractedNotes: [
        `تم رصد ${cvResult.walls.length} جدار متعامد via CV من الصورة (${pixelW} × ${pixelH} px، نسبة ${aspectRatio.toFixed(2)}:1).`,
        'حالة الاعتماد: CALIBRATION REQUIRED — جميع العناصر مرصودة بصرياً وتنتظر المعايرة واعتماد المهندس قبل BOQ.',
      ],
    });
  }

  // Headless / minimal uncalibrated raster proxy: emit 4 unconfirmed perimeter wall segments ONLY (zero fake structural footings/columns!)
  const wallH = Number((storeyHeightM - 0.2).toFixed(2));
  const proxyWalls: BimElement[] = [
    { id: 'RASTER-BOUND-S', name: 'حد خارجي مرصود (جنوب)', nameEn: 'Boundary Proxy South', length: lengthM, width: 0.2, x: 0, z: widthM / 2 },
    { id: 'RASTER-BOUND-N', name: 'حد خارجي مرصود (شمال)', nameEn: 'Boundary Proxy North', length: lengthM, width: 0.2, x: 0, z: -widthM / 2 },
    { id: 'RASTER-BOUND-W', name: 'حد خارجي مرصود (غرب)', nameEn: 'Boundary Proxy West', length: 0.2, width: widthM, x: -lengthM / 2, z: 0 },
    { id: 'RASTER-BOUND-E', name: 'حد خارجي مرصود (شرق)', nameEn: 'Boundary Proxy East', length: 0.2, width: widthM, x: lengthM / 2, z: 0 },
  ].map((w) => ({
    id: w.id,
    name: w.name,
    nameEn: w.nameEn,
    category: 'wall' as const,
    discipline: 'architectural' as const,
    level: 'ground',
    levelElevation: 0,
    gridRef: w.id,
    dimensions: { length: w.length, width: w.width, height: wallH },
    position: { x: Number(w.x.toFixed(2)), y: Number((wallH / 2).toFixed(3)), z: Number(w.z.toFixed(2)) },
    volume: Number((w.length * w.width * wallH).toFixed(3)),
    surfaceArea: Number((Math.max(w.length, w.width) * wallH).toFixed(2)),
    grossSurfaceArea: Number((Math.max(w.length, w.width) * wallH).toFixed(2)),
    material: 'إطار مرجعي لصورة غير معايرة (غير مؤكد)',
    complianceCode: 'Uncalibrated Raster Boundary',
    status: 'needs_review' as const,
    sourceType: 'raster_image' as const,
    confidence: 'unconfirmed' as const,
    provenance: 'calibrated_envelope' as const,
    completenessPct: 25,
    boqConfirmed: false,
    drawingRef: file.name,
    properties: { Extraction: 'Unscaled Boundary Proxy (0 Structural Columns/Footings Invented)' },
  }));

  return buildHonestCvOrEmptyModel({
    fileName: file.name,
    sourceType: 'raster_image',
    walls: proxyWalls,
    lengthM,
    widthM,
    floorCount,
    storeyHeightM,
    typology,
    hasReliableScale: false,
    scaleLabel: 'يتطلب معايرة يدوية (Raster Image)',
    imagePreviewDataUrl: previewDataUrl,
    imageAspectRatio: aspectRatio,
    calibrationReason: `صورة المخطط (${pixelW}×${pixelH} px) لا تحتوي على مقياس متري مضمن — يلزم إدخال الطول والعرض الحقيقي وعدد الطوابق للمعايرة.`,
    extractedNotes: [
      `تم قراءة أبعاد الصورة الهندسية: ${pixelW} × ${pixelH} بكسل (نسبة تناسب الكتلة ${aspectRatio.toFixed(2)}:1).`,
      'حالة الاعتماد: CALIBRATION REQUIRED — لم يتم اختلاق أعمدة أو قواعد قبل المعايرة ومراجعة المهندس.',
    ],
  });
}

/**
 * Honest Binary DWG Handler: Scans ASCII header/layers, never invents fake 4-storey template.
 */
export async function parseDwgHonestModel(file: File): Promise<{
  elements: BimElement[];
  report: DrawingAnalysisReport;
}> {
  let dwgVersion = 'Binary DWG';
  const asciiLayers: string[] = [];
  let isValidDwg = false;

  try {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf.slice(0, Math.min(buf.byteLength, 200_000)));
    const head = new TextDecoder('latin1').decode(bytes.slice(0, 12));
    if (head.startsWith('AC10')) {
      isValidDwg = true;
      dwgVersion = `AutoCAD ${head.slice(0, 6)}`;
    }
    const textChunk = new TextDecoder('latin1').decode(bytes);
    const matches = textChunk.match(/\b(?:A-WALL|S-COLS|S-BEAM|S-SLAB|WALL|GRID|FLOOR|VILLA|ROOF)[A-Z0-9_-]{0,20}/gi) || [];
    for (const m of matches) {
      if (!asciiLayers.includes(m) && asciiLayers.length < 15) asciiLayers.push(m);
    }
  } catch {
    // ignore
  }

  const hints = detectStoreysAndHeightFromTexts([file.name, ...asciiLayers]);
  const floorCount = hints.floorCount ?? 1;
  const built = buildCalibratedEnvelopeModel({
    fileName: file.name,
    sourceType: 'dwg',
    lengthM: 16.0,
    widthM: 12.0,
    floorCount,
    storeyHeightM: hints.floorHeightM ?? 3.4,
    typology: hints.typology || (floorCount === 1 ? 'villa_1f' : 'villa_2f'),
    hasReliableScale: false,
    scaleLabel: `${dwgVersion} — Requires DXF/IFC or Calibration`,
    verifiedStatus: 'needs_review',
    calibrationReason: isValidDwg
      ? `تم التعرف على ملف ثنائي (${dwgVersion}). لاستخراج إحداثيات CAD الكاملة يرجى التصدير بصيغة DXF/IFC أو إدخال الأبعاد وعدد الأدوار عبر المعايرة المباشرة.`
      : 'ملف DWG ثنائي مشفر ولا يمكن استخراج خطوطه مباشرة في المتصفح — يرجى معايرة الأبعاد والطوابق أو التحويل إلى DXF/IFC.',
    extractedNotes: [
      `التوقيع المكتشف: ${dwgVersion}`,
      asciiLayers.length > 0 ? `طبقات نصية مرصودة: ${asciiLayers.join(', ')}` : 'لم يتم رصد طبقات نصية مقروءة داخل الثنائي.',
    ],
  });

  built.report.modelVerificationStatus = 'HUMAN REVIEW REQUIRED';
  return built;
}
