import {
  DrawingAnalysisReport,
  BimElement,
  DrawingAuditIssue,
  BuildingTypology,
  BimSourceType,
  ModelVerificationBadge,
} from './types';
import {
  generateBimElementsFromDrawing,
  generateDrawingAnalysisReport,
} from './bimModelData';
import {
  parseIfcToBimModel,
  buildReportCounts,
  classifyModelVerificationStatus,
  buildProvenanceBreakdown,
  applyOpeningDeductions,
} from './ifcParser';
import {
  parseDxfDetailed,
  buildDxfToBimModel,
  parsePdfToBimModel,
  parseRasterImageToBimModel,
  parseDwgHonestModel,
  buildCalibratedEnvelopeModel,
} from './cadPdfParser';

export interface FileParseResult {
  fileName: string;
  fileType: 'pdf' | 'image' | 'dxf' | 'dwg' | 'ifc' | 'obj' | 'gltf';
  extractedText: string[];
  detectedLayers: string[];
  detectedEntitiesCount: number;
  parsedDetails?: {
    linesCount?: number;
    verticesCount?: number;
    facesCount?: number;
    ifcStoreysCount?: number;
    ifcColumnsCount?: number;
    ifcBeamsCount?: number;
    isVectorPdf?: boolean;
    requiresCalibration?: boolean;
    boundingBox?: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
  };
  report: DrawingAnalysisReport;
  generatedElements: BimElement[];
}

export interface AnalyzeDrawingOptions {
  loadReferencePreset?: boolean;
  calibrationOverride?: {
    lengthM: number;
    widthM: number;
    floorCount: number;
    storeyHeightM: number;
    typology?: BuildingTypology;
  };
}

/**
 * Real Parser for DXF (Drawing Exchange Format) ASCII files
 */
export function parseDxfContent(text: string): {
  layers: string[];
  entitiesCount: number;
  linesCount: number;
  textAnnotations: string[];
  boundingBox: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
} {
  const detailed = parseDxfDetailed(text);
  return {
    layers: detailed.layers,
    entitiesCount: detailed.entitiesCount,
    linesCount: detailed.linesCount,
    textAnnotations: detailed.textAnnotations,
    boundingBox: detailed.boundingBox,
  };
}

/**
 * Real Parser for Wavefront OBJ 3D files
 */
export function parseObjContent(text: string): {
  verticesCount: number;
  facesCount: number;
  normalsCount: number;
  boundingBox: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
} {
  const lines = text.split(/\r?\n/);
  let verticesCount = 0;
  let facesCount = 0;
  let normalsCount = 0;

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('v ')) {
      verticesCount++;
      const parts = trimmed.split(/\s+/).slice(1).map(Number);
      if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
        minX = Math.min(minX, parts[0]);
        maxX = Math.max(maxX, parts[0]);
        minY = Math.min(minY, parts[1]);
        maxY = Math.max(maxY, parts[1]);
        minZ = Math.min(minZ, parts[2]);
        maxZ = Math.max(maxZ, parts[2]);
      }
    } else if (trimmed.startsWith('f ')) {
      facesCount++;
    } else if (trimmed.startsWith('vn ')) {
      normalsCount++;
    }
  }

  if (!isFinite(minX)) {
    minX = 0; maxX = 12; minY = 0; maxY = 3.5; minZ = 0; maxZ = 10;
  }

  return {
    verticesCount,
    facesCount,
    normalsCount,
    boundingBox: { minX, maxX, minY, maxY, minZ, maxZ },
  };
}

/**
 * Real Parser for IFC (Industry Foundation Classes) STEP files
 * Strictly preserves actual storey count — never forces 4 storeys onto 1- or 2-storey models.
 */
export function parseIfcContent(text: string): {
  columnsCount: number;
  beamsCount: number;
  slabsCount: number;
  wallsCount: number;
  footingsCount: number;
  storeysCount: number;
  entitiesCount: number;
  schemaVersion: string;
} {
  const parsed = parseIfcToBimModel(text);
  return {
    columnsCount: parsed.columnsCount,
    beamsCount: parsed.beamsCount,
    slabsCount: parsed.slabsCount,
    wallsCount: parsed.wallsCount,
    footingsCount: parsed.footingsCount,
    storeysCount: parsed.storeysCount,
    entitiesCount: parsed.entitiesCount,
    schemaVersion: parsed.schemaVersion,
  };
}

