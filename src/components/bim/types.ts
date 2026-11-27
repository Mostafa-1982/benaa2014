export type BimDiscipline = 'structural' | 'architectural' | 'mep' | 'site';

export type BimCategory =
  | 'foundation'
  | 'pedestal'
  | 'tie_beam'
  | 'column'
  | 'beam'
  | 'slab'
  | 'wall'
  | 'door_window'
  | 'stair'
  | 'glass'
  | 'mep_hvac'
  | 'mep_plumbing'
  | 'mep_electrical'
  | 'site_grid';

export type BimLevelId =
  | 'foundation'
  | 'ground'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'roof'
  | (string & {});

export type BimVerificationStatus =
  | 'verified'      // تم التحقق المباشر من المخطط (أبعاد ومحاور ومناسيب مستخرجة من المصدر)
  | 'estimated'     // تم تقدير أبعاده هندسياً من سياق الرسم
  | 'missing_data'  // بياناته غير مكتملة بالمخطط (يستبعد من الاعتماد النهائي لـ BOQ)
  | 'needs_review'  // يحتاج إلى مراجعة وتأكيد مهندس المشروع أو معايرة المقياس
  | 'mismatch';     // يوجد اختلاف أو تعارض مع المخطط المرفق

export type BimSourceType =
  | 'ifc'
  | 'dxf'
  | 'dwg'
  | 'vector_pdf'
  | 'raster_image'
  | 'obj_gltf'
  | 'project_params'
  | 'manual_calibrated'
  | 'reference_preset';

export type BimElementConfidence = 'confirmed' | 'inferred' | 'unconfirmed';

export type BimElementProvenance =
  | 'source_geometry'
  | 'cv_raster_detected'
  | 'calibrated_envelope'
  | 'inferred_parametric'
  | 'engineer_approved';

export type ModelVerificationBadge =
  | 'BIM VERIFIED'
  | 'PARTIALLY EXTRACTED'
  | 'CALIBRATION REQUIRED'
  | 'HUMAN REVIEW REQUIRED'
  | 'EXTRACTION FAILED';

export type BuildingTypology =
  | 'villa_1f'
  | 'villa_2f'
  | 'villa_multi'
  | 'residential_building'
  | 'commercial_building'
  | 'admin_building'
  | 'industrial_building'
  | 'reference_frame'
  | 'custom';

export interface BimDimensions {
  length: number;  // in meters (X or length)
  width: number;   // in meters (Z or width)
  height: number;  // in meters (Y or height)
  thickness?: number; // in meters (for slabs/walls)
}

export interface BimVector3 {
  x: number;
  y: number;
  z: number;
}

export interface BimSlabVoid {
  offsetX: number;
  offsetZ: number;
  length: number;
  width: number;
}

export interface BimElement {
  id: string;
  name: string;
  nameEn: string;
  category: BimCategory;
  discipline: BimDiscipline;
  level: BimLevelId;
  levelElevation: number; // in meters
  gridRef: string;
  dimensions: BimDimensions;
  position: BimVector3; // in meters
  rotation?: BimVector3; // Euler radians
  volume: number; // in m³
  surfaceArea?: number; // net m² (after opening deductions)
  grossSurfaceArea?: number; // gross m² before opening deductions
  deductedOpeningAreaM2?: number; // total m² of openings deducted from wall
  material: string;
  concreteGrade?: string;
  rebarSpec?: string;
  formworkType?: string;
  complianceCode: string;
  status: BimVerificationStatus;
  drawingRef: string;
  properties: Record<string, string | number>;
  // Source traceability & reliability
  sourceType?: BimSourceType;
  confidence?: BimElementConfidence;
  provenance?: BimElementProvenance;
  engineerApproved?: boolean;
  engineerApprovedAt?: string;
  completenessPct?: number;
  boqConfirmed?: boolean;
  openingType?: 'door' | 'window' | 'curtain';
  parentWallId?: string;
  voidCutouts?: BimSlabVoid[];
  // 5D BIM <-> BOQ Linkage
  boqCategory?: string;
  unitRate?: number;
  estimatedCost?: number;
  boqItemId?: string;
  projectId?: string;
}

export interface BimLevel {
  id: BimLevelId;
  name: string;
  nameEn: string;
  elevation: number; // in meters
  storeyHeight: number; // in meters
}

export interface BimGridLine {
  tag: string;
  axis: 'X' | 'Z';
  coordinate: number; // in meters
  start: number;
  end: number;
}

export interface DrawingAuditIssue {
  id: string;
  elementId?: string;
  type: 'missing' | 'offset' | 'dimension' | 'level' | 'unverified';
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  resolved?: boolean;
}

export interface BimCalibrationData {
  hasReliableScale: boolean;
  scaleLabel?: string;
  metersPerUnit: number;
  targetLengthM?: number;
  targetWidthM?: number;
  floorCount?: number;
  storeyHeightM?: number;
  requiresUserCalibration: boolean;
  calibrationReason?: string;
  calibratedAt?: string;
  imagePreviewDataUrl?: string;
  imageAspectRatio?: number;
}

export interface DrawingAnalysisReport {
  drawingTitle: string;
  drawingSheetCode: string;
  sourceFile: string;
  analyzedAt: string;
  projectId?: string;
  projectName?: string;
  sourceType?: BimSourceType;
  modelVerificationStatus?: ModelVerificationBadge;
  buildingTypology?: BuildingTypology;
  storeysCount?: number;
  calibration?: BimCalibrationData;
  extractionNotes?: string[];
  overallDimensions: {
    length: number; // meters
    width: number;  // meters
    totalHeight: number; // meters
    aboveGroundHeight: number; // meters
    foundationDepth: number; // meters
  };
  grids: {
    xAxes: Array<{ tag: string; spacing: number; coord: number }>;
    zAxes: Array<{ tag: string; spacing: number; coord: number }>;
  };
  levels: BimLevel[];
  schedules: {
    columns: Array<{ tag: string; section: string; rebar: string; count: number; levels: string }>;
    foundations: Array<{ tag: string; section: string; depth: string; count: number; rebar: string }>;
    tieBeams: Array<{ tag: string; section: string; lengthTotal: number; rebar: string }>;
    beams: Array<{ tag: string; section: string; countPerFloor: number; rebar: string }>;
    slabs: Array<{ tag: string; thickness: number; rebarMesh: string; openingNote: string }>;
  };
  complianceScore: number; // 0 - 100%
  verifiedCount: number;
  estimatedCount: number;
  missingDataCount: number;
  needsReviewCount: number;
  mismatchCount: number;
  realVerificationRatio: number; // e.g. 64.8%
  totalElementsCount: number;
  provenanceBreakdown?: {
    sourceDataCount: number;
    cvDetectedCount: number;
    calibratedCount: number;
    inferredCount: number;
    engineerApprovedCount: number;
  };
  issues: DrawingAuditIssue[];
  clarificationsNeeded: string[];
}

export type BimRenderMode = 'pbr' | 'wireframe' | 'xray' | 'transparent';
export type BimCameraPreset = 'iso' | 'top' | 'front' | 'back' | 'left' | 'right';
export type BimSectionPlane = 'none' | 'x' | 'y' | 'z' | 'box';

export interface BimSectionBoxBounds {
  enabled: boolean;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface BimModelBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerY: number;
  centerZ: number;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  radius: number;
}
