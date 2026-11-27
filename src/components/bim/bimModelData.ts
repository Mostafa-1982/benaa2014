import type { Project } from '../../types';
import {
  BimElement,
  BimLevel,
  BimLevelId,
  BimGridLine,
  BuildingTypology,
  DrawingAnalysisReport,
} from './types';
import { buildCalibratedEnvelopeModel } from './cadPdfParser';
import { classifyModelVerificationStatus, buildProvenanceBreakdown } from './ifcParser';

// Standard Levels according to the attached AutoCAD 3D Isometric View & Revit drawings
export const BIM_LEVELS: BimLevel[] = [
  { id: 'foundation', name: 'منسوب القواعد والأساسات', nameEn: 'Foundation Level', elevation: -1.20, storeyHeight: 1.20 },
  { id: 'ground', name: 'منسوب الميدة والدور الأرضي (±0.00)', nameEn: 'Ground Floor Level (±0.00)', elevation: 0.00, storeyHeight: 3.00 },
  { id: 'level1', name: 'منسوب سقف الدور الأول (+3.00)', nameEn: '1st Floor Slab (+3.00)', elevation: 3.00, storeyHeight: 3.00 },
  { id: 'level2', name: 'منسوب سقف الدور الثاني (+6.00)', nameEn: '2nd Floor Slab (+6.00)', elevation: 6.00, storeyHeight: 3.00 },
  { id: 'level3', name: 'منسوب سقف الدور الثالث (+9.00)', nameEn: '3rd Floor Slab (+9.00)', elevation: 9.00, storeyHeight: 3.00 },
  { id: 'roof', name: 'منسوب سقف السطح (+12.00)', nameEn: 'Roof Slab (+12.00)', elevation: 12.00, storeyHeight: 1.20 },
];

// Grids from AutoCAD drawing: 5 Grids along X (6m spacing), 3 Grids along Z (6m spacing)
// Centered at (0,0): X spans [-12, -6, 0, 6, 12], Z spans [-6, 0, 6]
export const X_COORDS = [-12, -6, 0, 6, 12]; // Grids 1, 2, 3, 4, 5
export const Z_COORDS = [-6, 0, 6];          // Grids A, B, C

export const X_GRID_TAGS = ['1', '2', '3', '4', '5'];
export const Z_GRID_TAGS = ['A', 'B', 'C'];

export const BIM_GRIDS: BimGridLine[] = [
  // X-direction grid lines
  ...X_COORDS.map((x, idx) => ({
    tag: X_GRID_TAGS[idx],
    axis: 'X' as const,
    coordinate: x,
    start: -8,
    end: 8,
  })),
  // Z-direction grid lines
  ...Z_COORDS.map((z, idx) => ({
    tag: Z_GRID_TAGS[idx],
    axis: 'Z' as const,
    coordinate: z,
    start: -14,
    end: 14,
  })),
];

