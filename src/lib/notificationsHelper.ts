import { Project, GovernmentTransaction } from '../types';
import type { ActiveModuleTab } from '../context/AppContext';

export interface EngineeringNotification {
  id: string;
  severity: 'danger' | 'warning' | 'info';
  category: 'government' | 'schedule' | 'sync' | 'permit';
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  timestamp: string;
  targetTab: ActiveModuleTab;
  projectId?: string;
}

export function buildRealEngineeringNotifications(params: {
  projects: Project[];
  governmentTransactions: GovernmentTransaction[];
  syncStatus: 'synced' | 'syncing' | 'offline' | 'error';
  pendingSyncCount: number;
}): EngineeringNotification[] {
  const { projects, governmentTransactions, syncStatus, pendingSyncCount } = params;
  const items: EngineeringNotification[] = [];

  if (pendingSyncCount > 0 || syncStatus === 'offline' || syncStatus === 'error') {
    items.push({
      id: 'NOTIF-SYNC-QUEUE',
      severity: syncStatus === 'error' ? 'danger' : 'warning',
      category: 'sync',
      titleAr:
        pendingSyncCount > 0
          ? `تعديلات محلية بانتظار المزامنة (${pendingSyncCount})`
          : 'النظام يعمل دون اتصال سحابي حالياً',
      titleEn:
        pendingSyncCount > 0
          ? `${pendingSyncCount} local edits queued for cloud sync`
          : 'Cloud connection offline — edits preserved locally',
      descriptionAr: 'سيتم رفع التغييرات تلقائياً فور استقرار الاتصال أو عند طلب المزامنة.',
      descriptionEn: 'Pending mutations will synchronize automatically once connectivity is restored.',
      timestamp: new Date().toISOString().split('T')[0],
      targetTab: 'dashboard',
    });
  }

  for (const tx of governmentTransactions) {
    if (tx.status === 'action_required') {
      items.push({
        id: `NOTIF-GOV-${tx.id}`,
        severity: 'danger',
        category: 'government',
        titleAr: `مطلوب تعديلات هندسية: ${tx.projectCode}`,
        titleEn: `Engineering revisions required: ${tx.projectCode}`,
        descriptionAr: `${tx.serviceName} (${tx.transactionNumber}) — ${tx.notes || tx.reviewEngineer}`,
        descriptionEn: `${tx.serviceName} (${tx.transactionNumber}) — ${tx.notes || tx.reviewEngineer}`,
        timestamp: tx.lastUpdateDate || tx.submissionDate,
        targetTab: 'government',
        projectId: tx.projectId,
      });
    } else if (tx.status === 'pending_inspection') {
      items.push({
        id: `NOTIF-GOV-${tx.id}`,
        severity: 'warning',
        category: 'government',
        titleAr: `بانتظار المعاينة الميدانية: ${tx.projectCode}`,
        titleEn: `Site inspection pending: ${tx.projectCode}`,
        descriptionAr: `${tx.serviceName} (${tx.transactionNumber})`,
        descriptionEn: `${tx.serviceName} (${tx.transactionNumber})`,
        timestamp: tx.lastUpdateDate || tx.submissionDate,
        targetTab: 'government',
        projectId: tx.projectId,
      });
    }
  }

  for (const prj of projects) {
    const variance = (prj.plannedProgress || 0) - (prj.actualProgress || 0);
    if (prj.status === 'under_construction' && variance >= 10) {
      items.push({
        id: `NOTIF-VAR-${prj.id}`,
        severity: variance >= 20 ? 'danger' : 'warning',
        category: 'schedule',
        titleAr: `تباين جدول التنفيذ: ${prj.code}`,
        titleEn: `Schedule variance alert: ${prj.code}`,
        descriptionAr: `${prj.name} — الإنجاز الفعلي ${prj.actualProgress}% مقابل المخطط ${prj.plannedProgress}%`,
        descriptionEn: `${prj.nameEn || prj.name} — Actual ${prj.actualProgress}% vs Planned ${prj.plannedProgress}%`,
        timestamp: (prj.updatedAt || '').split('T')[0] || prj.startDate,
        targetTab: 'projects',
        projectId: prj.id,
      });
    }
  }

  return items;
}
