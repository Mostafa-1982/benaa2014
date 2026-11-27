import { GisPlotData, GisReliabilityStatus } from '../types';

/**
 * -------------------------------------------------------------------------
 * AL BUNYAN — GIS & SURVEY GEOMETRIC ENGINE (WGS84 <-> EPSG:32640 UTM 40N)
 * Real geodetic Transverse Mercator projection + Shoelace polygon solver.
 * Zero fabricated default coordinates or static hardcoded plot rectangles.
 * -------------------------------------------------------------------------
 */

const WGS84_A = 6378137.0; // Semi-major axis (meters)
const WGS84_F = 1 / 298.257223563;
const WGS84_E2 = 2 * WGS84_F - WGS84_F * WGS84_F;
const WGS84_EP2 = WGS84_E2 / (1 - WGS84_E2);
const UTM_K0 = 0.9996;
const UTM_ZONE40_LON0_DEG = 57.0; // Central meridian for UTM Zone 40N (UAE 54E - 60E)
const SQ_M_TO_SQ_FT = 10.7639104167;

export interface UtmCoordinate {
  easting: number;
  northing: number;
  zone: string;
  epsg: string;
  convergenceDeg: number;
  scaleFactor: number;
}

export interface PolygonMetrics {
  areaSqM: number;
  areaSqFt: number;
  perimeterM: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  spanXM: number;
  spanYM: number;
  centroid: { x: number; y: number };
  edgeLengthsM: number[];
}

export interface SetbackPolygonResult {
  innerPolygon: { x: number; y: number }[];
  fitsWithinPlot: boolean;
  netBuildableAreaSqM: number;
  netBuildableAreaSqFt: number;
  coverageRatioPct: number;
  requiresHumanReview: boolean;
  reviewReasonAr?: string;
  reviewReasonEn?: string;
  polygonType: 'convex' | 'concave' | 'invalid';
  appliedMethod: 'half_plane_exact' | 'edge_normal_offset' | 'rejected_human_review';
}

function dedupeConsecutivePoints(pts: { x: number; y: number }[], eps = 1e-5): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (const p of pts) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    if (out.length === 0 || Math.hypot(p.x - out[out.length - 1].x, p.y - out[out.length - 1].y) > eps) {
      out.push({ x: p.x, y: p.y });
    }
  }
  if (out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= eps) {
    out.pop();
  }
  return out;
}

function signedAreaTwice(pts: { x: number; y: number }[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s;
}

function isConvexSimplePolygon(pts: { x: number; y: number }[], isCCW: boolean): boolean {
  const n = pts.length;
  if (n < 3) return false;
  const sign = isCCW ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const c = pts[(i + 2) % n];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (cross * sign < -1e-6) {
      return false;
    }
  }
  return true;
}

function segmentsIntersectProperOrOverlap(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number },
  d: { x: number; y: number }
): boolean {
  const orient = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);

  const eps = 1e-7;
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);

  if (((o1 > eps && o2 < -eps) || (o1 < -eps && o2 > eps)) && ((o3 > eps && o4 < -eps) || (o3 < -eps && o4 > eps))) {
    return true;
  }

  const onSegment = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) =>
    q.x <= Math.max(p.x, r.x) + eps &&
    q.x >= Math.min(p.x, r.x) - eps &&
    q.y <= Math.max(p.y, r.y) + eps &&
    q.y >= Math.min(p.y, r.y) - eps;

  if (Math.abs(o1) <= eps && onSegment(a, c, b)) return true;
  if (Math.abs(o2) <= eps && onSegment(a, d, b)) return true;
  if (Math.abs(o3) <= eps && onSegment(c, a, d)) return true;
  if (Math.abs(o4) <= eps && onSegment(c, b, d)) return true;
  return false;
}

function hasPolygonSelfIntersection(pts: { x: number; y: number }[]): boolean {
  const n = pts.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent wrap edge
      const c = pts[j];
      const d = pts[(j + 1) % n];
      if (segmentsIntersectProperOrOverlap(a, b, c, d)) {
        return true;
      }
    }
  }
  return false;
}

