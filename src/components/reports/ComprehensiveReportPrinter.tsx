import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { COMPANY_PROFILE } from '../../translations';
import { OFFICIAL_BRAND_LOGO_URL } from '../common/MetallicLogo';
import { ReportPdfService, ReportPaperSize } from '../../services/reportPdfService';
import { Project } from '../../types';
import {
  INTEGRATION_EVENT_TAKEOFF_UPDATED,
  INTEGRATION_EVENT_BIM_UPDATED,
} from '../../lib/integrationStore';
import {
  computePolygonMetrics,
  computeSetbackPolygon,
  classifyGisReliability,
} from '../../lib/gisSurveyEngine';
import {
  REPORT_TEMPLATES,
  ReportCategory,
  ReportTemplateType,
  ReportApprovalStatus,
  SavedReportSnapshot,
  buildReportDataset,
  readSavedReports,
  saveReportSnapshot,
  deleteSavedReportSnapshot,
  determineApprovalTransitionAllowed,
  buildCsvContent,
  buildXlsxWorkbook,
} from './reportCatalog';
import * as XLSX from 'xlsx';
import {
  Printer,
  Download,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Check,
  Search,
  Bookmark,
  FolderOpen,
  Trash2,
  RotateCcw,
  Lock,
} from 'lucide-react';

export type { ReportTemplateType };

const PAPER_DIMENSIONS_PX: Record<ReportPaperSize, { portrait: number; landscape: number; label: string }> = {
  A4: { portrait: 794, landscape: 1123, label: 'A4 (210×297mm)' },
  A3: { portrait: 1020, landscape: 1380, label: 'A3 (297×420mm)' },
  A2: { portrait: 1200, landscape: 1580, label: 'A2 (420×594mm)' },
  A1: { portrait: 1360, landscape: 1760, label: 'A1 (594×841mm)' },
};

