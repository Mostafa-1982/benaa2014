import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  DrawingSheet,
  TakeoffMeasurement,
  TakeoffToolType,
  TakeoffCategory,
  Point
} from '../../types/takeoff';
import { TAKEOFF_CATEGORIES } from '../../data/takeoffSampleData';
import { BlueprintSvgRenderer } from './BlueprintSvgRenderer';
import { PdfCanvasSheet } from '../pdf/PdfCanvasSheet';
import { extractIdbDocId, loadDocumentBytes, saveDocumentBlob } from '../../lib/documentStorage';
import {
  calculatePixelDistance,
  computeMeasurementQuantity,
  calculateCentroid
} from '../../lib/takeoffCalculations';
import {
  Maximize2,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Check,
  X,
  Ruler,
  FileWarning,
  Upload
} from 'lucide-react';

const IdbAwareImageSheet: React.FC<{
  fileUrl: string;
  title: string;
  width: number;
  height: number;
}> = ({ fileUrl, title, width, height }) => {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    extractIdbDocId(fileUrl) ? null : fileUrl
  );
  const [missingDocId, setMissingDocId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const docId = extractIdbDocId(fileUrl);
    if (!docId) {
      setResolvedSrc(fileUrl);
      setMissingDocId(null);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    loadDocumentBytes(docId).then((bytes) => {
      if (cancelled) return;
      if (!bytes || bytes.length === 0) {
        setResolvedSrc(null);
        setMissingDocId(docId);
        return;
      }
      const blob = new Blob([bytes.slice().buffer]);
      objectUrl = URL.createObjectURL(blob);
      setResolvedSrc(objectUrl);
      setMissingDocId(null);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileUrl, reloadTick]);

  const handleReattach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !missingDocId) return;
    const saved = await saveDocumentBlob(missingDocId, file);
    if (saved) setReloadTick((t) => t + 1);
    e.target.value = '';
  };

  if (missingDocId) {
    return (
      <div
        style={{ width, height }}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 p-6 text-center gap-3"
      >
        <FileWarning className="w-8 h-8 text-amber-400" />
        <p className="text-sm font-bold text-amber-300">
          صورة المخطط غير متوفرة في التخزين المحلي لهذا المتصفح
        </p>
        <p className="text-xs font-mono text-slate-500">Ref: {missingDocId}</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleReattach}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2"
        >
          <Upload className="w-4 h-4" />
          <span>إعادة ربط صورة المخطط</span>
        </button>
      </div>
    );
  }

  if (!resolvedSrc) {
    return <div style={{ width, height }} className="bg-slate-900" />;
  }

  return (
    <img
      src={resolvedSrc}
      alt={title}
      width={width}
      height={height}
      className="w-full h-full object-contain pointer-events-none"
    />
  );
};

