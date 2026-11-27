import React from 'react';
import {
  TakeoffMeasurement,
  TakeoffCategory,
  DrawingSheet,
} from '../../types/takeoff';
import { BimElement } from '../bim/types';
import { TAKEOFF_CATEGORIES } from '../../data/takeoffSampleData';
import {
  Sliders,
  Ruler,
  Trash2,
  Copy,
  DollarSign,
  PieChart,
  Info,
  Box,
  Link2,
} from 'lucide-react';

interface TakeoffRightSidebarProps {
  selectedMeasurement: TakeoffMeasurement | null;
  onUpdateMeasurement: (id: string, updates: Partial<TakeoffMeasurement>) => void;
  onDeleteMeasurement: (id: string) => void;
  onDuplicateMeasurement: (measurement: TakeoffMeasurement) => void;
  sheet?: DrawingSheet;
  onUpdateSheetScale: (sheetId: string, pixelsPerMeter: number, knownDistance: number, preset?: string) => void;
  onStartCalibration: () => void;
  allMeasurements: TakeoffMeasurement[];
  bimElements?: BimElement[];
}

export const TakeoffRightSidebar: React.FC<TakeoffRightSidebarProps> = ({
  selectedMeasurement,
  onUpdateMeasurement,
  onDeleteMeasurement,
  onDuplicateMeasurement,
  sheet,
  onUpdateSheetScale,
  onStartCalibration,
  allMeasurements,
  bimElements = [],
}) => {
  const totalCost = allMeasurements.reduce((acc, m) => acc + (m.isDeduction ? -m.totalCost : m.totalCost), 0);
  const totalMaterial = allMeasurements.reduce(
    (acc, m) => acc + (m.isDeduction ? -m.quantity * m.materialRate : m.quantity * m.materialRate),
    0
  );
  const totalLabor = allMeasurements.reduce(
    (acc, m) => acc + (m.isDeduction ? -m.quantity * m.laborRate : m.quantity * m.laborRate),
    0
  );

  return (
    <div className="w-76 xl:w-80 h-full bg-white dark:bg-[#111A2E] border-s border-slate-200 dark:border-[#223049] flex flex-col select-none text-slate-800 dark:text-slate-200 shrink-0">
      {/* Header */}
      <div className="h-11 px-3.5 border-b border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
          <h3 className="font-bold text-xs text-slate-900 dark:text-slate-100">خصائص القياس والتكلفة</h3>
        </div>
        <span className="text-[11px] font-mono text-slate-400">Inspector</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 custom-scrollbar">
        {selectedMeasurement ? (
          <div className="space-y-3">
            {/* Title & Category */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-2.5">
              <div className="flex items-center justify-between">
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                  style={{ backgroundColor: selectedMeasurement.color }}
                >
                  {TAKEOFF_CATEGORIES[selectedMeasurement.category]?.nameAr || selectedMeasurement.category}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onDuplicateMeasurement(selectedMeasurement)}
                    className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
                    title="تكرار القياس"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteMeasurement(selectedMeasurement.id)}
                    className="p-1.5 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                    title="حذف القياس"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  اسم البند / العنصر:
                </label>
                <input
                  type="text"
                  value={selectedMeasurement.name}
                  onChange={(e) => onUpdateMeasurement(selectedMeasurement.id, { name: e.target.value })}
                  className="w-full h-8 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 text-xs text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:border-[#B48A3E]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  تصنيف الأعمال (BOQ Trade):
                </label>
                <select
                  value={selectedMeasurement.category}
                  onChange={(e) => {
                    const newCat = e.target.value as TakeoffCategory;
                    const catInfo = TAKEOFF_CATEGORIES[newCat];
                    onUpdateMeasurement(selectedMeasurement.id, {
                      category: newCat,
                      color: catInfo.color,
                      materialRate: catInfo.defaultMaterialRate,
                      laborRate: catInfo.defaultLaborRate,
                      totalUnitRate: catInfo.defaultMaterialRate + catInfo.defaultLaborRate,
                      totalCost: Number(
                        (selectedMeasurement.quantity * (catInfo.defaultMaterialRate + catInfo.defaultLaborRate)).toFixed(2)
                      ),
                    });
                  }}
                  className="w-full h-8 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2 text-xs text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:border-[#B48A3E] cursor-pointer"
                >
                  {Object.values(TAKEOFF_CATEGORIES).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              {/* 5D BIM Element Linkage */}
              <div className="pt-2 border-t border-slate-200 dark:border-[#223049] space-y-1.5">
                <label className="text-[11px] font-semibold text-[#9C742E] dark:text-[#C9A24D] flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>ربط بعنصر نموذج BIM 3D:</span>
                </label>
                <select
                  value={selectedMeasurement.bimElementId || ''}
                  onChange={(e) => {
                    const elId = e.target.value;
                    if (!elId) {
                      onUpdateMeasurement(selectedMeasurement.id, {
                        bimElementId: undefined,
                        bimElementName: undefined,
                        bimGridRef: undefined,
                      });
                    } else {
                      const found = bimElements.find((b) => b.id === elId);
                      onUpdateMeasurement(selectedMeasurement.id, {
                        bimElementId: elId,
                        bimElementName: found?.name || elId,
                        bimGridRef: found?.gridRef || '',
                      });
                    }
                  }}
                  className="w-full h-8 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2 text-[11px] text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-[#B48A3E] cursor-pointer"
                >
                  <option value="">غير مرتبط بعنصر BIM</option>
                  {bimElements.slice(0, 120).map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.id}] {b.name} ({b.gridRef})
                    </option>
                  ))}
                </select>
                {selectedMeasurement.bimElementId && (
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono flex items-center gap-1">
                    <Box className="w-3 h-3" />
                    <span>مرتبط بـ {selectedMeasurement.bimElementId}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Calculated Quantities Card */}
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-[#162033] border border-[#B48A3E]/30 dark:border-[#C9A24D]/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">الكمية المحصورة تلقائياً:</span>
                <span className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {selectedMeasurement.quantity}{' '}
                  <span className="text-xs font-semibold text-[#9C742E] dark:text-[#C9A24D]">
                    {selectedMeasurement.unit === 'm2'
                      ? 'م²'
                      : selectedMeasurement.unit === 'm3'
                      ? 'م³'
                      : selectedMeasurement.unit === 'm'
                      ? 'م.ط'
                      : 'عدد'}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-amber-200/70 dark:border-[#223049]">
                <span className="text-slate-600 dark:text-slate-300 font-medium">معامل التكرار:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 4, 8].map((mult) => (
                    <button
                      key={mult}
                      onClick={() => {
                        const newQty = Number(
                          ((selectedMeasurement.quantity / (selectedMeasurement.multiplier || 1)) * mult).toFixed(2)
                        );
                        onUpdateMeasurement(selectedMeasurement.id, {
                          multiplier: mult,
                          quantity: newQty,
                          totalCost: Number((newQty * selectedMeasurement.totalUnitRate).toFixed(2)),
                        });
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums font-bold border cursor-pointer ${
                        (selectedMeasurement.multiplier || 1) === mult
                          ? 'bg-[#B48A3E] text-white border-[#B48A3E] dark:bg-[#C9A24D] dark:text-[#0B1220]'
                          : 'bg-white dark:bg-[#0E1729] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#2B3B58]'
                      }`}
                    >
                      ×{mult}
                    </button>
                  ))}
                </div>
              </div>

              {selectedMeasurement.toolType === 'volume' && (
                <div className="flex items-center justify-between text-xs pt-2 border-t border-amber-200/70 dark:border-[#223049]">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">السماكة / العمق (م):</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    value={selectedMeasurement.heightOrDepth || 0.2}
                    onChange={(e) => {
                      const prevH =
                        selectedMeasurement.heightOrDepth && selectedMeasurement.heightOrDepth > 0
                          ? selectedMeasurement.heightOrDepth
                          : 0.2;
                      const h = Math.max(0.05, parseFloat(e.target.value) || 0.2);
                      const baseArea = selectedMeasurement.quantity / prevH;
                      const newQty = Number((baseArea * h).toFixed(2));
                      onUpdateMeasurement(selectedMeasurement.id, {
                        heightOrDepth: h,
                        unit: 'm3',
                        quantity: newQty,
                        totalCost: Number((newQty * selectedMeasurement.totalUnitRate).toFixed(2)),
                      });
                    }}
                    className="w-20 h-7 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#B48A3E]"
                  />
                </div>
              )}

              {selectedMeasurement.toolType === 'linear' && (
                <div className="flex items-center justify-between text-xs pt-2 border-t border-amber-200/70 dark:border-[#223049]">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">ارتفاع الجدار (م):</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={selectedMeasurement.heightOrDepth ?? 0}
                    onChange={(e) => {
                      const raw = parseFloat(e.target.value);
                      const h = isNaN(raw) || raw < 0 ? 0 : raw;
                      const prevH =
                        selectedMeasurement.heightOrDepth && selectedMeasurement.heightOrDepth > 0
                          ? selectedMeasurement.heightOrDepth
                          : 1;
                      const baseLen = selectedMeasurement.quantity / prevH;
                      const newQty = h > 0 ? Number((baseLen * h).toFixed(2)) : Number(baseLen.toFixed(2));
                      const newUnit: 'm' | 'm2' = h > 0 ? 'm2' : 'm';
                      onUpdateMeasurement(selectedMeasurement.id, {
                        heightOrDepth: h,
                        unit: newUnit,
                        quantity: newQty,
                        totalCost: Number((newQty * selectedMeasurement.totalUnitRate).toFixed(2)),
                      });
                    }}
                    className="w-20 h-7 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#B48A3E]"
                  />
                </div>
              )}
            </div>

            {/* Pricing & Unit Rates Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>تسعير البند (درهم إماراتي)</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">توريد المواد:</label>
                  <input
                    type="number"
                    value={selectedMeasurement.materialRate}
                    onChange={(e) => {
                      const mat = parseFloat(e.target.value) || 0;
                      const totalRate = mat + selectedMeasurement.laborRate;
                      onUpdateMeasurement(selectedMeasurement.id, {
                        materialRate: mat,
                        totalUnitRate: totalRate,
                        totalCost: Number((selectedMeasurement.quantity * totalRate).toFixed(2)),
                      });
                    }}
                    className="w-full h-8 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 font-mono tabular-nums font-bold text-slate-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">المصنعيات:</label>
                  <input
                    type="number"
                    value={selectedMeasurement.laborRate}
                    onChange={(e) => {
                      const lab = parseFloat(e.target.value) || 0;
                      const totalRate = selectedMeasurement.materialRate + lab;
                      onUpdateMeasurement(selectedMeasurement.id, {
                        laborRate: lab,
                        totalUnitRate: totalRate,
                        totalCost: Number((selectedMeasurement.quantity * totalRate).toFixed(2)),
                      });
                    }}
                    className="w-full h-8 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 font-mono tabular-nums font-bold text-slate-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-[#223049] flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">سعر الوحدة الإجمالي:</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {selectedMeasurement.totalUnitRate} د.إ
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">التكلفة الإجمالية:</span>
                <span className="font-mono tabular-nums text-sm font-black text-emerald-700 dark:text-emerald-400">
                  {selectedMeasurement.totalCost.toLocaleString()} د.إ
                </span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                ملاحظات ومواصفات البند:
              </label>
              <textarea
                rows={2}
                value={selectedMeasurement.notes || ''}
                onChange={(e) => onUpdateMeasurement(selectedMeasurement.id, { notes: e.target.value })}
                placeholder="أضف مواصفات الخرسانة، التشطيب أو المورد..."
                className="w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E] resize-none"
              />
            </div>
          </div>
        ) : (
          <div className="p-5 text-center rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-dashed border-slate-300 dark:border-[#2B3B58] space-y-2">
            <Info className="w-7 h-7 text-slate-400 mx-auto" />
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">لم يتم تحديد أي قياس</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              انقر على أي شكل هندسي مرسوم أو حدده من القائمة لعرض وتعديل مواصفاته وتسعيره.
            </p>
          </div>
        )}

        {/* Scale Calibration Panel */}
        {sheet && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                <Ruler className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
                <span>مقياس اللوحة (Scale)</span>
              </div>
              <span className="text-xs font-mono tabular-nums font-bold text-[#9C742E] dark:text-[#C9A24D]">
                {sheet.scale.presetRatio || '1:100'}
              </span>
            </div>

            <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-white dark:bg-[#111A2E] p-2 rounded-lg border border-slate-200 dark:border-[#223049] flex items-center justify-between gap-2">
              <span className="font-medium">نسبة الدقة الحالية:</span>
              <span className="text-slate-900 dark:text-slate-100 font-bold font-mono tabular-nums">
                1م = {sheet.scale.pixelsPerMeter || 40} بكسل
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onStartCalibration}
                className="h-8 px-2.5 rounded-lg bg-[#B48A3E] hover:bg-[#9C742E] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>معايرة بنقطتين</span>
              </button>

              <select
                value={sheet.scale.presetRatio || '1:100'}
                onChange={(e) => {
                  const ratio = e.target.value;
                  let newPpm = 40;
                  if (ratio === '1:20') newPpm = 200;
                  if (ratio === '1:50') newPpm = 80;
                  if (ratio === '1:100') newPpm = 40;
                  if (ratio === '1:200') newPpm = 20;
                  if (ratio === '1:500') newPpm = 8;
                  onUpdateSheetScale(sheet.id, newPpm, 10, ratio);
                }}
                className="h-8 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#B48A3E] cursor-pointer text-center"
              >
                <option value="1:20">1:20 (تفاصيل)</option>
                <option value="1:50">1:50 (مساقط)</option>
                <option value="1:100">1:100 (معياري)</option>
                <option value="1:200">1:200 (موقع عام)</option>
                <option value="1:500">1:500 (مخطط عام)</option>
              </select>
            </div>
          </div>
        )}

        {/* Cost Snapshot */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
            <PieChart className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>ملخص التكاليف التقديرية</span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>توريد المواد (Materials):</span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-200">
                {totalMaterial.toLocaleString()} د.إ
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>المصنعيات والعمالة (Labor):</span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-200">
                {totalLabor.toLocaleString()} د.إ
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-[#223049] flex items-center justify-between">
            <span className="text-xs font-bold text-[#9C742E] dark:text-[#C9A24D]">المجموع المباشر:</span>
            <span className="font-mono tabular-nums text-base font-black text-slate-900 dark:text-white">
              {totalCost.toLocaleString()} <span className="text-xs font-normal text-slate-500">د.إ</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
