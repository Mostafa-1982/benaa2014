import React, { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { getStandardPaperFormat } from './samplePdfGenerator';
import { FileText, Loader2, X } from 'lucide-react';

interface PdfThumbnailSidebarProps {
  pdfDocument: PDFDocumentProxy;
  numPages: number;
  currentPage: number;
  onSelectPage: (pageNumber: number) => void;
  isOpen: boolean;
  onToggle: () => void;
}

interface ThumbnailItemProps {
  pdfDocument: PDFDocumentProxy;
  pageNumber: number;
  isSelected: boolean;
  onClick: () => void;
}

const ThumbnailItem: React.FC<ThumbnailItemProps> = ({
  pdfDocument,
  pageNumber,
  isSelected,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const [isRendered, setIsRendered] = useState(false);
  const [paperFormat, setPaperFormat] = useState<string>('');
  const [dimensionsMm, setDimensionsMm] = useState<string>('');

  useEffect(() => {
    let isCancelled = false;
    const el = containerRef.current;
    if (!el) return;

    const renderThumbnail = async () => {
      try {
        const page = await pdfDocument.getPage(pageNumber);
        if (isCancelled) return;

        const viewport = page.getViewport({ scale: 1 });
        const formatInfo = getStandardPaperFormat(viewport.width, viewport.height);
        setPaperFormat(formatInfo.format);
        setDimensionsMm(`${formatInfo.widthMm}×${formatInfo.heightMm}mm`);

        const thumbWidth = 120;
        const thumbScale = thumbWidth / viewport.width;
        const thumbViewport = page.getViewport({ scale: thumbScale });

        const canvas = canvasRef.current;
        if (!canvas || isCancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(thumbViewport.width);
        canvas.height = Math.floor(thumbViewport.height);

        const task = page.render({
          canvasContext: ctx,
          viewport: thumbViewport,
          canvas,
        });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;

        if (!isCancelled) {
          setIsRendered(true);
        }
      } catch {
        // Thumbnail cancelled or load error
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isRendered) {
          void renderThumbnail();
        }
      },
      { rootMargin: '200px 0px' }
    );

    observer.observe(el);

    return () => {
      isCancelled = true;
      observer.disconnect();
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
        renderTaskRef.current = null;
      }
    };
  }, [pdfDocument, pageNumber, isRendered]);

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      className={`group cursor-pointer rounded-xl p-2 transition-colors flex flex-col items-center gap-1.5 ${
        isSelected
          ? 'bg-amber-50 dark:bg-[#1B263B] border-2 border-[#B48A3E] dark:border-[#C9A24D]'
          : 'bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#162033] border border-slate-200 dark:border-[#223049]'
      }`}
    >
      <div className="relative w-full min-h-[140px] bg-white dark:bg-[#0B1220] rounded-lg overflow-hidden flex items-center justify-center border border-slate-200 dark:border-[#223049]">
        <canvas ref={canvasRef} className="max-w-full h-auto block rounded shadow-xs" />
        {!isRendered && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100/70 dark:bg-[#0B1220]/70">
            <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
          </div>
        )}
        {paperFormat && paperFormat !== 'Custom' && (
          <span className="absolute top-1 start-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#0B1220]/85 text-[#C9A24D] font-mono">
            {paperFormat}
          </span>
        )}
      </div>

      <div className="w-full flex items-center justify-between text-[11px] px-1 text-slate-500 dark:text-slate-400">
        <span
          className={`font-bold font-mono tabular-nums ${
            isSelected ? 'text-[#9C742E] dark:text-[#C9A24D]' : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          #{pageNumber}
        </span>
        {dimensionsMm && (
          <span className="text-[10px] font-mono tabular-nums opacity-75 truncate">{dimensionsMm}</span>
        )}
      </div>
    </div>
  );
};

export const PdfThumbnailSidebar: React.FC<PdfThumbnailSidebarProps> = ({
  pdfDocument,
  numPages,
  currentPage,
  onSelectPage,
  isOpen,
  onToggle,
}) => {
  if (!isOpen) return null;

  return (
    <aside className="w-48 bg-white dark:bg-[#111A2E] border-e border-slate-200 dark:border-[#223049] flex flex-col h-full select-none shrink-0">
      <div className="h-11 px-3 border-b border-slate-200 dark:border-[#223049] flex items-center justify-between bg-slate-50 dark:bg-[#0E1729]">
        <div className="flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">المصغرات ({numPages})</span>
        </div>
        <button
          onClick={onToggle}
          className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 rounded hover:bg-slate-200/70 dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
          title="إخفاء لوحة المصغرات"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 custom-scrollbar">
        {Array.from({ length: numPages }, (_, i) => i + 1).map((pg) => (
          <ThumbnailItem
            key={pg}
            pdfDocument={pdfDocument}
            pageNumber={pg}
            isSelected={currentPage === pg}
            onClick={() => onSelectPage(pg)}
          />
        ))}
      </div>
    </aside>
  );
};
