import * as THREE from 'three';
import {
  BimElement,
  BimModelBounds,
  BimRenderMode,
  BimDiscipline,
  BimCategory,
  BimLevelId,
  BimSectionPlane,
  DrawingAnalysisReport,
} from './types';

export interface SceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  meshMap: Map<string, THREE.Mesh | THREE.Group>;
  elementMap: Map<string, BimElement>;
  clippingPlane: THREE.Plane;
  highlightMesh: (id: string | null) => void;
  setRenderMode: (mode: BimRenderMode) => void;
  setExplodedRatio: (ratio: number) => void;
  setLayerVisibility: (category: BimCategory, visible: boolean) => void;
  setDisciplineVisibility: (discipline: BimDiscipline, visible: boolean) => void;
  setLevelFilter: (level: BimLevelId | 'all') => void;
  setSectionCut: (plane: BimSectionPlane, offset: number) => void;
  isolateElement: (id: string | null) => void;
  hideElement: (id: string) => void;
  showAllElements: () => void;
  measureDistance: (p1: THREE.Vector3, p2: THREE.Vector3) => { distance: number; dx: number; dy: number; dz: number };
  clearMeasurements: () => void;
  dispose: () => void;
}

/**
 * Compute dynamic 3D bounding box & sphere for any set of BIM elements.
 */
export function computeModelBounds(elements: BimElement[]): BimModelBounds {
  if (!elements || elements.length === 0) {
    return {
      minX: -8,
      maxX: 8,
      minY: -1,
      maxY: 4,
      minZ: -6,
      maxZ: 6,
      centerX: 0,
      centerY: 1.5,
      centerZ: 0,
      sizeX: 16,
      sizeY: 5,
      sizeZ: 12,
      radius: 11,
    };
  }

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  for (const el of elements) {
    const hx = Math.max(0.05, el.dimensions.length) / 2;
    const hy = Math.max(0.05, el.dimensions.height) / 2;
    const hz = Math.max(0.05, el.dimensions.width) / 2;
    minX = Math.min(minX, el.position.x - hx);
    maxX = Math.max(maxX, el.position.x + hx);
    minY = Math.min(minY, el.position.y - hy);
    maxY = Math.max(maxY, el.position.y + hy);
    minZ = Math.min(minZ, el.position.z - hz);
    maxZ = Math.max(maxZ, el.position.z + hz);
  }

  const sizeX = Math.max(2, maxX - minX);
  const sizeY = Math.max(2, maxY - minY);
  const sizeZ = Math.max(2, maxZ - minZ);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const radius = Math.max(4, Math.hypot(sizeX, sizeY, sizeZ) / 2);

  return {
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
    centerX,
    centerY,
    centerZ,
    sizeX,
    sizeY,
    sizeZ,
    radius,
  };
}

/**
 * Procedural Materials Factory for Professional BIM Visuals
 */
export function createBimMaterials() {
  const concreteColMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.72,
    metalness: 0.12,
  });

  const concreteSlabMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.8,
    metalness: 0.08,
  });

  const foundationMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.88,
    metalness: 0.05,
  });

  const tieBeamMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.85,
    metalness: 0.06,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, // Warm sandstone/masonry tone
    roughness: 0.82,
    metalness: 0.04,
  });

  const doorFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.45,
  });

  const doorLeafMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.55,
    metalness: 0.08,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.1,
    transmission: 0.7,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });

  const hvacMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.35,
    metalness: 0.7,
  });

  const plumbMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.4,
    metalness: 0.2,
  });

  const elecMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.4,
    metalness: 0.5,
  });

  const stairMat = new THREE.MeshStandardMaterial({
    color: 0xa1a1aa,
    roughness: 0.7,
    metalness: 0.15,
  });

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.85,
    metalness: 0.02,
  });

  const highlightMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.5,
  });

  return {
    concreteColMat,
    concreteSlabMat,
    foundationMat,
    tieBeamMat,
    wallMat,
    doorFrameMat,
    doorLeafMat,
    glassMat,
    hvacMat,
    plumbMat,
    elecMat,
    stairMat,
    clayMat,
    highlightMat,
  };
}

