import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ensurePdfWorker, pdfjsLib } from '../../lib/pdfWorkerConfig';
import { PdfPageRenderer } from './PdfPageRenderer';
import { PdfThumbnailSidebar } from './PdfThumbnailSidebar';
import { PdfViewerToolbar } from './PdfViewerToolbar';
import { PdfMeasurementToolbar } from './PdfMeasurementToolbar';
import { PdfMeasurementPropertiesPanel } from './PdfMeasurementPropertiesPanel';
import { PdfScaleModal } from './PdfScaleModal';
import { PdfTakeoffBoqModal } from './PdfTakeoffBoqModal';
import {
  generateArchitecturalA1Pdf,
  generateStructuralA0Pdf,
  generateMultiPageSpecBook,
} from './samplePdfGenerator';
import {
  PdfFitMode,
  PdfToolMode,
  PdfMeasurementItem,
  PdfMeasurementTool,
  PdfTakeoffCategory,
  PdfScaleCalibration,
  AnnotationItem
} from './types';
import { DEFAULT_POINTS_PER_METER, computeTakeoffQuantity } from './pdfMeasurementMath';
import { syncPdfMeasurementsIntoTakeoffStore } from '../../lib/integrationStore';
import { extractIdbDocId, loadDocumentBytes } from '../../lib/documentStorage';
import {
  Loader2,
  AlertCircle,
  FileText,
  CheckCircle2,
  Sliders,
  Calculator,
  Scale,
} from 'lucide-react';

interface EngineeringPdfViewerProps {
  initialPdfSource?: File | Uint8Array | string | null;
  initialFileName?: string;
  onClose?: () => void;
  annotations?: AnnotationItem[];
  isEmbedded?: boolean;
  projectId?: string;
  documentId?: string;
  onSyncedToProject?: (syncedCount: number) => void;
}