/**
 * Validates that a BIM element has finite, positive physical geometry prior to engineer approval.
 */
export function canApproveBimElement(el: BimElement): { ok: boolean; reason?: string } {
  const { length, width, height } = el.dimensions || { length: 0, width: 0, height: 0 };
  if (
    !Number.isFinite(length) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    length <= 0 ||
    width <= 0 ||
    height <= 0
  ) {
    return { ok: false, reason: 'أبعاد العنصر غير مكتملة أو تساوي صفراً — لا يمكن اعتماده في BOQ' };
  }
  if (!Number.isFinite(el.volume) || el.volume < 0) {
    return { ok: false, reason: 'الحجم الهندسي للعنصر غير صالح' };
  }
  return { ok: true };
}

/**
 * Single-element Engineer Acceptance Gate:
 * Unlocks official BOQ sync exclusively for this reviewed element and stamps approval provenance/timestamp.
 */
export function approveBimElement(el: BimElement, approvedBy = 'Project Engineer'): BimElement {
  const validation = canApproveBimElement(el);
  if (!validation.ok) {
    throw new Error(validation.reason || 'Invalid BIM element geometry for approval');
  }
  const approvedAt = new Date().toISOString();
  return {
    ...el,
    status: 'verified',
    confidence: 'confirmed',
    boqConfirmed: true,
    engineerApproved: true,
    engineerApprovedAt: approvedAt,
    provenance: 'engineer_approved',
    completenessPct: 100,
    properties: {
      ...el.properties,
      'Engineer Approved': approvedBy,
      'Approved At': approvedAt,
    },
  };
}

/**
 * Recomputes all summary counts, provenance layers, and ModelVerificationBadge directly from current elements.
 */
export function recomputeReportFromElements(
  elements: BimElement[],
  report: DrawingAnalysisReport
): DrawingAnalysisReport {
  const counts = buildReportCounts(elements);
  const provenanceBreakdown = buildProvenanceBreakdown(elements);
  const modelVerificationStatus = classifyModelVerificationStatus(elements, {
    hasReliableScale: report.calibration?.hasReliableScale,
    requiresUserCalibration: report.calibration?.requiresUserCalibration,
  });

  return {
    ...report,
    ...counts,
    complianceScore: counts.realVerificationRatio,
    provenanceBreakdown,
    modelVerificationStatus,
  };
}

/**
 * Recalibrate an imported 2D PDF / Image / CAD / Project BIM model with confirmed metric dimensions & storey count.
 * STRICT ACCEPTANCE GATE: Manual calibration confirms envelope scale ONLY — NEVER auto-verifies inferred elements
 * or unlocks BOQ confirmation. Each element still requires source evidence or explicit engineer approval.
 */
