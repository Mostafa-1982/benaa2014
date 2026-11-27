/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { CommandCenter } from './components/dashboard/CommandCenter';
import { ProjectsModule } from './components/projects/ProjectsModule';
import { DocumentsHub } from './components/documents/DocumentsHub';
import { NotificationsView } from './components/notifications/NotificationsView';
import { ProjectFormModal } from './components/projects/ProjectFormModal';
import { JsonImportExportModal } from './components/projects/JsonImportExportModal';
import { GovernmentPortal } from './components/government/GovernmentPortal';
import { LoginScreen } from './components/auth/LoginScreen';
import { BackupSyncModal } from './components/backup/BackupSyncModal';
import { buildRealEngineeringNotifications } from './lib/notificationsHelper';
import { OfflineIndicator } from './components/common/PWAInstallButton';
import { MetallicLogo } from './components/common/MetallicLogo';
import { Project } from './types';
import { Loader2 } from 'lucide-react';

const FinancialSummaryView = React.lazy(() =>
  import('./components/financials/FinancialSummaryView').then((m) => ({
    default: m.FinancialSummaryView,
  }))
);
const BimViewer3D = React.lazy(() =>
  import('./components/bim/BimViewer3D').then((m) => ({ default: m.BimViewer3D }))
);
const GisPlotExplorer = React.lazy(() =>
  import('./components/gis/GisPlotExplorer').then((m) => ({
    default: m.GisPlotExplorer,
  }))
);
const ReportsEngine = React.lazy(() =>
  import('./components/reports/ReportsEngine').then((m) => ({
    default: m.ReportsEngine,
  }))
);
const TakeoffModule = React.lazy(() =>
  import('./components/takeoff/TakeoffModule').then((m) => ({
    default: m.TakeoffModule,
  }))
);

const ModuleLoadingFallback: React.FC<{ isRtl: boolean }> = ({ isRtl }) => (
  <div
    role="status"
    aria-live="polite"
    className="min-h-[380px] flex flex-col items-center justify-center gap-3.5 rounded-2xl border border-slate-200 dark:border-[#1E2B45] bg-white/90 dark:bg-[#0D1526]/90 p-8 text-slate-700 dark:text-slate-200"
  >
    <MetallicLogo size="lg" showSubtitle={false} collapsed={true} />
    <div className="flex items-center gap-2">
      <Loader2 className="w-4 h-4 text-slate-500 dark:text-slate-300 animate-spin" />
      <span className="text-sm font-semibold">
        {isRtl ? 'جارِ تحميل الوحدة الهندسية...' : 'Loading engineering module...'}
      </span>
    </div>
  </div>
);

const SIDEBAR_COLLAPSED_KEY = 'bunyan_sidebar_collapsed_v1';

const MainAppLayout: React.FC = () => {
  const {
    activeTab,
    isAuthenticated,
    t,
    language,
    projects,
    governmentTransactions,
    syncStatus,
    pendingSyncCount,
  } = useApp();

  const [isAddProjectOpen, setIsAddProjectOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isJsonImportOpen, setIsJsonImportOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(isSidebarCollapsed));
    } catch {
      // ignore
    }
  }, [isSidebarCollapsed]);

  const notifications = useMemo(
    () =>
      buildRealEngineeringNotifications({
        projects,
        governmentTransactions,
        syncStatus,
        pendingSyncCount,
      }),
    [projects, governmentTransactions, syncStatus, pendingSyncCount]
  );

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  const handleOpenAddModal = () => {
    setEditingProject(null);
    setIsAddProjectOpen(true);
  };

  const handleOpenEditModal = (project: Project) => {
    setEditingProject(project);
    setIsAddProjectOpen(true);
  };

  const isWorkspaceFullBleed = activeTab === 'takeoff' || activeTab === 'bim3d';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1220] dark:text-slate-100 flex transition-colors duration-200">
      {/* Persistent Engineering Sidebar */}
      <Sidebar
        collapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        mobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onOpenBackupModal={() => setIsBackupOpen(true)}
        notificationCount={notifications.length}
      />

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Header
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onOpenBackupModal={() => setIsBackupOpen(true)}
          onOpenAddProjectModal={handleOpenAddModal}
          notifications={notifications}
        />

        <main
          className={`flex-1 w-full ${
            isWorkspaceFullBleed
              ? 'max-w-none p-2 sm:p-4'
              : 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6'
          }`}
        >
          <Suspense fallback={<ModuleLoadingFallback isRtl={language === 'ar'} />}>
            {activeTab === 'dashboard' && (
              <CommandCenter
                onOpenAddModal={handleOpenAddModal}
                onOpenJsonImportModal={() => setIsJsonImportOpen(true)}
                onOpenBackupModal={() => setIsBackupOpen(true)}
              />
            )}

            {activeTab === 'projects' && (
              <ProjectsModule
                onOpenAddModal={handleOpenAddModal}
                onOpenEditModal={handleOpenEditModal}
                onOpenJsonImportModal={() => setIsJsonImportOpen(true)}
              />
            )}

            {activeTab === 'documents' && <DocumentsHub />}

            {activeTab === 'takeoff' && <TakeoffModule />}

            {activeTab === 'bim3d' && <BimViewer3D />}

            {activeTab === 'gis' && <GisPlotExplorer />}

            {activeTab === 'government' && <GovernmentPortal />}

            {activeTab === 'financials' && <FinancialSummaryView />}

            {activeTab === 'reports' && <ReportsEngine />}

            {activeTab === 'notifications' && <NotificationsView />}
          </Suspense>
        </main>

        {!isWorkspaceFullBleed && (
          <footer className="no-print mt-auto border-t border-slate-200 dark:border-[#1E2B45] bg-white dark:bg-[#0D1526] py-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {t.brandName} · {t.companyResponsible}
              </span>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                <a href="tel:971555036016" className="hover:text-slate-900 dark:hover:text-white" dir="ltr">
                  +971 555 03 6016
                </a>
                <span aria-hidden="true">·</span>
                <a href="mailto:mjaidaa66@gmail.com" className="hover:text-slate-900 dark:hover:text-white">
                  mjaidaa66@gmail.com
                </a>
                <span aria-hidden="true">·</span>
                <span>XQHH+QW8 المدام، الشارقة</span>
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Global Modals */}
      <ProjectFormModal
        isOpen={isAddProjectOpen}
        onClose={() => {
          setIsAddProjectOpen(false);
          setEditingProject(null);
        }}
        projectToEdit={editingProject}
      />

      <JsonImportExportModal
        isOpen={isJsonImportOpen}
        onClose={() => setIsJsonImportOpen(false)}
      />

      <BackupSyncModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
      />

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppLayout />
    </AppProvider>
  );
}
