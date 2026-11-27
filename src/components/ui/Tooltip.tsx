import React from 'react';

interface TooltipProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({ label, children, className = '' }) => {
  return (
    <span className={`relative group inline-flex items-center ${className}`} title={label}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full mb-1.5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap shadow-md"
      >
        {label}
      </span>
    </span>
  );
};
