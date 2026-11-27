import { Project, ProjectStatus, ProjectType } from '../types';
import { sanitizeSpreadsheetRows } from './integrationStore';

export type ProjectSortOption =
  | 'default'
  | 'progress_desc'
  | 'progress_asc'
  | 'budget_desc'
  | 'budget_asc'
  | 'name_asc'
  | 'newest';

export interface ProjectPortfolioFilters {
  searchQuery?: string;
  status?: string;
  projectType?: string;
  location?: string;
  client?: string;
  sortBy?: ProjectSortOption;
}

export interface ProjectPortfolioSummary {
  totalCount: number;
  activeCount: number;
  completedCount: number;
  permittingCount: number;
  suspendedCount: number;
  totalBudget: number;
  totalInvoiced: number;
  totalPaid: number;
  avgProgress: number;
}

export interface ProjectFormValidationInput {
  name: string;
  code: string;
  plotNumber: string;
  ownerEmail?: string;
  approvedBudget: number | '';
  invoicedAmount: number | '';
  plotAreaSqFt: number;
  builtUpAreaSqFt: number;
  actualProgress: number;
  plannedProgress: number;
  startDate: string;
  expectedCompletionDate: string;
}

export interface ProjectFormValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  firstError?: string;
}

export interface JsonImportDuplicateItem {
  index: number;
  id: string;
  code: string;
  name: string;
  matchedBy: 'id' | 'code' | 'file_duplicate';
}

export interface JsonImportInvalidItem {
  index: number;
  name: string;
  reason: string;
}

export interface JsonImportAnalysis {
  ok: boolean;
  parseError?: string;
  totalScanned: number;
  validNewProjects: Record<string, any>[];
  duplicateItems: JsonImportDuplicateItem[];
  invalidItems: JsonImportInvalidItem[];
}

const VALID_PROJECT_TYPES: Set<string> = new Set<ProjectType>([
  'villa',
  'commercial_tower',
  'residential_complex',
  'warehouse',
  'infrastructure',
  'institutional',
]);

const VALID_PROJECT_STATUSES: Set<string> = new Set<ProjectStatus>([
  'under_construction',
  'permitting',
  'completed',
  'suspended',
]);

export function extractProjectFilterOptions(projects: Project[]): {
  locations: string[];
  clients: string[];
} {
  const locationSet = new Set<string>();
  const clientSet = new Set<string>();

  for (const p of projects) {
    const sector = (p.gisData?.sectorName || '').trim();
    const emirate = (p.gisData?.emirate || '').trim();
    if (sector) locationSet.add(sector);
    else if (emirate) locationSet.add(emirate);

    const owner = (p.ownerName || '').trim();
    if (owner) clientSet.add(owner);
  }

  return {
    locations: Array.from(locationSet).sort((a, b) => a.localeCompare(b, 'ar')),
    clients: Array.from(clientSet).sort((a, b) => a.localeCompare(b, 'ar')),
  };
}

