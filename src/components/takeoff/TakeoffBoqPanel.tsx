import React, { useState } from 'react';
import {
  TakeoffMeasurement,
  BoqItem,
} from '../../types/takeoff';
import { TAKEOFF_CATEGORIES } from '../../data/takeoffSampleData';
import {
  FileSpreadsheet,
  Download,
  Search,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';

interface TakeoffBoqPanelProps {
  isOpen: boolean;
  onClose: () => void;
  measurements: TakeoffMeasurement[];
  overheadPct: number;
  onChangeOverheadPct: (val: number) => void;
  profitPct: number;
  onChangeProfitPct: (val: number) => void;
  vatPct: number;
  onChangeVatPct: (val: number) => void;
  includeDemo?: boolean;
  onChangeIncludeDemo?: (val: boolean) => void;
  includeUncalibrated?: boolean;
  onChangeIncludeUncalibrated?: (val: boolean) => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onUpdateMeasurementRate: (measurementId: string, matRate: number, labRate: number) => void;
}

export const TakeoffBoqPanel: React.FC<TakeoffBoqPanelProps> = ({
  isOpen,
  onClose,
  measurements,
  overheadPct,
  onChangeOverheadPct,
  profitPct,
  onChangeProfitPct,
  vatPct,
  onChangeVatPct,
  includeDemo = false,
  onChangeIncludeDemo,
  includeUncalibrated = false,
  onChangeIncludeUncalibrated,
  onExportExcel,
  onUpdateMeasurementRate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isMaximized, setIsMaximized] = useState(false);

  if (!isOpen) return null;

  const demoCount = measurements.filter((m) => m.isDemo).length;
  const uncalibratedCount = measurements.filter((m) => m.isUncalibrated && !m.isDemo).length;
  const eligibleMeasurements = measurements.filter((m) => {
    if (!includeDemo && m.isDemo) return false;
    if (!includeUncalibrated && m.isUncalibrated) return false;
    return true;
  });

  const boqItems: BoqItem[] = [];
  let itemIndex = 1;

  Object.values(TAKEOFF_CATEGORIES).forEach((cat) => {
    const catMeas = eligibleMeasurements.filter((m) => m.category === cat.id);
    if (catMeas.length === 0) return;

    const groupedByName: Record<string, TakeoffMeasurement[]> = {};
    catMeas.forEach((m) => {
      const key = m.name.trim();
      if (!groupedByName[key]) groupedByName[key] = [];
      groupedByName[key].push(m);
    });

    Object.entries(groupedByName).forEach(([name, group]) => {
      const totalQty = group.reduce(
        (sum, m) => sum + (m.isDeduction ? -m.quantity : m.quantity),
        0
      );
      const totalCost = group.reduce(
        (sum, m) => sum + (m.isDeduction ? -m.totalCost : m.totalCost),
        0
      );

      const first = group[0];
      const avgMatRate = first.materialRate;
      const avgLabRate = first.laborRate;
      const unitRate = avgMatRate + avgLabRate;

      boqItems.push({
        itemNo: `${itemIndex++}.00`,
        category: cat.id,
        categoryNameAr: cat.nameAr,
        description: name,
        unit: first.unit === 'm2' ? 'م²' : first.unit === 'm3' ? 'م³' : first.unit === 'm' ? 'م.ط' : 'عدد',
        quantity: Number(totalQty.toFixed(2)),
        materialRate: avgMatRate,
        laborRate: avgLabRate,
        totalUnitRate: unitRate,
        totalAmount: Number(totalCost.toFixed(2)),
        measurementCount: group.length,
        measurementIds: group.map((m) => m.id),
      });
    });
  });

  const subtotal = boqItems.reduce((acc, item) => acc + item.totalAmount, 0);
  const overheadAmount = (subtotal * overheadPct) / 100;
  const subtotalWithOverhead = subtotal + overheadAmount;
  const profitAmount = (subtotalWithOverhead * profitPct) / 100;
  const taxableAmount = subtotalWithOverhead + profitAmount;
  const vatAmount = (taxableAmount * vatPct) / 100;
  const grandTotal = taxableAmount + vatAmount;

  const filteredItems = boqItems.filter((item) => {
    const matchesSearch =
      searchQuery === '' ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.categoryNameAr.includes(searchQuery);
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#0E1729] border-t border-slate-200 dark:border-[#2B3B58] shadow-2xl flex flex-col transition-all duration-200 select-none ${
        isMaximized ? 'h-[85vh]' : 'h-96'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-[#1B263B] border border-amber-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                جدول الكميات والتسعير الهندسي (BOQ Table)
              </h2>
              <span className="text-[11px] font-semibold font-mono tabular-nums text-[#9C742E] dark:text-[#C9A24D]">
                · {boqItems.length} بنود معتمدة
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              حصر كميات رقمي آلي مرتبط مباشرة باللوحات والمخططات
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          {demoCount > 0 && onChangeIncludeDemo && (
            <label className="flex items-center gap-1.5 px-2 py-1 rounded-md border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] font-semibold text-amber-800 dark:text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => onChangeIncludeDemo(e.target.checked)}
                className="accent-[#B48A3E] w-3 h-3"
              />
              <span>تجريبي ({demoCount})</span>
            </label>
          )}
          {uncalibratedCount > 0 && onChangeIncludeUncalibrated && (
            <label className="flex items-center gap-1.5 px-2 py-1 rounded-md border border-rose-200 dark:border-rose-800/50 bg-rose-50/70 dark:bg-rose-950/30 text-[11px] font-semibold text-rose-700 dark:text-rose-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeUncalibrated}
                onChange={(e) => onChangeIncludeUncalibrated(e.target.checked)}
                className="accent-rose-600 w-3 h-3"
              />
              <span>غير معاير ({uncalibratedCount})</span>
            </label>
          )}
          <div className="relative hidden md:block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="تصفية البنود..."
              className="h-7.5 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md ps-8 pe-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#B48A3E] w-44"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-7.5 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#B48A3E] cursor-pointer hidden sm:block"
          >
            <option value="all">جميع التصنيفات</option>
            {Object.values(TAKEOFF_CATEGORIES).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nameAr}
              </option>
            ))}
          </select>

          <button
            onClick={onExportExcel}
            className="h-7.5 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            title="تصدير جدول الكميات إلى Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel BOQ</span>
          </button>

          <button
            onClick={() => setIsMaximized(!isMaximized)}
            className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-[#1B263B] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            title={isMaximized ? 'تصغير الحجم' : 'تكبير ملء الشاشة'}
          >
            {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-[#1B263B] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            title="إغلاق الدرج"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main BOQ Grid */}
      <div className="flex-1 overflow-auto custom-scrollbar select-text">
        <table className="w-full text-start text-xs border-collapse">
          <thead className="bg-slate-50 dark:bg-[#111A2E] text-slate-500 dark:text-slate-400 sticky top-0 z-10 border-b border-slate-200 dark:border-[#223049] font-semibold">
            <tr>
              <th className="p-2.5 text-center w-16">رقم البند</th>
              <th className="p-2.5 w-36 text-start">التصنيف الإنشائي</th>
              <th className="p-2.5 min-w-[240px] text-start">بيان الأعمال والمواصفات المعتمدة</th>
              <th className="p-2.5 text-center w-16">الوحدة</th>
              <th className="p-2.5 text-center w-24">الكمية المحصورة</th>
              <th className="p-2.5 text-center w-28">توريد المواد (د.إ)</th>
              <th className="p-2.5 text-center w-28">المصنعيات (د.إ)</th>
              <th className="p-2.5 text-center w-28">سعر الوحدة (د.إ)</th>
              <th className="p-2.5 text-end pe-6 w-36">القيمة الإجمالية (د.إ)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B44]">
            {filteredItems.length > 0 ? (
              filteredItems.map((item, idx) => {
                const cat = TAKEOFF_CATEGORIES[item.category];
                return (
                  <tr
                    key={idx}
                    className="hover:bg-slate-50 dark:hover:bg-[#162033]/70 transition-colors"
                  >
                    <td className="p-2.5 text-center font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
                      {item.itemNo}
                    </td>

                    <td className="p-2.5">
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold text-white"
                        style={{ backgroundColor: cat?.color || '#0284c7' }}
                      >
                        {item.categoryNameAr}
                      </span>
                    </td>

                    <td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">
                      <div>{item.description}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-2">
                        <span>عدد القياسات المرتبطة: {item.measurementCount}</span>
                        {(() => {
                          const linkedMeas = measurements.filter((m) => item.measurementIds.includes(m.id));
                          const bimIds = Array.from(new Set(linkedMeas.map((m) => m.bimElementId).filter(Boolean)));
                          const hasPdf = linkedMeas.some((m) => m.sourceEngine === 'pdf_viewer');
                          const hasBim = linkedMeas.some((m) => m.sourceEngine === 'bim_sync') || bimIds.length > 0;
                          return (
                            <>
                              {hasPdf && <span className="text-sky-600 dark:text-sky-400">· PDF</span>}
                              {hasBim && (
                                <span className="text-[#9C742E] dark:text-[#C9A24D]">
                                  · BIM: {bimIds.slice(0, 2).join(', ') || 'Linked'}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </td>

                    <td className="p-2.5 text-center font-semibold text-slate-700 dark:text-slate-300 font-mono">
                      {item.unit}
                    </td>

                    <td className="p-2.5 text-center font-mono tabular-nums font-extrabold text-slate-900 dark:text-white text-sm">
                      {item.quantity}
                    </td>

                    <td className="p-2.5 text-center font-mono tabular-nums">
                      <input
                        type="number"
                        value={item.materialRate}
                        onChange={(e) => {
                          const mat = parseFloat(e.target.value) || 0;
                          item.measurementIds.forEach((id) => {
                            onUpdateMeasurementRate(id, mat, item.laborRate);
                          });
                        }}
                        className="w-20 h-7 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-md px-1.5 text-center font-mono font-bold text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#B48A3E]"
                      />
                    </td>

                    <td className="p-2.5 text-center font-mono tabular-nums">
                      <input
                        type="number"
                        value={item.laborRate}
                        onChange={(e) => {
                          const lab = parseFloat(e.target.value) || 0;
                          item.measurementIds.forEach((id) => {
                            onUpdateMeasurementRate(id, item.materialRate, lab);
                          });
                        }}
                        className="w-20 h-7 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-md px-1.5 text-center font-mono font-bold text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#B48A3E]"
                      />
                    </td>

                    <td className="p-2.5 text-center font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                      {item.totalUnitRate.toLocaleString()}
                    </td>

                    <td className="p-2.5 text-end pe-6 font-mono tabular-nums font-extrabold text-emerald-700 dark:text-emerald-400 text-sm">
                      {item.totalAmount.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-500 dark:text-slate-400">
                  لا توجد بنود حصر مسجلة مطابقة للبحث
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Financial Summaries Bottom Strip */}
      <div className="p-3 bg-slate-50 dark:bg-[#111A2E] border-t border-slate-200 dark:border-[#223049] grid grid-cols-2 md:grid-cols-5 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex flex-col justify-between">
          <span className="text-slate-500 dark:text-slate-400 text-[11px]">المجموع المباشر للأعمال:</span>
          <span className="font-mono tabular-nums text-sm font-black text-slate-900 dark:text-white">
            {subtotal.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">د.إ</span>
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex items-center justify-between gap-2">
          <div>
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">المصاريف الإدارية:</span>
            <span className="font-mono tabular-nums font-bold text-[#9C742E] dark:text-[#C9A24D] text-xs">
              +{overheadAmount.toLocaleString()} د.إ
            </span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              max="50"
              value={overheadPct}
              onChange={(e) => onChangeOverheadPct(parseFloat(e.target.value) || 0)}
              className="w-12 h-7 bg-slate-50 dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-md text-center font-mono tabular-nums font-bold text-slate-900 dark:text-white"
            />
            <span className="font-bold text-slate-500">%</span>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex items-center justify-between gap-2">
          <div>
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">هامش الأرباح:</span>
            <span className="font-mono tabular-nums font-bold text-sky-700 dark:text-sky-400 text-xs">
              +{profitAmount.toLocaleString()} د.إ
            </span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              max="50"
              value={profitPct}
              onChange={(e) => onChangeProfitPct(parseFloat(e.target.value) || 0)}
              className="w-12 h-7 bg-slate-50 dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-md text-center font-mono tabular-nums font-bold text-slate-900 dark:text-white"
            />
            <span className="font-bold text-slate-500">%</span>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex items-center justify-between gap-2">
          <div>
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">ضريبة القيمة المضافة:</span>
            <span className="font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-400 text-xs">
              +{vatAmount.toLocaleString()} د.إ
            </span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              max="20"
              value={vatPct}
              onChange={(e) => onChangeVatPct(parseFloat(e.target.value) || 0)}
              className="w-12 h-7 bg-slate-50 dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded-md text-center font-mono tabular-nums font-bold text-slate-900 dark:text-white"
            />
            <span className="font-bold text-slate-500">%</span>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 flex flex-col justify-between col-span-2 md:col-span-1">
          <span className="text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">المجموع الإجمالي للعقد:</span>
          <span className="font-mono tabular-nums text-base font-black text-emerald-700 dark:text-emerald-400">
            {grandTotal.toLocaleString()} <span className="text-xs font-normal text-emerald-600 dark:text-emerald-300">د.إ</span>
          </span>
        </div>
      </div>
    </div>
  );
};
