import React, { useState, useEffect, Suspense } from 'react';
import { Project, ProjectDocument } from '../../types';
import { triggerPrint, exportElementToPdf } from '../../lib/printUtils';
import { saveDocumentBlob, loadDocumentBytes, extractIdbDocId } from '../../lib/documentStorage';
import { sanitizeDocumentPreviewUrl } from '../../lib/integrationStore';
import { Button, Input, Select } from '../ui';
import {
  FileText,
  X,
  Download,
  Printer,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Upload,
  FileCheck,
  Trash2,
  Layers,
  Loader2,
} from 'lucide-react';

const EngineeringPdfViewer = React.lazy(() =>
  import('../pdf/EngineeringPdfViewer').then((m) => ({ default: m.EngineeringPdfViewer }))
);

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  initialDocument?: ProjectDocument | null;
  onAttachDocument: (projectId: string, doc: Omit<ProjectDocument, 'id' | 'uploadDate'>) => Promise<void> | void;
  onDeleteDocument: (projectId: string, docId: string) => Promise<void> | void;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  isOpen,
  onClose,
  project,
  initialDocument,
  onAttachDocument,
  onDeleteDocument,
}) => {
  const [selectedDoc, setSelectedDoc] = useState<ProjectDocument | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isEngineeringViewerOpen, setIsEngineeringViewerOpen] = useState(false);
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState<string | null>(null);

  const [resolvedDocBytes, setResolvedDocBytes] = useState<Uint8Array | null>(null);
  const [resolvedPreviewUrl, setResolvedPreviewUrl] = useState<string | null>(null);
  const [isResolvingDoc, setIsResolvingDoc] = useState(false);
  const [reattachStatus, setReattachStatus] = useState<string | null>(null);

  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<ProjectDocument['category']>('architectural');
  const [newDocFile, setNewDocFile] = useState<File | null>(null);
  const [newDocUrl, setNewDocUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen || !project) {
      setConfirmDeleteDocId(null);
      return;
    }
    if (initialDocument) {
      setSelectedDoc(initialDocument);
      return;
    }
    setSelectedDoc((prev) => {
      if (prev) {
        const refreshed = project.documents.find((d) => d.id === prev.id);
        if (refreshed) return refreshed;
      }
      return project.documents[0] || null;
    });
  }, [isOpen, project, initialDocument]);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;

    const resolveDoc = async () => {
      setResolvedDocBytes(null);
      setResolvedPreviewUrl(null);
      setReattachStatus(null);
      if (!selectedDoc) {
        setIsResolvingDoc(false);
        return;
      }

      const idbId = extractIdbDocId(selectedDoc.url) || selectedDoc.storageKey;
      if (idbId) {
        setIsResolvingDoc(true);
        const bytes = await loadDocumentBytes(idbId);
        if (!active) return;
        setIsResolvingDoc(false);
        if (bytes) {
          setResolvedDocBytes(bytes);
          const isPdf = /\.pdf$/i.test(selectedDoc.fileName);
          const isImg = /\.(png|jpe?g|webp|gif)$/i.test(selectedDoc.fileName);
          const mime = isPdf
            ? 'application/pdf'
            : isImg
            ? 'image/png'
            : 'application/octet-stream';
          const blob = new Blob([bytes.slice().buffer], { type: mime });
          objectUrlToRevoke = URL.createObjectURL(blob);
          setResolvedPreviewUrl(objectUrlToRevoke);
          return;
        }
      }

      setIsResolvingDoc(false);
      if (selectedDoc.url && !selectedDoc.url.startsWith('idb://')) {
        const safeUrl = sanitizeDocumentPreviewUrl(selectedDoc.url);
        setResolvedPreviewUrl(safeUrl);
      }
    };

    resolveDoc();

    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [selectedDoc?.id, selectedDoc?.url, selectedDoc?.storageKey]);

  const handleReattachMissingFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedDoc) return;
    const idbId = extractIdbDocId(selectedDoc.url) || selectedDoc.storageKey || selectedDoc.id;
    setIsResolvingDoc(true);
    setReattachStatus('جارٍ حفظ الملف ومزامنته سحابياً...');
    const ok = await saveDocumentBlob(idbId, file, file.type);
    const bytes = ok ? await loadDocumentBytes(idbId) : null;
    setIsResolvingDoc(false);
    if (bytes) {
      setResolvedDocBytes(bytes);
      const mime = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : 'application/octet-stream');
      const blob = new Blob([bytes.slice().buffer], { type: mime });
      const objUrl = URL.createObjectURL(blob);
      setResolvedPreviewUrl(objUrl);
      setReattachStatus('تم إعادة ربط الملف وحفظه سحابياً بنجاح');
    } else {
      setReattachStatus('تعذر قراءة الملف المختار');
    }
    e.target.value = '';
  };

  if (!isOpen || !project) return null;

  const handlePrintDocument = () => {
    triggerPrint('printable-document-canvas', `${project.code}_${selectedDoc?.title || 'مستند_هندسي'}`);
  };

  const handleDownloadDocument = async (docItem: ProjectDocument) => {
    setIsExportingPdf(true);
    const cleanDocTitle = (docItem.title || 'document')
      .replace(/[^\w\u0600-\u06FF\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    const filename = `${cleanDocTitle}_${project.code}.pdf`;

    await exportElementToPdf('printable-document-canvas', {
      filename,
      reportTitle: docItem.title,
      author: 'منظومة بنيان لإدارة المقاولات والمشاريع الإنشائية',
    });
    setIsExportingPdf(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewDocFile(file);
      if (!newDocTitle) {
        setNewDocTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      if (file.size <= 350 * 1024) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (typeof ev.target?.result === 'string') {
            setNewDocUrl(ev.target.result);
          }
        };
        reader.readAsDataURL(file);
      } else {
        setNewDocUrl(undefined);
      }
    }
  };

  const handleSubmitNewDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle) return;

    const storageKey = `DOC-${Date.now()}`;
    let finalUrl = newDocUrl;
    let savedKey: string | undefined;

    if (newDocFile) {
      const ok = await saveDocumentBlob(storageKey, newDocFile);
      if (ok) {
        savedKey = storageKey;
        if (!finalUrl) {
          finalUrl = `idb://${storageKey}`;
        }
      }
    }

    await onAttachDocument(project.id, {
      title: newDocTitle,
      category: newDocCategory,
      fileName: newDocFile?.name || `${newDocTitle}.pdf`,
      fileSize: newDocFile ? `${(newDocFile.size / 1024).toFixed(1)} KB` : '—',
      status: 'approved',
      ...(savedKey ? { storageKey: savedKey } : {}),
      ...(finalUrl ? { url: finalUrl } : {}),
    });

    setIsUploading(false);
    setNewDocTitle('');
    setNewDocFile(null);
    setNewDocUrl(undefined);
  };

  const categoryLabels: Record<ProjectDocument['category'], string> = {
    architectural: 'مخططات معمارية',
    structural: 'حسابات إنشائية',
    mep: 'كهروميكانيك MEP',
    permit: 'رخص وتصاريح بناء',
    contract: 'عقود واتفاقيات',
    inspection: 'تقارير فحص وتربة',
    financial: 'مستخلصات وفواتير',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-[2px]">
      <div className="relative w-full max-w-6xl h-[92vh] rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Modal Header */}
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-[#223049] bg-slate-50/80 dark:bg-[#141E33] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#1B263B] border border-slate-200 dark:border-[#2B3B58] text-[#B48A3E] dark:text-[#C9A24D] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                  معاينة وإدارة المستندات والمخططات
                </h3>
                <span className="font-mono text-xs font-bold text-[#9C742E] dark:text-[#C9A24D]">
                  {project.code}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{project.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="gold" size="sm" icon={<Upload className="w-3.5 h-3.5" />} onClick={() => setIsUploading(!isUploading)}>
              إرفاق مستند جديد
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Sidebar List */}
          <div className="no-print w-full md:w-80 border-b md:border-b-0 md:border-e border-slate-200 dark:border-[#223049] bg-slate-50/70 dark:bg-[#0D1526] p-4 overflow-y-auto flex flex-col justify-between shrink-0">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>المستندات المرفقة للمشروع</span>
                <span className="font-mono text-[#9C742E] dark:text-[#C9A24D]">({project.documents.length})</span>
              </div>

              {project.documents.length === 0 ? (
                <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-xs border border-dashed border-slate-300 dark:border-[#2B3B58] rounded-xl">
                  لا توجد مستندات مرفقة بعد. انقر على "إرفاق مستند جديد" لرفع المخططات والعقود.
                </div>
              ) : (
                <div className="space-y-2">
                  {project.documents.map((doc) => {
                    const isSelected = selectedDoc?.id === doc.id;
                    return (
                      <div
                        key={doc.id}
                        onClick={() => setSelectedDoc(doc)}
                        className={`p-3 rounded-xl border cursor-pointer transition-colors text-xs ${
                          isSelected
                            ? 'bg-white dark:bg-[#162033] border-[#B48A3E] dark:border-[#C9A24D] shadow-xs text-slate-900 dark:text-white'
                            : 'bg-white/70 dark:bg-[#111A2E] border-slate-200 dark:border-[#223049] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-[#324464]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileCheck
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-[#B48A3E] dark:text-[#C9A24D]' : 'text-slate-400'
                              }`}
                            />
                            <div className="font-bold truncate">{doc.title}</div>
                          </div>

                          {confirmDeleteDocId === doc.id ? (
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteDocument(project.id, doc.id);
                                  setConfirmDeleteDocId(null);
                                  if (selectedDoc?.id === doc.id) {
                                    setSelectedDoc(null);
                                  }
                                }}
                                className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                              >
                                حذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDocId(null)}
                                className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-[#1B263B] text-slate-700 dark:text-slate-300 text-[10px] cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteDocId(doc.id);
                              }}
                              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                              title="حذف المستند"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-[#1E2B45]">
                          <span>{categoryLabels[doc.category] || doc.category}</span>
                          <span className="font-mono">{doc.fileSize}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-[#223049]">
              <Button variant="outline" size="sm" className="w-full" icon={<Upload className="w-3.5 h-3.5" />} onClick={() => setIsUploading(true)}>
                إرفاق ملف جديد
              </Button>
            </div>
          </div>

          {/* Canvas Area */}
          <div className="flex-1 flex flex-col bg-slate-100 dark:bg-[#0B1220] overflow-hidden">
            {/* Toolbar */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400">التكبير:</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.max(50, prev - 15))}
                  className="p-1.5 rounded bg-slate-100 dark:bg-[#1B263B] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#24324A] cursor-pointer"
                  title="تصغير"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-slate-900 dark:text-white font-semibold w-12 text-center tabular-nums">
                  {zoomLevel}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.min(200, prev + 15))}
                  className="p-1.5 rounded bg-slate-100 dark:bg-[#1B263B] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#24324A] cursor-pointer"
                  title="تكبير"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((prev) => (prev + 90) % 360)}
                  className="p-1.5 ms-1 rounded bg-slate-100 dark:bg-[#1B263B] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#24324A] cursor-pointer"
                  title="تدوير"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {selectedDoc && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={<Layers className="w-3.5 h-3.5" />}
                    onClick={() => setIsEngineeringViewerOpen(true)}
                  >
                    عارض PDF وحصر الكميات
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    loading={isExportingPdf}
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={() => handleDownloadDocument(selectedDoc)}
                  >
                    {isExportingPdf ? 'جارِ التصدير...' : 'تصدير PDF'}
                  </Button>
                  <Button variant="emerald" size="xs" icon={<Printer className="w-3.5 h-3.5" />} onClick={handlePrintDocument}>
                    طباعة المستند
                  </Button>
                </div>
              )}
            </div>

            {/* White Paper Preview */}
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center">
              {selectedDoc ? (
                <div
                  id="printable-document-canvas"
                  className="print-page bg-white text-slate-900 rounded-lg shadow-xl p-10 max-w-3xl w-full transition-transform duration-200 border border-slate-300 min-h-[600px] flex flex-col justify-between relative overflow-hidden"
                  style={{
                    transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                    transformOrigin: 'center center',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between pb-4 border-b-2 border-slate-900">
                      <div>
                        <div className="text-xl font-black text-slate-900">منظومة بنيان - إدارة المشاريع الإنشائية</div>
                        <div className="text-xs font-bold text-slate-600 mt-0.5">
                          BUNYAN CONTRACTING & ARCHITECTURAL CONSULTING
                        </div>
                      </div>
                      <div className="text-right text-xs">
                        <div className="font-bold font-mono text-slate-800">DOC-ID: {selectedDoc.id}</div>
                        <div className="text-[10px] text-slate-500">{selectedDoc.uploadDate}</div>
                      </div>
                    </div>

                    <div className="my-6 p-4 rounded-lg bg-slate-100 border border-slate-200 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 font-bold">اسم المستند: </span>
                        <span className="font-black text-slate-900">{selectedDoc.title}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold">التصنيف: </span>
                        <span className="font-bold text-slate-800">{categoryLabels[selectedDoc.category] || selectedDoc.category}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold">المشروع: </span>
                        <span className="font-bold text-slate-900">{project.name} ({project.code})</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold">رخصة البناء: </span>
                        <span className="font-mono font-bold text-slate-800">{project.permitNumber}</span>
                      </div>
                    </div>

                    {isResolvingDoc ? (
                      <div className="border-2 border-slate-200 rounded-lg p-8 bg-slate-50 my-4 flex flex-col items-center justify-center min-h-[280px] gap-3 text-slate-600">
                        <Loader2 className="w-7 h-7 animate-spin text-slate-700" />
                        <div className="text-xs font-bold">جارٍ استرجاع بيانات الملف من التخزين الآمن...</div>
                      </div>
                    ) : (resolvedPreviewUrl || sanitizeDocumentPreviewUrl(selectedDoc.url)) &&
                      ((resolvedPreviewUrl || selectedDoc.url || '').startsWith('data:image/') ||
                        /\.(png|jpe?g|webp|gif)$/i.test(selectedDoc.fileName)) ? (
                      <div className="border-2 border-slate-300 rounded-lg p-3 bg-slate-50 my-4 flex flex-col items-center justify-center min-h-[280px]">
                        <img
                          src={resolvedPreviewUrl || sanitizeDocumentPreviewUrl(selectedDoc.url) || ''}
                          alt={selectedDoc.title}
                          className="max-h-[380px] w-auto object-contain rounded border border-slate-200"
                        />
                        <div className="text-[11px] text-slate-500 mt-2 font-mono">
                          {selectedDoc.fileName} · {selectedDoc.fileSize}
                        </div>
                      </div>
                    ) : (resolvedPreviewUrl || resolvedDocBytes || sanitizeDocumentPreviewUrl(selectedDoc.url)) &&
                      ((resolvedPreviewUrl || selectedDoc.url || '').startsWith('data:application/pdf') ||
                        /\.pdf$/i.test(selectedDoc.fileName)) ? (
                      <div className="border-2 border-slate-300 rounded-lg p-4 bg-slate-50 my-4 flex flex-col items-center justify-center min-h-[320px] gap-3">
                        {resolvedPreviewUrl ? (
                          <iframe
                            src={resolvedPreviewUrl}
                            title={selectedDoc.title}
                            className="w-full h-[320px] rounded border border-slate-200 bg-white"
                          />
                        ) : (
                          <div className="no-print text-center py-6 px-4 space-y-3">
                            <div className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
                              بيانات ملف PDF الأصلية ({selectedDoc.fileName}) غير متوفرة في هذا المتصفح لأنها رُفعت في جلسة محلية سابقة.
                            </div>
                            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1220] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5" />
                              <span>إعادة ربط الملف (PDF / صورة) وحفظه سحابياً</span>
                              <input
                                type="file"
                                accept=".pdf,image/*"
                                onChange={handleReattachMissingFile}
                                className="hidden"
                              />
                            </label>
                            {reattachStatus && <div className="text-[11px] font-semibold text-emerald-700">{reattachStatus}</div>}
                          </div>
                        )}
                        <div className="no-print flex items-center gap-2">
                          <Button variant="primary" size="xs" icon={<Layers className="w-3.5 h-3.5" />} onClick={() => setIsEngineeringViewerOpen(true)}>
                            فتح الملف في عارض PDF وحصر الكميات
                          </Button>
                        </div>
                      </div>
                    ) : extractIdbDocId(selectedDoc.url) && !resolvedPreviewUrl && !resolvedDocBytes ? (
                      <div className="border-2 border-amber-300 rounded-lg p-6 bg-amber-50/70 my-4 flex flex-col items-center justify-center min-h-[240px] gap-3 text-center">
                        <div className="text-xs font-bold text-amber-800">
                          الملف المرفق ({selectedDoc.fileName}) محفوظ بمعرّف محلي غير متاح حالياً في هذا المتصفح.
                        </div>
                        <label className="no-print inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1220] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>إعادة ربط الملف (PDF / صورة)</span>
                          <input
                            type="file"
                            accept=".pdf,image/*"
                            onChange={handleReattachMissingFile}
                            className="hidden"
                          />
                        </label>
                        {reattachStatus && <div className="text-[11px] font-semibold text-emerald-700">{reattachStatus}</div>}
                      </div>
                    ) : (
                      <div className="border-2 border-slate-300 rounded-lg p-6 bg-slate-50 my-4 flex flex-col items-center justify-center min-h-[280px]">
                        <svg viewBox="0 0 400 220" className="w-full max-w-md">
                          <defs>
                            <pattern id="docGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#cbd5e1" strokeWidth="0.5" />
                            </pattern>
                          </defs>
                          <rect width="400" height="220" fill="url(#docGrid)" />
                          <rect x="30" y="20" width="340" height="180" fill="none" stroke="#0f172a" strokeWidth="2" />
                          <rect x="50" y="40" width="140" height="140" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                          <text x="120" y="115" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="bold">
                            مخطط الطابق الأرضي
                          </text>
                          <rect x="210" y="40" width="140" height="140" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" />
                          <text x="280" y="115" textAnchor="middle" fill="#475569" fontSize="12" fontWeight="bold">
                            المسقط الإنشائي
                          </text>
                        </svg>
                        <div className="text-[11px] text-slate-500 mt-3 font-mono">
                          الملف: {selectedDoc.fileName} · معتمد ومطابق لكود بناء الشارقة SBC
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t-2 border-slate-900 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-800">الاستشاري الهندسي المشرف</div>
                      <div className="text-[10px] text-slate-500">{project.consultantOffice}</div>
                    </div>
                    <div className="border border-emerald-700 text-emerald-800 rounded px-3 py-1 font-bold text-[10px] uppercase text-center">
                      <div>CERTIFIED & APPROVED</div>
                      <div className="font-mono text-[9px]">{selectedDoc.uploadDate}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-500 dark:text-slate-400">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-40" />
                  <p className="text-xs">اختر مستنداً من القائمة الجانبية أو قم بإرفاق مستند جديد للمعاينة.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upload New Document Overlay */}
        {isUploading && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] shadow-2xl p-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#223049]">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
                  <span>إرفاق مستند هندسي للمشروع</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setIsUploading(false)}
                  className="text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitNewDocument} className="mt-4 space-y-3.5">
                <Input
                  label="اسم أو عنوان المستند"
                  required
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="مثال: المخطط الإنشائي المعتمد - القواعد"
                />

                <Select
                  label="تصنيف المستند الهندسي"
                  value={newDocCategory}
                  onChange={(e) => setNewDocCategory(e.target.value as ProjectDocument['category'])}
                >
                  <option value="architectural">مخططات معمارية</option>
                  <option value="structural">حسابات إنشائية</option>
                  <option value="mep">كهروميكانيك MEP</option>
                  <option value="permit">رخص وتصاريح بناء</option>
                  <option value="contract">عقود واتفاقيات</option>
                  <option value="inspection">تقارير فحص وتربة</option>
                  <option value="financial">مستخلصات وفواتير</option>
                </Select>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    اختر الملف (PDF, CAD, DOCX, IMG)
                  </label>
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="w-full h-9.5 rounded-lg border border-slate-300 dark:border-[#2B3B58] bg-white dark:bg-[#0E1729] px-2 py-1.5 text-xs text-slate-600 dark:text-slate-300"
                  />
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-[#223049] flex items-center justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setIsUploading(false)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant="gold" size="sm">
                    حفظ وإرفاق
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Engineering PDF Viewer Overlay */}
        {isEngineeringViewerOpen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#0B1220]">
            <div className="h-12 bg-white dark:bg-[#111A2E] border-b border-slate-200 dark:border-[#223049] px-4 flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white shrink-0">
              <span>عارض PDF الهندسي المتقدم وحساب الكميات — {project.name}</span>
              <Button variant="outline" size="xs" icon={<X className="w-3.5 h-3.5" />} onClick={() => setIsEngineeringViewerOpen(false)}>
                إغلاق
              </Button>
            </div>
            <div className="flex-1 overflow-hidden">
              <Suspense
                fallback={
                  <div className="h-full w-full flex flex-col items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <Loader2 className="w-6 h-6 animate-spin text-[#B48A3E] dark:text-[#C9A24D]" />
                    <span className="font-semibold">جارٍ تحميل عارض PDF الهندسي...</span>
                  </div>
                }
              >
                <EngineeringPdfViewer
                  initialPdfSource={
                    resolvedDocBytes ||
                    (selectedDoc?.url && !selectedDoc.url.startsWith('idb://') ? selectedDoc.url : null)
                  }
                  initialFileName={selectedDoc?.fileName || (selectedDoc?.title ? `${selectedDoc.title}.pdf` : undefined)}
                  projectId={project.id}
                  documentId={selectedDoc?.id}
                  onClose={() => setIsEngineeringViewerOpen(false)}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
