import React from 'react';
import {
  TakeoffToolType,
  TakeoffCategory,
  DrawingSheet,
} from '../../types/takeoff';
import { Project } from '../../types';
import { TAKEOFF_CATEGORIES } from '../../data/takeoffSampleData';
import {
  MousePointer,
  Hand,
  Ruler,
  Maximize,
  Box,
  Hash,
  Scissors,
  FileSpreadsheet,
  FileText,
  SlidersHorizontal,
  ChevronDown,
  Download,
  Plus,
  Building2,
} from 'lucide-react';

interface TakeoffToolbarProps {
  activeTool: TakeoffToolType;
  onChangeTool: (tool: TakeoffToolType) => void;
  activeCategory: TakeoffCategory;
  onChangeCategory: (category: TakeoffCategory) => void;
  sheets: DrawingSheet[];
  activeSheetId: string;
  onChangeSheet: (sheetId: string) => void;
  isBoqOpen: boolean;
  onToggleBoq: () => void;
  onOpenRateLibrary: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onUploadDrawing: () => void;
  onOpenPdfViewer?: () => void;
  projects?: Project[];
  activeProjectId?: string;
  onChangeProject?: (projectId: string) => void;
}

export const TakeoffToolbar: React.FC<TakeoffToolbarProps> = ({
  activeTool,
  onChangeTool,
  activeCategory,
  onChangeCategory,
  sheets,
  activeSheetId,
  onChangeSheet,
  isBoqOpen,
  onToggleBoq,
  onOpenRateLibrary,
  onExportExcel,
  onExportPdf,
  onUploadDrawing,
  onOpenPdfViewer,
  projects,
  activeProjectId,
  onChangeProject,
}) => {
  const activeCategoryInfo = TAKEOFF_CATEGORIES[activeCategory] || TAKEOFF_CATEGORIES.concrete;

  const tools: { id: TakeoffToolType; labelAr: string; labelEn: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'select', labelAr: 'تحديد', labelEn: 'Select', icon: MousePointer },
    { id: 'pan', labelAr: 'تحريك', labelEn: 'Pan', icon: Hand },
    { id: 'calibrate', labelAr: 'معايرة المقياس', labelEn: 'Calibrate', icon: Ruler },
    { id: 'linear', labelAr: 'أطوال (م.ط)', labelEn: 'Linear (m)', icon: Ruler },
    { id: 'area', labelAr: 'مساحة (م²)', labelEn: 'Area (m²)', icon: Maximize },
    { id: 'volume', labelAr: 'حجم (م³)', labelEn: 'Volume (m³)', icon: Box },
    { id: 'count', labelAr: 'عدّ وحصر (عدد)', labelEn: 'Count (Units)', icon: Hash },
    { id: 'deduction', labelAr: 'خصم فراغ', labelEn: 'Deduct Void', icon: Scissors },
  ];

  return (
    <div className="w-full bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] p-2 sm:px-3 flex flex-wrap items-center justify-between gap-2 text-slate-800 dark:text-slate-200 select-none">
      {/* Left: Project + Sheet + Measurement Drawing Tools */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {projects && projects.length > 0 && onChangeProject && (
          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58]">
            <Building2 className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
            <select
              value={activeProjectId || ''}
              onChange={(e) => onChangeProject(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-900 dark:text-slate-100 max-w-[180px] focus:outline-none cursor-pointer"
              title="تبديل المشروع النشط لحصر الكميات"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-white dark:bg-[#111A2E] text-slate-900 dark:text-slate-100">
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Active Sheet Selector */}
        <div className="relative">
          <select
            value={activeSheetId}
            onChange={(e) => onChangeSheet(e.target.value)}
            disabled={sheets.length === 0}
            className="h-8 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100 ps-2.5 pe-7 appearance-none focus:outline-none focus:border-[#B48A3E] transition-colors cursor-pointer disabled:opacity-60"
          >
            {sheets.length === 0 ? (
              <option value="">لا توجد لوحات مرفقة</option>
            ) : (
              sheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sheetNumber ? `[${s.sheetNumber}] ` : ''}
                  {s.title} ({s.floor})
                </option>
              ))
            )}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2 top-2.5 pointer-events-none" />
        </div>

        {/* Upload Drawing */}
        <button
          onClick={onUploadDrawing}
          className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2B3B58] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title="تحميل مخطط PDF أو صورة هندسية"
        >
          <Plus className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
          <span className="hidden sm:inline">إضافة مخطط</span>
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-[#223049] mx-0.5 hidden sm:block" />

        {/* Interactive Takeoff Tool Buttons */}
        <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] gap-0.5 flex-wrap">
          {tools.map((t) => {
            const Icon = t.icon;
            const isActive = activeTool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onChangeTool(t.id)}
                className={`flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0B1220] text-white dark:bg-[#C9A24D] dark:text-[#0B1220] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-[#1B263B]'
                }`}
                title={t.labelEn}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">{t.labelAr}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Category & Rates & BOQ & Export */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] text-xs">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: activeCategoryInfo.color }}
          />
          <select
            value={activeCategory}
            onChange={(e) => onChangeCategory(e.target.value as TakeoffCategory)}
            className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold text-xs focus:outline-none cursor-pointer"
          >
            {Object.values(TAKEOFF_CATEGORIES).map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-white dark:bg-[#111A2E] text-slate-900 dark:text-slate-100">
                {cat.nameAr}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={onOpenRateLibrary}
          className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2B3B58] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title="مكتبة الأسعار وتكاليف المواد والمصنعيات"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
          <span className="hidden lg:inline">مكتبة الأسعار</span>
        </button>

        {onOpenPdfViewer && (
          <button
            onClick={onOpenPdfViewer}
            className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] hover:bg-slate-100 dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2B3B58] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title="فتح عارض PDF الهندسي المتقدم"
          >
            <FileText className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>عارض PDF الهندسي</span>
          </button>
        )}

        <button
          onClick={onToggleBoq}
          className={`flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
            isBoqOpen
              ? 'bg-[#B48A3E] text-white border-[#B48A3E] dark:bg-[#C9A24D] dark:text-[#0B1220] dark:border-[#C9A24D]'
              : 'bg-slate-50 dark:bg-[#0E1729] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#2B3B58] hover:bg-slate-100 dark:hover:bg-[#1B263B]'
          }`}
          title="عرض جدول الكميات والتسعير (BOQ Table)"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>جدول الكميات BOQ</span>
        </button>

        <button
          onClick={onExportExcel}
          className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title="تصدير جدول الكميات إلى ملف Excel (.xlsx)"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Excel</span>
        </button>

        <button
          onClick={onExportPdf}
          className="h-8 px-2.5 rounded-lg bg-[#0B1220] hover:bg-[#1E293B] dark:bg-[#F1F5F9] dark:text-[#0B1220] dark:hover:bg-white text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title="تصدير تقرير الحصر الهندسي الرسمي PDF"
        >
          <FileText className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">تقرير PDF</span>
        </button>
      </div>
    </div>
  );
};