function createTextSprite(text: string, bgColor = '#0369a1', textColor = '#e0f2fe', scaleX = 1.6, scaleY = 0.8): THREE.Sprite | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(12, 16, 232, 96, 24);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 12), 128, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

/**
 * Cleanly dispose an existing gridGroup from scene
 */
export function disposeSceneGroup(scene: THREE.Scene, group: THREE.Group | null) {
  if (!group) return;
  scene.remove(group);
  group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = (m as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) {
      mat.forEach((mm) => {
        const sm = mm as THREE.SpriteMaterial;
        if (sm.map) sm.map.dispose();
        mm.dispose();
      });
    } else if (mat) {
      const sm = mat as THREE.SpriteMaterial;
      if (sm.map) sm.map.dispose();
      mat.dispose();
    }
  });
}

/**
 * Build Dynamic 3D Grids and Level Datum Markers tailored strictly to the active report & bounds
 */
export function buildBimGridsAndLevels(
  scene: THREE.Scene,
  report?: DrawingAnalysisReport,
  bounds?: BimModelBounds
): THREE.Group {
  const gridGroup = new THREE.Group();
  gridGroup.name = 'bim_grids_and_levels';

  const bLen = bounds ? bounds.sizeX : report?.overallDimensions?.length || 18;
  const bWid = bounds ? bounds.sizeZ : report?.overallDimensions?.width || 12;
  const maxDim = Math.max(16, Math.ceil(Math.max(bLen, bWid) * 1.55));
  const divisions = Math.min(60, Math.max(16, maxDim));

  const groundGrid = new THREE.GridHelper(maxDim, divisions, 0x06b6d4, 0x1e293b);
  groundGrid.position.y = 0.0;
  gridGroup.add(groundGrid);

  const xAxes = report?.grids?.xAxes || [
    { tag: '1', spacing: 0, coord: -bLen / 2 },
    { tag: '2', spacing: bLen, coord: bLen / 2 },
  ];
  const zAxes = report?.grids?.zAxes || [
    { tag: 'A', spacing: 0, coord: -bWid / 2 },
    { tag: 'B', spacing: bWid, coord: bWid / 2 },
  ];

  const halfExtZ = Math.max(bWid / 2 + 2.5, 4);
  const halfExtX = Math.max(bLen / 2 + 2.5, 4);

  const gridLineMat = new THREE.LineDashedMaterial({
    color: 0x0ea5e9,
    dashSize: 0.5,
    gapSize: 0.25,
    linewidth: 1,
  });

  // X-direction structural grids
  xAxes.forEach((ax) => {
    const points = [new THREE.Vector3(ax.coord, 0.02, -halfExtZ), new THREE.Vector3(ax.coord, 0.02, halfExtZ)];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geo, gridLineMat);
    line.computeLineDistances();
    gridGroup.add(line);

    const sprite = createTextSprite(ax.tag, '#0c4a6e', '#bae6fd', 1.2, 0.6);
    if (sprite) {
      sprite.position.set(ax.coord, 0.35, halfExtZ + 0.8);
      gridGroup.add(sprite);
    }
  });

  // Z-direction structural grids
  zAxes.forEach((az) => {
    const points = [new THREE.Vector3(-halfExtX, 0.02, az.coord), new THREE.Vector3(halfExtX, 0.02, az.coord)];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geo, gridLineMat);
    line.computeLineDistances();
    gridGroup.add(line);

    const sprite = createTextSprite(az.tag, '#0c4a6e', '#bae6fd', 1.2, 0.6);
    if (sprite) {
      sprite.position.set(-halfExtX - 0.8, 0.35, az.coord);
      gridGroup.add(sprite);
    }
  });

  // Dynamic Elevation Level Datums & Labels
  const levels = report?.levels || [
    { id: 'ground', name: 'Ground', nameEn: 'Ground', elevation: 0, storeyHeight: 3.4 },
    { id: 'roof', name: 'Roof', nameEn: 'Roof', elevation: 3.4, storeyHeight: 0.2 },
  ];
  levels.forEach((lvl) => {
    const levelLineMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 });
    const pts = [
      new THREE.Vector3(-halfExtX, lvl.elevation, -halfExtZ),
      new THREE.Vector3(-halfExtX, lvl.elevation, halfExtZ),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(geo, levelLineMat);
    gridGroup.add(line);

    const elevLabel = lvl.elevation >= 0 ? `+${lvl.elevation.toFixed(2)}m` : `${lvl.elevation.toFixed(2)}m`;
    const sprite = createTextSprite(elevLabel, '#0f172a', '#38bdf8', 2.0, 0.75);
    if (sprite) {
      sprite.position.set(-halfExtX - 1.2, lvl.elevation, -halfExtZ);
      gridGroup.add(sprite);
    }
  });

  scene.add(gridGroup);
  return gridGroup;
}

