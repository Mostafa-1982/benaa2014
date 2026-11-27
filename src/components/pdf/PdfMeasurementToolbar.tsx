import React from 'react';
import {
  MousePointer,
  Ruler,
  Maximize2,
  Box,
  Hash,
  Activity,
  Square,
  Undo2,
  Redo2,
  Trash2,
  Copy,
  XCircle,
  Layers,
  Scale,
} from 'lucide-react';
import {
  PdfMeasurementTool,
  PdfTakeoffCategory,
  PdfScaleCalibration,
} from './types';
import { TAKEOFF_CATEGORIES_MAP } from './categories';

interface PdfMeasurementToolbarProps {
  activeTool: PdfMeasurementTool;
  onSelectTool: (tool: PdfMeasurementTool) => void;
  activeCategory: PdfTakeoffCategory;
  onSelectCategory: (cat: PdfTakeoffCategory) => void;
  calibration: PdfScaleCalibration;
  onStartCalibration: () => void;
  onOpenScaleModal: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  hasSelection: boolean;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onClearSelection: () => void;
  heightOrThickness: number;
  onChangeHeightOrThickness: (val: number) => void;
  totalMeasurementsCount: number;
}

export const PdfMeasurementToolbar: React.FC<PdfMeasurementToolbarProps> = ({
  activeTool,
  onSelectTool,
  activeCategory,
  onSelectCategory,
  calibration,
  onOpenScaleModal,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  hasSelection,
  onDeleteSelected,
  onDuplicateSelected,
  onClearSelection,
  heightOrThickness,
  onChangeHeightOrThickness,
}) => {
  const currentCategory = TAKEOFF_CATEGORIES_MAP[activeCategory] || TAKEOFF_CATEGORIES_MAP.concrete;

  const tools: {
    id: PdfMeasurementTool;
    labelAr: string;
    labelEn: string;
    icon: React.FC<{ className?: string }>;
    unitBadge?: string;
  }[] = [
    { id: 'select', labelAr: 'تحديد', labelEn: 'Select', icon: MousePointer },
    { id: 'calibrate', labelAr: 'معايرة بالمخطط', labelEn: 'Calibrate', icon: Scale, unitBadge: 'مقياس' },
    { id: 'linear', labelAr: 'طول مباشر', labelEn: 'Linear', icon: Ruler, unitBadge: 'م' },
    { id: 'polyline', labelAr: 'خط متعدد', labelEn: 'Polyline', icon: Activity, unitBadge: 'م' },
    { id: 'area', labelAr: 'مساحة مضلع', labelEn: 'Area', icon: Maximize2, unitBadge: 'م²' },
    { id: 'polygon', labelAr: 'مضلع حر', labelEn: 'Polygon', icon: Layers, unitBadge: 'م²' },
    { id: 'rectangle', labelAr: 'مستطيل', labelEn: 'Rectangle', icon: Square, unitBadge: 'م²' },
    { id: 'perimeter', labelAr: 'محيط', labelEn: 'Perimeter', icon: Activity, unitBadge: 'م' },
    { id: 'volume', labelAr: 'حجم مكعب', labelEn: 'Volume', icon: Box, unitBadge: 'م³' },
    { id: 'count', labelAr: 'حصر بالعدد', labelEn: 'Count', icon: Hash, unitBadge: 'عدد' },
  ];

  return (
    <div className="w-full bg-slate-50 dark:bg-[#0E1729] border-b border-slate-200 dark:border-[#223049] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-slate-800 dark:text-slate-200 select-none">
      {/* 1. Measurement Tools */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hidden lg:inline">
          أدوات القياس:
        </span>

        <div className="flex items-center p-0.5 rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] gap-0.5 flex-wrap">
          {tools.map((t) => {
            const Icon = t.icon;
            const isActive = activeTool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTool(t.id)}
                className={`h-7 px-2 rounded-md text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0B1220] text-white dark:bg-[#C9A24D] dark:text-[#0B1220] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1B263B]'
                }`}
                title={`${t.labelAr} (${t.labelEn})`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.labelAr}</span>
                {t.unitBadge && (
                  <span
                    className={`text-[10px] px-1 rounded font-mono tabular-nums ${
                      isActive ? 'opacity-80' : 'text-slate-400'
                    }`}
                  >
                    {t.unitBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Category, Height & Scale */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 bg-white dark:bg-[#111A2E] px-2.5 h-8 rounded-lg border border-slate-300 dark:border-[#2B3B58]">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: currentCategory.color }}
          />
          <select
            value={activeCategory}
            onChange={(e) => onSelectCategory(e.target.value as PdfTakeoffCategory)}
            className="bg-transparent text-slate-900 dark:text-slate-100 font-semibold text-xs focus:outline-none cursor-pointer"
          >
            {Object.values(TAKEOFF_CATEGORIES_MAP).map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-white dark:bg-[#111A2E] text-slate-900 dark:text-white">
                {cat.nameAr}
              </option>
            ))}
          </select>
        </div>

        {(activeTool === 'volume' || currentCategory.defaultHeight) && (
          <div className="flex items-center gap-1.5 bg-white dark:bg-[#111A2E] px-2.5 h-8 rounded-lg border border-slate-300 dark:border-[#2B3B58] text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">الارتفاع:</span>
            <input
              type="number"
              step="0.05"
              min="0.05"
              max="50"
              value={heightOrThickness}
              onChange={(e) => onChangeHeightOrThickness(parseFloat(e.target.value) || 0.2)}
              className="w-12 h-6 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded px-1 text-center text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E]"
            />
            <span className="text-slate-500 font-mono text-[11px]">م</span>
          </div>
        )}

        <button
          onClick={onOpenScaleModal}
          className="flex items-center gap-1.5 bg-white dark:bg-[#111A2E] hover:bg-slate-100 dark:hover:bg-[#1B263B] px-2.5 h-8 rounded-lg border border-slate-300 dark:border-[#2B3B58] text-xs text-[#9C742E] dark:text-[#C9A24D] font-semibold transition-colors cursor-pointer"
          title="معايرة مقياس الرسم الهندسي (1:100 أو مسافة معلومة)"
        >
          <Scale className="w-3.5 h-3.5 shrink-0" />
          <span className="font-mono font-bold tabular-nums">{calibration.presetRatio || '1:100'}</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            ({calibration.pointsPerMeter.toFixed(1)} pt/m)
          </span>
        </button>
      </div>

      {/* 3. Undo, Redo, Duplicate, Delete */}
      <div className="flex items-center gap-0.5 bg-white dark:bg-[#111A2E] p-0.5 rounded-lg border border-slate-200 dark:border-[#223049]">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#1B263B] disabled:opacity-30 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          title="تراجع (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#1B263B] disabled:opacity-30 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          title="إعادة (Ctrl+Y)"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-slate-200 dark:bg-[#223049] mx-0.5" />

        <button
          onClick={onDuplicateSelected}
          disabled={!hasSelection}
          className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#1B263B] disabled:opacity-30 text-[#9C742E] dark:text-[#C9A24D] transition-colors cursor-pointer"
          title="تكرار العنصر المحدد (Duplicate)"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onDeleteSelected}
          disabled={!hasSelection}
          className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/60 disabled:opacity-30 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
          title="حذف العنصر المحدد (Delete)"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        {hasSelection && (
          <button
            onClick={onClearSelection}
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
            title="إلغاء التحديد (Esc)"
          >
            <XCircle className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
