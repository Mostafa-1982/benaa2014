import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import {
  TakeoffMeasurement,
  DrawingSheet,
  TakeoffToolType,
  TakeoffCategory,
  RateLibraryItem
} from '../../types/takeoff';
import {
  SAMPLE_DRAWING_SHEETS,
  SAMPLE_INITIAL_MEASUREMENTS,
  DEFAULT_RATE_LIBRARY,
  TAKEOFF_CATEGORIES
} from '../../data/takeoffSampleData';
import { useApp } from '../../context/AppContext';
import { auth, db } from '../../lib/firebase';
import { collection, doc, setDoc, deleteDoc, getDocs, query, where } from 'firebase/firestore';
import { loadDocumentBytes, extractIdbDocId } from '../../lib/documentStorage';
import {
  INTEGRATION_EVENT_TAKEOFF_UPDATED,
  enqueueSyncMutation,
  readAllTakeoffMeasurements,
  recalculateTakeoffMeasurementsForScale,
  STORAGE_KEY_TAKEOFF_MEASUREMENTS,
  STORAGE_KEY_TAKEOFF_SHEETS,
  STORAGE_KEY_TAKEOFF_RATES,
} from '../../lib/integrationStore';
import { generateBimElementsFromDrawing, buildBimModelForProject } from '../bim/bimModelData';
import { BimElement } from '../bim/types';
import { TakeoffToolbar } from './TakeoffToolbar';
import { TakeoffLeftSidebar } from './TakeoffLeftSidebar';
import { TakeoffRightSidebar } from './TakeoffRightSidebar';
import { TakeoffCanvas } from './TakeoffCanvas';
import { TakeoffBoqPanel } from './TakeoffBoqPanel';
import { RateLibraryModal } from './RateLibraryModal';
import { DrawingUploadModal } from './DrawingUploadModal';
import { exportTakeoffToExcel, exportTakeoffToPdf } from './TakeoffExportEngine';
import { CheckCircle2, X, Loader2 } from 'lucide-react';

const EngineeringPdfViewer = React.lazy(() =>
  import('../pdf/EngineeringPdfViewer').then((m) => ({ default: m.EngineeringPdfViewer }))
);

