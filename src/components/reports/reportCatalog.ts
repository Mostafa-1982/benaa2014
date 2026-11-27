import * as XLSX from 'xlsx';
import {
  Project,
  GovernmentTransaction,
} from '../../types';
import { TakeoffMeasurement, DrawingSheet } from '../../types/takeoff';
import { BimElement, DrawingAnalysisReport } from '../bim/types';
import { PdfMeasurementItem, PdfScaleCalibration } from '../pdf/types';
import {
  readProjectTakeoffMeasurements,
  readAllTakeoffSheets,
  readAllTakeoffRates,
  summarizeProjectBimModel,
  calculateRealProjectIpc,
  computeBimElementQuantityAndUnit,
  mapBimCategoryToTakeoffCategory,
  isBimElementBoqEligible,
  escapeCsvCell,
} from '../../lib/integrationStore';
import {
  wgs84ToUtm40N,
  computePolygonMetrics,
  computeSetbackPolygon,
  classifyGisReliability,
} from '../../lib/gisSurveyEngine';
import { ReportPaperSize } from '../../services/reportPdfService';

export type ReportCategory = 'project' | 'engineering' | 'financial';

export type ReportApprovalStatus = 'draft' | 'reviewed' | 'approved';

export type ReportTemplateType =
  // 1. Project Reports (5)
  | 'master_registry'
  | 'project_status'
  | 'progress'
  | 'delays_observations'
  | 'government'
  // 2. Engineering Reports (9)
  | 'pdf_measurements'
  | 'boq_takeoff'
  | 'bim_reliability'
  | 'bim_approvals'
  | 'quantities_comparison'
  | 'gis_plot'
  | 'handover'
  | 'non_conformance'
  | 'project_documents'
  // 3. Financial Reports (3)
  | 'financial_project_values'
  | 'financial_payments_received'
  | 'financial_platform_overview';

export interface ReportTemplateMeta {
  id: ReportTemplateType;
  category: ReportCategory;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  defaultOrientation: 'portrait' | 'landscape';
  portfolioWide?: boolean;
}

export const REPORT_TEMPLATES: ReportTemplateMeta[] = [
  // Project Reports (5)
  {
    id: 'master_registry',
    category: 'project',
    titleAr: 'سجل المشاريع العام',
    titleEn: 'Projects Master Registry',
    descAr: 'جدول شامل لجميع مشاريع المنصة المصنفة حسب المنطقة والقطاع والمقاول والاستشاري',
    descEn: 'Complete portfolio projects table by sector, permit, plot, contractor and consultant',
    defaultOrientation: 'landscape',
    portfolioWide: true,
  },
  {
    id: 'project_status',
    category: 'project',
    titleAr: 'تقرير حالة المشاريع',
    titleEn: 'Projects Status Summary',
    descAr: 'تحليل حالات التنفيذ، الرخص، التواريخ التعاقدية، ونسب الإنجاز الفعلي مقابل المخطط',
    descEn: 'Execution status breakdown, permit expiry tracking, and schedule progress variance',
    defaultOrientation: 'landscape',
    portfolioWide: true,
  },
  {
    id: 'progress',
    category: 'project',
    titleAr: 'تقرير تقدم الأعمال والإنجاز',
    titleEn: 'Field Progress Report',
    descAr: 'الإنجاز الفعلي مقابل المخطط، مراحل التنفيذ وأوزانها النسبية، ومؤشرات الإنجاز',
    descEn: 'Actual vs planned progress, construction phases with weights, and completion rate',
    defaultOrientation: 'portrait',
  },
  {
    id: 'delays_observations',
    category: 'project',
    titleAr: 'تقرير التأخير والملاحظات الميدانية',
    titleEn: 'Delays & Field Observations',
    descAr: 'رصد الانحرافات الزمنية الفعلية، المراحل المتأخرة، الرخص المنتهية، والدفعات المتأخرة',
    descEn: 'Real schedule delays, overdue phases, expiring permits, and delayed milestones',
    defaultOrientation: 'landscape',
    portfolioWide: true,
  },
  {
    id: 'government',
    category: 'project',
    titleAr: 'تقرير المعاملات الحكومية والبلدية',
    titleEn: 'Government Approvals Log',
    descAr: 'متابعة معاملات البلديات، سيوا، التخطيط والمساحة، الدفاع المدني، وإسكان الشارقة',
    descEn: 'Municipality, SEWA, Planning & Survey, Civil Defense, and housing authority log',
    defaultOrientation: 'portrait',
  },

  // Engineering Reports (9)
  {
    id: 'pdf_measurements',
    category: 'engineering',
    titleAr: 'تقرير PDF والقياسات والمعايرة',
    titleEn: 'PDF Calibration & Measurements',
    descAr: 'حالة المعايرة، المقياس المسجل، وجميع القياسات الهندسية المستخرجة من لوحات PDF',
    descEn: 'Scale ratios, calibration state, and measured items extracted from project PDFs',
    defaultOrientation: 'landscape',
  },
  {
    id: 'boq_takeoff',
    category: 'engineering',
    titleAr: 'تقرير حصر الكميات BOQ',
    titleEn: 'Verified BOQ Takeoff Report',
    descAr: 'بنود حصر الكميات الموثقة فقط (m, m², m³, وحدة) مع استبعاد أي عنصر غير معاير',
    descEn: 'Verified & calibrated BOQ quantities (m, m², m³, units) excluding unconfirmed items',
    defaultOrientation: 'portrait',
  },
  {
    id: 'bim_reliability',
    category: 'engineering',
    titleAr: 'تقرير نموذج BIM والمصداقية',
    titleEn: 'BIM Model Reliability & Provenance',
    descAr: 'حالة التحقق الهندسي للنموذج، مصادر العناصر، الحجوم الإنشائية، ونسبة التطابق',
    descEn: 'BIM verification gate, element provenance breakdown, volumes, and reliability score',
    defaultOrientation: 'portrait',
  },
  {
    id: 'bim_approvals',
    category: 'engineering',
    titleAr: 'تقرير اعتماد العناصر الهندسية',
    titleEn: 'Element Engineer Approvals',
    descAr: 'سجل اعتماد المهندس لكل عنصر إنشائي/معماري بصورة مستقلة مع تاريخ وهوية الاعتماد',
    descEn: 'Independent element-by-element engineer approval state, timestamp, and provenance',
    defaultOrientation: 'landscape',
  },
  {
    id: 'quantities_comparison',
    category: 'engineering',
    titleAr: 'مقارنة الكميات: PDF vs DXF/IFC BIM',
    titleEn: 'Quantities Comparison (PDF vs BIM)',
    descAr: 'مقارنة ومطابقة الكميات المأخوذة من لوحات PDF مع نموذج BIM (DXF/IFC) وكشف الفروقات',
    descEn: 'Side-by-side variance check comparing PDF takeoff quantities against BIM model quantities',
    defaultOrientation: 'landscape',
  },
  {
    id: 'gis_plot',
    category: 'engineering',
    titleAr: 'تقرير GIS والقطعة والارتدادات',
    titleEn: 'GIS Plot & Setbacks Report',
    descAr: 'إحداثيات WGS84/UTM 40N، مضلع الأرض، الارتدادات التنظيمية الصافية، ومؤشر المراجعة',
    descEn: 'WGS84/UTM 40N coordinates, cadastral polygon, perpendicular setbacks, and review gate',
    defaultOrientation: 'portrait',
  },
  {
    id: 'handover',
    category: 'engineering',
    titleAr: 'تقرير استلام الأعمال والفحص الفني',
    titleEn: 'Technical Handover Report',
    descAr: 'ملخص المعاينة الفنية المرتبط ببيانات المشروع، نموذج BIM، الكميات، واشتراطات GIS',
    descEn: 'Technical inspection summary linked to progress, BIM volumes, BOQ, and GIS setbacks',
    defaultOrientation: 'portrait',
  },
  {
    id: 'non_conformance',
    category: 'engineering',
    titleAr: 'تقرير عدم المطابقة والمراجعة الهندسية',
    titleEn: 'Non-Conformance & Engineering Review',
    descAr: 'حصر العناصر غير المؤكدة، القياسات غير المعايرة، مشاكل مضلع GIS، والمعاملات المعلقة',
    descEn: 'Consolidated audit of unconfirmed BIM items, uncalibrated PDFs, GIS warnings, and blockers',
    defaultOrientation: 'landscape',
  },
  {
    id: 'project_documents',
    category: 'engineering',
    titleAr: 'تقرير ملفات ومستندات المشروع',
    titleEn: 'Project Documents Registry',
    descAr: 'جرد الملفات والمخططات المرفوعة للمشروع، الأحجام، التصنيفات، وحالة الحفظ السحابي',
    descEn: 'Inventory of attached drawings & project files, categories, sizes, and storage state',
    defaultOrientation: 'portrait',
  },

  // Financial Reports (3 — Strictly within Approved Scope)
  {
    id: 'financial_project_values',
    category: 'financial',
    titleAr: 'تقرير ملخص قيم المشاريع',
    titleEn: 'Project Values Summary',
    descAr: 'بيان القيم التعاقدية المعتمدة لجميع المشاريع مع الفرز حسب الحالة والمالك والاستشاري',
    descEn: 'Approved contract values across projects filtered by status, sector, and client',
    defaultOrientation: 'landscape',
    portfolioWide: true,
  },
  {
    id: 'financial_payments_received',
    category: 'financial',
    titleAr: 'تقرير الدفعات المستلمة (IPC)',
    titleEn: 'Payments Received & IPC',
    descAr: 'بيان الدفعات المستلمة فعلياً مقابل المنجز، شهادة المستخلص (IPC)، ومحتجز الضمان',
    descEn: 'Payments received breakdown, IPC calculation basis, retention deduction, and milestones',
    defaultOrientation: 'portrait',
  },
  {
    id: 'financial_platform_overview',
    category: 'financial',
    titleAr: 'التقرير المالي العام للمنصة',
    titleEn: 'Platform Financial Overview',
    descAr: 'إجمالي قيم المشاريع مقابل إجمالي الدفعات المستلمة ونسبة التحصيل الكلية عبر المنصة',
    descEn: 'Aggregate portfolio contract values vs total payments received and collection ratio',
    defaultOrientation: 'landscape',
    portfolioWide: true,
  },
];

export interface ReportKpiCard {
  labelAr: string;
  labelEn: string;
  value: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}

export interface ReportColumnDef {
  key: string;
  labelAr: string;
  labelEn: string;
  align?: 'start' | 'center' | 'end';
  mono?: boolean;
}

export interface GeneratedReportDataset {
  templateId: ReportTemplateType;
  category: ReportCategory;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  generatedAt: string;
  dataSources: string[];
  hasUnverifiedData: boolean;
  unverifiedReasonsAr: string[];
  unverifiedReasonsEn: string[];
  recommendedStatus: ReportApprovalStatus;
  kpis: ReportKpiCard[];
  columns: ReportColumnDef[];
  rows: Record<string, string | number>[];
  notesAr: string[];
  notesEn: string[];
}

export interface SavedReportSnapshot {
  id: string;
  templateId: ReportTemplateType;
  category: ReportCategory;
  titleAr: string;
  titleEn: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  createdAt: string;
  createdBy: string;
  approvalStatus: ReportApprovalStatus;
  paperSize: ReportPaperSize;
  orientation: 'portrait' | 'landscape';
  verificationCode: string;
  dataset: GeneratedReportDataset;
}

export const STORAGE_KEY_SAVED_REPORTS = 'albunyan_saved_reports_v1';

function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

