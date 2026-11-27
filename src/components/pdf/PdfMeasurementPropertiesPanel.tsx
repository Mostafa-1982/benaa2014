import React, { useState } from 'react';
import {
  PdfMeasurementItem,
  PdfTakeoffCategory,
  PdfScaleCalibration,
  TakeoffUnit,
} from './types';
import { TAKEOFF_CATEGORIES_MAP } from './categories';
import {
  Sliders,
  Ruler,
  Trash2,
  Copy,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  computeTakeoffQuantity,
  calculatePolygonArea,
  calculatePolylineLength,
  calculateVolume,
} from './pdfMeasurementMath';

interface PdfMeasurementPropertiesPanelProps {
  selectedMeasurement: PdfMeasurementItem | null;
  onUpdateMeasurement: (id: string, updates: Partial<PdfMeasurementItem>) => void;
  onDeleteMeasurement: (id: string) => void;
  onDuplicateMeasurement: (item: PdfMeasurementItem) => void;
  onClearDemoMeasurements?: () => void;
  onApproveAllDemoMeasurements?: () => void;
  allMeasurements: PdfMeasurementItem[];
  currentPage: number;
  onSelectMeasurement: (id: string | null) => void;
  calibration: PdfScaleCalibration;
  isOpen: boolean;
  onToggle: () => void;
}

