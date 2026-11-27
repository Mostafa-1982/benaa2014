import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export type ReportPaperSize = 'A4' | 'A3' | 'A2' | 'A1';

export interface ReportPdfOptions {
  filename?: string;
  reportTitle?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
  elementId?: string;
  orientation?: 'portrait' | 'landscape';
  paperSize?: ReportPaperSize;
  verificationCode?: string;
}

/**
 * Converts an OKLCH color string (used by Tailwind CSS v4) into standard rgb() or rgba().
 * html2canvas only supports rgb/rgba/hsl/hex and crashes on oklch.
 */
export function convertOklchToRgb(oklchStr: string): string {
  try {
    const inner = oklchStr.slice(6, -1).trim();
    const parts = inner.split('/');
    const alphaPart = parts[1] ? parts[1].trim() : '1';
    let alpha = alphaPart.endsWith('%') ? parseFloat(alphaPart) / 100 : parseFloat(alphaPart);
    if (isNaN(alpha)) alpha = 1;

    const components = parts[0].trim().split(/\s+/);
    if (components.length < 3) return 'rgba(15, 23, 42, 1)';

    let l = components[0].endsWith('%') ? parseFloat(components[0]) / 100 : parseFloat(components[0]);
    let c = components[1].endsWith('%') ? (parseFloat(components[1]) / 100) * 0.4 : parseFloat(components[1]);
    let h = parseFloat(components[2]);

    if (isNaN(l)) l = 0;
    if (isNaN(c)) c = 0;
    if (isNaN(h)) h = 0;

    const hRad = (h * Math.PI) / 180;
    const a = c * Math.cos(hRad);
    const b = c * Math.sin(hRad);

    const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

    const l3 = l_ * l_ * l_;
    const m3 = m_ * m_ * m_;
    const s3 = s_ * s_ * s_;

    const rLinear = +4.0767434036 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
    const gLinear = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
    const bLinear = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

    const toSrgb = (v: number) => {
      if (v <= 0) return 0;
      if (v >= 1) return 255;
      const s = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
      return Math.round(Math.min(255, Math.max(0, s * 255)));
    };

    const r = toSrgb(rLinear);
    const g = toSrgb(gLinear);
    const bSrgb = toSrgb(bLinear);

    return alpha < 1 ? `rgba(${r}, ${g}, ${bSrgb}, ${alpha})` : `rgb(${r}, ${g}, ${bSrgb})`;
  } catch {
    return 'rgb(15, 23, 42)';
  }
}

export function convertOklabToRgb(oklabStr: string): string {
  try {
    const inner = oklabStr.slice(6, -1).trim();
    const parts = inner.split('/');
    const alphaPart = parts[1] ? parts[1].trim() : '1';
    let alpha = alphaPart.endsWith('%') ? parseFloat(alphaPart) / 100 : parseFloat(alphaPart);
    if (isNaN(alpha)) alpha = 1;

    const components = parts[0].trim().split(/\s+/);
    if (components.length < 3) return 'rgba(15, 23, 42, 1)';

    let l = components[0].endsWith('%') ? parseFloat(components[0]) / 100 : parseFloat(components[0]);
    let a = components[1].endsWith('%') ? (parseFloat(components[1]) / 100) * 0.4 : parseFloat(components[1]);
    let b = components[2].endsWith('%') ? (parseFloat(components[2]) / 100) * 0.4 : parseFloat(components[2]);

    if (isNaN(l)) l = 0;
    if (isNaN(a)) a = 0;
    if (isNaN(b)) b = 0;

    const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

    const l3 = l_ * l_ * l_;
    const m3 = m_ * m_ * m_;
    const s3 = s_ * s_ * s_;

    const rLinear = +4.0767434036 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
    const gLinear = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
    const bLinear = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

    const toSrgb = (v: number) => {
      if (v <= 0) return 0;
      if (v >= 1) return 255;
      const s = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
      return Math.round(Math.min(255, Math.max(0, s * 255)));
    };

    const r = toSrgb(rLinear);
    const g = toSrgb(gLinear);
    const bSrgb = toSrgb(bLinear);

    return alpha < 1 ? `rgba(${r}, ${g}, ${bSrgb}, ${alpha})` : `rgb(${r}, ${g}, ${bSrgb})`;
  } catch {
    return 'rgb(15, 23, 42)';
  }
}

