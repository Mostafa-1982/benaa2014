import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { buildRealEngineeringNotifications } from '../../lib/notificationsHelper';
import { Card, Tabs, Button, StatusIndicator, EmptyState, TableSkeleton } from '../ui';
import { AlertTriangle, CheckCircle2, ArrowUpRight, ArrowUpLeft, RefreshCw, RotateCcw } from 'lucide-react';

export const NotificationsView: React.FC = () => {
  const {
    t,
    language,
    projects,
    isProjectsLoading,
    governmentTransactions,
    syncStatus,
    pendingSyncCount,
    flushSyncOutbox,
    setSelectedProject,
    setActiveTab,
  } = useApp();

  const isRtl = language === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const [categoryFilter, setCategoryFilter] = useState<'all' | 'government' | 'schedule' | 'sync'>('all');

  const notifications = useMemo(
    () =>
      buildRealEngineeringNotifications({
        projects,
        governmentTransactions,
        syncStatus,
        pendingSyncCount,
      }),
    [projects, governmentTransactions, syncStatus, pendingSyncCount]
  );

  const filtered = notifications.filter((n) => categoryFilter === 'all' || n.category === categoryFilter);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t.tabNotifications}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isRtl
                ? 'تنبيهات تشغيلية مباشرة مستخلصة من المعاملات الحكومية، تباين الجداول، وحالة المزامنة السحابية'
                : 'Live operational notices derived from authority filings, schedule variances, and cloud sync status'}
            </p>
          </div>
          {(pendingSyncCount > 0 || syncStatus === 'offline' || syncStatus === 'error') && (
            <Button variant="gold" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => flushSyncOutbox()}>
              {isRtl ? 'إعادة محاولة المزامنة الآن' : 'Flush Sync Queue'}
            </Button>
          )}
        </div>
      </Card>

      <Tabs
        activeId={categoryFilter}
        onChange={setCategoryFilter}
        items={[
          { id: 'all', label: isRtl ? 'الكل' : 'All', count: notifications.length },
          {
            id: 'government',
            label: isRtl ? 'الربط الحكومي' : 'Government',
            count: notifications.filter((n) => n.category === 'government').length,
          },
          {
            id: 'schedule',
            label: isRtl ? 'تباين الجدول' : 'Schedule',
            count: notifications.filter((n) => n.category === 'schedule').length,
          },
          {
            id: 'sync',
            label: isRtl ? 'المزامنة' : 'Sync',
            count: notifications.filter((n) => n.category === 'sync').length,
          },
        ]}
      />

      {isProjectsLoading && projects.length === 0 ? (
        <TableSkeleton rows={4} cols={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />}
          title={t.notificationsEmpty}
          description={
            isRtl
              ? 'كافة المعاملات الحكومية، نسب الإنجاز، والمزامنة السحابية في حالة مستقرة.'
              : 'All authority filings, schedules, and cloud sync queues are clear.'
          }
          action={
            categoryFilter !== 'all' && notifications.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => setCategoryFilter('all')}
              >
                {isRtl ? 'عرض كافة التنبيهات' : 'Show All Notifications'}
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <Card key={n.id} padding="sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      n.severity === 'danger' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {isRtl ? n.titleAr : n.titleEn}
                      </span>
                      <StatusIndicator
                        tone={n.severity === 'danger' ? 'danger' : 'warning'}
                        label={n.severity === 'danger' ? (isRtl ? 'عاجل' : 'Action Required') : (isRtl ? 'متابعة' : 'Attention')}
                        compact
                      />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {isRtl ? n.descriptionAr : n.descriptionEn}
                    </p>
                    <div className="text-[11px] font-mono text-slate-400 mt-1">{n.timestamp}</div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  iconEnd={<ArrowIcon className="w-3.5 h-3.5" />}
                  onClick={() => {
                    if (n.projectId) {
                      const prj = projects.find((p) => p.id === n.projectId);
                      if (prj) setSelectedProject(prj);
                    }
                    setActiveTab(n.targetTab);
                  }}
                >
                  {isRtl ? 'فتح القسم' : 'Open Section'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
