import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { Project, User, GovernmentTransaction, ProjectDocument } from '../types';
import { Language, translations, COMPANY_PROFILE } from '../translations';
import {
  db,
  auth,
  isCloudUserVerified,
  signInWithGooglePopup,
  signOutFirebase,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  getDocs,
  query,
  where,
  writeBatch
} from 'firebase/firestore';
import { WAHA_AL_MADAM_PROJECTS_VERSION } from '../data/projectsMetadata';
import { deleteDocumentBlob } from '../lib/documentStorage';
import {
  readSyncOutbox,
  enqueueSyncMutation,
  removeSyncOutboxKeys,
  readDeletedProjectIds,
  markProjectDeleted,
  unmarkProjectDeleted,
  sortProjectsList,
  mergeProjectsSafely,
  cascadeProjectUpdateToTransactions,
  readAllTakeoffMeasurements,
  saveAllTakeoffMeasurements,
  readAllTakeoffSheets,
  readAllTakeoffRates,
  STORAGE_KEY_TAKEOFF_SHEETS,
  STORAGE_KEY_TAKEOFF_RATES,
  INTEGRATION_EVENT_TAKEOFF_UPDATED,
  INTEGRATION_EVENT_BIM_UPDATED,
  SyncOutboxItem,
  validateLocalCredentials,
  shouldPurgeCachesOnUserSwitch,
  clearCrossUserLocalCaches,
  sanitizeSpreadsheetRows,
} from '../lib/integrationStore';
import { analyzeProjectsJsonImport } from '../lib/projectPortfolioHelpers';

let cachedSeedProjectsPromise: Promise<Project[]> | null = null;
async function loadSeedProjects(): Promise<Project[]> {
  if (!cachedSeedProjectsPromise) {
    cachedSeedProjectsPromise = import('../data/importedProjects').then(
      (mod) => mod.importedOngoingProjects
    );
  }
  return cachedSeedProjectsPromise;
}

function readCachedSeedableProjects(deletedSet: Set<string>): Project[] | null {
  try {
    const cachedVer = localStorage.getItem('bunyan_projects_version');
    if (cachedVer === WAHA_AL_MADAM_PROJECTS_VERSION) {
      const cached = localStorage.getItem('bunyan_projects_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sortProjectsList(parsed.filter((p: Project) => p?.id && !deletedSet.has(p.id)));
        }
      }
    }
  } catch {
    // fallback to lazy seed load
  }
  return null;
}

export type ActiveModuleTab =
  | 'dashboard'
  | 'projects'
  | 'documents'
  | 'takeoff'
  | 'bim3d'
  | 'gis'
  | 'government'
  | 'financials'
  | 'reports'
  | 'notifications';

interface AppContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: typeof translations.ar;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  currentUser: User | null;
  isAuthenticated: boolean;
  isCloudAuthenticated: boolean;
  cloudUserEmail: string | null;
  activeTab: ActiveModuleTab;
  setActiveTab: (tab: ActiveModuleTab) => void;
  projects: Project[];
  isProjectsLoading: boolean;
  selectedProject: Project | null;
  setSelectedProject: (project: Project | null) => void;
  governmentTransactions: GovernmentTransaction[];
  syncStatus: 'synced' | 'syncing' | 'offline' | 'error';
  pendingSyncCount: number;
  lastSyncTimestamp: Date;
  flushSyncOutbox: () => Promise<number>;
  
  // Project Actions (Firestore Native)
  addProject: (projectData: Partial<Project>) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addProjectDocument: (projectId: string, doc: Omit<ProjectDocument, 'id' | 'uploadDate'>) => Promise<void>;
  deleteProjectDocument: (projectId: string, docId: string) => Promise<void>;
  importProjectsFromJson: (jsonString: string) => Promise<{ success: boolean; count: number; error?: string }>;
  exportProjectsToJson: () => void;
  downloadStandardJsonTemplate: () => void;
  createSampleProjectForTesting: () => Promise<void>;
  seedAllOngoingProjectsFromBackup: () => Promise<{ success: boolean; count: number }>;
  clearAndReplaceAllProjectsWithAttachment: () => Promise<{ success: boolean; count: number }>;

  // Government Actions (Firestore Native)
  addGovernmentTransaction: (txData: Omit<GovernmentTransaction, 'id'>) => Promise<void>;
  updateGovernmentTransactionStatus: (id: string, status: GovernmentTransaction['status']) => Promise<void>;
  testSyncGovWebhook: (id: string) => Promise<boolean>;

  // Auth & Roles
  loginWithCredentials: (username: string, password?: string) => { success: boolean; error?: string };
  loginWithBiometrics: () => Promise<boolean>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logout: () => void;

  // Infrastructure & Backup
  exportSystemBackup: () => void;
  restoreSystemBackup: (jsonString: string) => Promise<{ success: boolean; error?: string }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Only auth session and theme/language preferences are cached locally
const STORAGE_KEY_USER = 'bunyan_user_session_v4';
const STORAGE_KEY_AUTH = 'bunyan_is_authenticated_v4';
const STORAGE_KEY_LANG = 'bunyan_lang_v2';
const STORAGE_KEY_THEME = 'bunyan_theme_v2';

export const initialWahaGovTransactions: GovernmentTransaction[] = [
  {
    id: 'GTX-WM-01',
    projectId: 'proj-01',
    projectCode: 'WM-P15',
    projectName: 'فيلا ارضي + ملحق + مظلة + سور حسب التصميم المعتمد',
    authority: 'municipalities_affairs',
    transactionNumber: 'DMA-SHJ-2026-8819',
    serviceName: 'طلب اعتماد مخططات ورخصة بناء موحدة',
    submissionDate: '2026-01-10',
    lastUpdateDate: '2026-03-01',
    status: 'approved',
    reviewEngineer: 'م. راشد الطنيجي - شؤون البلديات',
    notes: 'تم التدقيق والاعتماد النهائي عبر منصة دائرة شؤون البلديات بالشارقة',
    officialPortalUrl: 'https://mes.dma.shj.ae/homePage/1',
  },
  {
    id: 'GTX-WM-02',
    projectId: 'proj-03',
    projectCode: 'WM-P685',
    projectName: 'اضافة توسعه في مسكن حكومي حسب التصميم المعتمد',
    authority: 'sharjah_housing',
    transactionNumber: 'SHJ-HSG-2026-3042',
    serviceName: 'صرف دفعة إنجاز هيكل خرساني مساكن مواطنين',
    submissionDate: '2026-02-14',
    lastUpdateDate: '2026-03-05',
    status: 'in_review',
    reviewEngineer: 'م. مريم النقبي - إسكان الشارقة',
    notes: 'المعاملة قيد المراجعة الفنية لصرف المستخلص الإسكاني المعتمد',
    officialPortalUrl: 'https://shjhousing.gov.ae/',
  },
  {
    id: 'GTX-WM-03',
    projectId: 'proj-02',
    projectCode: 'WM-P2275',
    projectName: 'فيلا طابق ارضي حسب التصميم المعتمد',
    authority: 'sharjah_municipality',
    transactionNumber: 'MUN-MDM-2026-1029',
    serviceName: 'تفتيش واستلام حديد وأعمال صب القواعد الإنشائية',
    submissionDate: '2026-02-20',
    lastUpdateDate: '2026-03-02',
    status: 'approved',
    reviewEngineer: 'م. سلطان الكتبي - مفتش بلدية المدام',
    notes: 'تم فحص الموقع ومطابقة أقطار حديد التسليح ونسبة الخرسانة',
    officialPortalUrl: 'https://shjmun.gov.ae',
  },
  {
    id: 'GTX-WM-04',
    projectId: 'proj-05',
    projectCode: 'WM-P248',
    projectName: 'مبنى دور أرضي تجاري + طابق أول حسب التصميم المعتمد',
    authority: 'sewa',
    transactionNumber: 'SEWA-ELE-2026-7731',
    serviceName: 'طلب شهادة فحص وتوصيل كهرباء ومياه دائم',
    submissionDate: '2026-02-28',
    lastUpdateDate: '2026-03-06',
    status: 'approved',
    reviewEngineer: 'م. حسن المازمي - سيوا',
    notes: 'تم فحص غرف المحولات والكابلات واعتماد التوصيل',
    officialPortalUrl: 'https://sewa.gov.ae',
  },
  {
    id: 'GTX-WM-05',
    projectId: 'proj-20',
    projectCode: 'WM-P17036',
    projectName: 'مكتب ارضي نموذج التخطيط والمساحة',
    authority: 'planning_survey',
    transactionNumber: 'TPSD-SHJ-2026-5542',
    serviceName: 'تحديث مخطط تخصيص قطعة أرض واعتماد الارتدادات',
    submissionDate: '2026-03-01',
    lastUpdateDate: '2026-03-07',
    status: 'action_required',
    reviewEngineer: 'م. طارق عبد الله - التخطيط والمساحة',
    notes: 'مطلوب إرفاق تقرير إحداثيات السور ومطابقة خط التنظيم',
    officialPortalUrl: 'https://www.sps.gov.ae',
  },
  {
    id: 'GTX-WM-06',
    projectId: 'proj-08',
    projectCode: 'WM-P190',
    projectName: 'وحدة سكنية طابق أرضي + ملحق خدمات',
    authority: 'szhp',
    transactionNumber: 'SZHP-SHJ-2026-4419',
    serviceName: 'طلب استلام ابتدائي لبرنامج زايد للإسكان',
    submissionDate: '2026-03-02',
    lastUpdateDate: '2026-03-08',
    status: 'pending_inspection',
    reviewEngineer: 'م. نورة السويدي - برنامج زايد للإسكان',
    notes: 'تم جدولة موعد الزيارة الميدانية للتحقق من الجاهزية',
    officialPortalUrl: 'https://www.szhp.gov.ae',
  },
];

