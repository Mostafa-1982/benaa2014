import * as XLSX from 'xlsx';
import { PdfMeasurementItem, PdfScaleCalibration, TakeoffUnit } from './types';
import { TAKEOFF_CATEGORIES_MAP } from './categories';

export interface TakeoffExportOptions {
  measurements: PdfMeasurementItem[];
  fileName: string;
  pageCalibrations?: Record<number, PdfScaleCalibration>;
  defaultCalibration?: PdfScaleCalibration;
  includeDemoItems?: boolean;
  includeUncalibratedItems?: boolean;
  categoryFilter?: string;
}

export interface TakeoffSummaryByUnit {
  unit: TakeoffUnit;
  totalQuantity: number;
  totalCost: number;
  itemsCount: number;
}

export interface TakeoffSummaryByCategory {
  categoryKey: string;
  categoryNameAr: string;
  unit: TakeoffUnit;
  totalQuantity: number;
  totalCost: number;
  itemsCount: number;
}

/**
 * Segregates and computes quantities strictly by unit to prevent adding heterogeneous dimensions.
 */
export function aggregateQuantitiesStrictlyByUnit(
  items: PdfMeasurementItem[]
): Record<TakeoffUnit, TakeoffSummaryByUnit> {
  const result: Record<string, TakeoffSummaryByUnit> = {};

  for (const item of items) {
    const u = item.unit;
    if (!result[u]) {
      result[u] = {
        unit: u,
        totalQuantity: 0,
        totalCost: 0,
        itemsCount: 0,
      };
    }
    result[u].totalQuantity = Number((result[u].totalQuantity + item.quantity).toFixed(3));
    result[u].totalCost = Number((result[u].totalCost + (item.quantity * (item.unitPrice || 0))).toFixed(2));
    result[u].itemsCount += 1;
  }

  return result as Record<TakeoffUnit, TakeoffSummaryByUnit>;
}

/**
 * Builds a multi-sheet XLSX Workbook from takeoff measurements
 */
export function generateTakeoffWorkbook(options: TakeoffExportOptions): XLSX.WorkBook {
  const {
    measurements,
    pageCalibrations = {},
    defaultCalibration = { pointsPerMeter: 28.3465, calibrated: true, presetRatio: '1:100' },
    includeDemoItems = false,
    includeUncalibratedItems = false,
    categoryFilter = 'all',
  } = options;

  // Filter measurements
  const filteredItems = measurements.filter((item) => {
    if (!includeDemoItems && item.isDemo) return false;
    if (!includeUncalibratedItems && item.isUncalibrated) return false;
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    return true;
  });

  // Sheet 1: Detailed Items BOQ Table
  const rows = filteredItems.map((item, idx) => {
    const calib = pageCalibrations[item.pageNumber] || defaultCalibration;
    const scaleStr = calib.presetRatio || `${calib.pointsPerMeter.toFixed(1)} pt/m`;
    const catName = TAKEOFF_CATEGORIES_MAP[item.category]?.nameAr || item.category;
    const totalAmount = item.unitPrice ? item.quantity * item.unitPrice : 0;

    return {
      'رقم البند': idx + 1,
      'اسم وتفصيل البند': item.name,
      'الفئة الإنشائية': catName,
      'رقم الصفحة': item.pageNumber,
      'مقياس الرسم': scaleStr,
      'الكمية الصافية': item.quantity,
      'الوحدة': item.unit,
      'سعر الوحدة (درهم)': item.unitPrice || 0,
      'إجمالي القيمة (درهم)': Number(totalAmount.toFixed(2)),
      'الحالة': item.isDemo ? 'تجريبي (Demo)' : item.isUncalibrated ? 'غير معاير (Uncalibrated)' : 'معتمد رسمي',
      'ملاحظات هندسية': item.notes || '',
    };
  });

  const detailedWorksheet = XLSX.utils.json_to_sheet(rows);

  // Sheet 2: Segregated Summaries Strictly by Unit & Category (Never mixed)
  const byUnit = aggregateQuantitiesStrictlyByUnit(filteredItems);
  const unitSummaryRows = Object.values(byUnit).map((s) => ({
    'وحدة القياس': s.unit,
    'الوصف الهندسي':
      s.unit === 'm'
        ? 'إجمالي الأطوال والمسارات الخطية (Linear Total)'
        : s.unit === 'm2'
        ? 'إجمالي المسطحات والمساحات (Area Total)'
        : s.unit === 'm3'
        ? 'إجمالي الأحجام المكعبة (Volume Total)'
        : 'إجمالي العناصر والتجهيزات (Count Total)',
    'إجمالي الكمية الصافية': s.totalQuantity,
    'إجمالي القيمة (درهم)': s.totalCost,
    'عدد البنود': s.itemsCount,
  }));

  const summaryWorksheet = XLSX.utils.json_to_sheet(unitSummaryRows);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, detailedWorksheet, 'جدول الكميات BOQ');
  XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'ملخص الكميات حسب الوحدة');

  return workbook;
}
