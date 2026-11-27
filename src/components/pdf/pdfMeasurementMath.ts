import { PdfPoint, PdfMeasurementTool, TakeoffUnit } from './types';

export const DEFAULT_POINTS_PER_METER = 28.3465; // Scale 1:100 at 72 DPI (Standard architectural drawing)

export const SCALE_PRESETS: { ratio: string; labelAr: string; ppm: number }[] = [
  { ratio: '1:20', labelAr: '1:20 (قطاعات وتفاصيل دقيقة)', ppm: 141.7323 },
  { ratio: '1:50', labelAr: '1:50 (تفاصيل الغرف والحمامات)', ppm: 56.6929 },
  { ratio: '1:100', labelAr: '1:100 (المساقط المعمارية القياسية)', ppm: 28.3465 },
  { ratio: '1:200', labelAr: '1:200 (المباني الكبيرة والمجمعات)', ppm: 14.1732 },
  { ratio: '1:500', labelAr: '1:500 (مخططات الموقع العام)', ppm: 5.6693 },
];

/**
 * -------------------------------------------------------------
 * 1. COORDINATE TRANSFORMATION MATRIX ENGINE
 * Maps between unrotated Native PDF Points (72 DPI) and Rotated Viewport SVG points.
 * Native PDF points are stored IMMUTABLY in drawing space.
 * -------------------------------------------------------------
 */

/**
 * Transforms an unrotated native PDF point (x, y) into the rotated viewBox coordinate system.
 * @param pt Native unrotated PDF point
 * @param rotation 0, 90, 180, or 270 degrees
 * @param widthPt Unrotated native page width (pt)
 * @param heightPt Unrotated native page height (pt)
 */
export function nativePdfPointToRotated(
  pt: PdfPoint,
  rotation: number,
  widthPt: number,
  heightPt: number
): PdfPoint {
  const rot = ((rotation % 360) + 360) % 360;
  switch (rot) {
    case 90:
      return {
        x: Number((heightPt - pt.y).toFixed(3)),
        y: Number(pt.x.toFixed(3)),
      };
    case 180:
      return {
        x: Number((widthPt - pt.x).toFixed(3)),
        y: Number((heightPt - pt.y).toFixed(3)),
      };
    case 270:
      return {
        x: Number(pt.y.toFixed(3)),
        y: Number((widthPt - pt.x).toFixed(3)),
      };
    case 0:
    default:
      return {
        x: Number(pt.x.toFixed(3)),
        y: Number(pt.y.toFixed(3)),
      };
  }
}

/**
 * Transforms a rotated viewBox point back into unrotated native PDF points.
 * @param pt Rotated viewBox point
 * @param rotation 0, 90, 180, or 270 degrees
 * @param widthPt Unrotated native page width (pt)
 * @param heightPt Unrotated native page height (pt)
 */
export function rotatedPointToNativePdf(
  pt: PdfPoint,
  rotation: number,
  widthPt: number,
  heightPt: number
): PdfPoint {
  const rot = ((rotation % 360) + 360) % 360;
  switch (rot) {
    case 90:
      return {
        x: Number(pt.y.toFixed(3)),
        y: Number((heightPt - pt.x).toFixed(3)),
      };
    case 180:
      return {
        x: Number((widthPt - pt.x).toFixed(3)),
        y: Number((heightPt - pt.y).toFixed(3)),
      };
    case 270:
      return {
        x: Number((widthPt - pt.y).toFixed(3)),
        y: Number(pt.x.toFixed(3)),
      };
    case 0:
    default:
      return {
        x: Number(pt.x.toFixed(3)),
        y: Number(pt.y.toFixed(3)),
      };
  }
}

/**
 * Computes the SVG viewBox dimensions given unrotated native dimensions and rotation
 */
export function getViewBoxDimensions(
  widthPt: number,
  heightPt: number,
  rotation: number
): { viewBoxWidth: number; viewBoxHeight: number } {
  const rot = ((rotation % 360) + 360) % 360;
  if (rot === 90 || rot === 270) {
    return { viewBoxWidth: heightPt, viewBoxHeight: widthPt };
  }
  return { viewBoxWidth: widthPt, viewBoxHeight: heightPt };
}

/**
 * Transforms native PDF user space points into Viewport pixel coordinates taking into account:
 * - MediaBox / CropBox arbitrary origins [x0, y0, x1, y1] (where x0 and y0 can be non-zero or negative)
 * - UserUnit scaling (1.0 default, or custom per engineering drawings)
 * - Zoom scale factor
 * - Inverted Y-axis (PDF Y=0 at bottom, Viewport Y=0 at top)
 * - Rotation (0°, 90°, 180°, 270°)
 */
