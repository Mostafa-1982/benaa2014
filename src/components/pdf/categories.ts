export type PdfTakeoffCategory =
  | 'excavation'
  | 'concrete'
  | 'reinforcement'
  | 'blockwork'
  | 'plastering'
  | 'waterproofing'
  | 'flooring'
  | 'tiling'
  | 'painting'
  | 'ceiling'
  | 'doors'
  | 'windows'
  | 'electrical'
  | 'plumbing'
  | 'hvac';

export interface CategoryDefinition {
  id: PdfTakeoffCategory;
  nameAr: string;
  nameEn: string;
  color: string;
  defaultUnit: 'm' | 'm2' | 'm3' | 'units';
  compatibleUnits: ('m' | 'm2' | 'm3' | 'units')[];
  defaultHeight?: number; // meters
}

export const TAKEOFF_CATEGORIES_MAP: Record<string, CategoryDefinition> = {
  excavation: {
    id: 'excavation',
    nameAr: 'الحفر والردم (Earthworks)',
    nameEn: 'Excavation & Earthworks',
    color: '#d97706', // Amber-600
    defaultUnit: 'm3',
    compatibleUnits: ['m3', 'm2', 'm'],
    defaultHeight: 1.5,
  },
  concrete: {
    id: 'concrete',
    nameAr: 'الخرسانات (Concrete)',
    nameEn: 'Concrete Works',
    color: '#0284c7', // Sky-600
    defaultUnit: 'm3',
    compatibleUnits: ['m3', 'm2', 'm', 'units'],
    defaultHeight: 0.20,
  },
  reinforcement: {
    id: 'reinforcement',
    nameAr: 'حديد التسليح (Rebar)',
    nameEn: 'Reinforcement Steel',
    color: '#475569', // Slate-600
    defaultUnit: 'm',
    compatibleUnits: ['m', 'units'],
  },
  blockwork: {
    id: 'blockwork',
    nameAr: 'أعمال الطابوق والمباني (Masonry)',
    nameEn: 'Blockwork & Masonry',
    color: '#ea580c', // Orange-600
    defaultUnit: 'm2',
    compatibleUnits: ['m2', 'm3', 'm', 'units'],
    defaultHeight: 3.0,
  },
  plastering: {
    id: 'plastering',
    nameAr: 'اللياسة والمساح (Plastering)',
    nameEn: 'Plastering Works',
    color: '#ca8a04', // Yellow-600
    defaultUnit: 'm2',
    compatibleUnits: ['m2', 'm'],
  },
  waterproofing: {
    id: 'waterproofing',
    nameAr: 'العزل المائي والحراري (Insulation)',
    nameEn: 'Waterproofing & Insulation',
    color: '#2563eb', // Blue-600
    defaultUnit: 'm2',
    compatibleUnits: ['m2', 'm'],
  },
  flooring: {
    id: 'flooring',
    nameAr: 'الأرضيات الخرسانية (Flooring)',
    nameEn: 'Flooring Works',
    color: '#059669', // Emerald-600
    defaultUnit: 'm2',
    compatibleUnits: ['m2', 'm'],
  },
  tiling: {
    id: 'tiling',
    nameAr: 'تركيب البلاط والرخام (Tiling)',
    nameEn: 'Tiling & Marble',
    color: '#0d9488', // Teal-600
    defaultUnit: 'm2',
    compatibleUnits: ['m2', 'm'],
  },
  painting: {
    id: 'painting',
    nameAr: 'الدهانات والطلاء (Painting)',
    nameEn: 'Painting Works',
    color: '#8b5cf6', // Violet-500
    defaultUnit: 'm2',
    compatibleUnits: ['m2', 'm'],
  },
  ceiling: {
    id: 'ceiling',
    nameAr: 'الأسقف المستعارة (Ceilings)',
    nameEn: 'Suspended Ceilings',
    color: '#6366f1', // Indigo-500
    defaultUnit: 'm2',
    compatibleUnits: ['m2', 'm'],
  },
  doors: {
    id: 'doors',
    nameAr: 'الأبواب والمداخل (Doors)',
    nameEn: 'Doors & Entrances',
    color: '#b45309', // Amber-700
    defaultUnit: 'units',
    compatibleUnits: ['units', 'm', 'm2'],
  },
  windows: {
    id: 'windows',
    nameAr: 'النوافذ والواجهات (Windows)',
    nameEn: 'Windows & Glazing',
    color: '#06b6d4', // Cyan-500
    defaultUnit: 'units',
    compatibleUnits: ['units', 'm', 'm2'],
  },
  electrical: {
    id: 'electrical',
    nameAr: 'الأعمال الكهربائية (Electrical)',
    nameEn: 'Electrical Works',
    color: '#eab308', // Yellow-500
    defaultUnit: 'units',
    compatibleUnits: ['units', 'm'],
  },
  plumbing: {
    id: 'plumbing',
    nameAr: 'أعمال السباكة والصرف (Plumbing)',
    nameEn: 'Plumbing Works',
    color: '#0891b2', // Cyan-600
    defaultUnit: 'm',
    compatibleUnits: ['m', 'units'],
  },
  hvac: {
    id: 'hvac',
    nameAr: 'التكييف والتهوية (HVAC)',
    nameEn: 'HVAC & Ductwork',
    color: '#10b981', // Emerald-500
    defaultUnit: 'm',
    compatibleUnits: ['m', 'units'],
  },
};
