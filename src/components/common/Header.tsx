import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useApp, ActiveModuleTab } from '../../context/AppContext';
import { COMPANY_PROFILE } from '../../translations';
import { EngineeringNotification } from '../../lib/notificationsHelper';
import { Modal, Button } from '../ui';
import {
  Menu,
  Search,
  Bell,
  Plus,
  ChevronRight,
  ChevronLeft,
  Building2,
  FolderPlus,
  Landmark,
  Calculator,
  Box,
  DatabaseBackup,
  Globe,
  Sun,
  Moon,
  LogOut,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  MessageCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  UserCircle2,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { MetallicLogo } from './MetallicLogo';

interface HeaderProps {
  onOpenMobileSidebar: () => void;
  onOpenBackupModal: () => void;
  onOpenAddProjectModal: () => void;
  notifications: EngineeringNotification[];
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileSidebar,
  onOpenBackupModal,
  onOpenAddProjectModal,
  notifications,
}) => {
  const {
    t,
    language,
    setLanguage,
    theme,
    toggleTheme,
    currentUser,
    logout,
    activeTab,
    setActiveTab,
    projects,
    selectedProject,
    setSelectedProject,
    governmentTransactions,
    syncStatus,
    pendingSyncCount,
  } = useApp();

  const isRtl = language === 'ar';

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenu, setOpenMenu] = useState<'quick' | 'notifications' | 'profile' | null>(null);
  const [showContactModal, setShowContactModal] = useState(false);

  const menuContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setOpenMenu(null);
      } else if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setSearchQuery('');
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const tabMeta: Record<ActiveModuleTab, { group: string; label: string }> = {
    dashboard: { group: t.navGroupExecutive, label: t.tabDashboard },
    projects: { group: t.navGroupExecutive, label: t.tabProjects },
    documents: { group: t.navGroupExecutive, label: t.tabDocuments },
    takeoff: { group: t.navGroupEngineering, label: t.tabTakeoff },
    bim3d: { group: t.navGroupSpatial, label: t.tabBim3D },
    gis: { group: t.navGroupSpatial, label: t.tabGis },
    government: { group: t.navGroupGovernance, label: t.tabGovernment },
    financials: { group: t.navGroupGovernance, label: t.tabFinancials },
    reports: { group: t.navGroupGovernance, label: t.tabReports },
    notifications: { group: t.navGroupSystem, label: t.tabNotifications },
  };

  const currentMeta = tabMeta[activeTab] || tabMeta.dashboard;
  const BreadcrumbArrow = isRtl ? ChevronLeft : ChevronRight;

  // Global search results across modules, projects, gov transactions, and documents
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedProjects = projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.nameEn || '').toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          (p.ownerName || '').toLowerCase().includes(q) ||
          (p.permitNumber || '').toLowerCase().includes(q)
      )
      .slice(0, 6);

    const matchedGov = governmentTransactions
      .filter(
        (tx) =>
          q &&
          (tx.transactionNumber.toLowerCase().includes(q) ||
            tx.projectCode.toLowerCase().includes(q) ||
            tx.serviceName.toLowerCase().includes(q) ||
            tx.projectName.toLowerCase().includes(q))
      )
      .slice(0, 4);

    const matchedDocs = q
      ? projects
          .flatMap((p) =>
            (p.documents || [])
              .filter((d) => d.title.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q))
              .map((d) => ({ project: p, doc: d }))
          )
          .slice(0, 4)
      : [];

    const allShortcuts: { id: ActiveModuleTab; label: string }[] = [
      { id: 'dashboard', label: t.tabDashboard },
      { id: 'projects', label: t.tabProjects },
      { id: 'documents', label: t.tabDocuments },
      { id: 'takeoff', label: t.tabTakeoff },
      { id: 'bim3d', label: t.tabBim3D },
      { id: 'gis', label: t.tabGis },
      { id: 'government', label: t.tabGovernment },
      { id: 'financials', label: t.tabFinancials },
      { id: 'reports', label: t.tabReports },
    ];
    const moduleShortcuts = allShortcuts.filter((m) => !q || m.label.toLowerCase().includes(q));

    return { matchedProjects, matchedGov, matchedDocs, moduleShortcuts };
  }, [searchQuery, projects, governmentTransactions, t]);

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0E1729]/95 backdrop-blur-sm border-b border-slate-200 dark:border-[#1E2B45] px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Zone 1: Mobile Menu Trigger + Breadcrumb Navigation */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden w-9 h-9 rounded-lg border border-slate-200 dark:border-[#223049] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          aria-label={t.tabDashboard}
          className="lg:hidden shrink-0 cursor-pointer"
        >
          <MetallicLogo size="sm" showSubtitle={false} collapsed={true} />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="hidden sm:inline text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium whitespace-nowrap cursor-pointer"
          >
            {currentMeta.group}
          </button>
          <BreadcrumbArrow className="hidden sm:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-bold text-slate-900 dark:text-white truncate">{currentMeta.label}</span>
          {selectedProject && activeTab !== 'dashboard' && (
            <>
              <BreadcrumbArrow className="hidden md:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="hidden md:inline font-mono text-[11px] font-semibold text-[#9C742E] dark:text-[#C9A24D] truncate max-w-[160px]">
                {selectedProject.code}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Zone 2: Global Search + Quick Actions + Notifications + Profile */}
      <div className="flex items-center gap-2 shrink-0" ref={menuContainerRef}>
        {/* Global Command Search Button */}
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setIsSearchOpen(true);
          }}
          className="h-9 px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-[#223049] bg-slate-50 hover:bg-slate-100 dark:bg-[#131D31] dark:hover:bg-[#1B263B] text-slate-500 dark:text-slate-400 flex items-center gap-2 text-xs transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline whitespace-nowrap">{t.globalSearchLabel}</span>
          <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-[#2B3B58] text-slate-500 dark:text-slate-400">
            Ctrl K
          </kbd>
        </button>

        {/* Quick Actions Dropdown */}
        <div className="relative">
          <Button
            variant="gold"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setOpenMenu((m) => (m === 'quick' ? null : 'quick'))}
          >
            <span className="hidden sm:inline">{t.quickActions}</span>
          </Button>

          {openMenu === 'quick' && (
            <div className="absolute end-0 mt-2 w-60 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] shadow-xl py-1.5 z-50">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenAddProjectModal();
                }}
                className="w-full px-3.5 py-2 text-start text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
              >
                <FolderPlus className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
                <span>{t.addNewProject}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setActiveTab('takeoff');
                }}
                className="w-full px-3.5 py-2 text-start text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>{t.tabTakeoff}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setActiveTab('bim3d');
                }}
                className="w-full px-3.5 py-2 text-start text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
              >
                <Box className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t.tabBim3D}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setActiveTab('government');
                }}
                className="w-full px-3.5 py-2 text-start text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
              >
                <Landmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{t.addGovTransaction}</span>
              </button>
              <div className="my-1 border-t border-slate-100 dark:border-[#1E2B45]" />
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenBackupModal();
                }}
                className="w-full px-3.5 py-2 text-start text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
              >
                <DatabaseBackup className="w-4 h-4 text-slate-500" />
                <span>{t.backupRestore}</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'notifications' ? null : 'notifications'))}
            aria-label={t.notificationsTitle}
            className="relative h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#223049] bg-white hover:bg-slate-50 dark:bg-[#131D31] dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="font-mono text-[11px] font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {notifications.length}
              </span>
            )}
          </button>

          {openMenu === 'notifications' && (
            <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-[#223049] flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">{t.notificationsTitle}</span>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setActiveTab('notifications');
                  }}
                  className="text-[11px] font-semibold text-[#9C742E] dark:text-[#C9A24D] hover:underline cursor-pointer"
                >
                  {isRtl ? 'عرض الكل' : 'View all'}
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E2B45]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    <span>{t.notificationsEmpty}</span>
                  </div>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        if (n.projectId) {
                          const match = projects.find((p) => p.id === n.projectId);
                          if (match) setSelectedProject(match);
                        }
                        setActiveTab(n.targetTab);
                      }}
                      className="w-full px-4 py-3 text-start hover:bg-slate-50 dark:hover:bg-[#162033] transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          n.severity === 'danger' ? 'text-rose-500' : 'text-amber-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {isRtl ? n.titleAr : n.titleEn}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {isRtl ? n.descriptionAr : n.descriptionEn}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-1">{n.timestamp}</div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* In-App PWA Install Prompt (hidden when installed or unsupported) */}
        <PWAInstallButton />

        {/* Language Quick Switch */}
        <button
          type="button"
          onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
          title={isRtl ? 'Switch to English' : 'التحويل إلى العربية'}
          className="hidden sm:flex h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#223049] bg-white hover:bg-slate-50 dark:bg-[#131D31] dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-200 items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>{t.switchLang}</span>
        </button>

        {/* Theme Quick Switch */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? t.lightMode : t.darkMode}
          aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
          className="h-9 w-9 rounded-lg border border-slate-200 dark:border-[#223049] bg-white hover:bg-slate-50 dark:bg-[#131D31] dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'profile' ? null : 'profile'))}
            className="h-9 ps-2 pe-2.5 rounded-lg border border-slate-200 dark:border-[#223049] bg-white hover:bg-slate-50 dark:bg-[#131D31] dark:hover:bg-[#1B263B] flex items-center gap-2 transition-colors cursor-pointer"
          >
            <div className="w-6 h-6 rounded-md bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 flex items-center justify-center text-xs font-bold shrink-0">
              <UserCircle2 className="w-4 h-4" />
            </div>
            <span className="hidden md:inline text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[110px] truncate">
              {isRtl ? currentUser?.name || COMPANY_PROFILE.platformNameAr : currentUser?.nameEn || COMPANY_PROFILE.platformNameEn}
            </span>
          </button>

          {openMenu === 'profile' && (
            <div className="absolute end-0 mt-2 w-64 rounded-xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-[#263552] shadow-xl py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-[#1E2B45]">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {isRtl ? currentUser?.name || COMPANY_PROFILE.platformNameAr : currentUser?.nameEn || COMPANY_PROFILE.platformNameEn}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {currentUser?.email || COMPANY_PROFILE.email}
                </div>
                <div className="text-[11px] font-medium text-[#9C742E] dark:text-[#C9A24D] mt-1">
                  {t.operatorBadge} ·{' '}
                  {syncStatus === 'offline'
                    ? isRtl
                      ? `معلق (${pendingSyncCount})`
                      : `Queued (${pendingSyncCount})`
                    : isRtl
                    ? 'سحابة متزامنة'
                    : 'Cloud Synced'}
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setShowContactModal(true);
                  }}
                  className="w-full px-4 py-2 text-start text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t.contactDetailsTitle}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenBackupModal();
                  }}
                  className="w-full px-4 py-2 text-start text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
                >
                  <DatabaseBackup className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t.backupRestore}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLanguage(language === 'ar' ? 'en' : 'ar');
                    setOpenMenu(null);
                  }}
                  className="sm:hidden w-full px-4 py-2 text-start text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B263B] flex items-center gap-2.5 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t.switchLang}</span>
                </button>
              </div>

              <div className="pt-1 border-t border-slate-100 dark:border-[#1E2B45]">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    logout();
                  }}
                  className="w-full px-4 py-2 text-start text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.logout}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Global Command Search Modal (Ctrl/Cmd + K) */}
      <Modal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        maxWidth="2xl"
        bodyClassName="p-0"
      >
        <div className="border-b border-slate-200 dark:border-[#223049] px-4 py-3 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="text-[11px] font-mono px-2 py-0.5 rounded border border-slate-200 dark:border-[#2B3B58] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {/* Quick Module Jumps */}
          {searchResults.moduleShortcuts.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {isRtl ? 'الوحدات الهندسية' : 'Platform Modules'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {searchResults.moduleShortcuts.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(m.id);
                      setIsSearchOpen(false);
                    }}
                    className="px-3 py-2 rounded-lg text-start text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 hover:bg-slate-100 dark:bg-[#162033] dark:hover:bg-[#1E2B45] transition-colors truncate cursor-pointer"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Projects */}
          {searchResults.matchedProjects.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t.tabProjects}
              </div>
              <div className="space-y-1">
                {searchResults.matchedProjects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedProject(p);
                      setActiveTab('projects');
                      setIsSearchOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162033] flex items-center justify-between gap-3 text-start transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Building2 className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {isRtl ? p.name : p.nameEn || p.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {p.ownerName || p.consultantOffice}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{p.code}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Gov Transactions */}
          {searchResults.matchedGov.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t.tabGovernment}
              </div>
              <div className="space-y-1">
                {searchResults.matchedGov.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => {
                      setActiveTab('government');
                      setIsSearchOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162033] flex items-center justify-between gap-3 text-start transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Landmark className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{tx.serviceName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{tx.projectName}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 shrink-0">{tx.transactionNumber}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matching Documents */}
          {searchResults.matchedDocs.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t.tabDocuments}
              </div>
              <div className="space-y-1">
                {searchResults.matchedDocs.map(({ project, doc }) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setSelectedProject(project);
                      setActiveTab('documents');
                      setIsSearchOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162033] flex items-center justify-between gap-3 text-start transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{doc.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {project.code} · {doc.fileName}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Modal: Company Profile & Verified Contact Information */}
      <Modal
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
        maxWidth="lg"
        title={t.contactDetailsTitle}
        subtitle={isRtl ? COMPANY_PROFILE.platformFullNameAr : COMPANY_PROFILE.platformFullNameEn}
        icon={<Building2 className="w-4 h-4" />}
        footer={
          <Button variant="primary" size="sm" onClick={() => setShowContactModal(false)}>
            {isRtl ? 'إغلاق' : 'Close'}
          </Button>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="pb-3 border-b border-slate-200 dark:border-[#223049] flex items-center gap-3">
            <MetallicLogo size="md" showSubtitle={false} collapsed={true} />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">{t.operatorBadge}</div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {isRtl ? COMPANY_PROFILE.platformFullNameAr : COMPANY_PROFILE.platformFullNameEn}
              </h4>
              <p className="text-slate-500 dark:text-slate-400 mt-1">
                {isRtl ? COMPANY_PROFILE.taglineAr : COMPANY_PROFILE.taglineEn}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Phone className="w-3.5 h-3.5" />
                <span>{t.phoneLabel}</span>
              </span>
              <a
                href="tel:971555036016"
                dir="ltr"
                className="font-mono font-semibold text-slate-900 dark:text-white hover:underline"
              >
                +971 555 03 6016
              </a>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{t.whatsappLabel}</span>
              </span>
              <a
                href={COMPANY_PROFILE.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <span>+971 50 355 9390</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" />
                <span>{t.emailLabel}</span>
              </span>
              <a
                href={`mailto:${COMPANY_PROFILE.email}`}
                className="font-mono font-semibold text-slate-900 dark:text-white hover:underline"
              >
                {COMPANY_PROFILE.email}
              </a>
            </div>

            <div className="flex items-start justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2 shrink-0">
                <MapPin className="w-3.5 h-3.5" />
                <span>{t.locationLabel}</span>
              </span>
              <span className="font-mono text-end text-slate-800 dark:text-slate-200">{COMPANY_PROFILE.locationAr}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <a
              href={COMPANY_PROFILE.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-lg border border-slate-200 dark:border-[#2B3B58] bg-slate-50 hover:bg-slate-100 dark:bg-[#162033] dark:hover:bg-[#1B263B] text-slate-800 dark:text-slate-100 font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{t.googleMapsLink}</span>
            </a>
            <a
              href={COMPANY_PROFILE.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t.whatsappLink}</span>
            </a>
          </div>
        </div>
      </Modal>
    </header>
  );
};