export function readStoredProjectBimRaw(projectId: string): {
  elements: BimElement[];
  report: DrawingAnalysisReport | null;
  updatedAt?: string;
} | null {
  if (!hasLocalStorage() || !projectId) return null;
  try {
    const raw = localStorage.getItem(`albunyan_bim_model_${projectId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const elements: BimElement[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.elements)
      ? parsed.elements
      : [];
    return {
      elements,
      report: parsed?.report || null,
      updatedAt: parsed?.updatedAt,
    };
  } catch {
    return null;
  }
}

export function readStoredPdfTakeoffRecords(projectId?: string): {
  measurements: (PdfMeasurementItem & { docFingerprint: string })[];
  calibrations: Record<string, Record<number, PdfScaleCalibration>>;
} {
  const measurements: (PdfMeasurementItem & { docFingerprint: string })[] = [];
  const calibrations: Record<string, Record<number, PdfScaleCalibration>> = {};
  if (!hasLocalStorage()) return { measurements, calibrations };

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key.startsWith('albunyan_takeoff_m_')) {
        const fp = key.slice('albunyan_takeoff_m_'.length);
        const val = localStorage.getItem(key);
        if (!val) continue;
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (!projectId || !item.projectId || item.projectId === projectId) {
              measurements.push({ ...item, docFingerprint: fp });
            }
          }
        }
      } else if (key.startsWith('albunyan_takeoff_calib_')) {
        const fp = key.slice('albunyan_takeoff_calib_'.length);
        const val = localStorage.getItem(key);
        if (!val) continue;
        const parsed = JSON.parse(val);
        if (parsed && typeof parsed === 'object') {
          calibrations[fp] = parsed;
        }
      }
    }
  } catch {
    // ignore invalid json
  }
  return { measurements, calibrations };
}

export function readSavedReports(): SavedReportSnapshot[] {
  if (!hasLocalStorage()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SAVED_REPORTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveReportSnapshot(snapshot: SavedReportSnapshot): SavedReportSnapshot[] {
  const current = readSavedReports().filter((s) => s.id !== snapshot.id);
  const next = [snapshot, ...current].slice(0, 60);
  if (hasLocalStorage()) {
    try {
      localStorage.setItem(STORAGE_KEY_SAVED_REPORTS, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}

export function deleteSavedReportSnapshot(snapshotId: string): SavedReportSnapshot[] {
  const next = readSavedReports().filter((s) => s.id !== snapshotId);
  if (hasLocalStorage()) {
    try {
      localStorage.setItem(STORAGE_KEY_SAVED_REPORTS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function determineApprovalTransitionAllowed(
  requestedStatus: ReportApprovalStatus,
  dataset: Pick<GeneratedReportDataset, 'hasUnverifiedData' | 'rows'>
): { allowed: boolean; finalStatus: ReportApprovalStatus; reasonAr?: string; reasonEn?: string } {
  if (requestedStatus === 'approved') {
    if (dataset.hasUnverifiedData) {
      return {
        allowed: false,
        finalStatus: 'reviewed',
        reasonAr: 'لا يمكن اعتماد التقرير نهائياً لوجود عناصر غير مؤكدة أو قياسات غير معايرة أو بيانات تتطلب مراجعة هندسية.',
        reasonEn: 'Cannot mark report Approved while unconfirmed elements, uncalibrated PDF items, or engineering review blockers exist.',
      };
    }
    if (!dataset.rows || dataset.rows.length === 0) {
      return {
        allowed: false,
        finalStatus: 'draft',
        reasonAr: 'لا يمكن اعتماد تقرير فارغ بدون سجلات فعلية موثقة.',
        reasonEn: 'Cannot approve an empty report with zero real records.',
      };
    }
  }
  return { allowed: true, finalStatus: requestedStatus };
}

function inDateRange(dateStr: string | undefined, fromDate?: string, toDate?: string): boolean {
  if (!fromDate && !toDate) return true;
  if (!dateStr) return true;
  const d = dateStr.slice(0, 10);
  if (fromDate && d < fromDate) return false;
  if (toDate && d > toDate) return false;
  return true;
}

function formatStatusAr(status: Project['status']): string {
  switch (status) {
    case 'under_construction':
      return 'قيد التنفيذ';
    case 'completed':
      return 'منجز';
    case 'suspended':
      return 'موقوف';
    case 'permitting':
    default:
      return 'قيد الترخيص';
  }
}

export interface BuildReportDatasetParams {
  templateId: ReportTemplateType;
  projects: Project[];
  currentProject: Project | null;
  governmentTransactions: GovernmentTransaction[];
  regionFilter?: string;
  statusFilter?: string;
  fromDate?: string;
  toDate?: string;
  govScope?: 'project' | 'all';
  // Optional overrides for unit tests outside browser localStorage
  overrideBimData?: { elements: BimElement[]; report: DrawingAnalysisReport | null } | null;
  overrideTakeoffs?: TakeoffMeasurement[];
  overrideSheets?: DrawingSheet[];
  overridePdfMeasurements?: (PdfMeasurementItem & { docFingerprint: string })[];
}

export function buildReportDataset(params: BuildReportDatasetParams): GeneratedReportDataset {
  const {
    templateId,
    projects,
    currentProject,
    governmentTransactions,
    regionFilter = 'all',
    statusFilter = 'all',
    fromDate,
    toDate,
    govScope = 'project',
    overrideBimData,
    overrideTakeoffs,
    overrideSheets,
    overridePdfMeasurements,
  } = params;

  const meta = REPORT_TEMPLATES.find((t) => t.id === templateId) || REPORT_TEMPLATES[0];
  const nowIso = new Date().toISOString();
  const targetProject = currentProject || projects[0] || null;

  const filteredProjects = projects.filter((p) => {
    const regionMatch =
      regionFilter === 'all' ||
      (regionFilter === 'المدام' &&
        (p.gisData?.sectorName?.includes('المدام') ||
          p.gisData?.sectorName?.includes('طويلع') ||
          p.gisData?.sectorName?.includes('الدفين') ||
          p.gisData?.sectorName?.includes('فلي'))) ||
      (regionFilter === 'الصجعة' && p.gisData?.sectorName?.includes('الصجعة')) ||
      (regionFilter === 'البطايح والذيد' &&
        (p.gisData?.sectorName?.includes('البطايح') ||
          p.gisData?.sectorName?.includes('الذيد') ||
          p.gisData?.sectorName?.includes('مليحة') ||
          p.gisData?.sectorName?.includes('قطاه'))) ||
      (regionFilter === 'كلباء والشارقة' &&
        (p.gisData?.sectorName?.includes('كلباء') ||
          p.gisData?.sectorName?.includes('الرقيبة') ||
          p.gisData?.sectorName?.includes('سيح المهب') ||
          p.gisData?.sectorName?.includes('البحيرة')));

    const statusMatch = statusFilter === 'all' || p.status === statusFilter;
    const dateMatch = inDateRange(p.startDate || p.createdAt, fromDate, toDate);
    return regionMatch && statusMatch && dateMatch;
  });

  const projectTakeoffsAll =
    overrideTakeoffs ?? (targetProject ? readProjectTakeoffMeasurements(targetProject.id) : []);
  const verifiedTakeoffs = projectTakeoffsAll.filter((m) => !m.isDemo && !m.isUncalibrated);
  const uncalibratedTakeoffs = projectTakeoffsAll.filter((m) => Boolean(m.isUncalibrated) && !m.isDemo);

  const bimRaw =
    overrideBimData !== undefined
      ? overrideBimData
      : targetProject
      ? readStoredProjectBimRaw(targetProject.id)
      : null;
  const bimElements = bimRaw?.elements || [];
  const bimReport = bimRaw?.report || null;
  const bimSummary =
    bimElements.length > 0
      ? summarizeProjectBimModel(bimElements, bimReport, readAllTakeoffRates(), true)
      : null;

  const sheets = (overrideSheets ?? readAllTakeoffSheets()).filter(
    (s) => !targetProject || s.projectId === targetProject.id
  );
  const pdfStore = overridePdfMeasurements
    ? { measurements: overridePdfMeasurements, calibrations: {} }
    : readStoredPdfTakeoffRecords(targetProject?.id);

  // Build dataset by templateId
  switch (templateId) {
    // 1. MASTER REGISTRY
    case 'master_registry': {
      const totalVal = filteredProjects.reduce((s, p) => s + (p.approvedBudget || 0), 0);
      const avgProg =
        filteredProjects.length > 0
          ? Math.round(filteredProjects.reduce((s, p) => s + (p.actualProgress || 0), 0) / filteredProjects.length)
          : 0;
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: `بيان موحد لكافة مشاريع المنصة (${filteredProjects.length} مشروعاً)`,
        subtitleEn: `Unified portfolio projects registry (${filteredProjects.length} projects)`,
        generatedAt: nowIso,
        dataSources: ['سجل المشاريع المحفوظ (Projects Database)'],
        hasUnverifiedData: filteredProjects.length === 0,
        unverifiedReasonsAr: filteredProjects.length === 0 ? ['لا توجد مشاريع مطابقة للمرشحات الحالية'] : [],
        unverifiedReasonsEn: filteredProjects.length === 0 ? ['No projects match active filters'] : [],
        recommendedStatus: filteredProjects.length > 0 ? 'approved' : 'draft',
        kpis: [
          { labelAr: 'عدد المشاريع', labelEn: 'Projects Count', value: `${filteredProjects.length}`, tone: 'info' },
          {
            labelAr: 'المشاريع النشطة',
            labelEn: 'Active Execution',
            value: `${filteredProjects.filter((p) => p.status === 'under_construction').length}`,
            tone: 'success',
          },
          { labelAr: 'متوسط الإنجاز', labelEn: 'Avg Progress', value: `${avgProg}%`, tone: 'neutral' },
          { labelAr: 'إجمالي القيم (د.إ)', labelEn: 'Total Values (AED)', value: totalVal.toLocaleString(), tone: 'success' },
        ],
        columns: [
          { key: 'idx', labelAr: 'م', labelEn: '#', align: 'center', mono: true },
          { key: 'code', labelAr: 'كود المشروع', labelEn: 'Code', align: 'center', mono: true },
          { key: 'permit', labelAr: 'إجازة البناء', labelEn: 'Permit #', align: 'center', mono: true },
          { key: 'name', labelAr: 'اسم المشروع', labelEn: 'Project Name' },
          { key: 'sector', labelAr: 'المنطقة والقطاع', labelEn: 'Sector' },
          { key: 'plot', labelAr: 'القطعة', labelEn: 'Plot', align: 'center', mono: true },
          { key: 'consultant', labelAr: 'الاستشاري', labelEn: 'Consultant' },
          { key: 'engineer', labelAr: 'المهندس المقيم', labelEn: 'Resident Eng.' },
          { key: 'progress', labelAr: 'الإنجاز', labelEn: 'Progress', align: 'center', mono: true },
          { key: 'budget', labelAr: 'القيمة (د.إ)', labelEn: 'Value (AED)', align: 'end', mono: true },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
        ],
        rows: filteredProjects.map((p, i) => ({
          idx: i + 1,
          code: p.code,
          permit: p.permitNumber || '—',
          name: p.name,
          sector: p.gisData?.sectorName || '—',
          plot: p.gisData?.plotNumber || '—',
          consultant: p.consultantOffice || '—',
          engineer: p.residentEngineer || '—',
          progress: `${p.actualProgress}%`,
          budget: (p.approvedBudget || 0).toLocaleString(),
          status: formatStatusAr(p.status),
        })),
        notesAr: [
          'مستخلص من قاعدة البيانات التشغيلية لمنصة AL BUNYAN دون تكرار أو بيانات افتراضية.',
        ],
        notesEn: ['Generated directly from AL BUNYAN persistent project registry.'],
      };
    }

    // 2. PROJECT STATUS
    case 'project_status': {
      const counts = {
        under_construction: filteredProjects.filter((p) => p.status === 'under_construction').length,
        permitting: filteredProjects.filter((p) => p.status === 'permitting').length,
        suspended: filteredProjects.filter((p) => p.status === 'suspended').length,
        completed: filteredProjects.filter((p) => p.status === 'completed').length,
      };
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: `توزيع الحالات التشغيلية والجدول الزمني لعدد ${filteredProjects.length} مشروعاً`,
        subtitleEn: `Operational status and schedule tracking for ${filteredProjects.length} projects`,
        generatedAt: nowIso,
        dataSources: ['سجل المشاريع', 'تواريخ التراخيص والانتهاء'],
        hasUnverifiedData: counts.suspended > 0,
        unverifiedReasonsAr: counts.suspended > 0 ? [`يوجد ${counts.suspended} مشروعاً موقوفاً يتطلب متابعة`] : [],
        unverifiedReasonsEn: counts.suspended > 0 ? [`${counts.suspended} suspended project(s) require action`] : [],
        recommendedStatus: counts.suspended > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'قيد التنفيذ', labelEn: 'Under Construction', value: `${counts.under_construction}`, tone: 'info' },
          { labelAr: 'قيد الترخيص', labelEn: 'Permitting', value: `${counts.permitting}`, tone: 'neutral' },
          { labelAr: 'موقوف', labelEn: 'Suspended', value: `${counts.suspended}`, tone: counts.suspended > 0 ? 'danger' : 'neutral' },
          { labelAr: 'منجز', labelEn: 'Completed', value: `${counts.completed}`, tone: 'success' },
        ],
        columns: [
          { key: 'code', labelAr: 'الكود', labelEn: 'Code', align: 'center', mono: true },
          { key: 'name', labelAr: 'المشروع', labelEn: 'Project' },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
          { key: 'actual', labelAr: 'الإنجاز الفعلي', labelEn: 'Actual %', align: 'center', mono: true },
          { key: 'planned', labelAr: 'الإنجاز المخطط', labelEn: 'Planned %', align: 'center', mono: true },
          { key: 'variance', labelAr: 'الانحراف', labelEn: 'Variance %', align: 'center', mono: true },
          { key: 'permitExpiry', labelAr: 'انتهاء الرخصة', labelEn: 'Permit Expiry', align: 'center', mono: true },
          { key: 'expectedEnd', labelAr: 'الانتهاء المتوقع', labelEn: 'Expected End', align: 'center', mono: true },
        ],
        rows: filteredProjects.map((p) => {
          const variance = Number(((p.actualProgress || 0) - (p.plannedProgress || 0)).toFixed(1));
          return {
            code: p.code,
            name: p.name,
            status: formatStatusAr(p.status),
            actual: `${p.actualProgress}%`,
            planned: `${p.plannedProgress}%`,
            variance: `${variance > 0 ? '+' : ''}${variance}%`,
            permitExpiry: p.permitExpiryDate || '—',
            expectedEnd: p.expectedCompletionDate || '—',
          };
        }),
        notesAr: ['تعكس قيم الانحراف الفارق بين نسبة الإنجاز الفعلي والمخطط التعاقدي المسجل لكل مشروع.'],
        notesEn: ['Schedule variance equals actual progress minus planned progress recorded per project.'],
      };
    }

    // 3. PROGRESS REPORT
    case 'progress': {
      const p = targetProject;
      const phases = p?.phases || [];
      const variance = p ? Number(((p.actualProgress || 0) - (p.plannedProgress || 0)).toFixed(1)) : 0;
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: p ? `${p.name} (${p.code})` : 'لا يوجد مشروع محدد',
        subtitleEn: p ? `${p.nameEn || p.name} (${p.code})` : 'No project selected',
        generatedAt: nowIso,
        dataSources: ['سجل مراحل التنفيذ بالمشروع', 'نسب الإنجاز المعتمدة'],
        hasUnverifiedData: !p || phases.length === 0,
        unverifiedReasonsAr: !p
          ? ['لم يتم تحديد مشروع']
          : phases.length === 0
          ? ['لا توجد مراحل تنفيذ مسجلة لهذا المشروع']
          : [],
        unverifiedReasonsEn: !p
          ? ['No project selected']
          : phases.length === 0
          ? ['No construction phases recorded for this project']
          : [],
        recommendedStatus: !p || phases.length === 0 ? 'draft' : 'approved',
        kpis: [
          { labelAr: 'الإنجاز الفعلي', labelEn: 'Actual Progress', value: `${p?.actualProgress ?? 0}%`, tone: 'info' },
          { labelAr: 'الإنجاز المخطط', labelEn: 'Planned Progress', value: `${p?.plannedProgress ?? 0}%`, tone: 'neutral' },
          {
            labelAr: 'فارق الجدول',
            labelEn: 'Schedule Delta',
            value: `${variance >= 0 ? '+' : ''}${variance}%`,
            tone: variance < -10 ? 'danger' : variance < 0 ? 'warning' : 'success',
          },
          { labelAr: 'عدد المراحل', labelEn: 'Phases Count', value: `${phases.length}`, tone: 'neutral' },
        ],
        columns: [
          { key: 'idx', labelAr: 'م', labelEn: '#', align: 'center', mono: true },
          { key: 'phase', labelAr: 'المرحلة الإنشائية', labelEn: 'Construction Phase' },
          { key: 'weight', labelAr: 'الوزن النسبي %', labelEn: 'Weight %', align: 'center', mono: true },
          { key: 'completion', labelAr: 'نسبة الإنجاز %', labelEn: 'Completion %', align: 'center', mono: true },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
          { key: 'targetEnd', labelAr: 'المستهدف', labelEn: 'Target Date', align: 'center', mono: true },
        ],
        rows: phases.map((ph, idx) => ({
          idx: idx + 1,
          phase: ph.name,
          weight: `${ph.plannedWeight}%`,
          completion: `${ph.completionPercentage}%`,
          status:
            ph.status === 'completed' || ph.completionPercentage === 100
              ? 'منجز'
              : ph.status === 'delayed'
              ? 'متأخر'
              : ph.status === 'in_progress'
              ? 'قيد التنفيذ'
              : 'لم يبدأ',
          targetEnd: ph.targetEndDate || '—',
        })),
        notesAr: [
          `المهندس المشرف: ${p?.residentEngineer || '—'} · المكتب الاستشاري: ${p?.consultantOffice || '—'}`,
        ],
        notesEn: [`Resident Engineer: ${p?.residentEngineer || '—'} · Consultant: ${p?.consultantOffice || '—'}`],
      };
    }

    // 4. DELAYS & FIELD OBSERVATIONS
    case 'delays_observations': {
      const todayIso = new Date().toISOString().split('T')[0];
      const obsRows: Record<string, string | number>[] = [];

      for (const p of filteredProjects) {
        const delta = Number(((p.actualProgress || 0) - (p.plannedProgress || 0)).toFixed(1));
        if (delta < -5) {
          obsRows.push({
            code: p.code,
            project: p.name,
            type: 'تأخر زمني في الإنجاز',
            detail: `الفعلي ${p.actualProgress}% مقابل المخطط ${p.plannedProgress}% (انحراف ${delta}%)`,
            severity: delta <= -15 ? 'عالية' : 'متوسطة',
            referenceDate: p.expectedCompletionDate || p.updatedAt?.slice(0, 10) || '—',
          });
        }
        if (p.status === 'suspended') {
          obsRows.push({
            code: p.code,
            project: p.name,
            type: 'مشروع موقوف',
            detail: 'حالة المشروع مسجلة كموقوف وتلزم مراجعة أسباب الإيقاف وإجراءات الاستئناف',
            severity: 'عالية',
            referenceDate: p.updatedAt?.slice(0, 10) || '—',
          });
        }
        if (p.permitExpiryDate && p.permitExpiryDate < todayIso) {
          obsRows.push({
            code: p.code,
            project: p.name,
            type: 'رخصة بناء منتهية الصلاحية',
            detail: `انتهت رخصة البناء رقم ${p.permitNumber} بتاريخ ${p.permitExpiryDate}`,
            severity: 'عالية',
            referenceDate: p.permitExpiryDate,
          });
        }
        for (const ph of p.phases || []) {
          if (ph.status === 'delayed') {
            obsRows.push({
              code: p.code,
              project: p.name,
              type: 'تأخر مرحلة تنفيذية',
              detail: `المرحلة "${ph.name}" مسجلة متأخرة بنسبة إنجاز ${ph.completionPercentage}%`,
              severity: 'متوسطة',
              referenceDate: ph.targetEndDate || '—',
            });
          }
        }
        for (const pm of p.paymentMilestones || []) {
          if (pm.status === 'delayed') {
            obsRows.push({
              code: p.code,
              project: p.name,
              type: 'دفعة تعاقدية متأخرة',
              detail: `${pm.title} بقيمة ${pm.amount.toLocaleString()} د.إ`,
              severity: 'متوسطة',
              referenceDate: pm.dueDate || '—',
            });
          }
        }
      }

      for (const tx of governmentTransactions) {
        if (tx.status === 'action_required') {
          obsRows.push({
            code: tx.projectCode || tx.projectId,
            project: tx.projectName,
            type: 'ملاحظة جهة حكومية',
            detail: `${tx.authority} (${tx.transactionNumber}): ${tx.serviceName} — مطلوب إجراء`,
            severity: 'عالية',
            referenceDate: tx.lastUpdateDate || tx.submissionDate || '—',
          });
        }
      }

      const highCount = obsRows.filter((r) => r.severity === 'عالية').length;
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: `رصد ${obsRows.length} ملاحظة وتأخير فعلي من سجلات المشاريع والمعاملات`,
        subtitleEn: `${obsRows.length} real delays and field/regulatory observations detected`,
        generatedAt: nowIso,
        dataSources: ['سجل التقدم والمراحل', 'تواريخ انتهاء التراخيص', 'المعاملات الحكومية'],
        hasUnverifiedData: obsRows.length > 0,
        unverifiedReasonsAr: obsRows.length > 0 ? [`يوجد ${obsRows.length} ملاحظة/تأخير يتطلب معالجة ومتابعة`] : [],
        unverifiedReasonsEn: obsRows.length > 0 ? [`${obsRows.length} active delay/observation item(s) require resolution`] : [],
        recommendedStatus: obsRows.length > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'إجمالي الملاحظات', labelEn: 'Total Observations', value: `${obsRows.length}`, tone: obsRows.length > 0 ? 'warning' : 'success' },
          { labelAr: 'أولوية عالية', labelEn: 'High Severity', value: `${highCount}`, tone: highCount > 0 ? 'danger' : 'success' },
          { labelAr: 'نطاق الفحص', labelEn: 'Projects Audited', value: `${filteredProjects.length}`, tone: 'info' },
        ],
        columns: [
          { key: 'code', labelAr: 'كود المشروع', labelEn: 'Project Code', align: 'center', mono: true },
          { key: 'project', labelAr: 'المشروع', labelEn: 'Project' },
          { key: 'type', labelAr: 'تصنيف الملاحظة', labelEn: 'Observation Type' },
          { key: 'detail', labelAr: 'الوصف الهندسي / الميداني', labelEn: 'Details' },
          { key: 'severity', labelAr: 'الأولوية', labelEn: 'Severity', align: 'center' },
          { key: 'referenceDate', labelAr: 'التاريخ المرجعي', labelEn: 'Ref Date', align: 'center', mono: true },
        ],
        rows: obsRows,
        notesAr: [
          obsRows.length === 0
            ? 'لا توجد أي حالات تأخير أو تراخيص منتهية أو معاملات متعثرة وفق البيانات الحالية.'
            : 'جميع البنود الظاهرة مستخرجة آلياً من الفروقات الزمنية والتراخيص المنتهية والملاحظات الحكومية الفعلية.',
        ],
        notesEn: [
          obsRows.length === 0
            ? 'Zero schedule delays or overdue regulatory actions detected in current records.'
            : 'All listed observations derive directly from live schedule variances, permit dates, and regulatory logs.',
        ],
      };
    }

    // 5. GOVERNMENT TRANSACTIONS
    case 'government': {
      const txList = governmentTransactions
        .filter((tx) => (govScope === 'all' || !targetProject ? true : tx.projectId === targetProject.id))
        .filter((tx) => inDateRange(tx.submissionDate, fromDate, toDate));
      const actionReq = txList.filter((t) => t.status === 'action_required').length;
      const approvedCnt = txList.filter((t) => t.status === 'approved').length;

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr:
          govScope === 'project' && targetProject
            ? `معاملات مشروع: ${targetProject.name} (${txList.length})`
            : `جميع المعاملات الحكومية بالمنصة (${txList.length})`,
        subtitleEn:
          govScope === 'project' && targetProject
            ? `Project transactions: ${targetProject.name} (${txList.length})`
            : `All platform government transactions (${txList.length})`,
        generatedAt: nowIso,
        dataSources: ['سجل المعاملات الحكومية (Government Portal)'],
        hasUnverifiedData: actionReq > 0 || txList.length === 0,
        unverifiedReasonsAr:
          txList.length === 0
            ? ['لا توجد معاملات حكومية مسجلة في هذا النطاق']
            : actionReq > 0
            ? [`توجد ${actionReq} معاملة تتطلب إجراءً أو تعديلاً`]
            : [],
        unverifiedReasonsEn:
          txList.length === 0
            ? ['No government transactions found for current scope']
            : actionReq > 0
            ? [`${actionReq} transaction(s) have status action_required`]
            : [],
        recommendedStatus: txList.length === 0 ? 'draft' : actionReq > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'إجمالي المعاملات', labelEn: 'Total Transactions', value: `${txList.length}`, tone: 'info' },
          { labelAr: 'معتمد رسمياً', labelEn: 'Approved', value: `${approvedCnt}`, tone: 'success' },
          { labelAr: 'مطلوب إجراء', labelEn: 'Action Required', value: `${actionReq}`, tone: actionReq > 0 ? 'danger' : 'neutral' },
        ],
        columns: [
          { key: 'txNum', labelAr: 'رقم المعاملة', labelEn: 'Transaction #', align: 'center', mono: true },
          { key: 'authority', labelAr: 'الجهة الحكومية', labelEn: 'Authority' },
          { key: 'service', labelAr: 'الخدمة المطلوبة', labelEn: 'Service' },
          { key: 'project', labelAr: 'المشروع', labelEn: 'Project' },
          { key: 'subDate', labelAr: 'تاريخ التقديم', labelEn: 'Submitted', align: 'center', mono: true },
          { key: 'reviewer', labelAr: 'المهندس المراجع', labelEn: 'Reviewer' },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
        ],
        rows: txList.map((tx) => ({
          txNum: tx.transactionNumber,
          authority: tx.authority,
          service: tx.serviceName,
          project: projects.find((p) => p.id === tx.projectId)?.name || tx.projectName,
          subDate: tx.submissionDate || '—',
          reviewer: tx.reviewEngineer || '—',
          status:
            tx.status === 'approved'
              ? 'معتمد'
              : tx.status === 'action_required'
              ? 'مطلوب إجراء'
              : tx.status === 'pending_inspection'
              ? 'بانتظار الفحص'
              : 'قيد المراجعة',
        })),
        notesAr: ['بيان معاملات التراخيص والخدمات الحكومية المرتبطة بالمشاريع الفعلية.'],
        notesEn: ['Live government & utility permitting transaction status log.'],
      };
    }

    // 6. PDF MEASUREMENTS & CALIBRATION
    case 'pdf_measurements': {
      const pdfRows: Record<string, string | number>[] = [];

      // From PdfViewer per-document store
      for (const m of pdfStore.measurements) {
        const calibMap = pdfStore.calibrations[m.docFingerprint];
        const calib = calibMap?.[m.pageNumber];
        const calibrated = !m.isUncalibrated && (calib?.calibrated ?? true);
        const estCost = m.unitPrice ? Number((m.unitPrice * m.quantity).toFixed(2)) : 0;
        pdfRows.push({
          source: 'عارض PDF الهندسي',
          sheet: `${m.docFingerprint.slice(0, 14)} (ص ${m.pageNumber})`,
          name: m.name,
          category: m.category,
          unit: m.unit,
          quantity: Number(m.quantity.toFixed(3)),
          calibrationState: calibrated ? `معاير (${calib?.presetRatio || 'Scale Verified'})` : 'غير معاير (CALIBRATION REQUIRED)',
          totalCost: estCost,
        });
      }

      // From Takeoff measurements synced via pdf_viewer or sheets
      for (const tm of projectTakeoffsAll) {
        if (tm.sourceEngine === 'pdf_viewer' || tm.sourceEngine === 'canvas') {
          const matchingSheet = sheets.find((s) => s.id === tm.sheetId);
          pdfRows.push({
            source: tm.sourceEngine === 'pdf_viewer' ? 'حصر PDF المربوط' : 'لوحة الحصر (Canvas)',
            sheet: matchingSheet?.title || tm.sheetId,
            name: tm.name,
            category: tm.category,
            unit: tm.unit,
            quantity: Number((tm.isDeduction ? -tm.quantity : tm.quantity).toFixed(3)),
            calibrationState: tm.isUncalibrated
              ? 'غير معاير (مستبعد من BOQ)'
              : matchingSheet?.scale?.presetRatio
              ? `معاير (${matchingSheet.scale.presetRatio})`
              : 'معاير ومؤكد',
            totalCost: Number((tm.totalCost || 0).toFixed(2)),
          });
        }
      }

      const uncalibCount =
        uncalibratedTakeoffs.length + pdfStore.measurements.filter((m) => m.isUncalibrated).length;

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject ? `قياسات ومخططات PDF لمشروع ${targetProject.name}` : 'قياسات PDF',
        subtitleEn: targetProject ? `PDF calibration & takeoff log for ${targetProject.name}` : 'PDF Measurements',
        generatedAt: nowIso,
        dataSources: ['مخزن قياسات عارض PDF', 'لوحات حصر الكميات والمعايرة'],
        hasUnverifiedData: pdfRows.length === 0 || uncalibCount > 0,
        unverifiedReasonsAr:
          pdfRows.length === 0
            ? ['لا توجد قياسات PDF أو لوحات معايرة مسجلة لهذا المشروع']
            : uncalibCount > 0
            ? [`يوجد ${uncalibCount} قياس غير معاير (Calibration Required) ولا يدخل في الاعتماد النهائي`]
            : [],
        unverifiedReasonsEn:
          pdfRows.length === 0
            ? ['No PDF measurements or calibrated sheets found for this project']
            : uncalibCount > 0
            ? [`${uncalibCount} uncalibrated measurement(s) blocked from final approval`]
            : [],
        recommendedStatus: pdfRows.length === 0 ? 'draft' : uncalibCount > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'إجمالي القياسات', labelEn: 'Measured Items', value: `${pdfRows.length}`, tone: 'info' },
          { labelAr: 'لوحات معايرة', labelEn: 'Calibrated Sheets', value: `${sheets.filter((s) => s.scale?.pixelsPerMeter > 0).length}`, tone: 'success' },
          { labelAr: 'غير معاير', labelEn: 'Uncalibrated', value: `${uncalibCount}`, tone: uncalibCount > 0 ? 'danger' : 'success' },
        ],
        columns: [
          { key: 'source', labelAr: 'المصدر', labelEn: 'Engine' },
          { key: 'sheet', labelAr: 'اللوحة / المخطط', labelEn: 'Sheet / Doc' },
          { key: 'name', labelAr: 'بيان القياس', labelEn: 'Item' },
          { key: 'category', labelAr: 'التصنيف', labelEn: 'Category', align: 'center' },
          { key: 'unit', labelAr: 'الوحدة', labelEn: 'Unit', align: 'center', mono: true },
          { key: 'quantity', labelAr: 'الكمية', labelEn: 'Quantity', align: 'end', mono: true },
          { key: 'calibrationState', labelAr: 'حالة المعايرة', labelEn: 'Calibration' },
          { key: 'totalCost', labelAr: 'التكلفة التقديرية', labelEn: 'Est. Cost', align: 'end', mono: true },
        ],
        rows: pdfRows,
        notesAr: [
          'يتم حظر القياسات غير المعايرة من دخول كشف حصر الكميات النهائي (BOQ Live) حتى إتمام معايرة المقياس بنقطتين على الأقل.',
        ],
        notesEn: [
          'Uncalibrated measurements remain flagged and are strictly excluded from certified BOQ totals until scale calibration.',
        ],
      };
    }

    // 7. BOQ TAKEOFF
    case 'boq_takeoff': {
      const totalBoqCost = verifiedTakeoffs.reduce(
        (acc, m) => acc + (m.isDeduction ? -(m.totalCost || 0) : m.totalCost || 0),
        0
      );
      const linTotal = verifiedTakeoffs
        .filter((m) => m.unit === 'm')
        .reduce((acc, m) => acc + (m.isDeduction ? -m.quantity : m.quantity), 0);
      const areaTotal = verifiedTakeoffs
        .filter((m) => m.unit === 'm2')
        .reduce((acc, m) => acc + (m.isDeduction ? -m.quantity : m.quantity), 0);
      const volTotal = verifiedTakeoffs
        .filter((m) => m.unit === 'm3')
        .reduce((acc, m) => acc + (m.isDeduction ? -m.quantity : m.quantity), 0);

      const hasBlocked = uncalibratedTakeoffs.length > 0 || (bimSummary?.unconfirmedElementsCount || 0) > 0;

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject ? `جدول الكميات الموثق لمشروع ${targetProject.name}` : 'جدول الكميات',
        subtitleEn: targetProject ? `Verified BOQ Takeoff for ${targetProject.name}` : 'BOQ Takeoff',
        generatedAt: nowIso,
        dataSources: ['كشف حصر الكميات المحفوظ (Verified Only)', 'ربط BIM 5D المعتمد'],
        hasUnverifiedData: verifiedTakeoffs.length === 0 || hasBlocked,
        unverifiedReasonsAr: [
          ...(verifiedTakeoffs.length === 0 ? ['لا توجد بنود BOQ موثقة محفوظة لهذا المشروع'] : []),
          ...(uncalibratedTakeoffs.length > 0
            ? [`تم استبعاد ${uncalibratedTakeoffs.length} بند غير معاير من الكشف الرسمي`]
            : []),
          ...((bimSummary?.unconfirmedElementsCount || 0) > 0
            ? [`يوجد ${bimSummary?.unconfirmedElementsCount} عنصر BIM غير مؤكد لم يُرحّل إلى BOQ`]
            : []),
        ],
        unverifiedReasonsEn: [
          ...(verifiedTakeoffs.length === 0 ? ['No verified BOQ items saved for this project'] : []),
          ...(uncalibratedTakeoffs.length > 0 ? [`Excluded ${uncalibratedTakeoffs.length} uncalibrated item(s)`] : []),
          ...((bimSummary?.unconfirmedElementsCount || 0) > 0
            ? [`${bimSummary?.unconfirmedElementsCount} unconfirmed BIM element(s) kept out of BOQ`]
            : []),
        ],
        recommendedStatus: verifiedTakeoffs.length === 0 ? 'draft' : hasBlocked ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'أطوال (m)', labelEn: 'Linear (m)', value: `${linTotal.toFixed(2)} m`, tone: 'neutral' },
          { labelAr: 'مساحات (m²)', labelEn: 'Area (m²)', value: `${areaTotal.toFixed(2)} m²`, tone: 'neutral' },
          { labelAr: 'حجوم (m³)', labelEn: 'Volume (m³)', value: `${volTotal.toFixed(2)} m³`, tone: 'info' },
          { labelAr: 'إجمالي التكلفة (د.إ)', labelEn: 'Total Cost (AED)', value: `${Math.round(totalBoqCost).toLocaleString()}`, tone: 'success' },
        ],
        columns: [
          { key: 'idx', labelAr: '#', labelEn: '#', align: 'center', mono: true },
          { key: 'name', labelAr: 'بيان الأعمال والمواصفات', labelEn: 'Work Description' },
          { key: 'category', labelAr: 'الفئة', labelEn: 'Category', align: 'center' },
          { key: 'source', labelAr: 'المصدر', labelEn: 'Source', align: 'center', mono: true },
          { key: 'unit', labelAr: 'الوحدة', labelEn: 'Unit', align: 'center', mono: true },
          { key: 'qty', labelAr: 'الكمية', labelEn: 'Qty', align: 'end', mono: true },
          { key: 'unitRate', labelAr: 'سعر الوحدة', labelEn: 'Unit Rate', align: 'end', mono: true },
          { key: 'totalCost', labelAr: 'الإجمالي (د.إ)', labelEn: 'Total (AED)', align: 'end', mono: true },
        ],
        rows: verifiedTakeoffs.map((m, idx) => {
          const signedQty = m.isDeduction ? -m.quantity : m.quantity;
          const signedCost = m.isDeduction ? -(m.totalCost || 0) : m.totalCost || 0;
          return {
            idx: idx + 1,
            name: m.name,
            category: m.category,
            source: m.sourceEngine || 'canvas',
            unit: m.unit,
            qty: Number(signedQty.toFixed(3)),
            unitRate: Number((m.totalUnitRate || 0).toFixed(2)),
            totalCost: Number(signedCost.toFixed(2)),
          };
        }),
        notesAr: [
          'البنود المدرجة مفلترة بصرامة لاستبعاد أي عناصر تجريبية (isDemo) أو غير معايرة (isUncalibrated) أو عناصر BIM غير معتمدة.',
        ],
        notesEn: [
          'Strict governance applied: demo, uncalibrated, and unconfirmed BIM items are excluded from official BOQ.',
        ],
      };
    }

    // 8. BIM RELIABILITY & PROVENANCE
    case 'bim_reliability': {
      const hasModel = bimElements.length > 0 && bimReport !== null;
      const badge = bimReport?.modelVerificationStatus || (hasModel ? 'PARTIALLY EXTRACTED' : 'EXTRACTION FAILED');
      const unconfirmedCount = bimElements.filter((el) => !isBimElementBoqEligible(el)).length;
      const prov = bimReport?.provenanceBreakdown;

      const byStatusRows: Record<string, string | number>[] = hasModel
        ? [
            {
              metric: 'حالة التحقق العامة للنموذج (Verification Gate)',
              value: badge,
              details: `المصدر: ${bimReport?.sourceFile || '—'} (${bimReport?.sourceType || 'unknown'})`,
            },
            {
              metric: 'نسبة التحقق الفعلي من المخطط (Real Verification Ratio)',
              value: `${bimReport?.realVerificationRatio ?? 0}%`,
              details: `${bimReport?.verifiedCount ?? 0} عنصر مؤكد من أصل ${bimElements.length}`,
            },
            {
              metric: 'عناصر مصدر هندسي مباشر (Source Geometry: IFC / DXF)',
              value: prov?.sourceDataCount ?? bimElements.filter((e) => e.provenance === 'source_geometry').length,
              details: 'أبعاد ومناسيب مستخرجة مباشرة من الكيان الهندسي',
            },
            {
              metric: 'عناصر رصد بصري للمخططات الممسوحة (CV Raster)',
              value: prov?.cvDetectedCount ?? bimElements.filter((e) => e.provenance === 'cv_raster_detected').length,
              details: 'عناصر مستكشفة بصرياً وتحتاج مراجعة/اعتماد مهندس',
            },
            {
              metric: 'عناصر معايرة بالغلاف (Calibrated Envelope)',
              value: prov?.calibratedCount ?? bimElements.filter((e) => e.provenance === 'calibrated_envelope').length,
              details: 'مستنتجة من المعايرة اليدوية دون اعتماد تلقائي',
            },
            {
              metric: 'عناصر معتمدة من المهندس (Engineer Approved)',
              value: bimElements.filter((e) => Boolean(e.engineerApproved)).length,
              details: 'اعتماد فردي موثق بالهوية والتاريخ',
            },
            {
              metric: 'حجم الخرسانة الإنشائية (m³)',
              value: `${bimSummary?.structuralConcreteVolumeM3 ?? 0} m³`,
              details: `قيمة 5D المؤكدة: ${(bimSummary?.confirmedCostAed ?? 0).toLocaleString()} د.إ`,
            },
            {
              metric: 'مساحة الجدران والواجهات الصافية (m²)',
              value: `${bimSummary?.wallAndGlassAreaM2 ?? 0} m²`,
              details: `بعد خصم الفتحات: ${bimElements.reduce((s, e) => s + (e.deductedOpeningAreaM2 || 0), 0).toFixed(2)} m²`,
            },
          ]
        : [];

      const notVerified = !hasModel || badge !== 'BIM VERIFIED' || unconfirmedCount > 0;
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject ? `تقرير موثوقية نموذج BIM لمشروع ${targetProject.name}` : 'موثوقية نموذج BIM',
        subtitleEn: targetProject ? `BIM provenance & reliability report for ${targetProject.name}` : 'BIM Reliability',
        generatedAt: nowIso,
        dataSources: ['مخزن نماذج BIM 3D المحفوظة (albunyan_bim_model)'],
        hasUnverifiedData: notVerified,
        unverifiedReasonsAr: !hasModel
          ? ['لم يتم استخراج أو حفظ نموذج BIM لهذا المشروع بعد']
          : unconfirmedCount > 0 || badge !== 'BIM VERIFIED'
          ? [`حالة النموذج ${badge} ويوجد ${unconfirmedCount} عنصر غير مؤكد للترحيل`]
          : [],
        unverifiedReasonsEn: !hasModel
          ? ['No saved BIM model found for this project']
          : unconfirmedCount > 0 || badge !== 'BIM VERIFIED'
          ? [`Model badge is ${badge} with ${unconfirmedCount} unconfirmed element(s)`]
          : [],
        recommendedStatus: !hasModel ? 'draft' : notVerified ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'حالة النموذج', labelEn: 'Gate Status', value: badge, tone: badge === 'BIM VERIFIED' ? 'success' : 'warning' },
          { labelAr: 'إجمالي العناصر', labelEn: 'Total Elements', value: `${bimElements.length}`, tone: 'info' },
          { labelAr: 'نسبة الموثوقية', labelEn: 'Verification Ratio', value: `${bimReport?.realVerificationRatio ?? 0}%`, tone: 'neutral' },
          { labelAr: 'عناصر غير مؤكدة', labelEn: 'Unconfirmed', value: `${unconfirmedCount}`, tone: unconfirmedCount > 0 ? 'danger' : 'success' },
        ],
        columns: [
          { key: 'metric', labelAr: 'مؤشر الموثوقية / المكون الهندسي', labelEn: 'Reliability Metric' },
          { key: 'value', labelAr: 'القيمة / العدد', labelEn: 'Value', align: 'center', mono: true },
          { key: 'details', labelAr: 'تفاصيل المصدر والتدقيق', labelEn: 'Provenance Details' },
        ],
        rows: byStatusRows,
        notesAr: bimReport?.clarificationsNeeded?.length
          ? bimReport.clarificationsNeeded
          : ['يُقاس التطابق فقط على العناصر ذات المصدر الموثق أو المعتمدة فردياً من المهندس.'],
        notesEn: ['Model verification strictly differentiates source geometry from inferred or unconfirmed elements.'],
      };
    }

    // 9. BIM ELEMENT-BY-ELEMENT APPROVALS
    case 'bim_approvals': {
      const approvedCount = bimElements.filter((e) => Boolean(e.engineerApproved) || e.status === 'verified').length;
      const unapprovedCount = bimElements.length - approvedCount;

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject ? `سجل الاعتماد الفردي لعناصر BIM (${bimElements.length} عنصر)` : 'اعتماد العناصر',
        subtitleEn: targetProject ? `Element-by-element approval log (${bimElements.length} elements)` : 'BIM Approvals',
        generatedAt: nowIso,
        dataSources: ['نموذج BIM 3D وسجل اعتماد المهندس لكل عنصر'],
        hasUnverifiedData: bimElements.length === 0 || unapprovedCount > 0,
        unverifiedReasonsAr:
          bimElements.length === 0
            ? ['لا توجد عناصر BIM محفوظة للمشروع']
            : unapprovedCount > 0
            ? [`يوجد ${unapprovedCount} عنصر بدون اعتماد هندسي نهائي`]
            : [],
        unverifiedReasonsEn:
          bimElements.length === 0
            ? ['No BIM elements saved for this project']
            : unapprovedCount > 0
            ? [`${unapprovedCount} element(s) pending engineer approval`]
            : [],
        recommendedStatus: bimElements.length === 0 ? 'draft' : unapprovedCount > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'إجمالي العناصر', labelEn: 'Total Elements', value: `${bimElements.length}`, tone: 'info' },
          { labelAr: 'عناصر معتمدة/مؤكدة', labelEn: 'Approved / Verified', value: `${approvedCount}`, tone: 'success' },
          { labelAr: 'بانتظار الاعتماد', labelEn: 'Pending Approval', value: `${unapprovedCount}`, tone: unapprovedCount > 0 ? 'warning' : 'success' },
        ],
        columns: [
          { key: 'id', labelAr: 'المعرف', labelEn: 'Element ID', align: 'center', mono: true },
          { key: 'name', labelAr: 'العنصر الهندسي', labelEn: 'Element' },
          { key: 'category', labelAr: 'الفئة', labelEn: 'Category', align: 'center' },
          { key: 'level', labelAr: 'الطابق / المحور', labelEn: 'Level / Grid', align: 'center' },
          { key: 'provenance', labelAr: 'المصدر', labelEn: 'Provenance', align: 'center' },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
          { key: 'engineerApproved', labelAr: 'اعتماد المهندس', labelEn: 'Engineer Approval', align: 'center' },
          { key: 'approvedAt', labelAr: 'تاريخ الاعتماد', labelEn: 'Approved At', align: 'center', mono: true },
        ],
        rows: bimElements.map((el) => ({
          id: el.id,
          name: el.name,
          category: el.category,
          level: `${el.level} (${el.gridRef})`,
          provenance: el.provenance || el.sourceType || '—',
          status: el.status,
          engineerApproved: el.engineerApproved ? 'معتمد فردياً' : el.status === 'verified' ? 'مؤكد من المصدر' : 'غير معتمد',
          approvedAt: el.engineerApprovedAt ? el.engineerApprovedAt.slice(0, 16).replace('T', ' ') : '—',
        })),
        notesAr: ['لا يُرحّل أي عنصر غير مؤكد أو غير معتمد إلى كشف الكميات الرسمي BOQ Live.'],
        notesEn: ['Each element tracks its independent engineer sign-off and timestamp before entering BOQ Live.'],
      };
    }

    // 10. QUANTITIES COMPARISON (PDF vs DXF/IFC BIM)
    case 'quantities_comparison': {
      const catAgg = new Map<
        string,
        { pdfQty: number; bimQty: number; unit: string; bimCount: number; pdfCount: number }
      >();

      for (const m of verifiedTakeoffs) {
        if (m.sourceEngine === 'bim_sync') continue; // compare raw PDF/Canvas vs BIM model!
        const key = `${m.category}::${m.unit}`;
        const prev = catAgg.get(key) || { pdfQty: 0, bimQty: 0, unit: m.unit, bimCount: 0, pdfCount: 0 };
        prev.pdfQty += m.isDeduction ? -m.quantity : m.quantity;
        prev.pdfCount += 1;
        catAgg.set(key, prev);
      }

      for (const el of bimElements) {
        const cat = mapBimCategoryToTakeoffCategory(el.category);
        const { quantity, unit } = computeBimElementQuantityAndUnit(el);
        const key = `${cat}::${unit}`;
        const prev = catAgg.get(key) || { pdfQty: 0, bimQty: 0, unit, bimCount: 0, pdfCount: 0 };
        prev.bimQty += quantity;
        prev.bimCount += 1;
        catAgg.set(key, prev);
      }

      const compRows: Record<string, string | number>[] = [];
      let mismatchWarnCount = 0;

      for (const [key, agg] of catAgg.entries()) {
        const [category] = key.split('::');
        const pdfQty = Number(agg.pdfQty.toFixed(2));
        const bimQty = Number(agg.bimQty.toFixed(2));
        const diff = Number((bimQty - pdfQty).toFixed(2));
        const base = Math.max(Math.abs(pdfQty), Math.abs(bimQty), 0.001);
        const diffPct = agg.pdfCount > 0 && agg.bimCount > 0 ? Number(((Math.abs(diff) / base) * 100).toFixed(1)) : null;

        let reconciliation = 'مصدر واحد فقط';
        if (agg.pdfCount > 0 && agg.bimCount > 0) {
          if (diffPct !== null && diffPct <= 5) reconciliation = 'مطابق (ضمن 5%)';
          else {
            reconciliation = 'تفاوت يتطلب مراجعة';
            mismatchWarnCount += 1;
          }
        }

        compRows.push({
          category,
          unit: agg.unit,
          pdfQty,
          bimQty,
          diff,
          diffPct: diffPct !== null ? `${diffPct}%` : '—',
          status: reconciliation,
        });
      }

      const hasBothSources = compRows.some((r) => r.status !== 'مصدر واحد فقط');
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject
          ? `مقارنة الكميات بين لوحات PDF ونموذج BIM (${bimReport?.sourceType?.toUpperCase() || 'BIM'}) — ${targetProject.name}`
          : 'مقارنة الكميات',
        subtitleEn: targetProject ? `PDF vs DXF/IFC BIM quantity reconciliation — ${targetProject.name}` : 'Quantities Comparison',
        generatedAt: nowIso,
        dataSources: ['قياسات PDF/Canvas المعايرة', 'كميات نموذج BIM المحفوظ'],
        hasUnverifiedData: compRows.length === 0 || !hasBothSources || mismatchWarnCount > 0,
        unverifiedReasonsAr:
          compRows.length === 0
            ? ['لا توجد كميات PDF أو BIM محفوظة للمقارنة']
            : !hasBothSources
            ? ['يلزم توفر مصدرين على الأقل (PDF + نموذج BIM) لإتمام المطابقة']
            : mismatchWarnCount > 0
            ? [`تم رصد ${mismatchWarnCount} بند بفارق يتجاوز 5% بين PDF وBIM`]
            : [],
        unverifiedReasonsEn:
          compRows.length === 0
            ? ['No PDF or BIM quantities saved to compare']
            : !hasBothSources
            ? ['Both PDF takeoff and BIM model quantities are required for reconciliation']
            : mismatchWarnCount > 0
            ? [`${mismatchWarnCount} category variance(s) > 5% detected`]
            : [],
        recommendedStatus: compRows.length === 0 ? 'draft' : !hasBothSources || mismatchWarnCount > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'بنود المقارنة', labelEn: 'Compared Categories', value: `${compRows.length}`, tone: 'info' },
          { labelAr: 'بنود مزدوجة المصدر', labelEn: 'Dual-Source Matches', value: `${compRows.filter((r) => r.status !== 'مصدر واحد فقط').length}`, tone: 'neutral' },
          { labelAr: 'فروقات تتجاوز 5%', labelEn: 'Variances > 5%', value: `${mismatchWarnCount}`, tone: mismatchWarnCount > 0 ? 'danger' : 'success' },
        ],
        columns: [
          { key: 'category', labelAr: 'فئة الأعمال', labelEn: 'Category' },
          { key: 'unit', labelAr: 'الوحدة', labelEn: 'Unit', align: 'center', mono: true },
          { key: 'pdfQty', labelAr: 'كمية PDF/Takeoff', labelEn: 'PDF Qty', align: 'end', mono: true },
          { key: 'bimQty', labelAr: 'كمية DXF/IFC/BIM', labelEn: 'BIM Qty', align: 'end', mono: true },
          { key: 'diff', labelAr: 'الفارق', labelEn: 'Delta', align: 'end', mono: true },
          { key: 'diffPct', labelAr: 'نسبة الفارق', labelEn: 'Delta %', align: 'center', mono: true },
          { key: 'status', labelAr: 'نتيجة المطابقة', labelEn: 'Status', align: 'center' },
        ],
        rows: compRows,
        notesAr: [
          'مقارنة صافية بين الكميات المقاسة من المخططات (PDF/Canvas) وكميات نموذج BIM (IFC/DXF) المجمعة حسب الفئة والوحدة.',
        ],
        notesEn: [
          'Reconciles PDF/Takeoff quantities with BIM model quantities grouped cleanly by BOQ category and unit.',
        ],
      };
    }

    // 11. GIS PLOT & SETBACKS
    case 'gis_plot': {
      const gis = targetProject?.gisData;
      const utm = gis ? wgs84ToUtm40N(Number(gis.latitude), Number(gis.longitude)) : null;
      const poly = gis?.boundaryPoints ? computePolygonMetrics(gis.boundaryPoints) : null;
      const safeSetbacks = {
        front: gis?.setbacks?.front ?? 0,
        rear: gis?.setbacks?.rear ?? 0,
        sideLeft: gis?.setbacks?.sideLeft ?? 0,
        sideRight: gis?.setbacks?.sideRight ?? 0,
      };
      const setback =
        gis?.boundaryPoints && gis.boundaryPoints.length >= 3
          ? computeSetbackPolygon(gis.boundaryPoints, safeSetbacks)
          : null;
      const rel = classifyGisReliability(gis);

      const gisWarning =
        !rel.hasValidCoords ||
        rel.status === 'ESTIMATED / UNVERIFIED' ||
        Boolean(setback?.requiresHumanReview) ||
        !poly;

      const rows: Record<string, string | number>[] = gis
        ? [
            { field: 'رقم القطعة / الحوض', value: `${gis.plotNumber || '—'} / حوض ${gis.basinNumber || '—'}` },
            { field: 'المنطقة والقطاع', value: `${gis.sectorName || '—'} — ${gis.emirate || '—'}` },
            { field: 'الاستعمال التخطيطي (Zoning)', value: gis.zoning || '—' },
            {
              field: 'إحداثيات WGS84',
              value: rel.hasValidCoords ? `${Number(gis.latitude).toFixed(6)}°N, ${Number(gis.longitude).toFixed(6)}°E` : 'غير متوفرة',
            },
            {
              field: 'إسقاط UTM Zone 40N (EPSG:32640)',
              value: utm ? `E ${utm.easting} m / N ${utm.northing} m` : 'غير متاح',
            },
            { field: 'موثوقية المصدر الجغرافي', value: rel.status },
            {
              field: 'المساحة المسجلة للقطعة',
              value: `${gis.plotAreaSqFt?.toLocaleString() || '—'} قدم² (${gis.plotAreaSqM || 0} م²)`,
            },
            {
              field: 'مساحة ومحيط المضلع الهندسي (Shoelace)',
              value: poly ? `${poly.areaSqM} م² (محيط ${poly.perimeterM} م)` : 'لا توجد نقاط مضلع',
            },
            {
              field: 'الارتدادات التنظيمية (م)',
              value: `أمامي ${safeSetbacks.front}م · خلفي ${safeSetbacks.rear}م · أيسر ${safeSetbacks.sideLeft}م · أيمن ${safeSetbacks.sideRight}م`,
            },
            {
              field: 'صافي نطاق البناء بعد الارتدادات',
              value: setback?.requiresHumanReview
                ? `HUMAN REVIEW REQUIRED (${setback.reviewReasonEn || 'تحذير هندسي'})`
                : setback?.fitsWithinPlot
                ? `${setback.netBuildableAreaSqM} م² (${setback.coverageRatioPct}% تغطية)`
                : 'الارتدادات تتجاوز أبعاد المضلع',
            },
          ]
        : [];

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject ? `البيانات المساحية للقطعة #${gis?.plotNumber || '—'} — ${targetProject.name}` : 'بطاقة GIS',
        subtitleEn: targetProject ? `Cadastral survey & setbacks for Plot #${gis?.plotNumber || '—'}` : 'GIS Plot',
        generatedAt: nowIso,
        dataSources: ['محرك GIS الجيوديسي (WGS84 / UTM 40N)', 'محرك الارتدادات الهندسي'],
        hasUnverifiedData: gisWarning,
        unverifiedReasonsAr: [
          ...(!rel.hasValidCoords ? ['إحداثيات WGS84 مفقودة'] : []),
          ...(rel.status === 'ESTIMATED / UNVERIFIED' ? ['مصدر الإحداثيات غير معتمد مساحياً'] : []),
          ...(setback?.requiresHumanReview ? [setback.reviewReasonAr || 'HUMAN REVIEW REQUIRED'] : []),
        ],
        unverifiedReasonsEn: [
          ...(!rel.hasValidCoords ? ['Missing WGS84 coordinates'] : []),
          ...(setback?.requiresHumanReview ? [setback.reviewReasonEn || 'HUMAN REVIEW REQUIRED'] : []),
        ],
        recommendedStatus: !gis ? 'draft' : gisWarning ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'حالة الإحداثيات', labelEn: 'Reliability', value: rel.status, tone: rel.status === 'SURVEY VERIFIED' ? 'success' : 'warning' },
          { labelAr: 'مساحة المضلع', labelEn: 'Polygon Area', value: poly ? `${poly.areaSqM} m²` : '—', tone: 'info' },
          {
            labelAr: 'المسطح الصافي',
            labelEn: 'Net Buildable',
            value: setback?.fitsWithinPlot ? `${setback.netBuildableAreaSqM} m²` : setback?.requiresHumanReview ? 'REVIEW' : '0 m²',
            tone: setback?.requiresHumanReview ? 'danger' : 'success',
          },
        ],
        columns: [
          { key: 'field', labelAr: 'البيان المساحي / التنظيمي', labelEn: 'Survey Parameter' },
          { key: 'value', labelAr: 'القيمة الهندسية المحسوبة', labelEn: 'Computed Value', mono: true },
        ],
        rows,
        notesAr: ['تُحسب الارتدادات بطريقة الإزاحة العمودية الحقيقية لحواف المضلع (True Inward Edge-Normal Offset).'],
        notesEn: ['Setbacks computed using true perpendicular inward edge-normal offset solver.'],
      };
    }

    // 12. HANDOVER PROTOCOL
    case 'handover': {
      const p = targetProject;
      const inspDocs = (p?.documents || []).filter((d) => d.category === 'inspection');
      const rows: Record<string, string | number>[] = p
        ? [
            { item: 'نسبة الإنجاز الفعلي بالموقع', reading: `${p.actualProgress}% (المخطط: ${p.plannedProgress}%)`, status: p.actualProgress >= 95 ? 'جاهز للاستلام' : 'قيد التنفيذ' },
            {
              item: 'نموذج BIM 3D المحفوظ',
              reading: bimSummary
                ? `${bimSummary.totalElements} عنصر · خرسانة ${bimSummary.structuralConcreteVolumeM3} م³`
                : 'لم يتم حفظ نموذج BIM بعد',
              status: bimSummary && bimSummary.unconfirmedElementsCount === 0 ? 'موثق' : 'يتطلب مراجعة',
            },
            {
              item: 'كشف حصر الكميات BOQ الموثق',
              reading: `${verifiedTakeoffs.length} بنداً موثقاً`,
              status: verifiedTakeoffs.length > 0 ? 'مربوط بالمشروع' : 'لا توجد بنود',
            },
            {
              item: 'الارتدادات التنظيمية GIS',
              reading: `أمامي ${p.gisData?.setbacks?.front ?? 0}م · خلفي ${p.gisData?.setbacks?.rear ?? 0}م`,
              status: classifyGisReliability(p.gisData).status,
            },
            {
              item: 'تقارير الفحص والتربة المرفقة',
              reading: `${inspDocs.length} مستند فحص`,
              status: inspDocs.length > 0 ? 'مرفق' : 'مفقود',
            },
          ]
        : [];
      const blocked = !p || !bimSummary || bimSummary.unconfirmedElementsCount > 0 || p.actualProgress < 100;
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: p ? `محضر الفحص والاستلام الفني — ${p.name}` : 'محضر الاستلام',
        subtitleEn: p ? `Technical handover inspection — ${p.name}` : 'Technical Handover',
        generatedAt: nowIso,
        dataSources: ['سجل المشروع', 'نموذج BIM', 'حصر الكميات', 'مستندات الفحص'],
        hasUnverifiedData: blocked,
        unverifiedReasonsAr: blocked ? ['يتطلب الاستلام النهائي اكتمال الإنجاز وتوثيق BIM/المستندات بنسبة 100%'] : [],
        unverifiedReasonsEn: blocked ? ['Final handover requires 100% progress and complete BIM/inspection documentation'] : [],
        recommendedStatus: !p ? 'draft' : blocked ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'الإنجاز الحالي', labelEn: 'Progress', value: `${p?.actualProgress ?? 0}%`, tone: 'info' },
          { labelAr: 'خرسانة BIM', labelEn: 'BIM Concrete', value: `${bimSummary?.structuralConcreteVolumeM3 ?? 0} m³`, tone: 'neutral' },
          { labelAr: 'بنود الفحص', labelEn: 'Inspection Docs', value: `${inspDocs.length}`, tone: inspDocs.length > 0 ? 'success' : 'warning' },
        ],
        columns: [
          { key: 'item', labelAr: 'بند الفحص والاستلام', labelEn: 'Inspection Item' },
          { key: 'reading', labelAr: 'القراءة الفعلية من النظام', labelEn: 'System Reading', mono: true },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
        ],
        rows,
        notesAr: ['جميع القراءات في هذا المحضر مرتبطة ببيانات المشروع الفعلي وليست نصوصاً جاهزة ثابتة.'],
        notesEn: ['Every metric in this handover sheet reflects live verified project data.'],
      };
    }

    // 13. NON-CONFORMANCE & ENGINEERING REVIEW
    case 'non_conformance': {
      const ncRows: Record<string, string | number>[] = [];

      // Unconfirmed BIM elements
      for (const el of bimElements) {
        if (!isBimElementBoqEligible(el)) {
          ncRows.push({
            domain: 'BIM 3D',
            ref: el.id,
            issue: `عنصر غير مؤكد للترحيل: ${el.name} (${el.gridRef})`,
            reason: `الحالة: ${el.status} · الثقة: ${el.confidence || 'غير محدد'} · المصدر: ${el.provenance || el.sourceType || '—'}`,
            action: 'يتطلب فحص الأبعاد واعتماد المهندس الفردي قبل الترحيل إلى BOQ',
          });
        }
      }

      // Model audit issues
      for (const iss of bimReport?.issues || []) {
        if (!iss.resolved) {
          ncRows.push({
            domain: 'BIM Audit',
            ref: iss.elementId || iss.id,
            issue: iss.title,
            reason: iss.description,
            action: iss.severity === 'high' ? 'معالجة إلزامية فورية' : 'مراجعة هندسية مطلوبة',
          });
        }
      }

      // Uncalibrated PDF/Takeoff measurements
      for (const um of uncalibratedTakeoffs) {
        ncRows.push({
          domain: 'PDF / Takeoff',
          ref: um.id,
          issue: `قياس غير معاير مستبعد من BOQ: ${um.name}`,
          reason: `الكمية المسجلة: ${um.quantity} ${um.unit} بدون مقياس معتمد`,
          action: 'إجراء معايرة بمقياس معلوم لنقطتين في عارض المخططات',
        });
      }

      // GIS review blockers
      if (targetProject?.gisData) {
        const rel = classifyGisReliability(targetProject.gisData);
        const sb =
          targetProject.gisData.boundaryPoints && targetProject.gisData.boundaryPoints.length >= 3
            ? computeSetbackPolygon(targetProject.gisData.boundaryPoints, targetProject.gisData.setbacks)
            : null;
        if (!rel.hasValidCoords || rel.status === 'ESTIMATED / UNVERIFIED') {
          ncRows.push({
            domain: 'GIS / Survey',
            ref: targetProject.gisData.plotNumber,
            issue: `موثوقية إحداثيات غير معتمدة (${rel.status})`,
            reason: rel.labelAr,
            action: 'إدخال إحداثيات الكروكي المعتمد (Survey Croquis)',
          });
        }
        if (sb?.requiresHumanReview) {
          ncRows.push({
            domain: 'GIS Setbacks',
            ref: targetProject.gisData.plotNumber,
            issue: 'HUMAN REVIEW REQUIRED في مضلع الارتدادات',
            reason: sb.reviewReasonAr || 'تداخل أو تقاطع ذاتي في الارتدادات',
            action: 'مراجعة مهندس المساحة يدوياً وتعديل الارتدادات أو حدود القطعة',
          });
        }
      }

      // Action-required Gov Transactions for target project
      for (const tx of governmentTransactions) {
        if ((!targetProject || tx.projectId === targetProject.id) && tx.status === 'action_required') {
          ncRows.push({
            domain: 'Government',
            ref: tx.transactionNumber,
            issue: `${tx.authority}: ${tx.serviceName}`,
            reason: tx.notes || 'حالة المعاملة: مطلوب إجراء / تعديل من الجهة المختصة',
            action: 'استكمال المتطلبات ورفع المخططات المعدلة',
          });
        }
      }

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject ? `تدقيق عدم المطابقة وبنود المراجعة الهندسية — ${targetProject.name}` : 'عدم المطابقة',
        subtitleEn: targetProject ? `Non-conformance & review items — ${targetProject.name}` : 'Non-Conformance',
        generatedAt: nowIso,
        dataSources: ['تدقيق BIM 3D', 'فحص معايرة PDF', 'فحص GIS والمضلعات', 'المعاملات الحكومية'],
        hasUnverifiedData: ncRows.length > 0,
        unverifiedReasonsAr: ncRows.length > 0 ? [`تم رصد ${ncRows.length} حالة عدم مطابقة أو بند يتطلب مراجعة هندسية`] : [],
        unverifiedReasonsEn: ncRows.length > 0 ? [`${ncRows.length} open non-conformance / review item(s) detected`] : [],
        recommendedStatus: ncRows.length > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'حالات عدم المطابقة', labelEn: 'Open NCRs', value: `${ncRows.length}`, tone: ncRows.length > 0 ? 'danger' : 'success' },
          { labelAr: 'مشروع الفحص', labelEn: 'Project', value: targetProject?.code || 'ALL', tone: 'info' },
        ],
        columns: [
          { key: 'domain', labelAr: 'المحرك / القسم', labelEn: 'Engine', align: 'center' },
          { key: 'ref', labelAr: 'المرجع', labelEn: 'Ref', align: 'center', mono: true },
          { key: 'issue', labelAr: 'بند عدم المطابقة', labelEn: 'Finding' },
          { key: 'reason', labelAr: 'السبب الفني', labelEn: 'Technical Reason' },
          { key: 'action', labelAr: 'الإجراء التصحيحي المطلوب', labelEn: 'Corrective Action' },
        ],
        rows: ncRows,
        notesAr: [
          ncRows.length === 0
            ? 'لا توجد أي حالات عدم مطابقة مفتوحة على المشروع المحدد.'
            : 'يجب إغلاق جميع البنود أعلاه أو اعتمادها هندسياً قبل إمكانية اعتماد التقارير النهائية للمشروع.',
        ],
        notesEn: [
          ncRows.length === 0
            ? 'Zero open non-conformance findings for selected project.'
            : 'Resolve or approve all findings before issuing final certified approval.',
        ],
      };
    }

    // 14. PROJECT DOCUMENTS REGISTRY
    case 'project_documents': {
      const docs = targetProject?.documents || [];
      const draftDocs = docs.filter((d) => d.status !== 'approved').length;
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: targetProject ? `أرشيف مستندات مشروع ${targetProject.name} (${docs.length} ملفاً)` : 'سجل المستندات',
        subtitleEn: targetProject ? `Project document registry — ${targetProject.name}` : 'Documents Registry',
        generatedAt: nowIso,
        dataSources: ['مركز المستندات والمخططات بالمشروع'],
        hasUnverifiedData: docs.length === 0 || draftDocs > 0,
        unverifiedReasonsAr:
          docs.length === 0
            ? ['لا توجد مستندات مرفوعة لهذا المشروع']
            : draftDocs > 0
            ? [`يوجد ${draftDocs} مستند بحالة مسودة أو قيد المراجعة`]
            : [],
        unverifiedReasonsEn:
          docs.length === 0
            ? ['No uploaded documents attached to this project']
            : draftDocs > 0
            ? [`${draftDocs} document(s) in draft/under_review status`]
            : [],
        recommendedStatus: docs.length === 0 ? 'draft' : draftDocs > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'إجمالي الملفات', labelEn: 'Total Files', value: `${docs.length}`, tone: 'info' },
          { labelAr: 'ملفات معتمدة', labelEn: 'Approved', value: `${docs.filter((d) => d.status === 'approved').length}`, tone: 'success' },
          { labelAr: 'مخزن IndexedDB/Cloud', labelEn: 'Binary Linked', value: `${docs.filter((d) => Boolean(d.storageKey || d.url)).length}`, tone: 'neutral' },
        ],
        columns: [
          { key: 'idx', labelAr: '#', labelEn: '#', align: 'center', mono: true },
          { key: 'title', labelAr: 'عنوان المستند', labelEn: 'Document Title' },
          { key: 'category', labelAr: 'التصنيف', labelEn: 'Category', align: 'center' },
          { key: 'fileName', labelAr: 'اسم الملف', labelEn: 'File Name', mono: true },
          { key: 'fileSize', labelAr: 'الحجم', labelEn: 'Size', align: 'center', mono: true },
          { key: 'uploadDate', labelAr: 'تاريخ الرفع', labelEn: 'Uploaded', align: 'center', mono: true },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
        ],
        rows: docs.map((d, i) => ({
          idx: i + 1,
          title: d.title,
          category: d.category,
          fileName: d.fileName,
          fileSize: d.fileSize || '—',
          uploadDate: d.uploadDate || '—',
          status: d.status === 'approved' ? 'معتمد' : d.status === 'under_review' ? 'قيد المراجعة' : 'مسودة',
        })),
        notesAr: ['بيان ملفات المشروع الفعلية دون اختلاق ملفات غير مرفوعة.'],
        notesEn: ['Reflects actual attached documents without fabricated file placeholders.'],
      };
    }

    // 15. FINANCIAL — PROJECT VALUES SUMMARY
    case 'financial_project_values': {
      const totalVal = filteredProjects.reduce((s, p) => s + (p.approvedBudget || 0), 0);
      const zeroBudgetCount = filteredProjects.filter((p) => !p.approvedBudget || p.approvedBudget <= 0).length;
      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: `ملخص قيم المشاريع المعتمدة لعدد ${filteredProjects.length} مشروعاً (درهم إماراتي)`,
        subtitleEn: `Approved project contract values across ${filteredProjects.length} projects (AED)`,
        generatedAt: nowIso,
        dataSources: ['السجل المالي التعاقدي للمشاريع'],
        hasUnverifiedData: filteredProjects.length === 0 || zeroBudgetCount > 0,
        unverifiedReasonsAr:
          zeroBudgetCount > 0 ? [`يوجد ${zeroBudgetCount} مشروع بدون قيمة تعاقدية مدخلة`] : [],
        unverifiedReasonsEn:
          zeroBudgetCount > 0 ? [`${zeroBudgetCount} project(s) have zero approved contract value`] : [],
        recommendedStatus: filteredProjects.length === 0 ? 'draft' : zeroBudgetCount > 0 ? 'reviewed' : 'approved',
        kpis: [
          { labelAr: 'عدد المشاريع', labelEn: 'Projects', value: `${filteredProjects.length}`, tone: 'info' },
          { labelAr: 'إجمالي قيم المشاريع (د.إ)', labelEn: 'Total Project Values', value: `${totalVal.toLocaleString()} AED`, tone: 'success' },
          { labelAr: 'مشاريع بقيمة مسجلة', labelEn: 'With Contract Value', value: `${filteredProjects.length - zeroBudgetCount}`, tone: 'neutral' },
        ],
        columns: [
          { key: 'code', labelAr: 'الكود', labelEn: 'Code', align: 'center', mono: true },
          { key: 'name', labelAr: 'المشروع', labelEn: 'Project' },
          { key: 'owner', labelAr: 'المالك', labelEn: 'Owner' },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
          { key: 'approvedBudget', labelAr: 'قيمة المشروع المعتمدة (د.إ)', labelEn: 'Project Value (AED)', align: 'end', mono: true },
        ],
        rows: filteredProjects.map((p) => ({
          code: p.code,
          name: p.name,
          owner: p.ownerName || '—',
          status: formatStatusAr(p.status),
          approvedBudget: Number(p.approvedBudget || 0),
        })),
        notesAr: ['النطاق المالي المعتمد: قيم المشاريع الإجمالية والدفعات المستلمة فقط بدون دفاتر محاسبية خارج النطاق.'],
        notesEn: ['Approved financial scope: project values and payments received only.'],
      };
    }

    // 16. FINANCIAL — PAYMENTS RECEIVED & IPC
    case 'financial_payments_received': {
      const p = targetProject;
      const ipc = p ? calculateRealProjectIpc(p, verifiedTakeoffs) : null;
      const milestones = p?.paymentMilestones || [];
      const paidTotal = p?.paidAmount || 0;
      const budget = p?.approvedBudget || 0;
      const pct = budget > 0 ? ((paidTotal / budget) * 100).toFixed(1) : '0.0';

      const rows: Record<string, string | number>[] = [];
      if (p && ipc) {
        rows.push(
          { item: 'قيمة العقد المعتمدة للمشروع', basis: 'السجل المالي', amount: ipc.approvedBudget, status: 'معتمد' },
          { item: `القيمة المكتسبة حسب الإنجاز (${p.actualProgress}%)`, basis: 'نسبة الإنجاز الفعلي', amount: ipc.earnedByProgress, status: 'محسوب' },
          { item: 'إجمالي الدفعات المستلمة فعلياً', basis: 'سجل التحصيل', amount: paidTotal, status: `${pct}% محصّل` },
          { item: 'المستخلص الحالي الإجمالي (Gross Claim)', basis: ipc.calculationBasis, amount: ipc.currentClaimGross, status: 'قيد المراجعة' },
          { item: `خصم محتجز الضمان (${ipc.retentionPercentage}%)`, basis: 'محتجز الضمان التعاقدي', amount: -ipc.retentionDeduction, status: 'مخصوم' },
          { item: 'صافي الدفعة المستحقة (Net IPC)', basis: 'بعد خصم الضمان', amount: ipc.netPayable, status: 'مستحق للصرف' }
        );
        for (const pm of milestones) {
          rows.push({
            item: `دفعة: ${pm.title} (${pm.percentage}%)`,
            basis: pm.dueDate || '—',
            amount: pm.amount,
            status: pm.status === 'paid' ? 'مستلمة' : pm.status === 'delayed' ? 'متأخرة' : 'قيد الاستحقاق',
          });
        }
      }

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: p ? `بيان الدفعات المستلمة والمستخلص المالي (IPC) — ${p.name}` : 'الدفعات المستلمة',
        subtitleEn: p ? `Payments received & IPC statement — ${p.name}` : 'Payments Received',
        generatedAt: nowIso,
        dataSources: ['دفعات المشروع المسجلة', 'محرك احتساب المستخلص الحقيقي IPC'],
        hasUnverifiedData: !p || budget === 0,
        unverifiedReasonsAr: !p ? ['لم يتم تحديد مشروع'] : budget === 0 ? ['قيمة العقد المعتمدة غير مدخلة للمشروع'] : [],
        unverifiedReasonsEn: !p ? ['No project selected'] : budget === 0 ? ['Approved project budget is zero'] : [],
        recommendedStatus: !p || budget === 0 ? 'draft' : 'approved',
        kpis: [
          { labelAr: 'قيمة المشروع (د.إ)', labelEn: 'Project Value', value: `${budget.toLocaleString()}`, tone: 'neutral' },
          { labelAr: 'الدفعات المستلمة (د.إ)', labelEn: 'Payments Received', value: `${paidTotal.toLocaleString()}`, tone: 'success' },
          { labelAr: 'نسبة التحصيل', labelEn: 'Collected %', value: `${pct}%`, tone: 'info' },
          { labelAr: 'صافي المستخلص الحالي', labelEn: 'Net IPC Payable', value: `${(ipc?.netPayable || 0).toLocaleString()}`, tone: 'warning' },
        ],
        columns: [
          { key: 'item', labelAr: 'البيان المالي / الدفعة التعاقدية', labelEn: 'Item / Milestone' },
          { key: 'basis', labelAr: 'الأساس / التاريخ', labelEn: 'Basis / Due Date', align: 'center' },
          { key: 'amount', labelAr: 'المبلغ (د.إ)', labelEn: 'Amount (AED)', align: 'end', mono: true },
          { key: 'status', labelAr: 'الحالة', labelEn: 'Status', align: 'center' },
        ],
        rows,
        notesAr: ['تُحتسب قيم المستخلصات حصراً من الإنجاز الفعلي والدفعات المسجلة وكشف الكميات الفعلي.'],
        notesEn: ['IPC figures derive strictly from recorded progress, milestones, and real BOQ values.'],
      };
    }

    // 17. FINANCIAL — PLATFORM OVERVIEW
    case 'financial_platform_overview':
    default: {
      const totalValues = filteredProjects.reduce((s, p) => s + (p.approvedBudget || 0), 0);
      const totalPaid = filteredProjects.reduce((s, p) => s + (p.paidAmount || 0), 0);
      const totalRemaining = Math.max(0, totalValues - totalPaid);
      const collectionPct = totalValues > 0 ? ((totalPaid / totalValues) * 100).toFixed(1) : '0.0';

      const statusGroups: Project['status'][] = ['under_construction', 'permitting', 'completed', 'suspended'];
      const rows = statusGroups.map((st) => {
        const list = filteredProjects.filter((p) => p.status === st);
        const val = list.reduce((s, p) => s + (p.approvedBudget || 0), 0);
        const paid = list.reduce((s, p) => s + (p.paidAmount || 0), 0);
        const pct = val > 0 ? `${((paid / val) * 100).toFixed(1)}%` : '0.0%';
        return {
          status: formatStatusAr(st),
          count: list.length,
          totalValue: val,
          paidAmount: paid,
          remaining: Math.max(0, val - paid),
          collectionPct: pct,
        };
      });

      return {
        templateId,
        category: meta.category,
        titleAr: meta.titleAr,
        titleEn: meta.titleEn,
        subtitleAr: `الملخص المالي التجميعي على مستوى المنصة (${filteredProjects.length} مشروعاً)`,
        subtitleEn: `Portfolio financial overview (${filteredProjects.length} projects)`,
        generatedAt: nowIso,
        dataSources: ['الملخص المالي المجمع لجميع المشاريع (Values & Payments Received)'],
        hasUnverifiedData: filteredProjects.length === 0,
        unverifiedReasonsAr: filteredProjects.length === 0 ? ['لا توجد مشاريع في النطاق المحدد'] : [],
        unverifiedReasonsEn: filteredProjects.length === 0 ? ['No projects in active scope'] : [],
        recommendedStatus: filteredProjects.length > 0 ? 'approved' : 'draft',
        kpis: [
          { labelAr: 'إجمالي قيم المشاريع (د.إ)', labelEn: 'Total Project Values', value: `${totalValues.toLocaleString()}`, tone: 'info' },
          { labelAr: 'إجمالي الدفعات المستلمة (د.إ)', labelEn: 'Total Payments Received', value: `${totalPaid.toLocaleString()}`, tone: 'success' },
          { labelAr: 'المتبقي التعاقدي (د.إ)', labelEn: 'Remaining Balance', value: `${totalRemaining.toLocaleString()}`, tone: 'neutral' },
          { labelAr: 'نسبة التحصيل الكلية', labelEn: 'Collection Ratio', value: `${collectionPct}%`, tone: 'success' },
        ],
        columns: [
          { key: 'status', labelAr: 'تصنيف الحالة', labelEn: 'Status Group' },
          { key: 'count', labelAr: 'عدد المشاريع', labelEn: 'Projects', align: 'center', mono: true },
          { key: 'totalValue', labelAr: 'إجمالي قيم المشاريع (د.إ)', labelEn: 'Total Values (AED)', align: 'end', mono: true },
          { key: 'paidAmount', labelAr: 'إجمالي الدفعات المستلمة (د.إ)', labelEn: 'Payments Received (AED)', align: 'end', mono: true },
          { key: 'remaining', labelAr: 'الرصيد المتبقي (د.إ)', labelEn: 'Remaining (AED)', align: 'end', mono: true },
          { key: 'collectionPct', labelAr: 'نسبة التحصيل', labelEn: 'Collected %', align: 'center', mono: true },
        ],
        rows,
        notesAr: ['النطاق المالي ملتزم بملخص قيم المشاريع والدفعات المستلمة فقط بدون أي مكونات محاسبية إضافية.'],
        notesEn: ['Financial overview summarizes approved project values and payments received across the portfolio.'],
      };
    }
  }
}

