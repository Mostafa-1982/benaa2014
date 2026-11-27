import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { PdfMeasurementItem, PdfScaleCalibration } from './types';
import { TAKEOFF_CATEGORIES_MAP } from './categories';
import { generateTakeoffWorkbook, aggregateQuantitiesStrictlyByUnit } from './takeoffExportHelper';
import { triggerPrint } from '../../lib/printUtils';
import {
  FileSpreadsheet,
  Printer,
  X,
  Calculator,
  Building2,
  Ruler,
  Maximize2,
  Box,
  Hash,
} from 'lucide-react';
import { Button } from '../ui';

interface PdfTakeoffBoqModalProps {
  isOpen: boolean;
  onClose: () => void;
  measurements: PdfMeasurementItem[];
  fileName: string;
  pageCalibrations: Record<number, PdfScaleCalibration>;
  defaultCalibration: PdfScaleCalibration;
}

export const PdfTakeoffBoqModal: React.FC<PdfTakeoffBoqModalProps> = ({
  isOpen,
  onClose,
  measurements,
  fileName,
  pageCalibrations,
  defaultCalibration,
}) => {
  const [includeDemoItems, setIncludeDemoItems] = useState<boolean>(false);
  const [includeUncalibratedItems, setIncludeUncalibratedItems] = useState<boolean>(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  const uncalibratedCount = useMemo(
    () => measurements.filter((m) => m.isUncalibrated && !m.isDemo).length,
    [measurements]
  );

  const filteredItems = useMemo(() => {
    return measurements.filter((item) => {
      if (!includeDemoItems && item.isDemo) return false;
      if (!includeUncalibratedItems && item.isUncalibrated) return false;
      if (selectedCategoryFilter !== 'all' && item.category !== selectedCategoryFilter) return false;
      return true;
    });
  }, [measurements, includeDemoItems, includeUncalibratedItems, selectedCategoryFilter]);

  const unitTotals = useMemo(() => {
    return aggregateQuantitiesStrictlyByUnit(filteredItems);
  }, [filteredItems]);

  const categorySummary = useMemo(() => {
    const summary: Record<string, { nameAr: string; color: string; quantities: Record<string, number>; totalCost: number }> = {};

    filteredItems.forEach((item) => {
      const catKey = item.category;
      const catDef = TAKEOFF_CATEGORIES_MAP[catKey] || { nameAr: catKey, color: '#3b82f6' };

      if (!summary[catKey]) {
        summary[catKey] = {
          nameAr: catDef.nameAr,
          color: catDef.color,
          quantities: {},
          totalCost: 0,
        };
      }

      summary[catKey].quantities[item.unit] = (summary[catKey].quantities[item.unit] || 0) + item.quantity;
      if (item.unitPrice && item.unitPrice > 0) {
        summary[catKey].totalCost += item.quantity * item.unitPrice;
      }
    });

    return summary;
  }, [filteredItems]);

  const totalOverallCost = useMemo(() => {
    return filteredItems.reduce((acc, curr) => acc + curr.quantity * (curr.unitPrice || 0), 0);
  }, [filteredItems]);

  if (!isOpen) return null;

  const handleExportExcel = () => {
    const workbook = generateTakeoffWorkbook({
      measurements,
      fileName,
      pageCalibrations,
      defaultCalibration,
      includeDemoItems,
      includeUncalibratedItems,
      categoryFilter: selectedCategoryFilter,
    });
    const cleanFileName = fileName.replace(/\.[^/.]+$/, '');
    XLSX.writeFile(workbook, `BOQ-Takeoff-${cleanFileName}.xlsx`);
  };

  const handlePrint = () => {
    const cleanFileName = fileName.replace(/\.[^/.]+$/, '');
    triggerPrint('printable-pdf-boq', `BOQ-${cleanFileName}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-[2px] select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#223049] flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 dark:bg-[#141E33] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-[#1B263B] border border-amber-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>جدول حصر الكميات والمقايسة التقديرية (Bill of Quantities)</span>
                <span className="text-xs text-[#9C742E] dark:text-[#C9A24D] font-mono font-bold tabular-nums">
                  · {filteredItems.length} بند
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate max-w-md">
                المخطط: {fileName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="emerald" size="sm" icon={<FileSpreadsheet className="w-3.5 h-3.5" />} onClick={handleExportExcel}>
              تصدير Excel (XLSX)
            </Button>
            <Button variant="outline" size="sm" icon={<Printer className="w-3.5 h-3.5" />} onClick={handlePrint}>
              طباعة
            </Button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#1B263B] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Global Units KPI Ribbon */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729] grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs shrink-0">
          <div className="p-2.5 rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Ruler className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span className="text-xs font-medium">إجمالي الأطوال:</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {unitTotals['m'] ? unitTotals['m'].totalQuantity : 0} م
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Maximize2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-medium">إجمالي المسطحات:</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {unitTotals['m2'] ? unitTotals['m2'].totalQuantity : 0} م²
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Box className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-medium">إجمالي الأحجام:</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {unitTotals['m3'] ? unitTotals['m3'].totalQuantity : 0} م³
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Hash className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
              <span className="text-xs font-medium">إجمالي العناصر:</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {unitTotals['units'] ? unitTotals['units'].totalQuantity : 0} عدد
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-[#223049] bg-white dark:bg-[#111A2E] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDemoItems}
                onChange={(e) => setIncludeDemoItems(e.target.checked)}
                className="rounded accent-[#B48A3E] w-3.5 h-3.5"
              />
              <span className="font-semibold text-xs text-[#9C742E] dark:text-[#C9A24D]">
                إدراج البنود التجريبية ({measurements.filter((m) => m.isDemo).length})
              </span>
            </label>
            {uncalibratedCount > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeUncalibratedItems}
                    onChange={(e) => setIncludeUncalibratedItems(e.target.checked)}
                    className="rounded accent-rose-600 w-3.5 h-3.5"
                  />
                  <span className="font-semibold text-xs text-rose-700 dark:text-rose-400">
                    إدراج قياسات غير معايرة ({uncalibratedCount})
                  </span>
                </label>
              </>
            )}
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400">الفئة:</span>
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="h-7.5 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2.5 text-xs text-slate-900 dark:text-white focus:outline-none cursor-pointer"
              >
                <option value="all">كافة الفئات الإنشائية</option>
                {Object.values(TAKEOFF_CATEGORIES_MAP).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {totalOverallCost > 0 && (
            <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 px-3 py-1 rounded-lg font-mono font-bold">
              <span className="text-emerald-800 dark:text-emerald-300 font-sans text-xs">إجمالي المقايسة:</span>
              <span className="text-emerald-700 dark:text-emerald-400 text-xs tabular-nums">
                {totalOverallCost.toLocaleString()} AED
              </span>
            </div>
          )}
        </div>

        {/* Printable Region */}
        <div id="printable-pdf-boq" className="print-page flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {/* Print-only Header */}
          <div className="hidden print:block border-b-2 border-slate-900 pb-3 mb-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  جدول حصر الكميات والمقايسة التقديرية (Bill of Quantities)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">المخطط الهندسي: {fileName}</p>
              </div>
              <div className="text-left text-xs text-slate-600">
                <div>تاريخ الطباعة: {new Date().toLocaleDateString('ar-AE')}</div>
                <div>عدد البنود: {filteredItems.length}</div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-3 text-xs border border-slate-300 rounded p-2 bg-slate-50">
              <div>الأطوال: <strong>{unitTotals['m'] ? unitTotals['m'].totalQuantity : 0} م</strong></div>
              <div>المسطحات: <strong>{unitTotals['m2'] ? unitTotals['m2'].totalQuantity : 0} م²</strong></div>
              <div>الأحجام: <strong>{unitTotals['m3'] ? unitTotals['m3'].totalQuantity : 0} م³</strong></div>
              <div>العناصر: <strong>{unitTotals['units'] ? unitTotals['units'].totalQuantity : 0} عدد</strong></div>
            </div>
          </div>

          {/* Category Summary Groupings */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {Object.entries(categorySummary).map(([catKey, catData]) => (
              <div
                key={catKey}
                className="p-3 rounded-xl border border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729]"
              >
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: catData.color }}
                  />
                  <span className="font-bold text-xs text-slate-900 dark:text-white truncate">{catData.nameAr}</span>
                </div>
                <div className="space-y-0.5 text-xs font-mono tabular-nums">
                  {Object.entries(catData.quantities).map(([unit, qty]) => (
                    <div key={unit} className="flex justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400">{unit}:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{Number(qty.toFixed(2))}</span>
                    </div>
                  ))}
                  {catData.totalCost > 0 && (
                    <div className="flex justify-between text-[11px] text-emerald-700 dark:text-emerald-400 pt-1 border-t border-slate-200 dark:border-[#223049] mt-1 font-bold">
                      <span>القيمة:</span>
                      <span>{catData.totalCost.toLocaleString()} AED</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Detailed Takeoff Table */}
          <div className="border border-slate-200 dark:border-[#223049] rounded-xl overflow-hidden">
            <table className="w-full text-start text-xs">
              <thead className="bg-slate-50 dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-[#223049] text-[11px]">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3 text-start">اسم وتفصيل البند</th>
                  <th className="py-2.5 px-3 text-start">الفئة</th>
                  <th className="py-2.5 px-3 text-center">الصفحة</th>
                  <th className="py-2.5 px-3 text-center">مقياس الرسم</th>
                  <th className="py-2.5 px-3 text-end">الكمية الصافية</th>
                  <th className="py-2.5 px-3 text-center">الوحدة</th>
                  <th className="py-2.5 px-3 text-end">سعر الوحدة</th>
                  <th className="py-2.5 px-3 text-end">إجمالي القيمة</th>
                  <th className="py-2.5 px-3 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B44] bg-white dark:bg-[#111A2E] font-mono text-xs tabular-nums">
                {filteredItems.map((item, idx) => {
                  const calib = pageCalibrations[item.pageNumber] || defaultCalibration;
                  const scaleStr = calib.presetRatio || `${calib.pointsPerMeter.toFixed(1)} pt/m`;
                  const catDef = TAKEOFF_CATEGORIES_MAP[item.category];
                  const total = item.quantity * (item.unitPrice || 0);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-[#162033]/70 transition-colors">
                      <td className="py-2.5 px-3 text-center text-slate-500 font-semibold">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 dark:text-white">
                        <div>{item.name}</div>
                        {item.notes && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                            {item.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <span
                          className="px-2 py-0.5 rounded text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${item.color}18`,
                            color: item.color,
                          }}
                        >
                          {catDef?.nameAr || item.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-300">#{item.pageNumber}</td>
                      <td className="py-2.5 px-3 text-center text-[#9C742E] dark:text-[#C9A24D] text-[11px]">
                        {scaleStr}
                      </td>
                      <td className="py-2.5 px-3 text-end font-bold text-slate-900 dark:text-white">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-500 dark:text-slate-400 font-sans font-semibold">
                        {item.unit}
                      </td>
                      <td className="py-2.5 px-3 text-end text-slate-700 dark:text-slate-300">
                        {item.unitPrice ? `${item.unitPrice.toLocaleString()} AED` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-end font-bold text-emerald-700 dark:text-emerald-400">
                        {total > 0 ? `${total.toLocaleString()} AED` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        {item.isDemo ? (
                          <span className="text-amber-700 dark:text-amber-400 font-semibold text-[11px]">تجريبي</span>
                        ) : item.isUncalibrated ? (
                          <span className="text-rose-700 dark:text-rose-400 font-semibold text-[11px]">غير معاير</span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-[11px]">معتمد</span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-500 dark:text-slate-400 font-sans">
                      لا توجد بنود حصر مطابقة للتصفية الحالية
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalOverallCost > 0 && (
            <div className="hidden print:flex items-center justify-between pt-3 border-t-2 border-slate-900 text-sm font-bold text-slate-900">
              <span>إجمالي المقايسة التقديرية:</span>
              <span>{totalOverallCost.toLocaleString()} AED</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#141E33] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>نظام البنيان الهندسي لحصر الكميات والمقايسات الإنشائية</span>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      </div>
    </div>
  );
};