export function recalibrateBimModel(params: {
  fileName: string;
  sourceType?: BimSourceType;
  lengthM: number;
  widthM: number;
  floorCount: number;
  storeyHeightM: number;
  typology?: BuildingTypology;
  projectId?: string;
  projectName?: string;
  existingElements?: BimElement[];
  imagePreviewDataUrl?: string;
  imageAspectRatio?: number;
}): { elements: BimElement[]; report: DrawingAnalysisReport } {
  const built = buildCalibratedEnvelopeModel({
    fileName: params.fileName,
    sourceType: params.sourceType || 'manual_calibrated',
    lengthM: params.lengthM,
    widthM: params.widthM,
    floorCount: params.floorCount,
    storeyHeightM: params.storeyHeightM,
    typology: params.typology,
    hasReliableScale: true,
    scaleLabel: `معايرة مقياس الرسم (${params.lengthM}م × ${params.widthM}م × ${params.floorCount} طابق — بانتظار اعتماد العناصر)`,
    verifiedStatus: 'needs_review',
    provenance: 'inferred_parametric',
    imagePreviewDataUrl: params.imagePreviewDataUrl,
    imageAspectRatio: params.imageAspectRatio,
    extractedNotes: [
      `بيانات المعايرة: الأبعاد ${params.lengthM}م × ${params.widthM}م، عدد الأدوار: ${params.floorCount}، ارتفاع الدور: ${params.storeyHeightM}م.`,
      'تنبيه بوابة القبول الهندسي: المعايرة اليدوية تضبط المقياس الكلي فقط ولا تُعد اعتماداً هندسياً أو كمياً (BOQ Confirmed = false) حتى مراجعة واعتماد العناصر بشكل مستقل.',
    ],
  });

  // Preserve any existing CV-detected raster walls by scaling them cleanly to calibrated metric bounds
  let mergedElements = built.elements;
  const existingCvWalls = (params.existingElements || []).filter(
    (el) => el.provenance === 'cv_raster_detected' && el.category === 'wall'
  );
  if (existingCvWalls.length >= 2) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const w of existingCvWalls) {
      minX = Math.min(minX, w.position.x - w.dimensions.length / 2);
      maxX = Math.max(maxX, w.position.x + w.dimensions.length / 2);
      minZ = Math.min(minZ, w.position.z - w.dimensions.width / 2);
      maxZ = Math.max(maxZ, w.position.z + w.dimensions.width / 2);
    }
    const oldSpanX = Math.max(1, maxX - minX);
    const oldSpanZ = Math.max(1, maxZ - minZ);
    const oldMidX = (minX + maxX) / 2;
    const oldMidZ = (minZ + maxZ) / 2;
    const scaleX = params.lengthM / oldSpanX;
    const scaleZ = params.widthM / oldSpanZ;
    const wallH = Number(Math.max(2.2, params.storeyHeightM - 0.2).toFixed(2));

    const scaledCvWalls: BimElement[] = existingCvWalls.map((w) => {
      const isHoriz = w.dimensions.length >= w.dimensions.width;
      const newLen = isHoriz
        ? Number(Math.max(0.5, w.dimensions.length * scaleX).toFixed(2))
        : 0.2;
      const newWid = isHoriz
        ? 0.2
        : Number(Math.max(0.5, w.dimensions.width * scaleZ).toFixed(2));
      const newX = Number(((w.position.x - oldMidX) * scaleX).toFixed(2));
      const newZ = Number(((w.position.z - oldMidZ) * scaleZ).toFixed(2));
      const grossArea = Number((Math.max(newLen, newWid) * wallH).toFixed(2));
      return {
        ...w,
        dimensions: { length: newLen, width: newWid, height: wallH },
        position: { x: newX, y: Number((wallH / 2).toFixed(3)), z: newZ },
        volume: Number((newLen * newWid * wallH).toFixed(3)),
        surfaceArea: grossArea,
        grossSurfaceArea: grossArea,
        status: 'needs_review',
        confidence: 'unconfirmed',
        provenance: 'cv_raster_detected',
        boqConfirmed: false,
        engineerApproved: false,
        engineerApprovedAt: undefined,
      };
    });

    // Replace synthetic ground-level perimeter walls with actual CV-detected walls
    const nonGroundPerimeter = built.elements.filter(
      (el) => !(el.level === 'ground' && el.category === 'wall')
    );
    mergedElements = applyOpeningDeductions([...scaledCvWalls, ...nonGroundPerimeter]);
  }

  const finalElements: BimElement[] = mergedElements.map((el) => ({
    ...el,
    projectId: params.projectId,
    boqConfirmed: el.engineerApproved === true ? true : false,
  }));

  if (built.report.calibration) {
    built.report.calibration.calibratedAt = new Date().toISOString();
    built.report.calibration.hasReliableScale = true;
    built.report.calibration.requiresUserCalibration = false;
    built.report.calibration.imagePreviewDataUrl = params.imagePreviewDataUrl;
    built.report.calibration.imageAspectRatio = params.imageAspectRatio;
  }

  const finalReport = recomputeReportFromElements(finalElements, {
    ...built.report,
    projectId: params.projectId,
    projectName: params.projectName,
  });

  return { elements: finalElements, report: finalReport };
}

/**
 * Source-Accurate Drawing Analyzer & CAD/BIM Parser
 * Processes IFC, DXF, DWG, OBJ/GLTF, Vector/Scanned PDF, and Raster Images authentically.
 * Rule: SOURCE DRAWING = BIM MODEL.
 */
