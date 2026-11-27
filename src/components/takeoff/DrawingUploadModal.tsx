import React, { useState, useRef } from 'react';
import { DrawingSheet, DrawingScale } from '../../types/takeoff';
import { saveDocumentBlob } from '../../lib/documentStorage';
import {
  Upload,
  Check,
  Building,
  HardHat,
  Compass,
  AlertCircle,
} from 'lucide-react';
import { Modal, Button, Input, Select } from '../ui';

interface DrawingUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSheet: (sheet: DrawingSheet) => void;
  existingCount: number;
  projectId: string;
}

export const DrawingUploadModal: React.FC<DrawingUploadModalProps> = ({
  isOpen,
  onClose,
  onAddSheet,
  existingCount,
  projectId,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState<DrawingSheet['discipline']>('architectural');
  const [floor, setFloor] = useState('الطابق الأرضي');
  const [sheetNumber, setSheetNumber] = useState(`A-${101 + existingCount}`);
  const [scalePreset, setScalePreset] = useState<string>('1:100');
  const [fileType, setFileType] = useState<'blueprint_svg' | 'image' | 'pdf'>('blueprint_svg');
  const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setFileName(file.name);
    setUploadedFile(file);

    if (file.type === 'application/pdf') {
      setFileType('pdf');
      if (file.size <= 350 * 1024) {
        const reader = new FileReader();
        reader.onload = () => setFileDataUrl(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        setFileDataUrl(null);
      }
    } else if (file.type.startsWith('image/')) {
      setFileType('image');
      if (file.size <= 350 * 1024) {
        const reader = new FileReader();
        reader.onload = () => setFileDataUrl(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        setFileDataUrl(null);
      }
    } else {
      setErrorMsg('يرجى اختيار ملف PDF أو صورة هندسية بصيغة (PNG, JPG, SVG, WebP)');
    }
  };

  const getPpmFromPreset = (preset: string): number => {
    switch (preset) {
      case '1:20': return 200;
      case '1:50': return 80;
      case '1:100': return 40;
      case '1:200': return 20;
      case '1:500': return 8;
      default: return 40;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('يرجى كتابة عنوان المخطط');
      return;
    }

    const sheetId = `sheet-${Date.now()}`;
    let resolvedUrl = fileDataUrl || undefined;
    if (uploadedFile) {
      const ok = await saveDocumentBlob(sheetId, uploadedFile);
      if (ok && !resolvedUrl) {
        resolvedUrl = `idb://${sheetId}`;
      }
    }

    const ppm = getPpmFromPreset(scalePreset);
    const initialScale: DrawingScale = {
      calibrated: !uploadedFile,
      pixelsPerMeter: ppm,
      knownDistanceMeters: 5.0,
      presetRatio: scalePreset,
    };

    const newSheet: DrawingSheet = {
      id: sheetId,
      projectId,
      title: title.trim(),
      discipline,
      floor,
      sheetNumber: sheetNumber.trim() || undefined,
      fileType: uploadedFile ? fileType : 'blueprint_svg',
      fileUrl: resolvedUrl,
      pageNumber: 1,
      totalPages: 1,
      scale: initialScale,
      createdAt: new Date().toISOString(),
    };

    onAddSheet(newSheet);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="إضافة مخطط هندسي جديد"
      subtitle="تحميل ملف PDF أو مخطط رقمي لبدء حصر الكميات"
      icon={<Upload className="w-4 h-4" />}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <Input
          label="عنوان المخطط الهندسي"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: مخطط الأساسات والأعمدة - الطابق الأرضي"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Select
            label="التخصص الهندسي"
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value as any)}
          >
            <option value="architectural">معماري (Architectural)</option>
            <option value="structural">إنشائي (Structural)</option>
            <option value="electrical">كهربائي (Electrical)</option>
            <option value="mechanical">ميكانيكي وسباكة (Mechanical/Plumbing)</option>
            <option value="site">موقع عام (Site Plan)</option>
          </Select>

          <Input
            label="رقم المخطط (Sheet No)"
            value={sheetNumber}
            onChange={(e) => setSheetNumber(e.target.value)}
            placeholder="مثال: A-101 أو S-202"
            className="font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Select label="الدور / الطابق" value={floor} onChange={(e) => setFloor(e.target.value)}>
            <option value="الطابق الأرضي">الطابق الأرضي (Ground Floor)</option>
            <option value="الطابق الأول">الطابق الأول (First Floor)</option>
            <option value="الطابق المتكرر">الطابق المتكرر (Typical Floor)</option>
            <option value="طابق السطح">طابق السطح (Roof Floor)</option>
            <option value="الملحق الخدمي">الملحق الخدمي (Service Block)</option>
            <option value="القبو / السرداب">القبو / السرداب (Basement)</option>
          </Select>

          <Select
            label="مقياس الرسم الافتراضي"
            value={scalePreset}
            onChange={(e) => setScalePreset(e.target.value)}
          >
            <option value="1:100">1:100 (40 px = 1.0 m) - قياسي</option>
            <option value="1:50">1:50 (80 px = 1.0 m) - تفاصيل دقيقة</option>
            <option value="1:20">1:20 (200 px = 1.0 m) - قطاعات مكبرة</option>
            <option value="1:200">1:200 (20 px = 1.0 m) - مباني كبيرة</option>
            <option value="1:500">1:500 (8 px = 1.0 m) - تخطيط الموقع</option>
          </Select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            مصدر المخطط (ملف PDF / صورة أو نموذج CAD تفاعلي)
          </label>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 dark:border-[#2B3B58] hover:border-[#B48A3E] rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-50 dark:bg-[#0E1729] group"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-11 h-11 mx-auto mb-2 rounded-xl bg-white dark:bg-[#1B263B] border border-slate-200 dark:border-[#2B3B58] text-slate-500 group-hover:text-[#B48A3E] flex items-center justify-center transition-colors">
              <Upload className="w-5 h-5" />
            </div>
            {fileName ? (
              <div>
                <p className="text-xs font-bold text-[#9C742E] dark:text-[#C9A24D] flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4" />
                  {fileName}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">انقر لتغيير الملف المحدد</p>
              </div>
            ) : (
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  انقر لاختيار ملف PDF أو صورة مخطط هندسي
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  أو اترك فارغاً لاستخدام قالب CAD المتجهي عالي الدقة المدمج
                </p>
              </div>
            )}
          </div>
        </div>

        {!fileDataUrl && (
          <div className="p-3.5 bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] rounded-xl space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#B48A3E]" />
              استخدام قالب المخطط المتجهي التفاعلي (CAD Blueprint):
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label
                className={`p-2.5 rounded-lg border cursor-pointer flex items-center gap-2 transition-colors ${
                  discipline === 'architectural'
                    ? 'bg-amber-50 dark:bg-[#1B263B] border-[#B48A3E] text-slate-900 dark:text-white font-semibold'
                    : 'bg-white dark:bg-[#111A2E] border-slate-200 dark:border-[#223049] text-slate-600 dark:text-slate-400'
                }`}
              >
                <input
                  type="radio"
                  name="template"
                  checked={discipline === 'architectural'}
                  onChange={() => setDiscipline('architectural')}
                  className="hidden"
                />
                <Building className="w-4 h-4 shrink-0" />
                <span>معماري كامل</span>
              </label>
              <label
                className={`p-2.5 rounded-lg border cursor-pointer flex items-center gap-2 transition-colors ${
                  discipline === 'structural'
                    ? 'bg-amber-50 dark:bg-[#1B263B] border-[#B48A3E] text-slate-900 dark:text-white font-semibold'
                    : 'bg-white dark:bg-[#111A2E] border-slate-200 dark:border-[#223049] text-slate-600 dark:text-slate-400'
                }`}
              >
                <input
                  type="radio"
                  name="template"
                  checked={discipline === 'structural'}
                  onChange={() => setDiscipline('structural')}
                  className="hidden"
                />
                <HardHat className="w-4 h-4 shrink-0" />
                <span>إنشائي أساسات</span>
              </label>
            </div>
          </div>
        )}

        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-[#223049]">
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="gold" size="md" icon={<Check className="w-4 h-4" />}>
            إدراج المخطط والبدء بالحصر
          </Button>
        </div>
      </form>
    </Modal>
  );
};
