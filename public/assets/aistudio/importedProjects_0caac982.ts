import { Project } from '../types';
import { WAHA_AL_MADAM_PROJECTS_VERSION } from './projectsMetadata';

export { WAHA_AL_MADAM_PROJECTS_VERSION };

/**
 * قاعدة بيانات المشاريع الإنشائية المعتمدة لشركة منظومة بنيان للمقاولات العامة
 * مصدر البيانات: waha_al_madam_projects_2026-11-02.json (35 مشروعاً بكامل التفاصيل)
 */
export const importedOngoingProjects: Project[] = [
  {
    "id": "proj-01",
    "code": "WM-P15",
    "name": "فيلا ارضي + ملحق + مظلة + سور حسب التصميم المعتمد",
    "nameEn": "Ground Floor Villa & Perimeter Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "هزاع سعيد سالم حضيرم الكتبي",
    "ownerPhone": "+971 50000000",
    "ownerEmail": "client.wmp15@bunyan-system.ae",
    "ownerNationalId": "784-1985-1000000-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 509871889",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4000",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "29/2020",
    "permitDate": "2020-03-15",
    "permitExpiryDate": "2021-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "15",
      "basinNumber": "1",
      "sectorName": "طوي محمد / المدام",
      "emirate": "الشارقة",
      "latitude": 24.958,
      "longitude": 55.762,
      "plotAreaSqFt": 10200,
      "plotAreaSqM": 948,
      "builtUpAreaSqFt": 7200,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 763500,
    "invoicedAmount": 648975,
    "paidAmount": 648975,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2020-03-15",
    "expectedCompletionDate": "2021-12-30",
    "phases": [
      {
        "id": "ms-proj-01-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2020-03-15",
        "targetEndDate": "2020-03-15"
      },
      {
        "id": "ms-proj-01-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2020-03-15",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-01-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2020-03-15",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-01-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 305400,
        "dueDate": "2020-03-15",
        "status": "paid",
        "paidDate": "2020-03-15",
        "invoiceNumber": "INV-WM-WM-P15-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-01-1",
        "title": "رخصة بناء معتمدة - 29/2020.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 29/2020.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2020-03-15",
        "status": "approved"
      },
      {
        "id": "doc-proj-01-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 15.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 15.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2020-03-15",
        "status": "approved"
      },
      {
        "id": "doc-proj-01-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2020-03-15",
        "status": "approved"
      }
    ],
    "createdAt": "2020-03-15",
    "updatedAt": "2026-10-18T16:32:01.717Z"
  },
  {
    "id": "proj-02",
    "code": "WM-P2275",
    "name": "فيلا طابق ارضي حسب التصميم المعتمد",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "عبد الله سليمان عبد الله الكابوري النقبي",
    "ownerPhone": "+971 503999700",
    "ownerEmail": "client.wmp2275@bunyan-system.ae",
    "ownerNationalId": "784-1985-1007777-1",
    "consultantOffice": "الرايه للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 566637559",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4001",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "216/2023",
    "permitDate": "2023-06-10",
    "permitExpiryDate": "2024-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "2275",
      "basinNumber": "2",
      "sectorName": "سيح المهب",
      "emirate": "الشارقة",
      "latitude": 24.971,
      "longitude": 55.773,
      "plotAreaSqFt": 10510,
      "plotAreaSqM": 976,
      "builtUpAreaSqFt": 7420,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 335000,
    "invoicedAmount": 284750,
    "paidAmount": 284750,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2023-06-10",
    "expectedCompletionDate": "2024-12-30",
    "phases": [
      {
        "id": "ms-proj-02-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2023-06-10",
        "targetEndDate": "2023-06-10"
      },
      {
        "id": "ms-proj-02-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2023-06-10",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-02-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2023-06-10",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-02-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 134000,
        "dueDate": "2023-06-10",
        "status": "paid",
        "paidDate": "2023-06-10",
        "invoiceNumber": "INV-WM-WM-P2275-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-02-1",
        "title": "رخصة بناء معتمدة - 216/2023.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 216/2023.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2023-06-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-02-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 2275.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 2275.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2023-06-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-02-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2023-06-10",
        "status": "approved"
      }
    ],
    "createdAt": "2023-06-10",
    "updatedAt": "2026-10-18T16:32:01.906Z"
  },
  {
    "id": "proj-03",
    "code": "WM-P685",
    "name": "اضافة توسعه في مسكن حكومي حسب التصميم المعتمد",
    "nameEn": "Sharjah Housing Expansion & Villa Addition",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "علي راشد سلطان فاضل الكتبي",
    "ownerPhone": "+971 566666594",
    "ownerEmail": "client.wmp685@bunyan-system.ae",
    "ownerNationalId": "784-1985-1015554-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 509871889",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4002",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. طارق منصور الزعابي",
    "permitNumber": "51/2022",
    "permitDate": "2022-04-18",
    "permitExpiryDate": "2023-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "685",
      "basinNumber": "3",
      "sectorName": "طويلع/المدام",
      "emirate": "الشارقة",
      "latitude": 24.984,
      "longitude": 55.784,
      "plotAreaSqFt": 10820,
      "plotAreaSqM": 1005,
      "builtUpAreaSqFt": 7640,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 700000,
    "invoicedAmount": 595000,
    "paidAmount": 595000,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2022-04-18",
    "expectedCompletionDate": "2023-12-30",
    "phases": [
      {
        "id": "ms-proj-03-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2022-04-18",
        "targetEndDate": "2022-04-18"
      },
      {
        "id": "ms-proj-03-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2022-04-18",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-03-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2022-04-18",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-03-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 280000,
        "dueDate": "2022-04-18",
        "status": "paid",
        "paidDate": "2022-04-18",
        "invoiceNumber": "INV-WM-WM-P685-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-03-1",
        "title": "رخصة بناء معتمدة - 51/2022.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 51/2022.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2022-04-18",
        "status": "approved"
      },
      {
        "id": "doc-proj-03-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 685.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 685.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2022-04-18",
        "status": "approved"
      },
      {
        "id": "doc-proj-03-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2022-04-18",
        "status": "approved"
      }
    ],
    "createdAt": "2022-04-18",
    "updatedAt": "2026-10-18T16:32:02.112Z"
  },
  {
    "id": "proj-04",
    "code": "WM-P315",
    "name": "ملحق + غرفة حارس + مخزن + غرفة كهرباء",
    "nameEn": "Steel Shed, Warehouse & Facility Units",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "مزرعة",
    "ownerPhone": "+971 52 941 7723",
    "ownerEmail": "client.wmp315@bunyan-system.ae",
    "ownerNationalId": "784-1985-1023331-1",
    "consultantOffice": "سواكن للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 534 9900",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4003",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. يوسف خليل الحمادي",
    "permitNumber": "9/2024",
    "permitDate": "2024-01-22",
    "permitExpiryDate": "2025-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "315",
      "basinNumber": "4",
      "sectorName": "قطاه زراعي/البطايح",
      "emirate": "الشارقة",
      "latitude": 24.997,
      "longitude": 55.795,
      "plotAreaSqFt": 11130,
      "plotAreaSqM": 1034,
      "builtUpAreaSqFt": 7860,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 30000,
    "invoicedAmount": 25500,
    "paidAmount": 25500,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2024-01-22",
    "expectedCompletionDate": "2025-12-30",
    "phases": [
      {
        "id": "ms-proj-04-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-01-22",
        "targetEndDate": "2024-01-22"
      },
      {
        "id": "ms-proj-04-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-01-22",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-04-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2024-01-22",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-04-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 12000,
        "dueDate": "2024-01-22",
        "status": "paid",
        "paidDate": "2024-01-22",
        "invoiceNumber": "INV-WM-WM-P315-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-04-1",
        "title": "رخصة بناء معتمدة - 9/2024.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 9/2024.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2024-01-22",
        "status": "approved"
      },
      {
        "id": "doc-proj-04-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 315.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 315.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2024-01-22",
        "status": "approved"
      },
      {
        "id": "doc-proj-04-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2024-01-22",
        "status": "approved"
      }
    ],
    "createdAt": "2024-01-22",
    "updatedAt": "2026-10-18T16:32:02.293Z"
  },
  {
    "id": "proj-05",
    "code": "WM-P248",
    "name": "مبنى دور أرضي تجاري + طابق أول حسب التصميم المعتمد",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "completed",
    "ownerName": "محمد سيف سعيد خصونى الكتبى",
    "ownerPhone": "+971 50000000",
    "ownerEmail": "client.wmp248@bunyan-system.ae",
    "ownerNationalId": "784-1985-1031108-1",
    "consultantOffice": "سواكن للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 556002216",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4004",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "292/2015",
    "permitDate": "2015-11-05",
    "permitExpiryDate": "2016-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "248",
      "basinNumber": "5",
      "sectorName": "مليحة / تجارية",
      "emirate": "الشارقة",
      "latitude": 25.01,
      "longitude": 55.806,
      "plotAreaSqFt": 11440,
      "plotAreaSqM": 1063,
      "builtUpAreaSqFt": 8080,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 700000,
    "invoicedAmount": 700000,
    "paidAmount": 700000,
    "retentionPercentage": 10,
    "actualProgress": 100,
    "plannedProgress": 100,
    "startDate": "2015-11-05",
    "expectedCompletionDate": "2016-12-30",
    "phases": [
      {
        "id": "ms-proj-05-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2015-11-05",
        "targetEndDate": "2015-11-05"
      },
      {
        "id": "ms-proj-05-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2015-11-05",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-05-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2015-11-05",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-05-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 280000,
        "dueDate": "2015-11-05",
        "status": "paid",
        "paidDate": "2015-11-05",
        "invoiceNumber": "INV-WM-WM-P248-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-05-1",
        "title": "رخصة بناء معتمدة - 292/2015.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 292/2015.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2015-11-05",
        "status": "approved"
      },
      {
        "id": "doc-proj-05-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 248.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 248.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2015-11-05",
        "status": "approved"
      },
      {
        "id": "doc-proj-05-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2015-11-05",
        "status": "approved"
      }
    ],
    "createdAt": "2015-11-05",
    "updatedAt": "2026-10-18T16:32:02.477Z"
  },
  {
    "id": "proj-06",
    "code": "WM-P337",
    "name": "بناء فيلا طابق ارضى +غرف حارس حسب التصميم المعتمد",
    "nameEn": "Ground Floor Villa & Perimeter Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "زكية عبد الله عبد الغني الحمادي",
    "ownerPhone": "+971 506341234",
    "ownerEmail": "client.wmp337@bunyan-system.ae",
    "ownerNationalId": "784-1985-1038885-1",
    "consultantOffice": "الرايه للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 566637559",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4005",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "109/2024",
    "permitDate": "2024-05-14",
    "permitExpiryDate": "2025-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "337",
      "basinNumber": "6",
      "sectorName": "المالحة / الذيد",
      "emirate": "الشارقة",
      "latitude": 25.023,
      "longitude": 55.817,
      "plotAreaSqFt": 11750,
      "plotAreaSqM": 1092,
      "builtUpAreaSqFt": 8300,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 431000,
    "invoicedAmount": 366350,
    "paidAmount": 366350,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2024-05-14",
    "expectedCompletionDate": "2025-12-30",
    "phases": [
      {
        "id": "ms-proj-06-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-05-14",
        "targetEndDate": "2024-05-14"
      },
      {
        "id": "ms-proj-06-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-05-14",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-06-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2024-05-14",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-06-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 172400,
        "dueDate": "2024-05-14",
        "status": "paid",
        "paidDate": "2024-05-14",
        "invoiceNumber": "INV-WM-WM-P337-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-06-1",
        "title": "رخصة بناء معتمدة - 109/2024.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 109/2024.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2024-05-14",
        "status": "approved"
      },
      {
        "id": "doc-proj-06-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 337.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 337.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2024-05-14",
        "status": "approved"
      },
      {
        "id": "doc-proj-06-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2024-05-14",
        "status": "approved"
      }
    ],
    "createdAt": "2024-05-14",
    "updatedAt": "2026-10-18T16:32:02.658Z"
  },
  {
    "id": "proj-07",
    "code": "WM-P2040",
    "name": "محلات تجارية + استوديوهات دور ارضي حسب التصميم المعتمد",
    "nameEn": "Commercial Shops & Studios Construction",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "under_construction",
    "ownerName": "عيده محمد حاظر المهيري",
    "ownerPhone": "+971 50 0000000",
    "ownerEmail": "client.wmp2040@bunyan-system.ae",
    "ownerNationalId": "784-1985-1046662-1",
    "consultantOffice": "الرايه للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 566637559",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4006",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "28/2024",
    "permitDate": "2024-02-19",
    "permitExpiryDate": "2025-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "2040",
      "basinNumber": "7",
      "sectorName": "تجارية//المدام",
      "emirate": "الشارقة",
      "latitude": 25.036,
      "longitude": 55.828,
      "plotAreaSqFt": 12060,
      "plotAreaSqM": 1120,
      "builtUpAreaSqFt": 8520,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 371000,
    "invoicedAmount": 315350,
    "paidAmount": 315350,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2024-02-19",
    "expectedCompletionDate": "2025-12-30",
    "phases": [
      {
        "id": "ms-proj-07-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-02-19",
        "targetEndDate": "2024-02-19"
      },
      {
        "id": "ms-proj-07-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-02-19",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-07-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2024-02-19",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-07-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 148400,
        "dueDate": "2024-02-19",
        "status": "paid",
        "paidDate": "2024-02-19",
        "invoiceNumber": "INV-WM-WM-P2040-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-07-1",
        "title": "رخصة بناء معتمدة - 28/2024.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 28/2024.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2024-02-19",
        "status": "approved"
      },
      {
        "id": "doc-proj-07-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 2040.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 2040.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2024-02-19",
        "status": "approved"
      },
      {
        "id": "doc-proj-07-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2024-02-19",
        "status": "approved"
      }
    ],
    "createdAt": "2024-02-19",
    "updatedAt": "2026-10-18T16:32:02.842Z"
  },
  {
    "id": "proj-08",
    "code": "WM-P190",
    "name": "وحدة سكنية طابق أرضي + ملحق خدمات + غرفة حارس + غرفة كهرباء",
    "nameEn": "Security Room & Boundary Wall Unit",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "مريم محمد خلفان محمد الرومي",
    "ownerPhone": "+971556066888",
    "ownerEmail": "client.wmp190@bunyan-system.ae",
    "ownerNationalId": "784-1985-1054439-1",
    "consultantOffice": "الابتكار المعماري للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+97100000000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4007",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. يوسف خليل الحمادي",
    "permitNumber": "13/2023",
    "permitDate": "2023-02-08",
    "permitExpiryDate": "2024-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "190",
      "basinNumber": "8",
      "sectorName": "قطاه زراعي/البطايح",
      "emirate": "الشارقة",
      "latitude": 25.049,
      "longitude": 55.839,
      "plotAreaSqFt": 12370,
      "plotAreaSqM": 1149,
      "builtUpAreaSqFt": 8740,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 500000,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2023-02-08",
    "expectedCompletionDate": "2024-12-30",
    "phases": [
      {
        "id": "ms-proj-08-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2023-02-08",
        "targetEndDate": "2023-02-08"
      },
      {
        "id": "ms-proj-08-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2023-02-08",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-08-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2023-02-08",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [],
    "documents": [
      {
        "id": "doc-proj-08-1",
        "title": "رخصة بناء معتمدة - 13/2023.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 13/2023.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2023-02-08",
        "status": "approved"
      },
      {
        "id": "doc-proj-08-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 190.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 190.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2023-02-08",
        "status": "approved"
      },
      {
        "id": "doc-proj-08-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2023-02-08",
        "status": "approved"
      }
    ],
    "createdAt": "2023-02-08",
    "updatedAt": "2026-10-18T16:32:03.028Z"
  },
  {
    "id": "proj-09",
    "code": "WM-P407",
    "name": "بناء عدد (15) محلات + عدد (6) مكاتب +غرف خدمات +اسوار حسب التصميم المعتمد",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "under_construction",
    "ownerName": "حموده محمد علي حموده الكتبي",
    "ownerPhone": "+971544111110",
    "ownerEmail": "client.wmp407@bunyan-system.ae",
    "ownerNationalId": "784-1985-1062216-1",
    "consultantOffice": "ثلاثمائة وستون درجة للتصميم الداخلي",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971509510047",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4008",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "244/2024",
    "permitDate": "2024-09-12",
    "permitExpiryDate": "2025-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "407",
      "basinNumber": "9",
      "sectorName": "الذيد - صناعية",
      "emirate": "الشارقة",
      "latitude": 25.062,
      "longitude": 55.85,
      "plotAreaSqFt": 12680,
      "plotAreaSqM": 1178,
      "builtUpAreaSqFt": 8960,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 650500,
    "invoicedAmount": 552925,
    "paidAmount": 552925,
    "retentionPercentage": 10,
    "actualProgress": 85,
    "plannedProgress": 90,
    "startDate": "2024-09-12",
    "expectedCompletionDate": "2025-12-30",
    "phases": [
      {
        "id": "ms-proj-09-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-09-12",
        "targetEndDate": "2024-09-12"
      },
      {
        "id": "ms-proj-09-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2024-09-12",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-09-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2024-09-12",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-09-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 260200,
        "dueDate": "2024-09-12",
        "status": "paid",
        "paidDate": "2024-09-12",
        "invoiceNumber": "INV-WM-WM-P407-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-09-1",
        "title": "رخصة بناء معتمدة - 244/2024.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 244/2024.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2024-09-12",
        "status": "approved"
      },
      {
        "id": "doc-proj-09-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 407.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 407.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2024-09-12",
        "status": "approved"
      },
      {
        "id": "doc-proj-09-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2024-09-12",
        "status": "approved"
      }
    ],
    "createdAt": "2024-09-12",
    "updatedAt": "2026-10-18T16:32:03.210Z"
  },
  {
    "id": "proj-10",
    "code": "WM-P405",
    "name": "مكتب ارضي نموذج دائرة التخطيط والمساحه المعتمد رقم office 2A + سور",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "عبدالله سالم على حموده الكتبي",
    "ownerPhone": "+971504888869",
    "ownerEmail": "client.wmp405@bunyan-system.ae",
    "ownerNationalId": "784-1985-1069993-1",
    "consultantOffice": "الاستشاري غير محدد",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+97160000000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4009",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "123/2025",
    "permitDate": "2025-02-11",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "405",
      "basinNumber": "10",
      "sectorName": "الصجعة (S) - صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.075,
      "longitude": 55.861,
      "plotAreaSqFt": 12990,
      "plotAreaSqM": 1207,
      "builtUpAreaSqFt": 9180,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 120000,
    "invoicedAmount": 84000,
    "paidAmount": 84000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-02-11",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-10-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-11",
        "targetEndDate": "2025-02-11"
      },
      {
        "id": "ms-proj-10-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-11",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-10-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-02-11",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-10-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 48000,
        "dueDate": "2025-02-11",
        "status": "paid",
        "paidDate": "2025-02-11",
        "invoiceNumber": "INV-WM-WM-P405-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-10-1",
        "title": "رخصة بناء معتمدة - 123/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 123/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-02-11",
        "status": "approved"
      },
      {
        "id": "doc-proj-10-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 405.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 405.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-02-11",
        "status": "approved"
      },
      {
        "id": "doc-proj-10-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-02-11",
        "status": "approved"
      }
    ],
    "createdAt": "2025-02-11",
    "updatedAt": "2026-10-18T16:32:03.390Z"
  },
  {
    "id": "proj-11",
    "code": "WM-P661",
    "name": "مكتب ارضي نموذج دائرة التخطيط والمساحه المعتمد رقم Office 2A + سور",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "خلفان سالم على حموده الكتبى",
    "ownerPhone": "+971547656000",
    "ownerEmail": "client.wmp661@bunyan-system.ae",
    "ownerNationalId": "784-1985-1077770-1",
    "consultantOffice": "الاستشاري غير محدد",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 0000 0000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4010",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "137/2025",
    "permitDate": "2025-02-24",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "661",
      "basinNumber": "1",
      "sectorName": "الصجعة (S) - صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.088,
      "longitude": 55.872,
      "plotAreaSqFt": 13300,
      "plotAreaSqM": 1236,
      "builtUpAreaSqFt": 9400,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 120000,
    "invoicedAmount": 84000,
    "paidAmount": 84000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-02-24",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-11-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-24",
        "targetEndDate": "2025-02-24"
      },
      {
        "id": "ms-proj-11-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-24",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-11-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-02-24",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-11-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 48000,
        "dueDate": "2025-02-24",
        "status": "paid",
        "paidDate": "2025-02-24",
        "invoiceNumber": "INV-WM-WM-P661-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-11-1",
        "title": "رخصة بناء معتمدة - 137/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 137/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-02-24",
        "status": "approved"
      },
      {
        "id": "doc-proj-11-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 661.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 661.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-02-24",
        "status": "approved"
      },
      {
        "id": "doc-proj-11-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-02-24",
        "status": "approved"
      },
      {
        "id": "doc-1793559184751-hyo44",
        "title": "اجازة بناء_compressed.pdf",
        "category": "structural",
        "fileName": "اجازة بناء_compressed.pdf",
        "fileSize": "0.1 MB",
        "uploadDate": "2026-11-01",
        "status": "approved"
      }
    ],
    "createdAt": "2025-02-24",
    "updatedAt": "2026-11-01T18:53:04.753Z"
  },
  {
    "id": "proj-12",
    "code": "WM-P830",
    "name": "فيلا ارضي + اول + سور حسب التصميم المعتمد",
    "nameEn": "Ground + First Floor Villa Construction",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "راشد حجي سالم الدرسي الكعبي",
    "ownerPhone": "+971502306022",
    "ownerEmail": "client.wmp830@bunyan-system.ae",
    "ownerNationalId": "784-1985-1085547-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971509871889",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4011",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "3/2025",
    "permitDate": "2025-01-07",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "830",
      "basinNumber": "2",
      "sectorName": "فلي الجنوبي / المدام",
      "emirate": "الشارقة",
      "latitude": 25.101,
      "longitude": 55.883,
      "plotAreaSqFt": 13610,
      "plotAreaSqM": 1264,
      "builtUpAreaSqFt": 9620,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 2100000,
    "invoicedAmount": 1470000,
    "paidAmount": 1470000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-01-07",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-12-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-01-07",
        "targetEndDate": "2025-01-07"
      },
      {
        "id": "ms-proj-12-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-01-07",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-12-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-01-07",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-12-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 840000,
        "dueDate": "2025-01-07",
        "status": "paid",
        "paidDate": "2025-01-07",
        "invoiceNumber": "INV-WM-WM-P830-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-12-1",
        "title": "رخصة بناء معتمدة - 3/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 3/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-01-07",
        "status": "approved"
      },
      {
        "id": "doc-proj-12-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 830.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 830.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-01-07",
        "status": "approved"
      },
      {
        "id": "doc-proj-12-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-01-07",
        "status": "approved"
      }
    ],
    "createdAt": "2025-01-07",
    "updatedAt": "2026-10-18T16:32:03.758Z"
  },
  {
    "id": "proj-13",
    "code": "WM-P607",
    "name": "بناء فيلا طابق ارضى +ملحق خدمات +اسوار حسب التصميم المعتمد",
    "nameEn": "Ground Floor Villa & Perimeter Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "فاروق محمد عبد الرحيم عبد الواحد الزرعوني",
    "ownerPhone": "+971567773456",
    "ownerEmail": "client.wmp607@bunyan-system.ae",
    "ownerNationalId": "784-1985-1093324-1",
    "consultantOffice": "الرؤية المتكاملة للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971564180939",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4012",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "35/2025",
    "permitDate": "2025-01-28",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "607",
      "basinNumber": "3",
      "sectorName": "وشاح 1 / الذيد",
      "emirate": "الشارقة",
      "latitude": 25.114,
      "longitude": 55.894,
      "plotAreaSqFt": 13920,
      "plotAreaSqM": 1293,
      "builtUpAreaSqFt": 9840,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 800000,
    "invoicedAmount": 560000,
    "paidAmount": 560000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-01-28",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-13-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-01-28",
        "targetEndDate": "2025-01-28"
      },
      {
        "id": "ms-proj-13-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-01-28",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-13-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-01-28",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-13-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 320000,
        "dueDate": "2025-01-28",
        "status": "paid",
        "paidDate": "2025-01-28",
        "invoiceNumber": "INV-WM-WM-P607-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-13-1",
        "title": "رخصة بناء معتمدة - 35/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 35/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-01-28",
        "status": "approved"
      },
      {
        "id": "doc-proj-13-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 607.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 607.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-01-28",
        "status": "approved"
      },
      {
        "id": "doc-proj-13-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-01-28",
        "status": "approved"
      }
    ],
    "createdAt": "2025-01-28",
    "updatedAt": "2026-10-18T16:32:03.941Z"
  },
  {
    "id": "proj-14",
    "code": "WM-P2424",
    "name": "بناء فيلا طابق ارضى +غرفة حارس +اسوار حسب التصميم المعتمد",
    "nameEn": "Ground Floor Villa & Perimeter Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "علياء احمد حسين",
    "ownerPhone": "+971505866007",
    "ownerEmail": "client.wmp2424@bunyan-system.ae",
    "ownerNationalId": "784-1985-1101101-1",
    "consultantOffice": "الرايه للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971566637559",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4013",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "42/2025",
    "permitDate": "2025-02-03",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "2424",
      "basinNumber": "4",
      "sectorName": "سيح المهب / الذيد",
      "emirate": "الشارقة",
      "latitude": 25.127,
      "longitude": 55.905,
      "plotAreaSqFt": 14230,
      "plotAreaSqM": 1322,
      "builtUpAreaSqFt": 10060,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 300000,
    "invoicedAmount": 210000,
    "paidAmount": 210000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-02-03",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-14-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-03",
        "targetEndDate": "2025-02-03"
      },
      {
        "id": "ms-proj-14-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-03",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-14-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-02-03",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-14-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 120000,
        "dueDate": "2025-02-03",
        "status": "paid",
        "paidDate": "2025-02-03",
        "invoiceNumber": "INV-WM-WM-P2424-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-14-1",
        "title": "رخصة بناء معتمدة - 42/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 42/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-02-03",
        "status": "approved"
      },
      {
        "id": "doc-proj-14-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 2424.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 2424.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-02-03",
        "status": "approved"
      },
      {
        "id": "doc-proj-14-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-02-03",
        "status": "approved"
      }
    ],
    "createdAt": "2025-02-03",
    "updatedAt": "2026-10-18T16:32:04.123Z"
  },
  {
    "id": "proj-15",
    "code": "WM-P3483",
    "name": "مظلة مغلقة + سور حسب التصميم المعتمد",
    "nameEn": "Covered Canopy & Boundary Wall Construction",
    "category": "المشاريع الإنشائية",
    "projectType": "warehouse",
    "status": "under_construction",
    "ownerName": "مينجز هان لو  (صب كونتراكت)",
    "ownerPhone": "+971528192442",
    "ownerEmail": "client.wmp3483@bunyan-system.ae",
    "ownerNationalId": "784-1985-1108878-1",
    "consultantOffice": "الرؤية الذكية للاستشارات الهندسيه ذ.م.م.ش.ش.و",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971522714856",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4014",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. طارق منصور الزعابي",
    "permitNumber": "50/2025",
    "permitDate": "2025-02-14",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "3483",
      "basinNumber": "5",
      "sectorName": "المدينة القاسمية/المدام",
      "emirate": "الشارقة",
      "latitude": 25.14,
      "longitude": 55.916,
      "plotAreaSqFt": 14540,
      "plotAreaSqM": 1351,
      "builtUpAreaSqFt": 10280,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 840000,
    "invoicedAmount": 588000,
    "paidAmount": 588000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-02-14",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-15-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-14",
        "targetEndDate": "2025-02-14"
      },
      {
        "id": "ms-proj-15-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-14",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-15-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-02-14",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-15-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 336000,
        "dueDate": "2025-02-14",
        "status": "paid",
        "paidDate": "2025-02-14",
        "invoiceNumber": "INV-WM-WM-P3483-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-15-1",
        "title": "رخصة بناء معتمدة - 50/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 50/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-02-14",
        "status": "approved"
      },
      {
        "id": "doc-proj-15-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 3483.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 3483.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-02-14",
        "status": "approved"
      },
      {
        "id": "doc-proj-15-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-02-14",
        "status": "approved"
      }
    ],
    "createdAt": "2025-02-14",
    "updatedAt": "2026-10-18T16:32:04.307Z"
  },
  {
    "id": "proj-16",
    "code": "WM-P317",
    "name": "غرفة حارس + سور",
    "nameEn": "Security Room & Boundary Wall Unit",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "احلام حمدان محمد جرش السويدي",
    "ownerPhone": "+971554993322",
    "ownerEmail": "client.wmp317@bunyan-system.ae",
    "ownerNationalId": "784-1985-1116655-1",
    "consultantOffice": "موزاييك للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971521401200",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4015",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "51/2025",
    "permitDate": "2025-02-15",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "317",
      "basinNumber": "6",
      "sectorName": "قطاه زراعي/البطايح",
      "emirate": "الشارقة",
      "latitude": 25.153,
      "longitude": 55.927,
      "plotAreaSqFt": 14850,
      "plotAreaSqM": 1380,
      "builtUpAreaSqFt": 10500,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 52500,
    "invoicedAmount": 36750,
    "paidAmount": 36750,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-02-15",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-16-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-15",
        "targetEndDate": "2025-02-15"
      },
      {
        "id": "ms-proj-16-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-15",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-16-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-02-15",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-16-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 21000,
        "dueDate": "2025-02-15",
        "status": "paid",
        "paidDate": "2025-02-15",
        "invoiceNumber": "INV-WM-WM-P317-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-16-1",
        "title": "رخصة بناء معتمدة - 51/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 51/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-02-15",
        "status": "approved"
      },
      {
        "id": "doc-proj-16-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 317.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 317.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-02-15",
        "status": "approved"
      },
      {
        "id": "doc-proj-16-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-02-15",
        "status": "approved"
      }
    ],
    "createdAt": "2025-02-15",
    "updatedAt": "2026-10-18T16:32:04.494Z"
  },
  {
    "id": "proj-17",
    "code": "WM-P1029",
    "name": "محلات ارضي حسب التصميم المعتمد",
    "nameEn": "Commercial Shops & Studios Construction",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "under_construction",
    "ownerName": "حسن احمدمنصور منصور احمد ابراهيم",
    "ownerPhone": "+971503700206",
    "ownerEmail": "client.wmp1029@bunyan-system.ae",
    "ownerNationalId": "784-1985-1124432-1",
    "consultantOffice": "الرؤية الذكية للاستشارات الهندسيه ذ.م.م.ش.ش.و",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+9715221714856",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4016",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "59/2025",
    "permitDate": "2025-02-22",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "1029",
      "basinNumber": "7",
      "sectorName": "المدينة القاسمية/المدام",
      "emirate": "الشارقة",
      "latitude": 25.166,
      "longitude": 55.938,
      "plotAreaSqFt": 15160,
      "plotAreaSqM": 1408,
      "builtUpAreaSqFt": 10720,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 640500,
    "invoicedAmount": 448350,
    "paidAmount": 448350,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-02-22",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-17-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-22",
        "targetEndDate": "2025-02-22"
      },
      {
        "id": "ms-proj-17-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-02-22",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-17-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-02-22",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-17-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 256200,
        "dueDate": "2025-02-22",
        "status": "paid",
        "paidDate": "2025-02-22",
        "invoiceNumber": "INV-WM-WM-P1029-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-17-1",
        "title": "رخصة بناء معتمدة - 59/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 59/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-02-22",
        "status": "approved"
      },
      {
        "id": "doc-proj-17-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 1029.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 1029.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-02-22",
        "status": "approved"
      },
      {
        "id": "doc-proj-17-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-02-22",
        "status": "approved"
      }
    ],
    "createdAt": "2025-02-22",
    "updatedAt": "2026-10-18T16:32:04.672Z"
  },
  {
    "id": "proj-18",
    "code": "WM-P8950",
    "name": "مبنى محلات وخدمات ومكتب ارضي نموذج دائرة التخطيط والمساحه المعتمد رقم Shops 4A + سور",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "under_construction",
    "ownerName": "حسين فاروق  محمد هادي عبد الرحيم محمد",
    "ownerPhone": "+971503666275",
    "ownerEmail": "client.wmp8950@bunyan-system.ae",
    "ownerNationalId": "784-1985-1132209-1",
    "consultantOffice": "الاستشاري غير محدد",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+97100000000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4017",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "1223/2025",
    "permitDate": "2025-06-18",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "8950",
      "basinNumber": "8",
      "sectorName": "الصجعة-صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.179,
      "longitude": 55.949,
      "plotAreaSqFt": 15470,
      "plotAreaSqM": 1437,
      "builtUpAreaSqFt": 10940,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 220000,
    "invoicedAmount": 154000,
    "paidAmount": 154000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-06-18",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-18-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-06-18",
        "targetEndDate": "2025-06-18"
      },
      {
        "id": "ms-proj-18-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-06-18",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-18-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-06-18",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-18-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 88000,
        "dueDate": "2025-06-18",
        "status": "paid",
        "paidDate": "2025-06-18",
        "invoiceNumber": "INV-WM-WM-P8950-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-18-1",
        "title": "رخصة بناء معتمدة - 1223/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 1223/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-06-18",
        "status": "approved"
      },
      {
        "id": "doc-proj-18-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 8950.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 8950.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-06-18",
        "status": "approved"
      },
      {
        "id": "doc-proj-18-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-06-18",
        "status": "approved"
      }
    ],
    "createdAt": "2025-06-18",
    "updatedAt": "2026-10-18T16:32:04.865Z"
  },
  {
    "id": "proj-19",
    "code": "WM-P3722",
    "name": "اضافة محل حسب التصميم المعتمد",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "completed",
    "ownerName": "منى محمد معضد سعيد الكتبى",
    "ownerPhone": "+97100000000",
    "ownerEmail": "client.wmp3722@bunyan-system.ae",
    "ownerNationalId": "784-1985-1139986-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971509871889",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4018",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "45/2021",
    "permitDate": "2021-05-10",
    "permitExpiryDate": "2022-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "3722",
      "basinNumber": "9",
      "sectorName": "تجارية/المدام",
      "emirate": "الشارقة",
      "latitude": 25.192,
      "longitude": 55.96,
      "plotAreaSqFt": 15780,
      "plotAreaSqM": 1466,
      "builtUpAreaSqFt": 11160,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 65000,
    "invoicedAmount": 65000,
    "paidAmount": 65000,
    "retentionPercentage": 10,
    "actualProgress": 100,
    "plannedProgress": 100,
    "startDate": "2021-05-10",
    "expectedCompletionDate": "2022-12-30",
    "phases": [
      {
        "id": "ms-proj-19-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2021-05-10",
        "targetEndDate": "2021-05-10"
      },
      {
        "id": "ms-proj-19-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2021-05-10",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-19-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2021-05-10",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-19-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 26000,
        "dueDate": "2021-05-10",
        "status": "paid",
        "paidDate": "2021-05-10",
        "invoiceNumber": "INV-WM-WM-P3722-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-19-1",
        "title": "رخصة بناء معتمدة - 45/2021.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 45/2021.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2021-05-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-19-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 3722.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 3722.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2021-05-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-19-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2021-05-10",
        "status": "approved"
      }
    ],
    "createdAt": "2021-05-10",
    "updatedAt": "2026-10-18T16:32:05.058Z"
  },
  {
    "id": "proj-20",
    "code": "WM-P17036",
    "name": "مكتب ارضي نموذج التخطيط والمساحه معتمد رقم office 2B + سور",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "suspended",
    "ownerName": ": الشيخ احمد سلطان بن خالد بن محمد القاسمي",
    "ownerPhone": "+971506330116",
    "ownerEmail": "client.wmp17036@bunyan-system.ae",
    "ownerNationalId": "784-1985-1147763-1",
    "consultantOffice": "الاستشاري غير محدد",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+97100000000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4019",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "1673/2025",
    "permitDate": "2025-08-04",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "17036",
      "basinNumber": "10",
      "sectorName": "الصجعة-صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.205,
      "longitude": 55.971,
      "plotAreaSqFt": 16090,
      "plotAreaSqM": 1495,
      "builtUpAreaSqFt": 11380,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 500000,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 15,
    "plannedProgress": 20,
    "startDate": "2025-08-04",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-20-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2025-08-04",
        "targetEndDate": "2025-08-04"
      },
      {
        "id": "ms-proj-20-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2025-08-04",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-20-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2025-08-04",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [],
    "documents": [
      {
        "id": "doc-proj-20-1",
        "title": "رخصة بناء معتمدة - 1673/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 1673/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-08-04",
        "status": "approved"
      },
      {
        "id": "doc-proj-20-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 17036.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 17036.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-08-04",
        "status": "approved"
      },
      {
        "id": "doc-proj-20-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-08-04",
        "status": "approved"
      }
    ],
    "createdAt": "2025-08-04",
    "updatedAt": "2026-10-18T16:32:05.240Z"
  },
  {
    "id": "proj-21",
    "code": "WM-P1166",
    "name": "بناء فيلا دور أرضي + ترخيص مبانى قائمة ( ملحق خدمات + عدد 3 مظلات + غرفة كهرباء + أسوار ) حسب التصميم المعتمد",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "سيف مطر راشد الشامسي",
    "ownerPhone": "+971 52 419 7784",
    "ownerEmail": "client.wmp1166@bunyan-system.ae",
    "ownerNationalId": "784-1985-1155540-1",
    "consultantOffice": "اوتاد للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 577 6633",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4020",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. يوسف خليل الحمادي",
    "permitNumber": "217/2025",
    "permitDate": "2025-04-19",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "1166",
      "basinNumber": "1",
      "sectorName": "سيح السداة",
      "emirate": "الشارقة",
      "latitude": 25.218,
      "longitude": 55.982,
      "plotAreaSqFt": 16400,
      "plotAreaSqM": 1524,
      "builtUpAreaSqFt": 11600,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 1560000,
    "invoicedAmount": 1092000,
    "paidAmount": 1092000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-04-19",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-21-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-04-19",
        "targetEndDate": "2025-04-19"
      },
      {
        "id": "ms-proj-21-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-04-19",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-21-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-04-19",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-21-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 624000,
        "dueDate": "2025-04-19",
        "status": "paid",
        "paidDate": "2025-04-19",
        "invoiceNumber": "INV-WM-WM-P1166-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-21-1",
        "title": "رخصة بناء معتمدة - 217/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 217/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-04-19",
        "status": "approved"
      },
      {
        "id": "doc-proj-21-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 1166.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 1166.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-04-19",
        "status": "approved"
      },
      {
        "id": "doc-proj-21-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-04-19",
        "status": "approved"
      }
    ],
    "createdAt": "2025-04-19",
    "updatedAt": "2026-10-18T16:32:05.422Z"
  },
  {
    "id": "proj-22",
    "code": "WM-P1329",
    "name": "وحدة سكنية + مظلة + سور حسب التصميم المعتمد",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "خميس سالم سلطان محمد الكتبى",
    "ownerPhone": "+971 50 357 1149",
    "ownerEmail": "client.wmp1329@bunyan-system.ae",
    "ownerNationalId": "784-1985-1163317-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 568 2244",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4021",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "126/2025",
    "permitDate": "2025-03-15",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "1329",
      "basinNumber": "2",
      "sectorName": "البحائص الجنوبية / المدام",
      "emirate": "الشارقة",
      "latitude": 25.231,
      "longitude": 55.993,
      "plotAreaSqFt": 16710,
      "plotAreaSqM": 1552,
      "builtUpAreaSqFt": 11820,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 840000,
    "invoicedAmount": 588000,
    "paidAmount": 588000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-03-15",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-22-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-03-15",
        "targetEndDate": "2025-03-15"
      },
      {
        "id": "ms-proj-22-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-03-15",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-22-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-03-15",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-22-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 336000,
        "dueDate": "2025-03-15",
        "status": "paid",
        "paidDate": "2025-03-15",
        "invoiceNumber": "INV-WM-WM-P1329-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-22-1",
        "title": "رخصة بناء معتمدة - 126/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 126/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-03-15",
        "status": "approved"
      },
      {
        "id": "doc-proj-22-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 1329.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 1329.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-03-15",
        "status": "approved"
      },
      {
        "id": "doc-proj-22-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-03-15",
        "status": "approved"
      }
    ],
    "createdAt": "2025-03-15",
    "updatedAt": "2026-10-18T16:32:05.602Z"
  },
  {
    "id": "proj-23",
    "code": "WM-P2458",
    "name": "مكتب عدد 2 + غرفة حارس + غرفة خدمات عدد 3 + سور",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "سيف مبارك سيف الجزيعى الكتبي",
    "ownerPhone": "+971554666772",
    "ownerEmail": "client.wmp2458@bunyan-system.ae",
    "ownerNationalId": "784-1985-1171094-1",
    "consultantOffice": "الدانة العربية للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+97150 369 4390",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4022",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "108/2025",
    "permitDate": "2025-03-02",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "2458",
      "basinNumber": "3",
      "sectorName": "ابن رشيد 3 / البطايح",
      "emirate": "الشارقة",
      "latitude": 25.244,
      "longitude": 56.004,
      "plotAreaSqFt": 17020,
      "plotAreaSqM": 1581,
      "builtUpAreaSqFt": 12040,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 210000,
    "invoicedAmount": 147000,
    "paidAmount": 147000,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-03-02",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-23-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-03-02",
        "targetEndDate": "2025-03-02"
      },
      {
        "id": "ms-proj-23-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-03-02",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-23-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-03-02",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-23-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 84000,
        "dueDate": "2025-03-02",
        "status": "paid",
        "paidDate": "2025-03-02",
        "invoiceNumber": "INV-WM-WM-P2458-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-23-1",
        "title": "رخصة بناء معتمدة - 108/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 108/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-03-02",
        "status": "approved"
      },
      {
        "id": "doc-proj-23-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 2458.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 2458.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-03-02",
        "status": "approved"
      },
      {
        "id": "doc-proj-23-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-03-02",
        "status": "approved"
      }
    ],
    "createdAt": "2025-03-02",
    "updatedAt": "2026-10-18T16:32:05.784Z"
  },
  {
    "id": "proj-24",
    "code": "WM-P10095",
    "name": "مكتب و خدمات (أرضي) نموذج التخطيط المعتمد ( office type 1b ) + سور.",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "سيف حمد راشد بن حامد الطنيجي",
    "ownerPhone": "+971503664777",
    "ownerEmail": "client.wmp10095@bunyan-system.ae",
    "ownerNationalId": "784-1985-1178871-1",
    "consultantOffice": "الاستشاري غير محدد",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+9710000000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4023",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "188/2026",
    "permitDate": "2026-01-25",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "10095",
      "basinNumber": "4",
      "sectorName": "الصجعة-صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.257,
      "longitude": 56.015,
      "plotAreaSqFt": 17330,
      "plotAreaSqM": 1610,
      "builtUpAreaSqFt": 12260,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 155000,
    "invoicedAmount": 54250,
    "paidAmount": 54250,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-01-25",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-24-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-01-25",
        "targetEndDate": "2026-01-25"
      },
      {
        "id": "ms-proj-24-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-25",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-24-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-25",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-24-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 62000,
        "dueDate": "2026-01-25",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P10095-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-24-1",
        "title": "رخصة بناء معتمدة - 188/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 188/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-01-25",
        "status": "approved"
      },
      {
        "id": "doc-proj-24-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 10095.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 10095.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-01-25",
        "status": "approved"
      },
      {
        "id": "doc-proj-24-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-01-25",
        "status": "approved"
      }
    ],
    "createdAt": "2026-01-25",
    "updatedAt": "2026-10-18T16:32:05.967Z"
  },
  {
    "id": "proj-25",
    "code": "WM-P10096",
    "name": "مبنى مكتب و خدمات (أرضي) نموذج التخطيط المعتمد ( office type 1b ) + سور.",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "سعيد ماجد سعيد خلفان المري",
    "ownerPhone": "+971503664777",
    "ownerEmail": "client.wmp10096@bunyan-system.ae",
    "ownerNationalId": "784-1985-1186648-1",
    "consultantOffice": "الاستشاري غير محدد",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+97100000000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4024",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "189/2026",
    "permitDate": "2026-01-25",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "10096",
      "basinNumber": "5",
      "sectorName": "الصجعة-صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.27,
      "longitude": 56.026,
      "plotAreaSqFt": 17640,
      "plotAreaSqM": 1639,
      "builtUpAreaSqFt": 12480,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 155000,
    "invoicedAmount": 54250,
    "paidAmount": 54250,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-01-25",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-25-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-01-25",
        "targetEndDate": "2026-01-25"
      },
      {
        "id": "ms-proj-25-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-25",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-25-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-25",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-25-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 62000,
        "dueDate": "2026-01-25",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P10096-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-25-1",
        "title": "رخصة بناء معتمدة - 189/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 189/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-01-25",
        "status": "approved"
      },
      {
        "id": "doc-proj-25-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 10096.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 10096.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-01-25",
        "status": "approved"
      },
      {
        "id": "doc-proj-25-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-01-25",
        "status": "approved"
      }
    ],
    "createdAt": "2026-01-25",
    "updatedAt": "2026-10-18T16:32:06.151Z"
  },
  {
    "id": "proj-26",
    "code": "WM-P834",
    "name": "فيلا ارضي + اول + مظلة سيارات + سور حسب التصميم المعتمد",
    "nameEn": "Ground + First Floor Villa Construction",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "سالم حجي سالم  الدرسي الكعبي",
    "ownerPhone": "+971504949401",
    "ownerEmail": "client.wmp834@bunyan-system.ae",
    "ownerNationalId": "784-1985-1194425-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+97100000000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4025",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "22/2026",
    "permitDate": "2026-01-12",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "834",
      "basinNumber": "6",
      "sectorName": "فلي الجنوبي / المدام",
      "emirate": "الشارقة",
      "latitude": 25.283,
      "longitude": 56.037,
      "plotAreaSqFt": 17950,
      "plotAreaSqM": 1668,
      "builtUpAreaSqFt": 12700,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 2268000,
    "invoicedAmount": 793800,
    "paidAmount": 793800,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-01-12",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-26-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-01-12",
        "targetEndDate": "2026-01-12"
      },
      {
        "id": "ms-proj-26-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-12",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-26-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-12",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-26-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 907200,
        "dueDate": "2026-01-12",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P834-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-26-1",
        "title": "رخصة بناء معتمدة - 22/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 22/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-01-12",
        "status": "approved"
      },
      {
        "id": "doc-proj-26-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 834.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 834.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-01-12",
        "status": "approved"
      },
      {
        "id": "doc-proj-26-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-01-12",
        "status": "approved"
      }
    ],
    "createdAt": "2026-01-12",
    "updatedAt": "2026-10-18T16:32:06.338Z"
  },
  {
    "id": "proj-27",
    "code": "WM-P1465",
    "name": "مكتب + سور حسب التصميم المعتمد",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "سيف سالم محمد الدرسي الكتبي",
    "ownerPhone": "+971508040463",
    "ownerEmail": "client.wmp1465@bunyan-system.ae",
    "ownerNationalId": "784-1985-1202202-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971509871889",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4026",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "47/2026",
    "permitDate": "2026-02-01",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "1465",
      "basinNumber": "7",
      "sectorName": "المدام / الصناعية",
      "emirate": "الشارقة",
      "latitude": 25.296,
      "longitude": 56.048,
      "plotAreaSqFt": 18260,
      "plotAreaSqM": 1696,
      "builtUpAreaSqFt": 12920,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 126000,
    "invoicedAmount": 44100,
    "paidAmount": 44100,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-02-01",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-27-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-02-01",
        "targetEndDate": "2026-02-01"
      },
      {
        "id": "ms-proj-27-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-01",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-27-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-01",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-27-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 50400,
        "dueDate": "2026-02-01",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P1465-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-27-1",
        "title": "رخصة بناء معتمدة - 47/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 47/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-02-01",
        "status": "approved"
      },
      {
        "id": "doc-proj-27-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 1465.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 1465.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-02-01",
        "status": "approved"
      },
      {
        "id": "doc-proj-27-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-02-01",
        "status": "approved"
      }
    ],
    "createdAt": "2026-02-01",
    "updatedAt": "2026-10-18T16:32:06.524Z"
  },
  {
    "id": "proj-28",
    "code": "WM-P93",
    "name": "مجلس + خدمات ( حسب التصميم المعتمد)",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "ناصر محمد رضا عبدالله الزرعونى (صب كونتراكت)",
    "ownerPhone": "+971 55 340 7620",
    "ownerEmail": "client.wmp93@bunyan-system.ae",
    "ownerNationalId": "784-1985-1209979-1",
    "consultantOffice": "عقار للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 54 700 0503",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4027",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. طارق منصور الزعابي",
    "permitNumber": "51/2026",
    "permitDate": "2026-02-05",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "93",
      "basinNumber": "8",
      "sectorName": "البحائص الشمالية / المدام",
      "emirate": "الشارقة",
      "latitude": 25.309,
      "longitude": 56.059,
      "plotAreaSqFt": 18570,
      "plotAreaSqM": 1725,
      "builtUpAreaSqFt": 13140,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 538600,
    "invoicedAmount": 188510,
    "paidAmount": 188510,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-02-05",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-28-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-02-05",
        "targetEndDate": "2026-02-05"
      },
      {
        "id": "ms-proj-28-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-05",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-28-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-05",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-28-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 215440,
        "dueDate": "2026-02-05",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P93-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-28-1",
        "title": "رخصة بناء معتمدة - 51/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 51/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-02-05",
        "status": "approved"
      },
      {
        "id": "doc-proj-28-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 93.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 93.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-02-05",
        "status": "approved"
      },
      {
        "id": "doc-proj-28-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-02-05",
        "status": "approved"
      }
    ],
    "createdAt": "2026-02-05",
    "updatedAt": "2026-10-18T16:32:06.709Z"
  },
  {
    "id": "proj-29",
    "code": "WM-P679",
    "name": "إنشاء شبرة+مخزن+غرف خدمات حسب التصميم",
    "nameEn": "Steel Shed, Warehouse & Facility Units",
    "category": "المشاريع الإنشائية",
    "projectType": "warehouse",
    "status": "under_construction",
    "ownerName": "عب",
    "ownerPhone": "+971 50 763 4419",
    "ownerEmail": "client.wmp679@bunyan-system.ae",
    "ownerNationalId": "784-1985-1217756-1",
    "consultantOffice": "سواكن للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 534 9900",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4028",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "20/2026",
    "permitDate": "2026-01-10",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "679",
      "basinNumber": "9",
      "sectorName": "خضيره/مليحة",
      "emirate": "الشارقة",
      "latitude": 25.322,
      "longitude": 56.07,
      "plotAreaSqFt": 18880,
      "plotAreaSqM": 1754,
      "builtUpAreaSqFt": 13360,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 500000,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-01-10",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-29-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-01-10",
        "targetEndDate": "2026-01-10"
      },
      {
        "id": "ms-proj-29-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-10",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-29-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-01-10",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [],
    "documents": [
      {
        "id": "doc-proj-29-1",
        "title": "رخصة بناء معتمدة - 20/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 20/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-01-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-29-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 679.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 679.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-01-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-29-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-01-10",
        "status": "approved"
      }
    ],
    "createdAt": "2026-01-10",
    "updatedAt": "2026-10-18T16:32:06.889Z"
  },
  {
    "id": "proj-30",
    "code": "WM-P368",
    "name": "اضافة ملحق حسب التصميم المعتمد",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "سالم راشد دغيش",
    "ownerPhone": "+971 00 000 0000",
    "ownerEmail": "client.wmp368@bunyan-system.ae",
    "ownerNationalId": "784-1985-1225533-1",
    "consultantOffice": "كيان للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 00 000 0000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4029",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "67/2026",
    "permitDate": "2026-02-14",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "368",
      "basinNumber": "10",
      "sectorName": "الدفين/المدام",
      "emirate": "الشارقة",
      "latitude": 25.335,
      "longitude": 56.081,
      "plotAreaSqFt": 19190,
      "plotAreaSqM": 1783,
      "builtUpAreaSqFt": 13580,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 567000,
    "invoicedAmount": 198450,
    "paidAmount": 198450,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-02-14",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-30-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-02-14",
        "targetEndDate": "2026-02-14"
      },
      {
        "id": "ms-proj-30-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-14",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-30-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-14",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-30-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 226800,
        "dueDate": "2026-02-14",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P368-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-30-1",
        "title": "رخصة بناء معتمدة - 67/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 67/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-02-14",
        "status": "approved"
      },
      {
        "id": "doc-proj-30-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 368.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 368.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-02-14",
        "status": "approved"
      },
      {
        "id": "doc-proj-30-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-02-14",
        "status": "approved"
      }
    ],
    "createdAt": "2026-02-14",
    "updatedAt": "2026-10-18T16:32:07.073Z"
  },
  {
    "id": "proj-31",
    "code": "WM-P842",
    "name": "مكتب + سور حسب التصميم المعتمد",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "سيف خليفة سعيد الكعبي",
    "ownerPhone": "+971 50 917 2253",
    "ownerEmail": "client.wmp842@bunyan-system.ae",
    "ownerNationalId": "784-1985-1233310-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 568 2244",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4030",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "73/2026",
    "permitDate": "2026-02-18",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "842",
      "basinNumber": "1",
      "sectorName": "المدام / الصناعية",
      "emirate": "الشارقة",
      "latitude": 25.348,
      "longitude": 55.772,
      "plotAreaSqFt": 19500,
      "plotAreaSqM": 1812,
      "builtUpAreaSqFt": 13800,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 460000,
    "invoicedAmount": 161000,
    "paidAmount": 161000,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-02-18",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-31-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-02-18",
        "targetEndDate": "2026-02-18"
      },
      {
        "id": "ms-proj-31-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-18",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-31-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-18",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-31-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 184000,
        "dueDate": "2026-02-18",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P842-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-31-1",
        "title": "رخصة بناء معتمدة - 73/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 73/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-02-18",
        "status": "approved"
      },
      {
        "id": "doc-proj-31-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 842.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 842.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-02-18",
        "status": "approved"
      },
      {
        "id": "doc-proj-31-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-02-18",
        "status": "approved"
      }
    ],
    "createdAt": "2026-02-18",
    "updatedAt": "2026-10-18T16:32:07.268Z"
  },
  {
    "id": "proj-32",
    "code": "WM-P692",
    "name": "محل + مكتب + خدمات + سور حسب التصميم المعمد",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "under_construction",
    "ownerName": "مؤسسة الروابي للتجارة العامة",
    "ownerPhone": "+971 55 649 8812",
    "ownerEmail": "client.wmp692@bunyan-system.ae",
    "ownerNationalId": "784-1985-1241087-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 568 2244",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4031",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "74/2026",
    "permitDate": "2026-02-19",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "692",
      "basinNumber": "2",
      "sectorName": "المدام / الصناعية",
      "emirate": "الشارقة",
      "latitude": 25.361,
      "longitude": 55.783,
      "plotAreaSqFt": 19810,
      "plotAreaSqM": 1840,
      "builtUpAreaSqFt": 14020,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 790000,
    "invoicedAmount": 276500,
    "paidAmount": 276500,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-02-19",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-32-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-02-19",
        "targetEndDate": "2026-02-19"
      },
      {
        "id": "ms-proj-32-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-19",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-32-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-02-19",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [
      {
        "id": "clm-proj-32-1",
        "title": "دفعة الإنجاز الإنشائي المعتمدة",
        "percentage": 40,
        "amount": 316000,
        "dueDate": "2026-02-19",
        "status": "pending",
        "invoiceNumber": "INV-WM-WM-P692-1"
      }
    ],
    "documents": [
      {
        "id": "doc-proj-32-1",
        "title": "رخصة بناء معتمدة - 74/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 74/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-02-19",
        "status": "approved"
      },
      {
        "id": "doc-proj-32-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 692.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 692.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-02-19",
        "status": "approved"
      },
      {
        "id": "doc-proj-32-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-02-19",
        "status": "approved"
      }
    ],
    "createdAt": "2026-02-19",
    "updatedAt": "2026-10-18T16:32:07.449Z"
  },
  {
    "id": "proj-33",
    "code": "WM-P11667",
    "name": "مبنى مكتب (أرضي) نموذج التخطيط المعتمد ( office 2A ) + سور.",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "دائرة التخطيط والمساحة - الشارقة",
    "ownerPhone": "+971 6 512 1100",
    "ownerEmail": "client.wmp11667@bunyan-system.ae",
    "ownerNationalId": "784-1985-1248864-1",
    "consultantOffice": "الاستشاري غير محدد",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 512 0000",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4032",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "2556/2025",
    "permitDate": "2025-11-20",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "11667",
      "basinNumber": "3",
      "sectorName": "الصجعة-صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.374,
      "longitude": 55.794,
      "plotAreaSqFt": 20120,
      "plotAreaSqM": 1869,
      "builtUpAreaSqFt": 14240,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 500000,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 75,
    "plannedProgress": 80,
    "startDate": "2025-11-20",
    "expectedCompletionDate": "2026-12-30",
    "phases": [
      {
        "id": "ms-proj-33-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-11-20",
        "targetEndDate": "2025-11-20"
      },
      {
        "id": "ms-proj-33-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2025-11-20",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-33-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 50,
        "status": "in_progress",
        "startDate": "2025-11-20",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [],
    "documents": [
      {
        "id": "doc-proj-33-1",
        "title": "رخصة بناء معتمدة - 2556/2025.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 2556/2025.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2025-11-20",
        "status": "approved"
      },
      {
        "id": "doc-proj-33-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 11667.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 11667.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2025-11-20",
        "status": "approved"
      },
      {
        "id": "doc-proj-33-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2025-11-20",
        "status": "approved"
      }
    ],
    "createdAt": "2025-11-20",
    "updatedAt": "2026-10-18T16:32:07.625Z"
  },
  {
    "id": "proj-34",
    "code": "WM-P3299",
    "name": "مبنى مكتبى و خدمات طابق (ارضى) + سور",
    "nameEn": "Commercial Office & Services Building",
    "category": "المشاريع الإنشائية",
    "projectType": "institutional",
    "status": "under_construction",
    "ownerName": "مجموعة الصجعة اللوجستية",
    "ownerPhone": "+971 50 782 5590",
    "ownerEmail": "client.wmp3299@bunyan-system.ae",
    "ownerNationalId": "784-1985-1256641-1",
    "consultantOffice": "الرؤية المتكاملة للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 554 1177",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4033",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "1356/2026",
    "permitDate": "2026-03-04",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "3299",
      "basinNumber": "4",
      "sectorName": "الصجعة-صناعية/الشارقة",
      "emirate": "الشارقة",
      "latitude": 24.967,
      "longitude": 55.805,
      "plotAreaSqFt": 20430,
      "plotAreaSqM": 1898,
      "builtUpAreaSqFt": 14460,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 500000,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-03-04",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-34-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-03-04",
        "targetEndDate": "2026-03-04"
      },
      {
        "id": "ms-proj-34-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-03-04",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-34-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-03-04",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [],
    "documents": [
      {
        "id": "doc-proj-34-1",
        "title": "رخصة بناء معتمدة - 1356/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 1356/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-03-04",
        "status": "approved"
      },
      {
        "id": "doc-proj-34-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 3299.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 3299.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-03-04",
        "status": "approved"
      },
      {
        "id": "doc-proj-34-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-03-04",
        "status": "approved"
      }
    ],
    "createdAt": "2026-03-04",
    "updatedAt": "2026-10-18T16:32:07.807Z"
  },
  {
    "id": "proj-35",
    "code": "WM-P588",
    "name": "اضافة محلات + استوديوهات حسب التصميم المعتمد",
    "nameEn": "Building & Civil Contracting Project",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "under_construction",
    "ownerName": "راشد سلطان خليفة الكتبي",
    "ownerPhone": "+971 50 841 3367",
    "ownerEmail": "client.wmp588@bunyan-system.ae",
    "ownerNationalId": "784-1985-1264418-1",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "+971 6 568 2244",
    "consultantEmail": "consultant@bunyan-system.ae",
    "consultantLicenseNo": "CN-SHJ-4034",
    "contractorBranch": "منظومة بنيان للمقاولات العامة",
    "residentEngineer": "م. أحمد عبد الرحمن الكعبي",
    "permitNumber": "154/2026",
    "permitDate": "2026-03-10",
    "permitExpiryDate": "2027-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "588",
      "basinNumber": "5",
      "sectorName": "تجارية//المدام",
      "emirate": "الشارقة",
      "latitude": 24.98,
      "longitude": 55.816,
      "plotAreaSqFt": 20740,
      "plotAreaSqM": 1927,
      "builtUpAreaSqFt": 14680,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      },
      "boundaryPoints": [
        {
          "x": 0,
          "y": 0
        },
        {
          "x": 40,
          "y": 0
        },
        {
          "x": 40,
          "y": 25
        },
        {
          "x": 0,
          "y": 25
        }
      ]
    },
    "approvedBudget": 500000,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 35,
    "plannedProgress": 40,
    "startDate": "2026-03-10",
    "expectedCompletionDate": "2027-12-30",
    "phases": [
      {
        "id": "ms-proj-35-1",
        "name": "الحفريات وتجهيز الموقع وصب القواعد الخرسانية",
        "nameEn": "Excavation & Footing Concrete Casting",
        "plannedWeight": 33,
        "completionPercentage": 100,
        "status": "completed",
        "startDate": "2026-03-10",
        "targetEndDate": "2026-03-10"
      },
      {
        "id": "ms-proj-35-2",
        "name": "الهيكل الإنشائي والأعمدة والأسقف المعمارية",
        "nameEn": "Structural Concrete Framing & Slabs",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-03-10",
        "targetEndDate": "2025-06-30"
      },
      {
        "id": "ms-proj-35-3",
        "name": "التشطيبات المعمارية والكهروميكانيكية والأسوار",
        "nameEn": "Architectural MEP, Finishes & Perimeter Wall",
        "plannedWeight": 33,
        "completionPercentage": 0,
        "status": "in_progress",
        "startDate": "2026-03-10",
        "targetEndDate": "2025-11-30"
      }
    ],
    "paymentMilestones": [],
    "documents": [
      {
        "id": "doc-proj-35-1",
        "title": "رخصة بناء معتمدة - 154/2026.pdf",
        "category": "permit",
        "fileName": "رخصة بناء معتمدة - 154/2026.pdf",
        "fileSize": "2.4 MB",
        "uploadDate": "2026-03-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-35-2",
        "title": "المخططات الإنشائية والمعمارية قطعة 588.dwg",
        "category": "structural",
        "fileName": "المخططات الإنشائية والمعمارية قطعة 588.dwg",
        "fileSize": "14.8 MB",
        "uploadDate": "2026-03-10",
        "status": "approved"
      },
      {
        "id": "doc-proj-35-3",
        "title": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "category": "contract",
        "fileName": "عقد المقاولة المعتمد - منظومة بنيان.pdf",
        "fileSize": "1.9 MB",
        "uploadDate": "2026-03-10",
        "status": "approved"
      }
    ],
    "createdAt": "2026-03-10",
    "updatedAt": "2026-10-18T16:32:07.985Z"
  }