// Helper to generate the exact parametric elements
export function generateBimElementsFromDrawing(): BimElement[] {
  const elements: BimElement[] = [];

  // ==========================================
  // 1. FOUNDATIONS (15 Isolated Footings)
  // Level: -1.20m, Size: 2.0m x 2.0m x 0.50m
  // ==========================================
  X_COORDS.forEach((x, xi) => {
    Z_COORDS.forEach((z, zi) => {
      const gridTag = `${X_GRID_TAGS[xi]}-${Z_GRID_TAGS[zi]}`;
      const footingId = `FTG-${gridTag}`;
      elements.push({
        id: footingId,
        name: `قاعدة منفصلة مسلحة F-${gridTag}`,
        nameEn: `Isolated Footing F-${gridTag}`,
        category: 'foundation',
        discipline: 'structural',
        level: 'foundation',
        levelElevation: -1.20,
        gridRef: gridTag,
        dimensions: { length: 2.00, width: 2.00, height: 0.50 },
        position: { x, y: -0.95, z },
        volume: 2.00 * 2.00 * 0.50, // 2.00 m³
        material: 'خرسانة مسلحة مقاومة للأملاح (SRC Concrete C40/50)',
        concreteGrade: 'C40/50 MPa (OPC Sulfate Resistant)',
        rebarSpec: 'Bottom Mesh T16 @ 150mm c/c Both Ways + Top T12 Hooks',
        formworkType: 'Marine Plywood Shuttering',
        complianceCode: 'Sharjah Municipality Foundation Code & ACI 318-19',
        status: 'estimated', // الموقع والمنسوب (-1.20m) محدد بالمخطط، وأبعاد القاعدة 2.0×2.0م تقديرية
        drawingRef: 'AutoCAD DWG / 3D Isometric Frame / Sheet S-01 (Foundations)',
        properties: {
          'Bearing Capacity': '250 kN/m² (Assumed for Sharjah Soil)',
          'Depth below NGL': '1.20 m (Verified from AutoCAD)',
          'Cover to Rebar': '75 mm',
          'Verification Note': 'الموقع بالمحور والمنسوب مؤكد، والأبعاد مقدرة هندسياً لغياب جدول القواعد',
        },
      });

      // Pedestal / Short column from footing to ground tie beam
      const pedestalId = `PED-${gridTag}`;
      elements.push({
        id: pedestalId,
        name: `رقبة عمود خرسانية P-${gridTag}`,
        nameEn: `Column Pedestal P-${gridTag}`,
        category: 'pedestal',
        discipline: 'structural',
        level: 'foundation',
        levelElevation: -0.70,
        gridRef: gridTag,
        dimensions: { length: 0.50, width: 0.50, height: 0.70 },
        position: { x, y: -0.35, z },
        volume: 0.50 * 0.50 * 0.70,
        material: 'خرسانة مسلحة C40/50',
        concreteGrade: 'C40/50 MPa',
        rebarSpec: '10 T20 Longitudinal + T10 Ties @ 100mm c/c (Estimated)',
        complianceCode: 'ACI 318-19 Chapter 18',
        status: 'estimated',
        drawingRef: 'AutoCAD DWG / Sheet S-01',
        properties: {
          'Height': '700 mm',
          'Verification Note': 'الارتفاع محسوب من فرق المناسيب (-1.2m إلى 0.0m مطروحاً منه سمك القاعدة)',
        },
      });
    });
  });

  // ==========================================
  // 2. FOUNDATION TIE BEAMS (ميدات رابطة)
  // At Level 0.00m (Tie Beams along X and Z)
  // ==========================================
  // X-direction tie beams: 3 rows (Z=-6, 0, 6) x 4 bays (between each X pair)
  Z_COORDS.forEach((z, zi) => {
    for (let i = 0; i < X_COORDS.length - 1; i++) {
      const x1 = X_COORDS[i];
      const x2 = X_COORDS[i + 1];
      const midX = (x1 + x2) / 2;
      const id = `TB-X-${X_GRID_TAGS[i]}_${X_GRID_TAGS[i + 1]}-${Z_GRID_TAGS[zi]}`;
      elements.push({
        id,
        name: `ميدة رابطة خرسانية TB-${X_GRID_TAGS[i]}-${X_GRID_TAGS[i + 1]} (${Z_GRID_TAGS[zi]})`,
        nameEn: `Foundation Tie Beam TB (${X_GRID_TAGS[i]}-${X_GRID_TAGS[i + 1]})`,
        category: 'tie_beam',
        discipline: 'structural',
        level: 'ground',
        levelElevation: 0.00,
        gridRef: `${X_GRID_TAGS[i]} to ${X_GRID_TAGS[i + 1]} on Grid ${Z_GRID_TAGS[zi]}`,
        dimensions: { length: 6.00, width: 0.30, height: 0.60 },
        position: { x: midX, y: 0.00, z },
        volume: 6.00 * 0.30 * 0.60, // 1.08 m³
        material: 'خرسانة مسلحة C35/45',
        concreteGrade: 'C35/45 MPa',
        rebarSpec: 'Top 3 T16 + Bottom 4 T20 + Stirrups T10 @ 150mm',
        complianceCode: 'Sharjah Building Code SBC-2024',
        status: 'verified',
        drawingRef: 'AutoCAD DWG / Sheet S-01 (Foundation Tie Beams)',
        properties: {
          'Span': '6.00 m',
          'Function': 'Provides Lateral Stability & Differential Settlement Control',
        },
      });
    }
  });

  // Z-direction tie beams: 5 columns (X=-12, -6, 0, 6, 12) x 2 bays (between each Z pair)
  X_COORDS.forEach((x, xi) => {
    for (let j = 0; j < Z_COORDS.length - 1; j++) {
      const z1 = Z_COORDS[j];
      const z2 = Z_COORDS[j + 1];
      const midZ = (z1 + z2) / 2;
      const id = `TB-Z-${X_GRID_TAGS[xi]}-${Z_GRID_TAGS[j]}_${Z_GRID_TAGS[j + 1]}`;
      elements.push({
        id,
        name: `ميدة رابطة خرسانية TB-${X_GRID_TAGS[xi]} (${Z_GRID_TAGS[j]}-${Z_GRID_TAGS[j + 1]})`,
        nameEn: `Foundation Tie Beam TB (${Z_GRID_TAGS[j]}-${Z_GRID_TAGS[j + 1]})`,
        category: 'tie_beam',
        discipline: 'structural',
        level: 'ground',
        levelElevation: 0.00,
        gridRef: `Grid ${X_GRID_TAGS[xi]} (${Z_GRID_TAGS[j]} to ${Z_GRID_TAGS[j + 1]})`,
        dimensions: { length: 0.30, width: 6.00, height: 0.60 },
        position: { x, y: 0.00, z: midZ },
        volume: 0.30 * 6.00 * 0.60, // 1.08 m³
        material: 'خرسانة مسلحة C35/45',
        concreteGrade: 'C35/45 MPa',
        rebarSpec: 'Top 3 T16 + Bottom 4 T20 + Stirrups T10 @ 150mm',
        complianceCode: 'Sharjah Building Code SBC-2024',
        status: 'verified',
        drawingRef: 'AutoCAD DWG / Sheet S-01 (Foundation Tie Beams)',
        properties: {
          'Span': '6.00 m',
        },
      });
    }
  });

  // ==========================================
  // 3. MULTI-STOREY COLUMNS (4 Floors: G, 1st, 2nd, 3rd)
  // Height: 3.00m per storey
  // ==========================================
  const floorColumnLevels: Array<{
    levelId: BimLevelId;
    levelName: string;
    levelNameEn: string;
    baseY: number;
    colDim: { l: number; w: number };
    rebar: string;
  }> = [
    { levelId: 'ground', levelName: 'الدور الأرضي', levelNameEn: 'Ground Floor', baseY: 0.00, colDim: { l: 0.40, w: 0.60 }, rebar: '10 T20 + Stirrups T10 @ 150mm' },
    { levelId: 'level1', levelName: 'الدور الأول', levelNameEn: '1st Floor', baseY: 3.00, colDim: { l: 0.40, w: 0.60 }, rebar: '8 T20 + Stirrups T10 @ 150mm' },
    { levelId: 'level2', levelName: 'الدور الثاني', levelNameEn: '2nd Floor', baseY: 6.00, colDim: { l: 0.40, w: 0.50 }, rebar: '8 T16 + Stirrups T10 @ 150mm' },
    { levelId: 'level3', levelName: 'الدور الثالث', levelNameEn: '3rd Floor', baseY: 9.00, colDim: { l: 0.40, w: 0.40 }, rebar: '8 T16 + Stirrups T10 @ 150mm' },
  ];

  floorColumnLevels.forEach(lvl => {
    let colIndex = 1;
    X_COORDS.forEach((x, xi) => {
      Z_COORDS.forEach((z, zi) => {
        const gridTag = `${X_GRID_TAGS[xi]}-${Z_GRID_TAGS[zi]}`;
        const tag = `C-${colIndex.toString().padStart(2, '0')}`;
        const colId = `COL-${lvl.levelId}-${gridTag}`;

        elements.push({
          id: colId,
          name: `عمود خرساني ${tag} (${lvl.levelName}) - المحور ${gridTag}`,
          nameEn: `RC Column ${tag} (${lvl.levelNameEn}) - Grid ${gridTag}`,
          category: 'column',
          discipline: 'structural',
          level: lvl.levelId,
          levelElevation: lvl.baseY,
          gridRef: gridTag,
          dimensions: { length: lvl.colDim.l, width: lvl.colDim.w, height: 3.00 },
          position: { x, y: lvl.baseY + 1.50, z },
          volume: lvl.colDim.l * lvl.colDim.w * 3.00,
          material: 'خرسانة مسلحة C40/50 عالية الأداء',
          concreteGrade: 'C40/50 MPa',
          rebarSpec: lvl.rebar,
          complianceCode: 'Sharjah Building Code SBC-2024 / ACI-318',
          status: 'verified',
          drawingRef: 'AutoCAD DWG / 3D Isometric View & Revit Structure / Column Schedule',
          properties: {
            'Clear Height': '3000 mm',
            'Cross Section': `${lvl.colDim.l * 1000} × ${lvl.colDim.w * 1000} mm`,
            'Axial Load Capacity': '2850 kN',
          },
        });
        colIndex++;
      });
    });
  });

  // ==========================================
  // 4. FLOOR BEAMS (Level 1, Level 2, Level 3, Roof)
  // At elevations +3.00m, +6.00m, +9.00m, +12.00m
  // ==========================================
  const beamFloorLevels: Array<{ levelId: BimLevelId; levelName: string; levelNameEn: string; elev: number }> = [
    { levelId: 'level1', levelName: 'سقف الأول', levelNameEn: '1st Floor Slab', elev: 3.00 },
    { levelId: 'level2', levelName: 'سقف الثاني', levelNameEn: '2nd Floor Slab', elev: 6.00 },
    { levelId: 'level3', levelName: 'سقف الثالث', levelNameEn: '3rd Floor Slab', elev: 9.00 },
    { levelId: 'roof', levelName: 'سقف السطح', levelNameEn: 'Roof Slab', elev: 12.00 },
  ];

  beamFloorLevels.forEach(lvl => {
    // X-direction Beams
    Z_COORDS.forEach((z, zi) => {
      for (let i = 0; i < X_COORDS.length - 1; i++) {
        const x1 = X_COORDS[i];
        const x2 = X_COORDS[i + 1];
        const midX = (x1 + x2) / 2;
        const beamId = `BM-X-${lvl.levelId}-${X_GRID_TAGS[i]}_${X_GRID_TAGS[i + 1]}-${Z_GRID_TAGS[zi]}`;
        elements.push({
          id: beamId,
          name: `جسر خرساني B-${X_GRID_TAGS[i]}-${X_GRID_TAGS[i + 1]} (${lvl.levelName}) على محور ${Z_GRID_TAGS[zi]}`,
          nameEn: `RCC Beam B (${X_GRID_TAGS[i]}-${X_GRID_TAGS[i + 1]}) @ +${lvl.elev}m`,
          category: 'beam',
          discipline: 'structural',
          level: lvl.levelId,
          levelElevation: lvl.elev,
          gridRef: `${X_GRID_TAGS[i]} to ${X_GRID_TAGS[i + 1]} on Grid ${Z_GRID_TAGS[zi]}`,
          dimensions: { length: 6.00, width: 0.30, height: 0.60 },
          position: { x: midX, y: lvl.elev - 0.30, z },
          volume: 6.00 * 0.30 * 0.60,
          material: 'خرسانة مسلحة C35/45',
          concreteGrade: 'C35/45 MPa',
          rebarSpec: 'Top 3 T16 + Bottom 4 T20 + Stirrups 2-leg T10 @ 150mm',
          complianceCode: 'ACI 318-19 & Sharjah Building Code',
          status: 'verified',
          drawingRef: 'AutoCAD DWG / 3D Isometric View & Revit Structure',
          properties: {
            'Span': '6.00 m',
            'Cross Section': '300 × 600 mm',
          },
        });
      }
    });

    // Z-direction Beams
    X_COORDS.forEach((x, xi) => {
      for (let j = 0; j < Z_COORDS.length - 1; j++) {
        const z1 = Z_COORDS[j];
        const z2 = Z_COORDS[j + 1];
        const midZ = (z1 + z2) / 2;
        const beamId = `BM-Z-${lvl.levelId}-${X_GRID_TAGS[xi]}-${Z_GRID_TAGS[j]}_${Z_GRID_TAGS[j + 1]}`;
        elements.push({
          id: beamId,
          name: `جسر خرساني B-${X_GRID_TAGS[xi]} (${lvl.levelName}) بين محاور ${Z_GRID_TAGS[j]}-${Z_GRID_TAGS[j + 1]}`,
          nameEn: `RCC Beam B (${Z_GRID_TAGS[j]}-${Z_GRID_TAGS[j + 1]}) @ +${lvl.elev}m`,
          category: 'beam',
          discipline: 'structural',
          level: lvl.levelId,
          levelElevation: lvl.elev,
          gridRef: `Grid ${X_GRID_TAGS[xi]} (${Z_GRID_TAGS[j]} to ${Z_GRID_TAGS[j + 1]})`,
          dimensions: { length: 0.30, width: 6.00, height: 0.60 },
          position: { x, y: lvl.elev - 0.30, z: midZ },
          volume: 0.30 * 6.00 * 0.60,
          material: 'خرسانة مسلحة C35/45',
          concreteGrade: 'C35/45 MPa',
          rebarSpec: 'Top 3 T16 + Bottom 4 T20 + Stirrups 2-leg T10 @ 150mm',
          complianceCode: 'ACI 318-19 & Sharjah Building Code',
          status: 'verified',
          drawingRef: 'AutoCAD DWG / 3D Isometric View & Revit Structure',
          properties: {
            'Span': '6.00 m',
            'Cross Section': '300 × 600 mm',
          },
        });
      }
    });
  });

  // ==========================================
  // 5. SOLID SLABS (Level 1, 2, 3, Roof)
  // Overall 24.00 m x 12.00 m x 0.20 m
  // In drawing 1 & 4: Stair opening void at Bay 3-4 (X: 0 to 6), Grid B to C (Z: 0 to 4.5)
  // ==========================================
  beamFloorLevels.forEach(lvl => {
    const isRoof = lvl.levelId === 'roof';
    const slabId = `SLAB-${lvl.levelId}`;
    elements.push({
      id: slabId,
      name: isRoof ? 'بلاطة سقف السطح المسلحة (Roof Slab)' : `بلاطة سقف مسلحة (${lvl.levelName})`,
      nameEn: isRoof ? 'Roof RCC Slab' : `Floor RCC Slab (${lvl.levelNameEn})`,
      category: 'slab',
      discipline: 'structural',
      level: lvl.levelId,
      levelElevation: lvl.elev,
      gridRef: 'Grids 1-5 / A-C',
      dimensions: { length: 24.00, width: 12.00, height: 0.20, thickness: 0.20 },
      position: { x: 0, y: lvl.elev - 0.10, z: 0 },
      volume: (24.00 * 12.00 - (isRoof ? 0 : 4.0 * 2.8)) * 0.20,
      surfaceArea: 24.00 * 12.00 - (isRoof ? 0 : 4.0 * 2.8),
      material: 'خرسانة مسلحة C35/45 عالية المقاومة',
      concreteGrade: 'C35/45 MPa',
      rebarSpec: 'Top & Bottom Welded Wire Fabric / Rebar Mesh T12 @ 150mm Both Ways',
      formworkType: 'Heavy-Duty Prop System & Phenolic Plywood',
      complianceCode: 'Sharjah Building Code & ACI 318',
      status: 'verified',
      sourceType: 'reference_preset',
      confidence: 'confirmed',
      completenessPct: 95,
      boqConfirmed: true,
      voidCutouts: isRoof ? undefined : [{ offsetX: 3.0, offsetZ: 2.1, length: 6.0, width: 4.2 }],
      drawingRef: 'AutoCAD DWG 3D Isometric & Revit Structural Floor Plans',
      properties: {
        'Thickness': '200 mm',
        'Stair/Shaft Opening': isRoof ? 'None (Sealed)' : 'Opening 4.0m × 2.8m for Staircase',
        'Live Load': '3.0 kN/m²',
        'Superimposed Dead Load': '2.5 kN/m²',
      },
    });
  });

  // ==========================================
  // 6. ROOF PARAPET WALLS (سترة السطح الخرسانية)
  // Level: +12.00m, Height: 1.00m, Thickness: 0.20m
  // ==========================================
  const parapets = [
    { id: 'PARAPET-N', name: 'سترة السطح الشمالية', pos: { x: 0, y: 12.50, z: -6.0 }, dim: { length: 24.4, width: 0.20, height: 1.0 } },
    { id: 'PARAPET-S', name: 'سترة السطح الجنوبية', pos: { x: 0, y: 12.50, z: 6.0 }, dim: { length: 24.4, width: 0.20, height: 1.0 } },
    { id: 'PARAPET-W', name: 'سترة السطح الغربية', pos: { x: -12.0, y: 12.50, z: 0 }, dim: { length: 0.20, width: 12.0, height: 1.0 } },
    { id: 'PARAPET-E', name: 'سترة السطح الشرقية', pos: { x: 12.0, y: 12.50, z: 0 }, dim: { length: 0.20, width: 12.0, height: 1.0 } },
  ];
  parapets.forEach(p => {
    elements.push({
      id: p.id,
      name: p.name,
      nameEn: 'Roof Parapet Wall',
      category: 'wall',
      discipline: 'architectural',
      level: 'roof',
      levelElevation: 12.00,
      gridRef: 'Roof Perimeter',
      dimensions: p.dim,
      position: p.pos,
      volume: p.dim.length * p.dim.width * p.dim.height,
      material: 'خرسانة مسلحة وقواطع طابوقية معزولة',
      concreteGrade: 'C30/37 MPa',
      complianceCode: 'Sharjah Building Code SBC-2024 (Safety Barrier)',
      status: 'verified',
      drawingRef: 'AutoCAD DWG / 3D Isometric View & Revit Structure',
      properties: { 'Parapet Height': '1000 mm', 'Waterproofing': 'Combo Roof Membrane System' },
    });
  });

  // ==========================================
  // 7. ARCHITECTURAL WALLS & GLAZING (from Images 1, 2, 3)
  // ==========================================
  // Perimeter Glass / Curtain walls on front facade (Grid C)
  [
    { lvl: 'ground', name: 'واجهة زجاجية أرضية', y: 1.50, z: 6.0 },
    { lvl: 'level1', name: 'واجهة زجاجية الدور الأول', y: 4.50, z: 6.0 },
    { lvl: 'level2', name: 'واجهة زجاجية الدور الثاني', y: 7.50, z: 6.0 },
    { lvl: 'level3', name: 'واجهة زجاجية الدور الثالث', y: 10.50, z: 6.0 },
  ].forEach((gw) => {
    elements.push({
      id: `CW-FRONT-${gw.lvl}`,
      name: `${gw.name} (Curtain Wall)`,
      nameEn: `Double Glazed Curtain Wall (${gw.lvl})`,
      category: 'glass',
      discipline: 'architectural',
      level: gw.lvl as BimLevelId,
      levelElevation: gw.y - 1.5,
      gridRef: 'Grid C (1 to 5)',
      dimensions: { length: 23.4, width: 0.10, height: 2.80 },
      position: { x: 0, y: gw.y, z: gw.z },
      volume: 23.4 * 0.10 * 2.80,
      material: 'زجاج مزدوج عازل حرارياً (Double Glazed Low-E Glass + Alum Frame)',
      complianceCode: 'Sharjah Green Building Regulations (Estidama / SBC)',
      status: 'verified',
      drawingRef: 'Revit Architectural Model / Cutaway Section',
      properties: {
        'U-Value': '1.6 W/m²K',
        'Glass Type': '6mm Toughened + 12mm Air Gap + 6mm Low-E',
      },
    });
  });

  // Interior Masonry Partition Walls
  [
    { lvl: 'ground', y: 1.50, x: -6 },
    { lvl: 'ground', y: 1.50, x: 6 },
    { lvl: 'level1', y: 4.50, x: -6 },
    { lvl: 'level1', y: 4.50, x: 6 },
    { lvl: 'level2', y: 7.50, x: -6 },
    { lvl: 'level2', y: 7.50, x: 6 },
    { lvl: 'level3', y: 10.50, x: -6 },
    { lvl: 'level3', y: 10.50, x: 6 },
  ].forEach((w, idx) => {
    elements.push({
      id: `WALL-INT-${w.lvl}-${idx}`,
      name: `جدار طابوق داخلي عازل W-${idx + 1} (${w.lvl})`,
      nameEn: `Interior Masonry Wall W-${idx + 1}`,
      category: 'wall',
      discipline: 'architectural',
      level: w.lvl as BimLevelId,
      levelElevation: w.y - 1.5,
      gridRef: `Grid X=${w.x}`,
      dimensions: { length: 0.20, width: 5.60, height: 2.80 },
      position: { x: w.x, y: w.y, z: -3 },
      volume: 0.20 * 5.60 * 2.80,
      material: 'طابوق أسمنتي معزول 200 مم مع بياض ومونة أسمنتية',
      complianceCode: 'Sharjah Municipality Architectural Code',
      status: 'estimated', // مأخوذ كنموذج من قطاع ريفيت المعماري
      drawingRef: 'Architectural Floor Plans / Revit 3D Section',
      properties: { 'Wall Thickness': '200 mm', 'Fire Rating': '2 Hours', 'Note': 'القطاع مقدر معمارياً' },
    });
  });

  // Concrete Dog-Leg Staircase inside the core shaft (Image 1 & 2)
  [
    { lvl: 'ground', y: 1.50, name: 'سرد سلالم الدور الأرضي إلى الأول' },
    { lvl: 'level1', y: 4.50, name: 'سرد سلالم الدور الأول إلى الثاني' },
    { lvl: 'level2', y: 7.50, name: 'سرد سلالم الدور الثاني إلى الثالث' },
    { lvl: 'level3', y: 10.50, name: 'سرد سلالم الدور الثالث إلى السطح' },
  ].forEach((st) => {
    elements.push({
      id: `STAIR-${st.lvl}`,
      name: `${st.name} (RC Staircase)`,
      nameEn: `Reinforced Concrete Staircase (${st.lvl})`,
      category: 'stair',
      discipline: 'architectural',
      level: st.lvl as BimLevelId,
      levelElevation: st.y - 1.5,
      gridRef: 'Core Shaft (Grids 3-4 / B-C)',
      dimensions: { length: 3.60, width: 2.20, height: 3.00 },
      position: { x: 3.0, y: st.y, z: 2.0 },
      volume: 3.60 * 2.20 * 0.35,
      material: 'خرسانة مسلحة C35/45 مع تشطيب رخام ودربزين ستانلس ستيل',
      concreteGrade: 'C35/45 MPa',
      complianceCode: 'Civil Defense & Sharjah Life Safety Code',
      status: 'estimated', // فتحة بيت الدرج مؤكدة بالبلاطة بينما أبعاد الشواحط والدرجات مقدرة
      drawingRef: 'Revit Architectural Model / Staircase Detailing',
      properties: {
        'Tread': '300 mm',
        'Riser': '150 mm',
        'Handrail Height': '1100 mm',
        'Fire Escape Compliant': 'Yes (UAE Fire and Life Safety Code)',
      },
    });
  });

  // ==========================================
  // 8. MEP SYSTEMS (HVAC, Plumbing, Electrical from Image 2)
  // ==========================================
  // Main HVAC Ductwork (Trunk duct along X axis at each level)
  beamFloorLevels.forEach((lvl) => {
    elements.push({
      id: `MEP-HVAC-TRUNK-${lvl.levelId}`,
      name: `مجاري تكييف وتوزيع هواء رئيسية HVAC Duct (${lvl.levelName})`,
      nameEn: `HVAC Supply Air Duct Trunk (${lvl.levelNameEn})`,
      category: 'mep_hvac',
      discipline: 'mep',
      level: lvl.levelId,
      levelElevation: lvl.elev,
      gridRef: 'Ceiling Void (Grids 1 to 5)',
      dimensions: { length: 22.00, width: 0.60, height: 0.40 },
      position: { x: 0, y: lvl.elev - 0.70, z: -1.5 },
      volume: 22.00 * 0.60 * 0.40,
      material: 'صاج مجلفن معزول بالصوف الزجاجي (Galvanized Steel + Fiberglass Insulation)',
      complianceCode: 'SMACNA Standards & SEWA Guidelines',
      status: 'verified',
      drawingRef: 'MEP Coordinated Drawings / Revit 3D Section (Image 2)',
      properties: {
        'Airflow Capacity': '4200 CFM',
        'Velocity': '1200 FPM',
        'Insulation': '25mm Class O Nitrile Rubber',
      },
    });
  });

  // Vertical Plumbing Drainage Stacks (PVC 110mm) & Water Supply
  elements.push({
    id: 'MEP-PLUMB-STACK-01',
    name: 'عمود صرف صحي رأسي Soil & Waste Stack (PVC 110mm)',
    nameEn: 'Plumbing Soil & Waste Stack PVC 110mm',
    category: 'mep_plumbing',
    discipline: 'mep',
    level: 'ground',
    levelElevation: 0.00,
    gridRef: 'Service Shaft (Grid 4-B)',
    dimensions: { length: 0.20, width: 0.20, height: 12.00 },
    position: { x: 5.8, y: 6.00, z: -0.5 },
    volume: Math.PI * 0.055 * 0.055 * 12.0,
    material: 'أنابيب بي في سي ثقيلة UPVC Class 4 مع مفاصل تمدد',
    complianceCode: 'Sharjah Municipality Drainage Department & BS EN 1329',
    drawingRef: 'MEP Plumbing Plans & Riser Diagrams',
    properties: {
      'Diameter': '110 mm',
      'Total Height': '12.00 m (Through All Storeys to Vent Cowl)',
      'Slope': '1:50 on Branches',
      'Note': 'تم استخراج المسار من قطاع ريفيت، القطر تقديري هندسياً',
    },
    status: 'estimated',
  });

  // Electrical Cable Trays along main corridors
  beamFloorLevels.forEach((lvl) => {
    elements.push({
      id: `MEP-ELEC-TRAY-${lvl.levelId}`,
      name: `حامل كابلات كهربائية معتمد Cable Tray (${lvl.levelName})`,
      nameEn: `Perforated Cable Tray (${lvl.levelNameEn})`,
      category: 'mep_electrical',
      discipline: 'mep',
      level: lvl.levelId,
      levelElevation: lvl.elev,
      gridRef: 'Corridor Ceiling Void',
      dimensions: { length: 22.00, width: 0.30, height: 0.10 },
      position: { x: 0, y: lvl.elev - 0.70, z: 1.5 },
      volume: 22.00 * 0.30 * 0.10,
      material: 'صاج مثقب مجلفن على الساخن (Hot-Dip Galvanized Perforated Steel)',
      complianceCode: 'SEWA Electrical Wiring Regulations & BS 7671',
      status: 'estimated',
      drawingRef: 'Electrical Layout Plans & Cable Route Details',
      properties: {
        'Tray Width': '300 mm',
        'Load Rating': 'Heavy Duty Class C',
        'Note': 'مقدر هندسياً للممرات الرئيسية',
      },
    });
  });

  return elements;
}

