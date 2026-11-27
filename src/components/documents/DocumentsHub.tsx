import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Project, ProjectDocument } from '../../types';
import { DocumentViewerModal } from './DocumentViewerModal';
import { Button, Card, Input, Select, DataTable, EmptyState, DataTableColumn, TableSkeleton } from '../ui';
import { FileText, Search, FolderOpen, Eye, RotateCcw } from 'lucide-react';

interface FlattenedDocumentRow {
  project: Project;
  doc: ProjectDocument;
}

export const DocumentsHub: React.FC = () => {
  const { t, language, projects, isProjectsLoading, selectedProject, addProjectDocument, deleteProjectDocument } = useApp();
  const isRtl = language === 'ar';

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>(() => selectedProject?.id || 'all');
  const [viewerTarget, setViewerTarget] = useState<{ project: Project; doc: ProjectDocument | null } | null>(null);

  useEffect(() => {
    if (projectFilter !== 'all' && !projects.some((p) => p.id === projectFilter)) {
      setProjectFilter('all');
    }
  }, [projects, projectFilter]);

  const categoryLabels: Record<ProjectDocument['category'], string> = {
    architectural: isRtl ? 'مخططات معمارية' : 'Architectural Drawings',
    structural: isRtl ? 'حسابات ومخططات إنشائية' : 'Structural Engineering',
    mep: isRtl ? 'كهروميكانيك MEP' : 'MEP Services',
    permit: isRtl ? 'رخص وتصاريح بناء' : 'Permits & Licenses',
    contract: isRtl ? 'عقود واتفاقيات' : 'Contracts',
    inspection: isRtl ? 'تقارير فحص وتربة' : 'Inspection & Soil',
    financial: isRtl ? 'مستخلصات وفواتير' : 'Financial & IPCs',
  };

  const allDocs = useMemo<FlattenedDocumentRow[]>(() => {
    return projects.flatMap((project) =>
      (project.documents || []).map((doc) => ({ project, doc }))
    );
  }, [projects]);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allDocs.filter(({ project, doc }) => {
      const matchesQ =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        project.code.toLowerCase().includes(q) ||
        project.name.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'all' || doc.category === categoryFilter;
      const matchesPrj = projectFilter === 'all' || project.id === projectFilter;
      return matchesQ && matchesCat && matchesPrj;
    });
  }, [allDocs, query, categoryFilter, projectFilter]);

  const columns: DataTableColumn<FlattenedDocumentRow>[] = [
    {
      key: 'title',
      header: isRtl ? 'اسم المستند / المخطط' : 'Document Title',
      render: ({ doc }) => (
        <div className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[260px]">{doc.title}</div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
              {doc.fileName}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'project',
      header: isRtl ? 'المشروع' : 'Project',
      render: ({ project }) => (
        <div>
          <span className="font-mono text-xs font-bold text-[#9C742E] dark:text-[#C9A24D]">{project.code}</span>
          <div className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-[220px]">
            {isRtl ? project.name : project.nameEn || project.name}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: isRtl ? 'التصنيف' : 'Category',
      render: ({ doc }) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{categoryLabels[doc.category] || doc.category}</span>
      ),
    },
    {
      key: 'size',
      header: isRtl ? 'الحجم والتاريخ' : 'Size & Date',
      align: 'end',
      render: ({ doc }) => (
        <div className="font-mono text-xs tabular-nums">
          <div className="text-slate-800 dark:text-slate-200">{doc.fileSize}</div>
          <div className="text-[11px] text-slate-400">{doc.uploadDate}</div>
        </div>
      ),
    },
    {
      key: 'action',
      header: t.actions,
      align: 'end',
      render: ({ project, doc }) => (
        <Button
          variant="outline"
          size="xs"
          icon={<Eye className="w-3.5 h-3.5" />}
          onClick={() => setViewerTarget({ project, doc })}
        >
          {isRtl ? 'معاينة' : 'Open'}
        </Button>
      ),
    },
  ];

  const liveProjectForViewer = viewerTarget
    ? projects.find((p) => p.id === viewerTarget.project.id) || viewerTarget.project
    : null;

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t.tabDocuments}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isRtl
                ? `أرشيف موحد لجميع المخططات الهندسية، الرخص، والمستندات عبر ${projects.length} مشروعاً (${allDocs.length} ملفاً)`
                : `Centralized archive of engineering drawings, permits, and contracts (${allDocs.length} files)`}
            </p>
          </div>
          {projects.length > 0 && (
            <Button
              variant="gold"
              size="sm"
              onClick={() => {
                const target =
                  projects.find((p) => p.id === projectFilter) || projects[0];
                if (target) {
                  setViewerTarget({ project: target, doc: target.documents?.[0] || null });
                }
              }}
            >
              {isRtl ? 'فتح أرشيف المشروع وإرفاق ملف' : 'Open & Attach Document'}
            </Button>
          )}
        </div>
      </Card>

      {/* Filters */}
      <Card padding="sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isRtl ? 'بحث باسم الوثيقة، اسم الملف، أو كود المشروع...' : 'Search by title, filename, or project code...'}
              startIcon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="md:col-span-3">
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">{isRtl ? 'جميع التصنيفات' : 'All Categories'}</option>
              {Object.entries(categoryLabels).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
              <option value="all">{isRtl ? 'جميع المشاريع' : 'All Projects'}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {isRtl ? p.name : p.nameEn || p.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {isProjectsLoading && projects.length === 0 ? (
        <TableSkeleton rows={5} cols={5} />
      ) : (
        <DataTable
          columns={columns}
          data={filteredDocs}
          rowKey={(row) => `${row.project.id}-${row.doc.id}`}
          emptyState={
            <EmptyState
              icon={<FolderOpen className="w-6 h-6" />}
              title={isRtl ? 'لا توجد وثائق مطابقة للبحث' : 'No matching documents found'}
              description={
                isRtl
                  ? 'يمكنك إرفاق مخططات PDF أو DXF أو IFC ورخص البناء مباشرة من أي مشروع وسيتم فهرستها هنا تلقائياً.'
                  : 'Attach PDFs, drawings, or municipal permits to any project to index them here automatically.'
              }
              action={
                (query !== '' || categoryFilter !== 'all' || projectFilter !== 'all') && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setQuery('');
                      setCategoryFilter('all');
                      setProjectFilter('all');
                    }}
                  >
                    {isRtl ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                  </Button>
                )
              }
            />
          }
        />
      )}

      <DocumentViewerModal
        isOpen={Boolean(liveProjectForViewer)}
        onClose={() => setViewerTarget(null)}
        project={liveProjectForViewer}
        initialDocument={viewerTarget?.doc || null}
        onAttachDocument={addProjectDocument}
        onDeleteDocument={deleteProjectDocument}
      />
    </div>
  );
};
