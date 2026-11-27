import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Project, ProjectStatus, ProjectType } from '../../types';
import { DocumentViewerModal } from '../documents/DocumentViewerModal';
import {
  extractProjectFilterOptions,
  filterAndSortProjects,
  computeProjectPortfolioSummary,
  ProjectSortOption,
} from '../../lib/projectPortfolioHelpers';
import {
  Button,
  Card,
  Input,
  Select,
  DataTable,
  DataTableColumn,
  Drawer,
  StatusIndicator,
  EmptyState,
  ConfirmDialog,
  TableSkeleton,
} from '../ui';
import {
  Building2,
  Plus,
  FileCode,
  Download,
  Search,
  Phone,
  User,
  MapPin,
  FileText,
  Box,
  Trash2,
  Edit,
  Layers,
  Sparkles,
  Printer,
  LayoutGrid,
  Table2,
  RotateCcw,
} from 'lucide-react';

interface ProjectsModuleProps {
  onOpenAddModal: () => void;
  onOpenEditModal: (project: Project) => void;
  onOpenJsonImportModal: () => void;
}

export const ProjectsModule: React.FC<ProjectsModuleProps> = ({
  onOpenAddModal,
  onOpenEditModal,
  onOpenJsonImportModal,
}) => {
  const {
    t,
    language,
    projects,
    isProjectsLoading,
    deleteProject,
    setSelectedProject,
    setActiveTab,
    addProjectDocument,
    deleteProjectDocument,
    exportProjectsToJson,
    downloadStandardJsonTemplate,
    seedAllOngoingProjectsFromBackup,
  } = useApp();

  const isRtl = language === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const [isSeeding, setIsSeeding] = useState(false);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedLocationFilter, setSelectedLocationFilter] = useState<string>('all');
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<ProjectSortOption>('default');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [activeProjectDrawer, setActiveProjectDrawer] = useState<Project | null>(null);
  const [viewingDocProject, setViewingDocProject] = useState<Project | null>(null);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);

  const liveActiveProjectDrawer = activeProjectDrawer
    ? projects.find((p) => p.id === activeProjectDrawer.id) || null
    : null;
  const liveViewingDocProject = viewingDocProject
    ? projects.find((p) => p.id === viewingDocProject.id) || null
    : null;

  const filterOptions = useMemo(() => extractProjectFilterOptions(projects), [projects]);

  const filteredProjects = useMemo(
    () =>
      filterAndSortProjects(projects, {
        searchQuery,
        status: selectedStatusFilter,
        projectType: selectedTypeFilter,
        location: selectedLocationFilter,
        client: selectedClientFilter,
        sortBy,
      }),
    [
      projects,
      searchQuery,
      selectedStatusFilter,
      selectedTypeFilter,
      selectedLocationFilter,
      selectedClientFilter,
      sortBy,
    ]
  );

  const summary = useMemo(
    () => computeProjectPortfolioSummary(filteredProjects),
    [filteredProjects]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedStatusFilter !== 'all' ||
    selectedTypeFilter !== 'all' ||
    selectedLocationFilter !== 'all' ||
    selectedClientFilter !== 'all' ||
    sortBy !== 'default';

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedStatusFilter('all');
    setSelectedTypeFilter('all');
    setSelectedLocationFilter('all');
    setSelectedClientFilter('all');
    setSortBy('default');
  };

  const renderStatus = (status: ProjectStatus) => {
    switch (status) {
      case 'under_construction':
        return <StatusIndicator tone="info" label={t.statusUnderConstruction} />;
      case 'permitting':
        return <StatusIndicator tone="warning" label={t.statusPermitting} />;
      case 'completed':
        return <StatusIndicator tone="success" label={t.statusCompleted} />;
      case 'suspended':
        return <StatusIndicator tone="danger" label={t.statusSuspended} />;
    }
  };

  const getTypeLabel = (type: ProjectType) => {
    switch (type) {
      case 'villa':
        return t.typeVilla;
      case 'commercial_tower':
        return t.typeCommercialTower;
      case 'residential_complex':
        return t.typeResidentialComplex;
      case 'warehouse':
        return t.typeWarehouse;
      case 'infrastructure':
        return t.typeInfrastructure;
      case 'institutional':
        return t.typeInstitutional;
    }
  };

  const openDetailsDrawer = (project: Project) => {
    setSelectedProject(project);
    setActiveProjectDrawer(project);
  };

  const tableColumns: DataTableColumn<Project>[] = [
    {
      key: 'code',
      header: t.projectCode,
      render: (p) => (
        <span className="font-mono font-bold text-[#9C742E] dark:text-[#C9A24D]">{p.code}</span>
      ),
    },
    {
      key: 'name',
      header: isRtl ? 'المشروع والمالك' : 'Project & Owner',
      render: (p) => (
        <div className="min-w-0">
          <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[260px]">
            {isRtl ? p.name : p.nameEn || p.name}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
            {p.ownerName || '—'} · {getTypeLabel(p.projectType)}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: isRtl ? 'الحالة' : 'Status',
      render: (p) => renderStatus(p.status),
    },
    {
      key: 'progress',
      header: t.actualProgress,
      align: 'end',
      render: (p) => (
        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
          {p.actualProgress}%
        </span>
      ),
    },
    {
      key: 'budget',
      header: t.budget,
      align: 'end',
      render: (p) => (
        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
          {p.approvedBudget > 0 ? p.approvedBudget.toLocaleString() : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: t.actions,
      align: 'end',
      render: (p) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="xs"
            title={t.tabBim3D}
            aria-label={t.tabBim3D}
            icon={<Box className="w-3.5 h-3.5" />}
            onClick={() => {
              setSelectedProject(p);
              setActiveTab('bim3d');
            }}
          />
          <Button
            variant="ghost"
            size="xs"
            title={isRtl ? 'المستندات' : 'Documents'}
            aria-label={isRtl ? 'المستندات' : 'Documents'}
            icon={<FileText className="w-3.5 h-3.5" />}
            onClick={() => {
              setSelectedProject(p);
              setViewingDocProject(p);
            }}
          />
          <Button
            variant="ghost"
            size="xs"
            title={t.editProject}
            aria-label={t.editProject}
            icon={<Edit className="w-3.5 h-3.5" />}
            onClick={() => {
              setSelectedProject(p);
              onOpenEditModal(p);
            }}
          />
          <Button variant="outline" size="xs" onClick={() => openDetailsDrawer(p)}>
            {t.viewDetails}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <Card>
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t.tabProjects}</h1>
              <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                ({projects.length})
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isRtl
                ? 'إدارة متكاملة لبيانات الملاك، الاستشاريين، الرخص البلدية، ونسب الإنجاز الفعلي'
                : 'Complete management of owners, consultants, municipal permits, and physical progress'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={isSeeding}
              icon={<Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              onClick={async () => {
                setIsSeeding(true);
                await seedAllOngoingProjectsFromBackup();
                setIsSeeding(false);
              }}
            >
              {isSeeding
                ? isRtl
                  ? 'جارِ الاعتماد...'
                  : 'Loading...'
                : isRtl
                ? 'اعتماد الـ 35 مشروعاً'
                : 'Load 35 Projects'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={downloadStandardJsonTemplate}
            >
              <span className="hidden md:inline">{t.downloadSampleTemplate}</span>
              <span className="md:hidden">JSON</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={<FileCode className="w-3.5 h-3.5" />}
              onClick={onOpenJsonImportModal}
            >
              {t.importJsonBtn}
            </Button>

            {projects.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                onClick={exportProjectsToJson}
              >
                {t.exportProjectsJson}
              </Button>
            )}

            <Button variant="gold" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={onOpenAddModal}>
              {t.addNewProject}
            </Button>
          </div>
        </div>
      </Card>

      {isProjectsLoading && projects.length === 0 ? (
        <TableSkeleton rows={6} cols={5} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title={t.noProjectsYet}
          description={t.noProjectsDesc}
          action={
            <>
              <Button variant="primary" size="md" icon={<Plus className="w-4 h-4" />} onClick={onOpenAddModal}>
                {t.addFirstProject}
              </Button>
              <Button variant="outline" size="md" icon={<FileCode className="w-4 h-4" />} onClick={onOpenJsonImportModal}>
                {t.importJsonBtn}
              </Button>
              <Button
                variant="secondary"
                size="md"
                loading={isSeeding}
                icon={<Sparkles className="w-4 h-4" />}
                onClick={async () => {
                  setIsSeeding(true);
                  await seedAllOngoingProjectsFromBackup();
                  setIsSeeding(false);
                }}
              >
                {isRtl ? 'اعتماد الـ 35 مشروعاً المرفقة' : 'Load 35 Projects'}
              </Button>
            </>
          }
        />
      ) : (
        <>
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card padding="sm">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {isRtl ? 'المشاريع المطابقة' : 'Matching Projects'}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {summary.totalCount}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {isRtl
                    ? `نشط ${summary.activeCount} · منجز ${summary.completedCount}`
                    : `${summary.activeCount} active · ${summary.completedCount} done`}
                </span>
              </div>
            </Card>

            <Card padding="sm">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {isRtl ? 'متوسط الإنجاز الفعلي' : 'Average Actual Progress'}
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {summary.avgProgress}%
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {isRtl ? `تراخيص ${summary.permittingCount}` : `${summary.permittingCount} permitting`}
                </span>
              </div>
            </Card>

            <Card padding="sm">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t.kpiTotalBudget}
              </div>
              <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white truncate">
                {summary.totalBudget.toLocaleString()}{' '}
                <span className="text-[11px] font-normal text-slate-500">AED</span>
              </div>
            </Card>

            <Card padding="sm">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {isRtl ? 'المستخلصات والمحصل' : 'Invoiced & Paid'}
              </div>
              <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 truncate">
                {summary.totalInvoiced.toLocaleString()}{' '}
                <span className="text-[11px] font-normal text-slate-500">AED</span>
              </div>
            </Card>
          </div>

          {/* Multi-Criteria Filter Bar & View Toggle */}
          <Card padding="sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
              <div className="sm:col-span-2 lg:col-span-4">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                  startIcon={<Search className="w-4 h-4" />}
                />
              </div>

              <div className="lg:col-span-2">
                <Select
                  aria-label={t.allStatuses}
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                >
                  <option value="all">{t.allStatuses}</option>
                  <option value="under_construction">{t.statusUnderConstruction}</option>
                  <option value="permitting">{t.statusPermitting}</option>
                  <option value="completed">{t.statusCompleted}</option>
                  <option value="suspended">{t.statusSuspended}</option>
                </Select>
              </div>

              <div className="lg:col-span-2">
                <Select
                  aria-label={t.allTypes}
                  value={selectedTypeFilter}
                  onChange={(e) => setSelectedTypeFilter(e.target.value)}
                >
                  <option value="all">{t.allTypes}</option>
                  <option value="villa">{t.typeVilla}</option>
                  <option value="commercial_tower">{t.typeCommercialTower}</option>
                  <option value="residential_complex">{t.typeResidentialComplex}</option>
                  <option value="warehouse">{t.typeWarehouse}</option>
                  <option value="infrastructure">{t.typeInfrastructure}</option>
                  <option value="institutional">{t.typeInstitutional}</option>
                </Select>
              </div>

              <div className="lg:col-span-2">
                <Select
                  aria-label={isRtl ? 'الموقع / المنطقة' : 'Location'}
                  value={selectedLocationFilter}
                  onChange={(e) => setSelectedLocationFilter(e.target.value)}
                >
                  <option value="all">{isRtl ? 'جميع المناطق' : 'All Locations'}</option>
                  {filterOptions.locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="lg:col-span-2">
                <Select
                  aria-label={isRtl ? 'المالك / العميل' : 'Client / Owner'}
                  value={selectedClientFilter}
                  onChange={(e) => setSelectedClientFilter(e.target.value)}
                >
                  <option value="all">{isRtl ? 'جميع الملاك' : 'All Owners'}</option>
                  {filterOptions.clients.map((client) => (
                    <option key={client} value={client}>
                      {client}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-[#1E2B45] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-48">
                  <Select
                    aria-label={isRtl ? 'ترتيب المشاريع' : 'Sort projects'}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as ProjectSortOption)}
                  >
                    <option value="default">{isRtl ? 'الترتيب الافتراضي للسجل' : 'Default Registry Order'}</option>
                    <option value="progress_desc">{isRtl ? 'الأعلى إنجازاً' : 'Highest Progress'}</option>
                    <option value="progress_asc">{isRtl ? 'الأقل إنجازاً' : 'Lowest Progress'}</option>
                    <option value="budget_desc">{isRtl ? 'الأعلى ميزانية' : 'Highest Budget'}</option>
                    <option value="budget_asc">{isRtl ? 'الأقل ميزانية' : 'Lowest Budget'}</option>
                    <option value="name_asc">{isRtl ? 'الاسم أبجدياً' : 'Name (A-Z)'}</option>
                    <option value="newest">{isRtl ? 'الأحدث تاريخاً' : 'Newest First'}</option>
                  </Select>
                </div>

                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={resetAllFilters}
                  >
                    {isRtl ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                  </Button>
                )}
              </div>

              <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title={isRtl ? 'عرض البطاقات' : 'Card Grid'}
                  aria-label={isRtl ? 'عرض البطاقات' : 'Card Grid'}
                  aria-pressed={viewMode === 'grid'}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  title={isRtl ? 'عرض الجدول' : 'Table View'}
                  aria-label={isRtl ? 'عرض الجدول' : 'Table View'}
                  aria-pressed={viewMode === 'table'}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-[#1B263B] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  <Table2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </Card>

          {filteredProjects.length === 0 ? (
            <EmptyState
              icon={<Search className="w-6 h-6" />}
              title={isRtl ? 'لا توجد مشاريع مطابقة لمعايير البحث' : 'No projects match your active filters'}
              description={
                isRtl
                  ? 'جرّب تعديل كلمات البحث أو إعادة ضبط فلاتر الحالة والمنطقة والمالك لعرض كافة المشاريع.'
                  : 'Try adjusting your search query or reset status, location, and owner filters.'
              }
              action={
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={resetAllFilters}
                >
                  {isRtl ? 'عرض كافة المشاريع' : 'Show All Projects'}
                </Button>
              }
            />
          ) : viewMode === 'table' ? (
            <DataTable
              columns={tableColumns}
              data={filteredProjects}
              rowKey={(p) => p.id}
              onRowClick={openDetailsDrawer}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredProjects.map((project) => (
                <Card key={project.id} className="flex flex-col justify-between gap-4">
                  {/* Top Meta + Title + Status */}
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-bold text-[#9C742E] dark:text-[#C9A24D]">
                            {project.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{getTypeLabel(project.projectType)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.category}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                          {isRtl ? project.name : project.nameEn || project.name}
                        </h3>
                      </div>
                      {renderStatus(project.status)}
                    </div>

                    {/* Owner & Consultant Hairline Section */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E2B45] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">{t.owner}</div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {project.ownerName || (isRtl ? '— (بانتظار التعديل)' : '— (TBD)')}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span dir="ltr">{project.ownerPhone || '—'}</span>
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">{t.consultant}</div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{project.consultantOffice || (isRtl ? 'غير محدد' : 'Not specified')}</span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span dir="ltr">{project.consultantPhone || '—'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Location & Permit */}
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-[#1E2B45] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#B48A3E] dark:text-[#C9A24D]" />
                        <span>
                          {project.gisData.sectorName} ({project.gisData.plotNumber} / {project.gisData.basinNumber})
                        </span>
                      </span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {t.permitNo}: {project.permitNumber || '—'}
                      </span>
                    </div>

                    {/* Progress */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">{t.actualProgress}</span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {project.actualProgress}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#1B263B] overflow-hidden">
                        <div
                          className="h-full bg-[#0B1220] dark:bg-[#C9A24D] rounded-full transition-all duration-300"
                          style={{ width: `${project.actualProgress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                        <span>{t.plannedProgress}: {project.plannedProgress}%</span>
                        <span>{project.startDate}</span>
                      </div>
                    </div>

                    {/* Financials Strip */}
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-[#1E2B45] grid grid-cols-3 gap-2 text-center">
                      <div>
                        <div className="text-[11px] text-slate-400">{t.budget}</div>
                        <div className="text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                          {project.approvedBudget > 0 ? project.approvedBudget.toLocaleString() : '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400">{t.invoiced}</div>
                        <div className="text-xs font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                          {project.invoicedAmount.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400">{t.remaining}</div>
                        <div className="text-xs font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400 mt-0.5">
                          {(project.approvedBudget - project.invoicedAmount).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-3 border-t border-slate-200 dark:border-[#223049] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="xs"
                        title={t.tabBim3D}
                        aria-label={t.tabBim3D}
                        icon={<Box className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSelectedProject(project);
                          setActiveTab('bim3d');
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="xs"
                        title={t.tabGis}
                        aria-label={t.tabGis}
                        icon={<MapPin className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSelectedProject(project);
                          setActiveTab('gis');
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="xs"
                        title={t.tabReports}
                        aria-label={t.tabReports}
                        icon={<Printer className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSelectedProject(project);
                          setActiveTab('reports');
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="xs"
                        icon={<FileText className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSelectedProject(project);
                          setViewingDocProject(project);
                        }}
                      >
                        {isRtl ? `المستندات (${project.documents?.length || 0})` : `Docs (${project.documents?.length || 0})`}
                      </Button>

                      <Button
                        variant="secondary"
                        size="xs"
                        icon={<Edit className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSelectedProject(project);
                          onOpenEditModal(project);
                        }}
                      >
                        {isRtl ? 'تعديل' : 'Edit'}
                      </Button>

                      <Button variant="primary" size="xs" onClick={() => openDetailsDrawer(project)}>
                        {t.viewDetails}
                      </Button>

                      <Button
                        variant="ghost"
                        size="xs"
                        title={t.deleteProject}
                        aria-label={t.deleteProject}
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setConfirmDeleteProjectId(project.id)}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Project Detail Drawer */}
      <Drawer
        isOpen={Boolean(liveActiveProjectDrawer)}
        onClose={() => setActiveProjectDrawer(null)}
        title={liveActiveProjectDrawer?.name}
        subtitle={liveActiveProjectDrawer?.code}
        maxWidthClass="max-w-xl"
      >
        {liveActiveProjectDrawer && (
          <div className="space-y-6">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
                <span>{isRtl ? 'المراحل الإنشائية ومستويات التنفيذ' : 'Construction Phases & Progress'}</span>
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-[#1E2B45] border border-slate-200 dark:border-[#223049] rounded-xl overflow-hidden">
                {liveActiveProjectDrawer.phases.map((ph) => (
                  <div key={ph.id} className="p-3 bg-white dark:bg-[#0E1729]">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {isRtl ? ph.name : ph.nameEn || ph.name}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {ph.completionPercentage}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-[#1B263B] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0B1220] dark:bg-[#C9A24D] rounded-full"
                        style={{ width: `${ph.completionPercentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-3">
                {isRtl ? 'جدول الدفعات والمستخلصات المرحلية' : 'Interim Payment Milestones'}
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-[#1E2B45] border border-slate-200 dark:border-[#223049] rounded-xl overflow-hidden">
                {liveActiveProjectDrawer.paymentMilestones.map((pm) => (
                  <div key={pm.id} className="p-3 bg-white dark:bg-[#0E1729] flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{pm.title}</div>
                      <div className="text-[11px] font-mono text-slate-500">{pm.percentage}%</div>
                    </div>
                    <div className="text-end">
                      <div className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {pm.amount.toLocaleString()} AED
                      </div>
                      <StatusIndicator
                        tone={pm.status === 'paid' ? 'success' : 'neutral'}
                        label={pm.status === 'paid' ? (isRtl ? 'تم الصرف' : 'Paid') : isRtl ? 'مستحق' : 'Pending'}
                        compact
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-[#223049] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Edit className="w-3.5 h-3.5" />}
                  onClick={() => {
                    const prj = liveActiveProjectDrawer;
                    setSelectedProject(prj);
                    setActiveProjectDrawer(null);
                    onOpenEditModal(prj);
                  }}
                >
                  {t.editProject}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<FileText className="w-3.5 h-3.5" />}
                  onClick={() => setViewingDocProject(liveActiveProjectDrawer)}
                >
                  {isRtl ? `المستندات (${liveActiveProjectDrawer.documents?.length || 0})` : `Documents (${liveActiveProjectDrawer.documents?.length || 0})`}
                </Button>
              </div>
              <Button
                variant="gold"
                size="sm"
                icon={<Box className="w-3.5 h-3.5" />}
                onClick={() => {
                  setSelectedProject(liveActiveProjectDrawer);
                  setActiveTab('bim3d');
                  setActiveProjectDrawer(null);
                }}
              >
                BIM 3D
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteProjectId)}
        onClose={() => setConfirmDeleteProjectId(null)}
        onConfirm={() => {
          if (confirmDeleteProjectId) {
            deleteProject(confirmDeleteProjectId);
            if (activeProjectDrawer?.id === confirmDeleteProjectId) setActiveProjectDrawer(null);
            if (viewingDocProject?.id === confirmDeleteProjectId) setViewingDocProject(null);
          }
        }}
        title={t.deleteProject}
        description={t.confirmDelete}
        confirmLabel={isRtl ? 'تأكيد الحذف' : 'Delete Project'}
        cancelLabel={t.cancel}
      />

      {/* Interactive PDF & Document Viewer Modal */}
      <DocumentViewerModal
        isOpen={Boolean(liveViewingDocProject)}
        onClose={() => setViewingDocProject(null)}
        project={liveViewingDocProject}
        onAttachDocument={addProjectDocument}
        onDeleteDocument={deleteProjectDocument}
      />
    </div>
  );
};
