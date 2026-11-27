import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { sanitizeClonedDocForHtml2Canvas } from '../../services/reportPdfService';
import {
  TakeoffMeasurement,
  DrawingSheet,
  RateLibraryItem,
  BoqItem,
  TakeoffProjectSummary
} from '../../types/takeoff';
import { TAKEOFF_CATEGORIES } from '../../data/takeoffSampleData';

export interface BoqCalculationResult {
  items: BoqItem[];
  summary: TakeoffProjectSummary;
}

export interface BoqFilterOptions {
  includeDemo?: boolean;
  includeUncalibrated?: boolean;
}

/**
 * Calculates consolidated BOQ items and financial summary from measurements.
 * Excludes demo and uncalibrated measurements from official BOQ totals unless explicitly opted in.
 */
export function calculateBoqAndSummary(
  measurements: TakeoffMeasurement[],
  overheadPct: number = 10,
  profitPct: number = 15,
  vatPct: number = 5,
  options: BoqFilterOptions = {}
): BoqCalculationResult {
  const { includeDemo = false, includeUncalibrated = false } = options;
  const eligible = measurements.filter((m) => {
    if (!includeDemo && m.isDemo) return false;
    if (!includeUncalibrated && m.isUncalibrated) return false;
    return true;
  });

  const itemMap = new Map<string, BoqItem>();
  let counter = 1;

  for (const m of eligible) {
    const key = `${m.category}_${m.name.trim()}_${m.unit}`;
    const signedQty = m.isDeduction ? -m.quantity : m.quantity;
    const signedCost = signedQty * m.totalUnitRate;

    if (itemMap.has(key)) {
      const existing = itemMap.get(key)!;
      existing.quantity = Number((existing.quantity + signedQty).toFixed(2));
      existing.totalAmount = Number((existing.totalAmount + signedCost).toFixed(2));
      existing.measurementCount += 1;
      existing.measurementIds.push(m.id);
    } else {
      const catInfo = TAKEOFF_CATEGORIES[m.category];
      itemMap.set(key, {
        itemNo: `${counter++}.0`,
        category: m.category,
        categoryNameAr: catInfo?.nameAr || m.category,
        description: m.name,
        unit: m.unit,
        quantity: Number(signedQty.toFixed(2)),
        materialRate: m.materialRate,
        laborRate: m.laborRate,
        totalUnitRate: m.totalUnitRate,
        totalAmount: Number(signedCost.toFixed(2)),
        measurementCount: 1,
        measurementIds: [m.id],
      });
    }
  }

  const items = Array.from(itemMap.values()).sort((a, b) => a.category.localeCompare(b.category));

  const subtotal = Math.max(0, items.reduce((sum, item) => sum + item.totalAmount, 0));
  const overheadAmount = Number(((subtotal * overheadPct) / 100).toFixed(2));
  const profitAmount = Number((((subtotal + overheadAmount) * profitPct) / 100).toFixed(2));
  const beforeVat = subtotal + overheadAmount + profitAmount;
  const vatAmount = Number(((beforeVat * vatPct) / 100).toFixed(2));
  const grandTotal = Number((beforeVat + vatAmount).toFixed(2));

  return {
    items,
    summary: {
      subtotal,
      overheadPercentage: overheadPct,
      overheadAmount,
      profitPercentage: profitPct,
      profitAmount,
      vatPercentage: vatPct,
      vatAmount,
      grandTotal,
      totalMeasurements: eligible.length,
    },
  };
}

/**
 * Generates and downloads a multi-tab Excel (.xlsx) construction BOQ workbook
 */