export function filterAndSortProjects(
  projects: Project[],
  filters: ProjectPortfolioFilters
): Project[] {
  const q = (filters.searchQuery || '').trim().toLowerCase();
  const status = filters.status || 'all';
  const projectType = filters.projectType || 'all';
  const location = filters.location || 'all';
  const client = filters.client || 'all';
  const sortBy = filters.sortBy || 'default';

  const filtered = projects.filter((project) => {
    const matchesSearch =
      !q ||
      (project.name || '').toLowerCase().includes(q) ||
      (project.nameEn || '').toLowerCase().includes(q) ||
      (project.code || '').toLowerCase().includes(q) ||
      (project.ownerName || '').toLowerCase().includes(q) ||
      (project.consultantOffice || '').toLowerCase().includes(q) ||
      (project.permitNumber || '').toLowerCase().includes(q) ||
      (project.gisData?.plotNumber || '').toLowerCase().includes(q) ||
      (project.gisData?.sectorName || '').toLowerCase().includes(q) ||
      (project.gisData?.emirate || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (status !== 'all' && project.status !== status) return false;
    if (projectType !== 'all' && project.projectType !== projectType) return false;

    if (location !== 'all') {
      const sector = (project.gisData?.sectorName || '').trim();
      const emirate = (project.gisData?.emirate || '').trim();
      if (sector !== location && emirate !== location) return false;
    }

    if (client !== 'all' && (project.ownerName || '').trim() !== client) {
      return false;
    }

    return true;
  });

  if (sortBy === 'default') return filtered;

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'progress_desc':
        return (b.actualProgress || 0) - (a.actualProgress || 0);
      case 'progress_asc':
        return (a.actualProgress || 0) - (b.actualProgress || 0);
      case 'budget_desc':
        return (b.approvedBudget || 0) - (a.approvedBudget || 0);
      case 'budget_asc':
        return (a.approvedBudget || 0) - (b.approvedBudget || 0);
      case 'name_asc':
        return (a.name || '').localeCompare(b.name || '', 'ar');
      case 'newest': {
        const tA = new Date(a.createdAt || a.startDate || 0).getTime() || 0;
        const tB = new Date(b.createdAt || b.startDate || 0).getTime() || 0;
        return tB - tA;
      }
      default:
        return 0;
    }
  });
}

export function computeProjectPortfolioSummary(projects: Project[]): ProjectPortfolioSummary {
  let activeCount = 0;
  let completedCount = 0;
  let permittingCount = 0;
  let suspendedCount = 0;
  let totalBudget = 0;
  let totalInvoiced = 0;
  let totalPaid = 0;
  let progressSum = 0;

  for (const p of projects) {
    if (p.status === 'under_construction') activeCount += 1;
    else if (p.status === 'completed') completedCount += 1;
    else if (p.status === 'permitting') permittingCount += 1;
    else if (p.status === 'suspended') suspendedCount += 1;

    totalBudget += Number(p.approvedBudget) || 0;
    totalInvoiced += Number(p.invoicedAmount) || 0;
    totalPaid += Number(p.paidAmount) || 0;
    progressSum += Number(p.actualProgress) || 0;
  }

  return {
    totalCount: projects.length,
    activeCount,
    completedCount,
    permittingCount,
    suspendedCount,
    totalBudget,
    totalInvoiced,
    totalPaid,
    avgProgress: projects.length > 0 ? Math.round(progressSum / projects.length) : 0,
  };
}

