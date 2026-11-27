import React, { useState, useEffect } from 'react';
import { useApp, ActiveModuleTab } from '../../context/AppContext';
import { MetallicLogo } from './MetallicLogo';
import {
  LayoutDashboard,
  Building2,
  FolderOpen,
  Calculator,
  Box,
  MapPin,
  Landmark,
  Wallet,
  FileText,
  Bell,
  DatabaseBackup,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  RefreshCw,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenBackupModal: () => void;
  notificationCount: number;
}

interface NavGroupConfig {
  id: string;
  label: string;
  items: {
    id: ActiveModuleTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenBackupModal,
  notificationCount,
}) => {
  const {
    t,
    language,
    activeTab,
    setActiveTab,
    projects,
    governmentTransactions,
    syncStatus,
    pendingSyncCount,
    flushSyncOutbox,
  } = useApp();

  const isRtl = language === 'ar';
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const totalDocuments = projects.reduce((acc, p) => acc + (p.documents?.length || 0), 0);

  const navGroups: NavGroupConfig[] = [
    {
      id: 'executive',
      label: t.navGroupExecutive,
      items: [
        { id: 'dashboard', label: t.tabDashboard, icon: LayoutDashboard },
        { id: 'projects', label: t.tabProjects, icon: Building2, count: projects.length },
        { id: 'documents', label: t.tabDocuments, icon: FolderOpen, count: totalDocuments },
      ],
    },
    {
      id: 'engineering',
      label: t.navGroupEngineering,
      items: [{ id: 'takeoff', label: t.tabTakeoff, icon: Calculator }],
    },
    {
      id: 'spatial',
      label: t.navGroupSpatial,
      items: [
        { id: 'bim3d', label: t.tabBim3D, icon: Box },
        { id: 'gis', label: t.tabGis, icon: MapPin },
      ],
    },
    {
      id: 'governance',
      label: t.navGroupGovernance,
      items: [
        { id: 'government', label: t.tabGovernment, icon: Landmark, count: governmentTransactions.length },
        { id: 'financials', label: t.tabFinancials, icon: Wallet },
        { id: 'reports', label: t.tabReports, icon: FileText },
      ],
    },
    {
      id: 'system',
      label: t.navGroupSystem,
      items: [
        {
          id: 'notifications',
          label: t.tabNotifications,
          icon: Bell,
          count: notificationCount > 0 ? notificationCount : undefined,
        },
      ],
    },
  ];

  const handleSelectTab = (tab: ActiveModuleTab) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const renderNavContent = (isMobileDrawer: boolean) => {
    const isCollapsed = isMobileDrawer ? false : collapsed;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#0D1526] border-e border-slate-200 dark:border-[#1E2B45] select-none">
        {/* Brand Top Zone */}
        <div
          className={`h-16 px-4 flex items-center border-b border-slate-200 dark:border-[#1E2B45] shrink-0 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <MetallicLogo size="sm" showSubtitle={!isCollapsed} collapsed={isCollapsed} />
          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close menu"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1B263B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? t.sidebarExpand : t.sidebarCollapse}
              aria-label={isCollapsed ? t.sidebarExpand : t.sidebarCollapse}
              className="hidden lg:flex w-7 h-7 rounded-md items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#1B263B] transition-colors cursor-pointer"
            >
              {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main Navigation">
          {navGroups.map((group) => {
            const isGroupCollapsed = collapsedGroups[group.id] && !isCollapsed;

            return (
              <div key={group.id} className="space-y-1">
                {!isCollapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="truncate">{group.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isGroupCollapsed ? '-rotate-90 rtl:rotate-90' : ''
                      }`}
                    />
                  </button>
                )}

                {!isGroupCollapsed && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectTab(item.id)}
                          title={isCollapsed ? item.label : undefined}
                          className={`w-full flex items-center ${
                            isCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                          } py-2 rounded-lg text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                            isActive
                              ? 'bg-[#0B1220] text-white dark:bg-[#1B263B] dark:text-white font-semibold'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#162033] dark:hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-[#C9A24D]' : 'text-slate-400 dark:text-slate-400'
                              }`}
                            />
                            {!isCollapsed && <span className="truncate">{item.label}</span>}
                          </span>
                          {!isCollapsed && typeof item.count === 'number' && (
                            <span
                              className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                isActive ? 'text-[#DFBF78]' : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Utility: Sync & Backup */}
        <div className="p-3 border-t border-slate-200 dark:border-[#1E2B45] space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (syncStatus === 'offline' || syncStatus === 'error' || pendingSyncCount > 0) {
                flushSyncOutbox();
              } else {
                onOpenBackupModal();
              }
            }}
            title={isCollapsed ? t.backupRestore : undefined}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
            } py-2 rounded-lg text-xs font-medium bg-slate-50 hover:bg-slate-100 dark:bg-[#131D31] dark:hover:bg-[#1B263B] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#223049] transition-colors cursor-pointer`}
          >
            <span className="flex items-center gap-2 min-w-0">
              {syncStatus === 'syncing' ? (
                <RefreshCw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 animate-spin shrink-0" />
              ) : (
                <DatabaseBackup
                  className={`w-3.5 h-3.5 shrink-0 ${
                    syncStatus === 'offline' || syncStatus === 'error'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                />
              )}
              {!isCollapsed && (
                <span className="truncate">
                  {syncStatus === 'offline'
                    ? isRtl
                      ? `معلق (${pendingSyncCount})`
                      : `Queued (${pendingSyncCount})`
                    : t.backupRestore}
                </span>
              )}
            </span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside
        className={`no-print hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden flex bg-slate-950/60 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="w-[272px] max-w-[82vw] h-full shadow-2xl">{renderNavContent(true)}</aside>
        </div>
      )}
    </>
  );
};
