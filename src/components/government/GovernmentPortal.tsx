import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Landmark,
  Plus,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building,
  Zap,
  Home,
  ShieldAlert,
  MapPin,
} from 'lucide-react';
import { GovernmentAuthority, GovernmentTransaction } from '../../types';
import { Button, Card, Input, Select, Textarea, Modal, StatusIndicator, EmptyState } from '../ui';

export const GovernmentPortal: React.FC = () => {
  const {
    t,
    language,
    projects,
    selectedProject,
    governmentTransactions,
    addGovernmentTransaction,
    testSyncGovWebhook,
    updateGovernmentTransactionStatus,
  } = useApp();
  const isRtl = language === 'ar';

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [filterAuthority, setFilterAuthority] = useState<string>('all');
  const [filterProjectId, setFilterProjectId] = useState<string>('all');

  // New Transaction Form State
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => selectedProject?.id || 'GEN-PRJ');
  const [authority, setAuthority] = useState<GovernmentAuthority>('sharjah_municipality');
  const [transactionNumber, setTransactionNumber] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [reviewEngineer, setReviewEngineer] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (selectedProject?.id && projects.some((p) => p.id === selectedProject.id)) {
      setSelectedProjectId(selectedProject.id);
    } else if (
      selectedProjectId !== 'GEN-PRJ' &&
      !projects.some((p) => p.id === selectedProjectId)
    ) {
      setSelectedProjectId('GEN-PRJ');
    }
  }, [selectedProject?.id, projects, selectedProjectId]);

  useEffect(() => {
    if (filterProjectId !== 'all' && !projects.some((p) => p.id === filterProjectId)) {
      setFilterProjectId('all');
    }
  }, [projects, filterProjectId]);

  const authoritiesList: {
    id: GovernmentAuthority;
    nameAr: string;
    nameEn: string;
    icon: any;
    accentClass: string;
    portalUrl: string;
    desc: string;
  }[] = [
    {
      id: 'municipalities_affairs',
      nameAr: 'دائرة شؤون البلديات بالشارقة',
      nameEn: 'Sharjah Department of Municipalities Affairs',
      icon: Landmark,
      accentClass: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30',
      portalUrl: 'https://mes.dma.shj.ae/homePage/1',
      desc: 'البوابة الموحدة للمعاملات البلدية والتراخيص والرقابة الميدانية في إمارة الشارقة.',
    },
    {
      id: 'sharjah_housing',
      nameAr: 'دائرة إسكان الشارقة (DH Home)',
      nameEn: 'Sharjah Housing Department',
      icon: Building,
      accentClass: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-500/10 border-teal-200 dark:border-teal-500/30',
      portalUrl: 'https://dh.sharjah.ae/#box3',
      desc: 'اعتماد المساعدات السكنية لمواطني إمارة الشارقة ومتابعة دفعات المقاول والاستلام.',
    },
    {
      id: 'sharjah_municipality',
      nameAr: 'بلدية مدينة الشارقة',
      nameEn: 'Sharjah City Municipality',
      icon: Landmark,
      accentClass: 'text-[#9C742E] dark:text-[#C9A24D] bg-amber-50 dark:bg-[#C9A24D]/10 border-amber-200 dark:border-[#C9A24D]/30',
      portalUrl: 'https://portal.shjmun.gov.ae/ar/Pages/Home.aspx',
      desc: 'إصدار وتجديد رخص البناء، تدقيق المخططات الإنشائية، وفحص صب الخرسانة.',
    },
    {
      id: 'sewa',
      nameAr: 'هيئة الشارقة للكهرباء والمياه (SEWA)',
      nameEn: 'Sharjah Electricity & Water Authority',
      icon: Zap,
      accentClass: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-500/10 border-cyan-200 dark:border-cyan-500/30',
      portalUrl: 'https://eservices.sewa.gov.ae/Service/ServiceStatus',
      desc: 'متابعة حالة المعاملات واعتماد المخططات الكهروميكانيكية والتوصيل الميداني.',
    },
    {
      id: 'szhp',
      nameAr: 'برنامج الشيخ زايد للإسكان',
      nameEn: 'Sheikh Zayed Housing Program',
      icon: Home,
      accentClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30',
      portalUrl: 'https://udp.moei.gov.ae/login',
      desc: 'متابعة دفعات المنح والقروض السكنية وتوثيق نسب الإنجاز للمستفيدين.',
    },
    {
      id: 'civil_defense',
      nameAr: 'الدفاع المدني - منصة حصنتك',
      nameEn: 'Hassantuk Civil Defense Plans Portal',
      icon: ShieldAlert,
      accentClass: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30',
      portalUrl: 'https://home.moi.gov.ae/plans?lang=ar',
      desc: 'اعتماد مخططات مكافحة الحريق، مخارج الطوارئ، وتدقيق أنظمة الإنذار الذكية.',
    },
    {
      id: 'planning_survey',
      nameAr: 'دائرة التخطيط والمساحة (SDTPS)',
      nameEn: 'Town Planning & Survey Directorate',
      icon: MapPin,
      accentClass: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30',
      portalUrl: 'https://www.sdtps.gov.ae/webcenter/portal/dtps/Secure/CRUD',
      desc: 'إصدار خريطة الأرض المعتمدة، تحديد مناسيب الشوارع والارتدادات التخطيطية.',
    },
  ];

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const prj = projects.find((p) => p.id === selectedProjectId);
    const authConfig = authoritiesList.find((a) => a.id === authority);

    await addGovernmentTransaction({
      projectId: prj?.id || 'GEN-PRJ',
      projectCode: prj?.code || 'BNY-GEN',
      projectName: prj?.name || 'مشروع إنشائي عام',
      authority,
      transactionNumber: transactionNumber || `TX-SHJ-${Math.floor(100000 + Math.random() * 900000)}`,
      serviceName: serviceName || 'طلب تدقيق واعتماد مخطط إنشائي',
      submissionDate: new Date().toISOString().split('T')[0],
      lastUpdateDate: new Date().toISOString().split('T')[0],
      status: 'in_review',
      reviewEngineer: reviewEngineer || 'م. الاستشاري المراجع',
      notes: notes || 'تم إرسال المعاملة عبر بوابة الربط الإلكتروني الموحدة.',
      officialPortalUrl: authConfig?.portalUrl || 'https://shjmun.gov.ae',
    });

    setIsAddModalOpen(false);
    setTransactionNumber('');
    setServiceName('');
    setReviewEngineer('');
    setNotes('');
  };

  const handleSyncWebhook = async (txId: string) => {
    setSyncingId(txId);
    await testSyncGovWebhook(txId);
    setSyncingId(null);
  };

  const renderStatus = (status: GovernmentTransaction['status']) => {
    switch (status) {
      case 'approved':
        return <StatusIndicator tone="success" label={t.statusApproved} icon={<CheckCircle2 className="w-3.5 h-3.5" />} />;
      case 'in_review':
        return <StatusIndicator tone="info" label={t.statusInReview} icon={<Clock className="w-3.5 h-3.5" />} />;
      case 'action_required':
        return <StatusIndicator tone="warning" label={t.statusActionRequired} icon={<AlertCircle className="w-3.5 h-3.5" />} />;
      case 'pending_inspection':
        return <StatusIndicator tone="gold" label={t.statusPendingInspection} icon={<Clock className="w-3.5 h-3.5" />} />;
    }
  };

  const filteredTransactions = governmentTransactions.filter((tx) => {
    const authMatch = filterAuthority === 'all' || tx.authority === filterAuthority;
    const prjMatch = filterProjectId === 'all' || tx.projectId === filterProjectId;
    return authMatch && prjMatch;
  });

  const permittingSyncNotices = governmentTransactions.filter((tx) => {
    const linkedPrj = projects.find((p) => p.id === tx.projectId);
    return linkedPrj && linkedPrj.status === 'permitting' && tx.status === 'approved';
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#1B263B] border border-slate-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{t.govTitle}</h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  · {isRtl ? 'بوابة إلكترونية موحدة' : 'Unified Permitting Gateway'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.govSubtitle}</p>
            </div>
          </div>
        </div>

        <Button
          variant="gold"
          size="md"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          {t.addGovTransaction}
        </Button>
      </Card>

      {/* Authorities Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {authoritiesList.map((auth) => {
          const Icon = auth.icon;
          const activeCount = governmentTransactions.filter((tx) => tx.authority === auth.id).length;
          return (
            <Card key={auth.id} padding="sm" className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`p-2 rounded-lg border ${auth.accentClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {activeCount} {isRtl ? 'معاملة' : 'records'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {isRtl ? auth.nameAr : auth.nameEn}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                  {auth.desc}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E2B44] flex items-center justify-between">
                <a
                  href={auth.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#9C742E] dark:text-[#C9A24D] hover:underline inline-flex items-center gap-1.5"
                >
                  <span>{t.openOfficialPortal}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Transactions Table Section */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-[#223049] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isRtl ? 'سجل المعاملات والتراخيص الحكومية' : 'Government Permits & Transactions Registry'}
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              ({filteredTransactions.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={filterProjectId}
              onChange={(e) => setFilterProjectId(e.target.value)}
              className="h-8.5 rounded-lg border border-slate-300 dark:border-[#2B3B58] bg-white dark:bg-[#0E1729] px-3 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#B48A3E] max-w-[240px]"
            >
              <option value="all">{isRtl ? 'كافة المشاريع' : 'All Projects'}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>

            <select
              value={filterAuthority}
              onChange={(e) => setFilterAuthority(e.target.value)}
              className="h-8.5 rounded-lg border border-slate-300 dark:border-[#2B3B58] bg-white dark:bg-[#0E1729] px-3 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#B48A3E]"
            >
              <option value="all">{isRtl ? 'كافة الجهات الحكومية' : 'All Authorities'}</option>
              <option value="municipalities_affairs">{t.authMunicipalitiesAffairs}</option>
              <option value="sharjah_housing">{t.authSharjahHousing}</option>
              <option value="sharjah_municipality">{t.authSharjahMun}</option>
              <option value="sewa">{t.authSewa}</option>
              <option value="szhp">{t.authSzhp}</option>
              <option value="civil_defense">{t.authCivilDefense}</option>
              <option value="planning_survey">{t.authPlanning}</option>
            </select>
          </div>
        </div>

        {permittingSyncNotices.length > 0 && (
          <div className="mx-4 mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              يوجد {permittingSyncNotices.length} معاملة معتمدة (Approved) لمشاريع حالتها لا تزال &quot;قيد الترخيص&quot; — يُرجى مراجعة حالة المشروع عند بدء التنفيذ الميداني.
            </span>
          </div>
        )}

        {filteredTransactions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Landmark className="w-5 h-5" />}
              title={isRtl ? 'لا توجد معاملات مطابقة' : 'No matching transactions'}
              description={
                isRtl
                  ? 'لا توجد معاملات حكومية مسجلة حالياً وفق عوامل التصفية المحددة.'
                  : 'No government permitting records match the current filters.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-slate-50 dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 text-[11px] font-semibold border-b border-slate-200 dark:border-[#223049]">
                <tr>
                  <th className="py-3 px-4 text-start">{isRtl ? 'الجهة الحكومية' : 'Authority'}</th>
                  <th className="py-3 px-4 text-start">{t.transactionNo}</th>
                  <th className="py-3 px-4 text-start">{isRtl ? 'المشروع الإنشائي' : 'Project'}</th>
                  <th className="py-3 px-4 text-start">{t.serviceType}</th>
                  <th className="py-3 px-4 text-start">{t.reviewStatus}</th>
                  <th className="py-3 px-4 text-start">{t.lastUpdate}</th>
                  <th className="py-3 px-4 text-center">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B44]">
                {filteredTransactions.map((tx) => {
                  const authInfo = authoritiesList.find((a) => a.id === tx.authority);
                  const AuthIcon = authInfo?.icon || Landmark;
                  const liveProject = projects.find((p) => p.id === tx.projectId);
                  const resolvedProjectName = liveProject?.name || tx.projectName;
                  const resolvedProjectCode = liveProject?.code || tx.projectCode;
                  const isSyncing = syncingId === tx.id;
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#162033]/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2">
                          <AuthIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                          <span>{(isRtl ? authInfo?.nameAr : authInfo?.nameEn) || tx.authority}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#9C742E] dark:text-[#C9A24D] font-bold">
                        {tx.transactionNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{resolvedProjectName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {resolvedProjectCode}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">{tx.serviceName}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1.5 items-start">
                          {renderStatus(tx.status)}
                          <select
                            value={tx.status}
                            onChange={(e) =>
                              updateGovernmentTransactionStatus(
                                tx.id,
                                e.target.value as GovernmentTransaction['status']
                              )
                            }
                            aria-label="تحديث حالة المعاملة"
                            className="h-7 rounded-md border border-slate-300 dark:border-[#2B3B58] bg-white dark:bg-[#0E1729] px-2 text-[11px] text-slate-700 dark:text-slate-300 focus:outline-none focus:border-[#B48A3E]"
                          >
                            <option value="in_review">{t.statusInReview}</option>
                            <option value="approved">{t.statusApproved}</option>
                            <option value="action_required">{t.statusActionRequired}</option>
                            <option value="pending_inspection">{t.statusPendingInspection}</option>
                          </select>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 text-[11px]">
                        {tx.lastUpdateDate}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleSyncWebhook(tx.id)}
                          disabled={isSyncing}
                          loading={isSyncing}
                          title={t.testSyncWebhook}
                          icon={!isSyncing ? <RefreshCw className="w-3.5 h-3.5" /> : undefined}
                        >
                          {isSyncing ? (isRtl ? 'جارِ التحقق...' : 'Syncing...') : t.testSyncWebhook}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add Government Transaction Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={isRtl ? 'ربط معاملة حكومية جديدة' : 'Link New Government Transaction'}
        subtitle={
          isRtl
            ? 'تسجيل رقم المعاملة الرسمية لمتابعة حالة الاعتماد والمطابقة'
            : 'Register an official permitting transaction for status tracking'
        }
        icon={<Landmark className="w-4 h-4" />}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateTransaction} className="space-y-4">
          <Select
            label={isRtl ? 'المشروع الإنشائي المرتبط' : 'Linked Project'}
            required
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="GEN-PRJ">{isRtl ? 'مشروع إنشائي عام' : 'General Construction Project'}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.code})
              </option>
            ))}
          </Select>

          <Select
            label={isRtl ? 'الجهة الحكومية' : 'Government Authority'}
            required
            value={authority}
            onChange={(e) => setAuthority(e.target.value as GovernmentAuthority)}
          >
            <option value="municipalities_affairs">{t.authMunicipalitiesAffairs}</option>
            <option value="sharjah_housing">{t.authSharjahHousing}</option>
            <option value="sharjah_municipality">{t.authSharjahMun}</option>
            <option value="sewa">{t.authSewa}</option>
            <option value="szhp">{t.authSzhp}</option>
            <option value="civil_defense">{t.authCivilDefense}</option>
            <option value="planning_survey">{t.authPlanning}</option>
          </Select>

          <Input
            label={isRtl ? 'رقم المعاملة الرسمي (Transaction Ref #)' : 'Official Transaction Reference'}
            required
            value={transactionNumber}
            onChange={(e) => setTransactionNumber(e.target.value)}
            placeholder="مثال: SHJ-MUN-2026-98124"
            className="font-mono"
          />

          <Input
            label={isRtl ? 'نوع الخدمة / الطلب' : 'Service / Application Type'}
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            placeholder="مثال: طلب رخصة بناء جديدة / فحص خرسانة القواعد"
          />

          <Textarea
            label={isRtl ? 'ملاحظات أو توصيات' : 'Review Notes & Recommendations'}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="ملاحظات المراجعة الفنية..."
          />

          <div className="pt-3 border-t border-slate-200 dark:border-[#223049] flex items-center justify-end gap-2.5">
            <Button type="button" variant="outline" size="md" onClick={() => setIsAddModalOpen(false)}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button type="submit" variant="gold" size="md">
              {isRtl ? 'حفظ وربط المعاملة' : 'Save Transaction'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
