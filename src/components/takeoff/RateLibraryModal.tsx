import React, { useState, useEffect } from 'react';
import { RateLibraryItem, TakeoffCategory } from '../../types/takeoff';
import { TAKEOFF_CATEGORIES, DEFAULT_RATE_LIBRARY } from '../../data/takeoffSampleData';
import {
  clampNonNegativeRate,
  createCustomRateLibraryItem,
  updateRateLibraryItemField,
} from '../../lib/rateLibraryHelpers';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  RefreshCw,
  Search,
  Check,
  X,
} from 'lucide-react';
import { Button, Input, Select } from '../ui';

interface RateLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  rates: RateLibraryItem[];
  onUpdateRates: (rates: RateLibraryItem[]) => void;
}

export const RateLibraryModal: React.FC<RateLibraryModalProps> = ({
  isOpen,
  onClose,
  rates,
  onUpdateRates,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [newCode, setNewCode] = useState('');
  const [newCategory, setNewCategory] = useState<TakeoffCategory>('concrete');
  const [newDescAr, setNewDescAr] = useState('');
  const [newDescEn, setNewDescEn] = useState('');
  const [newUnit, setNewUnit] = useState('m3');
  const [newMatRate, setNewMatRate] = useState<number>(280);
  const [newLabRate, setNewLabRate] = useState<number>(60);
  const [newEqRate, setNewEqRate] = useState<number>(20);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDescAr.trim()) return;

    const newItem = createCustomRateLibraryItem({
      category: newCategory,
      code: newCode,
      descriptionAr: newDescAr,
      descriptionEn: newDescEn,
      unit: newUnit,
      materialRate: newMatRate,
      laborRate: newLabRate,
      equipmentRate: newEqRate,
      existingCount: rates.length,
    });

    onUpdateRates([newItem, ...rates]);
    setIsAddingNew(false);
    setNewDescAr('');
    setNewDescEn('');
    setNewCode('');
    setNewMatRate(280);
    setNewLabRate(60);
    setNewEqRate(20);
  };

  const handleDelete = (id: string) => {
    onUpdateRates(rates.filter((r) => r.id !== id));
  };

  const handleResetToDefault = () => {
    onUpdateRates(DEFAULT_RATE_LIBRARY);
    setConfirmReset(false);
  };

  const handleRateChange = (id: string, field: 'materialRate' | 'laborRate' | 'equipmentRate', value: number) => {
    onUpdateRates(
      rates.map((r) => (r.id === id ? updateRateLibraryItemField(r, field, value) : r))
    );
  };

  const filteredRates = rates.filter((r) => {
    const matchesSearch =
      searchQuery === '' ||
      r.descriptionAr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || r.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="مكتبة تكاليف المواد والمصنعيات"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl h-[85vh] rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50/80 dark:bg-[#141E33] border-b border-slate-200 dark:border-[#223049] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-[#1B263B] border border-amber-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  مكتبة تكاليف المواد والمصنعيات
                </h2>
                <span className="text-xs font-mono tabular-nums text-[#9C742E] dark:text-[#C9A24D] font-semibold">
                  · {rates.length} بند مسعر (د.إ)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                قاعدة بيانات أسعار قابلة للتعديل والربط الفوري بحصر المخططات
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {confirmReset ? (
              <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700/60 px-2.5 py-1 rounded-lg">
                <span className="text-xs text-amber-800 dark:text-amber-200 font-semibold">استعادة الافتراضي؟</span>
                <Button size="xs" variant="gold" onClick={handleResetToDefault}>
                  تأكيد
                </Button>
                <Button size="xs" variant="ghost" onClick={() => setConfirmReset(false)}>
                  إلغاء
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                icon={<RefreshCw className="w-3.5 h-3.5 text-[#B48A3E]" />}
                onClick={() => setConfirmReset(true)}
                title="استعادة الأسعار القياسية لكود الشارقة والإمارات"
              >
                استعادة الافتراضي
              </Button>
            )}

            <Button
              variant="gold"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsAddingNew(!isAddingNew)}
            >
              إضافة بند تسعير
            </Button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="px-6 py-3 bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 max-w-md">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالكود أو بيان المادة أو المصنعية..."
              startIcon={<Search className="w-3.5 h-3.5" />}
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label className="text-slate-500 dark:text-slate-400 font-semibold">التصنيف:</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg px-3 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#B48A3E] cursor-pointer"
            >
              <option value="all">جميع التصنيفات</option>
              {Object.values(TAKEOFF_CATEGORIES).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nameAr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Add New Rate Drawer */}
        {isAddingNew && (
          <form
            onSubmit={handleAddNew}
            className="p-4 bg-slate-50 dark:bg-[#0E1729] border-b border-slate-200 dark:border-[#223049] grid grid-cols-1 md:grid-cols-4 gap-3 text-xs"
          >
            <Input
              label="كود البند:"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="CON-99"
              className="font-mono"
            />

            <Select
              label="التصنيف الإنشائي:"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as TakeoffCategory)}
            >
              {Object.values(TAKEOFF_CATEGORIES).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameAr}
                </option>
              ))}
            </Select>

            <Input
              label="بيان البند والمواصفات:"
              required
              containerClassName="md:col-span-2"
              value={newDescAr}
              onChange={(e) => setNewDescAr(e.target.value)}
              placeholder="خرسانة مسلحة C40..."
            />

            <Select label="الوحدة:" value={newUnit} onChange={(e) => setNewUnit(e.target.value)}>
              <option value="m3">م³ (متر مكعب)</option>
              <option value="m2">م² (متر مربع)</option>
              <option value="m">م.ط (متر طولي)</option>
              <option value="units">عدد (وحدة)</option>
              <option value="ton">طن (حديد)</option>
            </Select>

            <Input
              label="توريد المواد (د.إ):"
              type="number"
              min="0"
              step="0.01"
              value={newMatRate}
              onChange={(e) => setNewMatRate(Math.max(0, parseFloat(e.target.value) || 0))}
              className="font-mono"
            />

            <Input
              label="المصنعيات (د.إ):"
              type="number"
              min="0"
              step="0.01"
              value={newLabRate}
              onChange={(e) => setNewLabRate(Math.max(0, parseFloat(e.target.value) || 0))}
              className="font-mono"
            />

            <Input
              label="المعدات (د.إ):"
              type="number"
              min="0"
              step="0.01"
              value={newEqRate}
              onChange={(e) => setNewEqRate(Math.max(0, parseFloat(e.target.value) || 0))}
              className="font-mono"
            />

            <div className="md:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                سعر الوحدة الإجمالي:{' '}
                <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                  {(
                    clampNonNegativeRate(newMatRate) +
                    clampNonNegativeRate(newLabRate) +
                    clampNonNegativeRate(newEqRate)
                  ).toLocaleString()}{' '}
                  د.إ
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button type="submit" variant="emerald" size="md" icon={<Check className="w-4 h-4" />}>
                  حفظ البند
                </Button>
                <Button type="button" variant="outline" size="md" onClick={() => setIsAddingNew(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Rates Table */}
        <div className="flex-1 overflow-auto custom-scrollbar select-text">
          <table className="w-full text-start text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-[#0E1729] text-slate-500 dark:text-slate-400 sticky top-0 z-10 border-b border-slate-200 dark:border-[#223049] font-semibold">
              <tr>
                <th className="p-3 w-20 text-center">الكود</th>
                <th className="p-3 w-36 text-start">التصنيف</th>
                <th className="p-3 text-start">بيان الأعمال والمواصفات</th>
                <th className="p-3 w-16 text-center">الوحدة</th>
                <th className="p-3 w-28 text-center">توريد المواد</th>
                <th className="p-3 w-28 text-center">المصنعية والعمالة</th>
                <th className="p-3 w-28 text-center">المعدات</th>
                <th className="p-3 w-32 text-center">سعر الوحدة الإجمالي</th>
                <th className="p-3 w-12 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B44]">
              {filteredRates.map((r) => {
                const cat = TAKEOFF_CATEGORIES[r.category];
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-[#162033]/70 transition-colors">
                    <td className="p-3 text-center font-mono tabular-nums font-bold text-[#9C742E] dark:text-[#C9A24D]">
                      {r.code}
                    </td>
                    <td className="p-3">
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold text-white"
                        style={{ backgroundColor: cat?.color || '#0284c7' }}
                      >
                        {cat?.nameAr || r.category}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                      {r.descriptionAr}
                    </td>
                    <td className="p-3 text-center font-semibold text-slate-600 dark:text-slate-300 font-mono">
                      {r.unit}
                    </td>

                    <td className="p-3 text-center font-mono tabular-nums">
                      <input
                        type="number"
                        value={r.materialRate}
                        onChange={(e) =>
                          handleRateChange(r.id, 'materialRate', parseFloat(e.target.value) || 0)
                        }
                        className="w-20 h-7 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md p-1 text-center font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E]"
                      />
                    </td>

                    <td className="p-3 text-center font-mono tabular-nums">
                      <input
                        type="number"
                        value={r.laborRate}
                        onChange={(e) =>
                          handleRateChange(r.id, 'laborRate', parseFloat(e.target.value) || 0)
                        }
                        className="w-20 h-7 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md p-1 text-center font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E]"
                      />
                    </td>

                    <td className="p-3 text-center font-mono tabular-nums">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={r.equipmentRate || 0}
                        onChange={(e) =>
                          handleRateChange(r.id, 'equipmentRate', Math.max(0, parseFloat(e.target.value) || 0))
                        }
                        className="w-20 h-7 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md p-1 text-center font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#B48A3E]"
                      />
                    </td>

                    <td className="p-3 text-center font-mono tabular-nums font-black text-emerald-700 dark:text-emerald-400 text-sm">
                      {r.totalUnitRate.toLocaleString()} د.إ
                    </td>

                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
                        title="حذف البند"
                        aria-label={`حذف البند ${r.code}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
