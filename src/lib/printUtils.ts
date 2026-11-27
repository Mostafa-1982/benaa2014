import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { sanitizeClonedDocForHtml2Canvas, ReportPaperSize } from '../services/reportPdfService';
import { escapeHtmlText } from './integrationStore';

export interface ExportPdfOptions {
  filename?: string;
  reportTitle?: string;
  author?: string;
  paperSize?: ReportPaperSize;
  orientation?: 'portrait' | 'landscape';
}

/**
 * Robust cross-iframe printing utility that prints a clean, isolated document.
 */
export function triggerPrint(
  elementId: string,
  docTitle: string = 'Document',
  paperSize: ReportPaperSize = 'A4',
  orientation: 'portrait' | 'landscape' = 'portrait'
): boolean {
  const safeDocTitle = escapeHtmlText(docTitle);
  const element = document.getElementById(elementId);
  if (!element) {
    console.warn(`Print failed: Element with ID "${elementId}" not found. Falling back to window.print()`);
    try {
      window.print();
      return true;
    } catch (e) {
      console.error('window.print() failed:', e);
      return false;
    }
  }

  // Collect active style tags and font links
  let stylesAndLinks = '';
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach(el => {
    stylesAndLinks += el.outerHTML;
  });

  const customPrintStyles = `
    <style>
      @page {
        size: ${paperSize} ${orientation};
        margin: 10mm;
      }
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        box-sizing: border-box !important;
      }
      html, body {
        background: #ffffff !important;
        color: #0f172a !important;
        margin: 0 !important;
        padding: 0 !important;
        font-family: 'Cairo', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif !important;
      }
      .no-print {
        display: none !important;
      }
      .print-page {
        box-shadow: none !important;
        border: none !important;
        width: 100% !important;
        max-width: 100% !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      #printable-pdf-boq, #printable-pdf-boq * {
        background-color: transparent !important;
        color: #0f172a !important;
        border-color: #cbd5e1 !important;
        box-shadow: none !important;
      }
      #printable-pdf-boq {
        background-color: #ffffff !important;
        overflow: visible !important;
      }
      #printable-pdf-boq .hidden {
        display: block !important;
      }
      #printable-pdf-boq thead tr {
        background-color: #f1f5f9 !important;
      }
    </style>
  `;

  try {
    // Remove any previous print iframes
    const oldIframe = document.getElementById('bunyan-print-frame');
    if (oldIframe) {
      oldIframe.remove();
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'bunyan-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document;
    if (frameDoc) {
      frameDoc.open();
      frameDoc.write(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
          <head>
            <meta charset="utf-8">
            <title>${safeDocTitle}</title>
            ${stylesAndLinks}
            ${customPrintStyles}
          </head>
          <body>
            ${element.outerHTML}
          </body>
        </html>
      `);
      frameDoc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (iframeErr) {
          console.warn('Iframe print restricted by browser, triggering window.print():', iframeErr);
          window.print();
        }
      }, 400);

      return true;
    }
  } catch (err) {
    console.warn('Dedicated print frame error, falling back to window.print():', err);
  }

  // Fallback
  try {
    window.print();
    return true;
  } catch (e) {
    console.error('All print methods failed:', e);
    return false;
  }
}

/**
 * Generates an authentic, 100% valid, uncorrupted binary PDF using html2canvas & jsPDF.
 * Uses a real binary Blob so it can be opened by any PDF reader without damage errors.
 */
export async function exportElementToPdf(
  elementId: string,
  options: ExportPdfOptions = {}
): Promise<{ success: boolean; error?: string }> {
  const element = document.getElementById(elementId);
  if (!element) {
    return { success: false, error: `العنصر المطلوب تصديره (${elementId}) غير موجود` };
  }

  const filename = options.filename || `Bunyan_Document_${new Date().toISOString().split('T')[0]}.pdf`;

  try {
    // Capture the target element with html2canvas with white background & high scale
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: element.scrollWidth,
      onclone: (clonedDoc) => {
        sanitizeClonedDocForHtml2Canvas(clonedDoc, elementId);
      },
    });

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      return {
        success: false,
        error: 'تعذر تصوير العنصر إلى PDF لأن أبعاده فارغة — يرجى التأكد من ظهور المستند قبل التصدير.',
      };
    }

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF({
      orientation: options.orientation || 'portrait',
      unit: 'mm',
      format: (options.paperSize || 'A4').toLowerCase() as 'a4' | 'a3' | 'a2' | 'a1',
      compress: true,
    });

    const pdfPageWidth = pdf.internal.pageSize.getWidth();
    const pdfPageHeight = pdf.internal.pageSize.getHeight();
    const canvasAspectRatio = canvas.width / canvas.height;
    const pdfImageHeight = pdfPageWidth / canvasAspectRatio;

    let heightLeft = pdfImageHeight;
    let position = 0;

    // First page
    pdf.addImage(imgData, 'JPEG', 0, position, pdfPageWidth, pdfImageHeight);
    heightLeft -= pdfPageHeight;

    // Additional pages if needed
    while (heightLeft > 5) {
      position = position - pdfPageHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, pdfPageWidth, pdfImageHeight);
      heightLeft -= pdfPageHeight;
    }

    // Set PDF document metadata
    if (options.reportTitle) {
      pdf.setProperties({
        title: options.reportTitle,
        subject: 'منظومة بنيان - إدارة المشاريع الإنشائية',
        author: options.author || 'منظومة بنيان لإدارة المقاولات والمشاريع الإنشائية',
        keywords: 'construction, bunyan, engineering, uae, sharjah',
        creator: 'Bunyan Construction Management Platform',
      });
    }

    // CRITICAL: Convert to real binary Blob to guarantee valid PDF bytes (%PDF-1.4 ...)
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
    console.error('PDF generation error:', err);
    return { success: false, error: err?.message || 'فشل توليد وتصدير ملف الـ PDF' };
  }
}
