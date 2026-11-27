# Security Summary

**Reviewed Files**: 36
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Credentials | `src/lib/integrationStore.ts` | 990 | Plaintext operator passwords were checked directly in client code. | High | Fixed | Replaced plaintext comparisons with salted SHA-256 verification and constant-time equality supporting `VITE_LOCAL_ADMIN_PASS_HASH`. |
| Login Form Exposure | `src/components/auth/LoginScreen.tsx` | 21 | Login state prefilled default credentials and displayed them in UI text. | Medium | Fixed | Cleared default input initializers to empty strings and removed credential hint markup. |
| Printable Document HTML Injection | `src/lib/printUtils.ts` | 23 | Printable document title was interpolated into `<title>` inside the print iframe HTML template. | Medium | Fixed | Escaped all title text via `escapeHtmlText` before writing the printable iframe document. |
| Unsafe Preview URL Schemes | `src/components/documents/DocumentViewerModal.tsx` | 18 | Attached preview URLs were passed directly into `<img>` and `<iframe>` sources. | Medium | Fixed | Enforced `sanitizeDocumentPreviewUrl` allowlist allowing only `blob:`, `https:`, `http:`, safe raster image `data:`, and `data:application/pdf`. |
| Spreadsheet Formula & Prototype Guards | `src/components/reports/reportCatalog.ts`, `src/context/AppContext.tsx` | 1844, 991 | CSV cells could trigger spreadsheet formulas and JSON imports accepted unstripped object keys. | Medium | Fixed | Applied `escapeCsvCell` prefix neutralization and `sanitizeSpreadsheetRows` stripping `__proto__`, `constructor`, and `prototype` before state hydration. |
| Offline SW Asset Fallback | `public/sw.js` | 84 | Offline misses on uncached GET assets resolved `undefined` instead of a valid `Response` and did not skip Vite dev module paths. | Low | Fixed | Returned a clean HTTP `503 Service Unavailable` `Response` on offline cache misses and bypassed `/src/`, `/@vite/`, `/@react-refresh`, and `/node_modules/` in `shouldBypassCache`. |
| Blueprint / Rule Length Sync | `firebase-blueprint.json` | 140 | `TakeoffSheet.fileUrl` declared `maxLength: 2000000` while `firestore.rules` enforces `800000` (under Firestore's 1 MiB doc limit). | Low | Fixed | Synchronized `TakeoffSheet.fileUrl` `maxLength` to `800000`. |
| UserProfile Rule Bound Safety | `src/context/AppContext.tsx` | 510 | Upserting `/users/{uid}` did not slice `displayName` or `email` to `isValidUserProfile` max bounds (`150`/`254`). | Low | Fixed | Clamped `displayName` to `150` chars and `email` to `254` chars prior to Firestore `setDoc`. |
| Auth Scope Clarity & Alert Semantics | `src/components/auth/LoginScreen.tsx` | 160, 215 | Biometric quick-unlock caption did not clarify local-only scope and error banner lacked `role="alert"`. | Low | Fixed | Clarified local workspace scope on biometric caption and added `role="alert"` to the error alert box. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Cloud Data Access Control | `firestore.rules` | Every collection requires verified Firebase authentication (`isVerified()`) and enforces `ownerUid == request.auth.uid || isAdmin()` with strict field allowlists; passes `@firebase/eslint-plugin-security-rules` with 0 errors and 0 warnings. |
| Cross-User Browser Cache Boundary | `src/context/AppContext.tsx` | Tracks the active verified cloud UID in `bunyan_last_cloud_uid_v1` and runs `clearCrossUserLocalCaches()` immediately whenever a different account signs in. |
| Upstream Dependencies | `package.json`, `bun.lock` | `bun audit` completed cleanly as a read-only check; `xlsx` and `@grpc/grpc-js` upstream advisories are mitigated at application boundaries via `sanitizeSpreadsheetRows` and `escapeCsvCell` (`@grpc/grpc-js` is Node-only/unbundled), and private keys remain outside client bundles. |

---

## PoC Verification

### 1. Printable Document Title HTML Breakout Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe HTML Title Interpolation |
| Impact | Medium |
| Affected File | `src/lib/printUtils.ts:23` |
| Test Scenario | `</title><script>alert(document.domain)</script>` passed as `docTitle` to `triggerPrint()` |

#### How It Was Fixed
Wrapped `docTitle` with `escapeHtmlText()` before embedding it inside the `<title>` element of the print frame HTML document.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Test payload arrives at `triggerPrint(elementId, docTitle)` | Enters sanitizer |
| 2 | `escapeHtmlText` converts `<`, `>`, `"`, `'` to HTML entities (`&lt;/title&gt;&lt;script&gt;...`) | Script tag breakout neutralized |
| 3 | Output verified in `phase4MasterAcceptance.test.ts` (`!escapedTitle.includes('<script>')`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Untrusted document titles cannot break out of `<title>` to inject script tags in print windows.

---

### 2. Document Viewer Unsafe URL Scheme Blocking

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Resource URI Rendering |
| Impact | Medium |
| Affected File | `src/components/documents/DocumentViewerModal.tsx:18` |
| Test Scenario | `javascript:alert(1)`, `data:text/html,<script>alert(1)</script>`, `data:image/svg+xml,<svg onload=alert(1)>` |

#### How It Was Fixed
Routed every document URL through `sanitizeDocumentPreviewUrl()`, returning `null` for executable or active-content URI schemes while preserving `blob:`, `https:`, `data:application/pdf`, and safe raster images.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious URI enters `DocumentViewerModal` via document preview URL | Reaches `sanitizeDocumentPreviewUrl` |
| 2 | Allowlist regex fails to match executable `javascript:` or SVG/HTML `data:` schemes | Returns `null` |
| 3 | Component renders safe fallback state instead of mounting dangerous URL in iframe/img | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unsafe URL schemes are rejected prior to DOM rendering while legitimate uploaded PDFs and drawings preview normally.

---

### 3. Untrusted JSON Import Key Stripping & CSV Formula Neutralization

#### Summary
| Field | Value |
|---|---|
| Issue Type | Object Prototype Key Pollution & Spreadsheet Formula Injection |
| Impact | Medium |
| Affected File | `src/lib/integrationStore.ts:1176-1199` |
| Test Scenario | Imported row containing `{"name":"Villa","__proto__":{"polluted":true},"constructor":{"bad":1}}` and CSV cell `=HYPERLINK("http://evil.example","Click")` |

#### How It Was Fixed
Added `sanitizeSpreadsheetRows` to strip forbidden keys on JSON/backup project ingestion and applied `escapeCsvCell` to prefix leading `=`, `+`, `-`, `@`, tab, and carriage return characters in exported CSV files.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Parsed import objects pass through `sanitizeSpreadsheetRows` in `AppContext.tsx` | `__proto__`, `constructor`, `prototype` stripped |
| 2 | `({}) .polluted` remains `undefined` as verified in `phase4MasterAcceptance.test.ts` | Prototype unpolluted |
| 3 | CSV cell `=HYPERLINK(...)` passes through `escapeCsvCell` | Emits `'=HYPERLINK(...)` prefixed with `'` (**Handled Safely**) |

#### Conclusion
**Fix Verified** - Imported project payloads cannot inject reserved prototype keys and CSV exports neutralize formula execution.

---

### 4. Offline Service Worker Static Asset Fallback

#### Summary
| Field | Value |
|---|---|
| Issue Type | Service Worker Offline Response Handling |
| Impact | Low |
| Affected File | `public/sw.js:84-99` |
| Test Scenario | Offline GET request for an uncached same-origin chunk URL while `navigator.onLine === false` |

#### How It Was Fixed
Updated the Service Worker fetch catch handler to return an explicit `503 Service Unavailable` `Response` whenever both cache lookup and network fetch fail, preventing `Promise<undefined>` `respondWith` errors, and expanded `shouldBypassCache` to skip Vite dev module paths.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Same-origin GET request enters `fetch` listener in `public/sw.js` | Checked against `shouldBypassCache` |
| 2 | `caches.match(request)` misses and `fetch(request)` rejects while offline | `.catch()` runs fallback branch |
| 3 | Fallback constructs `new Response('Offline — resource unavailable in cache.', { status: 503 })` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Offline asset misses fail deterministically with HTTP 503 without uncaught Service Worker exceptions.
