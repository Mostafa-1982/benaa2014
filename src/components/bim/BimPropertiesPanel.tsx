import React, { useState, useEffect, useMemo } from 'react';
import { BimElement } from './types';
import {
  computeBimElementQuantityAndUnit,
  getDefaultRatesForBimElement,
  computeBimElementCostImpact,
  isBimElementBoqEligible,
  BimCostImpact,
} from '../../lib/integrationStore';
import {
  FileText,
  Sliders,
  CheckCircle2,
  Box,
  Layers,
  Ruler,
  Maximize2,
  EyeOff,
  Building,
  ShieldCheck,
  Tag,
  DollarSign,
  Link2,
  Save,
  AlertTriangle,
  X,
} from 'lucide-react';
import { Button } from '../ui/Button';

interface BimPropertiesPanelProps {
  element: BimElement | null;
  projectId?: string;
  onClose: () => void;
  onIsolateElement: (id: string) => void;
  onHideElement: (id: string) => void;
  onFrameElement: (element: BimElement) => void;
  onUpdateElement?: (updated: BimElement, impact: BimCostImpact) => void;
  onSyncElementToBoq?: (element: BimElement) => void;
  onApproveElement?: (element: BimElement) => void;
}

export const BimPropertiesPanel: React.FC<BimPropertiesPanelProps> = ({
  element,
  onClose,
  onIsolateElement,
  onHideElement,
  onFrameElement,
  onUpdateElement,
  onSyncElementToBoq,
  onApproveElement,
}) => {
  const [editLength, setEditLength] = useState<string>('');
  const [editWidth, setEditWidth] = useState<string>('');
  const [editHeight, setEditHeight] = useState<string>('');
  const [editConcreteGrade, setEditConcreteGrade] = useState<string>('');
  const [editUnitRate, setEditUnitRate] = useState<string>('');

  useEffect(() => {
    if (!element) return;
    setEditLength(String(element.dimensions.length));
    setEditWidth(String(element.dimensions.width));
    setEditHeight(String(element.dimensions.height));
    setEditConcreteGrade(element.concreteGrade || '');
    const defaultRate = getDefaultRatesForBimElement(element).totalUnitRate;
    setEditUnitRate(String(element.unitRate ?? defaultRate));
  }, [element]);

  const draftElement = useMemo<BimElement | null>(() => {
    if (!element) return null;
    const l = Math.max(0.05, parseFloat(editLength) || element.dimensions.length);
    const w = Math.max(0.05, parseFloat(editWidth) || element.dimensions.width);
    const h = Math.max(0.05, parseFloat(editHeight) || element.dimensions.height);
    const grossWallArea =
      element.category === 'wall' || element.category === 'glass'
        ? Number((Math.max(l, w) * h).toFixed(3))
        : undefined;
    const deductedM2 =
      element.category === 'wall' || element.category === 'glass'
        ? Math.min((grossWallArea || 0) * 0.85, element.deductedOpeningAreaM2 || 0)
        : 0;
    const nextArea =
      grossWallArea !== undefined
        ? Number(Math.max(0.1, grossWallArea - deductedM2).toFixed(3))
        : element.category === 'slab'
        ? Number((l * w).toFixed(3))
        : element.surfaceArea;
    const nextVolume =
      element.category === 'mep_plumbing'
        ? Math.PI * 0.055 * 0.055 * h
        : grossWallArea !== undefined && deductedM2 > 0 && nextArea !== undefined
        ? Number((nextArea * Math.min(l, w)).toFixed(4))
        : Number((l * w * h).toFixed(4));
    const parsedRate = parseFloat(editUnitRate);
    const nextRate = Number.isFinite(parsedRate) && parsedRate >= 0 ? parsedRate : element.unitRate;

    const nextEl: BimElement = {
      ...element,
      dimensions: {
        ...element.dimensions,
        length: Number(l.toFixed(3)),
        width: Number(w.toFixed(3)),
        height: Number(h.toFixed(3)),
      },
      volume: nextVolume,
      surfaceArea: nextArea,
      grossSurfaceArea: grossWallArea ?? element.grossSurfaceArea,
      concreteGrade: editConcreteGrade.trim() || element.concreteGrade,
      unitRate: nextRate,
    };
    const { quantity } = computeBimElementQuantityAndUnit(nextEl);
    const effectiveRate = getDefaultRatesForBimElement(nextEl).totalUnitRate;
    nextEl.estimatedCost = Number((quantity * effectiveRate).toFixed(2));
    return nextEl;
  }, [element, editLength, editWidth, editHeight, editConcreteGrade, editUnitRate]);

  const costImpact = useMemo<BimCostImpact | null>(() => {
    if (!element || !draftElement) return null;
    return computeBimElementCostImpact(element, draftElement);
  }, [element, draftElement]);

  if (!element) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-white dark:bg-[#111A2E] border-s border-slate-200 dark:border-[#223049] text-slate-500 dark:text-slate-400 text-xs">
        <Box className="w-10 h-10 mb-3 text-slate-300 dark:text-slate-600 stroke-1" />
        <p className="font-semibold text-slate-700 dark:text-slate-200">لم يتم تحديد عنصر هندسي</p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-[210px] leading-relaxed">
          انقر فوق أي عمود، جسر، بلاطة، أو قاعدة داخل النموذج ثلاثي الأبعاد لعرض بطاقة مواصفاته وتعديل أبعاده وحصر تكلفته.
        </p>
      </div>
    );
  }

  const lengthMm = Math.round(element.dimensions.length * 1000);
  const widthMm = Math.round(element.dimensions.width * 1000);
  const heightMm = Math.round(element.dimensions.height * 1000);
  const qtyInfo = computeBimElementQuantityAndUnit(element);
  const rateInfo = getDefaultRatesForBimElement(element);

  const hasChanges = Boolean(
    costImpact &&
      (Math.abs(costImpact.deltaQty) > 0.0001 ||
        Math.abs(costImpact.deltaCost) > 0.01 ||
        (editConcreteGrade.trim() && editConcreteGrade.trim() !== (element.concreteGrade || '')))
  );

  const isUnconfirmedForFinalBoq = !isBimElementBoqEligible(element);
  const provenanceLabel =
    element.provenance === 'engineer_approved'
      ? 'اعتماد مهندس المشروع'
      : element.provenance === 'source_geometry'
      ? 'هندسة المصدر الأصلي'
      : element.provenance === 'cv_raster_detected'
      ? 'مرصود بصرياً (CV)'
      : element.provenance === 'calibrated_envelope'
      ? 'غلاف معاير (مرجعي)'
      : 'مستنتج بارامترياً';

  const inputClass =
    'w-full bg-slate-50 dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-md px-2 py-1 font-mono tabular-nums text-slate-900 dark:text-slate-100 text-[11px] focus:outline-none focus:border-[#B48A3E] dark:focus:border-[#C9A24D]';

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#111A2E] border-s border-slate-200 dark:border-[#223049] text-slate-800 dark:text-slate-200 select-none text-xs">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-[#223049] flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#141E33]">
        <div className="flex items-center gap-2 truncate min-w-0">
          <Tag className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
          <div className="truncate min-w-0">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs truncate">{element.name}</h3>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">{element.id}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#1B263B] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Actions Bar */}
      <div className="grid grid-cols-3 gap-1.5 p-2 bg-slate-50/40 dark:bg-[#0E1729] border-b border-slate-200 dark:border-[#223049] text-[10px]">
        <button
          type="button"
          onClick={() => onIsolateElement(element.id)}
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-slate-100 dark:bg-[#1B263B] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#2B3B58] hover:bg-slate-200 dark:hover:bg-[#24324A] font-semibold whitespace-nowrap cursor-pointer transition-colors"
          title="عزل العنصر وإخفاء باقي المبنى"
        >
          <Layers className="w-3 h-3" />
          <span>عزل (Isolate)</span>
        </button>

        <button
          type="button"
          onClick={() => onFrameElement(element)}
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-slate-100 dark:bg-[#1B263B] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#2B3B58] hover:bg-slate-200 dark:hover:bg-[#24324A] font-semibold whitespace-nowrap cursor-pointer transition-colors"
          title="تقريب الكاميرا"
        >
          <Maximize2 className="w-3 h-3" />
          <span>تقريب (Fit)</span>
        </button>

        <button
          type="button"
          onClick={() => onHideElement(element.id)}
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-semibold whitespace-nowrap cursor-pointer transition-colors"
          title="إخفاء العنصر مؤقتاً"
        >
          <EyeOff className="w-3 h-3" />
          <span>إخفاء</span>
        </button>
      </div>

      {/* Property Groups List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-[#223049]">
        {/* 1. Identity & Classification */}
        <div className="p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold text-[11px]">
            <Building className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>بيانات التعريف والتصنيف (Identity Data)</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">كود العنصر</span>
              <strong className="font-mono text-slate-900 dark:text-slate-100">{element.id}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">التخصص</span>
              <span className="capitalize text-slate-800 dark:text-slate-200 font-medium">{element.discipline}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">الفئة الإنشائية</span>
              <span className="text-slate-800 dark:text-slate-200 font-medium">{element.category}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">مصدر الاستخراج</span>
              <span className="font-mono text-sky-700 dark:text-sky-300 uppercase text-[10px] font-semibold">
                {element.sourceType || 'cad'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">أصل البيانات (Provenance)</span>
              <span className="text-slate-900 dark:text-slate-100 font-semibold">{provenanceLabel}</span>
            </div>
            {element.engineerApprovedAt && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">تاريخ اعتماد المهندس</span>
                <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold">
                  {element.engineerApprovedAt.slice(0, 10)}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">المحور الإنشائي</span>
              <strong className="font-mono text-amber-700 dark:text-amber-300">{element.gridRef}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">الطابق / المنسوب</span>
              <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {element.levelElevation >= 0
                  ? `+${element.levelElevation.toFixed(2)}m`
                  : `${element.levelElevation.toFixed(2)}m`}
              </strong>
            </div>
          </div>

          {isUnconfirmedForFinalBoq && (
            <div className="mt-2.5 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-[10px] space-y-2">
              <div className="flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span className="leading-relaxed">
                  غير مؤكد للاعتماد النهائي في BOQ — يتطلب اعتماد المهندس للعنصر بشكل مستقل قبل الترحيل الرسمي.
                </span>
              </div>
              {onApproveElement && (
                <Button
                  variant="emerald"
                  size="sm"
                  className="w-full text-[11px]"
                  onClick={() => onApproveElement(element)}
                  icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                >
                  اعتماد المهندس للعنصر وفتح BOQ
                </Button>
              )}
            </div>
          )}
        </div>

        {/* 2. 5D Parametric Dimension & Rate Editor */}
        {onUpdateElement && draftElement && costImpact && (
          <div className="p-3.5 space-y-2.5 bg-slate-50/40 dark:bg-[#0E1729]/60">
            <div className="flex items-center justify-between text-slate-900 dark:text-white font-bold text-[11px]">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
                <span>تعديل بارامتري + الأثر المالي 5D</span>
              </span>
              <span className="font-mono text-[10px] font-bold text-[#9C742E] dark:text-[#C9A24D]">
                BOQ Live
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-0.5">الطول (م)</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={editLength}
                  onChange={(e) => setEditLength(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-0.5">العرض (م)</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={editWidth}
                  onChange={(e) => setEditWidth(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-0.5">الارتفاع (م)</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={editHeight}
                  onChange={(e) => setEditHeight(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-0.5">
                  سعر الوحدة (د.إ/{qtyInfo.unit})
                </label>
                <input
                  type="number"
                  step="5"
                  min="0"
                  value={editUnitRate}
                  onChange={(e) => setEditUnitRate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-0.5">رتبة الخرسانة</label>
                <input
                  type="text"
                  value={editConcreteGrade}
                  onChange={(e) => setEditConcreteGrade(e.target.value)}
                  placeholder="C40/50 MPa"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Live Cost & Quantity Delta Preview */}
            <div className="rounded-lg bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#223049] p-2.5 space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">الكمية المحسوبة:</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {costImpact.nextQty} {costImpact.unit}
                  {Math.abs(costImpact.deltaQty) > 0.0001 && (
                    <span
                      className={`mr-1 ${
                        costImpact.deltaQty > 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      ({costImpact.deltaQty > 0 ? `+${costImpact.deltaQty}` : costImpact.deltaQty})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">التكلفة المقدرة 5D:</span>
                <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  {costImpact.nextCost.toLocaleString()} د.إ
                  {Math.abs(costImpact.deltaCost) > 0.01 && (
                    <span
                      className={`mr-1 ${
                        costImpact.deltaCost > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      (
                      {costImpact.deltaCost > 0
                        ? `+${costImpact.deltaCost.toLocaleString()}`
                        : costImpact.deltaCost.toLocaleString()}
                      )
                    </span>
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant={hasChanges ? 'gold' : 'primary'}
                size="sm"
                className="flex-1 text-[11px]"
                onClick={() => onUpdateElement(draftElement, costImpact)}
                icon={<Save className="w-3.5 h-3.5" />}
              >
                {isUnconfirmedForFinalBoq ? 'حفظ تعديل الأبعاد محلياً' : 'تطبيق التعديل ومزامنة BOQ'}
              </Button>
              {onSyncElementToBoq && (
                <button
                  type="button"
                  onClick={() => onSyncElementToBoq(element)}
                  disabled={isUnconfirmedForFinalBoq}
                  title={
                    isUnconfirmedForFinalBoq
                      ? 'الترحيل الرسمي إلى BOQ مقفل حتى اعتماد المهندس للعنصر'
                      : 'ترحيل العنصر مباشرة إلى جدول حصر الكميات'
                  }
                  className={`h-8 px-2.5 rounded-lg border transition-colors ${
                    isUnconfirmedForFinalBoq
                      ? 'bg-slate-100 dark:bg-[#0E1729] text-slate-400 dark:text-slate-600 border-slate-200 dark:border-[#223049] cursor-not-allowed opacity-60'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60 cursor-pointer'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 3. Geometric Dimensions & Coordinates */}
        <div className="p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold text-[11px]">
            <Ruler className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>الأبعاد الحقيقية والإحداثيات (Geometry)</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">الأبعاد بالملم</span>
              <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                {lengthMm} × {widthMm} × {heightMm} mm
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">الأبعاد بالمتر</span>
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {element.dimensions.length}m × {element.dimensions.width}m × {element.dimensions.height}m
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">الإحداثيات</span>
              <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300 text-[10px]">
                X:{element.position.x.toFixed(2)} Y:{element.position.y.toFixed(2)} Z:{element.position.z.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">الحجم الخرساني</span>
              <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-bold">
                {element.volume.toFixed(3)} m³
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">كمية الحصر والوحدة</span>
              <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                {qtyInfo.quantity} {qtyInfo.unit}
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">سعر الوحدة</span>
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {rateInfo.totalUnitRate.toLocaleString()} د.إ/{qtyInfo.unit}
              </span>
            </div>
            {element.grossSurfaceArea !== undefined &&
              element.deductedOpeningAreaM2 !== undefined &&
              element.deductedOpeningAreaM2 > 0 && (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">المساحة الإجمالية قبل الخصم</span>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {element.grossSurfaceArea.toFixed(2)} m²
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">خصم الفتحات (أبواب/نوافذ)</span>
                    <span className="font-mono tabular-nums text-amber-700 dark:text-amber-300 font-semibold">
                      -{element.deductedOpeningAreaM2.toFixed(2)} m²
                    </span>
                  </div>
                </>
              )}
            {element.surfaceArea && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">مساحة السطح الصافية</span>
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {element.surfaceArea.toFixed(2)} m²
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-[#223049]">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1 font-semibold">
                <DollarSign className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> تكلفة العنصر
              </span>
              <strong
                className={`font-mono tabular-nums ${
                  isUnconfirmedForFinalBoq
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {(
                  element.estimatedCost ?? Number((qtyInfo.quantity * rateInfo.totalUnitRate).toFixed(2))
                ).toLocaleString()}{' '}
                د.إ {isUnconfirmedForFinalBoq ? '(مبدئي)' : ''}
              </strong>
            </div>
          </div>
        </div>

        {/* 4. Structural & Materials Specifications */}
        <div className="p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>المواصفات الفنية والمواد (Structural Specs)</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[10px]">المادة المعتمدة:</span>
              <span className="text-slate-800 dark:text-slate-200 font-medium">{element.material}</span>
            </div>
            {element.concreteGrade && (
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">رتبة الخرسانة:</span>
                <span className="font-mono font-bold text-[10px] text-emerald-700 dark:text-emerald-400">
                  {element.concreteGrade}
                </span>
              </div>
            )}
            {element.rebarSpec && (
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px]">
                  تسليح العنصر (Rebar Schedule):
                </span>
                <span className="text-amber-800 dark:text-amber-300 font-mono text-[10px] block mt-0.5 bg-slate-50 dark:bg-[#0E1729] p-2 rounded-md border border-slate-200 dark:border-[#223049]">
                  {element.rebarSpec}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 5. Engineering Reference & Quality Compliance */}
        <div className="p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold text-[11px]">
            <FileText className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>المرجع الإنشائي والمطابقة (Compliance)</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[10px]">اللوحة الهندسية المرجعية:</span>
              <span className="text-slate-700 dark:text-slate-300 text-[10px]">{element.drawingRef}</span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[10px]">كود التصميم المعتمد:</span>
              <span className="text-slate-700 dark:text-slate-300 text-[10px]">{element.complianceCode}</span>
            </div>
            <div className="flex justify-between items-center pt-1.5 border-t border-slate-200 dark:border-[#223049]">
              <span className="text-slate-500 dark:text-slate-400">حالة المطابقة</span>
              <span
                className={`inline-flex items-center gap-1 font-bold text-[10px] px-2 py-0.5 rounded border whitespace-nowrap ${
                  element.status === 'verified'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/60'
                    : element.status === 'estimated'
                    ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60'
                    : element.status === 'missing_data'
                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                    : element.status === 'needs_review'
                    ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60'
                    : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800/60'
                }`}
              >
                {element.status === 'verified' && <CheckCircle2 className="w-3 h-3" />}
                {element.status === 'verified' && <span>Verified (محقق)</span>}
                {element.status === 'estimated' && <span>Estimated (مقدر هندسياً)</span>}
                {element.status === 'missing_data' && <span>Missing Data (بيانات ناقصة)</span>}
                {element.status === 'needs_review' && <span>Needs Review (مراجعة)</span>}
                {element.status === 'mismatch' && <span>Mismatch (تعارض)</span>}
              </span>
            </div>
          </div>
        </div>

        {/* 6. Custom Properties */}
        {element.properties && Object.keys(element.properties).length > 0 && (
          <div className="p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold text-[11px]">
              <Sliders className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
              <span>المواصفات الإضافية (Parameters)</span>
            </div>
            <div className="space-y-1 text-[11px]">
              {Object.entries(element.properties).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">{k}</span>
                  <span className="text-slate-800 dark:text-slate-200 font-medium">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
