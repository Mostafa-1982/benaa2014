import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useApp } from '../../context/AppContext';
import {
  enqueueSyncMutation,
  readSyncOutbox,
  syncBimElementToTakeoffStore,
  summarizeProjectBimModel,
  BimCostImpact,
  INTEGRATION_EVENT_BIM_UPDATED,
} from '../../lib/integrationStore';
import {
  BimElement,
  BimDiscipline,
  BimCategory,
  BimLevelId,
  BimRenderMode,
  BimCameraPreset,
  BimSectionPlane,
  BimSectionBoxBounds,
  DrawingAnalysisReport,
} from './types';
import {
  generateBimElementsFromDrawing,
  generateDrawingAnalysisReport,
  adaptBimModelForProject,
  buildBimModelForProject,
} from './bimModelData';
import {
  recalibrateBimModel,
  approveBimElement,
  recomputeReportFromElements,
} from './drawingAnalyzer';
import {
  createBimMaterials,
  buildBimGridsAndLevels,
  buildBimMeshes,
  computeModelBounds,
  disposeSceneGroup,
} from './BimModelGenerator';
import { BimModelTree } from './BimModelTree';
import { BimPropertiesPanel } from './BimPropertiesPanel';
import { BimAuditModal, getModelVerificationBadgeStyle } from './BimAuditModal';
import { BimImportModal } from './BimImportModal';
import {
  Sliders,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  RotateCcw,
  Building,
  Ruler,
  Scissors,
  ShieldCheck,
  UploadCloud,
  Save,
  Eye,
  FolderTree,
  Box,
  DollarSign,
  Focus,
  Palette,
  AlertTriangle,
  X,
} from 'lucide-react';

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export const BimViewer3D: React.FC = () => {
  const { projects, selectedProject, setSelectedProject } = useApp();
  const mountRef = useRef<HTMLDivElement>(null);

  // Core State — Strictly initializes from selectedProject typology if present
  const [elements, setElements] = useState<BimElement[]>(() =>
    selectedProject ? buildBimModelForProject(selectedProject).elements : generateBimElementsFromDrawing()
  );
  const [drawingReport, setDrawingReport] = useState<DrawingAnalysisReport>(() =>
    selectedProject ? buildBimModelForProject(selectedProject).report : generateDrawingAnalysisReport()
  );
  const [selectedElement, setSelectedElement] = useState<BimElement | null>(null);

  // Dynamic bounds computed strictly from active model elements
  const modelBounds = useMemo(() => computeModelBounds(elements), [elements]);

  // Controls & Tool State
  const [renderMode, setRenderMode] = useState<BimRenderMode>('pbr');
  const [showMaterials, setShowMaterials] = useState<boolean>(true);
  const [explodedRatio, setExplodedRatio] = useState<number>(0);
  const [activeDiscipline, setActiveDiscipline] = useState<BimDiscipline | 'all'>('all');
  const [activeLevel, setActiveLevel] = useState<BimLevelId | 'all'>('all');
  const [isSectionActive, setIsSectionActive] = useState(false);
  const [sectionPlane, setSectionPlane] = useState<BimSectionPlane>('y');
  const [sectionOffset, setSectionOffset] = useState<number>(3.0);
  const [sectionBox, setSectionBox] = useState<BimSectionBoxBounds>({
    enabled: false,
    minX: -15,
    maxX: 15,
    minY: -2,
    maxY: 15,
    minZ: -15,
    maxZ: 15,
  });

  const [isMeasureActive, setIsMeasureActive] = useState(false);
  const [measurementResult, setMeasurementResult] = useState<{
    distance: number;
    dx: number;
    dy: number;
    dz: number;
  } | null>(null);

  // Quick Inline Calibration Drawer
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);
  const [calLength, setCalLength] = useState<string>('16');
  const [calWidth, setCalWidth] = useState<string>('12');
  const [calFloors, setCalFloors] = useState<string>('1');
  const [calHeight, setCalHeight] = useState<string>('3.5');

  // Panel Toggles
  const [showModelTree, setShowModelTree] = useState(true);
  const [showProperties, setShowProperties] = useState(true);
  const [isCinemaMode, setIsCinemaMode] = useState(false);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [webglContextLost, setWebglContextLost] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [lastImpactBanner, setLastImpactBanner] = useState<{
    elementName: string;
    deltaQty: number;
    unit: string;
    deltaCost: number;
    boqDeltaCost: number;
  } | null>(null);

  const activeProjectId = selectedProject ? selectedProject.id : 'default';
  const storageKey = `albunyan_bim_model_${activeProjectId}`;

  const bimSummary = useMemo(
    () => summarizeProjectBimModel(elements, drawingReport),
    [elements, drawingReport]
  );

  // Keep Section Box & Calibration inputs aligned with loaded model bounds
  useEffect(() => {
    const pad = 0.5;
    setSectionBox((prev) => ({
      ...prev,
      minX: Number((modelBounds.minX - pad).toFixed(1)),
      maxX: Number((modelBounds.maxX + pad).toFixed(1)),
      minY: Number((modelBounds.minY - pad).toFixed(1)),
      maxY: Number((modelBounds.maxY + pad).toFixed(1)),
      minZ: Number((modelBounds.minZ - pad).toFixed(1)),
      maxZ: Number((modelBounds.maxZ + pad).toFixed(1)),
    }));
    setSectionOffset(Number((modelBounds.centerY + 0.5).toFixed(1)));
    setCalLength(String(drawingReport.overallDimensions.length || Number(modelBounds.sizeX.toFixed(1))));
    setCalWidth(String(drawingReport.overallDimensions.width || Number(modelBounds.sizeZ.toFixed(1))));
    setCalFloors(String(drawingReport.storeysCount || 1));
    setCalHeight(String(drawingReport.calibration?.storeyHeightM || 3.5));
  }, [modelBounds, drawingReport]);

  const persistBimModel = useCallback(
    async (nextElements: BimElement[], nextReport: DrawingAnalysisReport, targetProjectId: string) => {
      const updatedAt = new Date().toISOString();
      const payload = stripUndefinedDeep({
        projectId: targetProjectId,
        elements: nextElements,
        report: nextReport,
        updatedAt,
      });

      try {
        localStorage.setItem(`albunyan_bim_model_${targetProjectId}`, JSON.stringify(payload));
        window.dispatchEvent(
          new CustomEvent(INTEGRATION_EVENT_BIM_UPDATED, {
            detail: { projectId: targetProjectId, totalElements: nextElements.length },
          })
        );
      } catch (e) {
        console.error('Failed to cache BIM model locally:', e);
      }

      if (targetProjectId !== 'default') {
        if (!auth.currentUser || !auth.currentUser.emailVerified) {
          enqueueSyncMutation({
            collection: 'bim_models',
            docId: targetProjectId,
            op: 'set',
            payload,
          });
          return;
        }
        try {
          await setDoc(doc(db, 'bim_models', targetProjectId), {
            ...payload,
            ownerUid: auth.currentUser.uid,
          });
        } catch (err) {
          console.warn('Firestore bim_models offline or unreachable, queueing outbox mutation:', err);
          enqueueSyncMutation({
            collection: 'bim_models',
            docId: targetProjectId,
            op: 'set',
            payload,
          });
          try {
            handleFirestoreError(err, OperationType.WRITE, `bim_models/${targetProjectId}`);
          } catch {
            // Logged structured permission diagnostic while preserving local outbox copy
          }
        }
      }
    },
    []
  );

  // Load saved model if available for this project (localStorage + Firestore fallback),
  // otherwise build project-matched typology model (NO hardcoded 4-storey template for villas!)
  useEffect(() => {
    let cancelled = false;
    clearMeasurement();
    setSelectedElement(null);
    setActiveLevel('all');
    setActiveDiscipline('all');
    setLastImpactBanner(null);

    let loadedLocal = false;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.elements) && parsed.elements.length > 0) {
          const isStaleHardcoded =
            selectedProject &&
            !parsed.report?.sourceType &&
            parsed.report?.drawingSheetCode === 'SBC-STR-2024-DWG-001 / REVIT-3D-BIM';
          if (!isStaleHardcoded) {
            setElements(parsed.elements);
            setDrawingReport(
              parsed.report ||
                (selectedProject ? buildBimModelForProject(selectedProject).report : generateDrawingAnalysisReport())
            );
            loadedLocal = true;
          }
        }
      }
    } catch (e) {
      console.warn('Failed to load saved BIM model:', e);
    }

    if (!loadedLocal) {
      if (selectedProject) {
        const projectModel = buildBimModelForProject(selectedProject);
        setElements(projectModel.elements);
        setDrawingReport(projectModel.report);
      } else {
        setElements(generateBimElementsFromDrawing());
        setDrawingReport(generateDrawingAnalysisReport());
      }
    }

    // Check Firestore for remote project BIM model unless an un-synced local edit is pending in outbox
    if (selectedProject && auth.currentUser && auth.currentUser.emailVerified) {
      const hasPendingBimEdit = readSyncOutbox().some(
        (item) => item.collection === 'bim_models' && item.docId === selectedProject.id
      );
      if (!hasPendingBimEdit) {
        getDoc(doc(db, 'bim_models', selectedProject.id))
          .then((snap) => {
            if (cancelled || !snap.exists()) return;
            const data = snap.data() as {
              elements?: BimElement[];
              report?: DrawingAnalysisReport;
              updatedAt?: string;
            };
            if (Array.isArray(data.elements) && data.elements.length > 0) {
              const isRemoteStaleHardcoded =
                !data.report?.sourceType &&
                data.report?.drawingSheetCode === 'SBC-STR-2024-DWG-001 / REVIT-3D-BIM';
              if (isRemoteStaleHardcoded) return;

              setElements(data.elements);
              if (data.report) setDrawingReport(data.report);
              try {
                localStorage.setItem(
                  storageKey,
                  JSON.stringify({
                    projectId: selectedProject.id,
                    elements: data.elements,
                    report: data.report,
                    updatedAt: data.updatedAt,
                  })
                );
              } catch {
                // ignore storage quota errors
              }
            }
          })
          .catch((err) => {
            console.warn('Skipping remote BIM model fetch:', err);
          });
      }
    }

    return () => {
      cancelled = true;
    };
  }, [storageKey, selectedProject?.id]);

  const handleSaveModel = async () => {
    await persistBimModel(elements, drawingReport, activeProjectId);
    setToastMessage('تم حفظ النموذج ثلاثي الأبعاد وبياناته الهندسية ومزامنته للمشروع!');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleApplyCalibration = async () => {
    const lengthM = Math.max(3, parseFloat(calLength) || 14);
    const widthM = Math.max(3, parseFloat(calWidth) || 12);
    const floorCount = Math.max(1, Math.min(20, Math.round(parseFloat(calFloors) || 1)));
    const storeyHeightM = Math.max(2.6, Math.min(8, parseFloat(calHeight) || 3.5));

    const recalibrated = recalibrateBimModel({
      fileName: drawingReport.sourceFile || selectedProject?.name || 'Calibrated Model',
      sourceType: drawingReport.sourceType,
      lengthM,
      widthM,
      floorCount,
      storeyHeightM,
      typology: drawingReport.buildingTypology,
      projectId: selectedProject?.id,
      projectName: selectedProject?.name,
      existingElements: elements,
      imagePreviewDataUrl: drawingReport.calibration?.imagePreviewDataUrl,
      imageAspectRatio: drawingReport.calibration?.imageAspectRatio,
    });

    setElements(recalibrated.elements);
    setDrawingReport(recalibrated.report);
    setIsCalibrationOpen(false);
    await persistBimModel(recalibrated.elements, recalibrated.report, activeProjectId);
    setToastMessage(`تم حفظ معايرة الأبعاد (${floorCount} طابق • ${lengthM}×${widthM}م) — العناصر بانتظار اعتماد المهندس قبل الترحيل إلى BOQ`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleApproveElement = useCallback(
    async (el: BimElement) => {
      try {
        const approved = approveBimElement({ ...el, projectId: activeProjectId });
        const nextElements = elements.map((item) => (item.id === approved.id ? approved : item));
        const nextReport = recomputeReportFromElements(nextElements, drawingReport);

        setElements(nextElements);
        setDrawingReport(nextReport);
        setSelectedElement(approved);

        const syncRes = syncBimElementToTakeoffStore(activeProjectId, approved);
        await persistBimModel(nextElements, nextReport, activeProjectId);

        setToastMessage(
          syncRes.blocked
            ? `تم اعتماد العنصر ${approved.id} هندسياً.`
            : `تم اعتماد العنصر ${approved.id} هندسياً وفتح الترحيل الرسمي إلى BOQ بنجاح!`
        );
        setTimeout(() => setToastMessage(null), 4000);
      } catch (err: any) {
        setToastMessage(err?.message || 'تعذر اعتماد العنصر: تحقق من اكتمال أبعاده الهندسية.');
        setTimeout(() => setToastMessage(null), 4000);
      }
    },
    [activeProjectId, elements, drawingReport, persistBimModel]
  );

  const handleUpdateElement = useCallback(
    async (updatedEl: BimElement, impact: BimCostImpact) => {
      const taggedEl: BimElement = {
        ...updatedEl,
        projectId: activeProjectId,
      };
      const nextElements = elements.map((el) => (el.id === taggedEl.id ? taggedEl : el));
      const nextReport = recomputeReportFromElements(nextElements, drawingReport);
      setElements(nextElements);
      setDrawingReport(nextReport);
      setSelectedElement(taggedEl);

      const syncRes = syncBimElementToTakeoffStore(activeProjectId, taggedEl);
      await persistBimModel(nextElements, nextReport, activeProjectId);

      setLastImpactBanner({
        elementName: taggedEl.name,
        deltaQty: impact.deltaQty,
        unit: impact.unit,
        deltaCost: impact.deltaCost,
        boqDeltaCost: syncRes.blocked ? 0 : syncRes.deltaCost,
      });

      setToastMessage(
        syncRes.blocked
          ? `تم حفظ تعديل الأبعاد محلياً للعنصر ${taggedEl.id} فقط — الترحيل إلى BOQ مقفل حتى اعتماد المهندس`
          : `تم تحديث أبعاد العنصر ${taggedEl.id} ومزامنة الأثر المالي (${impact.deltaCost >= 0 ? `+${impact.deltaCost.toLocaleString()}` : impact.deltaCost.toLocaleString()} د.إ) مع كشف BOQ`
      );
      setTimeout(() => setToastMessage(null), 4000);
    },
    [activeProjectId, elements, drawingReport, persistBimModel]
  );

  const handleSyncElementToBoq = useCallback(
    (el: BimElement) => {
      const taggedEl: BimElement = { ...el, projectId: activeProjectId };
      const syncRes = syncBimElementToTakeoffStore(activeProjectId, taggedEl);
      if (syncRes.blocked || !syncRes.syncedMeasurement) {
        setToastMessage(syncRes.blockReason || 'العنصر غير مؤكد — يتطلب اعتماد المهندس قبل الترحيل إلى BOQ الرسمي');
        setTimeout(() => setToastMessage(null), 4000);
        return;
      }
      setLastImpactBanner({
        elementName: taggedEl.name,
        deltaQty: 0,
        unit: syncRes.syncedMeasurement.unit,
        deltaCost: syncRes.deltaCost,
        boqDeltaCost: syncRes.deltaCost,
      });
      setToastMessage(`تم ربط العنصر ${taggedEl.id} ببند حصر الكميات BOQ بنجاح!`);
      setTimeout(() => setToastMessage(null), 3000);
    },
    [activeProjectId]
  );

  // Layer Visibility Map
  const [activeCategoryToggles, setActiveCategoryToggles] = useState<Record<BimCategory, boolean>>({
    foundation: true,
    pedestal: true,
    tie_beam: true,
    column: true,
    beam: true,
    slab: true,
    wall: true,
    door_window: true,
    stair: true,
    glass: true,
    mep_hvac: true,
    mep_plumbing: true,
    mep_electrical: true,
    site_grid: true,
  });

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const meshMapRef = useRef<Map<string, THREE.Mesh | THREE.Group>>(new Map());
  const elementMapRef = useRef<Map<string, BimElement>>(new Map());
  const materialsRef = useRef<ReturnType<typeof createBimMaterials> | null>(null);
  const gridsGroupRef = useRef<THREE.Group | null>(null);
  const sectionBoxHelperRef = useRef<THREE.Box3Helper | null>(null);
  const measureLineRef = useRef<THREE.Line | null>(null);
  const measureMarkersRef = useRef<THREE.Mesh[]>([]);
  const measurePointsRef = useRef<THREE.Vector3[]>([]);
  const isMeasureActiveRef = useRef<boolean>(false);

  useEffect(() => {
    isMeasureActiveRef.current = isMeasureActive;
  }, [isMeasureActive]);

  // Dynamic Camera Fit / Presets
  const setCameraPreset = useCallback(
    (preset: BimCameraPreset) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;

      const target = new THREE.Vector3(modelBounds.centerX, modelBounds.centerY, modelBounds.centerZ);
      controls.target.copy(target);

      const dist = Math.max(12, modelBounds.radius * 2.25);
      controls.maxDistance = Math.max(80, dist * 4);
      camera.far = Math.max(250, dist * 8);
      camera.updateProjectionMatrix();

      switch (preset) {
        case 'iso':
          camera.position.set(
            target.x + dist * 0.72,
            target.y + dist * 0.56,
            target.z + dist * 0.78
          );
          break;
        case 'top':
          camera.position.set(target.x, target.y + dist * 1.18, target.z + 0.15);
          break;
        case 'front':
          camera.position.set(target.x, target.y + modelBounds.sizeY * 0.15, target.z + dist);
          break;
        case 'back':
          camera.position.set(target.x, target.y + modelBounds.sizeY * 0.15, target.z - dist);
          break;
        case 'left':
          camera.position.set(target.x - dist, target.y + modelBounds.sizeY * 0.15, target.z);
          break;
        case 'right':
          camera.position.set(target.x + dist, target.y + modelBounds.sizeY * 0.15, target.z);
          break;
      }
      controls.update();
    },
    [modelBounds]
  );

  // Initialize Three.js Scene (once)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 650;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    rendererRef.current = renderer;
    container.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.008);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 300);
    camera.position.set(22, 18, 24);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 3;
    controls.maxDistance = 150;
    controls.target.set(0, 3, 0);
    controlsRef.current = controls;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.65);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffaf0, 1.8);
    dirLight.position.set(22, 38, 20);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 120;
    const d = 32;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const shadowGeo = new THREE.PlaneGeometry(80, 80);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x030712,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.02;
    scene.add(shadowPlane);

    const materials = createBimMaterials();
    materialsRef.current = materials;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      const pickableRoots = Array.from(meshMapRef.current.values()).filter((obj) => obj.visible);

      if (isMeasureActiveRef.current) {
        const intersects = raycaster.intersectObjects(pickableRoots, true);
        if (intersects.length > 0) {
          const pt = intersects[0].point;
          measurePointsRef.current.push(pt.clone());

          const sphereGeo = new THREE.SphereGeometry(0.18, 16, 16);
          const sphereMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
          const marker = new THREE.Mesh(sphereGeo, sphereMat);
          marker.position.copy(pt);
          scene.add(marker);
          measureMarkersRef.current.push(marker);

          if (measurePointsRef.current.length === 2) {
            const p1 = measurePointsRef.current[0];
            const p2 = measurePointsRef.current[1];

            const lineGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
            const lineMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, linewidth: 3 });
            const line = new THREE.Line(lineGeo, lineMat);
            scene.add(line);
            measureLineRef.current = line;

            const dist = p1.distanceTo(p2);
            setMeasurementResult({
              distance: dist,
              dx: Math.abs(p2.x - p1.x),
              dy: Math.abs(p2.y - p1.y),
              dz: Math.abs(p2.z - p1.z),
            });
            setIsMeasureActive(false);
          }
        }
        return;
      }

      const intersects = raycaster.intersectObjects(pickableRoots, true);
      if (intersects.length > 0) {
        for (const hit of intersects) {
          let curr: THREE.Object3D | null = hit.object;
          while (curr && curr !== scene) {
            if (curr.userData && curr.userData.bimElement) {
              const el = curr.userData.bimElement as BimElement;
              setSelectedElement(el);
              return;
            }
            curr = curr.parent;
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglContextLost(true);
    };
    const handleContextRestored = () => {
      setWebglContextLost(false);
      handleResize();
      controls.update();
      renderer.render(scene, camera);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      Object.values(materials).forEach((mat) => mat.dispose());
      envTarget.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      renderer.dispose();
    };
  }, []);

  // Rebuild Three.js BIM meshes & dynamic Grids/Levels whenever elements, report, or material mode changes
  useEffect(() => {
    const scene = sceneRef.current;
    const materials = materialsRef.current;
    if (!scene || !materials) return;

    // Cleanly remove previous meshes
    meshMapRef.current.forEach((obj) => {
      scene.remove(obj);
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry.dispose();
        }
      });
    });

    // Rebuild dynamic grids & level datums
    disposeSceneGroup(scene, gridsGroupRef.current);
    gridsGroupRef.current = buildBimGridsAndLevels(scene, drawingReport, modelBounds);

    const { meshMap, elementMap } = buildBimMeshes(scene, elements, materials, showMaterials);
    meshMapRef.current = meshMap;
    elementMapRef.current = elementMap;
  }, [elements, drawingReport, modelBounds, showMaterials]);

  // Auto-frame camera cleanly whenever model changes
  useEffect(() => {
    setCameraPreset('iso');
  }, [activeProjectId, drawingReport.sourceFile, setCameraPreset]);

  // Update Highlight when selected element changes
  useEffect(() => {
    const meshMap = meshMapRef.current;
    const materials = materialsRef.current;
    if (!materials) return;

    meshMap.forEach((obj, id) => {
      const isSelected = selectedElement && selectedElement.id === id;
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (isSelected) {
            if (!m.userData.originalMaterial) {
              m.userData.originalMaterial = m.material;
            }
            m.material = materials.highlightMat;
          } else if (m.userData.originalMaterial) {
            m.material = m.userData.originalMaterial;
            delete m.userData.originalMaterial;
          }
        }
      });
    });
  }, [selectedElement, elements, showMaterials]);

  // Dynamic Exploded View across arbitrary model levels
  useEffect(() => {
    const meshMap = meshMapRef.current;
    const elementMap = elementMapRef.current;
    if (meshMap.size === 0) return;

    const ratio = explodedRatio;
    const sortedElevs = Array.from(
      new Set(drawingReport.levels.map((l) => Number(l.elevation.toFixed(2))))
    ).sort((a, b) => a - b);

    meshMap.forEach((obj, id) => {
      const el = elementMap.get(id);
      if (!el) return;

      let dy = 0;
      let dx = 0;
      let dz = 0;

      if (el.category === 'foundation' || el.category === 'pedestal') {
        dy = -ratio * 3.0;
      } else {
        const elevIndex = sortedElevs.findIndex((e) => Math.abs(e - el.levelElevation) < 0.35);
        const rank = elevIndex >= 0 ? elevIndex : 1;
        dy = ratio * rank * 2.8;
      }

      if (el.category === 'glass' || el.category === 'wall') {
        dz = Math.sign(el.position.z || 0.1) * ratio * 2.4;
      }

      if (el.discipline === 'mep') {
        dy += ratio * 1.4;
        dx = ratio * 1.8;
      }

      obj.position.set(el.position.x + dx, el.position.y + dy, el.position.z + dz);
    });
  }, [explodedRatio, elements, drawingReport.levels]);

  // Update Render Modes (PBR, Wireframe, X-Ray, Transparent)
  useEffect(() => {
    const materials = materialsRef.current;
    if (!materials) return;

    (Object.entries(materials) as Array<[string, THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial]>).forEach(
      ([key, mat]) => {
        if (key === 'highlightMat') return;

        if (renderMode === 'wireframe') {
          mat.wireframe = true;
          mat.transparent = false;
          mat.opacity = 1.0;
        } else if (renderMode === 'xray') {
          mat.wireframe = false;
          mat.transparent = true;
          mat.opacity = 0.32;
        } else if (renderMode === 'transparent') {
          mat.wireframe = false;
          mat.transparent = true;
          mat.opacity = 0.55;
        } else {
          mat.wireframe = false;
          if (key === 'glassMat') {
            mat.transparent = true;
            mat.opacity = 0.58;
          } else {
            mat.transparent = false;
            mat.opacity = 1.0;
          }
        }
        mat.needsUpdate = true;
      }
    );
  }, [renderMode, elements]);

  // Layer, Discipline & Level Filtering
  useEffect(() => {
    const meshMap = meshMapRef.current;
    const elementMap = elementMapRef.current;

    meshMap.forEach((obj, id) => {
      const el = elementMap.get(id);
      if (!el) return;

      let isVisible = true;
      if (activeCategoryToggles[el.category] === false) isVisible = false;
      if (activeDiscipline !== 'all' && el.discipline !== activeDiscipline) isVisible = false;
      if (activeLevel !== 'all' && el.level !== activeLevel) isVisible = false;

      obj.visible = isVisible;
    });

    if (gridsGroupRef.current) {
      gridsGroupRef.current.visible = activeCategoryToggles.site_grid !== false;
    }
  }, [activeCategoryToggles, activeDiscipline, activeLevel, elements, showMaterials]);

  // Section Cut & 6-Plane Section Box
  useEffect(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    if (!renderer || !scene) return;

    // Remove previous section box helper
    if (sectionBoxHelperRef.current) {
      scene.remove(sectionBoxHelperRef.current);
      sectionBoxHelperRef.current.dispose();
      sectionBoxHelperRef.current = null;
    }

    if (!isSectionActive) {
      renderer.clippingPlanes = [];
      return;
    }

    if (sectionPlane === 'box') {
      const planes = [
        new THREE.Plane(new THREE.Vector3(1, 0, 0), -sectionBox.minX),
        new THREE.Plane(new THREE.Vector3(-1, 0, 0), sectionBox.maxX),
        new THREE.Plane(new THREE.Vector3(0, 1, 0), -sectionBox.minY),
        new THREE.Plane(new THREE.Vector3(0, -1, 0), sectionBox.maxY),
        new THREE.Plane(new THREE.Vector3(0, 0, 1), -sectionBox.minZ),
        new THREE.Plane(new THREE.Vector3(0, 0, -1), sectionBox.maxZ),
      ];
      renderer.clippingPlanes = planes;

      const box = new THREE.Box3(
        new THREE.Vector3(sectionBox.minX, sectionBox.minY, sectionBox.minZ),
        new THREE.Vector3(sectionBox.maxX, sectionBox.maxY, sectionBox.maxZ)
      );
      const helper = new THREE.Box3Helper(box, 0x06b6d4);
      scene.add(helper);
      sectionBoxHelperRef.current = helper;
      return;
    }

    let normal = new THREE.Vector3(0, -1, 0);
    if (sectionPlane === 'x') normal = new THREE.Vector3(-1, 0, 0);
    else if (sectionPlane === 'z') normal = new THREE.Vector3(0, 0, -1);

    const plane = new THREE.Plane(normal, sectionOffset);
    renderer.clippingPlanes = [plane];
  }, [isSectionActive, sectionPlane, sectionOffset, sectionBox]);

  const handleFrameElement = useCallback((element: BimElement) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const pos = new THREE.Vector3(element.position.x, element.position.y, element.position.z);
    const elemSize = Math.max(
      2.5,
      Math.hypot(element.dimensions.length, element.dimensions.height, element.dimensions.width)
    );
    controls.target.copy(pos);
    camera.position.set(pos.x + elemSize * 1.4, pos.y + elemSize * 1.0, pos.z + elemSize * 1.4);
    controls.update();
  }, []);

  const handleIsolateElement = useCallback((id: string) => {
    meshMapRef.current.forEach((obj, meshId) => {
      obj.visible = meshId === id;
    });
  }, []);

  const handleHideElement = useCallback((id: string) => {
    const mesh = meshMapRef.current.get(id);
    if (mesh) mesh.visible = false;
  }, []);

  const handleShowAllElements = useCallback(() => {
    meshMapRef.current.forEach((obj) => {
      obj.visible = true;
    });
  }, []);

  const clearMeasurement = () => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (measureLineRef.current) {
      scene.remove(measureLineRef.current);
      measureLineRef.current.geometry.dispose();
      measureLineRef.current = null;
    }
    measureMarkersRef.current.forEach((m) => {
      scene.remove(m);
      m.geometry.dispose();
    });
    measureMarkersRef.current = [];
    measurePointsRef.current = [];
    setMeasurementResult(null);
  };

  const startMeasurement = () => {
    clearMeasurement();
    setIsMeasureActive(true);
  };

  const sectionMin = sectionPlane === 'x' ? modelBounds.minX - 1 : sectionPlane === 'z' ? modelBounds.minZ - 1 : modelBounds.minY - 1;
  const sectionMax = sectionPlane === 'x' ? modelBounds.maxX + 1 : sectionPlane === 'z' ? modelBounds.maxZ + 1 : modelBounds.maxY + 1;

  return (
    <div
      className={`relative flex flex-col bg-white dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 overflow-hidden transition-all duration-200 ${
        isCinemaMode
          ? 'fixed inset-0 z-50 rounded-none'
          : 'h-[calc(100vh-5.5rem)] min-h-[700px] w-full rounded-xl border border-slate-200 dark:border-[#223049] shadow-sm'
      }`}
    >
      {/* 1. TOP HEADER & MAIN BIM TOOLBAR */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049]">
        {/* Project, Verification Badge & Drawing Specs */}
        <div className="flex items-center gap-2.5 flex-wrap min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#1B263B] border border-slate-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center shrink-0">
            <Building className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-xs text-slate-900 dark:text-white truncate max-w-[260px]">
                {selectedProject ? selectedProject.name : 'النموذج المرجعي (AutoCAD 3D RCC Isometric)'}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border whitespace-nowrap ${getModelVerificationBadgeStyle(
                  drawingReport.modelVerificationStatus
                )}`}
              >
                {drawingReport.modelVerificationStatus || 'PARTIALLY EXTRACTED'}
              </span>
              <span className="font-mono tabular-nums text-[11px] font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                التحقق: {drawingReport.realVerificationRatio}%
              </span>
              <span
                className="font-mono tabular-nums text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 whitespace-nowrap"
                title={`مؤكد: ${bimSummary.confirmedCostAed.toLocaleString()} د.إ | غير مؤكد: ${bimSummary.unconfirmedCostAed.toLocaleString()} د.إ`}
              >
                <DollarSign className="w-3 h-3" />
                5D: {bimSummary.totalEstimatedCostAed.toLocaleString()} د.إ · {bimSummary.structuralConcreteVolumeM3} m³
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap tabular-nums">
              <span>
                الأبعاد: {drawingReport.overallDimensions.length.toFixed(1)}m × {drawingReport.overallDimensions.width.toFixed(1)}m × +{drawingReport.overallDimensions.aboveGroundHeight.toFixed(1)}m
              </span>
              <span aria-hidden="true">·</span>
              <span>
                الطوابق: {drawingReport.storeysCount || Math.max(1, drawingReport.levels.length - 2)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 uppercase">
                {drawingReport.sourceType || 'cad'}
              </span>
            </div>
          </div>

          {projects.length > 0 && (
            <select
              value={selectedProject?.id || ''}
              onChange={(e) => {
                const found = projects.find((p) => p.id === e.target.value);
                setSelectedProject(found || null);
              }}
              className="h-8 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg text-xs text-slate-900 dark:text-slate-100 px-2.5 focus:outline-none focus:border-[#B48A3E] dark:focus:border-[#C9A24D]"
            >
              <option value="">النموذج المرجعي الافتراضي</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Center: Engineering Action Buttons */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0E1729] p-1 rounded-lg border border-slate-200 dark:border-[#223049] flex-wrap">
          <button
            type="button"
            onClick={() => setIsAuditModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>التدقيق والمطابقة</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#0B1220] text-white dark:bg-[#C9A24D] dark:text-[#0B1220] hover:bg-[#1E293B] dark:hover:bg-[#D8B566] transition-colors whitespace-nowrap cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>استيراد CAD/IFC/PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCalibrationOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors border whitespace-nowrap cursor-pointer ${
              isCalibrationOpen || drawingReport.modelVerificationStatus === 'CALIBRATION REQUIRED'
                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700/70'
                : 'bg-white dark:bg-[#1B263B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2B3B58] hover:bg-slate-50 dark:hover:bg-[#24324A]'
            }`}
            title="معايرة الطول والعرض وعدد الطوابق من المخطط"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>معايرة</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSaveModel()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-white dark:bg-[#1B263B] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#2B3B58] hover:bg-slate-50 dark:hover:bg-[#24324A] transition-colors whitespace-nowrap cursor-pointer"
            title="حفظ حالة وتعديلات النموذج الهندسي لهذا المشروع"
          >
            <Save className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>حفظ</span>
          </button>

          <button
            type="button"
            onClick={isMeasureActive ? clearMeasurement : startMeasurement}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              isMeasureActive || measurementResult
                ? 'bg-amber-500 text-white dark:text-[#0B1220]'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1B263B]'
            }`}
            title="قياس المسافة بين نقطتين على عناصر النموذج ثلاثي الأبعاد"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>{isMeasureActive ? 'حدد نقطتين...' : 'قياس 3D'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSectionActive(!isSectionActive)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              isSectionActive
                ? 'bg-rose-600 text-white'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1B263B]'
            }`}
            title="أداة القص الداخلي (Clipping Plane / Section Box)"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>قطاع / صندوق قص</span>
          </button>
        </div>

        {/* Right: Complete Camera Presets + Panel Toggles */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#0E1729] p-1 rounded-lg border border-slate-200 dark:border-[#223049]">
            <button
              type="button"
              onClick={() => setCameraPreset('iso')}
              title="توسيط وملاءمة النموذج بالكامل (Fit to Model)"
              className="px-2 py-1 rounded text-[11px] font-bold text-[#9C742E] dark:text-[#C9A24D] hover:bg-white dark:hover:bg-[#1B263B] transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Focus className="w-3.5 h-3.5" />
              <span>Fit</span>
            </button>
            {(['iso', 'top', 'front', 'back', 'left', 'right'] as BimCameraPreset[]).map((view) => (
              <button
                key={view}
                type="button"
                onClick={() => setCameraPreset(view)}
                className="px-1.5 py-1 rounded text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#1B263B] transition-colors whitespace-nowrap cursor-pointer"
              >
                {view}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowMaterials((v) => !v)}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              showMaterials
                ? 'bg-[#0B1220] text-white border-[#0B1220] dark:bg-[#1B263B] dark:text-[#C9A24D] dark:border-[#2B3B58]'
                : 'bg-white dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-[#223049] hover:text-slate-900 dark:hover:text-white'
            }`}
            title={showMaterials ? 'إظهار الخامات والألوان الحقيقية (نشط)' : 'وضع المجسم الطيني المحايد (Clay Mode)'}
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowModelTree(!showModelTree)}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              showModelTree
                ? 'bg-[#0B1220] text-white border-[#0B1220] dark:bg-[#1B263B] dark:text-[#C9A24D] dark:border-[#2B3B58]'
                : 'bg-white dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-[#223049] hover:text-slate-900 dark:hover:text-white'
            }`}
            title="شجرة العناصر (Model Tree)"
          >
            <FolderTree className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowProperties(!showProperties)}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              showProperties
                ? 'bg-[#0B1220] text-white border-[#0B1220] dark:bg-[#1B263B] dark:text-[#C9A24D] dark:border-[#2B3B58]'
                : 'bg-white dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-[#223049] hover:text-slate-900 dark:hover:text-white'
            }`}
            title="لوحة الخصائص (Properties)"
          >
            <Box className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsCinemaMode(!isCinemaMode)}
            className="p-1.5 rounded-lg bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            title={isCinemaMode ? 'تصغير' : 'ملء الشاشة'}
          >
            {isCinemaMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. MAIN 3D WORKSPACE LAYOUT */}
      <div className="relative flex-1 w-full h-full flex overflow-hidden min-h-0">
        {/* Left/Start Side: Collapsible Model Tree Panel */}
        {showModelTree && (
          <div className="w-72 shrink-0 h-full z-10">
            <BimModelTree
              elements={elements}
              levels={drawingReport.levels}
              selectedElementId={selectedElement?.id || null}
              onSelectElement={(el) => {
                setSelectedElement(el);
                if (el) handleFrameElement(el);
              }}
              activeDiscipline={activeDiscipline}
              onChangeDiscipline={setActiveDiscipline}
              activeLevel={activeLevel}
              onChangeLevel={setActiveLevel}
              activeCategoryToggles={activeCategoryToggles}
              onToggleCategory={(cat) =>
                setActiveCategoryToggles((prev) => ({ ...prev, [cat]: !prev[cat] }))
              }
            />
          </div>
        )}

        {/* Central 3D Canvas Area */}
        <div className="relative @container flex-1 h-full min-w-0 bg-[#0b0f17] overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {webglContextLost && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#0B1220]/95 text-slate-200 p-6 text-center gap-2">
              <AlertTriangle className="w-10 h-10 text-amber-400 mb-1" />
              <p className="font-bold text-sm">تم تعليق سياق العرض ثلاثي الأبعاد (WebGL)</p>
              <p className="text-xs text-slate-400">يمكنك محاولة استعادة العرض مباشرة دون فقدان بيانات النموذج.</p>
              <button
                type="button"
                onClick={() => {
                  const renderer = rendererRef.current;
                  const scene = sceneRef.current;
                  const camera = cameraRef.current;
                  const container = mountRef.current;
                  if (renderer && scene && camera && container) {
                    renderer.setSize(container.clientWidth || 900, container.clientHeight || 650);
                    renderer.render(scene, camera);
                  }
                  setWebglContextLost(false);
                }}
                className="mt-2 px-4 py-1.5 rounded-lg bg-[#B48A3E] hover:bg-[#9C742E] text-white text-xs font-bold cursor-pointer"
              >
                إعادة تنشيط عارض WebGL
              </button>
            </div>
          )}

          {/* Calibration Required / Quick Adjust Banner */}
          {isCalibrationOpen && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 w-full max-w-xl p-4 rounded-xl bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-amber-300 dark:border-amber-700/60 shadow-2xl text-xs space-y-3 text-slate-900 dark:text-slate-100">
              <div className="flex items-center justify-between text-amber-800 dark:text-amber-300 font-bold">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>معايرة أبعاد المخطط وعدد الطوابق (Source Scale & Storeys)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsCalibrationOpen(false)}
                  className="p-1 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">الطول (م)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="3"
                    value={calLength}
                    onChange={(e) => setCalLength(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 py-1.5 text-slate-900 dark:text-white font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">العرض (م)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="3"
                    value={calWidth}
                    onChange={(e) => setCalWidth(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 py-1.5 text-slate-900 dark:text-white font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">عدد الأدوار</label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="20"
                    value={calFloors}
                    onChange={(e) => setCalFloors(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 py-1.5 text-slate-900 dark:text-white font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">ارتفاع الدور (م)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="2.6"
                    max="8"
                    value={calHeight}
                    onChange={(e) => setCalHeight(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 py-1.5 text-slate-900 dark:text-white font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleApplyCalibration()}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer transition-colors"
                >
                  حفظ معايرة الأبعاد (بانتظار مراجعة العناصر)
                </button>
              </div>
            </div>
          )}

          {/* Toast Notification */}
          {toastMessage && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-[#B48A3E] dark:border-[#C9A24D] text-slate-900 dark:text-white font-semibold text-xs shadow-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* 5D BIM <-> BOQ Cost & Quantity Impact Banner */}
          {lastImpactBanner && (
            <div className="absolute top-4 right-4 z-20 p-3 rounded-xl bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-emerald-300 dark:border-emerald-700/60 shadow-xl text-[11px] space-y-1 max-w-xs text-slate-900 dark:text-slate-100">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200 dark:border-[#223049] text-emerald-700 dark:text-emerald-400 font-bold">
                <span className="flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>أثر تعديل BIM على الحصر 5D</span>
                </span>
                <button
                  type="button"
                  onClick={() => setLastImpactBanner(null)}
                  className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="font-semibold truncate">{lastImpactBanner.elementName}</div>
              <div className="flex justify-between font-mono tabular-nums text-[10px] text-slate-600 dark:text-slate-300">
                <span>التغير في الكمية:</span>
                <span
                  className={
                    lastImpactBanner.deltaQty >= 0
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                  }
                >
                  {lastImpactBanner.deltaQty >= 0 ? `+${lastImpactBanner.deltaQty}` : lastImpactBanner.deltaQty}{' '}
                  {lastImpactBanner.unit}
                </span>
              </div>
              <div className="flex justify-between font-mono tabular-nums text-[10px] text-slate-600 dark:text-slate-300">
                <span>الأثر المالي على BOQ:</span>
                <span
                  className={
                    lastImpactBanner.boqDeltaCost >= 0
                      ? 'text-rose-700 dark:text-rose-300 font-bold'
                      : 'text-emerald-700 dark:text-emerald-400 font-bold'
                  }
                >
                  {lastImpactBanner.boqDeltaCost >= 0
                    ? `+${lastImpactBanner.boqDeltaCost.toLocaleString()}`
                    : lastImpactBanner.boqDeltaCost.toLocaleString()}{' '}
                  د.إ
                </span>
              </div>
            </div>
          )}

          {/* Top-Left Canvas Quick Reset & 3D Measurement HUD Stack */}
          <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-2 pointer-events-none">
            <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={handleShowAllElements}
                className="px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-slate-200 dark:border-[#263552] hover:bg-slate-50 dark:hover:bg-[#1B263B] text-slate-800 dark:text-slate-200 shadow-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="إظهار كافة العناصر المخفية"
              >
                <Eye className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
                <span className="hidden sm:inline">إظهار الكل</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setExplodedRatio(0);
                  setRenderMode('pbr');
                  setShowMaterials(true);
                  setActiveDiscipline('all');
                  setActiveLevel('all');
                  setSelectedElement(null);
                  setCameraPreset('iso');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-slate-200 dark:border-[#263552] hover:bg-slate-50 dark:hover:bg-[#1B263B] text-slate-800 dark:text-slate-200 shadow-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="إعادة ضبط العرض كاملاً"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span className="hidden sm:inline">إعادة ضبط</span>
              </button>
            </div>

            {measurementResult && (
              <div className="pointer-events-auto p-3 rounded-xl bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-amber-300 dark:border-amber-700/60 shadow-xl text-xs space-y-1 text-slate-900 dark:text-slate-100">
                <div className="flex items-center justify-between gap-4 pb-1 border-b border-slate-200 dark:border-[#223049] text-amber-700 dark:text-amber-400 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5" />
                    <span>نتيجة القياس الحقيقي (3D Distance)</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearMeasurement}
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-sm font-mono tabular-nums font-bold pt-1">
                  المسافة الإجمالية:{' '}
                  <span className="text-amber-700 dark:text-amber-400">{measurementResult.distance.toFixed(3)} m</span> (
                  {Math.round(measurementResult.distance * 1000)} mm)
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 flex gap-3 pt-0.5">
                  <span>ΔX: {measurementResult.dx.toFixed(2)}m</span>
                  <span>ΔY: {measurementResult.dy.toFixed(2)}m</span>
                  <span>ΔZ: {measurementResult.dz.toFixed(2)}m</span>
                </div>
              </div>
            )}
          </div>

          {/* Section Plane & 3-Axis Section Box Controls */}
          {isSectionActive && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex flex-col gap-2.5 p-3.5 rounded-xl bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-rose-300 dark:border-rose-700/60 shadow-2xl text-xs min-w-[340px] text-slate-900 dark:text-slate-100">
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5" />
                  <span>نمط القص:</span>
                </span>

                <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0E1729] p-1 rounded-lg border border-slate-200 dark:border-[#223049]">
                  {(['x', 'y', 'z', 'box'] as BimSectionPlane[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSectionPlane(p)}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap ${
                        sectionPlane === p
                          ? 'bg-rose-600 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {p === 'box' ? 'Section Box' : p}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsSectionActive(false)}
                  className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white pr-2 border-r border-slate-200 dark:border-[#223049] text-xs cursor-pointer"
                >
                  إغلاق
                </button>
              </div>

              {sectionPlane !== 'box' ? (
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-400 text-[11px]">
                    موضع القطع ({sectionPlane.toUpperCase()}):
                  </span>
                  <input
                    type="range"
                    min={sectionMin}
                    max={sectionMax}
                    step="0.2"
                    value={sectionOffset}
                    onChange={(e) => setSectionOffset(parseFloat(e.target.value))}
                    className="flex-1 accent-rose-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
                  />
                  <span className="font-mono tabular-nums text-rose-700 dark:text-rose-300 text-[11px] w-14 text-left">
                    {sectionOffset.toFixed(1)}m
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-mono tabular-nums block">
                      Y Max (+{sectionBox.maxY.toFixed(1)}m)
                    </span>
                    <input
                      type="range"
                      min={modelBounds.minY}
                      max={modelBounds.maxY + 1}
                      step="0.2"
                      value={sectionBox.maxY}
                      onChange={(e) => setSectionBox((b) => ({ ...b, maxY: parseFloat(e.target.value) }))}
                      className="w-full accent-[#B48A3E] dark:accent-[#C9A24D]"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-mono tabular-nums block">
                      X Max ({sectionBox.maxX.toFixed(1)}m)
                    </span>
                    <input
                      type="range"
                      min={modelBounds.minX}
                      max={modelBounds.maxX + 1}
                      step="0.3"
                      value={sectionBox.maxX}
                      onChange={(e) => setSectionBox((b) => ({ ...b, maxX: parseFloat(e.target.value) }))}
                      className="w-full accent-[#B48A3E] dark:accent-[#C9A24D]"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-mono tabular-nums block">
                      Z Max ({sectionBox.maxZ.toFixed(1)}m)
                    </span>
                    <input
                      type="range"
                      min={modelBounds.minZ}
                      max={modelBounds.maxZ + 1}
                      step="0.3"
                      value={sectionBox.maxZ}
                      onChange={(e) => setSectionBox((b) => ({ ...b, maxZ: parseFloat(e.target.value) }))}
                      className="w-full accent-[#B48A3E] dark:accent-[#C9A24D]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Unified Bottom Control Dock */}
          <div
            className={`absolute bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-4xl transition-transform duration-200 pointer-events-auto ${
              isDockCollapsed ? 'translate-y-[calc(100%+0.75rem)]' : 'translate-y-0'
            }`}
          >
            <div className="relative rounded-xl bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border border-slate-200 dark:border-[#263552] shadow-2xl p-3 text-slate-900 dark:text-slate-100">
              <button
                type="button"
                onClick={() => setIsDockCollapsed(!isDockCollapsed)}
                className="absolute -top-7 left-1/2 -translate-x-1/2 px-3 py-1 rounded-t-lg bg-white dark:bg-[#111A2E] border-t border-x border-slate-200 dark:border-[#263552] text-[10px] font-bold text-[#9C742E] dark:text-[#C9A24D] shadow flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                {isDockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                <span>{isDockCollapsed ? 'إظهار لوحة التحكم' : 'إخفاء لوحة التحكم (Zen Mode)'}</span>
              </button>

              <div className="grid grid-cols-1 @[820px]:grid-cols-12 gap-2.5 @[820px]:gap-4 items-center">
                {/* 1. Exploded View Slider */}
                <div className="@[820px]:col-span-5 space-y-1 min-w-0">
                  <div className="flex items-center justify-between text-xs font-semibold gap-2">
                    <span className="text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate">
                      <Sliders className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
                      <span className="truncate">تفكيك المبنى الهندسي (Exploded View)</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#9C742E] dark:text-[#C9A24D] shrink-0">
                      {Math.round(explodedRatio * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={explodedRatio}
                    onChange={(e) => setExplodedRatio(parseFloat(e.target.value))}
                    className="w-full accent-[#B48A3E] dark:accent-[#C9A24D] cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 tabular-nums gap-2">
                    <span className="whitespace-nowrap">مبنى متكامل (0%)</span>
                    <span className="truncate">الأساسات · الأدوار ({drawingReport.storeysCount || 1}) · السطح</span>
                    <span className="whitespace-nowrap">مفكك كلياً (100%)</span>
                  </div>
                </div>

                {/* 2 & 3. Render Modes + Discipline Quick Views */}
                <div className="@[820px]:col-span-7 flex flex-wrap items-center justify-between gap-2 border-t @[820px]:border-t-0 @[820px]:border-s border-slate-200 dark:border-[#223049] pt-2 @[820px]:pt-0 @[820px]:ps-3">
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { id: 'pbr', label: 'واقعي PBR' },
                      { id: 'wireframe', label: 'شبكي Wire' },
                      { id: 'xray', label: 'أشعة X-Ray' },
                      { id: 'transparent', label: 'شفاف' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setRenderMode(m.id as BimRenderMode)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          renderMode === m.id
                            ? 'bg-[#0B1220] text-white dark:bg-[#F1F5F9] dark:text-[#0B1220]'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1B263B]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveDiscipline(activeDiscipline === 'structural' ? 'all' : 'structural')}
                      className={`px-2 py-1 rounded-lg border font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        activeDiscipline === 'structural'
                          ? 'bg-[#B48A3E] text-white border-[#B48A3E] dark:bg-[#C9A24D] dark:text-[#0B1220] dark:border-[#C9A24D]'
                          : 'bg-slate-50 dark:bg-[#0E1729] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#223049] hover:bg-slate-100 dark:hover:bg-[#1B263B]'
                      }`}
                    >
                      إنشائي فقط
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDiscipline(activeDiscipline === 'mep' ? 'all' : 'mep')}
                      className={`px-2 py-1 rounded-lg border font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        activeDiscipline === 'mep'
                          ? 'bg-[#B48A3E] text-white border-[#B48A3E] dark:bg-[#C9A24D] dark:text-[#0B1220] dark:border-[#C9A24D]'
                          : 'bg-slate-50 dark:bg-[#0E1729] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#223049] hover:bg-slate-100 dark:hover:bg-[#1B263B]'
                      }`}
                    >
                      MEP فقط
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right/End Side: Collapsible Properties Panel */}
        {showProperties && (
          <div className="w-80 shrink-0 h-full z-10">
            <BimPropertiesPanel
              element={selectedElement}
              projectId={activeProjectId}
              onClose={() => setSelectedElement(null)}
              onIsolateElement={handleIsolateElement}
              onHideElement={handleHideElement}
              onFrameElement={handleFrameElement}
              onUpdateElement={handleUpdateElement}
              onSyncElementToBoq={handleSyncElementToBoq}
              onApproveElement={(el) => void handleApproveElement(el)}
            />
          </div>
        )}
      </div>

      {/* 3. ENGINEERING AUDIT MODAL */}
      <BimAuditModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        report={drawingReport}
        elements={elements}
      />

      {/* 4. DRAWING & MODEL IMPORT MODAL */}
      <BimImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        project={selectedProject}
        onImportComplete={(newElements, newReport) => {
          const adapted = adaptBimModelForProject(newElements, newReport, selectedProject);
          setElements(adapted.elements);
          setDrawingReport(adapted.report);
          setSelectedElement(null);
          void persistBimModel(adapted.elements, adapted.report, activeProjectId);
        }}
      />
    </div>
  );
};