export function validateProjectFormInput(
  input: ProjectFormValidationInput,
  existingProjects: Project[],
  editingProjectId?: string | null,
  isRtl = true
): ProjectFormValidationResult {
  const errors: Record<string, string> = {};

  const trimmedName = (input.name || '').trim();
  if (trimmedName.length < 2) {
    errors.name = isRtl
      ? 'يرجى إدخال اسم المشروع (حرفان على الأقل).'
      : 'Project name must be at least 2 characters.';
  }

  const trimmedCode = (input.code || '').trim();
  if (trimmedCode) {
    const duplicate = existingProjects.find(
      (p) =>
        p.id !== editingProjectId &&
        (p.code || '').trim().toLowerCase() === trimmedCode.toLowerCase()
    );
    if (duplicate) {
      errors.code = isRtl
        ? `كود المشروع "${trimmedCode}" مستخدم بالفعل لمشروع آخر.`
        : `Project code "${trimmedCode}" is already used by another project.`;
    }
  }

  if (!(input.plotNumber || '').trim()) {
    errors.plotNumber = isRtl
      ? 'رقم قطعة الأرض إلزامي للربط مع خرائط GIS.'
      : 'Plot number is required for GIS mapping.';
  }

  const trimmedEmail = (input.ownerEmail || '').trim();
  if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.ownerEmail = isRtl
      ? 'صيغة البريد الإلكتروني للمالك غير صحيحة.'
      : 'Invalid owner email address format.';
  }

  const budgetVal = input.approvedBudget === '' ? 0 : Number(input.approvedBudget);
  const invoicedVal = input.invoicedAmount === '' ? 0 : Number(input.invoicedAmount);

  if (!Number.isFinite(budgetVal) || budgetVal < 0) {
    errors.approvedBudget = isRtl
      ? 'يجب أن تكون الميزانية المعتمدة قيمة غير سالبة.'
      : 'Approved budget must be zero or positive.';
  }

  if (!Number.isFinite(invoicedVal) || invoicedVal < 0) {
    errors.invoicedAmount = isRtl
      ? 'يجب أن تكون قيمة المستخلصات غير سالبة.'
      : 'Invoiced amount must be zero or positive.';
  } else if (budgetVal > 0 && invoicedVal > budgetVal) {
    errors.invoicedAmount = isRtl
      ? 'قيمة المستخلصات المصروفة تتجاوز الميزانية المعتمدة للعقد.'
      : 'Invoiced amount cannot exceed approved contract budget.';
  }

  if (!Number.isFinite(input.plotAreaSqFt) || input.plotAreaSqFt < 0) {
    errors.plotAreaSqFt = isRtl
      ? 'مساحة الأرض يجب أن تكون رقماً غير سالب.'
      : 'Plot area must be non-negative.';
  }

  if (!Number.isFinite(input.actualProgress) || input.actualProgress < 0 || input.actualProgress > 100) {
    errors.actualProgress = isRtl
      ? 'نسبة الإنجاز الفعلي يجب أن تكون بين 0% و 100%.'
      : 'Actual progress must be between 0% and 100%.';
  }

  if (!Number.isFinite(input.plannedProgress) || input.plannedProgress < 0 || input.plannedProgress > 100) {
    errors.plannedProgress = isRtl
      ? 'نسبة الإنجاز المخطط يجب أن تكون بين 0% و 100%.'
      : 'Planned progress must be between 0% and 100%.';
  }

  if (input.startDate && input.expectedCompletionDate) {
    const startMs = Date.parse(input.startDate);
    const endMs = Date.parse(input.expectedCompletionDate);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs < startMs) {
      errors.expectedCompletionDate = isRtl
        ? 'تاريخ الانتهاء المتوقع يجب أن يكون بعد تاريخ البدء.'
        : 'Expected completion date must be on or after start date.';
    }
  }

  const errorKeys = Object.keys(errors);
  return {
    valid: errorKeys.length === 0,
    errors,
    firstError: errorKeys.length > 0 ? errors[errorKeys[0]] : undefined,
  };
}