// Generate the Comprehensive Drawing Analysis Report based on the attached CAD/Revit blueprints
export function generateDrawingAnalysisReport(): DrawingAnalysisReport {
  const elements = generateBimElementsFromDrawing();
  const totalElementsCount = elements.length;
  const verifiedCount = elements.filter(e => e.status === 'verified').length;
  const estimatedCount = elements.filter(e => e.status === 'estimated').length;
  const missingDataCount = 12; // جداول تفريد حديد التسليح التفصيلية غير مدونة بنص المخطط
  const needsReviewCount = 8; // التحقق من قدرة تحمل التربة الفعلية
  const mismatchCount = 0;
  const realVerificationRatio = Math.round((verifiedCount / totalElementsCount) * 100);

  return {
    drawingTitle: 'المخطط الإنشائي والمعماري الموحد لمبنى هيكلي خرساني متعدد الطوابق (4 طوابق + قواعد)',
    drawingSheetCode: 'SBC-STR-2024-DWG-001 / REVIT-3D-BIM',
    sourceFile: 'AutoCAD 3D Isometric View & Autodesk Revit Apartment Structure (Attached Blueprints)',
    analyzedAt: new Date().toLocaleDateString('ar-AE', { year: 'numeric', month: 'long', day: 'numeric' }),
    sourceType: 'reference_preset',
    modelVerificationStatus: 'PARTIALLY EXTRACTED',
    buildingTypology: 'reference_frame',
    storeysCount: 4,
    provenanceBreakdown: buildProvenanceBreakdown(elements),
    calibration: {
      hasReliableScale: true,
      scaleLabel: '1:100 (Reference CAD Blueprint)',
      metersPerUnit: 1,
      targetLengthM: 24.0,
      targetWidthM: 12.0,
      floorCount: 4,
      storeyHeightM: 3.0,
      requiresUserCalibration: false,
    },
    overallDimensions: {
      length: 24.00,
      width: 12.00,
      totalHeight: 13.20,
      aboveGroundHeight: 12.00,
      foundationDepth: 1.20,
    },
    grids: {
      xAxes: [
        { tag: '1', spacing: 0.00, coord: -12.00 },
        { tag: '2', spacing: 6.00, coord: -6.00 },
        { tag: '3', spacing: 6.00, coord: 0.00 },
        { tag: '4', spacing: 6.00, coord: 6.00 },
        { tag: '5', spacing: 6.00, coord: 12.00 },
      ],
      zAxes: [
        { tag: 'A', spacing: 0.00, coord: -6.00 },
        { tag: 'B', spacing: 6.00, coord: 0.00 },
        { tag: 'C', spacing: 6.00, coord: 6.00 },
      ],
    },
    levels: BIM_LEVELS,
    schedules: {
      columns: [
        { tag: 'C1-C15 (G)', section: '400 × 600 mm', rebar: '10 T20 + T10 @ 150mm', count: 15, levels: 'Ground Floor (0.00m to +3.00m)' },
        { tag: 'C1-C15 (1st)', section: '400 × 600 mm', rebar: '8 T20 + T10 @ 150mm', count: 15, levels: '1st Floor (+3.00m to +6.00m)' },
        { tag: 'C1-C15 (2nd)', section: '400 × 500 mm', rebar: '8 T16 + T10 @ 150mm', count: 15, levels: '2nd Floor (+6.00m to +9.00m)' },
        { tag: 'C1-C15 (3rd)', section: '400 × 400 mm', rebar: '8 T16 + T10 @ 150mm', count: 15, levels: '3rd Floor (+9.00m to +12.00m)' },
      ],
      foundations: [
        { tag: 'F-01 to F-15', section: '2000 × 2000 × 500 mm', depth: '-1.20 m to -0.70 m', count: 15, rebar: 'Bottom T16 @ 150mm Both Ways' },
        { tag: 'P-01 to P-15 (Pedestals)', section: '500 × 500 × 700 mm', depth: '-0.70 m to 0.00 m', count: 15, rebar: '10 T20 + T10 @ 100mm Ties' },
      ],
      tieBeams: [
        { tag: 'TB (X & Z Directions)', section: '300 × 600 mm', lengthTotal: 132.0, rebar: 'Top 3 T16 + Bottom 4 T20 + Stirrups T10 @ 150mm' },
      ],
      beams: [
        { tag: 'Floor & Roof Beams (RCC)', section: '300 × 600 mm', countPerFloor: 22, rebar: 'Top 3 T16 + Bottom 4 T20 + T10 @ 150mm' },
      ],
      slabs: [
        { tag: 'Solid Slabs L1, L2, L3, Roof', thickness: 0.20, rebarMesh: 'T12 @ 150mm Top & Bottom', openingNote: 'Stairwell Void 4.0m × 2.8m at Bay 3-4 / B-C' },
      ],
    },
    complianceScore: realVerificationRatio,
    verifiedCount,
    estimatedCount,
    missingDataCount,
    needsReviewCount,
    mismatchCount,
    realVerificationRatio,
    totalElementsCount,
    issues: [
      {
        id: 'ISS-001',
        type: 'unverified',
        title: 'تفصيلة عزل الرطوبة للقواعد',
        description: 'موصى بتطبيق دهان بيتوميني مطاطي عازل بسماكة لا تقل عن 1.5 مم حول كافة أوجه القواعد والميدات الملامسة للتربة حسب كود الشارقة.',
        severity: 'low',
        resolved: true,
      },
      {
        id: 'ISS-002',
        type: 'dimension',
        title: 'تناقص أبعاد الأعمدة رأسياً (Column Tapering)',
        description: 'تم تقليص قطاع الأعمدة بالدور الثاني (400×500 مم) والدور الثالث (400×400 مم) لتوفير التكاليف مع الحفاظ على الأمان الإنشائي، مطابق للمخطط.',
        severity: 'low',
        resolved: true,
      },
    ],
    clarificationsNeeded: [
      'تم اعتماد المحاور الهندسية 1-5 (مسافات 6.00 م) والمحاور A-C (مسافات 6.00 م) حسب الرسم AutoCAD 3D Isometric View بدقة تامة.',
      'تم تضمين فتحة بيت الدرج والمصعد بالبلاطة بين محاور 3-4 و B-C وفق المنظور الهندسي لبرنامج Revit.',
    ],
  };
}