function isPointInsideOrOnPolygon(pt: { x: number; y: number }, poly: { x: number; y: number }[], tol = 1e-4): boolean {
  const n = poly.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 > 0) {
      const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / len2));
      const px = a.x + t * dx;
      const py = a.y + t * dy;
      if (Math.hypot(pt.x - px, pt.y - py) <= tol) {
        return true;
      }
    }
  }

  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function clipPolygonByHalfPlane(
  poly: { x: number; y: number }[],
  origin: { x: number; y: number },
  inwardNormal: { x: number; y: number }
): { x: number; y: number }[] {
  if (poly.length === 0) return [];
  const signedDist = (p: { x: number; y: number }) =>
    (p.x - origin.x) * inwardNormal.x + (p.y - origin.y) * inwardNormal.y;

  const eps = -1e-7;
  const output: { x: number; y: number }[] = [];
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const prev = poly[(i - 1 + poly.length) % poly.length];
    const dc = signedDist(curr);
    const dp = signedDist(prev);
    const currIn = dc >= eps;
    const prevIn = dp >= eps;

    if (currIn !== prevIn) {
      const denom = dp - dc;
      const t = Math.abs(denom) > 1e-12 ? dp / denom : 0.5;
      output.push({
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y),
      });
    }
    if (currIn) {
      output.push(curr);
    }
  }
  return dedupeConsecutivePoints(output, 1e-6);
}

/**
 * Forward projection: WGS84 (latitude, longitude in decimal degrees) -> UTM Zone 40N (EPSG:32640)
 */
export function wgs84ToUtm40N(latitude: number, longitude: number): UtmCoordinate | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude === 0 && longitude === 0) return null;
  if (latitude < -80 || latitude > 84 || longitude < -180 || longitude > 180) return null;

  const latRad = (latitude * Math.PI) / 180;
  const lonRad = (longitude * Math.PI) / 180;
  const lon0Rad = (UTM_ZONE40_LON0_DEG * Math.PI) / 180;

  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const tanLat = Math.tan(latRad);

  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinLat * sinLat);
  const T = tanLat * tanLat;
  const C = WGS84_EP2 * cosLat * cosLat;
  const A = cosLat * (lonRad - lon0Rad);

  const e4 = WGS84_E2 * WGS84_E2;
  const e6 = e4 * WGS84_E2;

  const M =
    WGS84_A *
    ((1 - WGS84_E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * latRad -
      ((3 * WGS84_E2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * latRad) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * latRad) -
      ((35 * e6) / 3072) * Math.sin(6 * latRad));

  const A2 = A * A;
  const A3 = A2 * A;
  const A4 = A3 * A;
  const A5 = A4 * A;
  const A6 = A5 * A;

  const easting =
    UTM_K0 *
      N *
      (A +
        ((1 - T + C) * A3) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * WGS84_EP2) * A5) / 120) +
    500000.0;

  let northing =
    UTM_K0 *
    (M +
      N *
        tanLat *
        (A2 / 2 +
          ((5 - T + 9 * C + 4 * C * C) * A4) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * WGS84_EP2) * A6) / 720));

  if (latitude < 0) {
    northing += 10000000.0;
  }

  const convergenceRad = Math.atan(tanLat * Math.tan(lonRad - lon0Rad));
  const scaleFactor =
    UTM_K0 *
    (1 +
      ((1 + C) * A2) / 2 +
      ((5 - 4 * T + 42 * C + 13 * C * C - 28 * WGS84_EP2) * A4) / 24);

  return {
    easting: Number(easting.toFixed(2)),
    northing: Number(northing.toFixed(2)),
    zone: '40N',
    epsg: 'EPSG:32640',
    convergenceDeg: Number(((convergenceRad * 180) / Math.PI).toFixed(4)),
    scaleFactor: Number(scaleFactor.toFixed(6)),
  };
}