export async function analyzeDrawingFile(
  file: File,
  options: AnalyzeDrawingOptions = {}
): Promise<FileParseResult> {
  const fileName = file.name;
  const extension = fileName.split('.').pop()?.toLowerCase() || '';

  let fileType: FileParseResult['fileType'] = 'image';
  if (extension === 'pdf') fileType = 'pdf';
  else if (extension === 'dxf') fileType = 'dxf';
  else if (extension === 'dwg') fileType = 'dwg';
  else if (extension === 'ifc') fileType = 'ifc';
  else if (extension === 'obj') fileType = 'obj';
  else if (extension === 'gltf' || extension === 'glb') fileType = 'gltf';

  // Explicit preset request for attached reference dataset only
  if (options.loadReferencePreset) {
    const baseReport = generateDrawingAnalysisReport();
    baseReport.sourceFile = `${fileName} (Reference Preset)`;
    baseReport.sourceType = 'reference_preset';
    const generatedElements = generateBimElementsFromDrawing();
    return {
      fileName,
      fileType,
      extractedText: [
        `تم تحميل النموذج المرجعي المعتمد: ${fileName}`,
        `24.0م × 12.0م — 4 طوابق خرسانية + أساسات (-1.20م إلى +12.00م)`,
      ],
      detectedLayers: ['S-COLS', 'S-BEAMS', 'S-SLABS', 'S-FOUNDATION', 'S-GRIDS', 'MEP-SYSTEMS'],
      detectedEntitiesCount: generatedElements.length,
      report: baseReport,
      generatedElements,
    };
  }

  // If caller already provided explicit user calibration values
  if (options.calibrationOverride) {
    const cal = recalibrateBimModel({
      fileName,
      lengthM: options.calibrationOverride.lengthM,
      widthM: options.calibrationOverride.widthM,
      floorCount: options.calibrationOverride.floorCount,
      storeyHeightM: options.calibrationOverride.storeyHeightM,
      typology: options.calibrationOverride.typology,
    });
    return {
      fileName,
      fileType,
      extractedText: cal.report.extractionNotes || [],
      detectedLayers: ['WALLS', 'COLUMNS', 'BEAMS', 'SLABS', 'OPENINGS'],
      detectedEntitiesCount: cal.elements.length,
      parsedDetails: { requiresCalibration: false },
      report: cal.report,
      generatedElements: cal.elements,
    };
  }

  let fileText = '';
  if (['dxf', 'obj', 'ifc', 'gltf'].includes(fileType)) {
    try {
      fileText = await file.text();
    } catch (e) {
      console.warn('Could not read file as text:', e);
    }
  }

  // 1. IFC STEP PARSER (True OpenBIM Geometry & Storeys)
  if (fileType === 'ifc' && fileText) {
    const ifc = parseIfcToBimModel(fileText, fileName);
    const detectedLayers = Array.from(new Set(ifc.elements.map((e) => e.category.toUpperCase())));
    return {
      fileName,
      fileType: 'ifc',
      extractedText: ifc.report.extractionNotes || [
        `إصدار IFC: ${ifc.schemaVersion}`,
        `عدد الطوابق المستخرجة فعلياً: ${ifc.storeysCount}`,
        `العناصر المستخرجة: ${ifc.elements.length} عنصر BIM`,
      ],
      detectedLayers: detectedLayers.length > 0 ? detectedLayers : ['IFCBUILDINGSTOREY'],
      detectedEntitiesCount: ifc.elements.length,
      parsedDetails: {
        ifcColumnsCount: ifc.columnsCount,
        ifcBeamsCount: ifc.beamsCount,
        ifcStoreysCount: ifc.storeysCount,
      },
      report: ifc.report,
      generatedElements: ifc.elements,
    };
  }

  // 2. DXF CAD PARSER (True CAD Coordinates & Layers)
  if (fileType === 'dxf' && fileText) {
    const dxfRes = buildDxfToBimModel(fileText, fileName);
    return {
      fileName,
      fileType: 'dxf',
      extractedText: dxfRes.report.extractionNotes || [],
      detectedLayers: dxfRes.parsed.layers.length > 0 ? dxfRes.parsed.layers : ['0'],
      detectedEntitiesCount: dxfRes.parsed.entitiesCount,
      parsedDetails: {
        linesCount: dxfRes.parsed.linesCount,
        boundingBox: dxfRes.parsed.boundingBox,
        requiresCalibration: dxfRes.report.calibration?.requiresUserCalibration,
      },
      report: dxfRes.report,
      generatedElements: dxfRes.elements,
    };
  }

  // 3. OBJ PARSER (True Vertex Bounding & Structure)
  if (fileType === 'obj' && fileText) {
    const obj = parseObjContent(fileText);
    const spanX = Math.max(2, Number((obj.boundingBox.maxX - obj.boundingBox.minX).toFixed(2)));
    const spanZ = Math.max(2, Number((obj.boundingBox.maxZ - obj.boundingBox.minZ).toFixed(2)));
    const spanY = Math.max(2.8, Number((obj.boundingBox.maxY - Math.min(0, obj.boundingBox.minY)).toFixed(2)));
    const floorCount = Math.max(1, Math.round(spanY / 3.2));
    const storeyH = Number((spanY / floorCount).toFixed(2));

    const built = buildCalibratedEnvelopeModel({
      fileName,
      sourceType: 'obj_gltf',
      lengthM: spanX,
      widthM: spanZ,
      floorCount,
      storeyHeightM: storeyH,
      hasReliableScale: true,
      scaleLabel: 'OBJ World Units',
      verifiedStatus: 'estimated',
      extractedNotes: [
        `تم استخراج ${obj.verticesCount} نقطة (Vertices) و ${obj.facesCount} وجه (Faces) من ملف OBJ.`,
        `الأبعاد الهندسية المقاسة من النقاط: ${spanX}م × ${spanZ}م × ارتفاع ${spanY}م (${floorCount} طابق).`,
      ],
    });
    built.report.modelVerificationStatus = 'PARTIALLY EXTRACTED';

    return {
      fileName,
      fileType: 'obj',
      extractedText: built.report.extractionNotes || [],
      detectedLayers: ['OBJ_Vertices', 'OBJ_Mesh_Bounds'],
      detectedEntitiesCount: obj.facesCount || obj.verticesCount,
      parsedDetails: {
        verticesCount: obj.verticesCount,
        facesCount: obj.facesCount,
        boundingBox: obj.boundingBox,
      },
      report: built.report,
      generatedElements: built.elements,
    };
  }

  // 4. DWG BINARY PARSER (Honest Human Review / Calibration Required)
  if (fileType === 'dwg') {
    const dwgRes = await parseDwgHonestModel(file);
    return {
      fileName,
      fileType: 'dwg',
      extractedText: dwgRes.report.extractionNotes || [],
      detectedLayers: ['DWG_BINARY_REVIEW_REQUIRED'],
      detectedEntitiesCount: dwgRes.elements.length,
      parsedDetails: { requiresCalibration: true },
      report: dwgRes.report,
      generatedElements: dwgRes.elements,
    };
  }

  // 5. PDF PARSER (Vector PDF vs Scanned Image PDF Detection)
  if (fileType === 'pdf') {
    const pdfRes = await parsePdfToBimModel(file);
    return {
      fileName,
      fileType: 'pdf',
      extractedText: pdfRes.report.extractionNotes || pdfRes.extractedTexts,
      detectedLayers: [
        pdfRes.isVectorPdf ? 'PDF_VECTOR_PATHS' : 'PDF_SCANNED_IMAGE',
        ...(pdfRes.extractedTexts.length > 0 ? ['PDF_TEXT_DIMENSIONS'] : []),
      ],
      detectedEntitiesCount: pdfRes.vectorOpsCount || pdfRes.elements.length,
      parsedDetails: {
        isVectorPdf: pdfRes.isVectorPdf,
        requiresCalibration: pdfRes.report.calibration?.requiresUserCalibration,
      },
      report: pdfRes.report,
      generatedElements: pdfRes.elements,
    };
  }

  // 6. RASTER IMAGE / GLTF (Contour Aspect + Mandatory Calibration Gate)
  const imgRes = await parseRasterImageToBimModel(file);
  return {
    fileName,
    fileType,
    extractedText: imgRes.report.extractionNotes || [],
    detectedLayers: ['RASTER_CONTOUR_PROXY', 'CALIBRATION_REQUIRED'],
    detectedEntitiesCount: imgRes.elements.length,
    parsedDetails: { requiresCalibration: true },
    report: imgRes.report,
    generatedElements: imgRes.elements,
  };
}