export const ComprehensiveReportPrinter: React.FC = () => {
  const { language, projects, selectedProject, setSelectedProject, governmentTransactions, currentUser } = useApp();
  const isRtlApp = language === 'ar';

  // Category, Search & Active Template
  const [activeCategory, setActiveCategory] = useState<'all' | ReportCategory>('all');
  const [templateQuery, setTemplateQuery] = useState<string>('');
  const [activeTemplate, setActiveTemplate] = useState<ReportTemplateType>('master_registry');
  const [currentProject, setCurrentProject] = useState<Project | null>(() => selectedProject || projects[0] || null);
  const [storageVersion, setStorageVersion] = useState(0);

  // Filters
  const [govFilterScope, setGovFilterScope] = useState<'project' | 'all'>('project');
  const [registryRegionFilter, setRegistryRegionFilter] = useState<string>('all');
  const [registryStatusFilter, setRegistryStatusFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Print & Paper Configuration
  const [paperSize, setPaperSize] = useState<ReportPaperSize>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [reportLang, setReportLang] = useState<'ar' | 'en'>(language);
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [showLetterhead, setShowLetterhead] = useState<boolean>(true);
  const [showStamps, setShowStamps] = useState<boolean>(true);
  const [showQrCode, setShowQrCode] = useState<boolean>(true);
  const [watermark, setWatermark] = useState<'official' | 'draft' | 'none'>('official');
  const [previewZoom, setPreviewZoom] = useState<number>(100);

  // Approval Governance & Saved Snapshots
  const [manualApprovalOverride, setManualApprovalOverride] = useState<ReportApprovalStatus | null>(null);
  const [savedReports, setSavedReports] = useState<SavedReportSnapshot[]>(() => readSavedReports());
  const [showSavedDrawer, setShowSavedDrawer] = useState<boolean>(false);
  const [savedSearchQuery, setSavedSearchQuery] = useState<string>('');
  const [savedApprovalFilter, setSavedApprovalFilter] = useState<'all' | ReportApprovalStatus>('all');
  const [openedSnapshot, setOpenedSnapshot] = useState<SavedReportSnapshot | null>(null);

  // Export & Feedback
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingExcel, setIsExportingExcel] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const reportCanvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReportLang(language);
  }, [language]);

  useEffect(() => {
    const bump = () => setStorageVersion((v) => v + 1);
    window.addEventListener(INTEGRATION_EVENT_TAKEOFF_UPDATED, bump);
    window.addEventListener(INTEGRATION_EVENT_BIM_UPDATED, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(INTEGRATION_EVENT_TAKEOFF_UPDATED, bump);
      window.removeEventListener(INTEGRATION_EVENT_BIM_UPDATED, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  useEffect(() => {
    if (selectedProject) {
      const fresh = projects.find((p) => p.id === selectedProject.id) || selectedProject;
      setCurrentProject(fresh);
    } else if (currentProject) {
      const fresh = projects.find((p) => p.id === currentProject.id) || projects[0] || null;
      setCurrentProject(fresh);
    } else if (projects.length > 0) {
      setCurrentProject(projects[0]);
    }
  }, [selectedProject, projects]);

  const activeMeta = useMemo(
    () => REPORT_TEMPLATES.find((tpl) => tpl.id === activeTemplate) || REPORT_TEMPLATES[0],
    [activeTemplate]
  );

  // Switch default orientation on template change unless inspecting saved snapshot
  const handleSelectTemplate = (id: ReportTemplateType) => {
    setOpenedSnapshot(null);
    setManualApprovalOverride(null);
    setActiveTemplate(id);
    const meta = REPORT_TEMPLATES.find((tpl) => tpl.id === id);
    if (meta) {
      setOrientation(meta.defaultOrientation);
    }
  };

  const liveDataset = useMemo(() => {
    return buildReportDataset({
      templateId: activeTemplate,
      projects,
      currentProject,
      governmentTransactions,
      regionFilter: registryRegionFilter,
      statusFilter: registryStatusFilter,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      govScope: govFilterScope,
    });
  }, [
    activeTemplate,
    projects,
    currentProject,
    governmentTransactions,
    registryRegionFilter,
    registryStatusFilter,
    fromDate,
    toDate,
    govFilterScope,
    storageVersion,
  ]);

  const activeDataset = openedSnapshot ? openedSnapshot.dataset : liveDataset;
  const effectiveIsRtl = reportLang === 'ar';

  const effectiveApprovalStatus: ReportApprovalStatus = useMemo(() => {
    if (openedSnapshot) return openedSnapshot.approvalStatus;
    if (manualApprovalOverride) {
      const check = determineApprovalTransitionAllowed(manualApprovalOverride, liveDataset);
      return check.allowed ? manualApprovalOverride : check.finalStatus;
    }
    return liveDataset.recommendedStatus;
  }, [openedSnapshot, manualApprovalOverride, liveDataset]);

  const handleChangeApprovalStatus = (nextStatus: ReportApprovalStatus) => {
    if (openedSnapshot) return;
    const check = determineApprovalTransitionAllowed(nextStatus, liveDataset);
    if (!check.allowed) {
      setManualApprovalOverride(check.finalStatus);
      setFeedback({
        text: isRtlApp ? check.reasonAr || 'تعذر الاعتماد النهائي' : check.reasonEn || 'Cannot approve unverified data',
        type: 'error',
      });
      setTimeout(() => setFeedback(null), 4500);
      return;
    }
    setManualApprovalOverride(nextStatus);
  };

  const verificationCode = useMemo(() => {
    if (openedSnapshot) return openedSnapshot.verificationCode;
    const seed = `${activeTemplate}-${currentProject?.id || 'PORTFOLIO'}-${projects.length}-${paperSize}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return `BNY-${hash.toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`;
  }, [openedSnapshot, activeTemplate, currentProject?.id, projects.length, paperSize]);

  const visibleTemplates = useMemo(() => {
    const q = templateQuery.trim().toLowerCase();
    return REPORT_TEMPLATES.filter((tpl) => {
      const catOk = activeCategory === 'all' || tpl.category === activeCategory;
      const qOk =
        !q ||
        tpl.titleAr.toLowerCase().includes(q) ||
        tpl.titleEn.toLowerCase().includes(q) ||
        tpl.descAr.toLowerCase().includes(q) ||
        tpl.id.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [activeCategory, templateQuery]);

  const filteredSavedSnapshots = useMemo(() => {
    const q = savedSearchQuery.trim().toLowerCase();
    return savedReports.filter((snap) => {
      const matchCat = activeCategory === 'all' || snap.category === activeCategory;
      const matchApp = savedApprovalFilter === 'all' || snap.approvalStatus === savedApprovalFilter;
      const matchQ =
        !q ||
        snap.titleAr.toLowerCase().includes(q) ||
        snap.titleEn.toLowerCase().includes(q) ||
        snap.projectName.toLowerCase().includes(q) ||
        snap.projectCode.toLowerCase().includes(q) ||
        snap.verificationCode.toLowerCase().includes(q);
      return matchCat && matchApp && matchQ;
    });
  }, [savedReports, activeCategory, savedApprovalFilter, savedSearchQuery]);

  const categoryCounts = useMemo(
    () => ({
      all: REPORT_TEMPLATES.length,
      project: REPORT_TEMPLATES.filter((r) => r.category === 'project').length,
      engineering: REPORT_TEMPLATES.filter((r) => r.category === 'engineering').length,
      financial: REPORT_TEMPLATES.filter((r) => r.category === 'financial').length,
    }),
    []
  );

  // Print via Browser Native Dialog with dynamic paperSize + Page X / Y counter CSS
  const handlePrint = () => {
    const existingStyle = document.getElementById('print-orientation-style');
    if (existingStyle) existingStyle.remove();

    const styleEl = document.createElement('style');
    styleEl.id = 'print-orientation-style';
    styleEl.innerHTML = `
      @media print {
        @page {
          size: ${paperSize} ${orientation} !important;
          margin: ${orientation === 'landscape' ? '10mm 8mm 14mm 8mm' : '12mm 10mm 15mm 10mm'} !important;
          @bottom-center {
            content: "AL BUNYAN · Page " counter(page) " / " counter(pages);
            font-size: 8.5pt;
            color: #475569;
          }
        }
      }
    `;
    document.head.appendChild(styleEl);

    window.print();

    setTimeout(() => {
      styleEl.remove();
    }, 2500);
  };

  // High-Resolution jsPDF Export supporting A4/A3/A2/A1 + Page X / Y footers
  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setFeedback({
      text: isRtlApp
        ? `جاري توليد ملف PDF (${paperSize} ${orientation === 'landscape' ? 'أفقي' : 'عمودي'})...`
        : `Generating ${paperSize} PDF document...`,
      type: 'info',
    });

    const codeSlug = (openedSnapshot?.projectCode || currentProject?.code || 'PORTFOLIO').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `AL_BUNYAN_${activeDataset.templateId}_${codeSlug}_${paperSize}_${new Date().toISOString().split('T')[0]}.pdf`;

    const result = await ReportPdfService.exportReportCanvasToPdfFile('printable-report-canvas', {
      filename,
      reportTitle: `${activeDataset.titleEn} - ${currentProject?.nameEn || currentProject?.name || 'AL BUNYAN'}`,
      author: COMPANY_PROFILE.platformFullNameEn,
      orientation,
      paperSize,
      verificationCode,
    });

    if (result.success) {
      setFeedback({
        text: isRtlApp ? `تم تصدير ملف PDF (${paperSize}) بنجاح!` : `${paperSize} PDF exported successfully!`,
        type: 'success',
      });
    } else {
      setFeedback({ text: result.error || 'PDF export failed', type: 'error' });
    }
    setTimeout(() => setFeedback(null), 3500);
    setIsExportingPdf(false);
  };

  // Excel (.xlsx) Export across all 17 reports
  const handleExportExcel = () => {
    setIsExportingExcel(true);
    try {
      const wb = buildXlsxWorkbook(activeDataset, effectiveIsRtl);
      const codeSlug = (openedSnapshot?.projectCode || currentProject?.code || 'PORTFOLIO').replace(/[^a-zA-Z0-9_-]/g, '_');
      XLSX.writeFile(wb, `AL_BUNYAN_${activeDataset.templateId}_${codeSlug}_${new Date().toISOString().split('T')[0]}.xlsx`);
      setFeedback({ text: isRtlApp ? 'تم تصدير ملف Excel (.xlsx) بنجاح!' : 'Excel (.xlsx) exported!', type: 'success' });
    } catch {
      setFeedback({ text: isRtlApp ? 'تعذر تصدير Excel' : 'Excel export failed', type: 'error' });
    }
    setTimeout(() => setFeedback(null), 3000);
    setIsExportingExcel(false);
  };

  // UTF-8 BOM CSV Export across all 17 reports
  const handleExportCsv = () => {
    try {
      const csv = buildCsvContent(activeDataset.columns, activeDataset.rows, effectiveIsRtl);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const codeSlug = (openedSnapshot?.projectCode || currentProject?.code || 'PORTFOLIO').replace(/[^a-zA-Z0-9_-]/g, '_');
      a.href = url;
      a.download = `AL_BUNYAN_${activeDataset.templateId}_${codeSlug}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 400);
      setFeedback({ text: isRtlApp ? 'تم تصدير ملف CSV (UTF-8) بنجاح!' : 'CSV (UTF-8) exported!', type: 'success' });
    } catch {
      setFeedback({ text: isRtlApp ? 'تعذر تصدير CSV' : 'CSV export failed', type: 'error' });
    }
    setTimeout(() => setFeedback(null), 3000);
  };

  // Save Snapshot for persistent history & re-opening
  const handleSaveSnapshot = () => {
    const snap: SavedReportSnapshot = {
      id: `REP-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      templateId: activeDataset.templateId,
      category: activeDataset.category,
      titleAr: activeDataset.titleAr,
      titleEn: activeDataset.titleEn,
      projectId: activeMeta.portfolioWide ? null : currentProject?.id || null,
      projectName: activeMeta.portfolioWide ? 'كافة مشاريع المنصة' : currentProject?.name || '—',
      projectCode: activeMeta.portfolioWide ? 'PORTFOLIO' : currentProject?.code || 'BNY',
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.name || 'Engineer',
      approvalStatus: effectiveApprovalStatus,
      paperSize,
      orientation,
      verificationCode,
      dataset: activeDataset,
    };
    const next = saveReportSnapshot(snap);
    setSavedReports(next);
    setFeedback({
      text: isRtlApp
        ? `تم حفظ نسخة التقرير "${snap.titleAr}" (${snap.verificationCode}) ويمكن إعادة فتحها لاحقاً.`
        : `Report snapshot "${snap.titleEn}" saved (${snap.verificationCode}).`,
      type: 'success',
    });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleReopenSnapshot = (snap: SavedReportSnapshot) => {
    setOpenedSnapshot(snap);
    setActiveTemplate(snap.templateId);
    setPaperSize(snap.paperSize);
    setOrientation(snap.orientation);
    setShowSavedDrawer(false);
    setFeedback({
      text: isRtlApp
        ? `تمت إعادة فتح نسخة محفوظة بتاريخ ${snap.createdAt.slice(0, 16).replace('T', ' ')}`
        : `Re-opened saved report from ${snap.createdAt.slice(0, 16).replace('T', ' ')}`,
      type: 'info',
    });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleDeleteSnapshot = (snapId: string) => {
    const next = deleteSavedReportSnapshot(snapId);
    setSavedReports(next);
    if (openedSnapshot?.id === snapId) {
      setOpenedSnapshot(null);
    }
  };

  const paperWidthPx =
    orientation === 'landscape'
      ? PAPER_DIMENSIONS_PX[paperSize].landscape
      : PAPER_DIMENSIONS_PX[paperSize].portrait;

  const approvalBadge =
    effectiveApprovalStatus === 'approved'
      ? {
          ar: 'معتمد نهائياً (APPROVED)',
          en: 'APPROVED',
          cls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        }
      : effectiveApprovalStatus === 'reviewed'
      ? {
          ar: 'تحت المراجعة الهندسية (REVIEWED)',
          en: 'REVIEWED',
          cls: 'bg-amber-100 text-amber-800 border-amber-300',
        }
      : {
          ar: 'مسودة فحص (DRAFT)',
          en: 'DRAFT',
          cls: 'bg-slate-200 text-slate-800 border-slate-300',
        };

  return (
    <div className="space-y-5">
      {/* =========================================================================
          UNIFIED CONTROL TOOLBAR (Hidden in Print via .no-print)
          ========================================================================= */}
      <div className="no-print space-y-4">
        {/* Header & Primary Exports */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#1B263B] border border-slate-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {isRtlApp
                  ? 'مركز التقارير الموحد ونظام الطباعة والتصدير (17 تقريراً)'
                  : 'Unified Reporting Center & Print Engine (17 Reports)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isRtlApp
                  ? 'تقارير المشاريع والهندسة والمالية المستخرجة مباشرة من بيانات المنصة الفعلية — مع معايرة أحجام A4 / A3 / A2 / A1'
                  : 'Project, Engineering & Financial reports driven directly by live platform data with A4 / A3 / A2 / A1 print support'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>{isRtlApp ? 'طباعة' : 'Print'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="h-9 px-3 rounded-lg text-xs font-semibold bg-[#0B1220] text-white hover:bg-[#1E293B] dark:bg-[#F1F5F9] dark:text-[#0B1220] dark:hover:bg-white transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {isExportingPdf ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Download className="w-4 h-4 shrink-0" />}
              <span>{isExportingPdf ? (isRtlApp ? 'جاري التوليد...' : 'Generating...') : `PDF (${paperSize})`}</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExportingExcel}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1729] hover:bg-slate-50 dark:hover:bg-[#162033] border border-slate-300 dark:border-[#2B3B58] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1729] hover:bg-slate-50 dark:hover:bg-[#162033] border border-slate-300 dark:border-[#2B3B58] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-700/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Bookmark className="w-4 h-4 shrink-0" />
              <span>{isRtlApp ? 'حفظ نسخة' : 'Save Snapshot'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSavedDrawer((v) => !v)}
              className={`h-9 px-3 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                showSavedDrawer
                  ? 'bg-[#B48A3E] text-white border-[#B48A3E]'
                  : 'text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1729] border-slate-300 dark:border-[#2B3B58]'
              }`}
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span>
                {isRtlApp ? `المحفوظة (${savedReports.length})` : `Saved (${savedReports.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Category Filter Bar & Search */}
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', labelAr: `جميع التقارير (${categoryCounts.all})`, labelEn: `All (${categoryCounts.all})` },
                { id: 'project', labelAr: `تقارير المشاريع (${categoryCounts.project})`, labelEn: `Projects (${categoryCounts.project})` },
                { id: 'engineering', labelAr: `التقارير الهندسية (${categoryCounts.engineering})`, labelEn: `Engineering (${categoryCounts.engineering})` },
                { id: 'financial', labelAr: `التقارير المالية (${categoryCounts.financial})`, labelEn: `Financial (${categoryCounts.financial})` },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeCategory === cat.id
                    ? 'bg-[#0B1220] text-white dark:bg-[#C9A24D] dark:text-[#0B1220]'
                    : 'bg-slate-100 dark:bg-[#0E1729] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1B263B]'
                }`}
              >
                {isRtlApp ? cat.labelAr : cat.labelEn}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={templateQuery}
              onChange={(e) => setTemplateQuery(e.target.value)}
              placeholder={isRtlApp ? 'بحث في قوالب التقارير (17)...' : 'Search 17 report templates...'}
              className="w-full h-8.5 ps-8 pe-3 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#B48A3E]"
            />
          </div>
        </div>

        {/* Saved Reports Drawer (when open) */}
        {showSavedDrawer && (
          <div className="p-4 rounded-xl bg-white dark:bg-[#111A2E] border border-[#B48A3E]/50 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-[#223049]">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
                <span>{isRtlApp ? 'سجل نسخ التقارير المحفوظة' : 'Saved Report Snapshots History'}</span>
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={savedSearchQuery}
                  onChange={(e) => setSavedSearchQuery(e.target.value)}
                  placeholder={isRtlApp ? 'بحث بالاسم أو رمز التحقق...' : 'Search saved snapshots...'}
                  className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] text-xs text-slate-900 dark:text-slate-100"
                />
                <select
                  value={savedApprovalFilter}
                  onChange={(e) => setSavedApprovalFilter(e.target.value as any)}
                  className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="all">{isRtlApp ? 'كافة حالات الاعتماد' : 'All Approval States'}</option>
                  <option value="approved">{isRtlApp ? 'معتمد (Approved)' : 'Approved'}</option>
                  <option value="reviewed">{isRtlApp ? 'مراجع (Reviewed)' : 'Reviewed'}</option>
                  <option value="draft">{isRtlApp ? 'مسودة (Draft)' : 'Draft'}</option>
                </select>
              </div>
            </div>

            {filteredSavedSnapshots.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {isRtlApp
                  ? 'لا توجد نسخ تقارير محفوظة مطابقة بعد. اضغط "حفظ نسخة" لحفظ أي تقرير وإعادة فتحه.'
                  : 'No saved report snapshots match. Click "Save Snapshot" to store any generated report.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredSavedSnapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex flex-col justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#9C742E] dark:text-[#C9A24D]">
                          {snap.verificationCode} · {snap.paperSize}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 dark:bg-[#1B263B] text-slate-800 dark:text-slate-200">
                          {snap.approvalStatus.toUpperCase()}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1">
                        {isRtlApp ? snap.titleAr : snap.titleEn}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {snap.projectName} ({snap.projectCode})
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        {snap.createdAt.slice(0, 16).replace('T', ' ')} · {snap.createdBy}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-[#1E2B44]">
                      <button
                        type="button"
                        onClick={() => handleReopenSnapshot(snap)}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        {isRtlApp ? 'إعادة فتح' : 'Re-open'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSnapshot(snap.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title={isRtlApp ? 'حذف النسخة' : 'Delete snapshot'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 17-Templates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {visibleTemplates.map((tpl) => {
            const isSelected = activeTemplate === tpl.id && !openedSnapshot;
            const catLabel =
              tpl.category === 'project'
                ? isRtlApp
                  ? 'مشاريع'
                  : 'Project'
                : tpl.category === 'engineering'
                ? isRtlApp
                  ? 'هندسي'
                  : 'Engineering'
                : isRtlApp
                ? 'مالي'
                : 'Financial';
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                className={`p-3 rounded-xl border text-start transition-colors flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-amber-50/70 dark:bg-[#1B263B] border-[#B48A3E] dark:border-[#C9A24D] text-slate-900 dark:text-slate-100'
                    : 'bg-white dark:bg-[#111A2E] border-slate-200 dark:border-[#223049] hover:border-slate-300 dark:hover:border-[#324464] text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-[#0E1729] text-slate-600 dark:text-slate-300">
                    {catLabel}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#9C742E] dark:text-[#C9A24D] shrink-0" />}
                </div>
                <div className="font-bold text-xs leading-snug">{isRtlApp ? tpl.titleAr : tpl.titleEn}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {isRtlApp ? tpl.descAr : tpl.descEn}
                </div>
              </button>
            );
          })}
        </div>

        {/* Detailed Controls Bar: Project, Date Range, Paper A4-A1, Orientation, RTL/LTR, Governance */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex flex-wrap items-center gap-3 text-xs">
          {/* Project Switcher */}
          {!activeMeta.portfolioWide && (
            <div className="flex items-center gap-2 min-w-[240px]">
              <span className="font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap">
                {isRtlApp ? 'المشروع:' : 'Project:'}
              </span>
              <select
                value={currentProject?.id || ''}
                onChange={(e) => {
                  const found = projects.find((p) => p.id === e.target.value);
                  if (found) {
                    setOpenedSnapshot(null);
                    setCurrentProject(found);
                    setSelectedProject(found);
                  }
                }}
                className="w-full h-8.5 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 text-xs text-slate-900 dark:text-slate-100 font-semibold"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Portfolio Filters */}
          {activeMeta.portfolioWide && (
            <>
              <select
                value={registryRegionFilter}
                onChange={(e) => setRegistryRegionFilter(e.target.value)}
                className="h-8.5 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">{isRtlApp ? `كافة المناطق (${projects.length})` : `All Sectors (${projects.length})`}</option>
                <option value="المدام">المدام وضواحيها</option>
                <option value="الصجعة">الصجعة الصناعية</option>
                <option value="البطايح والذيد">البطايح ومليحة والذيد</option>
                <option value="كلباء والشارقة">كلباء والشارقة</option>
              </select>

              <select
                value={registryStatusFilter}
                onChange={(e) => setRegistryStatusFilter(e.target.value)}
                className="h-8.5 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">{isRtlApp ? 'كافة الحالات' : 'All Statuses'}</option>
                <option value="under_construction">قيد التنفيذ</option>
                <option value="permitting">قيد الترخيص</option>
                <option value="suspended">موقوف</option>
                <option value="completed">منجز</option>
              </select>
            </>
          )}

          {/* Government scope switcher */}
          {activeTemplate === 'government' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
              <button
                type="button"
                onClick={() => setGovFilterScope('project')}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  govFilterScope === 'project' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
                }`}
              >
                {isRtlApp ? 'المشروع المحدد' : 'Selected Project'}
              </button>
              <button
                type="button"
                onClick={() => setGovFilterScope('all')}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  govFilterScope === 'all' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
                }`}
              >
                {isRtlApp ? 'كل المشاريع' : 'All Projects'}
              </button>
            </div>
          )}

          {/* Date Range Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{isRtlApp ? 'من:' : 'From:'}</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-8 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-[11px] font-mono text-slate-800 dark:text-slate-200"
            />
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{isRtlApp ? 'إلى:' : 'To:'}</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-8 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-[11px] font-mono text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Paper Size Selector: A4 / A3 / A2 / A1 */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
            {(['A4', 'A3', 'A2', 'A1'] as ReportPaperSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setPaperSize(sz)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-bold cursor-pointer ${
                  paperSize === sz
                    ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Orientation */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
            <button
              type="button"
              onClick={() => setOrientation('portrait')}
              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                orientation === 'portrait' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              Portrait
            </button>
            <button
              type="button"
              onClick={() => setOrientation('landscape')}
              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                orientation === 'landscape' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              Landscape
            </button>
          </div>

          {/* RTL / LTR Print Language */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
            <button
              type="button"
              onClick={() => setReportLang('ar')}
              className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                reportLang === 'ar' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              RTL
            </button>
            <button
              type="button"
              onClick={() => setReportLang('en')}
              className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                reportLang === 'en' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              LTR
            </button>
          </div>

          {/* Density */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
            <button
              type="button"
              onClick={() => setDensity('comfortable')}
              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                density === 'comfortable' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              {isRtlApp ? 'مريح' : 'Comfort'}
            </button>
            <button
              type="button"
              onClick={() => setDensity('compact')}
              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                density === 'compact' ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              {isRtlApp ? 'مدمج' : 'Compact'}
            </button>
          </div>

          {/* Governance Approval Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400">{isRtlApp ? 'اعتماد التقرير:' : 'Status:'}</span>
            <select
              value={effectiveApprovalStatus}
              disabled={Boolean(openedSnapshot)}
              onChange={(e) => handleChangeApprovalStatus(e.target.value as ReportApprovalStatus)}
              className="h-8 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="draft">{isRtlApp ? 'مسودة (Draft)' : 'Draft'}</option>
              <option value="reviewed">{isRtlApp ? 'مراجع (Reviewed)' : 'Reviewed'}</option>
              <option value="approved">{isRtlApp ? 'معتمد (Approved)' : 'Approved'}</option>
            </select>
          </div>

          {/* Visual toggles */}
          <label className="flex items-center gap-1 cursor-pointer text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={showLetterhead} onChange={(e) => setShowLetterhead(e.target.checked)} className="rounded accent-[#B48A3E]" />
            <span>{isRtlApp ? 'الترويسة' : 'Header'}</span>
          </label>
          <label className="flex items-center gap-1 cursor-pointer text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={showStamps} onChange={(e) => setShowStamps(e.target.checked)} className="rounded accent-[#B48A3E]" />
            <span>{isRtlApp ? 'الأختام' : 'Stamps'}</span>
          </label>
          <label className="flex items-center gap-1 cursor-pointer text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={showQrCode} onChange={(e) => setShowQrCode(e.target.checked)} className="rounded accent-[#B48A3E]" />
            <span>QR</span>
          </label>

          <select
            value={watermark}
            onChange={(e) => setWatermark(e.target.value as any)}
            className="h-8 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="official">{isRtlApp ? 'علامة مائية: رسمي' : 'Watermark: Official'}</option>
            <option value="draft">{isRtlApp ? 'علامة مائية: مسودة' : 'Watermark: Draft'}</option>
            <option value="none">{isRtlApp ? 'بدون علامة' : 'No Watermark'}</option>
          </select>

          <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 ms-auto">
            <button
              type="button"
              onClick={() => setPreviewZoom((z) => Math.max(70, z - 10))}
              className="w-7 h-7 rounded border border-slate-300 dark:border-[#2B3B58] font-mono cursor-pointer"
            >
              -
            </button>
            <span className="font-mono tabular-nums min-w-[38px] text-center">{previewZoom}%</span>
            <button
              type="button"
              onClick={() => setPreviewZoom((z) => Math.min(130, z + 10))}
              className="w-7 h-7 rounded border border-slate-300 dark:border-[#2B3B58] font-mono cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        {/* Opened Snapshot Banner */}
        {openedSnapshot && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-semibold text-amber-900 dark:text-amber-200">
              {isRtlApp
                ? `تتم الآن معاينة نسخة تقرير محفوظة بتاريخ ${openedSnapshot.createdAt.slice(0, 16).replace('T', ' ')} (${openedSnapshot.verificationCode})`
                : `Viewing archived report snapshot saved at ${openedSnapshot.createdAt.slice(0, 16).replace('T', ' ')} (${openedSnapshot.verificationCode})`}
            </div>
            <button
              type="button"
              onClick={() => setOpenedSnapshot(null)}
              className="px-3 py-1 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isRtlApp ? 'العودة للبيانات الحية' : 'Return to Live Data'}</span>
            </button>
          </div>
        )}

        {/* Feedback Toast */}
        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : feedback.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                : 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800'
            }`}
          >
            {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />}
            {feedback.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
            {feedback.type === 'info' && <Loader2 className="w-4 h-4 shrink-0 animate-spin text-sky-600" />}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* =========================================================================
          PRINTABLE WHITE PAPER CANVAS (#printable-report-canvas)
          ========================================================================= */}
      <div className="flex justify-center overflow-x-auto py-2">
        <div
          id="printable-report-canvas"
          ref={reportCanvasRef}
          dir={effectiveIsRtl ? 'rtl' : 'ltr'}
          style={{
            width: `${paperWidthPx}px`,
            maxWidth: '100%',
            zoom: previewZoom !== 100 ? `${previewZoom}%` : undefined,
          }}
          className={`print-page relative bg-white text-slate-900 border border-slate-300 shadow-2xl p-8 sm:p-10 transition-all select-text ${
            density === 'compact' ? 'text-[11px]' : 'text-xs'
          }`}
        >
          {/* Watermark */}
          {watermark !== 'none' && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0">
              <span className="text-[64px] sm:text-[88px] font-black uppercase text-slate-900/[0.03] select-none rotate-[-24deg] tracking-widest whitespace-nowrap">
                {watermark === 'official' && effectiveApprovalStatus === 'approved'
                  ? 'AL BUNYAN • APPROVED'
                  : 'AL BUNYAN • DRAFT'}
              </span>
            </div>
          )}

          <div className="relative z-10 space-y-5">
            {/* 1. Unified AL BUNYAN Header */}
            {showLetterhead && (
              <div className="print-avoid-break flex flex-col sm:flex-row sm:items-start justify-between pb-4 border-b-2 border-slate-900 gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#EAEEF3] border border-slate-300 shrink-0">
                    <img
                      src={OFFICIAL_BRAND_LOGO_URL}
                      alt="AL BUNYAN Official Logo"
                      className="w-full h-full object-contain block"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-2xl font-black text-slate-900 tracking-tight">
                        {effectiveIsRtl ? COMPANY_PROFILE.platformFullNameAr : COMPANY_PROFILE.platformFullNameEn}
                      </span>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-900 text-slate-100 border border-slate-300">
                        AL BUNYAN
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-700 mt-1">
                      {effectiveIsRtl ? COMPANY_PROFILE.taglineAr : COMPANY_PROFILE.taglineEn}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {effectiveIsRtl
                        ? 'منصة الإدارة الهندسية والمشاريع الإنشائية · دولة الإمارات العربية المتحدة'
                        : 'Unified Construction & Engineering Operations Platform · UAE'}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 text-[10px] text-slate-600 mt-1.5 font-mono">
                      <span dir="ltr">{COMPANY_PROFILE.phonesDisplay}</span>
                      <span>·</span>
                      <span>{COMPANY_PROFILE.email}</span>
                      <span>·</span>
                      <span>{PAPER_DIMENSIONS_PX[paperSize].label}</span>
                    </div>
                  </div>
                </div>

                {showQrCode && (
                  <div className="flex flex-col items-center p-2.5 rounded-xl border border-slate-300 bg-slate-50 text-center shrink-0">
                    <QrCode className="w-12 h-12 text-slate-900" />
                    <span className="text-[9px] font-mono font-extrabold text-slate-800 mt-1">{verificationCode}</span>
                    <span className="text-[8px] font-mono text-slate-500">{activeDataset.generatedAt.slice(0, 10)}</span>
                  </div>
                )}
              </div>
            )}

            {/* 2. Title & Approval Governance Banner */}
            <div className="print-avoid-break p-4 rounded-xl bg-slate-100 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase text-cyan-800">
                    {activeDataset.category.toUpperCase()} · {activeDataset.templateId.toUpperCase()}
                  </span>
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${approvalBadge.cls}`}>
                    {effectiveIsRtl ? approvalBadge.ar : approvalBadge.en}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
                  {effectiveIsRtl ? activeDataset.titleAr : activeDataset.titleEn}
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {effectiveIsRtl ? activeDataset.subtitleAr : activeDataset.subtitleEn}
                </p>
              </div>
              <div className="text-[10px] font-mono text-slate-600 shrink-0 space-y-0.5">
                <div>REF: {verificationCode}</div>
                <div>{activeDataset.generatedAt.slice(0, 16).replace('T', ' ')}</div>
                <div>{paperSize} · {orientation.toUpperCase()}</div>
              </div>
            </div>

            {/* 3. Source Attribution & Unverified Warning Banner */}
            <div className="print-avoid-break p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5 text-slate-700">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                <span className="font-bold">{effectiveIsRtl ? 'مصادر البيانات الفعلية:' : 'Verified Data Sources:'}</span>
                <span>{activeDataset.dataSources.join(' · ')}</span>
              </div>

              {activeDataset.hasUnverifiedData && (activeDataset.unverifiedReasonsAr.length > 0 || activeDataset.unverifiedReasonsEn.length > 0) && (
                <div className="p-2.5 rounded bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold">
                      {effectiveIsRtl
                        ? 'تنبيه الحوكمة والاعتماد (بيانات تتطلب مراجعة هندسية):'
                        : 'Governance Notice (Requires Engineering Review):'}
                    </div>
                    {(effectiveIsRtl ? activeDataset.unverifiedReasonsAr : activeDataset.unverifiedReasonsEn).map((r, i) => (
                      <div key={i}>• {r}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. KPI Summary Grid */}
            {activeDataset.kpis.length > 0 && (
              <div className="print-avoid-break grid grid-cols-2 sm:grid-cols-4 gap-3">
                {activeDataset.kpis.map((kpi, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-center">
                    <div className="text-[10px] text-slate-500 font-bold">
                      {effectiveIsRtl ? kpi.labelAr : kpi.labelEn}
                    </div>
                    <div
                      className={`text-base font-black font-mono tabular-nums mt-1 ${
                        kpi.tone === 'success'
                          ? 'text-emerald-700'
                          : kpi.tone === 'danger'
                          ? 'text-rose-700'
                          : kpi.tone === 'warning'
                          ? 'text-amber-700'
                          : kpi.tone === 'info'
                          ? 'text-cyan-800'
                          : 'text-slate-900'
                      }`}
                    >
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 5. Special GIS Boundary + Setback Polygon Visualization */}
            {activeDataset.templateId === 'gis_plot' && currentProject?.gisData && (() => {
              const gis = currentProject.gisData;
              const poly = computePolygonMetrics(gis.boundaryPoints || []);
              const setback = computeSetbackPolygon(gis.boundaryPoints || [], gis.setbacks);
              const rel = classifyGisReliability(gis);

              let outerPts = '';
              let innerPts = '';
              if (poly && gis.boundaryPoints && gis.boundaryPoints.length >= 3) {
                const spanX = Math.max(1, poly.spanXM);
                const spanY = Math.max(1, poly.spanYM);
                const scale = Math.min(260 / spanX, 150 / spanY);
                const ox = (320 - spanX * scale) / 2;
                const oy = (195 - spanY * scale) / 2;
                const toSvg = (pt: { x: number; y: number }) =>
                  `${(ox + (pt.x - poly.minX) * scale).toFixed(1)},${(195 - (oy + (pt.y - poly.minY) * scale)).toFixed(1)}`;
                outerPts = gis.boundaryPoints.map(toSvg).join(' ');
                if (setback?.fitsWithinPlot && setback.innerPolygon.length >= 3) {
                  innerPts = setback.innerPolygon.map(toSvg).join(' ');
                }
              }

              return (
                <div className="print-avoid-break p-4 rounded-xl border border-slate-300 bg-white flex flex-col items-center justify-center gap-2">
                  <div className="text-[11px] font-bold text-slate-700">
                    {effectiveIsRtl ? rel.labelAr : rel.labelEn}
                  </div>
                  {outerPts && poly ? (
                    <svg width="320" height="195" viewBox="0 0 320 195" className="border border-dashed border-slate-300 bg-slate-50 rounded">
                      <polygon points={outerPts} fill="#f8fafc" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
                      {innerPts && (
                        <polygon points={innerPts} fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.75" strokeDasharray="4 2" strokeLinejoin="round" />
                      )}
                      <text x="160" y="92" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0369a1">
                        {effectiveIsRtl ? `قطعة ${gis.plotNumber}` : `Plot ${gis.plotNumber}`} ({poly.areaSqM} m²)
                      </text>
                      <text
                        x="160"
                        y="110"
                        textAnchor="middle"
                        fontSize="9.5"
                        fill={setback?.fitsWithinPlot ? '#0284c7' : '#be123c'}
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {setback?.fitsWithinPlot
                          ? `${setback.netBuildableAreaSqM} m² (${setback.coverageRatioPct}%)`
                          : setback?.requiresHumanReview
                          ? 'HUMAN REVIEW REQUIRED'
                          : 'SETBACK EXCEEDS PLOT'}
                      </text>
                    </svg>
                  ) : (
                    <div className="text-xs text-slate-500 py-4 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>{effectiveIsRtl ? 'لا توجد نقاط مضلع مسجلة لهذه القطعة' : 'No boundary vertices recorded'}</span>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 6. Repeating-Header Report Data Table (Zero Clipped Text, Multi-page Safe) */}
            <div className="w-full">
              {activeDataset.rows.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-slate-600">
                  {effectiveIsRtl
                    ? 'لا توجد سجلات فعلية مطابقة لهذا التقرير حالياً (لا يتم اختلاق بيانات بديلة).'
                    : 'No real records available for this report yet (zero fabricated fallback rows).'}
                </div>
              ) : (
                <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
                  <thead className="bg-slate-100 text-slate-900 font-bold border-b-2 border-slate-400">
                    <tr>
                      {activeDataset.columns.map((col) => (
                        <th
                          key={col.key}
                          className={`p-2 border border-slate-300 break-words ${
                            col.align === 'center'
                              ? 'text-center'
                              : col.align === 'end'
                              ? 'text-end'
                              : 'text-start'
                          }`}
                        >
                          {effectiveIsRtl ? col.labelAr : col.labelEn}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {activeDataset.rows.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                        {activeDataset.columns.map((col) => {
                          const rawVal = row[col.key];
                          const displayVal =
                            typeof rawVal === 'number' ? rawVal.toLocaleString() : String(rawVal ?? '—');
                          return (
                            <td
                              key={col.key}
                              className={`p-1.5 border border-slate-200 break-words align-top ${
                                col.mono ? 'font-mono tabular-nums' : ''
                              } ${
                                col.align === 'center'
                                  ? 'text-center'
                                  : col.align === 'end'
                                  ? 'text-end'
                                  : 'text-start'
                              }`}
                            >
                              {displayVal}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* 7. Governance Notes */}
            {(effectiveIsRtl ? activeDataset.notesAr : activeDataset.notesEn).length > 0 && (
              <div className="print-avoid-break p-3 rounded-lg border border-slate-200 bg-slate-50 text-[10.5px] text-slate-700 space-y-1">
                <div className="font-bold text-slate-900">
                  {effectiveIsRtl ? 'ملاحظات هندسية وحوكمة البيانات:' : 'Engineering & Data Governance Notes:'}
                </div>
                {(effectiveIsRtl ? activeDataset.notesAr : activeDataset.notesEn).map((note, idx) => (
                  <div key={idx}>• {note}</div>
                ))}
              </div>
            )}

            {/* 8. Dual Official Stamps & Signatures */}
            {showStamps && (
              <div className="print-avoid-break mt-6 pt-5 border-t-2 border-slate-900 grid grid-cols-2 gap-6 text-xs">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between min-h-[120px]">
                  <div>
                    <div className="font-bold text-slate-900">
                      {effectiveIsRtl ? 'اعتماد إدارة المشاريع / المقاول' : 'Project Management / Contractor Sign-off'}
                    </div>
                    <div className="text-[11px] text-cyan-800 font-bold mt-0.5">
                      {currentProject?.contractorBranch || COMPANY_PROFILE.clientNameAr}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-dashed border-slate-300 text-[10px] text-slate-500 font-mono">
                    <span>REF: {verificationCode}</span>
                    <span>{currentUser?.name || 'System Operator'}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between min-h-[120px]">
                  <div>
                    <div className="font-bold text-slate-900">
                      {effectiveIsRtl ? 'الاستشاري المشرف / مهندس الموقع' : 'Supervising Consultant / Resident Engineer'}
                    </div>
                    <div className="text-[11px] text-slate-700 font-semibold mt-0.5">
                      {currentProject?.consultantOffice || '—'} · {currentProject?.residentEngineer || ''}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-dashed border-slate-300 text-[10px] text-slate-500 font-mono">
                    <span>STATUS: {effectiveApprovalStatus.toUpperCase()}</span>
                    <span>{activeDataset.generatedAt.slice(0, 10)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 9. Unified Print Footer */}
            <div className="pt-3 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 font-mono">
              <span>
                AL BUNYAN Engineering Platform · {verificationCode} · {paperSize} ({orientation})
              </span>
              <span>
                {effectiveIsRtl ? 'الصفحة 1 / 1 (متعدد الصفحات عند الطباعة/PDF)' : 'Page 1 / N (auto-paginated in Print/PDF)'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
