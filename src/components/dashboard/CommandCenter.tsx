import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { COMPANY_PROFILE } from '../../translations';
import { buildRealEngineeringNotifications } from '../../lib/notificationsHelper';
import { Button, Card, CardHeader, StatusIndicator, Drawer, EmptyState } from '../ui';
import { MetallicLogo } from '../common/MetallicLogo';
import {
  Building2,
  TrendingUp,
  Wallet,
  AlertTriangle,
  Plus,
  FileCode,
  Box,
  MapPin,
  FileText,
  CheckCircle2,
  ArrowUpRight,
  ArrowUpLeft,
  SlidersHorizontal,
  DatabaseBackup,
  Calculator,
  FolderOpen,
  Search,
  Clock,
  ChevronUp,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';

interface CommandCenterProps {
  onOpenAddModal: () => void;
  onOpenJsonImportModal: () => void;
  onOpenBackupModal?: () => void;
}

type WidgetId = 'charts' | 'recentProjects' | 'recentFiles' | 'activityAlerts' | 'shortcutsAccount';

interface WidgetPrefs {
  order: WidgetId[];
  hidden: WidgetId[];
}

const WIDGET_PREFS_KEY = 'bunyan_dashboard_widgets_v1';
const DEFAULT_WIDGET_ORDER: WidgetId[] = [
  'charts',
  'recentProjects',
  'activityAlerts',
  'recentFiles',
  'shortcutsAccount',
];

function loadWidgetPrefs(): WidgetPrefs {
  try {
    const raw = localStorage.getItem(WIDGET_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.order) && Array.isArray(parsed?.hidden)) {
        const mergedOrder = [
          ...parsed.order.filter((id: WidgetId) => DEFAULT_WIDGET_ORDER.includes(id)),
          ...DEFAULT_WIDGET_ORDER.filter((id) => !parsed.order.includes(id)),
        ];
        return { order: mergedOrder, hidden: parsed.hidden };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { order: DEFAULT_WIDGET_ORDER, hidden: [] };
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  onOpenAddModal,
  onOpenJsonImportModal,
  onOpenBackupModal,
}) => {
  const {
    t,
    language,
    projects,
    governmentTransactions,
    setActiveTab,
    setSelectedProject,
    seedAllOngoingProjectsFromBackup,
    currentUser,
    syncStatus,
    pendingSyncCount,
    lastSyncTimestamp,
    flushSyncOutbox,
  } = useApp();

  const isRtl = language === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const [widgetPrefs, setWidgetPrefs] = useState<WidgetPrefs>(loadWidgetPrefs);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [quickFilter, setQuickFilter] = useState('');

  const persistWidgetPrefs = (next: WidgetPrefs) => {
    setWidgetPrefs(next);
    try {
      localStorage.setItem(WIDGET_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleWidgetVisibility = (id: WidgetId) => {
    const hidden = widgetPrefs.hidden.includes(id)
      ? widgetPrefs.hidden.filter((x) => x !== id)
      : [...widgetPrefs.hidden, id];
    persistWidgetPrefs({ ...widgetPrefs, hidden });
  };

  const moveWidget = (id: WidgetId, dir: -1 | 1) => {
    const idx = widgetPrefs.order.indexOf(id);
    if (idx < 0) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= widgetPrefs.order.length) return;
    const order = [...widgetPrefs.order];
    [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
    persistWidgetPrefs({ ...widgetPrefs, order });
  };

  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status === 'under_construction').length;
  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const permittingProjects = projects.filter((p) => p.status === 'permitting').length;
  const suspendedProjects = projects.filter((p) => p.status === 'suspended').length;

  const totalBudget = projects.reduce((acc, p) => acc + (p.approvedBudget || 0), 0);
  const totalInvoiced = projects.reduce((acc, p) => acc + (p.invoicedAmount || 0), 0);
  const totalPaid = projects.reduce((acc, p) => acc + (p.paidAmount || 0), 0);
  const avgProgress =
    totalProjects > 0
      ? Math.round(projects.reduce((acc, p) => acc + (p.actualProgress || 0), 0) / totalProjects)
      : 0;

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

  // Recent projects filtered by quick search
  const displayedProjects = useMemo(() => {
    const q = quickFilter.trim().toLowerCase();
    const list = q
      ? projects.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.code.toLowerCase().includes(q) ||
            (p.ownerName || '').toLowerCase().includes(q)
        )
      : projects;
    return list.slice(0, 6);
  }, [projects, quickFilter]);

  // Top 6 projects by approved budget for SVG bar chart
  const budgetChartProjects = useMemo(() => {
    return [...projects]
      .filter((p) => (p.approvedBudget || 0) > 0)
      .sort((a, b) => (b.approvedBudget || 0) - (a.approvedBudget || 0))
      .slice(0, 6);
  }, [projects]);

  const maxChartBudget = Math.max(
    1,
    ...budgetChartProjects.map((p) => Math.max(p.approvedBudget || 0, p.invoicedAmount || 0))
  );

  // Recent attached files/drawings across projects
  const recentFiles = useMemo(() => {
    return projects
      .flatMap((p) =>
        (p.documents || []).map((doc) => ({
          project: p,
          doc,
        }))
      )
      .sort((a, b) => new Date(b.doc.uploadDate || 0).getTime() - new Date(a.doc.uploadDate || 0).getTime())
      .slice(0, 5);
  }, [projects]);

  // Real activity timeline derived from gov transactions & project updates
  const recentActivities = useMemo(() => {
    const govItems = governmentTransactions.map((tx) => ({
      id: `ACT-GOV-${tx.id}`,
      date: tx.lastUpdateDate || tx.submissionDate,
      title: tx.serviceName,
      subtitle: `${tx.projectCode} · ${tx.reviewEngineer}`,
      type: 'government' as const,
      targetTab: 'government' as const,
    }));

    const projItems = projects.slice(0, 5).map((p) => ({
      id: `ACT-PRJ-${p.id}`,
      date: (p.updatedAt || p.startDate || '').split('T')[0],
      title: isRtl ? p.name : p.nameEn || p.name,
      subtitle: `${p.code} · ${isRtl ? `نسبة الإنجاز ${p.actualProgress}%` : `Progress ${p.actualProgress}%`}`,
      type: 'project' as const,
      targetTab: 'projects' as const,
    }));

    return [...govItems, ...projItems]
      .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
      .slice(0, 6);
  }, [governmentTransactions, projects, isRtl]);

  const widgetLabels: Record<WidgetId, string> = {
    charts: isRtl ? 'الرسوم البيانية والمؤشرات المالية' : 'Financial & Portfolio Charts',
    recentProjects: isRtl ? 'أحدث المشاريع ونسب الإنجاز' : 'Recent Projects & Progress',
    activityAlerts: isRtl ? 'التنبيهات وسجل الأنشطة' : 'Alerts & Activity Timeline',
    recentFiles: isRtl ? 'أحدث الملفات والمخططات' : 'Recent Files & Drawings',
    shortcutsAccount: isRtl ? 'الاختصارات وحالة الحساب والمزامنة' : 'Module Shortcuts & Account Sync',
  };

  const renderWidget = (id: WidgetId) => {
    if (widgetPrefs.hidden.includes(id)) return null;

    switch (id) {
      case 'charts':
        return (
          <div key={id} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Budget vs Invoiced SVG Chart */}
            <Card className="lg:col-span-8">
              <CardHeader
                title={t.budgetVsExpenditure}
                subtitle={
                  isRtl
                    ? 'مقارنة الميزانيات المعتمدة بالمبالغ المصروفة لأكبر المشاريع قيمةً'
                    : 'Approved contract budgets vs. certified invoiced amounts across top projects'
                }
                action={
                  <Button variant="ghost" size="xs" onClick={() => setActiveTab('financials')} iconEnd={<ArrowIcon className="w-3.5 h-3.5" />}>
                    {isRtl ? 'التفاصيل المالية' : 'Financial Details'}
                  </Button>
                }
              />

              {budgetChartProjects.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  {isRtl ? 'أضف مشاريع بميزانيات معتمدة لعرض الرسم البياني' : 'Add projects with approved budgets to display chart'}
                </div>
              ) : (
                <div className="mt-5 space-y-3.5">
                  <div className="flex items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#0B1220] dark:bg-slate-300 inline-block" />
                      <span>{t.budget}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#B48A3E] dark:bg-[#C9A24D] inline-block" />
                      <span>{t.invoiced}</span>
                    </span>
                  </div>

                  <div className="space-y-3">
                    {budgetChartProjects.map((p) => {
                      const budgetPct = Math.max(4, Math.round(((p.approvedBudget || 0) / maxChartBudget) * 100));
                      const invoicedPct = Math.round(((p.invoicedAmount || 0) / maxChartBudget) * 100);
                      return (
                        <div key={p.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProject(p);
                                setActiveTab('projects');
                              }}
                              className="font-semibold text-slate-800 dark:text-slate-200 hover:underline truncate text-start cursor-pointer"
                            >
                              <span className="font-mono text-slate-500 dark:text-slate-400 me-2">{p.code}</span>
                              {isRtl ? p.name : p.nameEn || p.name}
                            </button>
                            <span className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                              {(p.invoicedAmount / 1000).toFixed(0)}K / {(p.approvedBudget / 1000).toFixed(0)}K
                            </span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#1B263B] overflow-hidden relative">
                            <div
                              className="h-full bg-[#0B1220]/85 dark:bg-slate-300/85 rounded-full transition-all duration-300"
                              style={{ width: `${budgetPct}%` }}
                            />
                            <div
                              className="h-full bg-[#B48A3E] dark:bg-[#C9A24D] rounded-full absolute top-0 start-0 transition-all duration-300"
                              style={{ width: `${Math.min(100, invoicedPct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>

            {/* Portfolio Status Donut Breakdown */}
            <Card className="lg:col-span-4 flex flex-col justify-between">
              <CardHeader
                title={isRtl ? 'توزيع حالات المشاريع' : 'Portfolio Status Mix'}
                subtitle={isRtl ? 'التصنيف التنفيذي الفعلي' : 'Live portfolio distribution'}
              />

              <div className="my-5 flex items-center justify-center">
                {(() => {
                  const total = Math.max(1, totalProjects);
                  const r = 46;
                  const circ = 2 * Math.PI * r;
                  const segments = [
                    { label: t.statusUnderConstruction, count: activeProjects, color: '#0284c7' },
                    { label: t.statusCompleted, count: completedProjects, color: '#059669' },
                    { label: t.statusPermitting, count: permittingProjects, color: '#B48A3E' },
                    { label: t.statusSuspended, count: suspendedProjects, color: '#dc2626' },
                  ];
                  let offset = 0;

                  return (
                    <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6 w-full justify-center">
                      <svg viewBox="0 0 120 120" className="w-32 h-32 shrink-0">
                        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="14" className="text-slate-100 dark:text-[#1B263B]" />
                        {totalProjects > 0 &&
                          segments.map((seg) => {
                            const len = (seg.count / total) * circ;
                            const el = (
                              <circle
                                key={seg.label}
                                cx="60"
                                cy="60"
                                r={r}
                                fill="none"
                                stroke={seg.color}
                                strokeWidth="14"
                                strokeDasharray={`${len} ${circ - len}`}
                                strokeDashoffset={-offset}
                                transform="rotate(-90 60 60)"
                              />
                            );
                            offset += len;
                            return el;
                          })}
                        <text
                          x="60"
                          y="58"
                          textAnchor="middle"
                          className="fill-slate-900 dark:fill-white font-mono text-xl font-bold"
                        >
                          {totalProjects}
                        </text>
                        <text
                          x="60"
                          y="73"
                          textAnchor="middle"
                          className="fill-slate-500 dark:fill-slate-400 text-[9px] font-semibold"
                        >
                          {isRtl ? 'مشروع' : 'Projects'}
                        </text>
                      </svg>

                      <div className="space-y-2 w-full">
                        {segments.map((seg) => (
                          <div key={seg.label} className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                              <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: seg.color }} />
                              <span className="truncate">{seg.label}</span>
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                              {seg.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-[#1E2B45] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{t.kpiAvgProgress}</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">{avgProgress}%</span>
              </div>
            </Card>
          </div>
        );

      case 'recentProjects':
        return (
          <Card key={id}>
            <CardHeader
              title={t.projectCompletionOverview}
              subtitle={isRtl ? 'متابعة نسب التنفيذ الفعلي ومقارنتها بالخطة المعتمدة' : 'Physical site progress vs. planned schedule'}
              action={
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute top-2.5 start-2.5" />
                    <input
                      type="text"
                      value={quickFilter}
                      onChange={(e) => setQuickFilter(e.target.value)}
                      placeholder={isRtl ? 'تصفية سريعة...' : 'Quick filter...'}
                      className="h-8 w-40 sm:w-52 rounded-lg border border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729] ps-8 pe-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#B48A3E]"
                    />
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('projects')}>
                    {isRtl ? `عرض الكل (${projects.length})` : `View All (${projects.length})`}
                  </Button>
                </div>
              }
            />

            <div className="mt-4">
              {projects.length === 0 ? (
                <EmptyState
                  icon={<Building2 className="w-6 h-6" />}
                  title={t.noProjectsYet}
                  description={t.noProjectsDesc}
                  action={
                    <>
                      <Button variant="primary" size="sm" onClick={onOpenAddModal} icon={<Plus className="w-3.5 h-3.5" />}>
                        {t.addFirstProject}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={isSeeding}
                        onClick={async () => {
                          setIsSeeding(true);
                          await seedAllOngoingProjectsFromBackup();
                          setIsSeeding(false);
                        }}
                      >
                        {isRtl ? 'اعتماد الـ 35 مشروعاً' : 'Load 35 Projects'}
                      </Button>
                    </>
                  }
                />
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-[#1E2B45]">
                  {displayedProjects.map((project) => (
                    <div
                      key={project.id}
                      className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#162033]/70 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#9C742E] dark:text-[#C9A24D] shrink-0">
                            {project.code}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProject(project);
                              setActiveTab('projects');
                            }}
                            className="font-semibold text-slate-900 dark:text-white hover:underline truncate cursor-pointer text-start"
                          >
                            {isRtl ? project.name : project.nameEn || project.name}
                          </button>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                          <span>{project.ownerName || (isRtl ? 'المالك غير محدد' : 'Owner TBD')}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.gisData?.sectorName}</span>
                          {project.gisData?.plotNumber && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">#{project.gisData.plotNumber}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="w-36">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="text-slate-500 dark:text-slate-400">{t.actualProgress}</span>
                            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                              {project.actualProgress}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#1B263B] overflow-hidden">
                            <div
                              className="h-full bg-[#0B1220] dark:bg-[#C9A24D] rounded-full"
                              style={{ width: `${project.actualProgress}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="xs"
                            title={t.tabBim3D}
                            onClick={() => {
                              setSelectedProject(project);
                              setActiveTab('bim3d');
                            }}
                            icon={<Box className="w-3.5 h-3.5" />}
                          />
                          <Button
                            variant="ghost"
                            size="xs"
                            title={t.tabGis}
                            onClick={() => {
                              setSelectedProject(project);
                              setActiveTab('gis');
                            }}
                            icon={<MapPin className="w-3.5 h-3.5" />}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        );

      case 'activityAlerts':
        return (
          <div key={id} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Real Engineering Alerts */}
            <Card className="lg:col-span-6">
              <CardHeader
                title={t.notificationsTitle}
                subtitle={isRtl ? 'التنبيهات الحكومية وتباينات التنفيذ والمزامنة' : 'Permits, schedule variances, and sync status'}
                action={
                  <Button variant="ghost" size="xs" onClick={() => setActiveTab('notifications')}>
                    {isRtl ? 'مركز التنبيهات' : 'All Alerts'}
                  </Button>
                }
              />
              <div className="mt-4 space-y-2.5">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.notificationsEmpty}</span>
                  </div>
                ) : (
                  notifications.slice(0, 4).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (n.projectId) {
                          const prj = projects.find((p) => p.id === n.projectId);
                          if (prj) setSelectedProject(prj);
                        }
                        setActiveTab(n.targetTab);
                      }}
                      className="w-full p-3 rounded-lg border border-slate-200 dark:border-[#223049] hover:border-slate-300 dark:hover:border-[#324464] bg-slate-50/60 dark:bg-[#0E1729] text-start flex items-start justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            n.severity === 'danger' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {isRtl ? n.titleAr : n.titleEn}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                            {isRtl ? n.descriptionAr : n.descriptionEn}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">{n.timestamp}</span>
                    </button>
                  ))
                )}
              </div>
            </Card>

            {/* Recent Field & Gov Activity */}
            <Card className="lg:col-span-6">
              <CardHeader
                title={t.recentActivity}
                subtitle={isRtl ? 'آخر التحديثات الميدانية والمعاملات الرسمية' : 'Latest project & authority activity'}
                action={
                  <Button variant="ghost" size="xs" onClick={() => setActiveTab('government')}>
                    {isRtl ? 'المعاملات' : 'Transactions'}
                  </Button>
                }
              />
              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E2B45]">
                {recentActivities.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setActiveTab(act.targetTab)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-[#162033] px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{act.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{act.subtitle}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">{act.date}</span>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        );

      case 'recentFiles':
        return (
          <Card key={id}>
            <CardHeader
              title={t.recentDocuments}
              subtitle={isRtl ? 'المخططات والرخص الهندسية المرفقة بالمشاريع' : 'Latest drawings, permits, and contracts across portfolio'}
              action={
                <Button variant="outline" size="sm" onClick={() => setActiveTab('documents')} icon={<FolderOpen className="w-3.5 h-3.5" />}>
                  {t.tabDocuments}
                </Button>
              }
            />
            {recentFiles.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                {isRtl
                  ? 'لا توجد ملفات أو مخططات مرفقة بعد. يمكنك إرفاق ملفات PDF أو DXF أو IFC من شاشة المشاريع أو مركز الوثائق.'
                  : 'No attached files yet. Upload engineering drawings or permits from Projects or Documents Hub.'}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {recentFiles.map(({ project, doc }) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setSelectedProject(project);
                      setActiveTab('documents');
                    }}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-[#223049] bg-slate-50/70 dark:bg-[#0E1729] hover:border-[#B48A3E] text-start transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <FileText className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D] shrink-0 mt-0.5" />
                      <span className="font-mono text-[10px] text-slate-400">{doc.uploadDate}</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate mt-2">{doc.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {project.code} · {doc.fileName}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Card>
        );

      case 'shortcutsAccount':
        return (
          <div key={id} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Quick Engineering Shortcuts */}
            <Card className="lg:col-span-8">
              <CardHeader
                title={t.quickActions}
                subtitle={isRtl ? 'انتقال مباشر إلى بيئات العمل الهندسية والمالية' : 'Direct access to engineering and governance workspaces'}
              />
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  { tab: 'takeoff' as const, title: t.tabTakeoff, desc: isRtl ? 'حصر PDF والكميات' : 'PDF & CAD Takeoff', icon: Calculator },
                  { tab: 'bim3d' as const, title: t.tabBim3D, desc: isRtl ? 'تدقيق IFC/DXF ثلاثي الأبعاد' : '3D IFC/DXF Inspector', icon: Box },
                  { tab: 'gis' as const, title: t.tabGis, desc: isRtl ? 'الأراضي والارتدادات' : 'Plots & Setbacks', icon: MapPin },
                  { tab: 'reports' as const, title: t.tabReports, desc: isRtl ? 'التقارير ومستخلصات IPC' : 'IPC & Reports', icon: FileText },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.tab}
                      type="button"
                      onClick={() => setActiveTab(item.tab)}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-[#223049] bg-slate-50/70 hover:bg-white dark:bg-[#0E1729] dark:hover:bg-[#162033] hover:border-[#B48A3E] text-start transition-colors flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
                        <ArrowIcon className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Account & Sync / Backup Card */}
            <Card className="lg:col-span-4 flex flex-col justify-between">
              <CardHeader
                title={t.syncAndBackupStatus}
                subtitle={isRtl ? currentUser?.companyName || COMPANY_PROFILE.platformFullNameAr : currentUser?.companyNameEn || COMPANY_PROFILE.platformFullNameEn}
              />
              <div className="my-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">{isRtl ? 'المستخدم النشط' : 'Active Account'}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {isRtl ? currentUser?.name || COMPANY_PROFILE.platformNameAr : currentUser?.nameEn || COMPANY_PROFILE.platformNameEn}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">{isRtl ? 'حالة المزامنة' : 'Sync Status'}</span>
                  <StatusIndicator
                    tone={syncStatus === 'error' ? 'danger' : syncStatus === 'offline' ? 'warning' : 'success'}
                    label={
                      syncStatus === 'offline'
                        ? isRtl
                          ? `معلق (${pendingSyncCount})`
                          : `Queued (${pendingSyncCount})`
                        : syncStatus === 'error'
                        ? isRtl
                          ? 'تحذير مزامنة'
                          : 'Sync Warning'
                        : t.cloudSyncActive
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">{t.lastSyncTime}</span>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {lastSyncTimestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-[#1E2B45]">
                {(pendingSyncCount > 0 || syncStatus === 'offline' || syncStatus === 'error') && (
                  <Button variant="outline" size="xs" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => flushSyncOutbox()}>
                    {isRtl ? 'مزامنة الآن' : 'Sync Now'}
                  </Button>
                )}
                {onOpenBackupModal && (
                  <Button variant="secondary" size="xs" className="flex-1" icon={<DatabaseBackup className="w-3.5 h-3.5" />} onClick={onOpenBackupModal}>
                    {t.backupRestore}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Command Header */}
      <div className="rounded-2xl bg-[#0B1220] text-white border border-slate-800 p-6 sm:p-7">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 max-w-2xl min-w-0">
            <div className="hidden sm:block shrink-0">
              <MetallicLogo size="lg" showSubtitle={false} collapsed={true} />
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-semibold text-slate-300">
                {isRtl ? 'مركز القيادة الهندسي التنفيذي' : 'Executive Engineering Command Center'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                {t.welcomeBack}{' '}
                {isRtl
                  ? currentUser?.name || COMPANY_PROFILE.platformNameAr
                  : currentUser?.nameEn || COMPANY_PROFILE.platformNameEn}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {t.operationsManagerDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="gold"
              size="md"
              icon={<Plus className="w-4 h-4" />}
              onClick={onOpenAddModal}
            >
              {t.addNewProject}
            </Button>
            <Button
              variant="secondary"
              size="md"
              icon={<FileCode className="w-4 h-4" />}
              onClick={onOpenJsonImportModal}
            >
              {t.importJsonBtn}
            </Button>
            <Button
              variant="ghost"
              size="md"
              className="text-slate-200 hover:text-white hover:bg-white/10"
              icon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setIsCustomizeOpen(true)}
            >
              {t.customizeDashboard}
            </Button>
          </div>
        </div>
      </div>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">{t.kpiTotalProjects}</span>
            <Building2 className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {totalProjects}
            </span>
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              {activeProjects} {isRtl ? 'نشط' : 'active'}
            </span>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">{t.kpiTotalBudget}</span>
            <Wallet className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {(totalBudget / 1000000).toFixed(2)}M
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{isRtl ? 'د.إ معتمد' : 'AED'}</span>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">{t.kpiTotalInvoiced}</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {(totalInvoiced / 1000000).toFixed(2)}M
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {isRtl ? `مدفوع ${(totalPaid / 1000000).toFixed(2)}M` : `Paid ${(totalPaid / 1000000).toFixed(2)}M`}
            </span>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">{t.kpiActiveProjects}</span>
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {activeProjects}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {notifications.length} {isRtl ? 'تنبيه مفتوح' : 'alerts'}
            </span>
          </div>
        </Card>
      </div>

      {/* Customizable Ordered Widgets */}
      <div className="space-y-5">{widgetPrefs.order.map((id) => renderWidget(id))}</div>

      {/* Layout Customization Drawer */}
      <Drawer
        isOpen={isCustomizeOpen}
        onClose={() => setIsCustomizeOpen(false)}
        title={t.customizeDashboard}
        subtitle={isRtl ? 'ترتيب وإظهار أقسام مركز القيادة حسب أولوياتك' : 'Reorder and toggle Command Center sections'}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          {widgetPrefs.order.map((id, index) => {
            const isHidden = widgetPrefs.hidden.includes(id);
            return (
              <div
                key={id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729] flex items-center justify-between gap-3"
              >
                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={!isHidden}
                    onChange={() => toggleWidgetVisibility(id)}
                    className="rounded border-slate-300 text-[#B48A3E] focus:ring-[#B48A3E]"
                  />
                  <span>{widgetLabels[id]}</span>
                </label>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveWidget(id, -1)}
                    aria-label="Move up"
                    className="p-1.5 rounded-md border border-slate-200 dark:border-[#2B3B58] text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === widgetPrefs.order.length - 1}
                    onClick={() => moveWidget(id, 1)}
                    aria-label="Move down"
                    className="p-1.5 rounded-md border border-slate-200 dark:border-[#2B3B58] text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-3 flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => persistWidgetPrefs({ order: DEFAULT_WIDGET_ORDER, hidden: [] })}
            >
              {isRtl ? 'إعادة الترتيب الافتراضي' : 'Reset Default'}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setIsCustomizeOpen(false)}>
              {isRtl ? 'حفظ وإغلاق' : 'Done'}
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
};