// Initial realistic sample measurements for the A1 Architectural plan - STRICTLY flagged as isDemo: true
const SAMPLE_INITIAL_PDF_MEASUREMENTS: PdfMeasurementItem[] = [
  {
    id: 'pm-sample-1',
    pageNumber: 1,
    name: 'مساحة صالة الاستقبال والمجلس الرئيسي',
    category: 'flooring',
    toolType: 'area',
    pdfPoints: [
      { x: 226.77, y: 170.08 },
      { x: 850.39, y: 170.08 },
      { x: 850.39, y: 680.31 },
      { x: 226.77, y: 680.31 },
    ],
    quantity: 79.2,
    unit: 'm2',
    perimeterMeters: 36.0,
    unitPrice: 180,
    color: '#059669',
    isDemo: true,
    description: 'بلاط بورسلان إسباني نخب أول 120x60 سم مع نعلات',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'pm-sample-2',
    pageNumber: 1,
    name: 'طول الجدار الخارجي الشمالي (طابوق معزول)',
    category: 'blockwork',
    toolType: 'linear',
    pdfPoints: [
      { x: 226.77, y: 140.0 },
      { x: 935.43, y: 140.0 },
    ],
    quantity: 25.0,
    unit: 'm',
    heightOrThickness: 3.2,
    unitPrice: 95,
    color: '#ea580c',
    isDemo: true,
    description: 'طابوق مصمت معزول حرارياً سماكة 25 سم مع عراميس',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'pm-sample-3',
    pageNumber: 1,
    name: 'صب خرسانة أرضيات المعيشة (سماكة 15 سم)',
    category: 'concrete',
    toolType: 'volume',
    pdfPoints: [
      { x: 850.39, y: 170.08 },
      { x: 1502.36, y: 170.08 },
      { x: 1502.36, y: 680.31 },
      { x: 850.39, y: 680.31 },
    ],
    quantity: 12.42,
    unit: 'm3',
    heightOrThickness: 0.15,
    perimeterMeters: 38.0,
    unitPrice: 340,
    color: '#0284c7',
    isDemo: true,
    description: 'خرسانة مسلحة جاهزة C35 مقاومة للأملاح',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'pm-sample-4',
    pageNumber: 1,
    name: 'حصر أعمدة خرسانية C1',
    category: 'concrete',
    toolType: 'count',
    pdfPoints: [
      { x: 226.77, y: 170.08 },
      { x: 480.0, y: 170.08 },
      { x: 735.0, y: 170.08 },
      { x: 990.0, y: 170.08 },
    ],
    quantity: 4,
    unit: 'units',
    unitPrice: 500,
    color: '#0284c7',
    isDemo: true,
    description: 'أعمدة هيكلية 60x25 سم',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const EngineeringPdfViewer: React.FC<EngineeringPdfViewerProps> = ({
  initialPdfSource,
  initialFileName,
  onClose: _onClose,
  annotations: externalAnnotations = [],
  isEmbedded: _isEmbedded = false,
  projectId,
  documentId,
  onSyncedToProject,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // PDF Document State
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const isBuiltInSampleRef = useRef<boolean>(!initialPdfSource);
  const [currentSourceBytes, setCurrentSourceBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState<string>(initialFileName || 'Al-Bunyan-Architectural-Plan-A1.pdf');
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState<string>('جارِ تهيئة محرك PDF.js...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Viewer controls
  const [numPages, setNumPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [rotation, setRotation] = useState<number>(0);
  const [fitMode, setFitMode] = useState<PdfFitMode>('width');
  const [toolMode, setToolMode] = useState<PdfToolMode>('pan');

  // Sidebar & Modals
  const [isThumbnailOpen, setIsThumbnailOpen] = useState(true);
  const [isPropertiesOpen, setIsPropertiesOpen] = useState(true);
  const [isScaleModalOpen, setIsScaleModalOpen] = useState(false);
  const [isBoqModalOpen, setIsBoqModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showTextLayer, setShowTextLayer] = useState(true);
  const [showAnnotationLayer, setShowAnnotationLayer] = useState(true);

  // Smooth Pan State
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number; scrollLeft: number; scrollTop: number }>({
    x: 0,
    y: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });

  // -------------------------------------------------------------
  // TASK 02: DOCUMENT ISOLATION & STORAGE KEYS
  // -------------------------------------------------------------
  const docFingerprint = useMemo(() => {
    return (pdfDoc as any)?.fingerprints?.[0] || 'albunyan_default_doc';
  }, [pdfDoc]);

  // Active Tool & Category
  const [activeMeasurementTool, setActiveMeasurementTool] = useState<PdfMeasurementTool>('select');
  const [activeCategory, setActiveCategory] = useState<PdfTakeoffCategory>('concrete');
  const [heightOrThickness, setHeightOrThickness] = useState<number>(0.20);
  const [selectedMeasurementId, setSelectedMeasurementId] = useState<string | null>(null);

  // Default fallback calibration (external PDFs default strictly to uncalibrated)
  const [defaultCalibration, setDefaultCalibration] = useState<PdfScaleCalibration>({
    pointsPerMeter: DEFAULT_POINTS_PER_METER,
    calibrated: !initialPdfSource,
    presetRatio: '1:100',
  });

  // Independent Per-Page Scale Calibrations: Record<pageNumber, PdfScaleCalibration>
  const [pageCalibrations, setPageCalibrations] = useState<Record<number, PdfScaleCalibration>>({});

  // Persistent Measurements List (Isolated by document fingerprint)
  const [measurements, setMeasurements] = useState<PdfMeasurementItem[]>(
    !initialPdfSource ? SAMPLE_INITIAL_PDF_MEASUREMENTS : []
  );
  const [hydratedFingerprint, setHydratedFingerprint] = useState<string | null>(null);
  const [syncedProjectCount, setSyncedProjectCount] = useState<number>(0);

  // History Stacks for Undo / Redo
  const [undoStack, setUndoStack] = useState<PdfMeasurementItem[][]>([]);
  const [redoStack, setRedoStack] = useState<PdfMeasurementItem[][]>([]);

  // Load document-isolated measurements and calibrations upon doc change
  useEffect(() => {
    if (!docFingerprint || !pdfDoc) return;

    try {
      const isInitialized = localStorage.getItem(`albunyan_takeoff_init_${docFingerprint}`);
      const savedMeas = localStorage.getItem(`albunyan_takeoff_m_${docFingerprint}`);

      if (savedMeas) {
        const parsed = JSON.parse(savedMeas);
        if (Array.isArray(parsed)) {
          setMeasurements(parsed);
        }
      } else if (!isInitialized) {
        // Only seed sample measurements on the first fresh run of the built-in default architectural blueprint
        if (isBuiltInSampleRef.current && (docFingerprint.includes('default') || fileName.includes('Architectural'))) {
          setMeasurements(SAMPLE_INITIAL_PDF_MEASUREMENTS);
          localStorage.setItem(`albunyan_takeoff_init_${docFingerprint}`, 'true');
        } else {
          setMeasurements([]);
          localStorage.setItem(`albunyan_takeoff_init_${docFingerprint}`, 'true');
        }
      } else {
        // Document was previously initialized and user cleared or has no items: keep empty!
        setMeasurements([]);
      }

      const savedCalib = localStorage.getItem(`albunyan_takeoff_calib_${docFingerprint}`);
      if (savedCalib) {
        const parsedCalib = JSON.parse(savedCalib);
        if (parsedCalib && typeof parsedCalib === 'object') {
          setPageCalibrations(parsedCalib);
        } else {
          setPageCalibrations({});
        }
      } else {
        // Reset calibrations cleanly when switching to a document with no saved calibration
        setPageCalibrations({});
      }

      setDefaultCalibration({
        pointsPerMeter: DEFAULT_POINTS_PER_METER,
        calibrated: isBuiltInSampleRef.current,
        presetRatio: '1:100',
      });
      setSelectedMeasurementId(null);
      setUndoStack([]);
      setRedoStack([]);
      setHydratedFingerprint(docFingerprint);
    } catch (e) {
      console.warn('Failed loading isolated document measurements', e);
      setPageCalibrations({});
      setHydratedFingerprint(docFingerprint);
    }
  }, [docFingerprint, fileName, pdfDoc]);

  // Autosave measurements to localStorage (keyed by docFingerprint) + bridge non-demo items into unified project Takeoff BOQ
  useEffect(() => {
    if (!docFingerprint || !pdfDoc || hydratedFingerprint !== docFingerprint) return;
    try {
      localStorage.setItem(`albunyan_takeoff_m_${docFingerprint}`, JSON.stringify(measurements));
      localStorage.setItem(`albunyan_takeoff_init_${docFingerprint}`, 'true');
    } catch (e) {
      console.warn('Failed autosaving PDF measurements', e);
    }

    if (projectId) {
      const synced = syncPdfMeasurementsIntoTakeoffStore({
        projectId,
        sheetId: documentId ? `pdf-sheet-${projectId}-${documentId}` : undefined,
        pdfDocName: fileName,
        pdfDocFingerprint: docFingerprint,
        pdfItems: measurements,
      });
      setSyncedProjectCount(synced.length);
      onSyncedToProject?.(synced.length);
    }
  }, [measurements, docFingerprint, hydratedFingerprint, pdfDoc, projectId, documentId, fileName, onSyncedToProject]);

  // Autosave calibrations to localStorage (keyed by docFingerprint & guarded against cross-doc leakage)
  useEffect(() => {
    if (!docFingerprint || !pdfDoc || hydratedFingerprint !== docFingerprint) return;
    try {
      localStorage.setItem(`albunyan_takeoff_calib_${docFingerprint}`, JSON.stringify(pageCalibrations));
    } catch (e) {
      console.warn('Failed autosaving PDF calibrations', e);
    }
  }, [pageCalibrations, docFingerprint, pdfDoc, hydratedFingerprint]);

  // Get calibration for a specific page number
  const getCalibrationForPage = useCallback((pg: number): PdfScaleCalibration => {
    return pageCalibrations[pg] || defaultCalibration;
  }, [pageCalibrations, defaultCalibration]);

  // Current page calibration
  const currentCalibration = useMemo(() => {
    return getCalibrationForPage(currentPage);
  }, [getCalibrationForPage, currentPage]);

  // Apply calibration to page or all pages AND recalculate affected measurements
  const handleApplyCalibration = useCallback((newCalib: PdfScaleCalibration, applyToAll: boolean) => {
    if (applyToAll) {
      const updated: Record<number, PdfScaleCalibration> = {};
      for (let i = 1; i <= numPages; i++) {
        updated[i] = newCalib;
      }
      setPageCalibrations(updated);
      setDefaultCalibration(newCalib);
    } else {
      setPageCalibrations((prev) => ({
        ...prev,
        [currentPage]: newCalib,
      }));
    }

    // Recalculate existing measurements on affected page(s) using the new calibrated pointsPerMeter
    setMeasurements((prev) =>
      prev.map((m) => {
        if (!applyToAll && m.pageNumber !== currentPage) return m;
        if (!Array.isArray(m.pdfPoints) || m.pdfPoints.length === 0) {
          return {
            ...m,
            isUncalibrated: !newCalib.calibrated,
            updatedAt: new Date().toISOString(),
          };
        }
        const computed = computeTakeoffQuantity(
          m.toolType,
          m.pdfPoints,
          newCalib.pointsPerMeter,
          m.heightOrThickness
        );
        return {
          ...m,
          quantity: computed.quantity,
          unit: computed.unit,
          perimeterMeters: computed.perimeterMeters,
          isUncalibrated: !newCalib.calibrated,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, [numPages, currentPage]);

  // Push state to undo stack before mutation
  const pushUndoSnapshot = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-30), measurements]);
    setRedoStack([]);
  }, [measurements]);

  // Handlers for measurement operations
  const handleAddMeasurement = useCallback(
    (newItem: Omit<PdfMeasurementItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      pushUndoSnapshot();
      const pageCalib = getCalibrationForPage(newItem.pageNumber);
      const item: PdfMeasurementItem = {
        ...newItem,
        isUncalibrated: newItem.isUncalibrated ?? !pageCalib.calibrated,
        id: `pm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setMeasurements((prev) => [item, ...prev]);
      setSelectedMeasurementId(item.id);
    },
    [pushUndoSnapshot, getCalibrationForPage]
  );

  const handleUpdateMeasurement = useCallback(
    (id: string, updates: Partial<PdfMeasurementItem>) => {
      pushUndoSnapshot();
      setMeasurements((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...updates, updatedAt: new Date().toISOString() } : m))
      );
    },
    [pushUndoSnapshot]
  );

  const handleDeleteMeasurement = useCallback(
    (id: string) => {
      pushUndoSnapshot();
      setMeasurements((prev) => prev.filter((m) => m.id !== id));
      if (selectedMeasurementId === id) {
        setSelectedMeasurementId(null);
      }
    },
    [pushUndoSnapshot, selectedMeasurementId]
  );

  const handleDuplicateMeasurement = useCallback(
    (item: PdfMeasurementItem) => {
      pushUndoSnapshot();
      // Offset points by 15 native PDF points
      const offsetPoints = item.pdfPoints.map((p) => ({ x: p.x + 15, y: p.y + 15 }));
      const cloned: PdfMeasurementItem = {
        ...item,
        id: `pm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: `${item.name} (نسخة)`,
        pdfPoints: offsetPoints,
        isDemo: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setMeasurements((prev) => [cloned, ...prev]);
      setSelectedMeasurementId(cloned.id);
    },
    [pushUndoSnapshot]
  );

  // Clear all demo measurements with 1 click
  const handleClearDemoMeasurements = useCallback(() => {
    pushUndoSnapshot();
    setMeasurements((prev) => prev.filter((m) => !m.isDemo));
    setSelectedMeasurementId(null);
  }, [pushUndoSnapshot]);

  // Approve all demo measurements as real takeoff
  const handleApproveAllDemoMeasurements = useCallback(() => {
    pushUndoSnapshot();
    setMeasurements((prev) => prev.map((m) => ({ ...m, isDemo: false })));
  }, [pushUndoSnapshot]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, prev.length - 1));
    setRedoStack((prev) => [...prev, measurements]);
    setMeasurements(previous);
  }, [undoStack, measurements]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, prev.length - 1));
    setUndoStack((prev) => [...prev, measurements]);
    setMeasurements(next);
  }, [redoStack, measurements]);

  const handleClearSelection = useCallback(() => {
    setSelectedMeasurementId(null);
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea' && selectedMeasurementId) {
          handleDeleteMeasurement(selectedMeasurementId);
        }
      } else if (e.key === 'Escape') {
        handleClearSelection();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, handleDeleteMeasurement, handleClearSelection, selectedMeasurementId]);

  // Load PDF Document asynchronously with proper pdfDocRef cleanup
  const loadPdfDocument = useCallback(async (source: Uint8Array | ArrayBuffer | string | File, isSample = false) => {
    isBuiltInSampleRef.current = isSample;
    setHydratedFingerprint(null);
    setIsLoading(true);
    setErrorMessage(null);
    setLoadProgress('قراءة بيانات المستند...');

    const prevDoc = pdfDocRef.current as any;
    if (prevDoc) {
      pdfDocRef.current = null;
      setPdfDoc(null);
      // Allow React child renderers (PdfPageRenderer / ThumbnailItem) to unmount and cancel active RenderTasks first
      await new Promise((r) => setTimeout(r, 40));
      try {
        await Promise.resolve(prevDoc.destroy?.()).catch(() => {});
      } catch {
        // cleanup ignore
      }
    }

    try {
      let dataToLoad: Uint8Array | ArrayBuffer | string;

      if (source instanceof File) {
        setFileName(source.name);
        const arrayBuf = await source.arrayBuffer();
        dataToLoad = new Uint8Array(arrayBuf);
        setCurrentSourceBytes(new Uint8Array(arrayBuf));
      } else if (source instanceof Uint8Array) {
        dataToLoad = source.slice();
        setCurrentSourceBytes(source.slice());
      } else if (typeof source === 'string' && extractIdbDocId(source)) {
        const idbDocId = extractIdbDocId(source)!;
        const bytes = await loadDocumentBytes(idbDocId);
        if (!bytes || bytes.length === 0) {
          setIsLoading(false);
          setErrorMessage(
            'ملف PDF محفوظ محلياً على متصفح آخر (IndexedDB) وغير متوفر حالياً. يرجى إعادة رفع الملف عبر زر "رفع ملف PDF".'
          );
          return;
        }
        dataToLoad = bytes.slice();
        setCurrentSourceBytes(bytes.slice());
      } else if (typeof source === 'string' && source.startsWith('data:')) {
        const base64Part = source.split(',')[1] || '';
        const binaryStr = atob(base64Part);
        const len = binaryStr.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        dataToLoad = bytes;
        setCurrentSourceBytes(bytes);
      } else {
        dataToLoad = source;
      }

      setLoadProgress('تحليل صفحات وعناصر المخطط الهندسي...');

      await ensurePdfWorker();
      const loadingTask = pdfjsLib.getDocument(
        typeof dataToLoad === 'string'
          ? { url: dataToLoad }
          : { data: dataToLoad }
      );

      loadingTask.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
        if (total > 0) {
          const pct = Math.round((loaded / total) * 100);
          setLoadProgress(`جارِ التحميل: ${pct}%`);
        }
      };

      const doc = await loadingTask.promise;
      pdfDocRef.current = doc;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setCurrentPage(1);
      setIsLoading(false);

      // Auto calculate fit to width for page 1
      const page1 = await doc.getPage(1);
      const viewport = page1.getViewport({ scale: 1 });
      const containerWidth = scrollAreaRef.current?.clientWidth || 1000;
      const targetScale = Math.max(0.25, Math.min(3.0, (containerWidth - 60) / viewport.width));
      setScale(Number(targetScale.toFixed(2)));
    } catch (err: any) {
      console.error('Failed to load PDF document', err);
      setIsLoading(false);
      setErrorMessage(
        err?.message || 'تعذر قراءة ملف PDF. يرجى التأكد من سلامة وصيغة الملف.'
      );
    }
  }, []);

  // Initial load & source update effect
  useEffect(() => {
    if (initialPdfSource) {
      loadPdfDocument(initialPdfSource as any, false);
    } else {
      const defaultA1 = generateArchitecturalA1Pdf();
      loadPdfDocument(defaultA1, true);
    }

    return () => {
      if (pdfDocRef.current) {
        const docToDestroy = pdfDocRef.current as any;
        pdfDocRef.current = null;
        setTimeout(() => {
          Promise.resolve(docToDestroy.destroy?.()).catch(() => {});
        }, 0);
      }
    };
  }, [initialPdfSource, loadPdfDocument]);

  // Fit calculations
  const applyFitMode = useCallback(async (mode: PdfFitMode) => {
    if (!pdfDoc) return;
    setFitMode(mode);

    try {
      const page = await pdfDoc.getPage(currentPage);
      const viewport = page.getViewport({ scale: 1, rotation });
      const scrollEl = scrollAreaRef.current;
      if (!scrollEl) return;

      const availWidth = scrollEl.clientWidth - 48;
      const availHeight = scrollEl.clientHeight - 48;

      if (mode === 'width') {
        const s = availWidth / viewport.width;
        setScale(Number(Math.max(0.15, Math.min(4.0, s)).toFixed(2)));
      } else if (mode === 'page') {
        const sWidth = availWidth / viewport.width;
        const sHeight = availHeight / viewport.height;
        const s = Math.min(sWidth, sHeight);
        setScale(Number(Math.max(0.15, Math.min(4.0, s)).toFixed(2)));
      }
    } catch (e) {
      console.warn('Fit calculation failed', e);
    }
  }, [pdfDoc, currentPage, rotation]);

  const handleSetFitMode = (mode: PdfFitMode) => {
    applyFitMode(mode);
  };

  const handleZoomIn = () => {
    setFitMode('custom');
    setScale((prev) => Math.min(4.0, Number((prev + 0.25).toFixed(2))));
  };

  const handleZoomOut = () => {
    setFitMode('custom');
    setScale((prev) => Math.max(0.25, Number((prev - 0.25).toFixed(2))));
  };

  const handleRotateCw = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleRotateCcw = () => {
    setRotation((prev) => (prev - 90 + 360) % 360);
  };

  const scrollToPage = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    const pageEl = document.getElementById(`pdf-page-${pageNumber}`);
    if (pageEl) {
      pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (toolMode !== 'pan' || activeMeasurementTool !== 'select') return;
    const scrollEl = scrollAreaRef.current;
    if (!scrollEl) return;

    setIsPanning(true);
    setPanStart({
      x: e.clientX,
      y: e.clientY,
      scrollLeft: scrollEl.scrollLeft,
      scrollTop: scrollEl.scrollTop,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning || toolMode !== 'pan') return;
    const scrollEl = scrollAreaRef.current;
    if (!scrollEl) return;

    const dx = e.clientX - panStart.x;
    const dy = e.clientY - panStart.y;
    scrollEl.scrollLeft = panStart.scrollLeft - dx;
    scrollEl.scrollTop = panStart.scrollTop - dy;
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleLoadSample = (type: 'arch_a1' | 'struct_a0' | 'spec_book') => {
    if (type === 'arch_a1') {
      setFileName('Al-Bunyan-Architectural-Plan-A1.pdf');
      const bytes = generateArchitecturalA1Pdf();
      loadPdfDocument(bytes, true);
    } else if (type === 'struct_a0') {
      setFileName('Al-Bunyan-Structural-Footings-A0.pdf');
      const bytes = generateStructuralA0Pdf();
      loadPdfDocument(bytes, true);
    } else if (type === 'spec_book') {
      setFileName('Al-Bunyan-Specification-Book-25p.pdf');
      const bytes = generateMultiPageSpecBook(25);
      loadPdfDocument(bytes, true);
    }
  };

  const handlePrint = () => {
    if (!currentSourceBytes) return;
    const blob = new Blob([currentSourceBytes as any], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = blobUrl;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
        URL.revokeObjectURL(blobUrl);
      }, 5000);
    };
  };

  const handleDownload = () => {
    if (!currentSourceBytes) return;
    const blob = new Blob([currentSourceBytes as any], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Selected measurement item
  const selectedMeasurement = useMemo(() => {
    return measurements.find((m) => m.id === selectedMeasurementId) || null;
  }, [measurements, selectedMeasurementId]);

  return (
    <div
      ref={containerRef}
      className={`flex flex-col w-full h-full bg-slate-100 dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 overflow-hidden select-none relative ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      {/* 1. Global PDF Document Toolbar */}
      <PdfViewerToolbar
        currentPage={currentPage}
        numPages={numPages}
        scale={scale}
        rotation={rotation}
        fitMode={fitMode}
        toolMode={toolMode}
        isThumbnailOpen={isThumbnailOpen}
        isFullscreen={isFullscreen}
        searchQuery={searchQuery}
        isSearching={isSearching}
        showTextLayer={showTextLayer}
        showAnnotationLayer={showAnnotationLayer}
        onPrevPage={() => scrollToPage(Math.max(1, currentPage - 1))}
        onNextPage={() => scrollToPage(Math.min(numPages, currentPage + 1))}
        onJumpToPage={scrollToPage}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onSetScale={(s) => {
          setFitMode('custom');
          setScale(s);
        }}
        onSetFitMode={handleSetFitMode}
        onRotateCw={handleRotateCw}
        onRotateCcw={handleRotateCcw}
        onToggleThumbnails={() => setIsThumbnailOpen(!isThumbnailOpen)}
        onToggleFullscreen={handleToggleFullscreen}
        onSetToolMode={setToolMode}
        onSearchChange={setSearchQuery}
        onToggleSearch={() => {
          setIsSearching(!isSearching);
          if (isSearching) setSearchQuery('');
        }}
        onToggleTextLayer={() => setShowTextLayer(!showTextLayer)}
        onToggleAnnotationLayer={() => setShowAnnotationLayer(!showAnnotationLayer)}
        onUploadFile={(file) => loadPdfDocument(file, false)}
        onDownload={handleDownload}
        onPrint={handlePrint}
        onLoadSample={handleLoadSample}
      />

      {/* 2. Digital Measurement & Takeoff Toolbar */}
      <PdfMeasurementToolbar
        activeTool={activeMeasurementTool}
        onSelectTool={(t) => {
          setActiveMeasurementTool(t);
          if (t !== 'select') {
            setToolMode('measure');
          }
        }}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        calibration={currentCalibration}
        onStartCalibration={() => setActiveMeasurementTool('calibrate')}
        onOpenScaleModal={() => setIsScaleModalOpen(true)}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        hasSelection={!!selectedMeasurementId}
        onDeleteSelected={() => selectedMeasurementId && handleDeleteMeasurement(selectedMeasurementId)}
        onDuplicateSelected={() => selectedMeasurement && handleDuplicateMeasurement(selectedMeasurement)}
        onClearSelection={handleClearSelection}
        heightOrThickness={heightOrThickness}
        onChangeHeightOrThickness={setHeightOrThickness}
        totalMeasurementsCount={measurements.length}
      />

      {/* Uncalibrated Scale Warning Banner */}
      {!currentCalibration.calibrated && pdfDoc && !isLoading && (
        <div className="px-4 py-1.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Scale className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="truncate font-semibold">
              الصفحة #{currentPage} غير معايرة بمقياس موثوق — القياسات المسجلة قبل المعايرة لا تُرحّل إلى جدول BOQ الرسمي.
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                setToolMode('measure');
                setActiveMeasurementTool('calibrate');
              }}
              className="h-6 px-2.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[11px] cursor-pointer transition-colors"
            >
              معايرة بنقطتين
            </button>
            <button
              onClick={() => setIsScaleModalOpen(true)}
              className="h-6 px-2.5 rounded bg-white dark:bg-[#1B263B] border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-semibold text-[11px] cursor-pointer transition-colors"
            >
              اختيار نسبة المقياس
            </button>
          </div>
        </div>
      )}

      {/* 3. Main Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        {pdfDoc && (
          <PdfThumbnailSidebar
            pdfDocument={pdfDoc}
            numPages={numPages}
            currentPage={currentPage}
            onSelectPage={scrollToPage}
            isOpen={isThumbnailOpen}
            onToggle={() => setIsThumbnailOpen(false)}
          />
        )}

        {/* Center: PDF Drawing Viewport */}
        <div
          ref={scrollAreaRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`flex-1 h-full overflow-auto bg-slate-200/80 dark:bg-[#0B1220] p-6 flex flex-col items-center custom-scrollbar ${
            toolMode === 'pan' && activeMeasurementTool === 'select'
              ? isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-crosshair'
          }`}
        >
          {isLoading && (
            <div className="m-auto flex flex-col items-center gap-3 p-8 rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] shadow-xl">
              <Loader2 className="w-9 h-9 text-[#B48A3E] dark:text-[#C9A24D] animate-spin" />
              <p className="text-sm font-bold text-slate-900 dark:text-white">{loadProgress}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">محرك Mozilla PDF.js v6.x عالي الدقة</p>
            </div>
          )}

          {errorMessage && (
            <div className="m-auto max-w-md flex flex-col items-center text-center p-6 rounded-2xl bg-white dark:bg-[#111A2E] border border-rose-300 dark:border-rose-800/60 shadow-xl">
              <AlertCircle className="w-11 h-11 text-rose-600 dark:text-rose-400 mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">خطأ في فتح مستند PDF</h3>
              <p className="text-xs text-rose-700 dark:text-rose-300 mb-4">{errorMessage}</p>
              <button
                onClick={() => handleLoadSample('arch_a1')}
                className="h-9 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                إعادة تعيين وتحميل المخطط المعماري النموذجي
              </button>
            </div>
          )}

          {pdfDoc && !isLoading && !errorMessage && (
            <div className="flex flex-col items-center w-full min-w-min">
              {Array.from({ length: numPages }, (_, i) => i + 1).map((pg) => (
                <PdfPageRenderer
                  key={`${pg}-${rotation}-${docFingerprint}`}
                  pdfDocument={pdfDoc}
                  pageNumber={pg}
                  scale={scale}
                  rotation={rotation}
                  annotations={externalAnnotations}
                  searchQuery={searchQuery}
                  isCurrentPage={currentPage === pg}
                  onPageVisible={(p) => setCurrentPage(p)}
                  showTextLayer={showTextLayer}
                  showAnnotationLayer={showAnnotationLayer}
                  measurements={measurements}
                  activeMeasurementTool={activeMeasurementTool}
                  activeCategory={activeCategory}
                  calibration={getCalibrationForPage(pg)}
                  selectedMeasurementId={selectedMeasurementId}
                  onSelectMeasurement={setSelectedMeasurementId}
                  onAddMeasurement={handleAddMeasurement}
                  onUpdateMeasurement={handleUpdateMeasurement}
                  onApplyCalibration={(newCalib) => handleApplyCalibration(newCalib, false)}
                  heightOrThickness={heightOrThickness}
                />
              ))}
            </div>
          )}
        </div>

        <PdfMeasurementPropertiesPanel
          selectedMeasurement={selectedMeasurement}
          onUpdateMeasurement={handleUpdateMeasurement}
          onDeleteMeasurement={handleDeleteMeasurement}
          onDuplicateMeasurement={handleDuplicateMeasurement}
          onClearDemoMeasurements={handleClearDemoMeasurements}
          onApproveAllDemoMeasurements={handleApproveAllDemoMeasurements}
          allMeasurements={measurements}
          currentPage={currentPage}
          onSelectMeasurement={setSelectedMeasurementId}
          calibration={currentCalibration}
          isOpen={isPropertiesOpen}
          onToggle={() => setIsPropertiesOpen(false)}
        />
      </div>

      {/* 4. Bottom Status Bar */}
      <div className="h-8 bg-white dark:bg-[#111A2E] border-t border-slate-200 dark:border-[#223049] px-3 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 select-none shrink-0 font-mono">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-semibold min-w-0">
            <FileText className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
            <span className="truncate max-w-[240px] font-sans">{fileName}</span>
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="tabular-nums">صفحة {currentPage} / {numPages}</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-[#9C742E] dark:text-[#C9A24D] font-semibold tabular-nums">
            عناصر الحصر: {measurements.length}
          </span>
          {measurements.some((m) => m.isDemo) && (
            <span className="text-amber-700 dark:text-amber-400 font-sans font-semibold">
              · يتضمن بنوداً تجريبية
            </span>
          )}
          {projectId && (
            <span className="text-emerald-700 dark:text-emerald-400 font-sans font-semibold">
              · متزامن: {syncedProjectCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsBoqModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 h-6 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold font-sans transition-colors cursor-pointer"
            title="فتح جدول حصر الكميات والمقايسة التقديرية"
          >
            <Calculator className="w-3 h-3" />
            <span>جدول الكميات (BOQ)</span>
          </button>

          <span className="text-slate-300 dark:text-slate-700">|</span>
          <button
            onClick={() => setIsPropertiesOpen(!isPropertiesOpen)}
            className="flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-[#B48A3E] dark:hover:text-[#C9A24D] transition-colors font-sans text-[11px] cursor-pointer"
          >
            <Sliders className="w-3 h-3" />
            <span>{isPropertiesOpen ? 'إخفاء الخصائص' : 'إظهار الخصائص'}</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
          <span className="text-[#9C742E] dark:text-[#C9A24D] tabular-nums hidden sm:inline">
            مقياس: {currentCalibration.presetRatio || '1:100'} ({currentCalibration.pointsPerMeter.toFixed(1)} pt/m)
          </span>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
          <span className="text-slate-700 dark:text-slate-200 tabular-nums hidden sm:inline">
            {Math.round(scale * 100)}%
          </span>
          <span className="text-slate-300 dark:text-slate-700 hidden md:inline">|</span>
          <span className="text-emerald-700 dark:text-emerald-400 hidden md:flex items-center gap-1 font-sans text-[11px] font-semibold">
            <CheckCircle2 className="w-3 h-3" />
            <span>محرك PDF نشط</span>
          </span>
        </div>
      </div>

      {/* 5. Scale Calibration Modal */}
      <PdfScaleModal
        isOpen={isScaleModalOpen}
        onClose={() => setIsScaleModalOpen(false)}
        calibration={currentCalibration}
        currentPage={currentPage}
        numPages={numPages}
        onApplyCalibration={handleApplyCalibration}
      />

      {/* 6. BOQ Generator & Export Modal */}
      <PdfTakeoffBoqModal
        isOpen={isBoqModalOpen}
        onClose={() => setIsBoqModalOpen(false)}
        measurements={measurements}
        fileName={fileName}
        pageCalibrations={pageCalibrations}
        defaultCalibration={defaultCalibration}
      />
    </div>
  );
};