/**
 * Dynamic Engineering Audit Engine
 * Compares any BIM model (1-storey villa, G+1, IFC tower, DXF plan, etc.)
 * honestly against its own source DrawingAnalysisReport — ZERO hardcoded 60-col / 88-beam assumptions!
 */
export function auditModelAgainstDrawing(
  elements: BimElement[],
  drawingReport: DrawingAnalysisReport
): {
  complianceScore: number;
  totalChecked: number;
  verifiedCount: number;
  estimatedCount: number;
  missingDataCount: number;
  needsReviewCount: number;
  mismatchCount: number;
  realVerificationRatio: number;
  modelVerificationStatus: ModelVerificationBadge;
  discrepancies: DrawingAuditIssue[];
  checkedChecklist: Array<{ name: string; status: 'ok' | 'issue' | 'estimated'; details: string; categoryStatus: string }>;
} {
  const issues: DrawingAuditIssue[] = [];
  const checklist: Array<{ name: string; status: 'ok' | 'issue' | 'estimated'; details: string; categoryStatus: string }> = [];

  const counts = buildReportCounts(elements);
  const missingDataCount = Math.max(counts.missingDataCount, drawingReport.missingDataCount || 0);
  const needsReviewCount = Math.max(counts.needsReviewCount, drawingReport.needsReviewCount || 0);
  let mismatchCount = counts.mismatchCount;

  // 1. Dynamic Levels & Elevations Audit
  const reportLevels = drawingReport.levels || [];
  const distinctLevelIds = new Set(elements.map((e) => e.level));
  const distinctElevs = new Set(elements.map((e) => Number(e.levelElevation.toFixed(1))));
  const storeys = drawingReport.storeysCount || Math.max(1, reportLevels.filter((l) => l.id !== 'foundation' && l.id !== 'roof').length);

  if (distinctLevelIds.size >= Math.max(1, reportLevels.length - 1) || distinctElevs.size >= 1) {
    checklist.push({
      name: 'عدد الطوابق والمناسيب الرأسية (Levels & Storeys)',
      status: drawingReport.calibration?.requiresUserCalibration ? 'estimated' : 'ok',
      details: `${storeys} طابق/طوابق بإجمالي ${reportLevels.length} مناسيب (أعلى منسوب +${drawingReport.overallDimensions.aboveGroundHeight.toFixed(2)}م)`,
      categoryStatus: drawingReport.calibration?.requiresUserCalibration ? 'Needs Calibration' : 'Matched to Source',
    });
  } else {
    mismatchCount++;
    issues.push({
      id: 'AUD-LVL-01',
      type: 'level',
      title: 'نقص في تمثيل مناسيب الطوابق',
      description: 'بعض المناسيب المعرفة في التقرير الهندسي لا تحتوي على عناصر ثلاثية الأبعاد.',
      severity: 'high',
    });
    checklist.push({
      name: 'عدد الطوابق والمناسيب الرأسية',
      status: 'issue',
      details: 'بعض الطوابق غير ممثلة هندسياً',
      categoryStatus: 'Mismatch',
    });
  }

  // 2. Dynamic Grid & Overall Footprint Audit
  const xCount = drawingReport.grids?.xAxes?.length || 0;
  const zCount = drawingReport.grids?.zAxes?.length || 0;
  checklist.push({
    name: 'الأبعاد الخارجية وشبكة المحاور (Footprint & Grids)',
    status: drawingReport.calibration?.hasReliableScale === false ? 'estimated' : 'ok',
    details: `أبعاد المبنى: ${drawingReport.overallDimensions.length.toFixed(2)}م × ${drawingReport.overallDimensions.width.toFixed(2)}م | محاور: ${xCount} في X و ${zCount} في Z`,
    categoryStatus:
      drawingReport.calibration?.hasReliableScale === false
        ? 'Calibration Required (بانتظار معايرة المقياس)'
        : 'Extracted Dimensions',
  });

  // 3. Structural Elements & Footings/Rebar Audit (Dynamic Counts)
  const columns = elements.filter((e) => e.category === 'column');
  const footings = elements.filter((e) => e.category === 'foundation');
  const beams = elements.filter((e) => e.category === 'beam' || e.category === 'tie_beam');
  const slabs = elements.filter((e) => e.category === 'slab');

  checklist.push({
    name: 'الأعمدة والجسور والبلاطات الخرسانية (Structural Frame)',
    status: columns.length > 0 && columns.every((c) => c.status === 'verified') ? 'ok' : 'estimated',
    details: `تم رصد: ${columns.length} عمود، ${beams.length} جسر/ميدة، و ${slabs.length} بلاطة ضمن المناسيب المعتمدة.`,
    categoryStatus:
      columns.length > 0 && columns.every((c) => c.status === 'verified')
        ? 'Verified Elements'
        : 'Estimated / Pending Structural Verification',
  });

  const footingsEstimated = footings.length === 0 || footings.some((f) => f.status !== 'verified');
  checklist.push({
    name: 'القواعد المنفصلة وجداول التسليح (Foundations & Rebar Schedule)',
    status: footingsEstimated ? 'estimated' : 'ok',
    details:
      footings.length > 0
        ? `تم رصد ${footings.length} قاعدة أساسات — ${footingsEstimated ? 'أبعاد القواعد وتفريد حديد التسليح مقدرة هندسياً بانتظار جدول S-01/S-02' : 'مستخرجة مباشرة من المصدر'}.`
        : 'لا توجد قواعد أساسات صريحة في ملف المصدر — يلزم مراجعة جدول الأساسات.',
    categoryStatus: footingsEstimated ? 'Estimated / Needs Rebar Schedule' : 'Verified Foundations',
  });

  // 4. Architectural Walls, Openings & MEP Audit
  const walls = elements.filter((e) => e.category === 'wall' || e.category === 'glass');
  const openings = elements.filter((e) => e.category === 'door_window');
  const mepItems = elements.filter((e) => e.discipline === 'mep');
  const mepOrArchEstimated =
    walls.some((w) => w.status !== 'verified') || mepItems.some((m) => m.status !== 'verified');
  checklist.push({
    name: 'الجدران والأبواب والأنظمة الكهروميكانيكية (Architectural & MEP)',
    status: walls.length > 0 && !mepOrArchEstimated ? 'ok' : 'estimated',
    details: `${walls.length} جدار/واجهة، ${openings.length} فتحات، و ${mepItems.length} عناصر MEP.`,
    categoryStatus: mepOrArchEstimated ? 'Estimated Concept (مقدر جزئياً)' : 'Present & Verified',
  });

  // 5. BOQ Confirmation & Source Gate
  const unconfirmedCount = elements.filter(
    (e) => e.boqConfirmed === false || e.status !== 'verified'
  ).length;
  checklist.push({
    name: 'جاهزية الاعتماد المالي وحصر الكميات (BOQ Gate)',
    status: unconfirmedCount === 0 && elements.length > 0 ? 'ok' : 'issue',
    details:
      unconfirmedCount === 0 && elements.length > 0
        ? 'كافة العناصر مؤكدة وجاهزة للترحيل النهائي إلى جدول حصر الكميات BOQ.'
        : elements.length === 0
        ? 'تعذر استخراج عناصر صالحة — جدول BOQ مغلق بالكامل.'
        : `يوجد ${unconfirmedCount} عنصر غير مؤكد (يحتاج معايرة أو اعتماداً مستقلاً من المهندس قبل الترحيل إلى BOQ الرسمي).`,
    categoryStatus: unconfirmedCount === 0 && elements.length > 0 ? 'BOQ Confirmed' : 'Unconfirmed Items Held',
  });

  // Always compute model reliability dynamically from current elements & calibration (never bypass via cached badge or 80% threshold)
  const modelVerificationStatus: ModelVerificationBadge = classifyModelVerificationStatus(elements, {
    hasReliableScale: drawingReport.calibration?.hasReliableScale,
    requiresUserCalibration: drawingReport.calibration?.requiresUserCalibration,
  });

  return {
    complianceScore: counts.realVerificationRatio,
    totalChecked: elements.length,
    verifiedCount: counts.verifiedCount,
    estimatedCount: counts.estimatedCount,
    missingDataCount,
    needsReviewCount,
    mismatchCount,
    realVerificationRatio: counts.realVerificationRatio,
    modelVerificationStatus,
    discrepancies: issues,
    checkedChecklist: checklist,
  };
}
