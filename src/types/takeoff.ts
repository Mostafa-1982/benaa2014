export type TakeoffCategory =
  | 'excavation'
  | 'concrete'
  | 'steel'
  | 'masonry'
  | 'plastering'
  | 'waterproofing'
  | 'flooring'
  | 'painting'
  | 'ceilings'
  | 'doors_windows'
  | 'electrical'
  | 'plumbing_hvac';

export type TakeoffToolType =
  | 'select'
  | 'pan'
  | 'calibrate'
  | 'linear'
  | 'area'
  | 'volume'
  | 'count'
  | 'perimeter'
  | 'deduction';

export interface Point {
  x: number;
  y: number;
}

export interface TakeoffCategoryInfo {
  id: TakeoffCategory;
  nameAr: string;
  nameEn: string;
  color: string;
  defaultUnit: 'm' | 'm2' | 'm3' | 'units' | 'kg' | 'ton';
  defaultMaterialRate: number; // AED
  defaultLaborRate: number; // AED
}

export interface TakeoffMeasurement {
  id: string;
  sheetId: string;
  projectId: string;
  name: string;
  category: TakeoffCategory;
  toolType: TakeoffToolType;
  points: Point[];
  color: string;
  opacity?: number;
  lineWidth?: number;
  
  // Measured & calculated geometry
  pixelLength?: number;
  pixelArea?: number;
  quantity: number; // Final calculated value in real units
  unit: 'm' | 'm2' | 'm3' | 'units' | 'kg' | 'ton';
  heightOrDepth?: number; // meters (e.g. 0.20m slab, 3.0m wall)
  multiplier?: number; // e.g. 1, 2, 4
  isDeduction?: boolean; // if true, subtracts from category total
  
  // Cost rates (AED)
  materialRate: number;
  laborRate: number;
  totalUnitRate: number;
  totalCost: number; // quantity * totalUnitRate

  // Cross-Module Linkage (BIM 5D & PDF.js Engine)
  bimElementId?: string;
  bimElementName?: string;
  bimGridRef?: string;
  pdfDocFingerprint?: string;
  sourceEngine?: 'canvas' | 'pdf_viewer' | 'bim_sync';
  isDemo?: boolean;
  isUncalibrated?: boolean;

  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DrawingScale {
  calibrated: boolean;
  pixelsPerMeter: number;
  knownDistanceMeters: number;
  presetRatio?: string; // e.g. '1:100', '1:50'
  pointA?: Point;
  pointB?: Point;
}

export interface DrawingSheet {
  id: string;
  projectId: string;
  documentId?: string;
  title: string;
  titleEn?: string;
  discipline: 'architectural' | 'structural' | 'electrical' | 'mechanical' | 'site';
  floor: string; // e.g. 'الطابق الأرضي', 'الطابق الأول', 'السطح', 'الملحق'
  sheetNumber?: string; // e.g. A-101, S-102
  fileUrl?: string; // Image, PDF URL, DataURL, or idb://docId
  fileType: 'pdf' | 'image' | 'blueprint_svg';
  pageNumber: number;
  totalPages: number;
  width?: number;
  height?: number;
  scale: DrawingScale;
  thumbnailUrl?: string;
  createdAt: string;
}

export interface RateLibraryItem {
  id: string;
  category: TakeoffCategory;
  code: string;
  descriptionAr: string;
  descriptionEn: string;
  unit: string;
  materialRate: number; // AED
  laborRate: number; // AED
  equipmentRate?: number; // AED
  totalUnitRate: number; // AED
  notes?: string;
}

export interface BoqItem {
  itemNo: string;
  category: TakeoffCategory;
  categoryNameAr: string;
  description: string;
  unit: string;
  quantity: number;
  materialRate: number;
  laborRate: number;
  totalUnitRate: number;
  totalAmount: number;
  measurementCount: number;
  measurementIds: string[];
}

export interface TakeoffProjectSummary {
  subtotal: number; // Sum of items
  overheadPercentage: number; // e.g. 10%
  overheadAmount: number;
  profitPercentage: number; // e.g. 15%
  profitAmount: number;
  vatPercentage: number; // e.g. 5% UAE VAT
  vatAmount: number;
  grandTotal: number; // Final contract estimate
  totalMeasurements: number;
}