export function pdfPointToViewportWithMediaBox(
  pt: PdfPoint,
  viewBox: [number, number, number, number],
  rotation: number,
  scale: number = 1.0,
  userUnit: number = 1.0
): PdfPoint {
  const minX = Math.min(viewBox[0], viewBox[2]);
  const maxX = Math.max(viewBox[0], viewBox[2]);
  const minY = Math.min(viewBox[1], viewBox[3]);
  const maxY = Math.max(viewBox[1], viewBox[3]);
  const s = scale * userUnit;
  const rot = ((rotation % 360) + 360) % 360;

  switch (rot) {
    case 90:
      return {
        x: Number(((pt.y - minY) * s).toFixed(3)),
        y: Number(((pt.x - minX) * s).toFixed(3)),
      };
    case 180:
      return {
        x: Number(((maxX - pt.x) * s).toFixed(3)),
        y: Number(((pt.y - minY) * s).toFixed(3)),
      };
    case 270:
      return {
        x: Number(((maxY - pt.y) * s).toFixed(3)),
        y: Number(((maxX - pt.x) * s).toFixed(3)),
      };
    case 0:
    default:
      return {
        x: Number(((pt.x - minX) * s).toFixed(3)),
        y: Number(((maxY - pt.y) * s).toFixed(3)),
      };
  }
}

/**
 * Transforms Viewport pixel coordinates back to unscaled Native PDF points taking into account:
 * - MediaBox / CropBox arbitrary origins [x0, y0, x1, y1]
 * - UserUnit scaling
 * - Zoom scale factor
 * - Inverted Y-axis
 * - Rotation (0°, 90°, 180°, 270°)
 */
export function viewportPointToPdfWithMediaBox(
  vpt: PdfPoint,
  viewBox: [number, number, number, number],
  rotation: number,
  scale: number = 1.0,
  userUnit: number = 1.0
): PdfPoint {
  const minX = Math.min(viewBox[0], viewBox[2]);
  const maxX = Math.max(viewBox[0], viewBox[2]);
  const minY = Math.min(viewBox[1], viewBox[3]);
  const maxY = Math.max(viewBox[1], viewBox[3]);
  const s = scale * userUnit;
  if (s <= 0) throw new Error('Scale factor must be greater than zero.');

  const rot = ((rotation % 360) + 360) % 360;

  switch (rot) {
    case 90:
      return {
        x: Number((minX + vpt.y / s).toFixed(3)),
        y: Number((minY + vpt.x / s).toFixed(3)),
      };
    case 180:
      return {
        x: Number((maxX - vpt.x / s).toFixed(3)),
        y: Number((minY + vpt.y / s).toFixed(3)),
      };
    case 270:
      return {
        x: Number((maxX - vpt.y / s).toFixed(3)),
        y: Number((maxY - vpt.x / s).toFixed(3)),
      };
    case 0:
    default:
      return {
        x: Number((minX + vpt.x / s).toFixed(3)),
        y: Number((maxY - vpt.y / s).toFixed(3)),
      };
  }
}

/**
 * -------------------------------------------------------------
 * 2. GEOMETRIC MATH & CALCULATION ENGINE
 * -------------------------------------------------------------
 */

/**
 * Calculates Euclidean distance between two points in native PDF points
 */
export function distanceInPdfPoints(p1: PdfPoint, p2: PdfPoint): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Converts distance in PDF points to meters based on scale calibration
 */
export function pdfPointsToMeters(points: number, pointsPerMeter: number): number {
  if (pointsPerMeter <= 0) {
    throw new Error('Invalid pointsPerMeter: scale factor must be greater than zero.');
  }
  return Number((points / pointsPerMeter).toFixed(3));
}

/**
 * Calculates total length of a polyline/linear measurement in meters
 */
export function calculatePolylineLength(points: PdfPoint[], pointsPerMeter: number): number {
  if (points.length < 2) return 0;
  let totalPt = 0;
  for (let i = 0; i < points.length - 1; i++) {
    totalPt += distanceInPdfPoints(points[i], points[i + 1]);
  }
  return pdfPointsToMeters(totalPt, pointsPerMeter);
}

/**
 * Calculates individual segment lengths for a polyline in meters
 */
export function calculateSegmentLengths(points: PdfPoint[], pointsPerMeter: number): number[] {
  if (points.length < 2) return [];
  const segments: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const dist = distanceInPdfPoints(points[i], points[i + 1]);
    segments.push(pdfPointsToMeters(dist, pointsPerMeter));
  }
  return segments;
}

