export type Role = 'admin' | 'engineer' | 'accountant';

export interface User {
  id: string;
  name: string;
  nameEn?: string;
  email: string;
  phone?: string;
  companyName?: string;
  companyNameEn?: string;
  role: Role;
  avatarUrl?: string;
  biometricRegistered?: boolean;
}

export type ProjectStatus = 'permitting' | 'under_construction' | 'suspended' | 'completed';

export type ProjectType =
  | 'villa'
  | 'commercial_tower'
  | 'residential_complex'
  | 'warehouse'
  | 'infrastructure'
  | 'institutional';

export interface FinancialMilestone {
  id: string;
  title: string;
  percentage: number;
  amount: number;
  dueDate: string;
  status: 'pending' | 'invoiced' | 'paid' | 'delayed';
  invoiceNumber?: string;
  paidDate?: string;
}

export interface ConstructionPhase {
  id: string;
  name: string;
  nameEn: string;
  plannedWeight: number; // percentage of total project
  completionPercentage: number;
  status: 'not_started' | 'in_progress' | 'completed' | 'delayed';
  startDate?: string;
  targetEndDate?: string;
  actualEndDate?: string;
}

export interface ProjectDocument {
  id: string;
  title: string;
  category: 'architectural' | 'structural' | 'mep' | 'permit' | 'contract' | 'inspection' | 'financial';
  fileName: string;
  fileSize: string;
  uploadDate: string;
  status: 'approved' | 'draft' | 'under_review';
  url?: string;
  storageKey?: string;
}

export type GisCoordinateSource =
  | 'survey_croquis'
  | 'title_deed'
  | 'municipality_gis'
  | 'manual_entry'
  | 'unverified';

export type GisReliabilityStatus =
  | 'SURVEY VERIFIED'
  | 'TITLE DEED COORDS'
  | 'ESTIMATED / UNVERIFIED'
  | 'MISSING COORDINATES';

export interface GisPlotData {
  plotNumber: string;
  basinNumber: string;
  sectorName: string;
  emirate: string;
  latitude: number;
  longitude: number;
  plotAreaSqFt: number;
  plotAreaSqM: number;
  builtUpAreaSqFt: number;
  zoning: string;
  setbacks: {
    front: number; // meters
    rear: number;
    sideLeft: number;
    sideRight: number;
  };
  boundaryPoints?: { x: number; y: number }[]; // Relative polygon points for SVG/GIS canvas
  coordinateSource?: GisCoordinateSource;
  reliabilityStatus?: GisReliabilityStatus;
  utmEasting?: number;
  utmNorthing?: number;
  surveyReference?: string;
}

export interface Project {
  id: string;
  code: string; // e.g. BNY-2026-001
  name: string;
  nameEn: string;
  category: 'المشاريع الإنشائية' | 'Construction Projects'; // Auto-classified
  projectType: ProjectType;
  status: ProjectStatus;

  // Owner Info
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  ownerNationalId?: string;

  // Consultant Info
  consultantOffice: string;
  consultantEngineer: string;
  consultantPhone: string;
  consultantEmail?: string;
  consultantLicenseNo?: string;

  // Contractor / Bunyan Internal
  contractorBranch?: string;
  residentEngineer: string;

  // Permit & Licensing
  permitNumber: string;
  permitDate: string;
  permitExpiryDate: string;
  licensingAuthority: string; // e.g. بلدية الشارقة

  // Location & GIS
  gisData: GisPlotData;

  // Financials (AED)
  approvedBudget: number;
  invoicedAmount: number;
  paidAmount: number;
  retentionPercentage: number; // typically 10%

  // Progress
  actualProgress: number; // 0 - 100
  plannedProgress: number; // 0 - 100
  startDate: string;
  expectedCompletionDate: string;

  // Phases & Milestones
  phases: ConstructionPhase[];
  paymentMilestones: FinancialMilestone[];
  documents: ProjectDocument[];

  createdAt: string;
  updatedAt: string;
}

export type GovernmentAuthority =
  | 'sharjah_municipality'
  | 'sewa'
  | 'szhp'
  | 'civil_defense'
  | 'planning_survey'
  | 'municipalities_affairs'
  | 'sharjah_housing';

export interface GovernmentTransaction {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  authority: GovernmentAuthority;
  transactionNumber: string; // رقم المعاملة
  serviceName: string;
  submissionDate: string;
  lastUpdateDate: string;
  status: 'approved' | 'in_review' | 'action_required' | 'pending_inspection';
  reviewEngineer?: string;
  notes?: string;
  officialPortalUrl: string;
}

export interface SystemAuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  ipAddress?: string;
}

export interface BackupData {
  version: string;
  timestamp: string;
  exportedBy: string;
  projectsCount: number;
  projects: Project[];
  governmentTransactions: GovernmentTransaction[];
}