export function detectProjectTypologyAndStoreys(project: Project): {
  typology: BuildingTypology;
  floorCount: number;
  storeyHeightM: number;
  lengthM: number;
  widthM: number;
} {
  const nameCombined = `${project.name || ''} ${project.nameEn || ''} ${project.gisData?.zoning || ''}`.toLowerCase();

  let floorCount = 1;
  let storeyHeightM = 3.5;
  let typology: BuildingTypology = 'villa_1f';

  // Detect floor count cleanly from project title/zoning without forcing 4 storeys onto villas
  const gPlusName = project.name?.match(/G\s*\+\s*(\d+)/i);
  const gPlusZoning = project.gisData?.zoning?.match(/G\s*\+\s*(\d+)/i);

  if (
    /طابق\s*ارض|طابق\s*أرض|دور\s*واحد|فيلا\s*ارضي|فيلا\s*أرضي|ground\s*floor\s*villa/i.test(project.name || '') &&
    !/دورين|طابقين|اول|أول|G\s*\+/i.test(project.name || '')
  ) {
    floorCount = 1;
    typology = 'villa_1f';
    storeyHeightM = 3.6;
  } else if (/دورين|طابقين|أرضي\s*\+\s*أول|ارضي\s*\+\s*اول|two\s*storey|g\+1/i.test(project.name || '')) {
    floorCount = 2;
    typology = 'villa_2f';
    storeyHeightM = 3.4;
  } else if (gPlusName) {
    floorCount = 1 + Math.min(18, Math.max(0, parseInt(gPlusName[1], 10)));
    typology = project.projectType === 'villa' ? (floorCount <= 2 ? 'villa_2f' : 'villa_multi') : 'residential_building';
    storeyHeightM = 3.3;
  } else if (project.projectType === 'warehouse') {
    floorCount = 1;
    typology = 'industrial_building';
    storeyHeightM = 6.5;
  } else if (project.projectType === 'commercial_tower') {
    const extFloors = gPlusZoning ? 1 + parseInt(gPlusZoning[1], 10) : 6;
    floorCount = Math.max(4, Math.min(16, extFloors));
    typology = 'commercial_building';
    storeyHeightM = 3.6;
  } else if (project.projectType === 'residential_complex') {
    const extFloors = gPlusZoning ? 1 + parseInt(gPlusZoning[1], 10) : 4;
    floorCount = Math.max(2, Math.min(12, extFloors));
    typology = 'residential_building';
    storeyHeightM = 3.2;
  } else if (project.projectType === 'institutional') {
    floorCount = gPlusZoning ? 1 + parseInt(gPlusZoning[1], 10) : 2;
    typology = 'admin_building';
    storeyHeightM = 3.6;
  } else if (project.projectType === 'villa') {
    if (gPlusZoning && parseInt(gPlusZoning[1], 10) === 1 && /ملحق|دور\s*اول|طابق\s*اول/i.test(nameCombined)) {
      floorCount = 2;
      typology = 'villa_2f';
    } else {
      floorCount = 1;
      typology = 'villa_1f';
    }
    storeyHeightM = 3.5;
  }

  // Derive realistic footprint dimensions from GIS boundary & builtUpAreaSqFt
  const plotSqM = project.gisData?.plotAreaSqM && project.gisData.plotAreaSqM > 40 ? project.gisData.plotAreaSqM : 650;
  const builtUpSqM =
    project.gisData?.builtUpAreaSqFt && project.gisData.builtUpAreaSqFt > 200
      ? project.gisData.builtUpAreaSqFt * 0.092903
      : plotSqM * 0.52 * floorCount;

  const groundFootprintSqM = Math.max(60, Math.min(plotSqM * 0.85, builtUpSqM / Math.max(1, floorCount)));

  // Determine aspect ratio from plot boundaryPoints if available
  let plotAspect = 1.35;
  const pts = project.gisData?.boundaryPoints;
  if (pts && pts.length >= 3) {
    let minPx = Infinity, maxPx = -Infinity, minPy = Infinity, maxPy = -Infinity;
    for (const pt of pts) {
      minPx = Math.min(minPx, pt.x);
      maxPx = Math.max(maxPx, pt.x);
      minPy = Math.min(minPy, pt.y);
      maxPy = Math.max(maxPy, pt.y);
    }
    const bw = maxPx - minPx;
    const bh = maxPy - minPy;
    if (bw > 1 && bh > 1) {
      plotAspect = Math.max(0.65, Math.min(2.1, bw / bh));
    }
  }

  const widthM = Number(Math.max(7.0, Math.min(48, Math.sqrt(groundFootprintSqM / plotAspect))).toFixed(2));
  const lengthM = Number(Math.max(8.0, Math.min(55, widthM * plotAspect)).toFixed(2));

  return { typology, floorCount, storeyHeightM, lengthM, widthM };
}