/**
 * Calculates polygon area in square meters (m²) using Gauss's Shoelace formula
 * Formula: Area = 0.5 * |sum(x_i * y_{i+1} - x_{i+1} * y_i)| / (ppm^2)
 */
export function calculatePolygonArea(points: PdfPoint[], pointsPerMeter: number): number {
  if (points.length < 3) return 0;
  if (pointsPerMeter <= 0) {
    throw new Error('Invalid pointsPerMeter: scale factor must be greater than zero.');
  }

  let areaPtSq = 0;
  const n = points.length;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    areaPtSq += points[i].x * points[j].y;
    areaPtSq -= points[j].x * points[i].y;
  }
  areaPtSq = Math.abs(areaPtSq) / 2;

  const areaM2 = areaPtSq / (pointsPerMeter * pointsPerMeter);
  return Number(areaM2.toFixed(3));
}

/**
 * Calculates polygon perimeter in meters
 */
export function calculatePolygonPerimeter(points: PdfPoint[], pointsPerMeter: number): number {
  if (points.length < 2) return 0;
  let totalPt = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    totalPt += distanceInPdfPoints(points[i], points[j]);
  }
  return pdfPointsToMeters(totalPt, pointsPerMeter);
}

/**
 * Calculates volume using Area × Height
 */
export function calculateVolume(
  areaM2: number,
  heightOrThickness: number
): number {
  if (heightOrThickness <= 0) {
    throw new Error('Height or thickness must be greater than zero for volume calculation.');
  }
  return Number((areaM2 * heightOrThickness).toFixed(3));
}

/**
 * Solves calibration from a user-defined dimension segment
 */
export function calculateCalibrationFromPoints(
  p1: PdfPoint,
  p2: PdfPoint,
  knownMeters: number
): { pointsPerMeter: number; distancePoints: number } {
  if (knownMeters <= 0 || isNaN(knownMeters)) {
    throw new Error('Known distance in meters must be a positive number.');
  }
  const distPt = distanceInPdfPoints(p1, p2);
  if (distPt <= 0) {
    throw new Error('Calibration points cannot be identical.');
  }
  const ppm = Number((distPt / knownMeters).toFixed(4));
  return {
    pointsPerMeter: ppm,
    distancePoints: Number(distPt.toFixed(2)),
  };
}

/**
 * Calculates centroid (center of mass) of points for label placement
 */
export function calculateCentroid(points: PdfPoint[]): PdfPoint {
  if (points.length === 0) return { x: 0, y: 0 };
  let sumX = 0;
  let sumY = 0;
  for (const pt of points) {
    sumX += pt.x;
    sumY += pt.y;
  }
  return {
    x: Math.round(sumX / points.length),
    y: Math.round(sumY / points.length),
  };
}

/**
 * Computes quantity and unit based on tool type, points, and calibration
 */
export function computeTakeoffQuantity(
  toolType: PdfMeasurementTool,
  points: PdfPoint[],
  pointsPerMeter: number,
  heightOrThickness: number = 0.20
): { quantity: number; unit: TakeoffUnit; perimeterMeters?: number } {
  const ppm = pointsPerMeter > 0 ? pointsPerMeter : DEFAULT_POINTS_PER_METER;

  switch (toolType) {
    case 'linear':
    case 'polyline': {
      const len = calculatePolylineLength(points, ppm);
      return { quantity: len, unit: 'm' };
    }
    case 'area':
    case 'polygon':
    case 'rectangle': {
      const area = calculatePolygonArea(points, ppm);
      const perim = calculatePolygonPerimeter(points, ppm);
      return { quantity: area, unit: 'm2', perimeterMeters: perim };
    }
    case 'perimeter': {
      const perim = points.length >= 3
        ? calculatePolygonPerimeter(points, ppm)
        : calculatePolylineLength(points, ppm);
      return { quantity: perim, unit: 'm' };
    }
    case 'volume': {
      const area = calculatePolygonArea(points, ppm);
      const h = heightOrThickness > 0 ? heightOrThickness : 0.20;
      const vol = calculateVolume(area, h);
      const perim = calculatePolygonPerimeter(points, ppm);
      return { quantity: vol, unit: 'm3', perimeterMeters: perim };
    }
    case 'count': {
      return { quantity: points.length, unit: 'units' };
    }
    default:
      return { quantity: 0, unit: 'm' };
  }
}
