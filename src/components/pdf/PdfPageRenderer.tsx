import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist';
import { pdfjsLib } from '../../lib/pdfWorkerConfig';
import {
  AnnotationItem,
  PdfMeasurementItem,
  PdfMeasurementTool,
  PdfTakeoffCategory,
  PdfScaleCalibration
} from './types';
import { PdfMeasurementOverlay } from './PdfMeasurementOverlay';
import { Loader2, AlertCircle } from 'lucide-react';

interface PdfPageRendererProps {
  pdfDocument: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotation: number;
  annotations?: AnnotationItem[];
  searchQuery?: string;
  isCurrentPage?: boolean;
  onPageVisible?: (pageNumber: number) => void;
  showTextLayer?: boolean;
  showAnnotationLayer?: boolean;
  measurements?: PdfMeasurementItem[];
  activeMeasurementTool?: PdfMeasurementTool;
  activeCategory?: PdfTakeoffCategory;
  calibration?: PdfScaleCalibration;
  selectedMeasurementId?: string | null;
  onSelectMeasurement?: (id: string | null) => void;
  onAddMeasurement?: (item: Omit<PdfMeasurementItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateMeasurement?: (id: string, updates: Partial<PdfMeasurementItem>) => void;
  onApplyCalibration?: (newCalib: PdfScaleCalibration) => void;
  heightOrThickness?: number;
}

export const PdfPageRenderer: React.FC<PdfPageRendererProps> = ({
  pdfDocument,
  pageNumber,
  scale,
  rotation,
  annotations = [],
  searchQuery = '',
  isCurrentPage = false,
  onPageVisible,
  showTextLayer = true,
  showAnnotationLayer = true,
  measurements = [],
  activeMeasurementTool = 'select',
  activeCategory = 'concrete',
  calibration = { pointsPerMeter: 28.3465, calibrated: false, presetRatio: '1:100' },
  selectedMeasurementId = null,
  onSelectMeasurement = () => {},
  onAddMeasurement,
  onUpdateMeasurement = () => {},
  onApplyCalibration,
  heightOrThickness = 0.20,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [nativeDimensions, setNativeDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [isVisible, setIsVisible] = useState(false);

  // Active rendering task reference for safe cancellation
  const currentRenderTaskRef = useRef<RenderTask | null>(null);
  const renderCounterRef = useRef<number>(0);
  const pageProxyRef = useRef<PDFPageProxy | null>(null);

  // IntersectionObserver for lazy rendering
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          setIsVisible(true);
          onPageVisible?.(pageNumber);
        } else {
          // Keep dimension placeholder, but allow off-screen virtualization if needed
        }
      },
      {
        root: null,
        rootMargin: '600px 0px', // Pre-render 600px before entering viewport
        threshold: 0.05,
      }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [pageNumber, onPageVisible]);

  // Initial page dimensions measurement
  useEffect(() => {
    let isCancelled = false;

    const fetchPageDimensions = async () => {
      try {
        const page = await pdfDocument.getPage(pageNumber);
        if (isCancelled) return;
        pageProxyRef.current = page;
        const unrotatedViewport = page.getViewport({ scale: 1, rotation: 0 });
        setNativeDimensions({
          width: Math.round(unrotatedViewport.width),
          height: Math.round(unrotatedViewport.height),
        });
        const baseViewport = page.getViewport({ scale: 1, rotation });
        setDimensions({
          width: Math.round(baseViewport.width * scale),
          height: Math.round(baseViewport.height * scale),
        });
      } catch (err: any) {
        if (!isCancelled) {
          setError(err?.message || 'Failed loading page dimensions');
        }
      }
    };

    fetchPageDimensions();

    return () => {
      isCancelled = true;
    };
  }, [pdfDocument, pageNumber, scale, rotation]);

  // Core Render Method with Race Condition Prevention & Task Cancellation
  const renderPage = useCallback(async () => {
    if (!canvasRef.current || !isVisible) return;

    const renderId = ++renderCounterRef.current;
    setIsLoading(true);
    setError(null);

    // Cancel existing render task if active
    if (currentRenderTaskRef.current) {
      try {
        currentRenderTaskRef.current.cancel();
      } catch (e) {
        // Ignored cancellation exception
      }
      currentRenderTaskRef.current = null;
    }

    try {
      const page = pageProxyRef.current || (await pdfDocument.getPage(pageNumber));
      pageProxyRef.current = page;

      // Check if another render superseded this one
      if (renderId !== renderCounterRef.current) return;

      const viewport = page.getViewport({ scale, rotation });
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      // Calculate safe device pixel ratio (clamped to 2.5x to prevent memory exhaustion on A0 drawings)
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      // Set physical canvas pixel dimensions
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);

      // Set CSS display dimensions
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      setDimensions({
        width: Math.floor(viewport.width),
        height: Math.floor(viewport.height),
      });

      // Scale context to match DPR
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fill canvas background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      // Start asynchronous PDF render task
      const renderTask = page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      });