export const DEFAULT_COMPANY_ADMIN: User = {
  id: 'USR-BUNYAN-ADMIN-01',
  name: COMPANY_PROFILE.platformNameAr,
  nameEn: COMPANY_PROFILE.platformNameEn,
  email: COMPANY_PROFILE.email,
  phone: COMPANY_PROFILE.phonesDisplay,
  companyName: COMPANY_PROFILE.platformFullNameAr,
  companyNameEn: COMPANY_PROFILE.platformFullNameEn,
  role: 'admin',
  biometricRegistered: true,
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem(STORAGE_KEY_LANG) as Language) || 'ar';
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem(STORAGE_KEY_THEME) as 'dark' | 'light') || 'light';
  });

  // Strict Authentication Gate (defaults to true with Bunyan Platform credentials for seamless access)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_AUTH);
    return saved === null ? true : saved === 'true';
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_USER);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          parsed.name &&
          !parsed.name.includes('واحة المدام') &&
          parsed.id !== 'USR-WAHAT-ALMADAM-01'
        ) {
          return parsed;
        }
      } catch {
        // fallback
      }
    }
    return DEFAULT_COMPANY_ADMIN;
  });

  const [activeTab, setActiveTab] = useState<ActiveModuleTab>('dashboard');

  // RESILIENT DATA STATE (Fast localStorage cache hit OR lazy chunk load of Sharjah 57 projects)
  const initialCachedProjectsRef = useRef<Project[] | null>(null);
  if (initialCachedProjectsRef.current === null && typeof window !== 'undefined') {
    initialCachedProjectsRef.current = readCachedSeedableProjects(new Set(readDeletedProjectIds()));
  }

  const [projects, setProjects] = useState<Project[]>(() => initialCachedProjectsRef.current || []);
  const [isProjectsLoading, setIsProjectsLoading] = useState<boolean>(
    () => !initialCachedProjectsRef.current
  );

  useEffect(() => {
    if (initialCachedProjectsRef.current) {
      setIsProjectsLoading(false);
      return;
    }
    let cancelled = false;
    setIsProjectsLoading(true);
    loadSeedProjects()
      .then((seed) => {
        if (cancelled) return;
        const deletedSet = new Set(readDeletedProjectIds());
        const seeded = sortProjectsList(seed.filter((p) => !deletedSet.has(p.id)));
        setProjects((prev) => (prev.length > 0 ? prev : seeded));
        try {
          localStorage.setItem('bunyan_projects_version', WAHA_AL_MADAM_PROJECTS_VERSION);
          if (projectsRef.current.length === 0) {
            localStorage.setItem('bunyan_projects_cache', JSON.stringify(seeded));
          }
        } catch {
          // ignore cache limit
        }
      })
      .finally(() => {
        if (!cancelled) setIsProjectsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const projectsRef = useRef<Project[]>(projects);
  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const selectedProjectIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedProjectIdRef.current = selectedProject?.id || null;
  }, [selectedProject?.id]);

  const [governmentTransactions, setGovernmentTransactions] = useState<GovernmentTransaction[]>(() => {
    const cached = localStorage.getItem('bunyan_gov_cache');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // fallback
      }
    }
    return initialWahaGovTransactions;
  });

  const govTransactionsRef = useRef<GovernmentTransaction[]>(governmentTransactions);
  useEffect(() => {
    govTransactionsRef.current = governmentTransactions;
  }, [governmentTransactions]);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(() => auth.currentUser);
  const isCloudAuthenticated = isCloudUserVerified(firebaseUser);
  const cloudUserEmail = firebaseUser?.email || null;

  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => readSyncOutbox().length);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'offline' | 'error'>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine
      ? 'offline'
      : readSyncOutbox().length > 0
      ? 'offline'
      : 'synced'
  );
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState<Date>(new Date());

  const isNetworkOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
  const canSyncCloudNow = () => !isNetworkOffline() && isCloudUserVerified(auth.currentUser);

  const isConnectivityError = (err: unknown): boolean => {
    const msg = (err instanceof Error ? errorMessage(err) : String(err)).toLowerCase();
    return (
      isNetworkOffline() ||
      msg.includes('offline') ||
      msg.includes('unavailable') ||
      msg.includes('network') ||
      msg.includes('failed to fetch') ||
      msg.includes('resource-exhausted') ||
      msg.includes('quota')
    );
  };

  function errorMessage(err: unknown): string {
    return err instanceof Error ? err.message : String(err);
  }

  const commitMutationsInChunks = async (
    ops: Array<{ type: 'set' | 'delete'; collectionName: string; docId: string; payload?: Record<string, any> }>,
    chunkSize = 450
  ) => {
    const uid = auth.currentUser?.uid;
    for (let i = 0; i < ops.length; i += chunkSize) {
      const slice = ops.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const op of slice) {
        const ref = doc(db, op.collectionName, op.docId);
        if (op.type === 'delete') {
          batch.delete(ref);
        } else if (op.payload) {
          const stamped = uid ? { ...op.payload, ownerUid: op.payload.ownerUid || uid } : op.payload;
          batch.set(ref, stamped);
        }
      }
      await batch.commit();
    }
  };

  const flushSyncOutbox = async (): Promise<number> => {
    const outbox = readSyncOutbox();
    if (outbox.length === 0) {
      setPendingSyncCount(0);
      if (!isNetworkOffline()) setSyncStatus('synced');
      return 0;
    }
    if (!canSyncCloudNow()) {
      setPendingSyncCount(outbox.length);
      setSyncStatus('offline');
      return 0;
    }

    const uid = auth.currentUser!.uid;
    setSyncStatus('syncing');
    const succeededKeys: string[] = [];
    for (const item of outbox) {
      try {
        const ref = doc(db, item.collection, item.docId);
        if (item.op === 'set' && item.payload) {
          await setDoc(ref, { ...item.payload, ownerUid: item.payload.ownerUid || uid });
        } else if (item.op === 'update' && item.payload) {
          await setDoc(ref, { ...item.payload, ownerUid: item.payload.ownerUid || uid }, { merge: true });
        } else if (item.op === 'delete') {
          await deleteDoc(ref);
        }
        succeededKeys.push(item.key);
      } catch (err) {
        console.warn('Outbox replay paused for item:', item.key, err);
        break;
      }
    }

    const remaining = removeSyncOutboxKeys(succeededKeys);
    setPendingSyncCount(remaining.length);
    if (remaining.length === 0) {
      setSyncStatus('synced');
      setLastSyncTimestamp(new Date());
    } else {
      setSyncStatus(!canSyncCloudNow() ? 'offline' : 'error');
    }
    return succeededKeys.length;
  };

  useEffect(() => {
    const LAST_CLOUD_UID_KEY = 'bunyan_last_cloud_uid_v1';
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        try {
          const prevUid = localStorage.getItem(LAST_CLOUD_UID_KEY);
          if (shouldPurgeCachesOnUserSwitch(prevUid, fbUser.uid)) {
            clearCrossUserLocalCaches();
            setGovernmentTransactions(initialWahaGovTransactions);
            setSelectedProject(null);
            setPendingSyncCount(0);
            loadSeedProjects().then((seed) => {
              setProjects(sortProjectsList(seed));
            });
          }
          localStorage.setItem(LAST_CLOUD_UID_KEY, fbUser.uid);
        } catch {
          // ignore storage errors
        }

        const mappedUser: User = {
          id: fbUser.uid,
          name: fbUser.displayName || COMPANY_PROFILE.platformNameAr,
          nameEn: fbUser.displayName || COMPANY_PROFILE.platformNameEn,
          email: fbUser.email || COMPANY_PROFILE.email,
          phone: COMPANY_PROFILE.phonesDisplay,
          companyName: COMPANY_PROFILE.platformFullNameAr,
          companyNameEn: COMPANY_PROFILE.platformFullNameEn,
          role: 'engineer',
          avatarUrl: fbUser.photoURL || undefined,
          biometricRegistered: true,
        };
        setCurrentUser(mappedUser);
        setIsAuthenticated(true);
        localStorage.setItem(STORAGE_KEY_AUTH, 'true');
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(mappedUser));

        // Ensure own user profile record exists in Firestore without role escalation
        setDoc(
          doc(db, 'users', fbUser.uid),
          {
            uid: fbUser.uid,
            displayName: (fbUser.displayName || 'Engineer').slice(0, 150),
            email: (fbUser.email || '').slice(0, 254),
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        ).catch(() => {});

        if (readSyncOutbox().length > 0) {
          flushSyncOutbox().catch(() => {});
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      flushSyncOutbox().catch(() => {});
    };
    const handleOffline = () => {
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (canSyncCloudNow() && readSyncOutbox().length > 0) {
      flushSyncOutbox().catch(() => {});
    }
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // HTML Lang and Dir attributes
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem(STORAGE_KEY_LANG, language);
  }, [language]);

  // Dark class sync for Tailwind v4 and system colorScheme
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
    localStorage.setItem(STORAGE_KEY_THEME, theme);
  }, [theme]);

  // Real-time Firestore Subscriptions (ONLY active when signed in with verified Firebase account)
  useEffect(() => {
    localStorage.setItem('bunyan_projects_version', WAHA_AL_MADAM_PROJECTS_VERSION);

    if (!firebaseUser || !firebaseUser.emailVerified) {
      setSyncStatus(isNetworkOffline() || readSyncOutbox().length > 0 ? 'offline' : 'synced');
      return;
    }

    const uid = firebaseUser.uid;

    // 1. Subscribe to Owner-Scoped Projects collection
    const projectsQuery = query(collection(db, 'projects'), where('ownerUid', '==', uid));
    const unsubscribeProjects = onSnapshot(
      projectsQuery,
      async snapshot => {
        if (!snapshot.empty) {
          const loadedProjects: Project[] = [];
          snapshot.forEach(docSnap => {
            loadedProjects.push(docSnap.data() as Project);
          });

          const seedProjects = await loadSeedProjects();
          const outbox = readSyncOutbox();
          const finalProjects = mergeProjectsSafely({
            remoteProjects: loadedProjects,
            localProjects: projectsRef.current,
            seedProjects,
            outbox,
            deletedIds: readDeletedProjectIds(),
          });

          setProjects(finalProjects);
          try {
            localStorage.setItem('bunyan_projects_cache', JSON.stringify(finalProjects));
          } catch {
            // ignore cache limit
          }
          const pendingLen = outbox.length;
          setPendingSyncCount(pendingLen);
          setSyncStatus(
            isNetworkOffline() || pendingLen > 0 ? 'offline' : 'synced'
          );
          if (pendingLen === 0 && !isNetworkOffline()) {
            setLastSyncTimestamp(new Date());
          }

          if (selectedProjectIdRef.current) {
            const found = finalProjects.find(p => p.id === selectedProjectIdRef.current);
            if (found) setSelectedProject(found);
          }
        }
      },
      error => {
        setSyncStatus(isConnectivityError(error) ? 'offline' : 'error');
        console.warn('Projects snapshot listener notice:', error?.message);
        try {
          handleFirestoreError(error, OperationType.GET, 'projects');
        } catch {
          // Handled without crashing
        }
      }
    );

    // 2. Subscribe to Owner-Scoped Government Transactions collection
    const govQuery = query(collection(db, 'government_transactions'), where('ownerUid', '==', uid));
    const unsubscribeGov = onSnapshot(
      govQuery,
      snapshot => {
        if (!snapshot.empty) {
          const loadedTx: GovernmentTransaction[] = [];
          snapshot.forEach(docSnap => {
            loadedTx.push(docSnap.data() as GovernmentTransaction);
          });

          const outbox = readSyncOutbox();
          const pendingGovOps = new Map<string, SyncOutboxItem>(
            outbox.filter(x => x.collection === 'government_transactions').map(x => [x.docId, x])
          );
          const localGovById = new Map(govTransactionsRef.current.map(tx => [tx.id, tx]));
          const byId = new Map(loadedTx.map(tx => [tx.id, tx]));

          for (const [docId, opItem] of pendingGovOps.entries()) {
            if (opItem.op === 'delete') {
              byId.delete(docId);
            } else {
              const localMatch = localGovById.get(docId);
              if (localMatch) byId.set(docId, localMatch);
            }
          }

          const mergedTx = Array.from(byId.values()).sort(
            (a, b) => new Date(b.lastUpdateDate || 0).getTime() - new Date(a.lastUpdateDate || 0).getTime()
          );
          setGovernmentTransactions(mergedTx);
          try {
            localStorage.setItem('bunyan_gov_cache', JSON.stringify(mergedTx));
          } catch {
            // ignore
          }
          setSyncStatus(isNetworkOffline() || outbox.length > 0 ? 'offline' : 'synced');
          if (outbox.length === 0 && !isNetworkOffline()) {
            setLastSyncTimestamp(new Date());
          }
        }
      },
      error => {
        setSyncStatus(isConnectivityError(error) ? 'offline' : 'error');
        console.warn('Government transactions snapshot notice:', error?.message);
        try {
          handleFirestoreError(error, OperationType.GET, 'government_transactions');
        } catch {
          // Handled without crashing
        }
      }
    );

    return () => {
      unsubscribeProjects();
      unsubscribeGov();
    };
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const t = translations[language];

  // FIRESTORE PROJECT ACTIONS
  const addProject = async (projectData: Partial<Project>): Promise<Project> => {
    setSyncStatus('syncing');
    const now = new Date().toISOString();
    const projectId = `PRJ-${Date.now()}`;
    const newProject: Project = {
      id: projectId,
      code: projectData.code || `BNY-${new Date().getFullYear()}-${String(projects.length + 1).padStart(3, '0')}`,
      name: projectData.name || 'مشروع إنشائي جديد',
      nameEn: projectData.nameEn || 'New Construction Project',
      // MANDATORY: Automatically classified under "المشاريع الإنشائية"
      category: 'المشاريع الإنشائية',
      projectType: projectData.projectType || 'villa',
      status: projectData.status || 'under_construction',

      ownerName: projectData.ownerName || '',
      ownerPhone: projectData.ownerPhone || '',
      ownerEmail: projectData.ownerEmail || '',
      ownerNationalId: projectData.ownerNationalId || '',

      consultantOffice: projectData.consultantOffice || '',
      consultantEngineer: projectData.consultantEngineer || '',
      consultantPhone: projectData.consultantPhone || '',
      consultantEmail: projectData.consultantEmail || '',
      consultantLicenseNo: projectData.consultantLicenseNo || '',

      contractorBranch: projectData.contractorBranch || 'فرع الشارقة الرئيسي',
      residentEngineer: projectData.residentEngineer || (currentUser?.name || 'م. الموقع'),

      permitNumber: projectData.permitNumber || '',
      permitDate: projectData.permitDate || now.split('T')[0],
      permitExpiryDate: projectData.permitExpiryDate || '',
      licensingAuthority: projectData.licensingAuthority || 'بلدية مدينة الشارقة',

      gisData: projectData.gisData || {
        plotNumber: '',
        basinNumber: '',
        sectorName: '',
        emirate: 'الشارقة',
        latitude: 0,
        longitude: 0,
        plotAreaSqFt: 0,
        plotAreaSqM: 0,
        builtUpAreaSqFt: 0,
        zoning: 'سكني خاص (G+1)',
        setbacks: { front: 3.0, rear: 3.0, sideLeft: 2.0, sideRight: 2.0 },
        boundaryPoints: [],
        coordinateSource: 'unverified',
        reliabilityStatus: 'MISSING COORDINATES',
      },

      approvedBudget: projectData.approvedBudget !== undefined ? (Number(projectData.approvedBudget) || 0) : 1500000,
      invoicedAmount: Number(projectData.invoicedAmount) || 0,
      paidAmount: Number(projectData.paidAmount) || 0,
      retentionPercentage: Number(projectData.retentionPercentage) || 10,

      actualProgress: Number(projectData.actualProgress) || 0,
      plannedProgress: Number(projectData.plannedProgress) || 5,
      startDate: projectData.startDate || now.split('T')[0],
      expectedCompletionDate: projectData.expectedCompletionDate || '',

      phases: projectData.phases || [
        { id: 'PH-1', name: 'إعداد الموقع واختبار التربة', nameEn: 'Site Prep & Soil Testing', plannedWeight: 5, completionPercentage: 100, status: 'completed' },
        { id: 'PH-2', name: 'الحفر وسند الجوانب ونزح المياه', nameEn: 'Excavation & Dewatering', plannedWeight: 10, completionPercentage: 80, status: 'in_progress' },
        { id: 'PH-3', name: 'القواعد والأساسات المسلحة', nameEn: 'PCC & RC Foundations', plannedWeight: 15, completionPercentage: 20, status: 'in_progress' },
        { id: 'PH-4', name: 'الهيكل الخرساني والأسقف', nameEn: 'Concrete Superstructure', plannedWeight: 25, completionPercentage: 0, status: 'not_started' },
        { id: 'PH-5', name: 'أعمال البلوك والمباني', nameEn: 'Blockwork & Masonry', plannedWeight: 10, completionPercentage: 0, status: 'not_started' },
        { id: 'PH-6', name: 'التأسيسات الكهروميكانيكية MEP', nameEn: 'MEP Services', plannedWeight: 15, completionPercentage: 0, status: 'not_started' },
        { id: 'PH-7', name: 'التشطيبات والواجهات الخارجية', nameEn: 'Finishes & Facades', plannedWeight: 15, completionPercentage: 0, status: 'not_started' },
        { id: 'PH-8', name: 'الفحص النهائي وشهادة الإنجاز', nameEn: 'Final Handover & Inspection', plannedWeight: 5, completionPercentage: 0, status: 'not_started' },
      ],

      paymentMilestones: projectData.paymentMilestones || (() => {
        const budgetBase = projectData.approvedBudget !== undefined ? (Number(projectData.approvedBudget) || 0) : 1500000;
        return [
          { id: 'PM-1', title: 'الدفعة المقدمة (Advance Payment)', percentage: 10, amount: budgetBase * 0.1, dueDate: now.split('T')[0], status: 'paid', paidDate: now.split('T')[0] },
          { id: 'PM-2', title: 'مستخلص صب الأساسات والقواعد', percentage: 15, amount: budgetBase * 0.15, dueDate: '', status: 'pending' },
          { id: 'PM-3', title: 'مستخلص سقف الدور الأرضي والأول', percentage: 25, amount: budgetBase * 0.25, dueDate: '', status: 'pending' },
          { id: 'PM-4', title: 'مستخلص أعمال البلوك والتشطيبات', percentage: 25, amount: budgetBase * 0.25, dueDate: '', status: 'pending' },
          { id: 'PM-5', title: 'مستخلص إطلاق التيار وشهادة الإنجاز', percentage: 15, amount: budgetBase * 0.15, dueDate: '', status: 'pending' },
          { id: 'PM-6', title: 'دفعة الضمان المحتجزة (Retention)', percentage: 10, amount: budgetBase * 0.1, dueDate: '', status: 'pending' },
        ];
      })(),

      documents: projectData.documents || [],
      createdAt: now,
      updatedAt: now,
    };

    // 1. Optimistic state and cache update (consistent deterministic order)
    unmarkProjectDeleted(projectId);
    setProjects(prev => {
      const updated = sortProjectsList([newProject, ...prev]);
      try {
        localStorage.setItem('bunyan_projects_cache', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    if (!canSyncCloudNow()) {
      const q = enqueueSyncMutation({
        collection: 'projects',
        docId: projectId,
        op: 'set',
        payload: newProject,
      });
      setPendingSyncCount(q.length);
      setSyncStatus('offline');
      return newProject;
    }

    try {
      await setDoc(doc(db, 'projects', projectId), { ...newProject, ownerUid: auth.currentUser!.uid });
      setSyncStatus(readSyncOutbox().length > 0 ? 'offline' : 'synced');
      setLastSyncTimestamp(new Date());
      return newProject;
    } catch (err: any) {
      console.warn('Firestore write queued for retry:', err?.message);
      const q = enqueueSyncMutation({
        collection: 'projects',
        docId: projectId,
        op: 'set',
        payload: newProject,
      });
      setPendingSyncCount(q.length);
      setSyncStatus(isConnectivityError(err) ? 'offline' : 'error');
      try {
        handleFirestoreError(err, OperationType.WRITE, `projects/${projectId}`);
      } catch {
        // Handled without crashing
      }
      return newProject;
    }
  };

  const updateProject = async (id: string, updates: Partial<Project>): Promise<void> => {
    setSyncStatus('syncing');
    const updatedAt = new Date().toISOString();
    
    // 1. Optimistic state and cache update
    setProjects(prev => {
      const updated = prev.map(p => (p.id === id ? { ...p, ...updates, updatedAt } : p));
      try {
        localStorage.setItem('bunyan_projects_cache', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    if (selectedProject?.id === id) {
      setSelectedProject(prev => (prev ? { ...prev, ...updates, updatedAt } : null));
    }

    // 2. Cascade project name/code edits into linked government transactions
    const { updatedTransactions, changedTransactions } = cascadeProjectUpdateToTransactions(
      govTransactionsRef.current,
      id,
      updates
    );
    if (changedTransactions.length > 0) {
      setGovernmentTransactions(updatedTransactions);
      try {
        localStorage.setItem('bunyan_gov_cache', JSON.stringify(updatedTransactions));
      } catch {}
    }

    const payload = {
      ...updates,
      updatedAt,
    };

    if (!canSyncCloudNow()) {
      enqueueSyncMutation({
        collection: 'projects',
        docId: id,
        op: 'update',
        payload,
      });
      for (const tx of changedTransactions) {
        enqueueSyncMutation({
          collection: 'government_transactions',
          docId: tx.id,
          op: 'update',
          payload: { projectName: tx.projectName, projectCode: tx.projectCode },
        });
      }
      setPendingSyncCount(readSyncOutbox().length);
      setSyncStatus('offline');
      return;
    }

    try {
      const uid = auth.currentUser!.uid;
      const docRef = doc(db, 'projects', id);
      await setDoc(docRef, { ...payload, ownerUid: uid }, { merge: true });
      for (const tx of changedTransactions) {
        await updateDoc(doc(db, 'government_transactions', tx.id), {
          projectName: tx.projectName,
          projectCode: tx.projectCode,
        });
      }
      setSyncStatus(readSyncOutbox().length > 0 ? 'offline' : 'synced');
      setLastSyncTimestamp(new Date());
    } catch (err: any) {
      console.warn('Firestore update queued for retry:', err?.message);
      enqueueSyncMutation({
        collection: 'projects',
        docId: id,
        op: 'update',
        payload,
      });
      for (const tx of changedTransactions) {
        enqueueSyncMutation({
          collection: 'government_transactions',
          docId: tx.id,
          op: 'update',
          payload: { projectName: tx.projectName, projectCode: tx.projectCode },
        });
      }
      setPendingSyncCount(readSyncOutbox().length);
      setSyncStatus(isConnectivityError(err) ? 'offline' : 'error');
      try {
        handleFirestoreError(err, OperationType.UPDATE, `projects/${id}`);
      } catch {
        // Handled without crashing
      }
    }
  };

  const deleteProject = async (id: string): Promise<void> => {
    setSyncStatus('syncing');
    markProjectDeleted(id);

    // 1. Optimistic project state and cache cleanup
    setProjects(prev => {
      const updated = prev.filter(p => p.id !== id);
      try {
        localStorage.setItem('bunyan_projects_cache', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    if (selectedProject?.id === id) {
      setSelectedProject(null);
    }

    // 2. Cascade delete linked Government Transactions locally
    const linkedGovIds = govTransactionsRef.current
      .filter(tx => tx.projectId === id)
      .map(tx => tx.id);
    if (linkedGovIds.length > 0) {
      const linkedSet = new Set(linkedGovIds);
      setGovernmentTransactions(prev => {
        const nextGov = prev.filter(tx => !linkedSet.has(tx.id));
        try {
          localStorage.setItem('bunyan_gov_cache', JSON.stringify(nextGov));
        } catch {}
        return nextGov;
      });
    }

    // 3. Cascade cleanup of BIM model, Takeoff sheets, and Takeoff measurements
    try {
      localStorage.removeItem(`albunyan_bim_model_${id}`);
      const allMeas = readAllTakeoffMeasurements();
      const removedMeasIds = allMeas.filter(m => m.projectId === id).map(m => m.id);
      if (removedMeasIds.length > 0) {
        saveAllTakeoffMeasurements(allMeas.filter(m => m.projectId !== id));
      }
      const allSheets = readAllTakeoffSheets();
      const filteredSheets = allSheets.filter(s => s.projectId !== id);
      if (filteredSheets.length !== allSheets.length) {
        localStorage.setItem(STORAGE_KEY_TAKEOFF_SHEETS, JSON.stringify(filteredSheets));
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(INTEGRATION_EVENT_TAKEOFF_UPDATED, { detail: { projectId: id, deleted: true } }));
        window.dispatchEvent(new CustomEvent(INTEGRATION_EVENT_BIM_UPDATED, { detail: { projectId: id, deleted: true } }));
      }
    } catch {
      // ignore local cleanup errors
    }

    if (!canSyncCloudNow()) {
      enqueueSyncMutation({ collection: 'projects', docId: id, op: 'delete' });
      enqueueSyncMutation({ collection: 'bim_models', docId: id, op: 'delete' });
      for (const txId of linkedGovIds) {
        enqueueSyncMutation({ collection: 'government_transactions', docId: txId, op: 'delete' });
      }
      setPendingSyncCount(readSyncOutbox().length);
      setSyncStatus('offline');
      return;
    }

    try {
      await deleteDoc(doc(db, 'projects', id));
      await deleteDoc(doc(db, 'bim_models', id)).catch(() => {});
      for (const txId of linkedGovIds) {
        await deleteDoc(doc(db, 'government_transactions', txId)).catch(() => {});
      }
      setSyncStatus(readSyncOutbox().length > 0 ? 'offline' : 'synced');
      setLastSyncTimestamp(new Date());
    } catch (err: any) {
      console.warn('Firestore delete queued for retry:', err?.message);
      enqueueSyncMutation({ collection: 'projects', docId: id, op: 'delete' });
      enqueueSyncMutation({ collection: 'bim_models', docId: id, op: 'delete' });
      for (const txId of linkedGovIds) {
        enqueueSyncMutation({ collection: 'government_transactions', docId: txId, op: 'delete' });
      }
      setPendingSyncCount(readSyncOutbox().length);
      setSyncStatus(isConnectivityError(err) ? 'offline' : 'error');
      try {
        handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
      } catch {
        // Handled without crashing
      }
    }
  };

  // Document Management in Firestore
  const addProjectDocument = async (projectId: string, docData: Omit<ProjectDocument, 'id' | 'uploadDate'>): Promise<void> => {
    const project = projectsRef.current.find(p => p.id === projectId);
    if (!project) return;

    const newDocItem: ProjectDocument = {
      id: docData.storageKey || `DOC-${Date.now()}`,
      uploadDate: new Date().toISOString().split('T')[0],
      ...docData,
    };

    const updatedDocuments = [newDocItem, ...(project.documents || [])];
    await updateProject(projectId, { documents: updatedDocuments });
  };

  const deleteProjectDocument = async (projectId: string, docId: string): Promise<void> => {
    const project = projectsRef.current.find(p => p.id === projectId);
    if (!project) return;

    const target = (project.documents || []).find(d => d.id === docId);
    const updatedDocuments = (project.documents || []).filter(d => d.id !== docId);
    await deleteDocumentBlob(target?.storageKey || docId);
    await updateProject(projectId, { documents: updatedDocuments });
  };

  // JSON Import with strict schema validation, deduplication, honest GIS provenance & Firestore/Outbox sync
  const importProjectsFromJson = async (jsonString: string): Promise<{ success: boolean; count: number; error?: string }> => {
    try {
      const analysis = analyzeProjectsJsonImport(jsonString, projectsRef.current, language === 'ar');
      if (!analysis.ok) {
        return { success: false, count: 0, error: analysis.parseError || 'الملف لا يحتوي على مشاريع صالحة' };
      }

      const incomingProjects = analysis.validNewProjects;
      if (incomingProjects.length === 0) {
        if (analysis.invalidItems.length > 0 && analysis.duplicateItems.length === 0) {
          return {
            success: false,
            count: 0,
            error: analysis.invalidItems[0].reason,
          };
        }
        return { success: true, count: 0 };
      }

      setSyncStatus('syncing');

      const formattedProjects: Project[] = [];
      const baseTs = Date.now();

      for (let i = 0; i < incomingProjects.length; i++) {
        const item = incomingProjects[i];
        const rawCode = String(item.code || `BNY-IMP-${String(i + 1).padStart(3, '0')}`).trim();
        const rawId = item.id ? String(item.id).trim() : `PRJ-IMP-${baseTs}-${i}`;

        const rawLat = Number(item.gisData?.latitude ?? item.latitude);
        const rawLon = Number(item.gisData?.longitude ?? item.longitude);
        const hasCoords = Number.isFinite(rawLat) && Number.isFinite(rawLon) && !(rawLat === 0 && rawLon === 0);
        const areaSqFt = Number(item.gisData?.plotAreaSqFt ?? item.plotAreaSqFt) || 0;
        const areaSqM = Number(item.gisData?.plotAreaSqM) || (areaSqFt > 0 ? Math.round(areaSqFt * 0.092903) : 0);

        const formatted: Project = {
          id: rawId,
          code: rawCode,
          name: item.name || `مشروع مستورد ${i + 1}`,
          nameEn: item.nameEn || `Imported Project ${i + 1}`,
          category: 'المشاريع الإنشائية',
          projectType: item.projectType || 'villa',
          status: item.status || 'under_construction',

          ownerName: item.ownerName !== undefined ? item.ownerName : '',
          ownerPhone: item.ownerPhone !== undefined ? item.ownerPhone : '',
          ownerEmail: item.ownerEmail || '',
          ownerNationalId: item.ownerNationalId || '',

          consultantOffice: item.consultantOffice || '',
          consultantEngineer: item.consultantEngineer || '',
          consultantPhone: item.consultantPhone || '',
          consultantEmail: item.consultantEmail || '',
          consultantLicenseNo: item.consultantLicenseNo || '',

          contractorBranch: item.contractorBranch || 'بنيان للمقاولات - المقر الرئيسي',
          residentEngineer: item.residentEngineer || (currentUser?.name || 'م. الموقع'),

          permitNumber: item.permitNumber || '',
          permitDate: item.permitDate || new Date().toISOString().split('T')[0],
          permitExpiryDate: item.permitExpiryDate || '',
          licensingAuthority: item.licensingAuthority || 'بلدية مدينة الشارقة',

          gisData: item.gisData ? {
            ...item.gisData,
            latitude: hasCoords ? rawLat : 0,
            longitude: hasCoords ? rawLon : 0,
            plotAreaSqFt: areaSqFt,
            plotAreaSqM: areaSqM,
            boundaryPoints: Array.isArray(item.gisData.boundaryPoints) ? item.gisData.boundaryPoints : [],
            coordinateSource: item.gisData.coordinateSource || (hasCoords ? 'title_deed' : 'unverified'),
            reliabilityStatus: item.gisData.reliabilityStatus || (hasCoords ? 'TITLE DEED COORDS' : 'MISSING COORDINATES'),
          } : {
            plotNumber: item.plotNumber ? String(item.plotNumber) : '',
            basinNumber: item.basinNumber ? String(item.basinNumber) : '',
            sectorName: item.sectorName || '',
            emirate: item.emirate || 'الشارقة',
            latitude: hasCoords ? rawLat : 0,
            longitude: hasCoords ? rawLon : 0,
            plotAreaSqFt: areaSqFt,
            plotAreaSqM: areaSqM,
            builtUpAreaSqFt: Number(item.builtUpAreaSqFt) || 0,
            zoning: item.zoning || 'سكني خاص (G+1)',
            setbacks: item.setbacks || { front: 3.0, rear: 3.0, sideLeft: 2.0, sideRight: 2.0 },
            boundaryPoints: Array.isArray(item.boundaryPoints) ? item.boundaryPoints : [],
            coordinateSource: hasCoords ? 'title_deed' : 'unverified',
            reliabilityStatus: hasCoords ? 'TITLE DEED COORDS' : 'MISSING COORDINATES',
          },

          approvedBudget: item.approvedBudget !== undefined ? (Number(item.approvedBudget) || 0) : 0,
          invoicedAmount: Number(item.invoicedAmount) || 0,
          paidAmount: Number(item.paidAmount) || 0,
          retentionPercentage: Number(item.retentionPercentage) || 10,

          actualProgress: Math.min(100, Math.max(0, Number(item.actualProgress) || 0)),
          plannedProgress: Math.min(100, Math.max(0, Number(item.plannedProgress) || 0)),
          startDate: item.startDate || new Date().toISOString().split('T')[0],
          expectedCompletionDate: item.expectedCompletionDate || '',

          phases: Array.isArray(item.phases) && item.phases.length > 0 ? item.phases : [
            { id: 'PH-1', name: 'إعداد الموقع واختبار التربة', nameEn: 'Site Prep & Soil Testing', plannedWeight: 5, completionPercentage: 100, status: 'completed' },
            { id: 'PH-2', name: 'الحفر والأساسات', nameEn: 'Excavation & Foundations', plannedWeight: 20, completionPercentage: 50, status: 'in_progress' },
            { id: 'PH-3', name: 'الهيكل الخرساني', nameEn: 'Concrete Superstructure', plannedWeight: 35, completionPercentage: 0, status: 'not_started' },
            { id: 'PH-4', name: 'أعمال البلوك والكهروميكانيك', nameEn: 'Blockwork & MEP', plannedWeight: 20, completionPercentage: 0, status: 'not_started' },
            { id: 'PH-5', name: 'التشطيبات والتسليم', nameEn: 'Finishes & Handover', plannedWeight: 20, completionPercentage: 0, status: 'not_started' },
          ],

          paymentMilestones: Array.isArray(item.paymentMilestones) ? item.paymentMilestones : [],
          documents: Array.isArray(item.documents) ? item.documents : [],
          createdAt: item.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        unmarkProjectDeleted(formatted.id);
        formattedProjects.push(formatted);
      }

      if (formattedProjects.length === 0) {
        setSyncStatus(canSyncCloudNow() ? 'synced' : 'offline');
        return { success: true, count: 0 };
      }

      setProjects(prev => {
        const combined = sortProjectsList([...formattedProjects, ...prev]);
        try {
          localStorage.setItem('bunyan_projects_cache', JSON.stringify(combined));
        } catch {}
        return combined;
      });

      if (!canSyncCloudNow()) {
        for (const prj of formattedProjects) {
          enqueueSyncMutation({ collection: 'projects', docId: prj.id, op: 'set', payload: prj });
        }
        setPendingSyncCount(readSyncOutbox().length);
        setSyncStatus('offline');
        return { success: true, count: formattedProjects.length };
      }

      try {
        await commitMutationsInChunks(
          formattedProjects.map(prj => ({
            type: 'set',
            collectionName: 'projects',
            docId: prj.id,
            payload: prj,
          }))
        );
        setSyncStatus(readSyncOutbox().length > 0 ? 'offline' : 'synced');
        setLastSyncTimestamp(new Date());
      } catch (err: any) {
        console.warn('Firestore write queued during import:', err?.message);
        for (const prj of formattedProjects) {
          enqueueSyncMutation({ collection: 'projects', docId: prj.id, op: 'set', payload: prj });
        }
        setPendingSyncCount(readSyncOutbox().length);
        setSyncStatus(isConnectivityError(err) ? 'offline' : 'error');
      }

      return { success: true, count: formattedProjects.length };
    } catch (e: any) {
      setSyncStatus('error');
      return { success: false, count: 0, error: e?.message || 'خطأ في معالجة وحفظ ملف JSON' };
    }
  };

  const exportProjectsToJson = () => {
    const exportData = {
      platform: 'Bunyan Core System - منصة بنيان لإدارة المقاولات',
      category: 'المشاريع الإنشائية',
      database: 'Firebase Firestore Enterprise',
      exportDate: new Date().toISOString(),
      exportedBy: currentUser?.name || 'Administrator',
      count: projects.length,
      projects: projects,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bunyan-firestore-projects-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadStandardJsonTemplate = () => {
    const templateData = {
      "$schema_description": "قالب استيراد المشاريع الإنشائية لمنظومة بنيان (Bunyan Core System) - متوافق مع Firebase Firestore",
      "projects": [
        {
          "code": "BNY-2026-101",
          "name": "مشروع فيلا سكنية فاخرة - مويلح",
          "nameEn": "Luxury Villa Project - Muwailih",
          "projectType": "villa",
          "status": "under_construction",
          "ownerName": "سعادة محمد حميد السويدي",
          "ownerPhone": "+971501234567",
          "ownerEmail": "m.suwaidi@example.ae",
          "consultantOffice": "دار الشارقة للاستشارات الهندسية",
          "consultantEngineer": "م. طارق العوضي",
          "consultantPhone": "+971507654321",
          "permitNumber": "SHJ-BLD-2026-9921",
          "licensingAuthority": "بلدية مدينة الشارقة",
          "approvedBudget": 2850000,
          "invoicedAmount": 850000,
          "paidAmount": 700000,
          "actualProgress": 38,
          "plannedProgress": 42,
          "startDate": "2026-02-15",
          "expectedCompletionDate": "2026-12-30",
          "gisData": {
            "plotNumber": "742",
            "basinNumber": "08",
            "sectorName": "الشارقة - مويلح التجارية",
            "emirate": "الشارقة",
            "latitude": 25.3142,
            "longitude": 55.4891,
            "plotAreaSqFt": 11500,
            "builtUpAreaSqFt": 8200,
            "zoning": "سكني استثماري (G+2)"
          }
        }
      ]
    };
    const blob = new Blob([JSON.stringify(templateData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bunyan-projects-template.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const createSampleProjectForTesting = async () => {
    await addProject({
      code: `BNY-2026-${String(projects.length + 1).padStart(3, '0')}`,
      name: 'مشروع برج الأفق الإنشائي',
      nameEn: 'Horizon Commercial Tower',
      projectType: 'commercial_tower',
      status: 'under_construction',
      ownerName: 'شركة الإعمار العقارية - ذ.م.م',
      ownerPhone: '+971509988771',
      ownerEmail: 'info@al-emaar-properties.ae',
      consultantOffice: 'المستشار الهندسي الدولي - الشارقة',
      consultantEngineer: 'م. خالد النعيمي',
      consultantPhone: '+971506543210',
      permitNumber: 'SHJ-MUN-2026-44120',
      permitDate: '2026-01-10',
      licensingAuthority: 'بلدية مدينة الشارقة',
      approvedBudget: 8500000,
      invoicedAmount: 2950000,
      paidAmount: 2500000,
      actualProgress: 35,
      plannedProgress: 38,
      startDate: '2026-01-15',
      expectedCompletionDate: '2026-11-20',
      gisData: {
        plotNumber: '512',
        basinNumber: '03',
        sectorName: 'المجاز 3 - كورنيش بحيرة خالد',
        emirate: 'الشارقة',
        latitude: 25.328,
        longitude: 55.385,
        plotAreaSqFt: 18500,
        plotAreaSqM: 1718,
        builtUpAreaSqFt: 45000,
        zoning: 'تجاري وسكني (G+12)',
        setbacks: { front: 4.0, rear: 4.0, sideLeft: 3.0, sideRight: 3.0 },
        boundaryPoints: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 35 }, { x: 0, y: 35 }],
      },
    });
  };

  const clearAndReplaceAllProjectsWithAttachment = async (): Promise<{ success: boolean; count: number }> => {
    setSyncStatus('syncing');
    try {
      const importedOngoingProjects = await loadSeedProjects();
      setProjects(importedOngoingProjects);
      try {
        localStorage.setItem('bunyan_projects_cache', JSON.stringify(importedOngoingProjects));
        localStorage.setItem('bunyan_projects_version', WAHA_AL_MADAM_PROJECTS_VERSION);
        localStorage.removeItem('bunyan_deleted_project_ids_v1');
      } catch {}

      if (!canSyncCloudNow()) {
        for (const p of importedOngoingProjects) {
          enqueueSyncMutation({ collection: 'projects', docId: p.id, op: 'set', payload: p });
        }
        setPendingSyncCount(readSyncOutbox().length);
        setSyncStatus('offline');
        return { success: true, count: importedOngoingProjects.length };
      }

      try {
        const uid = auth.currentUser!.uid;
        const existingSnap = await getDocs(query(collection(db, 'projects'), where('ownerUid', '==', uid)));
        const deleteOps = existingSnap.docs.map(docSnap => ({
          type: 'delete' as const,
          collectionName: 'projects',
          docId: docSnap.id,
        }));
        if (deleteOps.length > 0) {
          await commitMutationsInChunks(deleteOps);
        }

        const setOps = importedOngoingProjects.map(p => ({
          type: 'set' as const,
          collectionName: 'projects',
          docId: p.id,
          payload: p,
        }));
        await commitMutationsInChunks(setOps);
        setSyncStatus('synced');
        setLastSyncTimestamp(new Date());
        return { success: true, count: importedOngoingProjects.length };
      } catch (cloudErr: any) {
        console.warn('Firestore cloud sync notice (queued offline):', cloudErr?.message);
        for (const p of importedOngoingProjects) {
          enqueueSyncMutation({ collection: 'projects', docId: p.id, op: 'set', payload: p });
        }
        setPendingSyncCount(readSyncOutbox().length);
        setSyncStatus(isConnectivityError(cloudErr) ? 'offline' : 'error');
        return { success: true, count: importedOngoingProjects.length };
      }
    } catch {
      setSyncStatus('error');
      return { success: false, count: 0 };
    }
  };

  const seedAllOngoingProjectsFromBackup = clearAndReplaceAllProjectsWithAttachment;

  // FIRESTORE GOVERNMENT TRANSACTIONS
  const addGovernmentTransaction = async (txData: Omit<GovernmentTransaction, 'id'>) => {
    setSyncStatus('syncing');
    const newId = `GTX-${Date.now()}`;
    const newTx: GovernmentTransaction = {
      id: newId,
      ...txData,
    };

    setGovernmentTransactions(prev => {
      const updated = [newTx, ...prev];
      try {
        localStorage.setItem('bunyan_gov_cache', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    if (!canSyncCloudNow()) {
      const q = enqueueSyncMutation({
        collection: 'government_transactions',
        docId: newId,
        op: 'set',
        payload: newTx,
      });
      setPendingSyncCount(q.length);
      setSyncStatus('offline');
      return;
    }

    try {
      await setDoc(doc(db, 'government_transactions', newId), { ...newTx, ownerUid: auth.currentUser!.uid });
      setSyncStatus(readSyncOutbox().length > 0 ? 'offline' : 'synced');
      setLastSyncTimestamp(new Date());
    } catch (err: any) {
      console.warn('Firestore gov transaction queued for retry:', err?.message);
      const q = enqueueSyncMutation({
        collection: 'government_transactions',
        docId: newId,
        op: 'set',
        payload: newTx,
      });
      setPendingSyncCount(q.length);
      setSyncStatus(isConnectivityError(err) ? 'offline' : 'error');
      try {
        handleFirestoreError(err, OperationType.WRITE, `government_transactions/${newId}`);
      } catch {
        // Handled
      }
    }
  };

  const updateGovernmentTransactionStatus = async (id: string, status: GovernmentTransaction['status']) => {
    setSyncStatus('syncing');
    const lastUpdateDate = new Date().toISOString().split('T')[0];

    setGovernmentTransactions(prev => {
      const updated = prev.map(tx => (tx.id === id ? { ...tx, status, lastUpdateDate } : tx));
      try {
        localStorage.setItem('bunyan_gov_cache', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    const payload = { status, lastUpdateDate };
    if (!canSyncCloudNow()) {
      const q = enqueueSyncMutation({
        collection: 'government_transactions',
        docId: id,
        op: 'update',
        payload,
      });
      setPendingSyncCount(q.length);
      setSyncStatus('offline');
      return;
    }

    try {
      await updateDoc(doc(db, 'government_transactions', id), payload);
      setSyncStatus(readSyncOutbox().length > 0 ? 'offline' : 'synced');
      setLastSyncTimestamp(new Date());
    } catch (err: any) {
      console.warn('Firestore gov update queued for retry:', err?.message);
      const q = enqueueSyncMutation({
        collection: 'government_transactions',
        docId: id,
        op: 'update',
        payload,
      });
      setPendingSyncCount(q.length);
      setSyncStatus(isConnectivityError(err) ? 'offline' : 'error');
      try {
        handleFirestoreError(err, OperationType.UPDATE, `government_transactions/${id}`);
      } catch {
        // Handled
      }
    }
  };

  const testSyncGovWebhook = async (id: string): Promise<boolean> => {
    const current = govTransactionsRef.current.find(tx => tx.id === id);
    const cycle: GovernmentTransaction['status'][] = ['in_review', 'pending_inspection', 'action_required', 'approved'];
    const currentIdx = current ? cycle.indexOf(current.status) : -1;
    const nextStatus = cycle[(currentIdx + 1) % cycle.length];
    await updateGovernmentTransactionStatus(id, nextStatus);
    return true;
  };

  // AUTHENTICATION
  const loginWithCredentials = (username: string, password?: string): { success: boolean; error?: string } => {
    const check = validateLocalCredentials(username, password);
    if (!check.valid) {
      return {
        success: false,
        error: language === 'ar' ? check.reasonAr : check.reasonEn,
      };
    }

    const companyUser: User = {
      id: 'USR-BUNYAN-ADMIN-01',
      name: COMPANY_PROFILE.platformNameAr,
      nameEn: COMPANY_PROFILE.platformNameEn,
      email: check.normalizedEmail || COMPANY_PROFILE.email,
      phone: COMPANY_PROFILE.phonesDisplay,
      companyName: COMPANY_PROFILE.platformFullNameAr,
      companyNameEn: COMPANY_PROFILE.platformFullNameEn,
      role: check.role || 'admin',
      biometricRegistered: true,
    };

    setCurrentUser(companyUser);
    setIsAuthenticated(true);
    localStorage.setItem(STORAGE_KEY_AUTH, 'true');
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(companyUser));
    return { success: true };
  };

  const loginWithBiometrics = async (): Promise<boolean> => {
    try {
      if (window.PublicKeyCredential && typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      }
    } catch {
      // fallback
    }

    await new Promise(r => setTimeout(r, 650));
    const companyUser: User = {
      id: 'USR-BUNYAN-ADMIN-01',
      name: COMPANY_PROFILE.platformNameAr,
      nameEn: COMPANY_PROFILE.platformNameEn,
      email: COMPANY_PROFILE.email,
      phone: COMPANY_PROFILE.phonesDisplay,
      companyName: COMPANY_PROFILE.platformFullNameAr,
      companyNameEn: COMPANY_PROFILE.platformFullNameEn,
      role: 'admin',
      biometricRegistered: true,
    };

    setCurrentUser(companyUser);
    setIsAuthenticated(true);
    localStorage.setItem(STORAGE_KEY_AUTH, 'true');
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(companyUser));
    return true;
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      await signInWithGooglePopup();
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || (language === 'ar' ? 'تعذر إتمام تسجيل الدخول عبر Google' : 'Google sign-in failed'),
      };
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    localStorage.removeItem(STORAGE_KEY_AUTH);
    localStorage.removeItem(STORAGE_KEY_USER);
    signOutFirebase().catch(() => {});
  };

  // COMPLETE INFRASTRUCTURE & SYSTEM BACKUP (Projects, Gov, Takeoff, BIM, PDF Keys)
  const exportSystemBackup = () => {
    const takeoffMeasurements = readAllTakeoffMeasurements();
    const takeoffSheets = readAllTakeoffSheets();
    const takeoffRates = readAllTakeoffRates();

    const bimModels: Record<string, any> = {};
    const pdfTakeoffData: Record<string, string> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const val = localStorage.getItem(key);
        if (val === null) continue;
        if (key.startsWith('albunyan_bim_model_')) {
          const projectId = key.slice('albunyan_bim_model_'.length);
          try {
            bimModels[projectId] = JSON.parse(val);
          } catch {}
        } else if (
          key.startsWith('albunyan_takeoff_m_') ||
          key.startsWith('albunyan_takeoff_calib_') ||
          key.startsWith('albunyan_takeoff_init_')
        ) {
          pdfTakeoffData[key] = val;
        }
      }
    } catch {}

    const backup = {
      version: '4.0.0-Complete-Engineering-Backup',
      timestamp: new Date().toISOString(),
      exportedBy: currentUser?.name || 'Bunyan Admin',
      projectsCount: projects.length,
      projects,
      governmentTransactions,
      takeoffSheets,
      takeoffMeasurements,
      takeoffRates,
      bimModels,
      pdfTakeoffData,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bunyan-full-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const restoreSystemBackup = async (jsonString: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') {
        return { success: false, error: 'ملف النسخة الاحتياطية غير صالح' };
      }
      setSyncStatus('syncing');

      const mutations: Array<{
        type: 'set';
        collectionName: 'projects' | 'government_transactions' | 'takeoff_sheets' | 'takeoff_measurements' | 'bim_models';
        docId: string;
        payload: Record<string, any>;
      }> = [];

      if (Array.isArray(parsed.projects)) {
        const sanitizedProjects = sanitizeSpreadsheetRows(parsed.projects) as unknown as Project[];
        const sorted = sortProjectsList(sanitizedProjects);
        setProjects(sorted);
        try {
          localStorage.setItem('bunyan_projects_cache', JSON.stringify(sorted));
        } catch {}
        for (const prj of sorted) {
          if (prj.id) {
            unmarkProjectDeleted(prj.id);
            mutations.push({ type: 'set', collectionName: 'projects', docId: prj.id, payload: prj });
          }
        }
      }
      if (Array.isArray(parsed.governmentTransactions)) {
        const sanitizedGov = sanitizeSpreadsheetRows(parsed.governmentTransactions) as unknown as GovernmentTransaction[];
        setGovernmentTransactions(sanitizedGov);
        try {
          localStorage.setItem('bunyan_gov_cache', JSON.stringify(sanitizedGov));
        } catch {}
        for (const tx of sanitizedGov) {
          if (tx.id) {
            mutations.push({ type: 'set', collectionName: 'government_transactions', docId: tx.id, payload: tx });
          }
        }
      }
      if (Array.isArray(parsed.takeoffSheets)) {
        try {
          localStorage.setItem(STORAGE_KEY_TAKEOFF_SHEETS, JSON.stringify(parsed.takeoffSheets));
        } catch {}
        for (const s of parsed.takeoffSheets) {
          if (s?.id) {
            mutations.push({ type: 'set', collectionName: 'takeoff_sheets', docId: s.id, payload: s });
          }
        }
      }
      if (Array.isArray(parsed.takeoffMeasurements)) {
        saveAllTakeoffMeasurements(parsed.takeoffMeasurements);
        for (const m of parsed.takeoffMeasurements) {
          if (m?.id) {
            mutations.push({ type: 'set', collectionName: 'takeoff_measurements', docId: m.id, payload: m });
          }
        }
      }
      if (Array.isArray(parsed.takeoffRates)) {
        try {
          localStorage.setItem(STORAGE_KEY_TAKEOFF_RATES, JSON.stringify(parsed.takeoffRates));
        } catch {}
      }
      if (parsed.bimModels && typeof parsed.bimModels === 'object') {
        for (const [projectId, modelData] of Object.entries(parsed.bimModels)) {
          if (!projectId || !modelData) continue;
          try {
            localStorage.setItem(`albunyan_bim_model_${projectId}`, JSON.stringify(modelData));
          } catch {}
          if (typeof modelData === 'object' && projectId !== 'default') {
            mutations.push({ type: 'set', collectionName: 'bim_models', docId: projectId, payload: modelData as Record<string, any> });
          }
        }
      }
      if (parsed.pdfTakeoffData && typeof parsed.pdfTakeoffData === 'object') {
        for (const [storageKey, rawValue] of Object.entries(parsed.pdfTakeoffData)) {
          if (
            typeof rawValue === 'string' &&
            (storageKey.startsWith('albunyan_takeoff_m_') ||
              storageKey.startsWith('albunyan_takeoff_calib_') ||
              storageKey.startsWith('albunyan_takeoff_init_'))
          ) {
            try {
              localStorage.setItem(storageKey, rawValue);
            } catch {}
          }
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(INTEGRATION_EVENT_TAKEOFF_UPDATED, { detail: { restored: true } }));
        window.dispatchEvent(new CustomEvent(INTEGRATION_EVENT_BIM_UPDATED, { detail: { restored: true } }));
      }

      if (mutations.length > 0) {
        if (!canSyncCloudNow()) {
          for (const mut of mutations) {
            enqueueSyncMutation({ collection: mut.collectionName, docId: mut.docId, op: 'set', payload: mut.payload });
          }
          setPendingSyncCount(readSyncOutbox().length);
          setSyncStatus('offline');
          return { success: true };
        }
        try {
          await commitMutationsInChunks(mutations);
        } catch (err: any) {
          console.warn('Backup restore chunked batch queued offline:', err?.message);
          for (const mut of mutations) {
            enqueueSyncMutation({ collection: mut.collectionName, docId: mut.docId, op: 'set', payload: mut.payload });
          }
          setPendingSyncCount(readSyncOutbox().length);
          setSyncStatus(isConnectivityError(err) ? 'offline' : 'error');
          return { success: true };
        }
      }

      setSyncStatus('synced');
      setLastSyncTimestamp(new Date());
      return { success: true };
    } catch (e: any) {
      setSyncStatus('error');
      return { success: false, error: e?.message || 'فشل استعادة النسخة الاحتياطية' };
    }
  };

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t,
        theme,
        toggleTheme,
        currentUser,
        isAuthenticated,
        isCloudAuthenticated,
        cloudUserEmail,
        activeTab,
        setActiveTab,
        projects,
        isProjectsLoading,
        selectedProject,
        setSelectedProject,
        governmentTransactions,
        syncStatus,
        pendingSyncCount,
        lastSyncTimestamp,
        flushSyncOutbox,
        addProject,
        updateProject,
        deleteProject,
        addProjectDocument,
        deleteProjectDocument,
        importProjectsFromJson,
        exportProjectsToJson,
        downloadStandardJsonTemplate,
        createSampleProjectForTesting,
        seedAllOngoingProjectsFromBackup,
        clearAndReplaceAllProjectsWithAttachment,
        addGovernmentTransaction,
        updateGovernmentTransactionStatus,
        testSyncGovWebhook,
        loginWithCredentials,
        loginWithBiometrics,
        loginWithGoogle,
        logout,
        exportSystemBackup,
        restoreSystemBackup,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
