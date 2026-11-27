import React, { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ensurePdfWorker, pdfjsLib } from '../../lib/pdfWorkerConfig';
import { extractIdbDocId, loadDocumentBytes, saveDocumentBlob } from '../../lib/documentStorage';
import { Loader2, FileWarning, Upload } from 'lucide-react';

interface PdfCanvasSheetProps {
  fileUrl: string;
  pageNumber?: number;
  width: number;
  height: number;
}

export const PdfCanvasSheet: React.FC<PdfCanvasSheetProps> = ({
  fileUrl,
  pageNumber = 1,
  width,
  height,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reattachInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missingIdbDocId, setMissingIdbDocId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    let loadedDoc: PDFDocumentProxy | null = null;

    const renderPdfOnCanvas = async () => {
      setIsLoading(true);
      setError(null);
      setMissingIdbDocId(null);

      try {
        let param: { data: Uint8Array } | { url: string };
        const idbDocId = extractIdbDocId(fileUrl);

        if (idbDocId) {
          const bytes = await loadDocumentBytes(idbDocId);
          if (isCancelled) return;
          if (!bytes || bytes.length === 0) {
            setMissingIdbDocId(idbDocId);
            setError('ملف PDF غير متوفر في التخزين المحلي لهذا المتصفح (IndexedDB).');
            setIsLoading(false);
            return;
          }
          param = { data: bytes.slice() };
        } else if (fileUrl.startsWith('data:')) {
          const commaIdx = fileUrl.indexOf(',');
          const base64Part = commaIdx >= 0 ? fileUrl.slice(commaIdx + 1) : '';
          if (!base64Part) {
            setError('بيانات ملف PDF غير مكتملة.');
            setIsLoading(false);
            return;
          }
          const binaryStr = atob(base64Part);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          param = { data: bytes };
        } else {
          param = { url: fileUrl };
        }

        await ensurePdfWorker();
        const loadingTask = pdfjsLib.getDocument(param);
        const doc = await loadingTask.promise;
        loadedDoc = doc;
        if (isCancelled) return;

        const targetPage = Math.min(Math.max(1, pageNumber), doc.numPages);
        const page = await doc.getPage(targetPage);
        if (isCancelled) return;

        const viewport = page.getViewport({ scale: 1 });
        const scaleX = width / viewport.width;
        const scaleY = height / viewport.height;
        const fitScale = Math.min(scaleX, scaleY);
        const scaledViewport = page.getViewport({ scale: fitScale });

        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
        canvas.width = Math.floor(scaledViewport.width * dpr);
        canvas.height = Math.floor(scaledViewport.height * dpr);
        canvas.style.width = `${Math.floor(scaledViewport.width)}px`;
        canvas.style.height = `${Math.floor(scaledViewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        await page.render({
          canvasContext: ctx,
          viewport: scaledViewport,
          canvas,
        }).promise;

        if (!isCancelled) {
          setIsLoading(false);
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.error('PdfCanvasSheet render error', err);
          setError(err?.message || 'Error loading PDF sheet');
          setIsLoading(false);
        }
      }
    };

    renderPdfOnCanvas();

    return () => {
      isCancelled = true;
      if (loadedDoc) {
        (loadedDoc as any).destroy?.();
      }
    };
  }, [fileUrl, pageNumber, width, height, reloadTick]);

  const handleReattachPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !missingIdbDocId) return;
    const saved = await saveDocumentBlob(missingIdbDocId, file);
    if (saved) {
      setReloadTick((t) => t + 1);
    }
    e.target.value = '';
  };

  return (
    <div
      style={{ width, height }}
      className="relative flex items-center justify-center bg-white shadow-inner overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block pointer-events-none" />

      {isLoading && (
        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-slate-200">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <span className="text-xs font-bold">جارِ تصيير مخطط PDF بالدقة الكاملة...</span>
        </div>
      )}

      {error && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 bg-slate-950/90 p-6 flex flex-col items-center justify-center text-center gap-3 text-slate-200"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <FileWarning className="w-6 h-6" />
          </div>
          <div className="max-w-md space-y-1">
            <p className="text-sm font-bold text-amber-300">
              {missingIdbDocId
                ? 'المخطط المحلي غير موجود في ذاكرة هذا المتصفح'
                : 'تعذر تصيير صفحة PDF'}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">{error}</p>
            {missingIdbDocId && (
              <p className="text-[11px] font-mono text-slate-500 pt-0.5">
                Ref: {missingIdbDocId}
              </p>
            )}
          </div>
          {missingIdbDocId && (
            <>
              <input
                ref={reattachInputRef}
                type="file"
                accept="application/pdf"
                onChange={handleReattachPdf}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => reattachInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>إعادة ربط ملف PDF المحلي</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
