import React, { useState, useEffect } from 'react';
import { PdfScaleCalibration } from './types';
import { SCALE_PRESETS, DEFAULT_POINTS_PER_METER } from './pdfMeasurementMath';
import { Scale, Check, AlertCircle } from 'lucide-react';
import { Modal, Button, Input } from '../ui';

interface PdfScaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  calibration: PdfScaleCalibration;
  currentPage?: number;
  numPages?: number;
  onApplyCalibration: (newCalibration: PdfScaleCalibration, applyToAllPages: boolean) => void;
}

export const PdfScaleModal: React.FC<PdfScaleModalProps> = ({
  isOpen,
  onClose,
  calibration,
  currentPage = 1,
  numPages = 1,
  onApplyCalibration,
}) => {
  const [selectedRatio, setSelectedRatio] = useState<string>(calibration.presetRatio || '1:100');
  const [customPointsPerMeter, setCustomPointsPerMeter] = useState<number>(
    calibration.pointsPerMeter || DEFAULT_POINTS_PER_METER
  );
  const [isCustom, setIsCustom] = useState<boolean>(
    !calibration.presetRatio || calibration.presetRatio.includes('مخصص')
  );
  const [applyToAllPages, setApplyToAllPages] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRatio(calibration.presetRatio || '1:100');
    setCustomPointsPerMeter(calibration.pointsPerMeter || DEFAULT_POINTS_PER_METER);
    setIsCustom(!calibration.presetRatio || calibration.presetRatio.includes('مخصص'));
    setErrorMsg(null);
  }, [calibration, isOpen]);

  const handleSelectPreset = (ratio: string, ppm: number) => {
    setSelectedRatio(ratio);
    setCustomPointsPerMeter(ppm);
    setIsCustom(false);
    setErrorMsg(null);
  };

  const handleSave = () => {
    if (!customPointsPerMeter || customPointsPerMeter <= 0 || isNaN(customPointsPerMeter)) {
      setErrorMsg('معامل المعايرة غير صالح. يجب أن تكون القيمة موجبة وأكبر من الصفر.');
      return;
    }

    onApplyCalibration(
      {
        pointsPerMeter: customPointsPerMeter,
        calibrated: true,
        presetRatio: isCustom ? 'مخصص' : selectedRatio,
        calibratedAt: new Date().toISOString(),
      },
      applyToAllPages
    );
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="معايرة مقياس الرسم (Drawing Scale)"
      subtitle={`تحديد نسبة الرسم الهندسي للصفحة #${currentPage}`}
      icon={<Scale className="w-4 h-4" />}
      maxWidth="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="gold" size="sm" icon={<Check className="w-3.5 h-3.5" />} onClick={handleSave}>
            حفظ المقياس واعتماده
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
          اختر النسبة المعمارية المعيارية للمخطط لحساب الأطوال والمساحات والأحجام بدقة هندسية:
        </p>

        <div className="space-y-1.5">
          {SCALE_PRESETS.map((preset) => {
            const isSelected = !isCustom && selectedRatio === preset.ratio;
            return (
              <div
                key={preset.ratio}
                onClick={() => handleSelectPreset(preset.ratio, preset.ppm)}
                className={`p-2.5 rounded-lg border cursor-pointer transition-colors flex items-center justify-between ${
                  isSelected
                    ? 'bg-amber-50 dark:bg-[#1B263B] border-[#B48A3E] dark:border-[#C9A24D] text-slate-900 dark:text-white'
                    : 'bg-slate-50 dark:bg-[#0E1729] border-slate-200 dark:border-[#223049] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162033]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs tabular-nums text-[#9C742E] dark:text-[#C9A24D]">
                    {preset.ratio}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300 text-xs">{preset.labelAr}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {preset.ppm.toFixed(1)} pt/m
                </span>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-[#223049]">
          <Input
            label="أو أدخل معامل المعايرة المباشر (نقطة PDF / متر):"
            type="number"
            step="0.1"
            min="0.1"
            max="5000"
            value={customPointsPerMeter}
            onChange={(e) => {
              setCustomPointsPerMeter(parseFloat(e.target.value) || 0);
              setIsCustom(true);
              setErrorMsg(null);
            }}
            className="font-mono tabular-nums"
          />
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 dark:border-[#223049] space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            نطاق تطبيق المعايرة:
          </span>
          <label className="flex items-center gap-2 cursor-pointer bg-slate-50 dark:bg-[#0E1729] p-2.5 rounded-lg border border-slate-200 dark:border-[#223049] text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={applyToAllPages}
              onChange={(e) => setApplyToAllPages(e.target.checked)}
              className="rounded accent-[#B48A3E] w-4 h-4 cursor-pointer"
            />
            <span className="font-medium text-xs">
              تطبيق هذا المقياس على جميع صفحات المستند ({numPages} صفحة)
            </span>
          </label>
          {!applyToAllPages && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              سيتم تطبيق هذا المقياس بشكل مستقل على الصفحة الحالية (#{currentPage}) فقط.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
};