/**
 * Create a slab BufferGeometry with optional rectangular void cutouts cleanly.
 */
function buildSlabGeometry(el: BimElement): THREE.BufferGeometry {
  const L = Math.max(0.2, el.dimensions.length);
  const W = Math.max(0.2, el.dimensions.width);
  const H = Math.max(0.05, el.dimensions.height);

  if (!el.voidCutouts || el.voidCutouts.length === 0) {
    return new THREE.BoxGeometry(L, H, W);
  }

  const shape = new THREE.Shape();
  shape.moveTo(-L / 2, -W / 2);
  shape.lineTo(L / 2, -W / 2);
  shape.lineTo(L / 2, W / 2);
  shape.lineTo(-L / 2, W / 2);
  shape.closePath();

  for (const v of el.voidCutouts) {
    const vx1 = Math.max(-L / 2 + 0.1, v.offsetX - v.length / 2);
    const vx2 = Math.min(L / 2 - 0.1, v.offsetX + v.length / 2);
    const vz1 = Math.max(-W / 2 + 0.1, v.offsetZ - v.width / 2);
    const vz2 = Math.min(W / 2 - 0.1, v.offsetZ + v.width / 2);
    if (vx2 > vx1 + 0.1 && vz2 > vz1 + 0.1) {
      const hole = new THREE.Path();
      hole.moveTo(vx1, vz1);
      hole.lineTo(vx1, vz2);
      hole.lineTo(vx2, vz2);
      hole.lineTo(vx2, vz1);
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false });
  // Rotate from XY extrusion (+Z) to XZ horizontal slab (+Y thickness centered)
  geo.rotateX(Math.PI / 2);
  geo.translate(0, H / 2, 0);
  return geo;
}

/**
 * Build All BIM Meshes for the Engine (Supports rotation, composite openings, dynamic slab voids, steps)
 */