export function analyzeProjectsJsonImport(
  jsonString: string,
  existingProjects: Project[],
  isRtl = true
): JsonImportAnalysis {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err: any) {
    return {
      ok: false,
      parseError:
        (isRtl ? 'صيغة JSON غير صحيحة: ' : 'Invalid JSON format: ') +
        (err?.message || 'Parse error'),
      totalScanned: 0,
      validNewProjects: [],
      duplicateItems: [],
      invalidItems: [],
    };
  }

  let rawList: any[] = [];
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.projects)) {
    rawList = parsed.projects;
  } else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Object.keys(parsed).length > 0) {
    rawList = [parsed];
  } else {
    return {
      ok: false,
      parseError: isRtl
        ? 'الملف لا يحتوي على مصفوفة مشاريع صالحة.'
        : 'File does not contain valid project entries.',
      totalScanned: 0,
      validNewProjects: [],
      duplicateItems: [],
      invalidItems: [],
    };
  }

  if (rawList.length === 0) {
    return {
      ok: false,
      parseError: isRtl ? 'قائمة المشاريع في الملف فارغة.' : 'Project list in JSON is empty.',
      totalScanned: 0,
      validNewProjects: [],
      duplicateItems: [],
      invalidItems: [],
    };
  }

  const sanitizedRows = sanitizeSpreadsheetRows(rawList);
  const existingIds = new Set(existingProjects.map((p) => p.id));
  const existingCodes = new Set(
    existingProjects.map((p) => (p.code || '').trim().toUpperCase()).filter(Boolean)
  );
  const batchIds = new Set<string>();
  const batchCodes = new Set<string>();

  const validNewProjects: Record<string, any>[] = [];
  const duplicateItems: JsonImportDuplicateItem[] = [];
  const invalidItems: JsonImportInvalidItem[] = [];

  for (let i = 0; i < sanitizedRows.length; i++) {
    const item = sanitizedRows[i];
    if (!item || typeof item !== 'object') {
      invalidItems.push({
        index: i + 1,
        name: `#${i + 1}`,
        reason: isRtl ? 'سجل غير صالح (ليس كائناً).' : 'Invalid record (not an object).',
      });
      continue;
    }

    const rawName = typeof item.name === 'string' ? item.name.trim() : '';
    if (rawName.length < 2) {
      invalidItems.push({
        index: i + 1,
        name: rawName || String(item.code || `#${i + 1}`),
        reason: isRtl
          ? 'حقل اسم المشروع (name) مفقود أو قصير جداً.'
          : 'Missing or too-short project name.',
      });
      continue;
    }

    if (
      item.projectType !== undefined &&
      (typeof item.projectType !== 'string' || !VALID_PROJECT_TYPES.has(item.projectType))
    ) {
      invalidItems.push({
        index: i + 1,
        name: rawName,
        reason: isRtl
          ? `نوع المشروع غير مدعوم (${String(item.projectType)}).`
          : `Unsupported projectType (${String(item.projectType)}).`,
      });
      continue;
    }

    if (
      item.status !== undefined &&
      (typeof item.status !== 'string' || !VALID_PROJECT_STATUSES.has(item.status))
    ) {
      invalidItems.push({
        index: i + 1,
        name: rawName,
        reason: isRtl
          ? `حالة المشروع غير مدعومة (${String(item.status)}).`
          : `Unsupported status (${String(item.status)}).`,
      });
      continue;
    }

    const budget = item.approvedBudget !== undefined ? Number(item.approvedBudget) : 0;
    const progress = item.actualProgress !== undefined ? Number(item.actualProgress) : 0;
    if (!Number.isFinite(budget) || budget < 0) {
      invalidItems.push({
        index: i + 1,
        name: rawName,
        reason: isRtl ? 'قيمة الميزانية المعتمدة غير صالحة.' : 'Invalid approvedBudget value.',
      });
      continue;
    }
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      invalidItems.push({
        index: i + 1,
        name: rawName,
        reason: isRtl ? 'نسبة الإنجاز الفعلي خارج النطاق (0-100).' : 'actualProgress out of range (0-100).',
      });
      continue;
    }

    const rawId = item.id ? String(item.id).trim() : '';
    const rawCode = String(item.code || `BNY-IMP-${String(i + 1).padStart(3, '0')}`).trim();
    const upperCode = rawCode.toUpperCase();

    if (rawId && existingIds.has(rawId)) {
      duplicateItems.push({ index: i + 1, id: rawId, code: rawCode, name: rawName, matchedBy: 'id' });
      continue;
    }
    if (existingCodes.has(upperCode)) {
      duplicateItems.push({ index: i + 1, id: rawId || '-', code: rawCode, name: rawName, matchedBy: 'code' });
      continue;
    }
    if ((rawId && batchIds.has(rawId)) || batchCodes.has(upperCode)) {
      duplicateItems.push({
        index: i + 1,
        id: rawId || '-',
        code: rawCode,
        name: rawName,
        matchedBy: 'file_duplicate',
      });
      continue;
    }

    if (rawId) batchIds.add(rawId);
    batchCodes.add(upperCode);
    validNewProjects.push({
      ...item,
      name: rawName,
      code: rawCode,
    });
  }

  return {
    ok: true,
    totalScanned: sanitizedRows.length,
    validNewProjects,
    duplicateItems,
    invalidItems,
  };
}
