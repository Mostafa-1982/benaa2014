import { Point, TakeoffToolType } from '../types/takeoff';

/**
 * Calculates Euclidean distance between two points in pixels
 */
export function calculatePixelDistance(p1: Point, p2: Point): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Converts pixels to real-world meters using calibrated scale ratio
 */
export function pixelsToMeters(pixels: number, pixelsPerMeter: number): number {
  if (!pixelsPerMeter || pixelsPerMeter <= 0) return 0;
  return pixels / pixelsPerMeter;
}

/**
 * Converts real-world meters to canvas pixels
 */
export function metersToPixels(meters: number, pixelsPerMeter: number): number {
  return meters * (pixelsPerMeter || 40);
}

/**
 * Calculates total length of a polyline in meters
 */
export function calculatePolylineLength(points: Point[], pixelsPerMeter: number): number {
  if (points.length < 2) return 0;
  let totalPixels = 0;
  for (let i = 0; i < points.length - 1; i++) {
    totalPixels += calculatePixelDistance(points[i], points[i + 1]);
  }
  return Number(pixelsToMeters(totalPixels, pixelsPerMeter).toFixed(2));
}

/**
 * Calculates polygon area in square meters (m²) using Gauss's Shoelace formula
 */
export function calculatePolygonArea(points: Point[], pixelsPerMeter: number): number {
  if (points.length < 3) return 0;
  let areaPixels = 0;
  const n = points.length;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    areaPixels += points[i].x * points[j].y;
    areaPixels -= points[j].x * points[i].y;
  }
  areaPixels = Math.abs(areaPixels) / 2;

  const ppm = pixelsPerMeter || 40;
  const areaSqMeters = areaPixels / (ppm * ppm);
  return Number(areaSqMeters.toFixed(2));
}

/**
 * Calculates polygon perimeter in meters
 */
export function calculatePolygonPerimeter(points: Point[], pixelsPerMeter: number): number {
  if (points.length < 2) return 0;
  let totalPixels = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    totalPixels += calculatePixelDistance(points[i], points[j]);
  }
  return Number(pixelsToMeters(totalPixels, pixelsPerMeter).toFixed(2));
}

/**
 * Calculates volume in cubic meters (m³) = Area × Height/Depth
 */
export function calculateVolume(
  points: Point[],
  pixelsPerMeter: number,
  heightOrDepthMeters: number = 0.20,
  multiplier: number = 1
): number {
  const area = calculatePolygonArea(points, pixelsPerMeter);
  const vol = area * (heightOrDepthMeters || 0.20) * (multiplier || 1);
  return Number(vol.toFixed(2));
}

/**
 * Calculates geometric center (centroid) of a set of points for label placement
 */
export function calculateCentroid(points: Point[]): Point {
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
 * Computes quantity based on tool type, points, and calibration
 */
export function computeMeasurementQuantity(
  toolType: TakeoffToolType,
  points: Point[],
  pixelsPerMeter: number,
  heightOrDepth: number = 0.20,
  multiplier: number = 1
): { quantity: number; unit: 'm' | 'm2' | 'm3' | 'units' } {
  const mult = multiplier > 0 ? multiplier : 1;

  switch (toolType) {
    case 'linear': {
      const len = calculatePolylineLength(points, pixelsPerMeter);
      // If height is specified, it might be wall area = Length * Height
      if (heightOrDepth && heightOrDepth > 0) {
        return {
          quantity: Number((len * heightOrDepth * mult).toFixed(2)),
          unit: 'm2',
        };
      }
      return {
        quantity: Number((len * mult).toFixed(2)),
        unit: 'm',
      };
    }
    case 'area': {
      const area = calculatePolygonArea(points, pixelsPerMeter);
      return {
        quantity: Number((area * mult).toFixed(2)),
        unit: 'm2',
      };
    }
    case 'volume': {
      const area = calculatePolygonArea(points, pixelsPerMeter);
      const vol = area * (heightOrDepth || 0.20) * mult;
      return {
        quantity: Number(vol.toFixed(2)),
        unit: 'm3',
      };
    }
    case 'perimeter': {
      const perim = calculatePolygonPerimeter(points, pixelsPerMeter);
      return {
        quantity: Number((perim * mult).toFixed(2)),
        unit: 'm',
      };
    }
    case 'count': {
      return {
        quantity: points.length * mult,
        unit: 'units',
      };
    }
    case 'deduction': {
      const area = calculatePolygonArea(points, pixelsPerMeter);
      return {
        quantity: Number((-area * mult).toFixed(2)),
        unit: 'm2',
      };
    }
    default:
      return { quantity: 0, unit: 'm' };
  }
}