export const PdfMeasurementPropertiesPanel: React.FC<PdfMeasurementPropertiesPanelProps> = ({
  selectedMeasurement,
  onUpdateMeasurement,
  onDeleteMeasurement,
  onDuplicateMeasurement,
  onClearDemoMeasurements,
  onApproveAllDemoMeasurements,
  allMeasurements,
  currentPage,
  onSelectMeasurement,
  calibration,
  isOpen,
  onToggle,
}) => {
  const [activeTab, setActiveTab] = useState<'properties' | 'list'>('properties');

  if (!isOpen) return null;

  const currentCategory = selectedMeasurement
    ? TAKEOFF_CATEGORIES_MAP[selectedMeasurement.category] || TAKEOFF_CATEGORIES_MAP.concrete
    : null;

  const ppm = calibration.pointsPerMeter > 0 ? calibration.pointsPerMeter : 28.3465;

  const handleHeightChange = (newHeight: number) => {
    if (!selectedMeasurement) return;
    const { quantity, unit, perimeterMeters } = computeTakeoffQuantity(
      selectedMeasurement.toolType,
      selectedMeasurement.pdfPoints,
      ppm,
      newHeight
    );
    onUpdateMeasurement(selectedMeasurement.id, {
      heightOrThickness: newHeight,
      quantity,
      unit,
      perimeterMeters,
    });
  };

  const handleUnitChange = (newUnit: TakeoffUnit) => {
    if (!selectedMeasurement) return;
    const pts = selectedMeasurement.pdfPoints;

    let computedQty = selectedMeasurement.quantity;
    if (newUnit === 'm') {
      computedQty = calculatePolylineLength(pts, ppm);
    } else if (newUnit === 'm2') {
      computedQty = calculatePolygonArea(pts, ppm);
    } else if (newUnit === 'm3') {
      const area = calculatePolygonArea(pts, ppm);
      const h = selectedMeasurement.heightOrThickness || 0.2;
      computedQty = calculateVolume(area, h);
    } else if (newUnit === 'units') {
      computedQty = pts.length;
    }

    onUpdateMeasurement(selectedMeasurement.id, {
      unit: newUnit,
      quantity: computedQty,
    });
  };

  const handleCategoryChange = (newCat: PdfTakeoffCategory) => {
    if (!selectedMeasurement) return;
    const catDef = TAKEOFF_CATEGORIES_MAP[newCat];
    onUpdateMeasurement(selectedMeasurement.id, {
      category: newCat,
      color: catDef?.color || selectedMeasurement.color,
    });
  };

  const pageMeasurements = allMeasurements.filter((m) => m.pageNumber === currentPage);
  const demoMeasurementsCount = allMeasurements.filter((m) => m.isDemo).length;

  return (
    <aside className="w-80 bg-white dark:bg-[#111A2E] border-s border-slate-200 dark:border-[#223049] flex flex-col h-full select-none text-slate-800 dark:text-slate-200 shrink-0">
      {/* Header */}
      <div className="h-11 px-3.5 border-b border-slate-200 dark:border-[#223049] flex items-center justify-between bg-slate-50 dark:bg-[#0E1729]">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">خصائص الحصر والكميات</span>
        </div>
        <button
          onClick={onToggle}
          className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 rounded-md hover:bg-slate-200/70 dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
          title="إخفاء لوحة الخصائص"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center p-1.5 border-b border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729] gap-1">
        <button
          onClick={() => setActiveTab('properties')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'properties'
              ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white border border-slate-200 dark:border-[#2B3B58] shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          عنصر محدد
        </button>
        <button
          onClick={() => setActiveTab('list')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'list'
              ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white border border-slate-200 dark:border-[#2B3B58] shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          قائمة الحصر ({pageMeasurements.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 custom-scrollbar text-xs">
        {activeTab === 'properties' && (
          <>
            {selectedMeasurement ? (
              <div className="space-y-3.5">
                {selectedMeasurement.isDemo && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 text-amber-900 dark:text-amber-200">
                    <div className="flex items-center gap-1.5 font-bold text-xs mb-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>بند حصر تجريبي (Sample Demo)</span>
                    </div>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mb-2 leading-relaxed">
                      هذا البند استرشادي ومستبعد من إجماليات التكلفة حتى يتم اعتماده رسمياً.
                    </p>
                    <button
                      onClick={() => onUpdateMeasurement(selectedMeasurement.id, { isDemo: false })}
                      className="w-full h-8 px-2 bg-[#B48A3E] hover:bg-[#9C742E] text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>اعتماد كبند حصر رسمي</span>
                    </button>
                  </div>
                )}

                {/* Quantity KPI Card */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    الكمية الصافية المحسوبة:
                  </span>
                  <div className="flex items-baseline justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight tabular-nums">
                        {selectedMeasurement.quantity}
                      </span>
                      <span className="text-xs font-bold text-[#9C742E] dark:text-[#C9A24D] font-mono">
                        {selectedMeasurement.unit}
                      </span>
                    </div>

                    {currentCategory?.compatibleUnits && currentCategory.compatibleUnits.length > 1 && (
                      <select
                        value={selectedMeasurement.unit}
                        onChange={(e) => handleUnitChange(e.target.value as TakeoffUnit)}
                        className="h-7 bg-white dark:bg-[#111A2E] text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-xs font-mono font-semibold cursor-pointer"
                        title="تغيير وحدة القياس الهندسية"
                      >
                        {currentCategory.compatibleUnits.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {selectedMeasurement.perimeterMeters && selectedMeasurement.perimeterMeters > 0 && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono mt-1 pt-1.5 border-t border-slate-200 dark:border-[#223049] flex items-center justify-between">
                      <span>المحيط الإجمالي:</span>
                      <span className="font-semibold text-[#9C742E] dark:text-[#C9A24D] tabular-nums">
                        {selectedMeasurement.perimeterMeters} م
                      </span>
                    </div>
                  )}

                  {selectedMeasurement.unitPrice && selectedMeasurement.unitPrice > 0 && (
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono mt-1 pt-1.5 border-t border-slate-200 dark:border-[#223049] flex items-center justify-between">
                      <span>إجمالي التكلفة:</span>
                      <span className="font-bold tabular-nums">
                        {(selectedMeasurement.quantity * selectedMeasurement.unitPrice).toLocaleString()} AED
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    اسم البند المقاس
                  </label>
                  <input
                    type="text"
                    value={selectedMeasurement.name}
                    onChange={(e) => onUpdateMeasurement(selectedMeasurement.id, { name: e.target.value })}
                    className="w-full h-8 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    فئة الأعمال الإنشائية
                  </label>
                  <div className="flex items-center gap-2 bg-slate-50 dark:bg-[#0E1729] px-2.5 h-8 rounded-lg border border-slate-300 dark:border-[#2B3B58]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: selectedMeasurement.color }}
                    />
                    <select
                      value={selectedMeasurement.category}
                      onChange={(e) => handleCategoryChange(e.target.value as PdfTakeoffCategory)}
                      className="w-full bg-transparent text-slate-900 dark:text-slate-100 font-medium text-xs focus:outline-none cursor-pointer"
                    >
                      {Object.values(TAKEOFF_CATEGORIES_MAP).map((c) => (
                        <option key={c.id} value={c.id} className="bg-white dark:bg-[#111A2E] text-slate-900 dark:text-white">
                          {c.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    سعر الوحدة التقديري (مواد + مصنعيات)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={selectedMeasurement.unitPrice || ''}
                      onChange={(e) =>
                        onUpdateMeasurement(selectedMeasurement.id, { unitPrice: parseFloat(e.target.value) || 0 })
                      }
                      placeholder="0.00"
                      className="w-full h-8 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 focus:outline-none focus:border-[#B48A3E]"
                    />
                    <span className="text-slate-500 font-mono text-[11px] font-semibold">AED</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    الارتفاع / السماكة (لحساب الأحجام والجدران)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.05"
                      min="0.01"
                      max="50"
                      value={selectedMeasurement.heightOrThickness || 0.2}
                      onChange={(e) => handleHeightChange(parseFloat(e.target.value) || 0.2)}
                      className="w-full h-8 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E]"
                    />
                    <span className="text-slate-500 font-mono text-[11px]">متر</span>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-50 dark:bg-[#0E1729] rounded-lg border border-slate-200 dark:border-[#223049] space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300 font-mono tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">نوع الأداة:</span>
                    <span className="font-semibold text-[#9C742E] dark:text-[#C9A24D] uppercase">
                      {selectedMeasurement.toolType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">رقم الصفحة:</span>
                    <span>صفحة #{selectedMeasurement.pageNumber}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">عدد النقاط:</span>
                    <span>{selectedMeasurement.pdfPoints.length} نقطة</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">مقياس الصفحة:</span>
                    <span>{calibration.presetRatio || '1:100'} ({ppm.toFixed(1)} pt/m)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    ملاحظات هندسية
                  </label>
                  <textarea
                    rows={2}
                    value={selectedMeasurement.notes || ''}
                    onChange={(e) => onUpdateMeasurement(selectedMeasurement.id, { notes: e.target.value })}
                    placeholder="أضف مواصفة البند أو الكود الهندسي..."
                    className="w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg p-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#B48A3E]"
                  />
                </div>

                <div className="pt-2 flex items-center gap-2 border-t border-slate-200 dark:border-[#223049]">
                  <button
                    onClick={() => onDuplicateMeasurement(selectedMeasurement)}
                    className="flex-1 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1B263B] dark:hover:bg-[#24324A] text-slate-800 dark:text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition-colors border border-slate-200 dark:border-[#2B3B58] text-xs cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>تكرار</span>
                  </button>
                  <button
                    onClick={() => onDeleteMeasurement(selectedMeasurement.id)}
                    className="h-8 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 font-semibold flex items-center justify-center gap-1.5 transition-colors border border-rose-200 dark:border-rose-800/80 text-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                <Ruler className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="font-semibold text-slate-700 dark:text-slate-300 text-xs">لا يوجد عنصر قياس محدد</p>
                <p className="text-[11px] mt-1 leading-relaxed">
                  انقر على أي قياس في المخطط أو اختر أداة من شريط القياس للبدء
                </p>
              </div>
            )}
          </>
        )}

        {activeTab === 'list' && (
          <div className="space-y-2">
            {demoMeasurementsCount > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 text-amber-900 dark:text-amber-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-[11px]">يوجد {demoMeasurementsCount} عنصر تجريبي</span>
                  {onClearDemoMeasurements && (
                    <button
                      onClick={onClearDemoMeasurements}
                      className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold underline cursor-pointer"
                    >
                      حذف الكل
                    </button>
                  )}
                </div>
                {onApproveAllDemoMeasurements && (
                  <button
                    onClick={onApproveAllDemoMeasurements}
                    className="w-full h-7 px-2 bg-[#B48A3E] hover:bg-[#9C742E] text-white font-semibold rounded text-[11px] transition-colors cursor-pointer"
                  >
                    اعتماد جميع العناصر كحصر رسمي
                  </button>
                )}
              </div>
            )}

            {pageMeasurements.length > 0 ? (
              pageMeasurements.map((m) => {
                const isSelected = selectedMeasurement?.id === m.id;
                return (
                  <div
                    key={m.id}
                    onClick={() => onSelectMeasurement(m.id)}
                    className={`p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-[#1B263B] border-[#B48A3E] dark:border-[#C9A24D]'
                        : 'bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#162033] border-slate-200 dark:border-[#223049]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1 gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: m.color }}
                        />
                        <span className="font-semibold text-slate-900 dark:text-white truncate text-xs">{m.name}</span>
                        {m.isDemo && (
                          <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold shrink-0">
                            (تجريبي)
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-[#9C742E] dark:text-[#C9A24D] text-xs tabular-nums shrink-0">
                        {m.quantity} {m.unit}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{TAKEOFF_CATEGORIES_MAP[m.category]?.nameAr || m.category}</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateMeasurement(m);
                          }}
                          className="p-1 hover:text-[#B48A3E] rounded transition-colors cursor-pointer"
                          title="تكرار"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMeasurement(m.id);
                          }}
                          className="p-1 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center py-8 text-slate-500 dark:text-slate-400 text-xs">
                لا توجد قياسات مسجلة في الصفحة #{currentPage}
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