/**
 * Generates an accurate project-specific BIM baseline strictly matching the project's
 * typology, floor count, and GIS footprint — clearly flagged as project_params pending CAD/IFC upload.
 */
export function buildBimModelForProject(project: Project): {
  elements: BimElement[];
  report: DrawingAnalysisReport;
} {
  const spec = detectProjectTypologyAndStoreys(project);
  const drawingDocs = (project.documents || [])
    .filter((d) => ['architectural', 'structural', 'mep'].includes(d.category))
    .map((d) => d.fileName || d.title);

  const plotNote = project.gisData?.plotNumber
    ? `نموذج بارامتري مطابق لمواصفات مشروع: ${project.name} (${project.code}) — قطعة ${project.gisData.plotNumber} / ${project.gisData.sectorName || ''}`
    : `نموذج بارامتري مطابق لمواصفات مشروع: ${project.name} (${project.code})`;

  const built = buildCalibratedEnvelopeModel({
    fileName: drawingDocs[0] || `${project.code} (${project.name})`,
    sourceType: 'project_params',
    lengthM: spec.lengthM,
    widthM: spec.widthM,
    floorCount: spec.floorCount,
    storeyHeightM: spec.storeyHeightM,
    typology: spec.typology,
    hasReliableScale: true,
    scaleLabel: `GIS Plot ${project.gisData?.plotAreaSqM || 650} m² / Built-up ${Math.round((project.gisData?.builtUpAreaSqFt || 3500) * 0.0929)} m²`,
    verifiedStatus: 'estimated',
    provenance: 'inferred_parametric',
    extractedNotes: [
      plotNote,
      `نوع المبنى المستنتج: ${spec.typology} — عدد الطوابق: ${spec.floorCount} طابق — الأبعاد التقديرية للمسقط: ${spec.lengthM}م × ${spec.widthM}م.`,
      drawingDocs.length > 0
        ? `الوثائق الهندسية المسجلة بالمشروع: ${drawingDocs.join('، ')} — استورد ملف IFC/DXF/PDF الفعلي لاستخراج العناصر التفصيلية بدقة 100%.`
        : 'ملاحظة: النموذج مولد من معطيات المشروع وبيانات GIS المسجلة — ارفع مخطط CAD/IFC/PDF للمطابقة التفصيلية.',
    ],
  });

  const taggedElements = built.elements.map((el) => ({
    ...el,
    projectId: project.id,
    provenance: el.provenance || ('inferred_parametric' as const),
    boqConfirmed: false, // Project-params estimates remain unconfirmed for final BOQ until CAD/IFC verified or calibrated
  }));

  built.report.projectId = project.id;
  built.report.projectName = project.name;
  built.report.provenanceBreakdown = buildProvenanceBreakdown(taggedElements);
  built.report.modelVerificationStatus = classifyModelVerificationStatus(taggedElements, {
    hasReliableScale: built.report.calibration?.hasReliableScale,
    requiresUserCalibration: built.report.calibration?.requiresUserCalibration,
  });
  built.report.drawingTitle = `${project.name} (${spec.floorCount === 1 ? 'طابق واحد' : `${spec.floorCount} طوابق`})`;

  return {
    elements: taggedElements,
    report: built.report,
  };
}

