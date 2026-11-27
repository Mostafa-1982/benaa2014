import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Project } from '../../types';
import { Button, Card, DataTable, DataTableColumn, Input, Select, StatusIndicator, EmptyState, TableSkeleton } from '../ui';
import { Wallet, CheckCircle2, Search, FileDown, RotateCcw } from 'lucide-react';
import { ReportPdfService } from '../../services/reportPdfService';

export const FinancialSummaryView: React.FC = () => {
  const { t, language, projects, isProjectsLoading } = useApp();
  const isRtl = language === 'ar';

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const totals = useMemo(() => {
    const approvedBudget = projects.reduce((sum, p) => sum + (p.approvedBudget || 0), 0);
    const paidAmount = projects.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
    return { approvedBudget, paidAmount };
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.ownerName || '').toLowerCase().includes(q);
      const matchS = statusFilter === 'all' || p.status === statusFilter;
      return matchQ && matchS;
    });
  }, [projects, query, statusFilter]);

  const handleExportFinancialPdf = async () => {
    setIsExportingPdf(true);
    setPdfFeedback(null);
    const res = await ReportPdfService.exportReportCanvasToPdfFile('printable-financial-summary', {
      filename: `Al-Bunyan_Financial_Extract_${new Date().toISOString().split('T')[0]}.pdf`,
      reportTitle: isRtl
        ? 'بيان قيم المشاريع المعتمدة والدفعات المستلمة - منصة البنيان'
        : 'AL BUNYAN - Approved Project Values & Payments Received Extract',
      paperSize: 'A4',
      orientation: 'portrait',
      verificationCode: `BNY-FIN-${projects.length}`,
    });
    setIsExportingPdf(false);
    if (res.success) {
      setPdfFeedback({
        tone: 'ok',
        text: isRtl ? 'تم توليد وتنزيل ملف PDF المعتمد بنجاح.' : 'Approved financial PDF generated.',
      });
    } else {
      setPdfFeedback({
        tone: 'err',
        text: res.error || (isRtl ? 'تعذر توليد ملف PDF' : 'Failed to export PDF'),
      });
    }
  };

  const columns: DataTableColumn<Project>[] = [
    {
      key: 'project',
      header: isRtl ? 'المشروع' : 'Project',
      render: (p) => (
        <div>
          <span className="font-mono text-xs font-bold text-[#9C742E] dark:text-[#C9A24D]">{p.code}</span>
          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate max-w-[260px]">
            {isRtl ? p.name : p.nameEn || p.name}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: isRtl ? 'حالة المشروع' : 'Status',
      render: (p) => {
        const label =
          p.status === 'completed'
            ? t.statusCompleted
            : p.status === 'permitting'
            ? t.statusPermitting
            : p.status === 'suspended'
            ? t.statusSuspended
            : t.statusUnderConstruction;
        const tone =
          p.status === 'completed'
            ? 'success'
            : p.status === 'suspended'
            ? 'warning'
            : p.status === 'permitting'
            ? 'info'
            : 'neutral';
        return <StatusIndicator tone={tone} label={label} />;
      },
    },
    {
      key: 'budget',
      header: isRtl ? 'قيمة المشروع المعتمدة (د.إ)' : 'Project Value (AED)',
      align: 'end',
      render: (p) => (
        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
          {(p.approvedBudget || 0).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'paid',
      header: isRtl ? 'إجمالي الدفعات المستلمة (د.إ)' : 'Payments Received (AED)',
      align: 'end',
      render: (p) => (
        <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
          {(p.paidAmount || 0).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t.tabFinancials}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isRtl
                ? 'ملخص قيم المشاريع المعتمدة وإجمالي الدفعات المستلمة فقط (درهم إماراتي)'
                : 'Summary of approved project values and total payments received (AED)'}
            </p>
          </div>
          <Button
            variant="gold"
            size="sm"
            icon={<FileDown className="w-4 h-4" />}
            disabled={isExportingPdf}
            onClick={() => void handleExportFinancialPdf()}
          >
            {isExportingPdf
              ? isRtl
                ? 'جارٍ التصدير...'
                : 'Exporting...'
              : isRtl
              ? 'تصدير PDF معتمد (jsPDF)'
              : 'Export Approved PDF'}
          </Button>
        </div>
        {pdfFeedback && (
          <div
            role={pdfFeedback.tone === 'err' ? 'alert' : 'status'}
            className={`mt-3 text-xs px-3 py-2 rounded-lg border ${
              pdfFeedback.tone === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
          >
            {pdfFeedback.text}
          </div>
        )}
      </Card>

      <div id="printable-financial-summary" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{isRtl ? 'إجمالي قيم المشاريع المعتمدة' : 'Total Project Values'}</span>
              <Wallet className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
            </div>
            <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {totals.approvedBudget.toLocaleString()} <span className="text-xs font-normal text-slate-500">AED</span>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{isRtl ? 'إجمالي الدفعات المستلمة' : 'Total Payments Received'}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {totals.paidAmount.toLocaleString()} <span className="text-xs font-normal text-slate-500">AED</span>
            </div>
          </Card>
        </div>

        <Card padding="sm" className="no-print">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                startIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="md:col-span-4">
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">{t.allStatuses}</option>
                <option value="under_construction">{t.statusUnderConstruction}</option>
                <option value="permitting">{t.statusPermitting}</option>
                <option value="completed">{t.statusCompleted}</option>
                <option value="suspended">{t.statusSuspended}</option>
              </Select>
            </div>
          </div>
        </Card>

        {isProjectsLoading && projects.length === 0 ? (
          <TableSkeleton rows={5} cols={4} />
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(p) => p.id}
            emptyState={
              <EmptyState
                icon={<Wallet className="w-6 h-6" />}
                title={isRtl ? 'لا توجد سجلات مالية مطابقة' : 'No matching financial records'}
                description={
                  isRtl
                    ? 'جرّب تعديل كلمات البحث أو إعادة ضبط فلتر الحالة لعرض ملخص جميع المشاريع.'
                    : 'Adjust your search query or reset status filter to view all project financials.'
                }
                action={
                  (query !== '' || statusFilter !== 'all') && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setQuery('');
                        setStatusFilter('all');
                      }}
                    >
                      {isRtl ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                    </Button>
                  )
                }
              />
            }
          />
        )}
      </div>
    </div>
  );
};
