import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, Clock } from 'lucide-react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold';

interface StatusIndicatorProps {
  tone?: StatusTone;
  label: React.ReactNode;
  icon?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

const toneClasses: Record<StatusTone, string> = {
  success: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-700 dark:text-amber-400',
  danger: 'text-rose-700 dark:text-rose-400',
  info: 'text-sky-700 dark:text-sky-400',
  gold: 'text-[#9C742E] dark:text-[#C9A24D]',
  neutral: 'text-slate-600 dark:text-slate-400',
};

const defaultIcon: Record<StatusTone, React.ReactNode> = {
  success: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
  warning: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
  danger: <XCircle className="w-3.5 h-3.5 shrink-0" />,
  info: <Info className="w-3.5 h-3.5 shrink-0" />,
  gold: <Clock className="w-3.5 h-3.5 shrink-0" />,
  neutral: <Info className="w-3.5 h-3.5 shrink-0" />,
};

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  tone = 'neutral',
  label,
  icon,
  compact = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
        compact ? 'text-[11px]' : 'text-xs'
      } ${toneClasses[tone]} ${className}`}
    >
      {icon !== undefined ? icon : defaultIcon[tone]}
      <span>{label}</span>
    </span>
  );
};
