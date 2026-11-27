import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import {
  PdfMeasurementItem,
  PdfMeasurementTool,
  PdfTakeoffCategory,
  PdfPoint,
  PdfScaleCalibration
} from './types';
import { TAKEOFF_CATEGORIES_MAP } from './categories';
import {
  distanceInPdfPoints,
  pdfPointsToMeters,
  calculatePolylineLength,
  calculatePolygonArea,
  calculateCentroid,
  computeTakeoffQuantity,
  nativePdfPointToRotated,
  rotatedPointToNativePdf,
  getViewBoxDimensions,
  calculateCalibrationFromPoints
} from './pdfMeasurementMath';
import { Check, X, Scale } from 'lucide-react';

interface PdfMeasurementOverlayProps {
  pageNumber: number;
  pageWidthPt: number;
  pageHeightPt: number;
  scale: number;
  rotation: number;
  activeTool: PdfMeasurementTool;
  activeCategory: PdfTakeoffCategory;
  calibration: PdfScaleCalibration;
  measurements: PdfMeasurementItem[];
  selectedMeasurementId: string | null;
  onSelectMeasurement: (id: string | null) => void;
  onAddMeasurement: (item: Omit<PdfMeasurementItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateMeasurement: (id: string, updates: Partial<PdfMeasurementItem>) => void;
  onApplyCalibration?: (newCalib: PdfScaleCalibration) => void;
  heightOrThickness: number;
}

export const PdfMeasurementOverlay: React.FC<PdfMeasurementOverlayProps> = ({
  pageNumber,
  pageWidthPt,
  pageHeightPt,
  scale: _scale,
  rotation,
  activeTool,
  activeCategory,
  calibration,
  measurements,
  selectedMeasurementId,
  onSelectMeasurement,
  onAddMeasurement,
  onUpdateMeasurement,
  onApplyCalibration,
  heightOrThickness,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  // In-progress drafting points in CANONICAL UNROTATED NATIVE PDF points
  const [draftPoints, setDraftPoints] = useState<PdfPoint[]>([]);
  const [currentCursorPt, setCurrentCursorPt] = useState<PdfPoint | null>(null);

  // Calibration interactive 2-point state
  const [calibrationPoints, setCalibrationPoints] = useState<PdfPoint[]>([]);
  const [showCalibrationInputModal, setShowCalibrationInputModal] = useState<boolean>(false);
  const [knownDistanceInput, setKnownDistanceInput] = useState<string>('5.0');
  const [calibrationError, setCalibrationError] = useState<string | null>(null);

  // Dragging vertex state
  const [draggingVertex, setDraggingVertex] = useState<{
    measurementId: string;
    pointIndex: number;
  } | null>(null);

  const currentCategory = TAKEOFF_CATEGORIES_MAP[activeCategory] || TAKEOFF_CATEGORIES_MAP.concrete;
  const ppm = calibration.pointsPerMeter > 0 ? calibration.pointsPerMeter : 28.3465;

  // ViewBox dimensions accounting for 90/270 degree rotation
  const { viewBoxWidth, viewBoxHeight } = useMemo(() => {
    return getViewBoxDimensions(pageWidthPt, pageHeightPt, rotation);
  }, [pageWidthPt, pageHeightPt, rotation]);

  /**
   * RIGOROUS COORDINATE CONVERSION:
   * Screen Pixel -> SVG Local Coordinate (CTM.inverse()) -> Canonical Unrotated Native PDF Point (72 DPI)
   * This guarantees 100% invariance across all zoom levels, pan offsets, and 0/90/180/270 rotations!
   */
  const getPdfCoordinates = useCallback((e: React.MouseEvent): PdfPoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const transformed = pt.matrixTransform(ctm.inverse());

    // SVG local coordinate in rotated viewport
    const localRotated: PdfPoint = {
      x: Number(transformed.x.toFixed(2)),
      y: Number(transformed.y.toFixed(2)),
    };

    // Transform into unrotated native PDF canonical coordinates
    return rotatedPointToNativePdf(localRotated, rotation, pageWidthPt, pageHeightPt);
  }, [rotation, pageWidthPt, pageHeightPt]);

  /**
   * Forward conversion: Native PDF Point -> Rotated ViewBox coordinate for SVG rendering
   */
  const toSvgPt = useCallback((pt: PdfPoint): PdfPoint => {
    return nativePdfPointToRotated(pt, rotation, pageWidthPt, pageHeightPt);
  }, [rotation, pageWidthPt, pageHeightPt]);

  // Finish and save current drafting shape
  const finalizeDraft = useCallback(() => {
    if (draftPoints.length === 0) return;

    let pointsToSave = [...draftPoints];

    // Minimum points check
    if (activeTool === 'linear' || activeTool === 'polyline' || activeTool === 'perimeter') {
      if (pointsToSave.length < 2) {
        setDraftPoints([]);
        return;
      }
    } else if (activeTool === 'area' || activeTool === 'polygon' || activeTool === 'volume') {
      if (pointsToSave.length < 3) {
        setDraftPoints([]);
        return;
      }
    } else if (activeTool === 'rectangle') {
      if (pointsToSave.length < 2) {
        setDraftPoints([]);
        return;
      }
      const p1 = pointsToSave[0];
      const p2 = pointsToSave[1];
      pointsToSave = [
        p1,
        { x: p2.x, y: p1.y },
        p2,
        { x: p1.x, y: p2.y },
      ];
    } else if (activeTool === 'count') {
      if (pointsToSave.length === 0) return;
    }

    const { quantity, unit, perimeterMeters } = computeTakeoffQuantity(
      activeTool,
      pointsToSave,
      ppm,
      heightOrThickness
    );

    const nameMap: Record<PdfMeasurementTool, string> = {
      select: 'تحديد',
      calibrate: 'معايرة',
      linear: `طول ${currentCategory.nameAr}`,
      polyline: `مسار خطي ${currentCategory.nameAr}`,
      area: `مساحة ${currentCategory.nameAr}`,
      polygon: `مضلع ${currentCategory.nameAr}`,
      rectangle: `مستطيل ${currentCategory.nameAr}`,
      perimeter: `محيط ${currentCategory.nameAr}`,
      volume: `حجم ${currentCategory.nameAr}`,
      count: `عدد عناصر ${currentCategory.nameAr}`,
    };

    onAddMeasurement({
      pageNumber,
      name: `${nameMap[activeTool]} #${measurements.length + 1}`,
      category: activeCategory,
      toolType: activeTool,
      pdfPoints: pointsToSave,
      quantity,
      unit,
      perimeterMeters,
      heightOrThickness: (activeTool === 'volume' || currentCategory.defaultHeight) ? heightOrThickness : undefined,
      color: currentCategory.color,
      isDemo: false, // User-created measurements are real takeoffs
      isUncalibrated: !calibration.calibrated,
      description: `حصر هندسي ${currentCategory.nameAr} - صفحة ${pageNumber}`,
    });

    setDraftPoints([]);
    setCurrentCursorPt(null);
  }, [
    draftPoints,
    activeTool,
    activeCategory,
    currentCategory,
    ppm,
    heightOrThickness,
    pageNumber,
    measurements.length,
    onAddMeasurement,
  ]);

  // Click handler on the SVG layer
  const handleClick = (e: React.MouseEvent) => {
    if (activeTool === 'select') return;

    const pt = getPdfCoordinates(e);
    if (!pt) return;

    // 1. INTERACTIVE 2-POINT SCALE CALIBRATION
    if (activeTool === 'calibrate') {
      if (calibrationPoints.length === 0) {
        setCalibrationPoints([pt]);
      } else if (calibrationPoints.length === 1) {
        setCalibrationPoints([calibrationPoints[0], pt]);
        setShowCalibrationInputModal(true);
      }
      return;
    }

    // 2. COUNT TOOL
    if (activeTool === 'count') {
      onAddMeasurement({
        pageNumber,
        name: `عنصر ${currentCategory.nameAr} #${measurements.length + 1}`,
        category: activeCategory,
        toolType: 'count',
        pdfPoints: [pt],
        quantity: 1,
        unit: 'units',
        color: currentCategory.color,
        isDemo: false,
        isUncalibrated: !calibration.calibrated,
      });
      return;
    }

    // 3. RECTANGLE TOOL
    if (activeTool === 'rectangle') {
      if (draftPoints.length === 0) {
        setDraftPoints([pt]);
      } else {
        const p1 = draftPoints[0];
        const p2 = pt;
        const rectPoints = [
          p1,
          { x: p2.x, y: p1.y },
          p2,
          { x: p1.x, y: p2.y },
        ];
        const { quantity, unit, perimeterMeters } = computeTakeoffQuantity('rectangle', rectPoints, ppm, heightOrThickness);
        onAddMeasurement({
          pageNumber,
          name: `مستطيل ${currentCategory.nameAr} #${measurements.length + 1}`,
          category: activeCategory,
          toolType: 'rectangle',
          pdfPoints: rectPoints,
          quantity,
          unit,
          perimeterMeters,
          color: currentCategory.color,
          isDemo: false,
          isUncalibrated: !calibration.calibrated,
        });
        setDraftPoints([]);
        setCurrentCursorPt(null);
      }
      return;
    }

    // 4. POLYGON / AREA / VOLUME AUTO-CLOSE DETECTION
    if (draftPoints.length >= 3 && (activeTool === 'area' || activeTool === 'polygon' || activeTool === 'volume')) {
      const firstPt = draftPoints[0];
      const distToStart = distanceInPdfPoints(pt, firstPt);
      // If within 15 PDF points, auto-close!
      if (distToStart < 15) {
        finalizeDraft();
        return;
      }
    }

    setDraftPoints((prev) => [...prev, pt]);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const pt = getPdfCoordinates(e);
    if (!pt) return;

    if (draggingVertex) {
      // Modify ONLY the target measurement vertex, strictly isolating all other records
      const { measurementId, pointIndex } = draggingVertex;
      const targetMeas = measurements.find((m) => m.id === measurementId);
      if (targetMeas) {
        const updatedPoints = [...targetMeas.pdfPoints];
        updatedPoints[pointIndex] = pt;
        const { quantity, unit, perimeterMeters } = computeTakeoffQuantity(
          targetMeas.toolType,
          updatedPoints,
          ppm,
          targetMeas.heightOrThickness
        );
        onUpdateMeasurement(measurementId, {
          pdfPoints: updatedPoints,
          quantity,
          unit,
          perimeterMeters,
        });
      }
      return;
    }

    if (draftPoints.length > 0 || (activeTool === 'calibrate' && calibrationPoints.length === 1)) {
      setCurrentCursorPt(pt);
    }
  };

  const handleMouseUp = () => {
    if (draggingVertex) {
      setDraggingVertex(null);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeTool !== 'select' && activeTool !== 'calibrate') {
      finalizeDraft();
    }
  };

  // Keyboard shortcut: Enter to finish, Escape to cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        finalizeDraft();
      } else if (e.key === 'Escape') {
        setDraftPoints([]);
        setCalibrationPoints([]);
        setCurrentCursorPt(null);
        setDraggingVertex(null);
        setShowCalibrationInputModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finalizeDraft]);

  // Complete interactive calibration
  const handleConfirmCalibration = () => {
    const dist = parseFloat(knownDistanceInput);
    if (isNaN(dist) || dist <= 0) {
      setCalibrationError('يرجى إدخال مسافة حقيقية موجبة أكبر من الصفر (بالمتر)');
      return;
    }
    if (calibrationPoints.length < 2) return;

    try {
      const { pointsPerMeter, distancePoints } = calculateCalibrationFromPoints(
        calibrationPoints[0],
        calibrationPoints[1],
        dist
      );

      if (onApplyCalibration) {
        onApplyCalibration({
          pointsPerMeter,
          calibrated: true,
          presetRatio: `معايرة (${dist}m)`,
          knownDistanceMeters: dist,
          measuredPointsDistance: distancePoints,
          calibratedAt: new Date().toISOString(),
        });
      }

      setCalibrationPoints([]);
      setShowCalibrationInputModal(false);
      setCalibrationError(null);
    } catch (err: any) {
      setCalibrationError(err?.message || 'خطأ في حساب المقياس');
    }
  };

  // Filter measurements for this page
  const pageMeasurements = measurements.filter((m) => m.pageNumber === pageNumber);

  // In-progress quantity display calculation
  let inProgressQtyDisplay = '';
  if (draftPoints.length > 0 && currentCursorPt) {
    const previewPoints = [...draftPoints, currentCursorPt];
    if (activeTool === 'linear' || activeTool === 'polyline' || activeTool === 'perimeter') {
      const len = calculatePolylineLength(previewPoints, ppm);
      inProgressQtyDisplay = `${len} م`;
    } else if (activeTool === 'area' || activeTool === 'polygon' || activeTool === 'volume') {
      const area = calculatePolygonArea(previewPoints, ppm);
      inProgressQtyDisplay = `${area} م²`;
    }
  }

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-auto">
      {/* SVG Canvas overlay using viewBox that adapts to rotation (W, H vs H, W) */}
      <svg
        ref={svgRef}
        className="w-full h-full block"
        viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        style={{
          cursor: activeTool === 'select' ? 'default' : 'crosshair',
        }}
      >
        <defs>
          <filter id={`glow-${pageNumber}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. RENDER SAVED MEASUREMENTS WITH ROTATION TRANSFORM */}
        {pageMeasurements.map((meas) => {
          const isSelected = meas.id === selectedMeasurementId;
          // Transform native points to SVG rotated coordinates
          const svgPoints = meas.pdfPoints.map(toSvgPt);
          const pointsStr = svgPoints.map((p) => `${p.x},${p.y}`).join(' ');
          const centroidSvg = calculateCentroid(svgPoints);

          return (
            <g
              key={meas.id}
              className="cursor-pointer group"
              onClick={(e) => {
                e.stopPropagation();
                if (activeTool === 'select') {
                  onSelectMeasurement(meas.id);
                }
              }}
            >
              {/* Linear / Polyline / Perimeter */}
              {(meas.toolType === 'linear' || meas.toolType === 'polyline' || meas.toolType === 'perimeter') && (
                <>
                  <polyline
                    points={pointsStr}
                    fill="none"
                    stroke={meas.color}
                    strokeWidth={isSelected ? 5 : 3.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={meas.isDemo ? '8 4' : isSelected ? '6 3' : 'none'}
                    filter={isSelected ? `url(#glow-${pageNumber})` : undefined}
                    opacity={isSelected ? 1 : 0.88}
                  />

                  {/* Segment dimension labels */}
                  {svgPoints.map((pt, idx) => {
                    if (idx === 0) return null;
                    const prevPt = svgPoints[idx - 1];
                    const midX = (prevPt.x + pt.x) / 2;
                    const midY = (prevPt.y + pt.y) / 2;
                    const nativeP1 = meas.pdfPoints[idx - 1];
                    const nativeP2 = meas.pdfPoints[idx];
                    const segDist = pdfPointsToMeters(distanceInPdfPoints(nativeP1, nativeP2), ppm);

                    return (
                      <g key={idx}>
                        <rect
                          x={midX - 18}
                          y={midY - 9}
                          width="36"
                          height="16"
                          rx="4"
                          fill="#0f172a"
                          fillOpacity="0.9"
                          stroke={meas.color}
                          strokeWidth="1"
                        />
                        <text
                          x={midX}
                          y={midY + 1}
                          fill="#ffffff"
                          fontSize="9.5"
                          fontWeight="bold"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className="font-mono select-none pointer-events-none"
                        >
                          {segDist}m
                        </text>
                      </g>
                    );
                  })}
                </>
              )}

              {/* Area / Polygon / Rectangle / Volume */}
              {(meas.toolType === 'area' ||
                meas.toolType === 'polygon' ||
                meas.toolType === 'rectangle' ||
                meas.toolType === 'volume') && (
                <>
                  <polygon
                    points={pointsStr}
                    fill={meas.color}
                    fillOpacity={isSelected ? 0.45 : meas.isDemo ? 0.18 : 0.28}
                    stroke={meas.color}
                    strokeWidth={isSelected ? 4 : 2.5}
                    strokeDasharray={meas.isDemo ? '6 3' : 'none'}
                    strokeLinejoin="round"
                    filter={isSelected ? `url(#glow-${pageNumber})` : undefined}
                  />

                  {/* Centered Area Label Badge with Demo indicator */}
                  <g transform={`translate(${centroidSvg.x}, ${centroidSvg.y})`}>
                    <rect
                      x={meas.isDemo ? -46 : -38}
                      y="-12"
                      width={meas.isDemo ? 92 : 76}
                      height="24"
                      rx="4"
                      fill="#0f172a"
                      fillOpacity="0.92"
                      stroke={meas.color}
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="3"
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="bold"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="font-mono select-none pointer-events-none"
                    >
                      {meas.quantity} {meas.unit} {meas.isDemo ? '★' : ''}
                    </text>
                  </g>
                </>
              )}

              {/* Count Marker */}
              {meas.toolType === 'count' && svgPoints.map((pt, idx) => (
                <g key={idx} transform={`translate(${pt.x}, ${pt.y})`}>
                  <circle
                    r={isSelected ? 14 : 11}
                    fill={meas.color}
                    fillOpacity="0.88"
                    stroke="#ffffff"
                    strokeWidth="2"
                    filter={isSelected ? `url(#glow-${pageNumber})` : undefined}
                  />
                  <text
                    x="0"
                    y="1"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="font-mono select-none pointer-events-none"
                  >
                    #{idx + 1}
                  </text>
                </g>
              ))}

              {/* Interactive Vertex Handles (when selected) */}
              {isSelected &&
                svgPoints.map((pt, pIdx) => (
                  <circle
                    key={pIdx}
                    cx={pt.x}
                    cy={pt.y}
                    r={6.5}
                    fill="#ffffff"
                    stroke={meas.color}
                    strokeWidth="2.5"
                    className="cursor-move hover:scale-125 transition-transform"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setDraggingVertex({ measurementId: meas.id, pointIndex: pIdx });
                    }}
                  />
                ))}
            </g>
          );
        })}

        {/* 2. IN-PROGRESS DRAFTING SHAPE OVERLAY */}
        {draftPoints.length > 0 && (
          <g className="pointer-events-none">
            {/* Rectangle preview */}
            {activeTool === 'rectangle' && currentCursorPt && (
              (() => {
                const p1 = toSvgPt(draftPoints[0]);
                const p2 = toSvgPt(currentCursorPt);
                return (
                  <polygon
                    points={`${p1.x},${p1.y} ${p2.x},${p1.y} ${p2.x},${p2.y} ${p1.x},${p2.y}`}
                    fill={currentCategory.color}
                    fillOpacity="0.3"
                    stroke={currentCategory.color}
                    strokeWidth="2.5"
                    strokeDasharray="5 3"
                  />
                );
              })()
            )}

            {/* Polygon / Area / Volume preview */}
            {(activeTool === 'area' || activeTool === 'polygon' || activeTool === 'volume') && (
              <polygon
                points={[...draftPoints, currentCursorPt || draftPoints[draftPoints.length - 1]]
                  .map(toSvgPt)
                  .map((p) => `${p.x},${p.y}`)
                  .join(' ')}
                fill={currentCategory.color}
                fillOpacity="0.25"
                stroke={currentCategory.color}
                strokeWidth="2.5"
                strokeDasharray="5 3"
              />
            )}

            {/* Linear / Polyline preview */}
            {(activeTool === 'linear' || activeTool === 'polyline' || activeTool === 'perimeter') && (
              <polyline
                points={[...draftPoints, currentCursorPt || draftPoints[draftPoints.length - 1]]
                  .map(toSvgPt)
                  .map((p) => `${p.x},${p.y}`)
                  .join(' ')}
                fill="none"
                stroke={currentCategory.color}
                strokeWidth="3"
                strokeDasharray="6 3"
              />
            )}

            {/* Placed draft points markers */}
            {draftPoints.map(toSvgPt).map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r={5}
                fill={idx === 0 ? '#10b981' : '#ffffff'}
                stroke={currentCategory.color}
                strokeWidth="2"
              />
            ))}

            {/* First point snap target ring for polygon closing */}
            {draftPoints.length >= 3 && (activeTool === 'area' || activeTool === 'polygon' || activeTool === 'volume') && (
              <circle
                cx={toSvgPt(draftPoints[0]).x}
                cy={toSvgPt(draftPoints[0]).y}
                r={13}
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                strokeDasharray="3 3"
                className="animate-pulse"
              />
            )}
          </g>
        )}

        {/* 3. INTERACTIVE CALIBRATION OVERLAY */}
        {activeTool === 'calibrate' && (
          <g>
            {calibrationPoints.length >= 1 && (
              <circle
                cx={toSvgPt(calibrationPoints[0]).x}
                cy={toSvgPt(calibrationPoints[0]).y}
                r={8}
                fill="#06b6d4"
                stroke="#ffffff"
                strokeWidth="2"
                className="animate-ping"
              />
            )}
            {calibrationPoints.length === 1 && currentCursorPt && (
              <line
                x1={toSvgPt(calibrationPoints[0]).x}
                y1={toSvgPt(calibrationPoints[0]).y}
                x2={toSvgPt(currentCursorPt).x}
                y2={toSvgPt(currentCursorPt).y}
                stroke="#06b6d4"
                strokeWidth="2.5"
                strokeDasharray="4 2"
              />
            )}
            {calibrationPoints.length === 2 && (
              <line
                x1={toSvgPt(calibrationPoints[0]).x}
                y1={toSvgPt(calibrationPoints[0]).y}
                x2={toSvgPt(calibrationPoints[1]).x}
                y2={toSvgPt(calibrationPoints[1]).y}
                stroke="#06b6d4"
                strokeWidth="3"
              />
            )}
          </g>
        )}
      </svg>

      {/* 4. FLOATING DRAFTING ACTION BADGE */}
      {draftPoints.length > 0 && (
        <div className="absolute top-4 left-4 z-30 flex items-center gap-3 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-cyan-500/60 shadow-2xl text-slate-100 text-xs animate-fade-in">
          <div
            className="w-3.5 h-3.5 rounded-full shrink-0 animate-pulse"
            style={{ backgroundColor: currentCategory.color }}
          />
          <div>
            <div className="font-bold text-white flex items-center gap-1.5">
              <span>{currentCategory.nameAr}</span>
              <span className="text-[11px] text-cyan-400 font-mono">({draftPoints.length} نقطة)</span>
            </div>
            {inProgressQtyDisplay && (
              <div className="text-[11px] text-amber-300 font-mono mt-0.5 font-bold">
                الكمية المحسوبة: {inProgressQtyDisplay}
              </div>
            )}
            <div className="text-[10px] text-slate-400 mt-0.5">
              انقر لإضافة نقاط • انقر نقراً مزدوجاً أو Enter للإكمال • Esc للإلغاء
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-2">
            <button
              onClick={finalizeDraft}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 shadow-md transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>اعتماد</span>
            </button>
            <button
              onClick={() => {
                setDraftPoints([]);
                setCurrentCursorPt(null);
              }}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-900 text-slate-400 hover:text-rose-200 transition"
              title="إلغاء القياس (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 5. INTERACTIVE CALIBRATION PROMPT BANNER */}
      {activeTool === 'calibrate' && (
        <div className="absolute top-4 inset-x-4 max-w-md mx-auto z-40 bg-slate-900/95 border border-cyan-400/80 rounded-2xl p-3.5 shadow-2xl text-slate-100 backdrop-blur-md animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-cyan-400 animate-pulse" />
              <div>
                <h4 className="text-xs font-bold text-white">معايرة تفاعلية بالمسافة المعلومة</h4>
                <p className="text-[11px] text-slate-300">
                  {calibrationPoints.length === 0 && 'انقر على النقطة الأولى لبُعد معلوم على المخطط (مثل خط شبكة أو باب)'}
                  {calibrationPoints.length === 1 && 'انقر على النقطة الثانية لإكمال خط المعايرة'}
                  {calibrationPoints.length === 2 && 'تم التقاط النقطتين بنجاح'}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setCalibrationPoints([]);
                setShowCalibrationInputModal(false);
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 6. MODAL TO ENTER REAL-WORLD DISTANCE FOR CALIBRATION */}
      {showCalibrationInputModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm select-none animate-fade-in">
          <div className="bg-slate-900 border border-cyan-500 rounded-2xl shadow-2xl w-full max-w-sm p-5 text-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <Scale className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">إدخال البعد الحقيقي للمعايرة</h3>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              أدخل الطول الحقيقي للخط الذي تم اختياره على المخطط بالمتر:
            </p>

            <div className="flex items-center gap-2 mb-3">
              <input
                type="number"
                step="0.01"
                min="0.05"
                max="500"
                value={knownDistanceInput}
                onChange={(e) => setKnownDistanceInput(e.target.value)}
                placeholder="5.0"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono font-bold text-cyan-400 focus:outline-none focus:border-cyan-400"
                autoFocus
              />
              <span className="font-bold text-slate-300 font-mono">متر</span>
            </div>

            {calibrationError && (
              <p className="text-xs text-rose-400 mb-3">{calibrationError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  setCalibrationPoints([]);
                  setShowCalibrationInputModal(false);
                }}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                إلغاء
              </button>
              <button
                onClick={handleConfirmCalibration}
                className="px-4 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1 shadow-lg transition"
              >
                <Check className="w-3.5 h-3.5" />
                <span>تطبيق المعايرة</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