      currentRenderTaskRef.current = renderTask;

      await renderTask.promise;

      if (renderId !== renderCounterRef.current) return;
      currentRenderTaskRef.current = null;
      setIsLoading(false);

      // Render Text Layer for text selection and search
      if (showTextLayer && textLayerRef.current) {
        renderTextLayer(page, viewport);
      }
    } catch (err: any) {
      // PDF.js throws RenderingCancelledException when task is cancelled, which is expected during zoom/pan
      if (err?.name === 'RenderingCancelledException') {
        return;
      }
      if (renderId === renderCounterRef.current) {
        console.error(`Page ${pageNumber} render error:`, err);
        setError(err?.message || 'Error rendering page');
        setIsLoading(false);
      }
    }
  }, [pdfDocument, pageNumber, scale, rotation, isVisible, showTextLayer]);

  // Render Text Selection Layer
  const renderTextLayer = async (page: PDFPageProxy, viewport: any) => {
    const textContainer = textLayerRef.current;
    if (!textContainer) return;

    // Clear previous text divs
    textContainer.innerHTML = '';
    textContainer.style.width = `${viewport.width}px`;
    textContainer.style.height = `${viewport.height}px`;

    try {
      const textContent = await page.getTextContent();
      
      textContent.items.forEach((item: any) => {
        if (!item.str || item.str.trim() === '') return;

        // Transform matrix to get screen position
        const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
        const fontHeight = Math.sqrt(tx[2] * tx[2] + tx[3] * tx[3]);

        const textDiv = document.createElement('span');
        textDiv.textContent = item.str;
        textDiv.style.position = 'absolute';
        textDiv.style.left = `${tx[4]}px`;
        textDiv.style.top = `${tx[5] - fontHeight}px`;
        textDiv.style.fontSize = `${fontHeight}px`;
        textDiv.style.fontFamily = item.fontName || 'sans-serif';
        textDiv.style.transformOrigin = 'left bottom';
        textDiv.style.color = 'transparent';
        textDiv.style.cursor = 'text';
        textDiv.style.whiteSpace = 'pre';
        textDiv.style.userSelect = 'text';
        textDiv.style.lineHeight = '1';

        // Search highlight check
        if (searchQuery && item.str.toLowerCase().includes(searchQuery.toLowerCase())) {
          textDiv.style.backgroundColor = 'rgba(250, 204, 21, 0.45)';
          textDiv.style.outline = '2px solid rgba(234, 179, 8, 0.9)';
          textDiv.style.borderRadius = '2px';
        }

        textContainer.appendChild(textDiv);
      });
    } catch (err) {
      console.warn(`Text layer render warning for page ${pageNumber}`, err);
    }
  };

  // Re-apply search highlight styling immediately when searchQuery changes dynamically
  useEffect(() => {
    const textContainer = textLayerRef.current;
    if (!textContainer) return;
    const q = searchQuery.trim().toLowerCase();
    const spans = textContainer.querySelectorAll('span');
    spans.forEach((span) => {
      const txt = (span.textContent || '').toLowerCase();
      if (q && txt.includes(q)) {
        (span as HTMLSpanElement).style.backgroundColor = 'rgba(250, 204, 21, 0.45)';
        (span as HTMLSpanElement).style.outline = '2px solid rgba(234, 179, 8, 0.9)';
        (span as HTMLSpanElement).style.borderRadius = '2px';
      } else {
        (span as HTMLSpanElement).style.backgroundColor = 'transparent';
        (span as HTMLSpanElement).style.outline = 'none';
      }
    });
  }, [searchQuery]);

  // Trigger render when scale, rotation, or visibility changes
  useEffect(() => {
    if (isVisible) {
      renderPage();
    }
    return () => {
      if (currentRenderTaskRef.current) {
        try {
          currentRenderTaskRef.current.cancel();
        } catch (e) {
          // ignore
        }
        currentRenderTaskRef.current = null;
      }
    };
  }, [renderPage, isVisible]);

  // Clean up canvas memory on unmount
  useEffect(() => {
    return () => {
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
      if (textLayerRef.current) {
        textLayerRef.current.innerHTML = '';
      }
      pageProxyRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id={`pdf-page-${pageNumber}`}
      className={`relative bg-white shadow-xl rounded-md transition-shadow duration-200 overflow-hidden select-none ${
        isCurrentPage ? 'ring-2 ring-cyan-500' : 'border border-slate-300 dark:border-slate-800'
      }`}
      style={{
        width: dimensions.width || '100%',
        height: dimensions.height || 600,
        minHeight: 200,
        margin: '0 auto 24px auto',
      }}
    >
      {/* 1. LAYER 1: Canvas PDF Geometry Layer */}
      <canvas
        ref={canvasRef}
        className="block absolute top-0 left-0 pointer-events-auto"
        style={{
          width: dimensions.width ? `${dimensions.width}px` : '100%',
          height: dimensions.height ? `${dimensions.height}px` : '100%',
        }}
      />

      {/* 2. LAYER 2: Text Selection & Search Layer */}
      {showTextLayer && (
        <div
          ref={textLayerRef}
          className="pdf-text-layer absolute top-0 left-0 pointer-events-auto select-text overflow-hidden opacity-90"
          style={{
            width: dimensions.width ? `${dimensions.width}px` : '100%',
            height: dimensions.height ? `${dimensions.height}px` : '100%',
          }}
        />
      )}

      {/* 3. LAYER 3: Interactive Measurement & Annotation SVG Overlay Layer (Native PDF coordinates) */}
      {showAnnotationLayer && (
        onAddMeasurement ? (
          <PdfMeasurementOverlay
            pageNumber={pageNumber}
            pageWidthPt={nativeDimensions.width || (dimensions.width > 0 && scale > 0 ? dimensions.width / scale : 841)}
            pageHeightPt={nativeDimensions.height || (dimensions.height > 0 && scale > 0 ? dimensions.height / scale : 594)}
            scale={scale}
            rotation={rotation}
            activeTool={activeMeasurementTool}
            activeCategory={activeCategory}
            calibration={calibration}
            measurements={measurements}
            selectedMeasurementId={selectedMeasurementId}
            onSelectMeasurement={onSelectMeasurement}
            onAddMeasurement={onAddMeasurement}
            onUpdateMeasurement={onUpdateMeasurement}
            onApplyCalibration={onApplyCalibration}
            heightOrThickness={heightOrThickness}
          />
        ) : (
          <svg
            className="absolute top-0 left-0 pointer-events-none"
            width={dimensions.width || 0}
            height={dimensions.height || 0}
            viewBox={`0 0 ${dimensions.width || 1} ${dimensions.height || 1}`}
          >
            {annotations.map((ann) => {
              if (ann.pageNumber !== pageNumber) return null;
              if (ann.type === 'line' && ann.pdfPoints.length >= 2) {
                const p1 = ann.pdfPoints[0];
                const p2 = ann.pdfPoints[1];
                return (
                  <g key={ann.id}>
                    <line
                      x1={p1.x * scale}
                      y1={p1.y * scale}
                      x2={p2.x * scale}
                      y2={p2.y * scale}
                      stroke={ann.color}
                      strokeWidth={2.5}
                      strokeDasharray="4 2"
                    />
                    {ann.measurementValue && (
                      <text
                        x={((p1.x + p2.x) / 2) * scale}
                        y={((p1.y + p2.y) / 2) * scale - 6}
                        fill={ann.color}
                        fontSize="11"
                        fontWeight="bold"
                        textAnchor="middle"
                        className="select-none font-mono"
                      >
                        {ann.measurementValue}
                      </text>
                    )}
                  </g>
                );
              }
              return null;
            })}
          </svg>
        )
      )}

      {/* 4. Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px] flex items-center justify-center pointer-events-none transition-opacity">
          <div className="bg-slate-900/85 text-slate-200 px-3 py-1.5 rounded-full flex items-center gap-2 text-xs shadow-lg font-medium">
            <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span>تحميل الصفحة {pageNumber}...</span>
          </div>
        </div>
      )}

      {/* 5. Error Overlay */}
      {error && (
        <div className="absolute inset-0 bg-rose-950/20 flex flex-col items-center justify-center p-4 text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mb-2" />
          <p className="text-xs font-bold text-rose-600 dark:text-rose-400 mb-2">
            فشل تصيير الصفحة {pageNumber}: {error}
          </p>
          <button
            onClick={renderPage}
            className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold shadow transition-all"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* Page Badge */}
      <div className="absolute bottom-2 right-2 bg-slate-900/70 text-slate-300 px-2 py-0.5 rounded text-[10px] font-mono select-none pointer-events-none backdrop-blur-sm">
        {pageNumber}
      </div>
    </div>
  );
};