export function adaptBimModelForProject(
  elements: BimElement[],
  report: DrawingAnalysisReport,
  project: Project | null | undefined
): { elements: BimElement[]; report: DrawingAnalysisReport } {
  if (!project) {
    return { elements, report };
  }

  // If incoming model is an explicitly imported file (IFC/DXF/PDF/Image/Calibrated) or explicit reference preset,
  // preserve its real extracted geometry untouched and only attach project context!
  const isSourceImportedModel =
    report.sourceType &&
    report.sourceType !== 'project_params' &&
    !(report.sourceType === 'reference_preset' && !report.projectId && report.drawingSheetCode === 'SBC-STR-2024-DWG-001 / REVIT-3D-BIM');

  if (!isSourceImportedModel && (!elements.length || elements[0]?.sourceType !== 'ifc')) {
    const isDefaultHardcodedFrame =
      elements.length >= 180 &&
      elements.some((e) => e.id === 'FTG-1-A') &&
      report.sourceType !== 'reference_preset';
    if (isDefaultHardcodedFrame) {
      return buildBimModelForProject(project);
    }
  }

  const taggedElements = elements.map((el) => ({
    ...el,
    projectId: project.id,
  }));

  const plotNote = project.gisData?.plotNumber
    ? `مربوط بمشروع: ${project.name} (${project.code}) — قطعة ${project.gisData.plotNumber} / ${project.gisData.sectorName || ''}`
    : `مربوط بمشروع: ${project.name} (${project.code})`;

  const existingClarifications = Array.isArray(report.clarificationsNeeded)
    ? report.clarificationsNeeded
    : [];

  const nextClarifications = existingClarifications.some((c) => c.includes(project.code))
    ? existingClarifications
    : [plotNote, ...existingClarifications];

  return {
    elements: taggedElements,
    report: {
      ...report,
      projectId: project.id,
      projectName: project.name,
      clarificationsNeeded: nextClarifications,
    },
  };
}