export function exportTakeoffToExcel(
  projectName: string,
  measurements: TakeoffMeasurement[],
  sheets: DrawingSheet[],
  rates: RateLibraryItem[],
  overheadPct: number = 10,
  profitPct: number = 15,
  vatPct: number = 5,
  options: BoqFilterOptions = {}
): void {
  const { items, summary } = calculateBoqAndSummary(measurements, overheadPct, profitPct, vatPct, options);
  const { includeDemo = false, includeUncalibrated = false } = options;
  const filteredMeasurements = measurements.filter((m) => {
    if (!includeDemo && m.isDemo) return false;
    if (!includeUncalibrated && m.isUncalibrated) return false;
    return true;
  });
  const wb = XLSX.utils.book_new();

  const boqData: (string | number)[][] = [
    ['منصة البنيان للإنشاءات الهندسية - جدول الكميات والمواصفات (BOQ)'],
    [`اسم المشروع: ${projectName}`, '', `تاريخ الحصر: ${new Date().toLocaleDateString('ar-AE')}`],
    ['الجهة المصدرة: Al-Bunyan Construction Takeoff Engine (PlanSwift Compatible)'],
    [''],
    [
      'بند',
      'فئة الأعمال الإنشائية',
      'بيان وتوصيف الأعمال',
      'الوحدة',
      'الكمية المحصورة',
      'سعر المواد (درهم)',
      'سعر المصنعية (درهم)',
      'إجمالي سعر الوحدة (درهم)',
      'إجمالي المبلغ (درهم)',
      'عدد عناصر الحصر'
    ],
  ];

  items.forEach((item, idx) => {
    boqData.push([
      idx + 1,
      item.categoryNameAr,
      item.description,
      item.unit,
      item.quantity,
      item.materialRate,
      item.laborRate,
      item.totalUnitRate,
      item.totalAmount,
      item.measurementCount
    ]);
  });

  boqData.push(
    ['', '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', 'المجموع المباشر للأعمال (Subtotal)', '', summary.subtotal, 'درهم إماراتي'],
    ['', '', '', '', '', '', `المصاريف الإدارية والتشغيلية (${summary.overheadPercentage}%)`, '', summary.overheadAmount, 'درهم إماراتي'],
    ['', '', '', '', '', '', `الأرباح والمخاطر (${summary.profitPercentage}%)`, '', summary.profitAmount, 'درهم إماراتي'],
    ['', '', '', '', '', '', `ضريبة القيمة المضافة UAE VAT (${summary.vatPercentage}%)`, '', summary.vatAmount, 'درهم إماراتي'],
    ['', '', '', '', '', '', 'الإجمالي النهائي للعقد شاملاً الضريبة', '', summary.grandTotal, 'AED Total']
  );

  const wsBoq = XLSX.utils.aoa_to_sheet(boqData);
  wsBoq['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 42 },
    { wch: 10 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsBoq, 'جدول الكميات BOQ');

  const measurementsData: (string | number)[][] = [
    ['سجل القياسات الهندسية التفصيلي لجميع المخططات'],
    [`عدد القياسات المسجلة: ${filteredMeasurements.length}`, '', `تاريخ التصدير: ${new Date().toISOString()}`],
    [''],
    [
      'م',
      'المخطط / اللوحة',
      'الدور / الطابق',
      'فئة الأعمال',
      'اسم العنصر المقاس',
      'نوع الأداة',
      'الكمية المحسوبة',
      'الوحدة',
      'المعامل',
      'العمق / الارتفاع (م)',
      'سعر الوحدة (درهم)',
      'إجمالي التكلفة (درهم)',
      'ملاحظات هندسية'
    ],
  ];

  const sheetLookup = new Map(sheets.map(s => [s.id, s]));

  filteredMeasurements.forEach((m, idx) => {
    const s = sheetLookup.get(m.sheetId);
    const cat = TAKEOFF_CATEGORIES[m.category];
    measurementsData.push([
      idx + 1,
      s?.title || m.sheetId,
      s?.floor || '-',
      cat?.nameAr || m.category,
      m.name,
      m.toolType,
      m.isDeduction ? -m.quantity : m.quantity,
      m.unit,
      m.multiplier || 1,
      m.heightOrDepth || '-',
      m.totalUnitRate,
      m.isDeduction ? -m.totalCost : m.totalCost,
      m.notes || ''
    ]);
  });

  const wsDetails = XLSX.utils.aoa_to_sheet(measurementsData);
  wsDetails['!cols'] = [
    { wch: 6 },
    { wch: 30 },
    { wch: 15 },
    { wch: 24 },
    { wch: 36 },
    { wch: 12 },
    { wch: 14 },
    { wch: 8 },
    { wch: 8 },
    { wch: 14 },
    { wch: 16 },
    { wch: 18 },
    { wch: 30 }
  ];
  XLSX.utils.book_append_sheet(wb, wsDetails, 'سجل القياسات التفصيلي');

  const rateData: (string | number)[][] = [
    ['مكتبة أسعار البنود المرجعية - دولة الإمارات (الشارقة ودبي)'],
    [''],
    [
      'كود البند',
      'فئة الأعمال',
      'توصيف البند (عربي)',
      'توصيف البند (English)',
      'الوحدة',
      'سعر المواد (درهم)',
      'سعر المصنعية (درهم)',
      'سعر المعدات (درهم)',
      'إجمالي سعر الوحدة (درهم)',
      'ملاحظات'
    ],
  ];

  rates.forEach((r) => {
    const cat = TAKEOFF_CATEGORIES[r.category];
    rateData.push([
      r.code,
      cat?.nameAr || r.category,
      r.descriptionAr,
      r.descriptionEn,
      r.unit,
      r.materialRate,
      r.laborRate,
      r.equipmentRate || 0,
      r.totalUnitRate,
      r.notes || ''
    ]);
  });

  const wsRates = XLSX.utils.aoa_to_sheet(rateData);
  wsRates['!cols'] = [
    { wch: 14 },
    { wch: 24 },
    { wch: 38 },
    { wch: 38 },
    { wch: 10 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 20 },
    { wch: 30 }
  ];
  XLSX.utils.book_append_sheet(wb, wsRates, 'مكتبة الأسعار المرجعية');

  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = `Al-Bunyan_Takeoff_BOQ_${dateStr}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates an uncorrupted, crisp Arabic RTL Quantity Takeoff PDF Report
 * using an isolated high-contrast printable DOM container + html2canvas + jsPDF.
 */
export async function exportTakeoffToPdf(
  projectName: string,
  measurements: TakeoffMeasurement[],
  sheets: DrawingSheet[],
  overheadPct: number = 10,
  profitPct: number = 15,
  vatPct: number = 5,
  options: BoqFilterOptions = {}
): Promise<void> {
  const { items, summary } = calculateBoqAndSummary(measurements, overheadPct, profitPct, vatPct, options);
  const fileName = `Al-Bunyan_Takeoff_Report_${Date.now()}.pdf`;

  if (typeof document !== 'undefined') {
    const containerId = 'bunyan-takeoff-pdf-render-host';
    const existing = document.getElementById(containerId);
    if (existing) existing.remove();

    const host = document.createElement('div');
    host.id = containerId;
    host.dir = 'rtl';
    host.style.position = 'fixed';
    host.style.left = '-10000px';
    host.style.top = '0';
    host.style.width = '1020px';
    host.style.backgroundColor = '#ffffff';
    host.style.color = '#0f172a';
    host.style.padding = '32px';
    host.style.fontFamily = "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif";
    host.style.zIndex = '-1';

    const rowsHtml = items
      .map(
        (item, idx) => `
          <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'}; border-bottom:1px solid #cbd5e1;">
            <td style="padding:8px; text-align:center; font-family:monospace;">${idx + 1}</td>
            <td style="padding:8px; font-weight:700; color:#0e7490;">${escapeHtml(item.categoryNameAr)}</td>
            <td style="padding:8px; font-weight:600;">${escapeHtml(item.description)}</td>
            <td style="padding:8px; text-align:center;">${escapeHtml(item.unit)}</td>
            <td style="padding:8px; text-align:center; font-family:monospace; font-weight:700;">${item.quantity.toLocaleString('en-US')}</td>
            <td style="padding:8px; text-align:center; font-family:monospace;">${item.totalUnitRate.toLocaleString('en-US')}</td>
            <td style="padding:8px; text-align:left; font-family:monospace; font-weight:800; color:#047857;">${item.totalAmount.toLocaleString('en-US')} د.إ</td>
          </tr>
        `
      )
      .join('');

    host.innerHTML = `
      <div style="background:#0f172a; color:#ffffff; padding:20px 24px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
        <div>
          <div style="font-size:20px; font-weight:800;">منظومة بنيان — تقرير جدول الكميات والمواصفات (BOQ)</div>
          <div style="font-size:12px; color:#94a3b8; margin-top:4px;">AL-BUNYAN CONSTRUCTION TAKEOFF & VALUATION REPORT</div>
        </div>
        <div style="text-align:left; font-size:12px; color:#cbd5e1;">
          <div>التاريخ: ${new Date().toLocaleDateString('en-GB')}</div>
          <div>اللوحات: ${sheets.length} | البنود: ${measurements.length}</div>
        </div>
      </div>

      <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:14px 18px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div style="font-size:11px; color:#64748b; font-weight:700;">المشروع الإنشائي</div>
          <div style="font-size:16px; font-weight:800; color:#0f172a;">${escapeHtml(projectName || 'مشروع بنيان الإنشائي')}</div>
        </div>
        <div style="text-align:left;">
          <div style="font-size:11px; color:#64748b; font-weight:700;">الإجمالي التقديري للعقد</div>
          <div style="font-size:18px; font-weight:900; color:#059669; font-family:monospace;">${summary.grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} د.إ</div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:20px;">
        <div style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:8px; padding:10px;">
          <div style="font-size:11px; color:#475569; font-weight:700;">الأعمال المباشرة</div>
          <div style="font-size:14px; font-weight:800; font-family:monospace;">${summary.subtotal.toLocaleString('en-US')} د.إ</div>
        </div>
        <div style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:8px; padding:10px;">
          <div style="font-size:11px; color:#475569; font-weight:700;">المصاريف الإدارية (${overheadPct}%)</div>
          <div style="font-size:14px; font-weight:800; font-family:monospace;">${summary.overheadAmount.toLocaleString('en-US')} د.إ</div>
        </div>
        <div style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:8px; padding:10px;">
          <div style="font-size:11px; color:#475569; font-weight:700;">الأرباح (${profitPct}%)</div>
          <div style="font-size:14px; font-weight:800; font-family:monospace;">${summary.profitAmount.toLocaleString('en-US')} د.إ</div>
        </div>
        <div style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:8px; padding:10px;">
          <div style="font-size:11px; color:#475569; font-weight:700;">الضريبة VAT (${vatPct}%)</div>
          <div style="font-size:14px; font-weight:800; font-family:monospace;">${summary.vatAmount.toLocaleString('en-US')} د.إ</div>
        </div>
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:12px; border:1px solid #cbd5e1;">
        <thead>
          <tr style="background:#1e293b; color:#ffffff;">
            <th style="padding:10px; text-align:center;">م</th>
            <th style="padding:10px; text-align:right;">التخصص</th>
            <th style="padding:10px; text-align:right;">بيان الأعمال</th>
            <th style="padding:10px; text-align:center;">الوحدة</th>
            <th style="padding:10px; text-align:center;">الكمية</th>
            <th style="padding:10px; text-align:center;">سعر الوحدة</th>
            <th style="padding:10px; text-align:left;">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="7" style="padding:16px; text-align:center; color:#64748b;">لا توجد بنود حصر كميات مسجلة لهذا المشروع.</td></tr>'}
        </tbody>
      </table>
    `;

    document.body.appendChild(host);

    try {
      const canvas = await html2canvas(host, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: 1020,
        onclone: (clonedDoc) => {
          sanitizeClonedDocForHtml2Canvas(clonedDoc, containerId);
        },
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgH = (pdfW * canvas.height) / Math.max(1, canvas.width);

      let heightLeft = imgH;
      let position = 0;
      pdf.addImage(imgData, 'JPEG', 0, position, pdfW, imgH);
      heightLeft -= pdfH;

      while (heightLeft > 5) {
        position -= pdfH;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfW, imgH);
        heightLeft -= pdfH;
      }

      const blobUrl = URL.createObjectURL(pdf.output('blob'));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        link.remove();
        URL.revokeObjectURL(blobUrl);
      }, 500);
      return;
    } catch (err) {
      console.warn('Arabic HTML->PDF export fell back to jsPDF:', err);
    } finally {
      host.remove();
    }
  }

  // Fallback ASCII-safe jsPDF summary (non-DOM or fallback path)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text('AL-BUNYAN CONSTRUCTION TAKEOFF BOQ REPORT', 14, 18);
  doc.setFontSize(10);
  doc.text(`Items: ${items.length} | Contract Estimate: AED ${summary.grandTotal.toLocaleString('en-US')}`, 14, 28);
  doc.save(fileName);
}