export const TakeoffModule: React.FC = () => {
  const { projects, selectedProject, setSelectedProject } = useApp();

  const activeProject = useMemo(() => {
    return selectedProject || projects[0] || null;
  }, [selectedProject, projects]);

  const activeProjectId = activeProject?.id || 'proj-01';

  // 1. All stored sheets across projects (filter per activeProjectId below)
  const [sheets, setSheets] = useState<DrawingSheet[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TAKEOFF_SHEETS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed reading sheets from localStorage', e);
    }
    return SAMPLE_DRAWING_SHEETS;
  });

  // 2. All measurements across projects (filter per activeProjectId below)
  const [measurements, setMeasurements] = useState<TakeoffMeasurement[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TAKEOFF_MEASUREMENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed reading measurements from localStorage', e);
    }
    return SAMPLE_INITIAL_MEASUREMENTS;
  });

  // 3. Rate Library state
  const [rates, setRates] = useState<RateLibraryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TAKEOFF_RATES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed reading rates from localStorage', e);
    }
    return DEFAULT_RATE_LIBRARY;
  });

  // 4. UI Workspace State
  const [activeTool, setActiveTool] = useState<TakeoffToolType>('select');
  const [activeCategory, setActiveCategory] = useState<TakeoffCategory>('concrete');
  const [selectedMeasurementId, setSelectedMeasurementId] = useState<string | null>(null);

  // Financial percentages
  const [overheadPct, setOverheadPct] = useState<number>(10);
  const [profitPct, setProfitPct] = useState<number>(15);
  const [vatPct, setVatPct] = useState<number>(5);

  // Panels & Modals state
  const [isBoqOpen, setIsBoqOpen] = useState<boolean>(false);
  const [includeDemoInBoq, setIncludeDemoInBoq] = useState<boolean>(false);
  const [includeUncalibratedInBoq, setIncludeUncalibratedInBoq] = useState<boolean>(false);
  const [isRateLibraryOpen, setIsRateLibraryOpen] = useState<boolean>(false);
  const [isDrawingUploadOpen, setIsDrawingUploadOpen] = useState<boolean>(false);
  const [isPdfViewerOpen, setIsPdfViewerOpen] = useState<boolean>(false);
  const [resolvedPdfSource, setResolvedPdfSource] = useState<Uint8Array | string | null>(null);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Hydrate Takeoff sheets & measurements from Firestore when Firebase user is authenticated & verified
  useEffect(() => {
    let mounted = true;
    const loadRemoteTakeoff = async () => {
      if (!auth?.currentUser || !auth.currentUser.emailVerified) return;
      try {
        const uid = auth.currentUser.uid;
        const [sheetsSnap, measSnap] = await Promise.all([
          getDocs(query(collection(db, 'takeoff_sheets'), where('ownerUid', '==', uid))),
          getDocs(query(collection(db, 'takeoff_measurements'), where('ownerUid', '==', uid))),
        ]);
        if (!mounted) return;
        if (!sheetsSnap.empty) {
          const remoteSheets = sheetsSnap.docs.map((d) => ({ ...d.data(), id: d.id } as DrawingSheet));
          setSheets((prev) => {
            const byId = new Map(prev.map((s) => [s.id, s]));
            remoteSheets.forEach((rs) => byId.set(rs.id, rs));
            return Array.from(byId.values());
          });
        }
        if (!measSnap.empty) {
          const remoteMeas = measSnap.docs.map((d) => ({ ...d.data(), id: d.id } as TakeoffMeasurement));
          setMeasurements((prev) => {
            const byId = new Map(prev.map((m) => [m.id, m]));
            remoteMeas.forEach((rm) => byId.set(rm.id, rm));
            return Array.from(byId.values());
          });
        }
      } catch (err) {
        console.warn('Firestore takeoff initial fetch skipped/offline:', err);
      }
    };
    loadRemoteTakeoff();
    return () => {
      mounted = false;
    };
  }, []);

  // Listen to cross-module integration events (PDF Viewer, BIM Viewer, or Backup Restore updates)
  useEffect(() => {
    const handleExternalUpdate = (ev: Event) => {
      const fresh = readAllTakeoffMeasurements();
      setMeasurements(fresh);
      const detail = (ev as CustomEvent<{ restored?: boolean }>)?.detail;
      if (detail?.restored) {
        try {
          const savedSheets = localStorage.getItem(STORAGE_KEY_TAKEOFF_SHEETS);
          if (savedSheets) {
            const parsedSheets = JSON.parse(savedSheets);
            if (Array.isArray(parsedSheets) && parsedSheets.length > 0) setSheets(parsedSheets);
          }
          const savedRates = localStorage.getItem(STORAGE_KEY_TAKEOFF_RATES);
          if (savedRates) {
            const parsedRates = JSON.parse(savedRates);
            if (Array.isArray(parsedRates) && parsedRates.length > 0) setRates(parsedRates);
          }
        } catch {
          // ignore malformed localStorage
        }
      }
    };
    window.addEventListener(INTEGRATION_EVENT_TAKEOFF_UPDATED, handleExternalUpdate);
    return () => {
      window.removeEventListener(INTEGRATION_EVENT_TAKEOFF_UPDATED, handleExternalUpdate);
    };
  }, []);

  // Support Esc key to close full-screen Engineering PDF Viewer overlay
  useEffect(() => {
    if (!isPdfViewerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        setIsPdfViewerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPdfViewerOpen]);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TAKEOFF_SHEETS, JSON.stringify(sheets));
    } catch (e) {
      console.warn('Failed to save sheets to localStorage', e);
    }
  }, [sheets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TAKEOFF_MEASUREMENTS, JSON.stringify(measurements));
    } catch (e) {
      console.warn('Failed to save measurements to localStorage', e);
    }
  }, [measurements]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TAKEOFF_RATES, JSON.stringify(rates));
    } catch (e) {
      console.warn('Failed to save rates to localStorage', e);
    }
  }, [rates]);

  // Helper to sync a sheet or measurement to Firestore (with offline / unauthenticated outbox fallback)
  const syncSheetRemote = useCallback(async (sheet: DrawingSheet) => {
    const sanitized = JSON.parse(JSON.stringify(sheet));
    if (
      (typeof navigator !== 'undefined' && !navigator.onLine) ||
      !auth?.currentUser ||
      !auth.currentUser.emailVerified
    ) {
      enqueueSyncMutation({ collection: 'takeoff_sheets', docId: sheet.id, op: 'set', payload: sanitized });
      return;
    }
    try {
      await setDoc(doc(db, 'takeoff_sheets', sheet.id), {
        ...sanitized,
        ownerUid: auth.currentUser.uid,
      });
    } catch {
      enqueueSyncMutation({ collection: 'takeoff_sheets', docId: sheet.id, op: 'set', payload: sanitized });
    }
  }, []);

  const syncMeasurementRemote = useCallback(async (m: TakeoffMeasurement) => {
    const sanitized = JSON.parse(JSON.stringify(m));
    if (
      (typeof navigator !== 'undefined' && !navigator.onLine) ||
      !auth?.currentUser ||
      !auth.currentUser.emailVerified
    ) {
      enqueueSyncMutation({ collection: 'takeoff_measurements', docId: m.id, op: 'set', payload: sanitized });
      return;
    }
    try {
      await setDoc(doc(db, 'takeoff_measurements', m.id), {
        ...sanitized,
        ownerUid: auth.currentUser.uid,
      });
    } catch {
      enqueueSyncMutation({ collection: 'takeoff_measurements', docId: m.id, op: 'set', payload: sanitized });
    }
  }, []);

  const deleteMeasurementRemote = useCallback(async (id: string) => {
    if (
      (typeof navigator !== 'undefined' && !navigator.onLine) ||
      !auth?.currentUser ||
      !auth.currentUser.emailVerified
    ) {
      enqueueSyncMutation({ collection: 'takeoff_measurements', docId: id, op: 'delete' });
      return;
    }
    try {
      await deleteDoc(doc(db, 'takeoff_measurements', id));
    } catch {
      enqueueSyncMutation({ collection: 'takeoff_measurements', docId: id, op: 'delete' });
    }
  }, []);

  // Synthesize sheets from project's attached documents (PDF / CAD / Images) so project documents appear directly in Takeoff
  const projectSheets = useMemo(() => {
    const nativeProjectSheets = sheets.filter((s) => s.projectId === activeProjectId);
    const attachedDocs = activeProject?.documents || [];
    const docSheets: DrawingSheet[] = attachedDocs
      .filter((d) => /\.pdf$/i.test(d.fileName) || d.category === 'architectural' || d.category === 'structural' || d.category === 'mep')
      .map((d, idx) => {
        const isImage = /\.(png|jpe?g|webp|gif|bmp)$/i.test(d.fileName) || (d.url || '').startsWith('data:image/');
        const isPdf = !isImage && (/\.pdf$/i.test(d.fileName) || (d.url || '').includes('pdf') || (d.url || '').startsWith('idb://'));
        const discipline: DrawingSheet['discipline'] =
          d.category === 'structural' ? 'structural' : d.category === 'mep' ? 'electrical' : 'architectural';
        return {
          id: `pdf-sheet-${activeProjectId}-${d.id}`,
          projectId: activeProjectId,
          documentId: d.id,
          title: d.title,
          discipline,
          floor: 'مستند مرفق بالمشروع',
          sheetNumber: `DOC-${idx + 1}`,
          fileType: isPdf ? 'pdf' : 'image',
          fileUrl: d.url,
          pageNumber: 1,
          totalPages: 1,
          scale: {
            calibrated: false,
            pixelsPerMeter: 40,
            knownDistanceMeters: 5.0,
            presetRatio: '1:100',
          },
          createdAt: d.uploadDate,
        };
      });

    const existingIds = new Set(nativeProjectSheets.map((s) => s.id));
    return [...nativeProjectSheets, ...docSheets.filter((ds) => !existingIds.has(ds.id))];
  }, [sheets, activeProjectId, activeProject?.documents]);

  const [activeSheetId, setActiveSheetId] = useState<string>(() => projectSheets[0]?.id || '');

  useEffect(() => {
    if (!projectSheets.some((s) => s.id === activeSheetId)) {
      setActiveSheetId(projectSheets[0]?.id || '');
    }
    setSelectedMeasurementId(null);
  }, [activeProjectId, projectSheets, activeSheetId]);

  // Scoped measurements for activeProjectId only
  const projectMeasurements = useMemo(() => {
    return measurements.filter((m) => m.projectId === activeProjectId);
  }, [measurements, activeProjectId]);

  // Load BIM elements for this project so BOQ items can link to 3D BIM components
  const projectBimElements = useMemo<BimElement[]>(() => {
    try {
      const saved = localStorage.getItem(`albunyan_bim_model_${activeProjectId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
        if (Array.isArray(parsed?.elements)) return parsed.elements;
      }
    } catch {}
    return activeProject ? buildBimModelForProject(activeProject).elements : generateBimElementsFromDrawing();
  }, [activeProjectId, activeProject]);

  const activeSheet = useMemo(() => {
    return projectSheets.find((s) => s.id === activeSheetId) || projectSheets[0];
  }, [projectSheets, activeSheetId]);

  const selectedMeasurement = useMemo(() => {
    return projectMeasurements.find((m) => m.id === selectedMeasurementId) || null;
  }, [projectMeasurements, selectedMeasurementId]);

  // Resolve IndexedDB bytes whenever EngineeringPdfViewer is opened
  useEffect(() => {
    let mounted = true;
    const resolve = async () => {
      if (!isPdfViewerOpen || !activeSheet?.fileUrl) {
        setResolvedPdfSource(null);
        return;
      }
      const idbId = extractIdbDocId(activeSheet.fileUrl) || activeSheet.documentId || activeSheet.id;
      if (activeSheet.fileUrl.startsWith('idb://') && idbId) {
        const bytes = await loadDocumentBytes(idbId);
        if (mounted) setResolvedPdfSource(bytes);
      } else {
        setResolvedPdfSource(activeSheet.fileUrl);
      }
    };
    resolve();
    return () => {
      mounted = false;
    };
  }, [isPdfViewerOpen, activeSheet?.id, activeSheet?.fileUrl, activeSheet?.documentId]);

  // Handlers
  const handleAddMeasurement = (
    newM: Omit<TakeoffMeasurement, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!activeSheet) return;
    const matchingRate = rates.find((r) => r.category === newM.category);
    const catDefaults = TAKEOFF_CATEGORIES[newM.category];

    const matRate = newM.materialRate || matchingRate?.materialRate || catDefaults?.defaultMaterialRate || 0;
    const labRate = newM.laborRate || matchingRate?.laborRate || catDefaults?.defaultLaborRate || 0;
    const totalUnitRate = matRate + labRate;
    const totalCost = Number((newM.quantity * totalUnitRate).toFixed(2));

    const measurement: TakeoffMeasurement = {
      ...newM,
      id: `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sheetId: activeSheet.id,
      projectId: activeProjectId,
      sourceEngine: 'canvas',
      isDemo: false,
      isUncalibrated: newM.isUncalibrated ?? !activeSheet.scale?.calibrated,
      materialRate: matRate,
      laborRate: labRate,
      totalUnitRate,
      totalCost,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setMeasurements((prev) => [measurement, ...prev]);
    setSelectedMeasurementId(measurement.id);
    syncMeasurementRemote(measurement);
    showToast(`تم تسجيل قياس جديد: "${measurement.name}" (${measurement.quantity} ${measurement.unit})`);
  };

  const handleUpdateMeasurement = (id: string, updates: Partial<TakeoffMeasurement>) => {
    let updatedTarget: TakeoffMeasurement | null = null;
    setMeasurements((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;

        const updated = { ...m, ...updates, updatedAt: new Date().toISOString() };
        const matRate = updated.materialRate ?? m.materialRate;
        const labRate = updated.laborRate ?? m.laborRate;
        const totalUnitRate = matRate + labRate;
        const qty = updated.quantity ?? m.quantity;
        const totalCost = Number((qty * totalUnitRate).toFixed(2));

        updatedTarget = {
          ...updated,
          totalUnitRate,
          totalCost,
        };
        return updatedTarget;
      })
    );
    if (updatedTarget) {
      syncMeasurementRemote(updatedTarget);
    }
  };

  const handleDeleteMeasurement = (id: string) => {
    const target = measurements.find((m) => m.id === id);
    setMeasurements((prev) => prev.filter((m) => m.id !== id));
    if (selectedMeasurementId === id) {
      setSelectedMeasurementId(null);
    }
    deleteMeasurementRemote(id);
    if (target) {
      showToast(`تم حذف عنصر الحصر: "${target.name}"`);
    }
  };

  const handleDuplicateMeasurement = (m: TakeoffMeasurement) => {
    const offsetPoints = m.points.map((p) => ({ x: p.x + 20, y: p.y + 20 }));
    const cloned: TakeoffMeasurement = {
      ...m,
      id: `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: `${m.name} (نسخة)`,
      points: offsetPoints,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setMeasurements((prev) => [cloned, ...prev]);
    setSelectedMeasurementId(cloned.id);
    syncMeasurementRemote(cloned);
    showToast(`تم إنشاء نسخة من: "${m.name}"`);
  };

  const handleUpdateSheetScale = (
    sheetId: string,
    pixelsPerMeter: number,
    knownDistance: number,
    preset?: string
  ) => {
    let updatedSheet: DrawingSheet | null = null;
    setSheets((prev) => {
      const existsInState = prev.some((s) => s.id === sheetId);
      if (existsInState) {
        return prev.map((s) => {
          if (s.id !== sheetId) return s;
          updatedSheet = {
            ...s,
            scale: {
              ...s.scale,
              calibrated: true,
              pixelsPerMeter,
              knownDistanceMeters: knownDistance,
              presetRatio: preset || s.scale.presetRatio,
            },
          };
          return updatedSheet;
        });
      }
      // Also persist calibration for synthesized project document sheets
      const synthesized = projectSheets.find((s) => s.id === sheetId);
      if (!synthesized) return prev;
      updatedSheet = {
        ...synthesized,
        scale: {
          ...synthesized.scale,
          calibrated: true,
          pixelsPerMeter,
          knownDistanceMeters: knownDistance,
          presetRatio: preset || synthesized.scale.presetRatio,
        },
      };
      return [...prev, updatedSheet];
    });
    if (updatedSheet) syncSheetRemote(updatedSheet);

    // Recalculate existing canvas measurements on this sheet immediately
    setMeasurements((prev) => {
      const { updatedMeasurements, changedMeasurements } = recalculateTakeoffMeasurementsForScale(
        prev,
        sheetId,
        pixelsPerMeter,
        true
      );
      changedMeasurements.forEach((cm) => syncMeasurementRemote(cm));
      return updatedMeasurements;
    });

    showToast(`تمت معايرة مقياس المخطط وإعادة احتساب الكميات: ${pixelsPerMeter.toFixed(1)} بكسل / متر`);
  };

  const handleAddSheet = (newSheet: DrawingSheet) => {
    const projectBoundSheet = { ...newSheet, projectId: activeProjectId };
    setSheets((prev) => [...prev, projectBoundSheet]);
    setActiveSheetId(projectBoundSheet.id);
    syncSheetRemote(projectBoundSheet);
    showToast(`تم إدراج المخطط الجديد: "${projectBoundSheet.title}"`);
  };

  const handleUpdateMeasurementRate = (
    measurementId: string,
    matRate: number,
    labRate: number
  ) => {
    handleUpdateMeasurement(measurementId, {
      materialRate: matRate,
      laborRate: labRate,
    });
  };

  const handleProjectSwitch = (newProjId: string) => {
    const found = projects.find((p) => p.id === newProjId);
    if (found) setSelectedProject(found);
  };

  // Exporters (strictly scoped to active project + exclude demo/uncalibrated unless toggled)
  const handleExportExcel = () => {
    exportTakeoffToExcel(
      activeProject?.name || activeSheet?.title || 'مشروع منظومة بنيان',
      projectMeasurements,
      projectSheets,
      rates,
      overheadPct,
      profitPct,
      vatPct,
      { includeDemo: includeDemoInBoq, includeUncalibrated: includeUncalibratedInBoq }
    );
    showToast('تم تصدير ملف جدول الكميات (Excel .xlsx) بنجاح');
  };

  const handleExportPdf = () => {
    exportTakeoffToPdf(
      activeProject?.name || activeSheet?.title || 'مشروع منظومة بنيان',
      projectMeasurements,
      projectSheets,
      overheadPct,
      profitPct,
      vatPct,
      { includeDemo: includeDemoInBoq, includeUncalibrated: includeUncalibratedInBoq }
    );
    showToast('تم تصدير تقرير حصر الكميات الهندسي (PDF) بنجاح');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] w-full bg-slate-50 dark:bg-[#0B1220] rounded-xl border border-slate-200 dark:border-[#223049] overflow-hidden select-none relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#C9A24D]/50 text-slate-900 dark:text-slate-100 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Top Engineering Takeoff Toolbar */}
      <TakeoffToolbar
        activeTool={activeTool}
        onChangeTool={setActiveTool}
        activeCategory={activeCategory}
        onChangeCategory={setActiveCategory}
        sheets={projectSheets}
        activeSheetId={activeSheetId}
        onChangeSheet={setActiveSheetId}
        isBoqOpen={isBoqOpen}
        onToggleBoq={() => setIsBoqOpen(!isBoqOpen)}
        onOpenRateLibrary={() => setIsRateLibraryOpen(true)}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onUploadDrawing={() => setIsDrawingUploadOpen(true)}
        onOpenPdfViewer={() => setIsPdfViewerOpen(true)}
        projects={projects}
        activeProjectId={activeProjectId}
        onChangeProject={handleProjectSwitch}
      />

      {/* 2. Main CAD Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        <TakeoffLeftSidebar
          sheets={projectSheets}
          activeSheetId={activeSheetId}
          onSelectSheet={setActiveSheetId}
          measurements={projectMeasurements}
          selectedMeasurementId={selectedMeasurementId}
          onSelectMeasurement={setSelectedMeasurementId}
          onDeleteMeasurement={handleDeleteMeasurement}
          onUploadDrawing={() => setIsDrawingUploadOpen(true)}
        />

        {/* Center Drawing Canvas */}
        <div className="flex-1 h-full relative overflow-hidden bg-[#0E1729]">
          {activeSheet ? (
            <TakeoffCanvas
              sheet={activeSheet}
              measurements={projectMeasurements.filter((m) => m.sheetId === activeSheet.id)}
              activeTool={activeTool}
              activeCategory={activeCategory}
              selectedMeasurementId={selectedMeasurementId}
              onSelectMeasurement={setSelectedMeasurementId}
              onAddMeasurement={handleAddMeasurement}
              onUpdateMeasurement={handleUpdateMeasurement}
              onDeleteMeasurement={handleDeleteMeasurement}
              onUpdateSheetScale={handleUpdateSheetScale}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-3 p-6 text-center">
              <p className="text-sm font-bold text-white">
                لا توجد لوحات مرسومة لهذا المشروع ({activeProject?.name || activeProjectId})
              </p>
              <p className="text-xs text-slate-400 max-w-md">
                يمكنك إضافة مخطط هندسي جديد لبدء الحصر، أو استعراض قياسات PDF/BIM المتزامنة من جدول الكميات BOQ.
              </p>
              <div className="flex items-center gap-2.5 mt-1">
                <button
                  onClick={() => setIsDrawingUploadOpen(true)}
                  className="h-9 px-4 rounded-lg bg-[#B48A3E] hover:bg-[#9C742E] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  إضافة مخطط للمشروع
                </button>
                <button
                  onClick={() => setIsPdfViewerOpen(true)}
                  className="h-9 px-4 rounded-lg bg-[#1B263B] hover:bg-[#24324A] border border-[#324464] text-slate-100 text-xs font-semibold cursor-pointer transition-colors"
                >
                  فتح عارض PDF الهندسي
                </button>
              </div>
            </div>
          )}
        </div>

        <TakeoffRightSidebar
          selectedMeasurement={selectedMeasurement}
          onUpdateMeasurement={handleUpdateMeasurement}
          onDeleteMeasurement={handleDeleteMeasurement}
          onDuplicateMeasurement={handleDuplicateMeasurement}
          sheet={activeSheet}
          onUpdateSheetScale={handleUpdateSheetScale}
          onStartCalibration={() => setActiveTool('calibrate')}
          allMeasurements={projectMeasurements}
          bimElements={projectBimElements}
        />
      </div>

      {/* 3. Bottom BOQ Spreadsheet Drawer */}
      <TakeoffBoqPanel
        isOpen={isBoqOpen}
        onClose={() => setIsBoqOpen(false)}
        measurements={projectMeasurements}
        overheadPct={overheadPct}
        onChangeOverheadPct={setOverheadPct}
        profitPct={profitPct}
        onChangeProfitPct={setProfitPct}
        vatPct={vatPct}
        onChangeVatPct={setVatPct}
        includeDemo={includeDemoInBoq}
        onChangeIncludeDemo={setIncludeDemoInBoq}
        includeUncalibrated={includeUncalibratedInBoq}
        onChangeIncludeUncalibrated={setIncludeUncalibratedInBoq}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onUpdateMeasurementRate={handleUpdateMeasurementRate}
      />

      {/* 4. Modals */}
      <RateLibraryModal
        isOpen={isRateLibraryOpen}
        onClose={() => setIsRateLibraryOpen(false)}
        rates={rates}
        onUpdateRates={setRates}
      />

      <DrawingUploadModal
        isOpen={isDrawingUploadOpen}
        onClose={() => setIsDrawingUploadOpen(false)}
        onAddSheet={handleAddSheet}
        existingCount={projectSheets.length}
        projectId={activeProjectId}
      />

      {/* 5. Engineering PDF Viewer Overlay */}
      {isPdfViewerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-[#0B1220] select-none">
          <div className="h-12 bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] px-4 flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="truncate">
                عارض PDF الهندسي المتقدم — {activeProject?.name || 'منظومة بنيان'}
              </span>
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 font-mono hidden sm:inline">
                · A0/A1 Vector Drawings & Multi-Page
              </span>
            </div>
            <button
              onClick={() => setIsPdfViewerOpen(false)}
              className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-[#1B263B] dark:hover:bg-rose-950/50 text-slate-700 hover:text-rose-700 dark:text-slate-200 dark:hover:text-rose-300 border border-slate-200 dark:border-[#2B3B58] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>إغلاق العارض (Esc)</span>
            </button>
          </div>

          <div className="flex-1 overflow-hidden">
            <Suspense
              fallback={
                <div className="h-full w-full flex flex-col items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin text-[#B48A3E] dark:text-[#C9A24D]" />
                  <span className="font-semibold">جارٍ تهيئة عارض PDF الهندسي المتقدم...</span>
                </div>
              }
            >
              <EngineeringPdfViewer
                key={activeSheet?.id || 'default'}
                initialPdfSource={
                  activeSheet?.fileType === 'pdf'
                    ? (resolvedPdfSource || activeSheet.fileUrl || null)
                    : null
                }
                initialFileName={activeSheet?.title ? `${activeSheet.title}.pdf` : undefined}
                projectId={activeProjectId}
                documentId={activeSheet?.documentId || activeSheet?.id}
                onClose={() => setIsPdfViewerOpen(false)}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
};
