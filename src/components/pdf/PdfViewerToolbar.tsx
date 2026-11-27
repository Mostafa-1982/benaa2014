import React, { useRef } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCw,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Upload,
  Download,
  Printer,
  Search,
  Hand,
  MousePointer,
  Layers,
  FileText,
  Compass,
} from 'lucide-react';
import { PdfFitMode, PdfToolMode } from './types';

interface PdfViewerToolbarProps {
  currentPage: number;
  numPages: number;
  scale: number;
  rotation: number;
  fitMode: PdfFitMode;
  toolMode: PdfToolMode;
  isThumbnailOpen: boolean;
  isFullscreen: boolean;
  searchQuery: string;
  isSearching: boolean;
  showTextLayer: boolean;
  showAnnotationLayer: boolean;

  onPrevPage: () => void;
  onNextPage: () => void;
  onJumpToPage: (page: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onSetScale: (scale: number) => void;
  onSetFitMode: (mode: PdfFitMode) => void;
  onRotateCw: () => void;
  onRotateCcw: () => void;
  onToggleThumbnails: () => void;
  onToggleFullscreen: () => void;
  onSetToolMode: (mode: PdfToolMode) => void;
  onSearchChange: (q: string) => void;
  onToggleSearch: () => void;
  onToggleTextLayer: () => void;
  onToggleAnnotationLayer: () => void;
  onUploadFile: (file: File) => void;
  onDownload: () => void;
  onPrint: () => void;
  onLoadSample: (type: 'arch_a1' | 'struct_a0' | 'spec_book') => void;
}

export const PdfViewerToolbar: React.FC<PdfViewerToolbarProps> = ({
  currentPage,
  numPages,
  scale,
  fitMode,
  toolMode,
  isThumbnailOpen,
  isFullscreen,
  searchQuery,
  isSearching,
  showTextLayer,
  showAnnotationLayer,

  onPrevPage,
  onNextPage,
  onJumpToPage,
  onZoomIn,
  onZoomOut,
  onSetScale,
  onSetFitMode,
  onRotateCw,
  onRotateCcw,
  onToggleThumbnails,
  onToggleFullscreen,
  onSetToolMode,
  onSearchChange,
  onToggleSearch,
  onToggleTextLayer,
  onToggleAnnotationLayer,
  onUploadFile,
  onDownload,
  onPrint,
  onLoadSample,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  const zoomPercent = Math.round(scale * 100);

  return (
    <div className="w-full bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] text-slate-800 dark:text-slate-200 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 select-none">
      {/* 1. File Management, Sidebar Toggle & Engineering Drawings */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          onClick={onToggleThumbnails}
          className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
            isThumbnailOpen
              ? 'bg-amber-50 dark:bg-[#1B263B] text-[#9C742E] dark:text-[#C9A24D] border-[#B48A3E]/50'
              : 'bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#2B3B58]'
          }`}
          title="عرض / إخفاء مصغرات اللوحات (Thumbnails)"
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">المصغرات</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileInput}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="h-8 px-3 rounded-lg bg-[#0B1220] hover:bg-[#1E293B] dark:bg-[#C9A24D] dark:text-[#0B1220] dark:hover:bg-[#D8B566] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title="تحميل مخطط PDF من جهازك"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">تحميل PDF</span>
        </button>

        <select
          onChange={(e) => {
            if (e.target.value) {
              onLoadSample(e.target.value as any);
              e.target.value = '';
            }
          }}
          defaultValue=""
          className="h-8 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg text-xs text-slate-800 dark:text-slate-200 px-2.5 font-medium cursor-pointer focus:outline-none focus:border-[#B48A3E]"
          title="اختيار مخطط هندسي نموذجي فوري"
        >
          <option value="" disabled>المخططات الهندسية النموذجية...</option>
          <option value="arch_a1">مخطط فيلا الشارقة المعماري (A1)</option>
          <option value="struct_a0">مخطط القواعد والأساسات الإنشائي (A0)</option>
          <option value="spec_book">دفتر المواصفات الفنية (25 صفحة اختبار)</option>
        </select>
      </div>

      {/* 2. Page Navigation */}
      <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0E1729] p-0.5 rounded-lg border border-slate-200 dark:border-[#223049]">
        <button
          onClick={onPrevPage}
          disabled={currentPage <= 1}
          className="p-1.5 rounded-md hover:bg-white dark:hover:bg-[#1B263B] disabled:opacity-30 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          title="الصفحة السابقة"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-1 text-xs px-1 font-mono tabular-nums">
          <input
            type="number"
            min={1}
            max={numPages || 1}
            value={currentPage}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!isNaN(val) && val >= 1 && val <= numPages) {
                onJumpToPage(val);
              }
            }}
            className="w-10 h-6 bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-[#2B3B58] rounded text-center text-xs font-bold font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E]"
          />
          <span className="text-slate-400">/</span>
          <span className="text-slate-600 dark:text-slate-300 min-w-[20px] text-center font-bold">{numPages || 1}</span>
        </div>

        <button
          onClick={onNextPage}
          disabled={currentPage >= numPages}
          className="p-1.5 rounded-md hover:bg-white dark:hover:bg-[#1B263B] disabled:opacity-30 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          title="الصفحة التالية"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3. Zoom & Fit Presets */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#0E1729] p-0.5 rounded-lg border border-slate-200 dark:border-[#223049]">
          <button
            onClick={onZoomOut}
            className="p-1.5 rounded-md hover:bg-white dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="تصغير (-)"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <select
            value={zoomPercent}
            onChange={(e) => onSetScale(parseInt(e.target.value, 10) / 100)}
            className="h-6 bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#2B3B58] rounded text-xs font-bold font-mono tabular-nums text-slate-800 dark:text-slate-200 px-1.5 cursor-pointer focus:outline-none text-center"
          >
            <option value={25}>25%</option>
            <option value={50}>50%</option>
            <option value={75}>75%</option>
            <option value={100}>100%</option>
            <option value={125}>125%</option>
            <option value={150}>150%</option>
            <option value={200}>200%</option>
            <option value={300}>300%</option>
            <option value={400}>400%</option>
          </select>

          <button
            onClick={onZoomIn}
            className="p-1.5 rounded-md hover:bg-white dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="تكبير (+)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#0E1729] p-0.5 rounded-lg border border-slate-200 dark:border-[#223049]">
          <button
            onClick={() => onSetFitMode('width')}
            className={`h-6 px-2.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
              fitMode === 'width'
                ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="ملاءمة مع عرض الشاشة"
          >
            عرض
          </button>
          <button
            onClick={() => onSetFitMode('page')}
            className={`h-6 px-2.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
              fitMode === 'page'
                ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="ملاءمة كامل الصفحة في الشاشة"
          >
            كامل الصفحة
          </button>
        </div>

        <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#0E1729] p-0.5 rounded-lg border border-slate-200 dark:border-[#223049]">
          <button
            onClick={onRotateCcw}
            className="p-1.5 rounded-md hover:bg-white dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="تدوير 90° عكس عقارب الساعة"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRotateCw}
            className="p-1.5 rounded-md hover:bg-white dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="تدوير 90° مع عقارب الساعة"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#0E1729] p-0.5 rounded-lg border border-slate-200 dark:border-[#223049]">
          <button
            onClick={() => onSetToolMode('pan')}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              toolMode === 'pan'
                ? 'bg-[#0B1220] text-white dark:bg-[#C9A24D] dark:text-[#0B1220]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="وضع التحريك باليد (Pan)"
          >
            <Hand className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSetToolMode('select')}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              toolMode === 'select'
                ? 'bg-[#0B1220] text-white dark:bg-[#C9A24D] dark:text-[#0B1220]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="وضع تحديد ونسخ النصوص (Select Text)"
          >
            <MousePointer className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4. Search, Layers, Print, Download, Fullscreen */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {isSearching ? (
          <div className="flex items-center bg-slate-50 dark:bg-[#0E1729] border border-[#B48A3E] rounded-lg px-2 h-8 gap-1.5">
            <Search className="w-3.5 h-3.5 text-[#B48A3E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="بحث بالنص..."
              className="bg-transparent border-none text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none w-28 sm:w-36"
              autoFocus
            />
            <button
              onClick={onToggleSearch}
              className="text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs p-0.5 cursor-pointer"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={onToggleSearch}
            className="h-8 w-8 rounded-lg bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-[#2B3B58] flex items-center justify-center transition-colors cursor-pointer"
            title="بحث في نصوص المخطط (Ctrl+F)"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          onClick={onToggleTextLayer}
          className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
            showTextLayer
              ? 'bg-amber-50 dark:bg-[#1B263B] border-[#B48A3E]/60 text-[#9C742E] dark:text-[#C9A24D]'
              : 'bg-slate-50 dark:bg-[#0E1729] border-slate-300 dark:border-[#2B3B58] text-slate-400'
          }`}
          title={showTextLayer ? 'طبقة النصوص مفعلة' : 'طبقة النصوص معطلة'}
        >
          <FileText className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onToggleAnnotationLayer}
          className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
            showAnnotationLayer
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400'
              : 'bg-slate-50 dark:bg-[#0E1729] border-slate-300 dark:border-[#2B3B58] text-slate-400'
          }`}
          title={showAnnotationLayer ? 'طبقة القياسات والتعليقات مفعلة' : 'طبقة القياسات معطلة'}
        >
          <Compass className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-[#223049] mx-0.5" />

        <button
          onClick={onPrint}
          className="h-8 w-8 rounded-lg bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-[#2B3B58] flex items-center justify-center transition-colors cursor-pointer"
          title="طباعة المخطط الهندسي"
        >
          <Printer className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onDownload}
          className="h-8 w-8 rounded-lg bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-[#2B3B58] flex items-center justify-center transition-colors cursor-pointer"
          title="تنزيل ملف PDF الأصلي"
        >
          <Download className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onToggleFullscreen}
          className="h-8 w-8 rounded-lg bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-[#2B3B58] flex items-center justify-center transition-colors cursor-pointer"
          title={isFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