/**
 * Inverse projection: UTM Zone 40N (Easting, Northing in meters) -> WGS84 decimal degrees
 */
export function utm40NToWgs84(
  easting: number,
  northing: number,
  northernHemisphere = true
): { latitude: number; longitude: number } | null {
  if (!Number.isFinite(easting) || !Number.isFinite(northing)) return null;
  if (easting < 100000 || easting > 900000 || northing < 0 || northing > 10000000) return null;

  const x = easting - 500000.0;
  const y = northernHemisphere ? northing : northing - 10000000.0;

  const e1 = (1 - Math.sqrt(1 - WGS84_E2)) / (1 + Math.sqrt(1 - WGS84_E2));
  const e4 = WGS84_E2 * WGS84_E2;
  const e6 = e4 * WGS84_E2;

  const M = y / UTM_K0;
  const mu = M / (WGS84_A * (1 - WGS84_E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));

  const e12 = e1 * e1;
  const e13 = e12 * e1;
  const e14 = e13 * e1;

  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * e13) / 32) * Math.sin(2 * mu) +
    ((21 * e12) / 16 - (55 * e14) / 32) * Math.sin(4 * mu) +
    ((151 * e13) / 96) * Math.sin(6 * mu) +
    ((1097 * e14) / 512) * Math.sin(8 * mu);

  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const tanPhi1 = Math.tan(phi1);

  const N1 = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinPhi1 * sinPhi1);
  const T1 = tanPhi1 * tanPhi1;
  const C1 = WGS84_EP2 * cosPhi1 * cosPhi1;
  const R1 = (WGS84_A * (1 - WGS84_E2)) / Math.pow(1 - WGS84_E2 * sinPhi1 * sinPhi1, 1.5);

  const D = x / (N1 * UTM_K0);
  const D2 = D * D;
  const D3 = D2 * D;
  const D4 = D3 * D;
  const D5 = D4 * D;
  const D6 = D5 * D;

  const latRad =
    phi1 -
    ((N1 * tanPhi1) / R1) *
      (D2 / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * WGS84_EP2) * D4) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * WGS84_EP2 - 3 * C1 * C1) * D6) / 720);

  const lon0Rad = (UTM_ZONE40_LON0_DEG * Math.PI) / 180;
  const lonRad =
    lon0Rad +
    (D -
      ((1 + 2 * T1 + C1) * D3) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * WGS84_EP2 + 24 * T1 * T1) * D5) / 120) /
      cosPhi1;

  return {
    latitude: Number(((latRad * 180) / Math.PI).toFixed(7)),
    longitude: Number(((lonRad * 180) / Math.PI).toFixed(7)),
  };
}

/**
 * Shoelace Polygon Metrics for plot boundary coordinates (meters)
 */
export function computePolygonMetrics(boundaryPoints: { x: number; y: number }[] = []): PolygonMetrics | null {
  if (!Array.isArray(boundaryPoints) || boundaryPoints.length < 3) return null;

  let area2 = 0;
  let perimeter = 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let sumX = 0, sumY = 0;
  const edgeLengthsM: number[] = [];

  const n = boundaryPoints.length;
  for (let i = 0; i < n; i++) {
    const p1 = boundaryPoints[i];
    const p2 = boundaryPoints[(i + 1) % n];
    if (!Number.isFinite(p1.x) || !Number.isFinite(p1.y)) return null;

    area2 += p1.x * p2.y - p2.x * p1.y;
    const edgeLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    edgeLengthsM.push(Number(edgeLen.toFixed(2)));
    perimeter += edgeLen;

    minX = Math.min(minX, p1.x);
    maxX = Math.max(maxX, p1.x);
    minY = Math.min(minY, p1.y);
    maxY = Math.max(maxY, p1.y);
    sumX += p1.x;
    sumY += p1.y;
  }

  const areaSqM = Number((Math.abs(area2) / 2).toFixed(2));
  const areaSqFt = Number((areaSqM * SQ_M_TO_SQ_FT).toFixed(2));

  return {
    areaSqM,
    areaSqFt,
    perimeterM: Number(perimeter.toFixed(2)),
    minX,
    maxX,
    minY,
    maxY,
    spanXM: Number((maxX - minX).toFixed(2)),
    spanYM: Number((maxY - minY).toFixed(2)),
    centroid: {
      x: Number((sumX / n).toFixed(2)),
      y: Number((sumY / n).toFixed(2)),
    },
    edgeLengthsM,
  };
}

