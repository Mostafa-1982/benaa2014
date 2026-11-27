import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

const ComprehensiveReportPrinter = React.lazy(() =>
  import('./ComprehensiveReportPrinter').then((m) => ({ default: m.ComprehensiveReportPrinter }))
);

export const ReportsEngine: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-[360px] rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] flex flex-col items-center justify-center gap-3 p-8 text-xs text-slate-600 dark:text-slate-300">
          <Loader2 className="w-6 h-6 animate-spin text-[#B48A3E] dark:text-[#C9A24D]" />
          <span className="font-semibold">جارٍ تحميل مركز التقارير الموحد...</span>
        </div>
      }
    >
      <ComprehensiveReportPrinter />
    </Suspense>
  );
};