export function buildBimMeshes(
  scene: THREE.Scene,
  elements: BimElement[],
  materials: ReturnType<typeof createBimMaterials>,
  showMaterials = true
): { meshMap: Map<string, THREE.Mesh | THREE.Group>; elementMap: Map<string, BimElement> } {
  const meshMap = new Map<string, THREE.Mesh | THREE.Group>();
  const elementMap = new Map<string, BimElement>();

  elements.forEach((el) => {
    elementMap.set(el.id, el);

    let mat: THREE.Material;
    if (!showMaterials && el.category !== 'glass') {
      mat = materials.clayMat;
    } else {
      switch (el.category) {
        case 'foundation':
        case 'pedestal':
          mat = materials.foundationMat;
          break;
        case 'tie_beam':
          mat = materials.tieBeamMat;
          break;
        case 'column':
          mat = materials.concreteColMat;
          break;
        case 'beam':
        case 'slab':
          mat = materials.concreteSlabMat;
          break;
        case 'wall':
          mat = materials.wallMat;
          break;
        case 'glass':
          mat = materials.glassMat;
          break;
        case 'mep_hvac':
          mat = materials.hvacMat;
          break;
        case 'mep_plumbing':
          mat = materials.plumbMat;
          break;
        case 'mep_electrical':
          mat = materials.elecMat;
          break;
        case 'stair':
          mat = materials.stairMat;
          break;
        default:
          mat = materials.concreteColMat;
      }
    }

    const applyTransform = (obj: THREE.Object3D) => {
      obj.position.set(el.position.x, el.position.y, el.position.z);
      if (el.rotation) {
        obj.rotation.set(el.rotation.x, el.rotation.y, el.rotation.z);
      }
      obj.userData = { bimElement: el };
    };

    // Composite Door / Window Assembly
    if (el.category === 'door_window') {
      const group = new THREE.Group();
      const L = Math.max(0.4, el.dimensions.length);
      const W = Math.max(0.12, el.dimensions.width);
      const H = Math.max(0.4, el.dimensions.height);

      const frameThick = 0.08;
      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(L, frameThick, W + 0.04), materials.doorFrameMat);
      topFrame.position.set(0, H / 2 - frameThick / 2, 0);
      group.add(topFrame);

      const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(frameThick, H, W + 0.04), materials.doorFrameMat);
      leftFrame.position.set(-L / 2 + frameThick / 2, 0, 0);
      group.add(leftFrame);

      const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(frameThick, H, W + 0.04), materials.doorFrameMat);
      rightFrame.position.set(L / 2 - frameThick / 2, 0, 0);
      group.add(rightFrame);

      if (el.openingType === 'door') {
        const leaf = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.2, L - frameThick * 2), H - frameThick, W * 0.55),
          showMaterials ? materials.doorLeafMat : materials.clayMat
        );
        leaf.castShadow = true;
        leaf.receiveShadow = true;
        group.add(leaf);
      } else {
        const botFrame = new THREE.Mesh(new THREE.BoxGeometry(L, frameThick, W + 0.04), materials.doorFrameMat);
        botFrame.position.set(0, -H / 2 + frameThick / 2, 0);
        group.add(botFrame);

        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.2, L - frameThick * 2), Math.max(0.2, H - frameThick * 2), 0.04),
          materials.glassMat
        );
        group.add(pane);
      }

      applyTransform(group);
      scene.add(group);
      meshMap.set(el.id, group);
      return;
    }

    // Stepped Staircase Geometry
    if (el.category === 'stair') {
      const stairGroup = new THREE.Group();
      const L = Math.max(1.2, el.dimensions.length);
      const W = Math.max(0.8, el.dimensions.width);
      const H = Math.max(0.8, el.dimensions.height);
      const steps = Math.max(6, Math.min(14, Math.round(H / 0.25)));
      const stepDx = L / steps;
      const stepDy = H / steps;

      for (let s = 0; s < steps; s++) {
        const sGeo = new THREE.BoxGeometry(stepDx, stepDy * (s + 1), W);
        const sMesh = new THREE.Mesh(sGeo, mat);
        sMesh.position.set(-L / 2 + stepDx * (s + 0.5), -H / 2 + (stepDy * (s + 1)) / 2, 0);
        sMesh.castShadow = true;
        sMesh.receiveShadow = true;
        stairGroup.add(sMesh);
      }

      applyTransform(stairGroup);
      scene.add(stairGroup);
      meshMap.set(el.id, stairGroup);
      return;
    }

    // Slabs (with optional void cutouts)
    if (el.category === 'slab') {
      const slabGeo = buildSlabGeometry(el);
      const slabMesh = new THREE.Mesh(slabGeo, mat);
      slabMesh.castShadow = true;
      slabMesh.receiveShadow = true;
      applyTransform(slabMesh);
      scene.add(slabMesh);
      meshMap.set(el.id, slabMesh);
      return;
    }

    let geo: THREE.BufferGeometry;
    if (el.category === 'mep_plumbing') {
      geo = new THREE.CylinderGeometry(0.1, 0.1, Math.max(0.2, el.dimensions.height), 16);
    } else {
      geo = new THREE.BoxGeometry(
        Math.max(0.05, el.dimensions.length),
        Math.max(0.05, el.dimensions.height),
        Math.max(0.05, el.dimensions.width)
      );
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = el.category !== 'glass';
    mesh.receiveShadow = true;
    applyTransform(mesh);

    scene.add(mesh);
    meshMap.set(el.id, mesh);
  });

  return { meshMap, elementMap };
}