/**
 * Computes inner buildable envelope polygon using true perpendicular Inward Edge-Normal Offsets:
 * - Convex plots use exact half-plane clipping (exact at any rotation angle, handles acute corners cleanly)
 * - Concave plots use inward edge-normal intersection with miter beveling + self-intersection & containment validation
 * - Collapsed, self-intersecting, or degenerate envelopes are NEVER approximated; they flag `requiresHumanReview: true`
 */
export function computeSetbackPolygon(
  boundaryPoints: { x: number; y: number }[] = [],
  setbacks: { front: number; rear: number; sideLeft: number; sideRight: number }
): SetbackPolygonResult | null {
  const cleanPts = dedupeConsecutivePoints(boundaryPoints, 1e-5);
  if (cleanPts.length < 3) return null;

  if (hasPolygonSelfIntersection(cleanPts)) {
    return {
      innerPolygon: [],
      fitsWithinPlot: false,
      netBuildableAreaSqM: 0,
      netBuildableAreaSqFt: 0,
      coverageRatioPct: 0,
      requiresHumanReview: true,
      reviewReasonAr: 'HUMAN REVIEW REQUIRED — حدود مضلع الأرض الأصلية متقاطعة ذاتياً وتحتاج تصحيحاً مساحياً.',
      reviewReasonEn: 'HUMAN REVIEW REQUIRED — Source boundary polygon has self-intersections.',
      polygonType: 'invalid',
      appliedMethod: 'rejected_human_review',
    };
  }

  const metrics = computePolygonMetrics(cleanPts);
  if (!metrics || metrics.areaSqM <= 0.25) return null;

  const front = Math.max(0, Number(setbacks.front) || 0);
  const rear = Math.max(0, Number(setbacks.rear) || 0);
  const sideLeft = Math.max(0, Number(setbacks.sideLeft) || 0);
  const sideRight = Math.max(0, Number(setbacks.sideRight) || 0);

  const area2 = signedAreaTwice(cleanPts);
  const isCCW = area2 > 0;

  const isConvex = isConvexSimplePolygon(cleanPts, isCCW);
  const uniformSetback = front === rear && front === sideLeft && front === sideRight;

  // Determine dominant plot orientation (from longest edge closest to horizontal) for non-uniform setbacks
  let dominantAngleRad = 0;
  if (!uniformSetback) {
    let bestScore = -Infinity;
    for (let i = 0; i < cleanPts.length; i++) {
      const a = cleanPts[i];
      const b = cleanPts[(i + 1) % cleanPts.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-4) continue;
      let theta = Math.atan2(dy, dx);
      if (theta <= -Math.PI / 2) theta += Math.PI;
      if (theta > Math.PI / 2) theta -= Math.PI;
      // Favor long edges aligned closer to X-axis
      const horizFactor = Math.abs(Math.cos(theta));
      const score = len * (0.85 + 0.15 * horizFactor);
      if (score > bestScore) {
        bestScore = score;
        dominantAngleRad = theta;
      }
    }
  }

  const cosT = Math.cos(-dominantAngleRad);
  const sinT = Math.sin(-dominantAngleRad);

  interface EdgeDef {
    p1: { x: number; y: number };
    p2: { x: number; y: number };
    dir: { x: number; y: number };
    inwardNormal: { x: number; y: number };
    offset: number;
    offsetStart: { x: number; y: number };
    offsetEnd: { x: number; y: number };
  }

  const edges: EdgeDef[] = [];
  for (let i = 0; i < cleanPts.length; i++) {
    const p1 = cleanPts[i];
    const p2 = cleanPts[(i + 1) % cleanPts.length];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-5) continue;

    const ux = dx / len;
    const uy = dy / len;
    const nx = isCCW ? -uy : uy;
    const ny = isCCW ? ux : -ux;

    let offset = front;
    if (!uniformSetback) {
      // Outward normal rotated into plot local frame
      const ox = -nx;
      const oy = -ny;
      const rx = ox * cosT - oy * sinT;
      const ry = ox * sinT + oy * cosT;
      if (Math.abs(ry) >= Math.abs(rx)) {
        offset = ry <= 0 ? front : rear;
      } else {
        offset = rx <= 0 ? sideLeft : sideRight;
      }
    }

    edges.push({
      p1,
      p2,
      dir: { x: ux, y: uy },
      inwardNormal: { x: nx, y: ny },
      offset,
      offsetStart: { x: p1.x + offset * nx, y: p1.y + offset * ny },
      offsetEnd: { x: p2.x + offset * nx, y: p2.y + offset * ny },
    });
  }

  if (edges.length < 3) return null;

  // Case 1: Convex Polygon -> Exact Half-Plane Clipping
  if (isConvex) {
    let clipped = [...cleanPts];
    for (const edge of edges) {
      if (edge.offset > 0) {
        clipped = clipPolygonByHalfPlane(clipped, edge.offsetStart, edge.inwardNormal);
        if (clipped.length < 3) break;
      }
    }

    const innerRounded = clipped.map((p) => ({
      x: Number(p.x.toFixed(4)),
      y: Number(p.y.toFixed(4)),
    }));
    const innerMetrics = computePolygonMetrics(innerRounded);
    if (!innerMetrics || innerRounded.length < 3 || innerMetrics.areaSqM <= 0.25) {
      return {
        innerPolygon: [],
        fitsWithinPlot: false,
        netBuildableAreaSqM: 0,
        netBuildableAreaSqFt: 0,
        coverageRatioPct: 0,
        requiresHumanReview: true,
        reviewReasonAr: 'HUMAN REVIEW REQUIRED — الارتدادات تتجاوز أبعاد قطعة الأرض وتؤدي إلى تلاشي نطاق البناء.',
        reviewReasonEn: 'HUMAN REVIEW REQUIRED — Statutory setbacks collapse buildable envelope.',
        polygonType: 'convex',
        appliedMethod: 'rejected_human_review',
      };
    }

    const netSqM = innerMetrics.areaSqM;
    const netSqFt = Number((netSqM * SQ_M_TO_SQ_FT).toFixed(2));
    const coverageRatioPct = metrics.areaSqM > 0 ? Number(((netSqM / metrics.areaSqM) * 100).toFixed(1)) : 0;

    return {
      innerPolygon: innerRounded,
      fitsWithinPlot: true,
      netBuildableAreaSqM: netSqM,
      netBuildableAreaSqFt: netSqFt,
      coverageRatioPct,
      requiresHumanReview: false,
      polygonType: 'convex',
      appliedMethod: 'half_plane_exact',
    };
  }

  // Case 2: Concave Polygon -> Consecutive Edge-Normal Line Intersection with Acute Miter Clamp + Full Safety Verification
  const candidatePts: { x: number; y: number }[] = [];
  const m = edges.length;
  for (let i = 0; i < m; i++) {
    const prev = edges[(i - 1 + m) % m];
    const curr = edges[i];

    const ax = prev.offsetStart.x;
    const ay = prev.offsetStart.y;
    const bx = curr.offsetStart.x;
    const by = curr.offsetStart.y;

    const det = prev.dir.x * curr.dir.y - prev.dir.y * curr.dir.x;
    if (Math.abs(det) < 1e-5) {
      candidatePts.push({
        x: (prev.offsetEnd.x + curr.offsetStart.x) / 2,
        y: (prev.offsetEnd.y + curr.offsetStart.y) / 2,
      });
      continue;
    }

    const dx = bx - ax;
    const dy = by - ay;
    const t = (dx * curr.dir.y - dy * curr.dir.x) / det;
    const ix = ax + t * prev.dir.x;
    const iy = ay + t * prev.dir.y;

    const dot = prev.dir.x * curr.dir.x + prev.dir.y * curr.dir.y;
    const maxOffset = Math.max(prev.offset, curr.offset, 0.25);
    const miterDist = Math.hypot(ix - curr.p1.x, iy - curr.p1.y);
    const isOuterConvexCorner = isCCW ? det > 0 : det < 0;

    if (isOuterConvexCorner && dot < -0.65 && miterDist > 3.2 * maxOffset) {
      const clampLen = 2.0 * maxOffset;
      const avgNormalX = prev.inwardNormal.x + curr.inwardNormal.x;
      const avgNormalY = prev.inwardNormal.y + curr.inwardNormal.y;
      const avgLen = Math.hypot(avgNormalX, avgNormalY) || 1;
      const bevelDir = { x: avgNormalX / avgLen, y: avgNormalY / avgLen };
      const bevelPt = { x: curr.p1.x + bevelDir.x * clampLen, y: curr.p1.y + bevelDir.y * clampLen };
      // Project perpendicular chamfer vertices cleanly onto prev/curr offset lines near bevelPt
      const tPrev = (bevelPt.x - prev.offsetStart.x) * prev.dir.x + (bevelPt.y - prev.offsetStart.y) * prev.dir.y;
      const tCurr = (bevelPt.x - curr.offsetStart.x) * curr.dir.x + (bevelPt.y - curr.offsetStart.y) * curr.dir.y;
      candidatePts.push({
        x: prev.offsetStart.x + tPrev * prev.dir.x,
        y: prev.offsetStart.y + tPrev * prev.dir.y,
      });
      candidatePts.push({
        x: curr.offsetStart.x + tCurr * curr.dir.x,
        y: curr.offsetStart.y + tCurr * curr.dir.y,
      });
    } else {
      candidatePts.push({ x: ix, y: iy });
    }
  }

  const dedupedCandidate = dedupeConsecutivePoints(candidatePts, 1e-4).map((p) => ({
    x: Number(p.x.toFixed(4)),
    y: Number(p.y.toFixed(4)),
  }));

  const innerMetrics = computePolygonMetrics(dedupedCandidate);
  const candidateArea2 = dedupedCandidate.length >= 3 ? signedAreaTwice(dedupedCandidate) : 0;
  const sameWinding = (area2 > 0 && candidateArea2 > 0) || (area2 < 0 && candidateArea2 < 0);
  const selfIntersects = hasPolygonSelfIntersection(dedupedCandidate);
  const allInside =
    dedupedCandidate.length >= 3 &&
    dedupedCandidate.every((pt) => isPointInsideOrOnPolygon(pt, cleanPts, 1e-2)) &&
    dedupedCandidate.every((pt, idx) => {
      const next = dedupedCandidate[(idx + 1) % dedupedCandidate.length];
      return isPointInsideOrOnPolygon({ x: (pt.x + next.x) / 2, y: (pt.y + next.y) / 2 }, cleanPts, 1e-2);
    });

  if (
    !innerMetrics ||
    dedupedCandidate.length < 3 ||
    innerMetrics.areaSqM <= 0.25 ||
    innerMetrics.areaSqM >= metrics.areaSqM ||
    !sameWinding ||
    selfIntersects ||
    !allInside
  ) {
    return {
      innerPolygon: [],
      fitsWithinPlot: false,
      netBuildableAreaSqM: 0,
      netBuildableAreaSqFt: 0,
      coverageRatioPct: 0,
      requiresHumanReview: true,
      reviewReasonAr:
        'HUMAN REVIEW REQUIRED — الارتدادات على الشكل المقعر/غير المنتظم تُحدث تقاطعاً ذاتياً أو تقلصاً غير صالح لنطاق البناء؛ يلزم الاعتماد المساحي اليدوي.',
      reviewReasonEn:
        'HUMAN REVIEW REQUIRED — Setback offset on concave boundary caused self-intersection or corridor collapse.',
      polygonType: 'concave',
      appliedMethod: 'rejected_human_review',
    };
  }

  const netSqM = innerMetrics.areaSqM;
  const netSqFt = Number((netSqM * SQ_M_TO_SQ_FT).toFixed(2));
  const coverageRatioPct = metrics.areaSqM > 0 ? Number(((netSqM / metrics.areaSqM) * 100).toFixed(1)) : 0;

  return {
    innerPolygon: dedupedCandidate,
    fitsWithinPlot: true,
    netBuildableAreaSqM: netSqM,
    netBuildableAreaSqFt: netSqFt,
    coverageRatioPct,
    requiresHumanReview: false,
    polygonType: 'concave',
    appliedMethod: 'edge_normal_offset',
  };
}

