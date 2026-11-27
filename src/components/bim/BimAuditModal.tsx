import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  FileQuestion,
  XCircle,
  Clock,
} from 'lucide-react';
import { DrawingAnalysisReport, BimElement, ModelVerificationBadge } from './types';
import { auditModelAgainstDrawing } from './drawingAnalyzer';
import { buildProvenanceBreakdown } from './ifcParser';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface BimAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: DrawingAnalysisReport;
  elements: BimElement[];
}

export const getModelVerificationBadgeStyle = (badge?: ModelVerificationBadge) => {
  switch (badge) {
    case 'BIM VERIFIED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/90 dark:text-emerald-300 dark:border-emerald-700/70';
    case 'PARTIALLY EXTRACTED':
      return 'bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950/90 dark:text-sky-300 dark:border-sky-700/70';
    case 'CALIBRATION REQUIRED':
      return 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/90 dark:text-amber-300 dark:border-amber-700/70';
    case 'HUMAN REVIEW REQUIRED':
      return 'bg-purple-50 text-purple-700 border-purple-300 dark:bg-purple-950/90 dark:text-purple-300 dark:border-purple-700/70';
    case 'EXTRACTION FAILED':
      return 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/90 dark:text-rose-300 dark:border-rose-700/70';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
};

export const BimAuditModal: React.FC<BimAuditModalProps> = ({
  isOpen,
  onClose,
  report,
  elements,
}) => {
  const [activeTab, setActiveTab] = useState<'audit' | 'report' | 'schedule' | 'missing'>('audit');

  if (!isOpen) return null;

  const auditResult = auditModelAgainstDrawing(elements, report);
  const provenance = report.provenanceBreakdown || buildProvenanceBreakdown(elements);
  const unconfirmedElements = elements.filter(
    (e) => e.boqConfirmed === false || e.status !== 'verified'
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="4xl"
      bodyClassName="p-0 flex flex-col overflow-hidden"
      icon={<ShieldCheck className="w-5 h-5" />}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>التدقيق الهندسي الصارم ومطابقة النموذج مع المصدر</span>
          <span
            className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${getModelVerificationBadgeStyle(
              auditResult.modelVerificationStatus
            )}`}
          >
            {auditResult.modelVerificationStatus}
          </span>
        </div>
      }
      subtitle={`Source-Accurate Validation · ${report.drawingTitle}`}
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-semibold tabular-nums">
            <ShieldCheck className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>
              نسبة التحقق: {auditResult.realVerificationRatio}% ({auditResult.verifiedCount} محقق /{' '}
              {auditResult.estimatedCount} مقدر / {unconfirmedElements.length} غير مؤكد لـ BOQ)
            </span>
          </div>
          <Button variant="primary" size="sm" onClick={onClose}>
            إغلاق نافذة التدقيق
          </Button>
        </div>
      }
    >
      {/* Top Summary Strip: 5 Engineering Statuses */}
      <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-slate-200 dark:border-[#223049] divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-slate-200 dark:divide-[#223049] bg-slate-50/60 dark:bg-[#0E1729]">
        <div className="p-3.5">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
            <span>Verified (محققة)</span>
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {auditResult.verifiedCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">مستخرجة بمقياس مؤكد</span>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-between text-sky-700 dark:text-sky-400 text-[11px] font-semibold">
            <span>Estimated (مقدرة)</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {auditResult.estimatedCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">مستنتجة من المسقط/المشروع</span>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-between text-amber-700 dark:text-amber-400 text-[11px] font-semibold">
            <span>Missing Data</span>
            <FileQuestion className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {auditResult.missingDataCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">جداول أو مواصفات ناقصة</span>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-between text-purple-700 dark:text-purple-400 text-[11px] font-semibold">
            <span>Needs Review</span>
            <HelpCircle className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {auditResult.needsReviewCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">يحتاج معايرة/مراجعة</span>
        </div>

        <div className="p-3.5 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-rose-700 dark:text-rose-400 text-[11px] font-semibold">
            <span>Mismatch (اختلاف)</span>
            <XCircle className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {auditResult.mismatchCount}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
            {auditResult.mismatchCount === 0 ? 'لا يوجد تعارض' : 'تعارض يحتاج إصلاح'}
          </span>
        </div>
      </div>

      {/* Provenance 4-Layer Separation Bar */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
          <span className="text-slate-600 dark:text-slate-400">بيانات المصدر الأصلي</span>
          <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {provenance.sourceDataCount}
          </strong>
        </div>
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
          <span className="text-slate-600 dark:text-slate-400">مرصود بصرياً (CV)</span>
          <strong className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {provenance.cvDetectedCount}
          </strong>
        </div>
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
          <span className="text-slate-600 dark:text-slate-400">مستنتج / معاير</span>
          <strong className="font-mono tabular-nums text-sky-700 dark:text-sky-400">
            {provenance.inferredCount + provenance.calibratedCount}
          </strong>
        </div>
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
          <span className="text-slate-600 dark:text-slate-400">اعتماد المهندس</span>
          <strong className="font-mono tabular-nums text-[#9C742E] dark:text-[#C9A24D]">
            {provenance.engineerApprovedCount}
          </strong>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-200 dark:border-[#223049] bg-slate-50/70 dark:bg-[#141E33] text-xs overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'audit'
              ? 'bg-[#0B1220] text-white dark:bg-[#F1F5F9] dark:text-[#0B1220]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#1B263B]'
          }`}
        >
          قائمة التدقيق ({auditResult.realVerificationRatio}% نسبة التحقق الفعلية)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('missing')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'missing'
              ? 'bg-amber-600 text-white dark:bg-amber-500 dark:text-[#0B1220]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#1B263B]'
          }`}
        >
          فجوات البيانات والمعايرة ({unconfirmedElements.length} غير مؤكد لـ BOQ)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('report')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'report'
              ? 'bg-[#0B1220] text-white dark:bg-[#F1F5F9] dark:text-[#0B1220]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#1B263B]'
          }`}
        >
          بيانات المصدر والمحاور ({report.grids.xAxes.length}×{report.grids.zAxes.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('schedule')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'schedule'
              ? 'bg-[#0B1220] text-white dark:bg-[#F1F5F9] dark:text-[#0B1220]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#1B263B]'
          }`}
        >
          جداول القطاعات والمناسيب
        </button>
      </div>

      {/* Modal Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs bg-white dark:bg-[#111A2E]">
        {/* TAB 1: AUDIT CHECKLIST */}
        {activeTab === 'audit' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#0B1220] dark:bg-[#1B263B] flex items-center justify-center font-mono font-bold tabular-nums text-[#C9A24D] text-base border border-slate-200 dark:border-[#2B3B58] shrink-0">
                  {auditResult.realVerificationRatio}%
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                    نسبة التحقق الهندسي الفعلية: {auditResult.realVerificationRatio}% ({auditResult.modelVerificationStatus})
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
                    نوع المصدر: <span className="font-mono uppercase font-semibold text-slate-800 dark:text-slate-200">{report.sourceType || 'cad'}</span>
                    {' · '}عدد الطوابق: {report.storeysCount || Math.max(1, report.levels.length - 2)}
                    {' · '}الأبعاد الكلية: {report.overallDimensions.length.toFixed(1)}م × {report.overallDimensions.width.toFixed(1)}م × +{report.overallDimensions.aboveGroundHeight.toFixed(2)}م
                  </p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-[#223049] rounded-xl border border-slate-200 dark:border-[#223049] overflow-hidden">
              {auditResult.checkedChecklist.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white dark:bg-[#111A2E] flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    {item.status === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : item.status === 'estimated' ? (
                      <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-slate-100">{item.name}</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{item.details}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap ${
                      item.status === 'ok'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/50'
                        : item.status === 'estimated'
                        ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/50'
                        : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/50'
                    }`}
                  >
                    {item.categoryStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: MISSING & NEEDS REVIEW DATA */}
        {activeTab === 'missing' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 space-y-1">
              <h4 className="font-bold flex items-center gap-1.5 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>بوابة التحقق والاعتماد الكمي (Uncertainty & BOQ Gate)</span>
              </h4>
              <p className="text-[11px] text-amber-800 dark:text-amber-300/90 leading-relaxed">
                {unconfirmedElements.length === 0
                  ? 'جميع عناصر النموذج مؤكدة المصدر والمقياس ومؤهلة للاعتماد في كشف الكميات BOQ.'
                  : `يوجد ${unconfirmedElements.length} عنصر من أصل ${elements.length} غير مؤكد المقياس أو البيانات التفصيلية، ولا يتم اعتماده ككمية نهائية حتى إتمام المعايرة أو رفع مخطط IFC/DXF المعتمد.`}
              </p>
            </div>

            {report.issues.length > 0 && (
              <div className="divide-y divide-slate-200 dark:divide-[#223049] rounded-xl border border-slate-200 dark:border-[#223049] overflow-hidden">
                {report.issues.map((iss) => (
                  <div key={iss.id} className="p-3 bg-white dark:bg-[#111A2E] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-[#9C742E] dark:text-[#C9A24D] font-bold">{iss.id}</span>
                      <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                        {iss.severity}
                      </span>
                    </div>
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs">{iss.title}</h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">{iss.description}</p>
                  </div>
                ))}
              </div>
            )}

            {(report.clarificationsNeeded || []).length > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-1.5">
                <h5 className="font-bold text-slate-900 dark:text-slate-100 text-xs">ملاحظات الاستخراج الهندسي من المصدر:</h5>
                <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 list-disc pr-4">
                  {report.clarificationsNeeded.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DRAWING REPORT */}
        {activeTab === 'report' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white">بيانات اللوحة الهندسية المصدر</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">عنوان المخطط:</span>{' '}
                  <strong className="text-slate-900 dark:text-white block mt-0.5">{report.drawingTitle}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">الملف المرفق:</span>{' '}
                  <span className="font-mono text-sky-700 dark:text-sky-300 block mt-0.5 break-all">{report.sourceFile}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">تاريخ التحليل:</span>{' '}
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 block mt-0.5">{report.analyzedAt}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">مقياس الرسم:</span>{' '}
                  <span className="font-mono text-amber-700 dark:text-amber-300 block mt-0.5">
                    {report.calibration?.scaleLabel || report.drawingSheetCode}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white">المحاور الإنشائية المستخرجة فعلياً (Extracted Grids)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
                <div>
                  <span className="text-[#9C742E] dark:text-[#C9A24D] font-semibold block mb-1">المحاور الطولية (X-Axis):</span>
                  <ul className="space-y-0.5 text-slate-700 dark:text-slate-300 font-mono tabular-nums text-[10px]">
                    {report.grids.xAxes.map((ax, i) => (
                      <li key={i}>
                        · المحور {ax.tag}: X = {ax.coord.toFixed(2)} م{' '}
                        {ax.spacing > 0 ? `(تباعد ${ax.spacing.toFixed(2)} م)` : ''}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <span className="text-[#9C742E] dark:text-[#C9A24D] font-semibold block mb-1">المحاور العرضية (Z-Axis):</span>
                  <ul className="space-y-0.5 text-slate-700 dark:text-slate-300 font-mono tabular-nums text-[10px]">
                    {report.grids.zAxes.map((az, i) => (
                      <li key={i}>
                        · المحور {az.tag}: Z = {az.coord.toFixed(2)} م{' '}
                        {az.spacing > 0 ? `(تباعد ${az.spacing.toFixed(2)} م)` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SCHEDULES & LEVELS */}
        {activeTab === 'schedule' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-[#223049] overflow-hidden">
              <div className="bg-slate-50 dark:bg-[#141E33] px-3.5 py-2.5 font-bold text-slate-900 dark:text-white text-xs border-b border-slate-200 dark:border-[#223049]">
                المناسيب والطوابق المستخرجة (Building Storeys & Elevations)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] text-right">
                  <thead className="bg-slate-50/70 dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#223049]">
                    <tr>
                      <th className="p-2.5 font-semibold">المعرف</th>
                      <th className="p-2.5 font-semibold">اسم الطابق</th>
                      <th className="p-2.5 font-semibold">المنسوب</th>
                      <th className="p-2.5 font-semibold">ارتفاع الطابق</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#223049] text-slate-700 dark:text-slate-300">
                    {report.levels.map((lvl) => (
                      <tr key={lvl.id} className="hover:bg-slate-50 dark:hover:bg-[#162033]">
                        <td className="p-2.5 font-mono text-sky-700 dark:text-sky-300">{lvl.id}</td>
                        <td className="p-2.5 font-medium text-slate-900 dark:text-slate-100">{lvl.name}</td>
                        <td className="p-2.5 font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                          {lvl.elevation >= 0 ? `+${lvl.elevation.toFixed(2)} m` : `${lvl.elevation.toFixed(2)} m`}
                        </td>
                        <td className="p-2.5 font-mono tabular-nums">{lvl.storeyHeight.toFixed(2)} m</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {report.schedules.columns.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-[#223049] overflow-hidden">
                <div className="bg-slate-50 dark:bg-[#141E33] px-3.5 py-2.5 font-bold text-slate-900 dark:text-white text-xs border-b border-slate-200 dark:border-[#223049]">
                  جدول الأعمدة الخرسانية (Column Schedule)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] text-right">
                    <thead className="bg-slate-50/70 dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#223049]">
                      <tr>
                        <th className="p-2.5 font-semibold">الرمز</th>
                        <th className="p-2.5 font-semibold">القطاع</th>
                        <th className="p-2.5 font-semibold">التسليح</th>
                        <th className="p-2.5 font-semibold">العدد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-[#223049] text-slate-700 dark:text-slate-300">
                      {report.schedules.columns.map((c, i) => (
                        <tr key={i} className="hover:bg-slate-50 dark:hover:bg-[#162033]">
                          <td className="p-2.5 font-mono font-bold text-slate-900 dark:text-white">{c.tag}</td>
                          <td className="p-2.5 font-mono tabular-nums">{c.section}</td>
                          <td className="p-2.5 font-mono tabular-nums text-amber-700 dark:text-amber-300">{c.rebar}</td>
                          <td className="p-2.5 font-mono tabular-nums text-sky-700 dark:text-sky-400">{c.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