export function buildCsvContent(
  columns: ReportColumnDef[],
  rows: Record<string, string | number>[],
  isRtl: boolean
): string {
  const headerLine = columns.map((c) => escapeCsvCell(isRtl ? c.labelAr : c.labelEn)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key] ?? '')).join(',')
  );
  // Prepend UTF-8 BOM for flawless Arabic decoding in Microsoft Excel
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function buildXlsxWorkbook(dataset: GeneratedReportDataset, isRtl: boolean): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const formattedRows = dataset.rows.map((r) => {
    const out: Record<string, string | number> = {};
    for (const col of dataset.columns) {
      out[isRtl ? col.labelAr : col.labelEn] = r[col.key] ?? '';
    }
    return out;
  });

  const wsMain =
    formattedRows.length > 0
      ? XLSX.utils.json_to_sheet(formattedRows)
      : XLSX.utils.aoa_to_sheet([dataset.columns.map((c) => (isRtl ? c.labelAr : c.labelEn))]);

  const sheetTitle = (isRtl ? dataset.titleAr : dataset.titleEn).replace(/[\\/*?:[\]]/g, '').slice(0, 28) || 'Report';
  XLSX.utils.book_append_sheet(wb, wsMain, sheetTitle);

  const summaryRows = [
    { Metric: 'Platform', Value: 'AL BUNYAN Engineering Platform' },
    { Metric: 'Report', Value: isRtl ? dataset.titleAr : dataset.titleEn },
    { Metric: 'Generated At', Value: dataset.generatedAt },
    { Metric: 'Data Sources', Value: dataset.dataSources.join(' | ') },
    { Metric: 'Recommended Status', Value: dataset.recommendedStatus },
    ...dataset.kpis.map((k) => ({
      Metric: isRtl ? k.labelAr : k.labelEn,
      Value: k.value,
    })),
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  return wb;
}