/**
 * Classifies GIS coordinate reliability honestly — never certifies missing/unverified coords
 */
export function classifyGisReliability(gis: Partial<GisPlotData> | undefined): {
  status: GisReliabilityStatus;
  labelAr: string;
  labelEn: string;
  hasValidCoords: boolean;
  isWithinUaeBounds: boolean;
  hasBoundaryPolygon: boolean;
  polygonAreaMismatchPct: number | null;
} {
  const lat = Number(gis?.latitude);
  const lon = Number(gis?.longitude);
  const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0);
  const isWithinUaeBounds = hasValidCoords && lat >= 22.0 && lat <= 26.8 && lon >= 51.0 && lon <= 56.8;
  const hasBoundaryPolygon = Array.isArray(gis?.boundaryPoints) && gis!.boundaryPoints!.length >= 3;

  let polygonAreaMismatchPct: number | null = null;
  if (hasBoundaryPolygon && gis?.plotAreaSqM && gis.plotAreaSqM > 0) {
    const poly = computePolygonMetrics(gis.boundaryPoints);
    if (poly && poly.areaSqM > 0) {
      polygonAreaMismatchPct = Number(
        (Math.abs(poly.areaSqM - gis.plotAreaSqM) / gis.plotAreaSqM * 100).toFixed(1)
      );
    }
  }

  if (!hasValidCoords) {
    return {
      status: 'MISSING COORDINATES',
      labelAr: 'إحداثيات مفقودة — يلزم إدخال إحداثيات الكروكي',
      labelEn: 'MISSING COORDINATES',
      hasValidCoords: false,
      isWithinUaeBounds: false,
      hasBoundaryPolygon,
      polygonAreaMismatchPct,
    };
  }

  if (gis?.reliabilityStatus === 'SURVEY VERIFIED' || gis?.coordinateSource === 'survey_croquis' || gis?.coordinateSource === 'municipality_gis') {
    return {
      status: 'SURVEY VERIFIED',
      labelAr: 'معتمد مساحياً (الكروكي / البلدية)',
      labelEn: 'SURVEY VERIFIED',
      hasValidCoords: true,
      isWithinUaeBounds,
      hasBoundaryPolygon,
      polygonAreaMismatchPct,
    };
  }

  if (gis?.coordinateSource === 'title_deed' || (hasBoundaryPolygon && (polygonAreaMismatchPct === null || polygonAreaMismatchPct <= 15))) {
    return {
      status: 'TITLE DEED COORDS',
      labelAr: 'إحداثيات سند الملكية / المخطط',
      labelEn: 'TITLE DEED COORDS',
      hasValidCoords: true,
      isWithinUaeBounds,
      hasBoundaryPolygon,
      polygonAreaMismatchPct,
    };
  }

  return {
    status: 'ESTIMATED / UNVERIFIED',
    labelAr: 'إحداثيات تقديرية — بانتظار الاعتماد المساحي',
    labelEn: 'ESTIMATED / UNVERIFIED',
    hasValidCoords: true,
    isWithinUaeBounds,
    hasBoundaryPolygon,
    polygonAreaMismatchPct,
  };
}
