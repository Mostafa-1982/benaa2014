import React, { useState } from 'react';
import {
  DrawingSheet,
  TakeoffMeasurement,
} from '../../types/takeoff';
import { TAKEOFF_CATEGORIES } from '../../data/takeoffSampleData';
import {
  Layers,
  ChevronRight,
  ChevronDown,
  Search,
  Plus,
  Trash2,
  FileText,
  Building,
  Zap,
  Droplets,
  HardHat,
} from 'lucide-react';

interface TakeoffLeftSidebarProps {
  sheets: DrawingSheet[];
  activeSheetId: string;
  onSelectSheet: (id: string) => void;
  measurements: TakeoffMeasurement[];
  selectedMeasurementId: string | null;
  onSelectMeasurement: (id: string | null) => void;
  onDeleteMeasurement: (id: string) => void;
  onUploadDrawing: () => void;
}

export const TakeoffLeftSidebar: React.FC<TakeoffLeftSidebarProps> = ({
  sheets,
  activeSheetId,
  onSelectSheet,
  measurements,
  selectedMeasurementId,
  onSelectMeasurement,
  onDeleteMeasurement,
  onUploadDrawing,
}) => {
  const [activeTab, setActiveTab] = useState<'pages' | 'takeoffs'>('pages');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDisciplines, setExpandedDisciplines] = useState<Record<string, boolean>>({
    architectural: true,
    structural: true,
    electrical: true,
    mechanical: true,
  });

  const toggleDiscipline = (disc: string) => {
    setExpandedDisciplines((prev) => ({ ...prev, [disc]: !prev[disc] }));
  };

  const disciplines = [
    { id: 'architectural', labelAr: 'المخططات المعمارية', icon: Building, color: 'text-sky-600 dark:text-sky-400' },
    { id: 'structural', labelAr: 'المخططات الإنشائية', icon: HardHat, color: 'text-[#B48A3E] dark:text-[#C9A24D]' },
    { id: 'electrical', labelAr: 'المخططات الكهربائية', icon: Zap, color: 'text-amber-600 dark:text-amber-400' },
    { id: 'mechanical', labelAr: 'المخططات الصحية والميكانيكية', icon: Droplets, color: 'text-teal-600 dark:text-teal-400' },
  ];

  const categoriesWithMeasurements = Object.values(TAKEOFF_CATEGORIES)
    .map((cat) => {
      const items = measurements.filter(
        (m) =>
          m.category === cat.id &&
          (searchQuery === '' || m.name.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      const totalQty = items.reduce((acc, m) => acc + (m.isDeduction ? -m.quantity : m.quantity), 0);
      const totalCost = items.reduce((acc, m) => acc + (m.isDeduction ? -m.totalCost : m.totalCost), 0);
      return {
        category: cat,
        items,
        totalQty: Number(totalQty.toFixed(2)),
        totalCost: Number(totalCost.toFixed(2)),
      };
    })
    .filter((c) => c.items.length > 0 || !searchQuery);

  return (
    <div className="w-76 xl:w-80 h-full bg-white dark:bg-[#111A2E] border-e border-slate-200 dark:border-[#223049] flex flex-col select-none text-slate-800 dark:text-slate-200 shrink-0">
      {/* Top Sidebar Tabs */}
      <div className="flex items-center p-1.5 border-b border-slate-200 dark:border-[#223049] bg-slate-50 dark:bg-[#0E1729] gap-1">
        <button
          onClick={() => setActiveTab('pages')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'pages'
              ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white border border-slate-200 dark:border-[#2B3B58] shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>المخططات واللوحات</span>
        </button>
        <button
          onClick={() => setActiveTab('takeoffs')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'takeoffs'
              ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white border border-slate-200 dark:border-[#2B3B58] shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>بنود الحصر ({measurements.length})</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="p-2.5 border-b border-slate-200 dark:border-[#223049]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeTab === 'pages' ? 'بحث عن لوحة أو طابق...' : 'بحث عن بند حصر...'}
            className="w-full h-8 bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg ps-8 pe-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#B48A3E] font-medium transition-colors"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 custom-scrollbar">
        {activeTab === 'pages' && (
          <div className="space-y-2">
            {disciplines.map((disc) => {
              const discSheets = sheets.filter(
                (s) =>
                  s.discipline === disc.id &&
                  (searchQuery === '' ||
                    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    s.floor.toLowerCase().includes(searchQuery.toLowerCase()))
              );

              if (discSheets.length === 0 && searchQuery !== '') return null;

              const isExpanded = expandedDisciplines[disc.id] !== false;
              const Icon = disc.icon;

              return (
                <div
                  key={disc.id}
                  className="rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] overflow-hidden"
                >
                  <button
                    onClick={() => toggleDiscipline(disc.id)}
                    className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold hover:bg-slate-100 dark:hover:bg-[#162033] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${disc.color}`} />
                      <span className="text-slate-800 dark:text-slate-200">{disc.labelAr}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        ({discSheets.length})
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="p-1.5 space-y-1 border-t border-slate-200 dark:border-[#223049] bg-white dark:bg-[#111A2E]">
                      {discSheets.map((s) => {
                        const isActive = s.id === activeSheetId;
                        const sheetMeasCount = measurements.filter((m) => m.sheetId === s.id).length;

                        return (
                          <button
                            key={s.id}
                            onClick={() => onSelectSheet(s.id)}
                            className={`w-full text-start p-2 rounded-lg text-xs transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                              isActive
                                ? 'bg-amber-50 dark:bg-[#1B263B] text-slate-900 dark:text-white border border-[#B48A3E]/60 dark:border-[#C9A24D]/60'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#162033]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold flex items-center gap-1.5 truncate">
                                <span className="font-mono text-[#9C742E] dark:text-[#C9A24D] font-bold">
                                  {s.sheetNumber || 'DWG'}
                                </span>
                                <span className="truncate">{s.title}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                                <span>{s.floor}</span>
                                <span>·</span>
                                <span className="font-mono tabular-nums text-[10px]">
                                  {s.scale.presetRatio || '1:100'}
                                </span>
                              </div>
                            </div>

                            {sheetMeasCount > 0 && (
                              <span className="text-[11px] font-mono tabular-nums font-bold text-[#9C742E] dark:text-[#C9A24D] shrink-0">
                                {sheetMeasCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={onUploadDrawing}
              className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 dark:border-[#2B3B58] hover:border-[#B48A3E] text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center justify-center gap-2 font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#B48A3E]" />
              <span>تحميل مخطط هندسي جديد</span>
            </button>
          </div>
        )}

        {activeTab === 'takeoffs' && (
          <div className="space-y-2.5">
            {categoriesWithMeasurements.map(({ category, items, totalQty, totalCost }) => {
              if (items.length === 0) return null;

              return (
                <div
                  key={category.id}
                  className="rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] overflow-hidden"
                >
                  <div className="p-2.5 bg-white dark:bg-[#141E33] border-b border-slate-200 dark:border-[#223049] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {category.nameAr}
                      </span>
                    </div>

                    <div className="text-end font-mono tabular-nums shrink-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {totalQty}{' '}
                        <span className="text-[10px] font-normal text-slate-500">
                          {category.defaultUnit === 'm2' ? 'م²' : category.defaultUnit === 'm3' ? 'م³' : 'م.ط'}
                        </span>
                      </div>
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                        {totalCost.toLocaleString()} د.إ
                      </div>
                    </div>
                  </div>

                  <div className="p-1.5 space-y-1">
                    {items.map((m) => {
                      const isSelected = m.id === selectedMeasurementId;
                      return (
                        <div
                          key={m.id}
                          onClick={() => onSelectMeasurement(m.id)}
                          className={`p-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            isSelected
                              ? 'bg-amber-50 dark:bg-[#1B263B] text-slate-900 dark:text-white border border-[#B48A3E]/60 dark:border-[#C9A24D]/60'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#162033]'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold truncate">{m.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                              {m.quantity} {m.unit} · {m.totalCost.toLocaleString()} د.إ
                            </div>
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteMeasurement(m.id);
                            }}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
                            title="حذف القياس"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
