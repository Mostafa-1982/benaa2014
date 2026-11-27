import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export interface ToastNotice {
  id: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
  title: string;
  message?: string;
}

interface ToastStackProps {
  items: ToastNotice[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ items, onDismiss }) => {
  if (items.length === 0) return null;

  const iconFor = (tone: ToastNotice['tone']) => {
    switch (tone) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
      case 'danger':
        return <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />;
    }
  };

  return (
    <div className="fixed bottom-4 end-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {items.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto rounded-xl bg-white dark:bg-[#162033] border border-slate-200 dark:border-[#2B3B58] shadow-lg px-4 py-3 flex items-start gap-3"
        >
          <div className="mt-0.5">{iconFor(toast.tone)}</div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{toast.title}</p>
            {toast.message && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{toast.message}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