interface TakeoffCanvasProps {
  sheet: DrawingSheet;
  measurements: TakeoffMeasurement[];
  activeTool: TakeoffToolType;
  activeCategory: TakeoffCategory;
  selectedMeasurementId: string | null;
  onSelectMeasurement: (id: string | null) => void;
  onAddMeasurement: (measurement: Omit<TakeoffMeasurement, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateMeasurement: (id: string, updates: Partial<TakeoffMeasurement>) => void;
  onDeleteMeasurement: (id: string) => void;
  onUpdateSheetScale: (sheetId: string, pixelsPerMeter: number, knownDistance: number) => void;
}

export const TakeoffCanvas: React.FC<TakeoffCanvasProps> = ({
  sheet,
  measurements,
  activeTool,
  activeCategory,
  selectedMeasurementId,
  onSelectMeasurement,
  onAddMeasurement,
  onUpdateMeasurement: _onUpdateMeasurement,
  onDeleteMeasurement,
  onUpdateSheetScale,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Transform state: Zoom, Pan, Rotation
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;
  const [rotation, setRotation] = useState<number>(0);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Drawing in progress points (in sheet coordinate space)
  const [drawingPoints, setDrawingPoints] = useState<Point[]>([]);
  const [currentCursorPos, setCurrentCursorPos] = useState<Point | null>(null);

  // Calibration state modal
  const [isCalibrationModalOpen, setIsCalibrationModalOpen] = useState(false);
  const [calibrationPoints, setCalibrationPoints] = useState<Point[]>([]);
  const [calibrationRealDistance, setCalibrationRealDistance] = useState<string>('5.0');

  const sheetWidth = sheet.width || 1400;
  const sheetHeight = sheet.height || 950;
  const ppm = sheet.scale.pixelsPerMeter || 40;

  const activeCategoryInfo = TAKEOFF_CATEGORIES[activeCategory] || TAKEOFF_CATEGORIES.concrete;

  // Reset view to fit container
  const handleFitToScreen = useCallback(() => {
    if (!containerRef.current) return;
    const { clientWidth, clientHeight } = containerRef.current;
    const scaleX = (clientWidth - 80) / sheetWidth;
    const scaleY = (clientHeight - 80) / sheetHeight;
    const fitZoom = Math.min(scaleX, scaleY, 1.2);
    setZoom(Number(Math.max(0.3, fitZoom).toFixed(2)));
    setPan({
      x: Math.round((clientWidth - sheetWidth * fitZoom) / 2),
      y: Math.round((clientHeight - sheetHeight * fitZoom) / 2),
    });
  }, [sheetWidth, sheetHeight]);

  useEffect(() => {
    handleFitToScreen();
  }, [sheet.id, handleFitToScreen]);

  // Convert MouseEvent client coordinates to unscaled Sheet canvas coordinates
  const getSheetCoordinates = (e: React.MouseEvent): Point => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left - pan.x;
    const mouseY = e.clientY - rect.top - pan.y;

    const rad = (-rotation * Math.PI) / 180;
    const centerX = (sheetWidth * zoom) / 2;
    const centerY = (sheetHeight * zoom) / 2;

    const translatedX = mouseX - centerX;
    const translatedY = mouseY - centerY;

    const rotatedX = translatedX * Math.cos(rad) - translatedY * Math.sin(rad);
    const rotatedY = translatedX * Math.sin(rad) + translatedY * Math.cos(rad);

    const sheetX = (rotatedX + centerX) / zoom;
    const sheetY = (rotatedY + centerY) / zoom;

    return {
      x: Math.round(Math.max(0, Math.min(sheetWidth, sheetX))),
      y: Math.round(Math.max(0, Math.min(sheetHeight, sheetY))),
    };
  };

  // Pan and Mouse Drag Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    // Middle click or Spacebar or Pan tool active
    if (e.button === 1 || activeTool === 'pan' || e.altKey) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    if (e.button !== 0) return; // Only left click for drawing

    const coords = getSheetCoordinates(e);

    // 1. Calibration Tool Handling
    if (activeTool === 'calibrate') {
      if (calibrationPoints.length === 0) {
        setCalibrationPoints([coords]);
      } else if (calibrationPoints.length === 1) {
        const p1 = calibrationPoints[0];
        const p2 = coords;
        const pixelDist = calculatePixelDistance(p1, p2);
        if (pixelDist > 10) {
          setCalibrationPoints([p1, p2]);
          setIsCalibrationModalOpen(true);
        }
      }
      return;
    }

    // 2. Count Tool Handling (each click adds a point instantly)
    if (activeTool === 'count') {
      setDrawingPoints((prev) => [...prev, coords]);
      return;
    }

    // 3. Selection Tool Handling (deselect if clicked on empty space)
    if (activeTool === 'select') {
      // Handled by individual shape onClick
      return;
    }

    // 4. Polygon / Linear Drawing: Check if user clicked near start point to close polygon
    if (['area', 'volume', 'deduction'].includes(activeTool) && drawingPoints.length >= 3) {
      const startPt = drawingPoints[0];
      const distToStart = calculatePixelDistance(coords, startPt);
      if (distToStart < 18 / zoom) {
        finalizeCurrentDrawing();
        return;
      }
    }

    // Add point to in-progress polygon / polyline
    setDrawingPoints((prev) => [...prev, coords]);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    const coords = getSheetCoordinates(e);
    setCurrentCursorPos(coords);
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    }
  };

  // Native non-passive wheel listener for smooth cursor-centered zoom without passive warnings
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const currentZoom = zoomRef.current;
      const currentPan = panRef.current;
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      const newZoom = Math.min(4.0, Math.max(0.2, Number((currentZoom * zoomFactor).toFixed(2))));
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      setPan({
        x: mouseX - (mouseX - currentPan.x) * (newZoom / currentZoom),
        y: mouseY - (mouseY - currentPan.y) * (newZoom / currentZoom),
      });
      setZoom(newZoom);
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, []);

  // Finalize Drawing & calculate quantities
  const finalizeCurrentDrawing = useCallback(() => {
    if (drawingPoints.length < 2 && activeTool !== 'count') {
      setDrawingPoints([]);
      return;
    }

    const isDeduct = activeTool === 'deduction';
    const tool = isDeduct ? 'area' : activeTool;

    const { quantity, unit } = computeMeasurementQuantity(
      tool,
      drawingPoints,
      ppm,
      0.20,
      1
    );

    const categoryInfo = TAKEOFF_CATEGORIES[activeCategory] || TAKEOFF_CATEGORIES.concrete;
    const matRate = categoryInfo.defaultMaterialRate;
    const labRate = categoryInfo.defaultLaborRate;
    const totalUnitRate = matRate + labRate;
    const totalCost = Number((Math.abs(quantity) * totalUnitRate).toFixed(2));

    let defaultName = `${categoryInfo.nameAr} - ${measurements.length + 1}`;
    if (activeTool === 'linear') defaultName = `طول جدار / خط قياس ${measurements.length + 1}`;
    if (activeTool === 'area') defaultName = `مساحة ${categoryInfo.nameAr} ${measurements.length + 1}`;
    if (activeTool === 'volume') defaultName = `حجم صبّة خرسانة ${measurements.length + 1}`;
    if (activeTool === 'count') defaultName = `نقاط حصر ${categoryInfo.nameAr} (${drawingPoints.length})`;
    if (activeTool === 'deduction') defaultName = `خصم فراغ / فتحة ${measurements.length + 1}`;

    onAddMeasurement({
      sheetId: sheet.id,
      projectId: sheet.projectId,
      name: defaultName,
      category: activeCategory,
      toolType: activeTool,
      points: drawingPoints,
      color: categoryInfo.color,
      opacity: activeTool === 'linear' ? 0.9 : 0.35,
      lineWidth: 3,
      quantity,
      unit,
      heightOrDepth: activeTool === 'volume' ? 0.20 : undefined,
      multiplier: 1,
      isDeduction: isDeduct,
      isDemo: false,
      isUncalibrated: !sheet.scale?.calibrated,
      materialRate: matRate,
      laborRate: labRate,
      totalUnitRate,
      totalCost,
    });

    setDrawingPoints([]);
  }, [drawingPoints, activeTool, ppm, activeCategory, measurements.length, onAddMeasurement, sheet.id, sheet.projectId, sheet.scale?.calibrated]);

  // Keyboard Shortcuts: Enter to finish, Escape to cancel, Delete to remove selected (fresh refs)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        setDrawingPoints([]);
        setCalibrationPoints([]);
        setIsCalibrationModalOpen(false);
      } else if (e.key === 'Enter') {
        if (drawingPoints.length > 0) {
          finalizeCurrentDrawing();
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedMeasurementId) {
          onDeleteMeasurement(selectedMeasurementId);
          onSelectMeasurement(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawingPoints.length, finalizeCurrentDrawing, selectedMeasurementId, onDeleteMeasurement, onSelectMeasurement]);

  // Apply Scale Calibration
  const handleApplyCalibration = () => {
    if (calibrationPoints.length !== 2) return;
    const distMeters = parseFloat(calibrationRealDistance);
    if (isNaN(distMeters) || distMeters <= 0) return;

    const pixelDist = calculatePixelDistance(calibrationPoints[0], calibrationPoints[1]);
    const computedPpm = Number((pixelDist / distMeters).toFixed(2));

    onUpdateSheetScale(sheet.id, computedPpm, distMeters);
    setIsCalibrationModalOpen(false);
    setCalibrationPoints([]);
  };

  // Filter measurements for this sheet
  const sheetMeasurements = measurements.filter((m) => m.sheetId === sheet.id);

  // Measure in-progress length or area
  const inProgressLengthM =
    drawingPoints.length >= 1 && currentCursorPos
      ? (calculatePixelDistance(drawingPoints[drawingPoints.length - 1], currentCursorPos) / ppm).toFixed(2)
      : '0.00';

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      className={`relative w-full h-full overflow-hidden bg-slate-900 select-none ${
        activeTool === 'pan' || isPanning
          ? 'cursor-grab active:cursor-grabbing'
          : activeTool === 'calibrate'
          ? 'cursor-crosshair'
          : activeTool !== 'select'
          ? 'cursor-crosshair'
          : 'cursor-default'
      }`}
    >
      {!sheet.scale?.calibrated && activeTool !== 'calibrate' && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-lg bg-amber-950/90 border border-amber-500/60 text-amber-200 text-xs font-semibold flex items-center gap-2 shadow-lg">
          <Ruler className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>اللوحة غير معايرة — قم بمعايرة المقياس قبل اعتماد الكميات في BOQ</span>
        </div>
      )}
      {/* HUD Quick Canvas Controls Overlay (Top Right) */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1 p-1 rounded-lg bg-slate-950/90 backdrop-blur-xs border border-slate-800/90 shadow-md text-slate-200">
        <button
          onClick={() => setZoom((z) => Math.min(4.0, Number((z + 0.2).toFixed(2))))}
          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
          title="تكبير Zoom In (+)"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <span className="px-1.5 font-mono text-xs font-bold text-cyan-400 select-none tabular-nums">
          {Math.round(zoom * 100)}%
        </span>

        <button
          onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.2).toFixed(2))))}
          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
          title="تصغير Zoom Out (-)"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-slate-800 mx-0.5" />

        <button
          onClick={handleFitToScreen}
          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
          title="ملاءمة الشاشة Fit to Screen"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => setRotation((r) => (r + 90) % 360)}
          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
          title="تدوير 90 درجة Rotate 90°"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Drawing In-Progress Status Badge (Top Left) */}
      {drawingPoints.length > 0 && (
        <div className="absolute top-3 left-3 z-30 flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950/95 backdrop-blur-xs border border-cyan-500/50 shadow-lg text-cyan-200 text-xs">
          <div className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
          <div>
            <div className="font-semibold flex items-center gap-2 text-white">
              <span>{activeCategoryInfo.nameAr}</span>
              <span className="text-[10px] text-cyan-400 font-mono tabular-nums">({drawingPoints.length} نقطة)</span>
            </div>
            <div className="text-[11px] text-cyan-300 font-mono mt-0.5 tabular-nums">
              طول الجزء الحالي: {inProgressLengthM} م • انقر للإكمال أو اضغط Enter
            </div>
          </div>

          <div className="flex items-center gap-1.5 mr-2">
            <button
              onClick={finalizeCurrentDrawing}
              className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1 transition-colors shadow-xs text-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>اعتماد</span>
            </button>
            <button
              onClick={() => setDrawingPoints([])}
              className="h-7 w-7 rounded-md bg-slate-800 hover:bg-rose-900 text-slate-400 hover:text-rose-200 transition-colors flex items-center justify-center text-xs"
              title="إلغاء الرسم Esc"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Scale Calibration Instruction Badge */}
      {activeTool === 'calibrate' && (
        <div className="absolute top-3 left-3 z-30 p-2.5 rounded-lg bg-slate-950/95 backdrop-blur-xs border border-amber-500/50 shadow-lg text-amber-200 text-xs">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5 text-amber-400" />
            <span>معايرة مقياس الرسم (Scale Calibration)</span>
          </div>
          <p className="text-[11px] text-amber-300 mt-1 leading-relaxed">
            {calibrationPoints.length === 0
              ? 'انقر على النقطة الأولى لبُعد معروف (مثل جدار أو مسافة مدرجة 5م أو 10م).'
              : 'انقر على النقطة الثانية لإكمال المعايرة وتحديد الطول الحقيقي.'}
          </p>
        </div>
      )}

      {/* Main Drawing Canvas Container with Zoom/Pan/Rotation Transformation */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${zoom})`,
          transformOrigin: '0 0',
          width: sheetWidth,
          height: sheetHeight,
        }}
        className="relative transition-transform duration-75 shadow-2xl"
      >
        {/* Background Blueprint / PDF Sheet */}
        {sheet.fileUrl && sheet.fileType === 'pdf' ? (
          <PdfCanvasSheet
            fileUrl={sheet.fileUrl}
            pageNumber={sheet.pageNumber || 1}
            width={sheetWidth}
            height={sheetHeight}
          />
        ) : sheet.fileUrl && sheet.fileType === 'image' ? (
          <IdbAwareImageSheet
            fileUrl={sheet.fileUrl}
            title={sheet.title}
            width={sheetWidth}
            height={sheetHeight}
          />
        ) : (
          <BlueprintSvgRenderer sheet={sheet} width={sheetWidth} height={sheetHeight} />
        )}

        {/* SVG Overlay Layer for Takeoff Shapes & Annotations */}
        <svg
          width={sheetWidth}
          height={sheetHeight}
          className="absolute inset-0 w-full h-full pointer-events-auto"
        >
          {/* Render Saved Measurements */}
          {sheetMeasurements.map((meas) => {
            const isSelected = meas.id === selectedMeasurementId;
            const pointsStr = meas.points.map((p) => `${p.x},${p.y}`).join(' ');
            const center = calculateCentroid(meas.points);

            return (
              <g
                key={meas.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectMeasurement(meas.id);
                }}
                className="cursor-pointer group"
              >
                {/* Area / Volume / Deduction Polygon */}
                {['area', 'volume', 'deduction'].includes(meas.toolType) && meas.points.length >= 3 && (
                  <>
                    <polygon
                      points={pointsStr}
                      fill={meas.isDeduction ? '#f43f5e' : meas.color}
                      fillOpacity={meas.opacity || 0.35}
                      stroke={isSelected ? '#38bdf8' : meas.color}
                      strokeWidth={isSelected ? 4 : meas.lineWidth || 2}
                      strokeDasharray={meas.isDeduction ? '6 3' : undefined}
                      className="transition-all hover:fill-opacity-50"
                    />

                    {/* Polygon Vertices */}
                    {meas.points.map((pt, idx) => (
                      <circle
                        key={idx}
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 5 : 3.5}
                        fill={isSelected ? '#38bdf8' : '#ffffff'}
                        stroke={meas.color}
                        strokeWidth={2}
                      />
                    ))}
                  </>
                )}

                {/* Linear Polyline */}
                {['linear', 'perimeter'].includes(meas.toolType) && meas.points.length >= 2 && (
                  <>
                    <polyline
                      points={pointsStr}
                      fill="none"
                      stroke={isSelected ? '#38bdf8' : meas.color}
                      strokeWidth={isSelected ? 5 : meas.lineWidth || 3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-all"
                    />

                    {meas.points.map((pt, idx) => (
                      <circle
                        key={idx}
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 5 : 4}
                        fill={isSelected ? '#38bdf8' : '#ffffff'}
                        stroke={meas.color}
                        strokeWidth={2}
                      />
                    ))}
                  </>
                )}

                {/* Count Markers */}
                {meas.toolType === 'count' && (
                  <>
                    {meas.points.map((pt, idx) => (
                      <g key={idx} transform={`translate(${pt.x}, ${pt.y})`}>
                        <circle
                          cx="0"
                          cy="0"
                          r={isSelected ? 14 : 11}
                          fill={meas.color}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                          className="shadow-lg"
                        />
                        <text
                          x="0"
                          y="4"
                          fontSize="10"
                          fontWeight="black"
                          fill="#ffffff"
                          textAnchor="middle"
                        >
                          {idx + 1}
                        </text>
                      </g>
                    ))}
                  </>
                )}

                {/* Floating Quantity Tag / Label */}
                {meas.points.length > 0 && (
                  <g transform={`translate(${center.x}, ${center.y})`}>
                    <rect
                      x="-65"
                      y="-14"
                      width="130"
                      height="28"
                      rx="6"
                      fill="#0f172a"
                      fillOpacity="0.92"
                      stroke={isSelected ? '#38bdf8' : meas.color}
                      strokeWidth={isSelected ? 2 : 1}
                      className="shadow-xl"
                    />
                    <text
                      x="0"
                      y="4"
                      fontSize="11"
                      fontWeight="bold"
                      fill="#ffffff"
                      textAnchor="middle"
                      className="font-mono"
                    >
                      {meas.quantity} {meas.unit === 'm2' ? 'م²' : meas.unit === 'm3' ? 'م³' : meas.unit === 'm' ? 'م.ط' : 'عدد'}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* ACTIVE DRAWING IN PROGRESS PREVIEW */}
          {drawingPoints.length > 0 && (
            <g id="active-drawing-preview">
              {/* Completed segments of active polyline/polygon */}
              {drawingPoints.length >= 2 && (
                <polyline
                  points={drawingPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke={activeCategoryInfo.color}
                  strokeWidth="3"
                  strokeDasharray="6 3"
                />
              )}

              {/* Rubberbanding line to current cursor */}
              {currentCursorPos && drawingPoints.length >= 1 && (
                <line
                  x1={drawingPoints[drawingPoints.length - 1].x}
                  y1={drawingPoints[drawingPoints.length - 1].y}
                  x2={currentCursorPos.x}
                  y2={currentCursorPos.y}
                  stroke={activeCategoryInfo.color}
                  strokeWidth="2.5"
                  strokeDasharray="4 2"
                />
              )}

              {/* Active Vertices Dots */}
              {drawingPoints.map((pt, i) => (
                <circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y}
                  r="5"
                  fill="#ffffff"
                  stroke={activeCategoryInfo.color}
                  strokeWidth="3"
                />
              ))}

              {/* Snapping Target Indicator on Start Point */}
              {drawingPoints.length >= 3 && currentCursorPos && (
                <circle
                  cx={drawingPoints[0].x}
                  cy={drawingPoints[0].y}
                  r="12"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2"
                  strokeDasharray="2 2"
                  className="animate-spin"
                />
              )}
            </g>
          )}

          {/* CALIBRATION LINE PREVIEW */}
          {calibrationPoints.length === 1 && currentCursorPos && (
            <g id="calibration-rubberband">
              <line
                x1={calibrationPoints[0].x}
                y1={calibrationPoints[0].y}
                x2={currentCursorPos.x}
                y2={currentCursorPos.y}
                stroke="#f59e0b"
                strokeWidth="3"
              />
              <circle cx={calibrationPoints[0].x} cy={calibrationPoints[0].y} r="6" fill="#f59e0b" />
              <circle cx={currentCursorPos.x} cy={currentCursorPos.y} r="6" fill="#f59e0b" />
            </g>
          )}

          {calibrationPoints.length === 2 && (
            <g id="calibration-active-line">
              <line
                x1={calibrationPoints[0].x}
                y1={calibrationPoints[0].y}
                x2={calibrationPoints[1].x}
                y2={calibrationPoints[1].y}
                stroke="#f59e0b"
                strokeWidth="4"
              />
              <circle cx={calibrationPoints[0].x} cy={calibrationPoints[0].y} r="7" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
              <circle cx={calibrationPoints[1].x} cy={calibrationPoints[1].y} r="7" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
            </g>
          )}
        </svg>
      </div>

      {/* SCALE CALIBRATION POPUP MODAL */}
      {isCalibrationModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] p-6 shadow-2xl text-slate-900 dark:text-slate-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-[#1B263B] border border-amber-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center">
                <Ruler className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">معايرة مقياس اللوحة</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Scale Calibration</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              تم قياس المسافة بين النقطتين على الشاشة:{' '}
              <span className="font-mono tabular-nums font-bold text-[#9C742E] dark:text-[#C9A24D]">
                {calibrationPoints.length === 2
                  ? Math.round(calculatePixelDistance(calibrationPoints[0], calibrationPoints[1]))
                  : 0}{' '}
                بكسل
              </span>
              . أدخل البُعد الفعلي بالمتر:
            </p>

            <div className="space-y-3 mb-6">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                الطول الحقيقي (بالمتر):
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  value={calibrationRealDistance}
                  onChange={(e) => setCalibrationRealDistance(e.target.value)}
                  className="w-full h-10 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg ps-4 pe-16 text-slate-900 dark:text-white font-mono tabular-nums font-bold text-base focus:outline-none focus:border-[#B48A3E]"
                  placeholder="5.0"
                  autoFocus
                />
                <span className="absolute end-3 top-2.5 text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  متر (m)
                </span>
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                {['1.0', '2.5', '5.0', '10.0', '12.0'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCalibrationRealDistance(val)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums font-bold border cursor-pointer transition-colors ${
                      calibrationRealDistance === val
                        ? 'bg-[#B48A3E] text-white border-[#B48A3E] dark:bg-[#C9A24D] dark:text-[#0B1220]'
                        : 'bg-slate-50 dark:bg-[#0E1729] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#2B3B58] hover:bg-slate-100 dark:hover:bg-[#1B263B]'
                    }`}
                  >
                    {val}م
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsCalibrationModalOpen(false);
                  setCalibrationPoints([]);
                }}
                className="h-9 px-4 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-[#1B263B] border border-slate-300 dark:border-[#2B3B58] hover:bg-slate-50 dark:hover:bg-[#24324A] transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleApplyCalibration}
                className="h-9 px-5 rounded-lg text-xs font-semibold text-white bg-[#B48A3E] hover:bg-[#9C742E] dark:bg-[#C9A24D] dark:text-[#0B1220] dark:hover:bg-[#D8B566] transition-colors cursor-pointer"
              >
                تطبيق المعايرة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