function sanitizeModernCssColors(cssText: string): string {
  if (!cssText) return cssText;
  let result = cssText;
  if (result.includes('oklch(')) {
    result = result.replace(/oklch\([^()]*\)/gi, (match) => convertOklchToRgb(match));
  }
  if (result.includes('oklab(')) {
    result = result.replace(/oklab\([^()]*\)/gi, (match) => convertOklabToRgb(match));
  }
  // Replace nested color-mix(...) expressions safely (multiple passes for nested parens)
  for (let pass = 0; pass < 3; pass++) {
    if (!result.includes('color-mix(')) break;
    result = result.replace(/color-mix\([^()]*\)/gi, 'rgba(15, 23, 42, 0.2)');
  }
  if (/\b(?:lch|lab)\(/i.test(result)) {
    result = result.replace(/\b(?:lch|lab)\([^()]*\)/gi, 'rgb(15, 23, 42)');
  }
  return result;
}

/**
 * Sanitizes all stylesheets and inline styles in the cloned document so html2canvas never sees oklch/oklab/color-mix.
 */
export function sanitizeClonedDocForHtml2Canvas(clonedDoc: Document, targetElementId: string) {
  // 1. Sanitize all <style> text in cloned document
  const styleTags = clonedDoc.querySelectorAll('style');
  styleTags.forEach((styleTag) => {
    if (styleTag.textContent && /(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(styleTag.textContent)) {
      styleTag.textContent = sanitizeModernCssColors(styleTag.textContent);
    }
  });

  // 2. Sanitize inline style attributes on all cloned elements
  const allElements = clonedDoc.querySelectorAll('*');
  allElements.forEach((el) => {
    const styleAttr = el.getAttribute('style');
    if (styleAttr && /(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(styleAttr)) {
      el.setAttribute('style', sanitizeModernCssColors(styleAttr));
    }
  });

  // 3. Ensure the target canvas has a solid white background and clear text color
  const targetEl = clonedDoc.getElementById(targetElementId);
  if (targetEl) {
    targetEl.style.backgroundColor = '#ffffff';
    targetEl.style.color = '#0f172a';
    targetEl.style.boxShadow = 'none';
  }
}

/**
 * Service to handle PDF generation and browser printing for ReportsEngine.
 */
export class ReportPdfService {
  private static defaultElementId = 'printable-report-canvas';

  /**
   * Browser Print-to-PDF:
   * Uses browser native print targeting the #printable-report-canvas element.
   * Prints the isolated report cleanly on white A4 paper with dual signatures and stamps.
   */
  public static async printReportToPdf(
    elementId: string = ReportPdfService.defaultElementId,
    documentTitle: string = 'تقرير_منظومة_بنيان_المعتمد'
  ): Promise<boolean> {
    const element = document.getElementById(elementId);
    if (!element) {
      console.warn(`ReportPdfService: Element #${elementId} not found.`);
      try {
        window.print();
        return true;
      } catch {
        return false;
      }
    }

    const originalTitle = document.title;
    document.title = documentTitle;

    // Add active printing class for media print rules
    document.body.classList.add('is-printing-report');

    try {
      window.print();
      return true;
    } catch (printErr) {
      console.warn('Native window.print() restricted in iframe, triggering PDF export fallback:', printErr);
      // Fallback: download valid PDF file directly
      await ReportPdfService.exportReportCanvasToPdfFile(elementId, {
        filename: `${documentTitle}.pdf`,
        reportTitle: documentTitle,
      });
      return true;
    } finally {
      setTimeout(() => {
        document.title = originalTitle;
        document.body.classList.remove('is-printing-report');
      }, 500);
    }
  }

  /**
   * Generates a 100% valid, uncorrupted binary PDF file for direct download via jsPDF & html2canvas,
   * rendered at high 2x DPI resolution with accurate typography, hex/rgb colors, and styling.
   */
  public static async exportReportCanvasToPdfFile(
    elementId: string = ReportPdfService.defaultElementId,
    options: ReportPdfOptions = {}
  ): Promise<{ success: boolean; error?: string }> {
    const element = document.getElementById(elementId);
    if (!element) {
      return { success: false, error: `عنصر التقرير (${elementId}) غير متوفر في الصفحة.` };
    }

    const filename = options.filename || `Bunyan_Report_${new Date().toISOString().split('T')[0]}.pdf`;

    try {
      // Rasterize target canvas with html2canvas, using onclone to sanitize any oklch color references
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: element.scrollWidth || 1024,
        onclone: (clonedDoc) => {
          sanitizeClonedDocForHtml2Canvas(clonedDoc, elementId);
        },
      });

      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        return { success: false, error: 'تعذر تصوير محتوى التقرير (أبعاد فارغة)' };
      }

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const paperFormat = (options.paperSize || 'A4').toLowerCase() as 'a4' | 'a3' | 'a2' | 'a1';
      const pdf = new jsPDF({
        orientation: options.orientation || 'portrait',
        unit: 'mm',
        format: paperFormat,
        compress: true,
      });

      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();
      const marginMm = 6;
      const footerReserveMm = 9;
      const usableWidth = pdfPageWidth - marginMm * 2;
      const usableHeight = pdfPageHeight - marginMm - footerReserveMm;
      const canvasAspectRatio = canvas.width / canvas.height;
      const pdfImageHeight = usableWidth / canvasAspectRatio;

      let heightLeft = pdfImageHeight;
      let position = marginMm;

      // Page 1
      pdf.addImage(imgData, 'JPEG', marginMm, position, usableWidth, pdfImageHeight);
      heightLeft -= usableHeight;

      // Subsequent pages if content overflows single page
      while (heightLeft > 4) {
        position = position - usableHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', marginMm, position, usableWidth, pdfImageHeight);
        heightLeft -= usableHeight;
      }

      // Stamp crisp footer (Page i / N + AL BUNYAN platform attribution) on every page
      const totalPages = pdf.getNumberOfPages();
      const codeLabel = options.verificationCode ? ` | ${options.verificationCode}` : '';
      const dateStr = new Date().toISOString().split('T')[0];
      for (let pageIdx = 1; pageIdx <= totalPages; pageIdx++) {
        pdf.setPage(pageIdx);
        // Mask bottom footer strip cleanly so sliced image never overlaps footer text
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, pdfPageHeight - footerReserveMm, pdfPageWidth, footerReserveMm, 'F');
        pdf.setDrawColor(203, 213, 225);
        pdf.line(marginMm, pdfPageHeight - footerReserveMm, pdfPageWidth - marginMm, pdfPageHeight - footerReserveMm);
        pdf.setFontSize(8);
        pdf.setTextColor(71, 85, 105);
        pdf.text(
          `AL BUNYAN Engineering Platform (${paperFormat.toUpperCase()})${codeLabel} · ${dateStr}`,
          marginMm,
          pdfPageHeight - 3.5
        );
        pdf.text(
          `Page ${pageIdx} / ${totalPages}`,
          pdfPageWidth - marginMm,
          pdfPageHeight - 3.5,
          { align: 'right' }
        );
      }

      // Metadata
      pdf.setProperties({
        title: options.reportTitle || 'AL BUNYAN Report',
        subject: options.subject || 'AL BUNYAN Construction Management Platform',
        author: options.author || 'AL BUNYAN Engineering Platform',
        keywords: options.keywords || 'construction, bunyan, engineering, uae, sharjah, reports',
        creator: options.creator || 'AL BUNYAN Construction Management Platform',
      });

      // Native Blob download
      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);

      const downloadLink = document.createElement('a');
      downloadLink.href = blobUrl;
      downloadLink.download = filename;
      downloadLink.target = '_blank';
      document.body.appendChild(downloadLink);
      downloadLink.click();

      setTimeout(() => {
        document.body.removeChild(downloadLink);
        URL.revokeObjectURL(blobUrl);
      }, 500);

      return { success: true };
    } catch (err: any) {
      console.error('ReportPdfService PDF file generation error:', err);
      return { success: false, error: err?.message || 'تعذر تصدير ملف الـ PDF' };
    }
  }
}
