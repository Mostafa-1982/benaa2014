import type { PdfTakeoffCategory } from './categories';
export type { PdfTakeoffCategory };

export type PdfFitMode = 'custom' | 'width' | 'page';

export type PdfToolMode = 'pan' | 'select' | 'measure';

export type PdfMeasurementTool =
  | 'select'
  | 'calibrate'
  | 'linear'
  | 'area'
  | 'perimeter'
  | 'volume'
  | 'count'
  | 'polyline'
  | 'polygon'
  | 'rectangle';

export interface PdfPoint {
  x: number; // in unscaled native PDF points (72 DPI)
  y: number; // in unscaled native PDF points (72 DPI)
}

export interface PdfScaleCalibration {
  pointsPerMeter: number; // PDF points per real-world meter
  calibrated: boolean;
  presetRatio?: string; // e.g. '1:100', '1:50', '1:20', '1:200', 'custom'
  knownDistanceMeters?: number;
  measuredPointsDistance?: number;
  calibratedAt?: string;
}

export type TakeoffUnit = 'm' | 'm2' | 'm3' | 'units' | 'kg' | 'ton';

export interface PdfMeasurementItem {
  id: string;
  pageNumber: number;
  name: string;
  category: PdfTakeoffCategory;
  toolType: PdfMeasurementTool;
  pdfPoints: PdfPoint[]; // STRICTLY in native unrotated PDF page coordinates (72 DPI)
  
  // Real-world computed quantities
  quantity: number;
  unit: TakeoffUnit;
  perimeterMeters?: number; // for area/polygon/volume
  heightOrThickness?: number; // meters (e.g. 0.20m slab, 3.0m wall)
  unitPrice?: number; // Material + labor rate
  
  // Demo / Calibration audit flags
  isDemo?: boolean;
  isUncalibrated?: boolean;

  // Styling & Metadata
  color: string;
  description?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PdfDocumentMetadata {
  numPages: number;
  title?: string;
  author?: string;
  fileSize?: number;
  fileName: string;
  sourceUrl?: string;
}

export interface PdfPageSize {
  pageNumber: number;
  width: number; // in PDF points (72 dpi)
  height: number;
  standardFormat?: 'A0' | 'A1' | 'A2' | 'A3' | 'A4' | 'Custom';
  widthMm: number;
  heightMm: number;
}

export interface SearchMatch {
  pageNumber: number;
  matchIndex: number;
  text: string;
}

export interface AnnotationItem {
  id: string;
  pageNumber: number;
  type: 'line' | 'rect' | 'text' | 'cloud';
  pdfPoints: { x: number; y: number }[]; // In native PDF coordinates (unscaled)
  color: string;
  label?: string;
  measurementValue?: string;
}

export interface PdfRenderQueueItem {
  pageNumber: number;
  scale: number;
  rotation: number;
}
