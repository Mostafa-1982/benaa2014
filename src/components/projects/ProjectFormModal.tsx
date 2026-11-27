import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Project, ProjectDocument, ProjectType, ProjectStatus } from '../../types';
import { saveDocumentBlob } from '../../lib/documentStorage';
import { validateProjectFormInput } from '../../lib/projectPortfolioHelpers';
import { Modal, Button, Input, Select } from '../ui';
import { Building2, User, MapPin, DollarSign, FileText, CheckCircle, AlertTriangle } from 'lucide-react';

interface ProjectFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectToEdit?: Project | null;
}

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({ isOpen, onClose, projectToEdit }) => {
  const { t, language, projects, addProject, updateProject } = useApp();
  const isRtl = language === 'ar';

  const [name, setName] = useState(projectToEdit?.name || '');
  const [nameEn, setNameEn] = useState(projectToEdit?.nameEn || '');
  const [code, setCode] = useState(projectToEdit?.code || '');
  const [projectType, setProjectType] = useState<ProjectType>(projectToEdit?.projectType || 'villa');
  const [status, setStatus] = useState<ProjectStatus>(projectToEdit?.status || 'under_construction');

  const [ownerName, setOwnerName] = useState(projectToEdit?.ownerName || '');
  const [ownerPhone, setOwnerPhone] = useState(projectToEdit?.ownerPhone || '');
  const [ownerEmail, setOwnerEmail] = useState(projectToEdit?.ownerEmail || '');

  const [consultantOffice, setConsultantOffice] = useState(projectToEdit?.consultantOffice || '');
  const [consultantEngineer, setConsultantEngineer] = useState(projectToEdit?.consultantEngineer || '');
  const [consultantPhone, setConsultantPhone] = useState(projectToEdit?.consultantPhone || '');

  const [permitNumber, setPermitNumber] = useState(projectToEdit?.permitNumber || '');
  const [licensingAuthority, setLicensingAuthority] = useState(projectToEdit?.licensingAuthority || 'بلدية مدينة الشارقة');
  const [sectorName, setSectorName] = useState(projectToEdit?.gisData.sectorName || 'مويلح التجارية - الشارقة');
  const [basinNumber, setBasinNumber] = useState(projectToEdit?.gisData.basinNumber || '14');
  const [plotNumber, setPlotNumber] = useState(projectToEdit?.gisData.plotNumber || '284');
  const [plotAreaSqFt, setPlotAreaSqFt] = useState(projectToEdit?.gisData.plotAreaSqFt || 10000);
  const [builtUpAreaSqFt, setBuiltUpAreaSqFt] = useState(projectToEdit?.gisData.builtUpAreaSqFt || 7500);

  const [approvedBudget, setApprovedBudget] = useState<number | ''>(
    projectToEdit?.approvedBudget !== undefined ? (projectToEdit.approvedBudget === 0 ? '' : projectToEdit.approvedBudget) : ''
  );
  const [invoicedAmount, setInvoicedAmount] = useState<number | ''>(
    projectToEdit?.invoicedAmount !== undefined ? (projectToEdit.invoicedAmount === 0 ? '' : projectToEdit.invoicedAmount) : ''
  );
  const [actualProgress, setActualProgress] = useState(projectToEdit?.actualProgress || 0);
  const [plannedProgress, setPlannedProgress] = useState(projectToEdit?.plannedProgress || 10);
  const [startDate, setStartDate] = useState(projectToEdit?.startDate || new Date().toISOString().split('T')[0]);
  const [expectedCompletionDate, setExpectedCompletionDate] = useState(projectToEdit?.expectedCompletionDate || '2026-12-31');

  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<ProjectDocument['category']>('permit');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docDataUrl, setDocDataUrl] = useState<string | undefined>(undefined);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(projectToEdit?.name || '');
    setNameEn(projectToEdit?.nameEn || '');
    setCode(projectToEdit?.code || '');
    setProjectType(projectToEdit?.projectType || 'villa');
    setStatus(projectToEdit?.status || 'under_construction');
    setOwnerName(projectToEdit?.ownerName || '');
    setOwnerPhone(projectToEdit?.ownerPhone || '');
    setOwnerEmail(projectToEdit?.ownerEmail || '');
    setConsultantOffice(projectToEdit?.consultantOffice || '');
    setConsultantEngineer(projectToEdit?.consultantEngineer || '');
    setConsultantPhone(projectToEdit?.consultantPhone || '');
    setPermitNumber(projectToEdit?.permitNumber || '');
    setLicensingAuthority(projectToEdit?.licensingAuthority || 'بلدية مدينة الشارقة');
    setSectorName(projectToEdit?.gisData?.sectorName || 'مويلح التجارية - الشارقة');
    setBasinNumber(projectToEdit?.gisData?.basinNumber || '14');
    setPlotNumber(projectToEdit?.gisData?.plotNumber || '284');
    setPlotAreaSqFt(projectToEdit?.gisData?.plotAreaSqFt || 10000);
    setBuiltUpAreaSqFt(projectToEdit?.gisData?.builtUpAreaSqFt || 7500);
    setApprovedBudget(
      projectToEdit?.approvedBudget !== undefined ? (projectToEdit.approvedBudget === 0 ? '' : projectToEdit.approvedBudget) : ''
    );
    setInvoicedAmount(
      projectToEdit?.invoicedAmount !== undefined ? (projectToEdit.invoicedAmount === 0 ? '' : projectToEdit.invoicedAmount) : ''
    );
    setActualProgress(projectToEdit?.actualProgress || 0);
    setPlannedProgress(projectToEdit?.plannedProgress || 10);
    setStartDate(projectToEdit?.startDate || new Date().toISOString().split('T')[0]);
    setExpectedCompletionDate(projectToEdit?.expectedCompletionDate || '2026-12-31');
    setDocTitle('');
    setDocCategory('permit');
    setDocFile(null);
    setDocDataUrl(undefined);
    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
  }, [projectToEdit, isOpen]);

  const handleDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setDocFile(null);
      setDocDataUrl(undefined);
      return;
    }
    setDocFile(file);
    if (!docTitle) {
      setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    if (file.size <= 350 * 1024) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (typeof ev.target?.result === 'string') {
          setDocDataUrl(ev.target.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setDocDataUrl(undefined);
    }
  };

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validation = validateProjectFormInput(
      {
        name,
        code,
        plotNumber,
        ownerEmail,
        approvedBudget,
        invoicedAmount,
        plotAreaSqFt,
        builtUpAreaSqFt,
        actualProgress,
        plannedProgress,
        startDate,
        expectedCompletionDate,
      },
      projects,
      projectToEdit?.id || null,
      isRtl
    );

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmitError(validation.firstError || (isRtl ? 'يرجى التحقق من الحقول المطلوبة.' : 'Please verify required fields.'));
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError(null);

    try {
      const existingDocs = projectToEdit?.documents || [];
      let attachedDoc: ProjectDocument | null = null;
      if (docTitle.trim() || docFile) {
        const docId = `DOC-${Date.now()}`;
        let resolvedUrl = docDataUrl;
        let storageKey: string | undefined;
        if (docFile) {
          const saved = await saveDocumentBlob(docId, docFile);
          if (saved) {
            storageKey = docId;
            if (!resolvedUrl) {
              resolvedUrl = `idb://${docId}`;
            }
          }
        }
        attachedDoc = {
          id: docId,
          title: docTitle.trim() || docFile?.name.replace(/\.[^/.]+$/, '') || 'مستند هندسي',
          category: docCategory,
          fileName: docFile?.name || `${docTitle.trim()}.pdf`,
          fileSize: docFile ? `${(docFile.size / 1024).toFixed(1)} KB` : '—',
          uploadDate: new Date().toISOString().split('T')[0],
          status: 'approved',
          ...(storageKey ? { storageKey } : {}),
          ...(resolvedUrl ? { url: resolvedUrl } : {}),
        };
      }

      const mergedDocuments = attachedDoc ? [attachedDoc, ...existingDocs] : existingDocs;

      const hasExistingCoords =
        Number.isFinite(projectToEdit?.gisData?.latitude) &&
        Number.isFinite(projectToEdit?.gisData?.longitude) &&
        !(projectToEdit?.gisData?.latitude === 0 && projectToEdit?.gisData?.longitude === 0);

      const safeAreaSqFt = Math.max(0, Number(plotAreaSqFt) || 0);
      const safeBuiltUpSqFt = Math.max(0, Number(builtUpAreaSqFt) || 0);
      const safeActualProgress = Math.min(100, Math.max(0, Number(actualProgress) || 0));
      const safePlannedProgress = Math.min(100, Math.max(0, Number(plannedProgress) || 0));
      const safeBudget = approvedBudget === '' ? 0 : Math.max(0, Number(approvedBudget) || 0);
      const safeInvoiced = invoicedAmount === '' ? 0 : Math.max(0, Number(invoicedAmount) || 0);

      const projectData = {
        name: name.trim(),
        nameEn: (nameEn || name).trim(),
        code: code.trim() || `BNY-${String(Date.now()).slice(-4)}`,
        projectType,
        status,
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim(),
        ownerEmail: ownerEmail.trim(),
        consultantOffice: consultantOffice.trim(),
        consultantEngineer: consultantEngineer.trim(),
        consultantPhone: consultantPhone.trim(),
        permitNumber: permitNumber.trim(),
        licensingAuthority: licensingAuthority.trim(),
        approvedBudget: safeBudget,
        invoicedAmount: safeInvoiced,
        actualProgress: safeActualProgress,
        plannedProgress: safePlannedProgress,
        startDate,
        expectedCompletionDate,
        documents: mergedDocuments,
        gisData: {
          ...(projectToEdit?.gisData || {}),
          plotNumber: plotNumber.trim(),
          basinNumber: basinNumber.trim(),
          sectorName: sectorName.trim(),
          emirate: projectToEdit?.gisData?.emirate || 'الشارقة',
          latitude: hasExistingCoords ? projectToEdit!.gisData.latitude : 0,
          longitude: hasExistingCoords ? projectToEdit!.gisData.longitude : 0,
          plotAreaSqFt: safeAreaSqFt,
          plotAreaSqM: Math.round(safeAreaSqFt * 0.0929),
          builtUpAreaSqFt: safeBuiltUpSqFt,
          zoning: projectToEdit?.gisData?.zoning || 'سكني خاص (G+1)',
          setbacks: projectToEdit?.gisData?.setbacks || { front: 3.0, rear: 3.0, sideLeft: 2.0, sideRight: 2.0 },
          boundaryPoints: projectToEdit?.gisData?.boundaryPoints || [],
          coordinateSource: projectToEdit?.gisData?.coordinateSource || (hasExistingCoords ? 'manual_entry' : 'unverified'),
          reliabilityStatus: projectToEdit?.gisData?.reliabilityStatus || (hasExistingCoords ? 'ESTIMATED / UNVERIFIED' : 'MISSING COORDINATES'),
        },
      };

      if (projectToEdit) {
        await updateProject(projectToEdit.id, projectData);
      } else {
        await addProject(projectData);
      }

      onClose();
    } catch (err: any) {
      setSubmitError(err?.message || (isRtl ? 'تعذر حفظ بيانات المشروع.' : 'Failed to save project details.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="4xl"
      title={projectToEdit ? t.editProject : t.addNewProject}
      subtitle={isRtl ? 'تصنيف آلي: المشاريع الإنشائية' : 'Auto-classified: Construction Projects'}
      icon={<Building2 className="w-4 h-4" />}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t.cancel}
          </Button>
          <Button
            type="submit"
            form="project-form-modal-form"
            variant="gold"
            size="sm"
            loading={isSubmitting}
            icon={<CheckCircle className="w-4 h-4" />}
          >
            {t.saveProject}
          </Button>
        </>
      }
    >
      <form id="project-form-modal-form" onSubmit={handleSubmit} noValidate className="space-y-6">
        {submitError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Basic Info */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>{isRtl ? 'بيانات المشروع الأساسية' : 'Core Project Details'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <Input
                label={t.projectNameAr}
                required
                value={name}
                error={fieldErrors.name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                placeholder="مثال: فيلا سكنية فاخرة (G+1) - مويلح"
              />
            </div>
            <Input
              label={t.projectCode}
              value={code}
              error={fieldErrors.code}
              onChange={(e) => {
                setCode(e.target.value);
                clearFieldError('code');
              }}
              placeholder="BNY-2026-001"
              className="font-mono"
            />
            <Select label={t.projectType} value={projectType} onChange={(e) => setProjectType(e.target.value as ProjectType)}>
              <option value="villa">{t.typeVilla}</option>
              <option value="commercial_tower">{t.typeCommercialTower}</option>
              <option value="residential_complex">{t.typeResidentialComplex}</option>
              <option value="warehouse">{t.typeWarehouse}</option>
              <option value="infrastructure">{t.typeInfrastructure}</option>
              <option value="institutional">{t.typeInstitutional}</option>
            </Select>
            <Select
              label={isRtl ? 'حالة المشروع الإنشائي' : 'Project Status'}
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              <option value="under_construction">{t.statusUnderConstruction}</option>
              <option value="permitting">{t.statusPermitting}</option>
              <option value="suspended">{t.statusSuspended}</option>
              <option value="completed">{t.statusCompleted}</option>
            </Select>
            <Input
              label={t.permitNo}
              value={permitNumber}
              onChange={(e) => setPermitNumber(e.target.value)}
              placeholder="SHJ-BLD-2026-..."
              className="font-mono"
            />
          </div>
        </div>

        {/* Owner Info */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#223049]">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isRtl ? 'بيانات المالك' : 'Owner Details'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label={isRtl ? 'اسم المالك الكريم' : 'Owner Name'}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="مثال: سعادة خالد بن راشد"
            />
            <Input
              label={t.ownerPhone}
              type="tel"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="+971 50 000 0000"
              className="font-mono"
            />
            <Input
              label={t.ownerEmail}
              type="email"
              value={ownerEmail}
              error={fieldErrors.ownerEmail}
              onChange={(e) => {
                setOwnerEmail(e.target.value);
                clearFieldError('ownerEmail');
              }}
              placeholder="owner@domain.ae"
              className="font-mono"
            />
          </div>
        </div>

        {/* Consultant Info */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#223049]">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{isRtl ? 'بيانات الاستشاري الهندسي المشرف' : 'Supervising Engineering Consultant'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label={t.consultantOffice}
              value={consultantOffice}
              onChange={(e) => setConsultantOffice(e.target.value)}
              placeholder="دار الهندسة والاستشارات"
            />
            <Input
              label={t.consultantEngineer}
              value={consultantEngineer}
              onChange={(e) => setConsultantEngineer(e.target.value)}
              placeholder="م. طارق العوضي"
            />
            <Input
              label={t.consultantPhone}
              type="tel"
              value={consultantPhone}
              onChange={(e) => setConsultantPhone(e.target.value)}
              placeholder="+971 50 123 4567"
              className="font-mono"
            />
          </div>
        </div>

        {/* GIS Location */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#223049]">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>{isRtl ? 'الموقع الجغرافي وبيانات الأرض (GIS)' : 'Site Location & GIS Cadastral Data'}</span>
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Input label={t.sectorOrArea} value={sectorName} onChange={(e) => setSectorName(e.target.value)} />
            <Input label={t.basinNumber} value={basinNumber} onChange={(e) => setBasinNumber(e.target.value)} className="font-mono" />
            <Input
              label={t.plotNumber}
              required
              value={plotNumber}
              error={fieldErrors.plotNumber}
              onChange={(e) => {
                setPlotNumber(e.target.value);
                clearFieldError('plotNumber');
              }}
              className="font-mono"
            />
            <Input
              label={t.plotAreaSqFt}
              type="number"
              min={0}
              value={plotAreaSqFt}
              error={fieldErrors.plotAreaSqFt}
              onChange={(e) => {
                setPlotAreaSqFt(Math.max(0, Number(e.target.value) || 0));
                clearFieldError('plotAreaSqFt');
              }}
              className="font-mono"
            />
          </div>
        </div>

        {/* Financials & Progress */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#223049]">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isRtl ? 'الميزانية والجدول الزمني للإنجاز' : 'Budget & Schedule'}</span>
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <Input
              label={t.approvedBudget}
              type="number"
              min={0}
              value={approvedBudget}
              error={fieldErrors.approvedBudget}
              onChange={(e) => {
                setApprovedBudget(e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0));
                clearFieldError('approvedBudget');
                clearFieldError('invoicedAmount');
              }}
              placeholder="0"
              className="font-mono"
            />
            <Input
              label={isRtl ? 'المستخلصات المصروفة' : 'Invoiced Amount'}
              type="number"
              min={0}
              value={invoicedAmount}
              error={fieldErrors.invoicedAmount}
              onChange={(e) => {
                setInvoicedAmount(e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0));
                clearFieldError('invoicedAmount');
              }}
              placeholder="0"
              className="font-mono"
            />
            <Input
              label={`${t.actualProgress} (%)`}
              type="number"
              min={0}
              max={100}
              value={actualProgress}
              error={fieldErrors.actualProgress}
              onChange={(e) => {
                setActualProgress(Math.min(100, Math.max(0, Number(e.target.value) || 0)));
                clearFieldError('actualProgress');
              }}
              className="font-mono"
            />
            <Input
              label={`${t.plannedProgress} (%)`}
              type="number"
              min={0}
              max={100}
              value={plannedProgress}
              error={fieldErrors.plannedProgress}
              onChange={(e) => {
                setPlannedProgress(Math.min(100, Math.max(0, Number(e.target.value) || 0)));
                clearFieldError('plannedProgress');
              }}
              className="font-mono"
            />
            <Input
              label={t.startDate}
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                clearFieldError('expectedCompletionDate');
              }}
              className="font-mono"
            />
            <Input
              label={isRtl ? 'تاريخ الانتهاء المتوقع' : 'Expected Completion'}
              type="date"
              value={expectedCompletionDate}
              error={fieldErrors.expectedCompletionDate}
              onChange={(e) => {
                setExpectedCompletionDate(e.target.value);
                clearFieldError('expectedCompletionDate');
              }}
              className="font-mono"
            />
          </div>
        </div>

        {/* Document Attachment */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#223049]">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
            <span>{isRtl ? 'إرفاق المستندات والمخططات الهندسية' : 'Attach Engineering Drawings & Documents'}</span>
          </h4>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                id="doc_title_input"
                label={isRtl ? 'عنوان أو اسم المستند' : 'Document Title'}
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="مثال: رخصة البناء المعتمدة"
              />
              <Select
                id="doc_cat_select"
                label={isRtl ? 'تصنيف المستند' : 'Category'}
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value as ProjectDocument['category'])}
              >
                <option value="permit">رخص وتصاريح بناء</option>
                <option value="architectural">مخططات معمارية</option>
                <option value="structural">حسابات إنشائية</option>
                <option value="mep">كهروميكانيك MEP</option>
                <option value="inspection">تقرير فحص وتربة</option>
                <option value="contract">عقد المقاولة</option>
                <option value="financial">مستخلصات وفواتير</option>
              </Select>
              <div className="space-y-1.5">
                <label htmlFor="doc_file_input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isRtl ? 'ملف المستند (PDF / CAD / صورة)' : 'File (PDF / CAD / Image)'}
                </label>
                <input
                  type="file"
                  id="doc_file_input"
                  onChange={handleDocFileChange}
                  className="w-full h-9.5 rounded-lg border border-slate-300 dark:border-[#2B3B58] bg-white dark:bg-[#0E1729] px-2 py-1.5 text-xs text-slate-600 dark:text-slate-300 file:me-2 file:py-0.5 file:px-2 file:rounded file:border-0 file:text-[11px] file:bg-slate-100 dark:file:bg-[#1B263B] file:text-slate-800 dark:file:text-slate-200"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
};
