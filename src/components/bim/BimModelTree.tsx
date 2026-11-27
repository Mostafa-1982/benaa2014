import React, { useState } from 'react';
import {
  BimElement,
  BimDiscipline,
  BimCategory,
  BimLevel,
  BimLevelId,
} from './types';
import {
  Search,
  Eye,
  EyeOff,
  Box,
  ChevronRight,
  ChevronDown,
  FolderTree,
  CheckCircle2,
  Clock,
  AlertTriangle,
  HelpCircle,
  XCircle,
} from 'lucide-react';

interface BimModelTreeProps {
  elements: BimElement[];
  levels: BimLevel[];
  selectedElementId: string | null;
  onSelectElement: (element: BimElement | null) => void;
  activeDiscipline: BimDiscipline | 'all';
  onChangeDiscipline: (discipline: BimDiscipline | 'all') => void;
  activeLevel: BimLevelId | 'all';
  onChangeLevel: (level: BimLevelId | 'all') => void;
  activeCategoryToggles: Record<BimCategory, boolean>;
  onToggleCategory: (category: BimCategory) => void;
}

export const BimModelTree: React.FC<BimModelTreeProps> = ({
  elements,
  levels,
  selectedElementId,
  onSelectElement,
  activeDiscipline,
  onChangeDiscipline,
  activeLevel,
  onChangeLevel,
  activeCategoryToggles,
  onToggleCategory,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    column: true,
    beam: false,
    foundation: true,
    slab: true,
    wall: true,
    door_window: true,
    mep_hvac: false,
  });

  const categoryLabels: Record<BimCategory, { ar: string; count: number; discipline: BimDiscipline }> = {
    foundation: { ar: 'القواعد المنفصلة (Footings)', count: 0, discipline: 'structural' },
    pedestal: { ar: 'رقاب الأعمدة (Pedestals)', count: 0, discipline: 'structural' },
    tie_beam: { ar: 'الميدات الرابطة (Tie Beams)', count: 0, discipline: 'structural' },
    column: { ar: 'الأعمدة الخرسانية (Columns)', count: 0, discipline: 'structural' },
    beam: { ar: 'الجسور والكمرات (Beams)', count: 0, discipline: 'structural' },
    slab: { ar: 'الأسقف والبلاطات (Slabs)', count: 0, discipline: 'structural' },
    wall: { ar: 'الجدران والطابوق (Walls)', count: 0, discipline: 'architectural' },
    door_window: { ar: 'الأبواب والنوافذ (Openings)', count: 0, discipline: 'architectural' },
    stair: { ar: 'السلالم الإنشائية (Stairs)', count: 0, discipline: 'architectural' },
    glass: { ar: 'الواجهات الزجاجية (Curtain Walls)', count: 0, discipline: 'architectural' },
    mep_hvac: { ar: 'مجاري التكييف (HVAC)', count: 0, discipline: 'mep' },
    mep_plumbing: { ar: 'الصرف والمياه (Plumbing)', count: 0, discipline: 'mep' },
    mep_electrical: { ar: 'حوامل الكابلات (Electrical)', count: 0, discipline: 'mep' },
    site_grid: { ar: 'المحاور والموقع (Grids)', count: 0, discipline: 'site' },
  };

  elements.forEach((el) => {
    if (categoryLabels[el.category]) {
      categoryLabels[el.category].count++;
    }
  });

  const filteredElements = elements.filter((el) => {
    if (activeDiscipline !== 'all' && el.discipline !== activeDiscipline) return false;
    if (activeLevel !== 'all' && el.level !== activeLevel) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        el.name.toLowerCase().includes(q) ||
        el.id.toLowerCase().includes(q) ||
        el.gridRef.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const groupedByCategory: Record<string, BimElement[]> = {};
  filteredElements.forEach((el) => {
    if (!groupedByCategory[el.category]) groupedByCategory[el.category] = [];
    groupedByCategory[el.category].push(el);
  });

  const renderStatusIcon = (status: BimElement['status']) => {
    if (status === 'verified') return <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600 dark:text-emerald-400" />;
    if (status === 'estimated') return <Clock className="w-3 h-3 shrink-0 text-sky-600 dark:text-sky-400" />;
    if (status === 'missing_data') return <AlertTriangle className="w-3 h-3 shrink-0 text-amber-600 dark:text-amber-400" />;
    if (status === 'needs_review') return <HelpCircle className="w-3 h-3 shrink-0 text-purple-600 dark:text-purple-400" />;
    return <XCircle className="w-3 h-3 shrink-0 text-rose-600 dark:text-rose-400" />;
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#111A2E] border-e border-slate-200 dark:border-[#223049] text-slate-800 dark:text-slate-200 select-none text-xs">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-[#223049] flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#141E33]">
        <div className="flex items-center gap-2 min-w-0">
          <FolderTree className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
          <span className="font-bold text-slate-900 dark:text-slate-100 text-xs truncate">
            شجرة نموذج المبنى
          </span>
        </div>
        <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          {filteredElements.length} عنصر
        </span>
      </div>

      {/* Discipline Filter Tabs */}
      <div className="grid grid-cols-4 gap-1 p-2 bg-slate-50/50 dark:bg-[#0E1729] border-b border-slate-200 dark:border-[#223049] text-[11px]">
        {[
          { id: 'all', label: 'الكل' },
          { id: 'structural', label: 'إنشائي' },
          { id: 'architectural', label: 'معماري' },
          { id: 'mep', label: 'MEP' },
        ].map((disc) => (
          <button
            key={disc.id}
            type="button"
            onClick={() => onChangeDiscipline(disc.id as BimDiscipline | 'all')}
            className={`py-1 rounded-md font-semibold transition-colors text-center whitespace-nowrap cursor-pointer ${
              activeDiscipline === disc.id
                ? 'bg-[#0B1220] text-white dark:bg-[#F1F5F9] dark:text-[#0B1220]'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-[#1B263B]'
            }`}
          >
            {disc.label}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="p-2 border-b border-slate-200 dark:border-[#223049]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="بحث عن عنصر، كود، أو محور..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#2B3B58] rounded-lg pr-8 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#B48A3E] dark:focus:border-[#C9A24D]"
          />
        </div>
      </div>

      {/* Dynamic Level Selector */}
      <div className="px-2 py-2 border-b border-slate-200 dark:border-[#223049] flex items-center gap-1 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onChangeLevel('all')}
          className={`shrink-0 px-2.5 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            activeLevel === 'all'
              ? 'bg-[#B48A3E] text-white dark:bg-[#C9A24D] dark:text-[#0B1220]'
              : 'bg-slate-100 dark:bg-[#1B263B] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#24324A]'
          }`}
        >
          كافة المناسيب
        </button>
        {levels.map((lvl) => (
          <button
            key={lvl.id}
            type="button"
            onClick={() => onChangeLevel(lvl.id)}
            title={lvl.name}
            className={`shrink-0 px-2 py-1 rounded-md text-[10px] font-mono tabular-nums font-medium whitespace-nowrap cursor-pointer transition-colors ${
              activeLevel === lvl.id
                ? 'bg-[#B48A3E] text-white dark:bg-[#C9A24D] dark:text-[#0B1220]'
                : 'bg-slate-100 dark:bg-[#1B263B] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#24324A]'
            }`}
          >
            {lvl.elevation >= 0 ? `+${lvl.elevation.toFixed(1)}m` : `${lvl.elevation.toFixed(1)}m`}
          </button>
        ))}
      </div>

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {Object.entries(categoryLabels).map(([catKey, info]) => {
          const items = groupedByCategory[catKey] || [];
          if (items.length === 0) return null;

          const isExpanded = !!expandedCategories[catKey];
          const isCategoryVisible = activeCategoryToggles[catKey as BimCategory] !== false;

          return (
            <div key={catKey} className="rounded-lg border border-slate-200 dark:border-[#223049] overflow-hidden bg-white dark:bg-[#0E1729]">
              <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50/80 dark:bg-[#141E33] hover:bg-slate-100 dark:hover:bg-[#1B263B] transition-colors">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedCategories((prev) => ({ ...prev, [catKey]: !prev[catKey] }))
                  }
                  className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-semibold flex-1 text-right min-w-0 cursor-pointer"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate">{info.ar}</span>
                  <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                    ({items.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleCategory(catKey as BimCategory)}
                  className="p-1 rounded text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                  title={isCategoryVisible ? 'إخفاء هذه الطبقة' : 'إظهار هذه الطبقة'}
                >
                  {isCategoryVisible ? (
                    <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                  )}
                </button>
              </div>

              {isExpanded && (
                <div className="py-1 px-1 space-y-0.5 border-t border-slate-200 dark:border-[#223049] bg-white dark:bg-[#0E1729]">
                  {items.map((el) => {
                    const isSelected = selectedElementId === el.id;
                    return (
                      <button
                        key={el.id}
                        type="button"
                        onClick={() => onSelectElement(el)}
                        className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md cursor-pointer transition-colors text-right ${
                          isSelected
                            ? 'bg-[#0B1220] text-white dark:bg-[#1B263B] dark:text-[#C9A24D] font-bold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162033]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate min-w-0">
                          {renderStatusIcon(el.status)}
                          <Box className={`w-3 h-3 shrink-0 ${isSelected ? 'text-[#C9A24D]' : 'text-slate-400'}`} />
                          <span className="truncate text-[11px]">{el.name}</span>
                        </div>
                        <span
                          className={`font-mono tabular-nums text-[9px] shrink-0 mr-1 ${
                            isSelected ? 'text-slate-300 dark:text-slate-300' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {el.gridRef}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
