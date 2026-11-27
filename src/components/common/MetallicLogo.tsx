import React from 'react';
import { useApp } from '../../context/AppContext';

export const OFFICIAL_BRAND_LOGO_URL =
  '/assets/aistudio/file_00000000f83c8211824470e71de7142b_b340c05b.png';

interface MetallicLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  collapsed?: boolean;
}

export const MetallicLogo: React.FC<MetallicLogoProps> = ({
  size = 'md',
  showSubtitle = true,
  collapsed = false,
}) => {
  const { language } = useApp();
  const isRtl = language === 'ar';

  const iconDimensions = {
    sm: 'w-9 h-9 rounded-lg',
    md: 'w-11 h-11 rounded-xl',
    lg: 'w-20 h-20 rounded-2xl',
    xl: 'w-28 h-28 rounded-2xl',
  }[size];

  const titleSize = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
    xl: 'text-3xl',
  }[size];

  return (
    <div className="flex items-center gap-2.5 select-none min-w-0">
      <div
        className={`relative aspect-square ${iconDimensions} shrink-0 overflow-hidden bg-[#EAEEF3] border border-slate-200 dark:border-slate-500/50 shadow-sm flex items-center justify-center`}
      >
        <img
          src={OFFICIAL_BRAND_LOGO_URL}
          alt={isRtl ? 'شعار منصة بنيان الرسمي' : 'AL BUNYAN Official Logo'}
          className="w-full h-full object-contain block"
          loading="eager"
          decoding="async"
        />
      </div>

      {!collapsed && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-bold bunyan-wordmark text-slate-900 dark:text-white leading-none ${titleSize} whitespace-nowrap`}
            >
              {isRtl ? 'بُنيان' : 'AL BUNYAN'}
            </span>
          </div>
          {showSubtitle && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">
              {isRtl ? 'منظومة الهندسة والمقاولات' : 'Engineering & Contracting'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
