import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { analyzeProjectsJsonImport, JsonImportAnalysis } from '../../lib/projectPortfolioHelpers';
import { Modal, Button } from '../ui';
import { UploadCloud, FileCode, CheckCircle, AlertTriangle, Download, ShieldCheck } from 'lucide-react';

interface JsonImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const JsonImportExportModal: React.FC<JsonImportExportModalProps> = ({ isOpen, onClose }) => {
  const { t, language, projects, importProjectsFromJson, downloadStandardJsonTemplate } = useApp();
  const isRtl = language === 'ar';

  const [jsonText, setJsonText] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [analysis, setAnalysis] = useState<JsonImportAnalysis | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<number | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setJsonText('');
      setDragActive(false);
      setAnalysis(null);
      setErrorMessage(null);
      setImportSuccess(null);
      setIsImporting(false);
    }
  }, [isOpen]);

  const handleProcessJsonString = (content: string) => {
    setJsonText(content);
    setErrorMessage(null);
    setImportSuccess(null);

    const result = analyzeProjectsJsonImport(content, projects, isRtl);
    if (!result.ok) {
      setAnalysis(null);
      setErrorMessage(result.parseError || (isRtl ? 'تعذر تحليل ملف JSON.' : 'Failed to parse JSON.'));
      return;
    }

    setAnalysis(result);
    if (result.validNewProjects.length === 0 && result.invalidItems.length > 0 && result.duplicateItems.length === 0) {
      setErrorMessage(result.invalidItems[0].reason);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        handleProcessJsonString(text);
      };
      reader.readAsText(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        handleProcessJsonString(text);
      };
      reader.readAsText(file);
    }
  };

  const handleExecuteImport = async () => {
    if (!jsonText || !analysis || analysis.validNewProjects.length === 0 || isImporting) return;
    setIsImporting(true);
    try {
      const result = await importProjectsFromJson(jsonText);
      if (result.success) {
        setImportSuccess(result.count);
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setErrorMessage(result.error || (isRtl ? 'فشل الاستيراد' : 'Import failed'));
      }
    } finally {
      setIsImporting(false);
    }
  };

  const validCount = analysis?.validNewProjects.length || 0;
  const dupCount = analysis?.duplicateItems.length || 0;
  const invalidCount = analysis?.invalidItems.length || 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title={t.importModalTitle}
      subtitle={t.importModalDesc}
      icon={<FileCode className="w-4 h-4" />}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isImporting}>
            {t.cancel}
          </Button>
          <Button
            variant="gold"
            size="sm"
            loading={isImporting}
            disabled={validCount === 0}
            icon={<CheckCircle className="w-4 h-4" />}
            onClick={handleExecuteImport}
          >
            {validCount > 0 ? `${t.confirmImport} (${validCount})` : t.confirmImport}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D] shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">{isRtl ? 'التصنيف الهندسي الآلي: ' : 'Auto-Classification: '}</span>
            {t.autoClassifiedNotice}
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
            dragActive
              ? 'border-[#B48A3E] bg-[#B48A3E]/5'
              : 'border-slate-300 dark:border-[#2B3B58] hover:border-slate-400 dark:hover:border-[#3B5175] bg-slate-50/60 dark:bg-[#0E1729]'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="hidden"
          />
          <UploadCloud className="w-9 h-9 mx-auto text-[#B48A3E] dark:text-[#C9A24D] mb-2" />
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{t.dropJsonHere}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {isRtl ? 'يدعم ملفات JSON للمشاريع الإنشائية الفردية أو المتعددة' : 'Supports single or multi-project JSON files'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
          <span className="text-slate-600 dark:text-slate-400">
            {isRtl ? 'بحاجة إلى نموذج قياسي لتجهيز بياناتك؟' : 'Need a standard template?'}
          </span>
          <Button variant="outline" size="xs" icon={<Download className="w-3.5 h-3.5" />} onClick={downloadStandardJsonTemplate}>
            {t.downloadSampleTemplate}
          </Button>
        </div>

        {analysis && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30">
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  {isRtl ? 'جاهز للاستيراد' : 'Ready to Import'}
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-emerald-800 dark:text-emerald-200">
                  {validCount}
                </div>
              </div>
              <div className="p-2 rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30">
                <div className="text-[11px] text-amber-700 dark:text-amber-300">
                  {isRtl ? 'مكرر (سيتم تخطيه)' : 'Duplicates Skipped'}
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-amber-800 dark:text-amber-200">
                  {dupCount}
                </div>
              </div>
              <div className="p-2 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30">
                <div className="text-[11px] text-rose-700 dark:text-rose-300">
                  {isRtl ? 'سجلات غير صالحة' : 'Invalid Rows'}
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-rose-800 dark:text-rose-200">
                  {invalidCount}
                </div>
              </div>
            </div>

            {validCount > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  <span>
                    {t.validJsonDetected} ({validCount})
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-lg border border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729] p-2">
                  {analysis.validNewProjects.map((prj, i) => (
                    <div
                      key={`${prj.code}-${i}`}
                      className="flex items-center justify-between p-2 rounded bg-white dark:bg-[#162033] border border-slate-200 dark:border-[#223049]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {prj.code ? `${prj.code} · ` : ''}{prj.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {prj.ownerName || '—'} · {prj.consultantOffice || '—'}
                        </div>
                      </div>
                      <div className="text-end font-mono text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
                        {prj.approvedBudget ? `${Number(prj.approvedBudget).toLocaleString()} AED` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dupCount > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 space-y-1">
                <div className="font-bold">
                  {isRtl
                    ? `تم اكتشاف ${dupCount} مشروعاً مكرراً (مطابق بالكود أو المعرف) وسيتم تخطيه للحفاظ على سلامة البيانات:`
                    : `${dupCount} duplicate project(s) detected by ID/code and skipped:`}
                </div>
                <div className="max-h-24 overflow-y-auto text-[11px] space-y-0.5">
                  {analysis.duplicateItems.slice(0, 8).map((d) => (
                    <div key={`${d.index}-${d.code}`}>
                      #{d.index} · <span className="font-mono font-semibold">{d.code}</span> — {d.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {invalidCount > 0 && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 space-y-1">
                <div className="font-bold">
                  {isRtl
                    ? `سجلات لم تجتز التحقق من المخطط (${invalidCount}):`
                    : `Rows failing schema validation (${invalidCount}):`}
                </div>
                <div className="max-h-24 overflow-y-auto text-[11px] space-y-0.5">
                  {analysis.invalidItems.slice(0, 8).map((inv) => (
                    <div key={`${inv.index}-${inv.name}`}>
                      #{inv.index} ({inv.name}): {inv.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center gap-2 text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {importSuccess !== null && (
          <div
            role="status"
            className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2 text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>
              {isRtl
                ? `تم استيراد ${importSuccess} مشروع وتصنيفها آلياً تحت "المشاريع الإنشائية" بنجاح!`
                : `Imported ${importSuccess} project(s) successfully!`}
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
};