,
  {
    "id": "proj-36",
    "code": "WM-P945",
    "name": "مكتب + سور حسب التصميم المعتمد",
    "nameEn": "Office Building & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "شركة بناء الابتكار لمقاولات البناء ذ.م.م (916335)",
    "residentEngineer": "م. سوسن الحافظ عمر اسماعيل (بطاقة: 104418)",
    "permitNumber": "80/2026",
    "permitDate": "2026-02-01",
    "permitExpiryDate": "2027-02-01",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "945",
      "basinNumber": "1",
      "sectorName": "المدام / الصناعية",
      "emirate": "الشارقة",
      "latitude": 24.962,
      "longitude": 55.765,
      "plotAreaSqFt": 10000,
      "plotAreaSqM": 929,
      "builtUpAreaSqFt": 6500,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2026-02-01",
    "expectedCompletionDate": "2027-02-01",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2026-02-01",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-37",
    "code": "WM-P437",
    "name": "مكتب + خدمات + سور حسب التصميم المعتمد",
    "nameEn": "Office, Services & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "under_construction",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "شركة بناء الابتكار لمقاولات البناء ذ.م.م (916335)",
    "residentEngineer": "م. سوسن الحافظ عمر اسماعيل (بطاقة: 104418)",
    "permitNumber": "174/2026",
    "permitDate": "2026-03-01",
    "permitExpiryDate": "2027-03-01",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "437",
      "basinNumber": "1",
      "sectorName": "المدام / الصناعية",
      "emirate": "الشارقة",
      "latitude": 24.964,
      "longitude": 55.767,
      "plotAreaSqFt": 10500,
      "plotAreaSqM": 975,
      "builtUpAreaSqFt": 7000,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 15,
    "plannedProgress": 20,
    "startDate": "2026-03-01",
    "expectedCompletionDate": "2027-03-01",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2026-03-01",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-38",
    "code": "WM-P222",
    "name": "مظلة مغلقة + ميزانين + سور حسب التصميم المعتمد",
    "nameEn": "Closed Shed with Mezzanine & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "warehouse",
    "status": "under_construction",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "الرؤية الذكية للاستشارات الهندسية و.ش.ش.ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "شركة بناء الابتكار لمقاولات البناء ذ.م.م (916335)",
    "residentEngineer": "م. سوسن الحافظ عمر اسماعيل (بطاقة: 104418)",
    "permitNumber": "112/2026",
    "permitDate": "2026-02-15",
    "permitExpiryDate": "2027-02-15",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "222",
      "basinNumber": "2",
      "sectorName": "القاسمية / 1 صناعية المدام",
      "emirate": "الشارقة",
      "latitude": 24.97,
      "longitude": 55.772,
      "plotAreaSqFt": 12000,
      "plotAreaSqM": 1115,
      "builtUpAreaSqFt": 8500,
      "zoning": "صناعي وتخزين",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 20,
    "plannedProgress": 25,
    "startDate": "2026-02-15",
    "expectedCompletionDate": "2027-02-15",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2026-02-15",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-39",
    "code": "WM-P22",
    "name": "محلات + مكاتب + سور حسب التصميم المعتمد",
    "nameEn": "Commercial Shops, Offices & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "شركة بناء الابتكار لمقاولات البناء ذ.م.م (916335)",
    "residentEngineer": "م. سوسن الحافظ عمر اسماعيل (بطاقة: 104418)",
    "permitNumber": "164/2026",
    "permitDate": "2026-02-28",
    "permitExpiryDate": "2027-02-28",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "22",
      "basinNumber": "2",
      "sectorName": "صناعية رفادة - المدام",
      "emirate": "الشارقة",
      "latitude": 24.975,
      "longitude": 55.775,
      "plotAreaSqFt": 11000,
      "plotAreaSqM": 1022,
      "builtUpAreaSqFt": 7800,
      "zoning": "تجاري وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2026-02-28",
    "expectedCompletionDate": "2027-02-28",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2026-02-28",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-40",
    "code": "WM-P831",
    "name": "فيلا أرضي + أول + خدمات سطح + ملحق + مظلة سيارات + سور حسب التصميم المعتمد",
    "nameEn": "G+1 Villa, Roof Services, Annex, Car Parking & Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "مشروع مشترك (بناء الابتكار 74659 / واحة المدام 72128)",
    "residentEngineer": "م. سوسن الحافظ (104418) / م. غسان ابراهيم (104276)",
    "permitNumber": "15/2025",
    "permitDate": "2025-02-10",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "831",
      "basinNumber": "3",
      "sectorName": "فلي الجنوبي / المدام",
      "emirate": "الشارقة",
      "latitude": 24.981,
      "longitude": 55.781,
      "plotAreaSqFt": 12500,
      "plotAreaSqM": 1161,
      "builtUpAreaSqFt": 9200,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 30,
    "plannedProgress": 35,
    "startDate": "2025-02-10",
    "expectedCompletionDate": "2026-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2025-02-10",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-41",
    "code": "WM-P5",
    "name": "إضافة ملحق حسب التصميم المعتمد",
    "nameEn": "Residential Annex Addition",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "81/2019",
    "permitDate": "2019-05-12",
    "permitExpiryDate": "2021-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "5",
      "basinNumber": "3",
      "sectorName": "طويلع / المدام",
      "emirate": "الشارقة",
      "latitude": 24.985,
      "longitude": 55.785,
      "plotAreaSqFt": 9800,
      "plotAreaSqM": 910,
      "builtUpAreaSqFt": 2500,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2019-05-12",
    "expectedCompletionDate": "2021-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2019-05-12",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-42",
    "code": "WM-P368-2",
    "name": "إضافة ملحق حسب التصميم المعتمد (المشروع الأول بالقطعة)",
    "nameEn": "Residential Annex Addition (Plot 368 Project 1)",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "الرايه للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. محمد سازاد حسين شودري (بطاقة: 103244)",
    "permitNumber": "54/2025",
    "permitDate": "2025-04-10",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "368",
      "basinNumber": "4",
      "sectorName": "الدفين / المدام",
      "emirate": "الشارقة",
      "latitude": 24.989,
      "longitude": 55.789,
      "plotAreaSqFt": 10200,
      "plotAreaSqM": 948,
      "builtUpAreaSqFt": 3100,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2025-04-10",
    "expectedCompletionDate": "2026-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2025-04-10",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-43",
    "code": "WM-P67",
    "name": "فيلا أرضي + أول + مظلة + سور حسب التصميم المعتمد",
    "nameEn": "G+1 Villa, Car Parking Shade & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "كيان للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "50/2022",
    "permitDate": "2022-04-15",
    "permitExpiryDate": "2023-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "67",
      "basinNumber": "4",
      "sectorName": "المعاشي (أم الصفاة) / المدام",
      "emirate": "الشارقة",
      "latitude": 24.992,
      "longitude": 55.792,
      "plotAreaSqFt": 11000,
      "plotAreaSqM": 1022,
      "builtUpAreaSqFt": 7500,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2022-04-15",
    "expectedCompletionDate": "2023-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2022-04-15",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-44",
    "code": "WM-P783",
    "name": "خدمات + غرفة حارس + مسبح + سور حسب التصميم المعتمد",
    "nameEn": "Services, Guard Room, Swimming Pool & Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "عقار للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. غسان محمد احمد ابراهيم (بطاقة: 104276)",
    "permitNumber": "10/2025",
    "permitDate": "2025-01-20",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "783",
      "basinNumber": "4",
      "sectorName": "المعاشي (أم الصفاة) / المدام",
      "emirate": "الشارقة",
      "latitude": 24.995,
      "longitude": 55.795,
      "plotAreaSqFt": 11500,
      "plotAreaSqM": 1068,
      "builtUpAreaSqFt": 4200,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2025-01-20",
    "expectedCompletionDate": "2026-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2025-01-20",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-45",
    "code": "WM-P74A",
    "name": "فيلا أرضي + ملحق + سور حسب التصميم المعتمد",
    "nameEn": "Ground Floor Villa, Annex & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "نيكست للاستشارات الهندسية ش.ذ.م.م - فرع الشارقة",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. محمد سازاد حسين شودري (بطاقة: 103244)",
    "permitNumber": "32/2017",
    "permitDate": "2017-03-20",
    "permitExpiryDate": "2019-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "74/A",
      "basinNumber": "5",
      "sectorName": "الفاية / المدام",
      "emirate": "الشارقة",
      "latitude": 25.001,
      "longitude": 55.801,
      "plotAreaSqFt": 10800,
      "plotAreaSqM": 1003,
      "builtUpAreaSqFt": 6900,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2017-03-20",
    "expectedCompletionDate": "2019-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2017-03-20",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-46",
    "code": "WM-P29B",
    "name": "فيلا أرضي + أول + سور + مظلة سيارات + مدخل حسب التصميم المعتمد",
    "nameEn": "G+1 Villa, Boundary Wall, Car Shade & Entrance",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "suspended",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م - فرع الشارقة",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. أحمد النيل حمد محمد خالد (بطاقة: 103882)",
    "permitNumber": "6/2022",
    "permitDate": "2022-01-18",
    "permitExpiryDate": "2023-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "29/B,30/B",
      "basinNumber": "5",
      "sectorName": "الند / المدام",
      "emirate": "الشارقة",
      "latitude": 25.006,
      "longitude": 55.806,
      "plotAreaSqFt": 13000,
      "plotAreaSqM": 1208,
      "builtUpAreaSqFt": 8800,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 0,
    "plannedProgress": 0,
    "startDate": "2022-01-18",
    "expectedCompletionDate": "2023-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2022-01-18",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-47",
    "code": "WM-P254",
    "name": "إضافة ملحق + غرفة محول + غرفة كهرباء حسب التصميم المعتمد",
    "nameEn": "Annex, Transformer Room & Electrical Room Addition",
    "category": "المشاريع الإنشائية",
    "projectType": "warehouse",
    "status": "completed",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "اركان العماره للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "شركة بناء الابتكار لمقاولات البناء ذ.م.م (916335)",
    "residentEngineer": "م. سوسن الحافظ عمر اسماعيل (بطاقة: 104418)",
    "permitNumber": "64/2021",
    "permitDate": "2021-06-15",
    "permitExpiryDate": "2023-12-30",
    "licensingAuthority": "بلدية منطقة المدام",
    "gisData": {
      "plotNumber": "254",
      "basinNumber": "6",
      "sectorName": "الفاو زراعية / المدام",
      "emirate": "الشارقة",
      "latitude": 25.012,
      "longitude": 55.812,
      "plotAreaSqFt": 15000,
      "plotAreaSqM": 1394,
      "builtUpAreaSqFt": 5200,
      "zoning": "زراعي وخدمي",
      "setbacks": {
        "front": 4,
        "rear": 4,
        "sideLeft": 3,
        "sideRight": 3
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 100,
    "plannedProgress": 100,
    "startDate": "2021-06-15",
    "expectedCompletionDate": "2023-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2021-06-15",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-48",
    "code": "WM-P240",
    "name": "مبنى مكتب (أرضي) نموذج دائرة التخطيط Block type 2A + سور",
    "nameEn": "Ground Floor Office Building Block Type 2A & Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "غير محدد (نموذج دائرة التخطيط والمساحة)",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "298/2022",
    "permitDate": "2022-03-25",
    "permitExpiryDate": "2024-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "240",
      "basinNumber": "7",
      "sectorName": "الصجعة (S) - صناعية الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.285,
      "longitude": 55.612,
      "plotAreaSqFt": 14000,
      "plotAreaSqM": 1301,
      "builtUpAreaSqFt": 6200,
      "zoning": "صناعي وتجاري",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 10,
    "plannedProgress": 15,
    "startDate": "2022-03-25",
    "expectedCompletionDate": "2024-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2022-03-25",
    "updatedAt": "2026-11-10T23:42:05.854Z"
  },
  {
    "id": "proj-49",
    "code": "WM-P611",
    "name": "مكتب (أرضي) + سور نموذج دائرة التخطيط والمساحة Office 1A",
    "nameEn": "Office Building Office 1A & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "غير محدد (نموذج دائرة التخطيط والمساحة)",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "850/2022",
    "permitDate": "2022-08-10",
    "permitExpiryDate": "2024-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "611",
      "basinNumber": "7",
      "sectorName": "الصجعة (S) - صناعية الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.288,
      "longitude": 55.615,
      "plotAreaSqFt": 13500,
      "plotAreaSqM": 1254,
      "builtUpAreaSqFt": 5800,
      "zoning": "صناعي وتجاري",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 10,
    "plannedProgress": 15,
    "startDate": "2022-08-10",
    "expectedCompletionDate": "2024-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2022-08-10",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-50",
    "code": "WM-P900",
    "name": "مكتب (أرضي) + سور نموذج دائرة التخطيط والمساحة Office 1A",
    "nameEn": "Office Building Office 1A & Boundary Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "غير محدد (نموذج دائرة التخطيط والمساحة)",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "853/2022",
    "permitDate": "2022-08-12",
    "permitExpiryDate": "2024-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "900",
      "basinNumber": "7",
      "sectorName": "الصجعة (S) - صناعية الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.291,
      "longitude": 55.618,
      "plotAreaSqFt": 14200,
      "plotAreaSqM": 1319,
      "builtUpAreaSqFt": 6000,
      "zoning": "صناعي وتجاري",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 10,
    "plannedProgress": 15,
    "startDate": "2022-08-12",
    "expectedCompletionDate": "2024-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2022-08-12",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-51",
    "code": "WM-P11707",
    "name": "مبنى مكتبي + خدمات أرضي نموذج البلدية Type 1 + سور",
    "nameEn": "Office & Services Building Type 1 & Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "غير محدد (نموذج بلدية الشارقة)",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "1215/2022",
    "permitDate": "2022-10-15",
    "permitExpiryDate": "2024-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "11707",
      "basinNumber": "8",
      "sectorName": "الصجعة - صناعية الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.295,
      "longitude": 55.622,
      "plotAreaSqFt": 15000,
      "plotAreaSqM": 1394,
      "builtUpAreaSqFt": 7100,
      "zoning": "صناعي وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 10,
    "plannedProgress": 15,
    "startDate": "2022-10-15",
    "expectedCompletionDate": "2024-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2022-10-15",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-52",
    "code": "WM-P12533",
    "name": "مبنى مكتبي وخدمات أرضي نموذج دائرة التخطيط والمساحة office 2A + سور",
    "nameEn": "Office & Services Building Office 2A & Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "غير محدد (نموذج دائرة التخطيط والمساحة)",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "138/2023",
    "permitDate": "2023-01-25",
    "permitExpiryDate": "2025-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "12533",
      "basinNumber": "8",
      "sectorName": "الصجعة - صناعية الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.298,
      "longitude": 55.625,
      "plotAreaSqFt": 15500,
      "plotAreaSqM": 1440,
      "builtUpAreaSqFt": 7300,
      "zoning": "صناعي وخدمي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 10,
    "plannedProgress": 15,
    "startDate": "2023-01-25",
    "expectedCompletionDate": "2025-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2023-01-25",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-53",
    "code": "WM-P11667-2",
    "name": "مبنى مكتب (أرضي) نموذج التخطيط المعتمد office 2A + سور (المشروع الثاني بالقطعة)",
    "nameEn": "Office Building Office 2A & Wall (Plot 11667 Project 2)",
    "category": "المشاريع الإنشائية",
    "projectType": "commercial_tower",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "غير محدد (نموذج دائرة التخطيط والمساحة)",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. نور امين عبد الحميد حامد خان (بطاقة: 105448)",
    "permitNumber": "2556/2025",
    "permitDate": "2025-11-20",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "11667",
      "basinNumber": "8",
      "sectorName": "الصجعة - صناعية الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.301,
      "longitude": 55.628,
      "plotAreaSqFt": 16000,
      "plotAreaSqM": 1486,
      "builtUpAreaSqFt": 7500,
      "zoning": "صناعي ولوجستي",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 5,
    "plannedProgress": 10,
    "startDate": "2025-11-20",
    "expectedCompletionDate": "2026-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2025-11-20",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-54",
    "code": "WM-P13B",
    "name": "ملحق سكني حسب التصميم المعتمد",
    "nameEn": "Residential Annex Construction",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "الرايه للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "16/2024",
    "permitDate": "2024-02-14",
    "permitExpiryDate": "2025-12-30",
    "licensingAuthority": "بلدية منطقة مليحة",
    "gisData": {
      "plotNumber": "13/B",
      "basinNumber": "1",
      "sectorName": "حمدة / 1 مليحة",
      "emirate": "الشارقة",
      "latitude": 25.02,
      "longitude": 55.88,
      "plotAreaSqFt": 10500,
      "plotAreaSqM": 975,
      "builtUpAreaSqFt": 3500,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 10,
    "plannedProgress": 15,
    "startDate": "2024-02-14",
    "expectedCompletionDate": "2025-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2024-02-14",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-55",
    "code": "WM-P794",
    "name": "وحدة سكنية (أرضي + أول + ثاني) + مظلة سيارات + مظلة + مسبح + السور",
    "nameEn": "G+2 Residential Unit, Car Shade, Swimming Pool & Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "بيت الخبرة للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "شركة بناء الابتكار لمقاولات البناء ذ.م.م (916335)",
    "residentEngineer": "م. سوسن الحافظ عمر اسماعيل (بطاقة: 104418)",
    "permitNumber": "35/2025",
    "permitDate": "2025-03-10",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة كلباء",
    "gisData": {
      "plotNumber": "794",
      "basinNumber": "1",
      "sectorName": "حي البحيرة / كلباء",
      "emirate": "الشارقة",
      "latitude": 25.045,
      "longitude": 56.35,
      "plotAreaSqFt": 14500,
      "plotAreaSqM": 1347,
      "builtUpAreaSqFt": 10500,
      "zoning": "سكني خاص (G+2)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 25,
    "plannedProgress": 30,
    "startDate": "2025-03-10",
    "expectedCompletionDate": "2026-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2025-03-10",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-56",
    "code": "WM-P5298",
    "name": "وحدة سكنية (أرضي + أول + توسعة بيت الدرج) + ملحق مطبخ ملاصق + مظلة + السور",
    "nameEn": "G+1 Residential Unit, Stair Expansion, Kitchen Annex & Wall",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "under_construction",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "بيت الخبرة للاستشارات الهندسية",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "شركة بناء الابتكار لمقاولات البناء ذ.م.م (916335)",
    "residentEngineer": "م. سوسن الحافظ عمر اسماعيل (بطاقة: 104418)",
    "permitNumber": "55/2025",
    "permitDate": "2025-05-15",
    "permitExpiryDate": "2026-12-30",
    "licensingAuthority": "بلدية مدينة كلباء",
    "gisData": {
      "plotNumber": "5298",
      "basinNumber": "1",
      "sectorName": "الساف / 1 كلباء",
      "emirate": "الشارقة",
      "latitude": 25.04,
      "longitude": 56.345,
      "plotAreaSqFt": 13800,
      "plotAreaSqM": 1282,
      "builtUpAreaSqFt": 9800,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 20,
    "plannedProgress": 25,
    "startDate": "2025-05-15",
    "expectedCompletionDate": "2026-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2025-05-15",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  },
  {
    "id": "proj-57",
    "code": "WM-P2686",
    "name": "إضافة ملحق (أرضي) + مظلة (مواقف سيارات) حسب التصميم المعتمد",
    "nameEn": "Ground Floor Annex & Car Parking Shade Addition",
    "category": "المشاريع الإنشائية",
    "projectType": "villa",
    "status": "permitting",
    "ownerName": "",
    "ownerPhone": "",
    "ownerEmail": "",
    "ownerNationalId": "",
    "consultantOffice": "الشارقة للاستشارات الهندسية ذ.م.م",
    "consultantEngineer": "م. الاستشاري المشرف",
    "consultantPhone": "",
    "consultantEmail": "",
    "consultantLicenseNo": "",
    "contractorBranch": "واحة المدام لمقاولات البناء ذ.م.م (601364)",
    "residentEngineer": "م. دنقل باسكاران دنقل (بطاقة: 15111)",
    "permitNumber": "1129/2011",
    "permitDate": "2011-11-20",
    "permitExpiryDate": "2013-12-30",
    "licensingAuthority": "بلدية مدينة الشارقة",
    "gisData": {
      "plotNumber": "2686/1",
      "basinNumber": "5",
      "sectorName": "الرقيبة / 5 الشارقة",
      "emirate": "الشارقة",
      "latitude": 25.32,
      "longitude": 55.45,
      "plotAreaSqFt": 12000,
      "plotAreaSqM": 1115,
      "builtUpAreaSqFt": 4000,
      "zoning": "سكني خاص (G+1)",
      "setbacks": {
        "front": 3,
        "rear": 3,
        "sideLeft": 2,
        "sideRight": 2
      }
    },
    "approvedBudget": 0,
    "invoicedAmount": 0,
    "paidAmount": 0,
    "retentionPercentage": 10,
    "actualProgress": 10,
    "plannedProgress": 15,
    "startDate": "2011-11-20",
    "expectedCompletionDate": "2013-12-30",
    "phases": [],
    "paymentMilestones": [],
    "documents": [],
    "createdAt": "2011-11-20",
    "updatedAt": "2026-11-10T23:42:05.855Z"
  }
];
