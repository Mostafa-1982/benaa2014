import * as pdfjsLib from 'pdfjs-dist';

let workerConfigured = false;

/**
 * Configures PDF.js worker URL safely in browser environments without
 * breaking Node test imports or triggering mixed static/dynamic Vite warnings.
 */
export async function ensurePdfWorker(): Promise<typeof pdfjsLib> {
  if (typeof window !== 'undefined' && !workerConfigured) {
    workerConfigured = true;
    try {
      const mod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        mod.default || `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    } catch (err) {
      console.warn('PDF.js worker initialization fallback', err);
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    }
  }
  return pdfjsLib;
}

if (typeof window !== 'undefined') {
  void ensurePdfWorker();
}

export { pdfjsLib };
