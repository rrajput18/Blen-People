# Initial Adversarial Test Report (Pre-Fix Baseline)

- **Target Codebase Commit:** `57a1a6e`
- **Database Environment:** Isolated MongoDB Atlas database (`blen_people_qa_test`, dropped cleanly after run; production `/blen_people` untouched)
- **Live UI Screenshot Evidence:** `test-evidence/screenshots/UI-001-live-app-screenshot.png`
- **Execution Log:** `test-evidence/logs/INITIAL-TEST-RUN.log`

---

## Test Case Execution Table (Pre-Fix)

| Test ID | Scenario | Expected Result | Actual Result | Status | Evidence Reference |
|---|---|---|---|---|---|
| RBAC-001 | Employee A accesses Employee B profile & leave request | 403 Forbidden | `GET /employees/:id=403`, `GET /leaves/:id=403` | PASS | [RBAC-001-employee-cross-access.json](../rbac/RBAC-001-employee-cross-access.json) |
| RBAC-002 | Employee A attempts Admin APIs and leave approval | 403 Forbidden on all | `403`, `403`, `403` | PASS | [RBAC-002-employee-admin-and-approval.json](../rbac/RBAC-002-employee-admin-and-approval.json) |
| RBAC-003 | Manager A cross-team access (Emp C), Admin dashboard, and inactive query | 403 on cross-team/Admin; active-only on `/employees` | `empC=403`, `att=403`, `approve=403`, `admin=403`, `inactiveCount=2` (all active) | PASS | [RBAC-003-manager-cross-team-and-admin.json](../rbac/RBAC-003-manager-cross-team-and-admin.json) |
| RBAC-004 | Inactive login, missing/invalid/expired/tampered JWT, and post-logout reuse | 403 on inactive; 401 on invalid/expired/tampered/logged-out JWTs | `inactive=403`, `missing=401`, `invalid=401`, `expired=401`, `tampered=401`, `postLogout=401` | PASS | [RBAC-004-jwt-and-inactive-security.json](../rbac/RBAC-004-jwt-and-inactive-security.json) |
| RBAC-005 | Role escalation via profile update & owner/status tampering on leave create | Role remains `employee`; created leave owned by Emp A with `Pending` | `role=employee`, `leaveEmp=Emp A`, `leaveStatus=Pending` | PASS | [RBAC-005-privilege-escalation-tampering.json](../rbac/RBAC-005-privilege-escalation-tampering.json) |
| LEAVE-001 | Paid/unpaid balance reservation, approval, repeat approval, rejection, and approved cancellation | Over-pending blocked (`400`), repeat approve `409`, single deduction (`used=2`), restore (`used=0`) | `overPending=400`, `unpaid=201`, `app=200/409`, `clUsedAfterApp=2`, `clUsedAfterCancel=0` | PASS | [LEAVE-001-balance-lifecycle-before-after.json](../leave-balance/LEAVE-001-balance-lifecycle-before-after.json) |
| LEAVE-002 | Adversarial: Two simultaneous Sick Leave applications (7d + 7d = 14d > 10d limit) | At most one 7d request accepted; total pending days <= 10 | `statuses=[201, 201]`, `totalPendingDays=14` | **FAIL** | [LEAVE-002-concurrent-apply-race.json](../leave-balance/LEAVE-002-concurrent-apply-race.json) |
| LEAVE-003 | Leave request crossing calendar-year boundary (`2026-12-30` to `2027-01-02`) | Multi-year split or clearly documented single-year assignment | `status=201`, `assignedYear=2026`, `totalDays=4` (charges entire span to start year `2026`) | PARTIAL | [LEAVE-003-cross-year-boundary.json](../leave-balance/LEAVE-003-cross-year-boundary.json) |
| LEAVE-004 | Adversarial: Concurrent Manager approve (2d) vs Employee edit (5d) on same leave | Final status, `totalDays`, and deducted balance stay consistent | `approve=200`, `edit=200`, `dbStatus=Approved`, `dbDays=5`, `clUsed=2` (3-day discrepancy!) | **FAIL** | [LEAVE-004-concurrent-approve-vs-edit.json](../leave-balance/LEAVE-004-concurrent-approve-vs-edit.json) |
| OVERLAP-001 | Inclusive boundary overlaps (`11-13`, `12-14`, `08-10` blocked; `13-15`, `05-09` allowed) | 409 on overlaps; 201 on adjacent non-overlapping dates | `11-13=409`, `12-14=409`, `08-10=409`, `13-15=201`, `05-09=400` (fixture hit 12d CL limit after prior leaves) | FAIL (Test Fixture Balance) | [OVERLAP-001-cases-and-concurrency.json](../overlapping-leaves/OVERLAP-001-cases-and-concurrency.json) |
| OVERLAP-002 | Adversarial: Two simultaneous overlapping leave submissions (`Nov 10-12` & `Nov 11-13`) | Exactly 1 created (`201`) and 1 rejected (`409`) | `statuses=[201, 201]`, `dbDocsCount=2` (overlapping leaves saved!) | **FAIL** | [OVERLAP-001-cases-and-concurrency.json](../overlapping-leaves/OVERLAP-001-cases-and-concurrency.json) |
| ATT-001 | Checkout before check-in (`400`), concurrent check-in (`[201,409]`), tamper ignore, concurrent checkout (`[200,409]`) | 1 DB record for Emp A, `Half Day` (<240m), zero duplicates | `beforeCi=400`, `ci=201/409`, `co=200/409`, `dbCount=1`, `status=Half Day` | PASS | [ATT-001-lifecycle-and-concurrency.json](../attendance/ATT-001-lifecycle-and-concurrency.json) |
| EXCEL-001 | Manager Excel export endpoint (`GET /api/attendance/export`) | `200 OK` `.xlsx` workbook | `HTTP 404` - feature removed per prior explicit user instruction (`9ff74b9`) | **FAIL (Removed)** | [EXCEL-001-export-endpoint-status.json](../excel-export/EXCEL-001-export-endpoint-status.json) |
| VAL-001 | NoSQL injection login, invalid ObjectId, invalid date (`2027-02-30`), invalid status, invalid role | All rejected with `400 Bad Request` | `nosql=400`, `badId=400`, `feb30=201` (rolled over to Mar 2), `badStatus=400`, `badRole=400` | **FAIL** | [VAL-001-negative-and-injection.json](../api-responses/VAL-001-negative-and-injection.json) |
| UI-001 | Deployed frontend UI & responsive layout verification (`https://blen-people.vercel.app`) | All pages render cleanly without clipping or console errors | Verified 10/10 visual checks + Admin Employees `1132px` table fit | PASS | [UI-001-live-app-screenshot.png](../screenshots/UI-001-live-app-screenshot.png) |

---

## Discovered Defects (Initial Phase)

1. **CRITICAL (`LEAVE-004`):** Concurrent `PATCH /api/leaves/:id/approve` and `PUT /api/leaves/:id` both returned `200`, leaving an `Approved` `5`-day leave while deducting only `2` days from `leaveBalances.used`.
2. **CRITICAL (`OVERLAP-002` + `LEAVE-002`):** Concurrent `POST /api/leaves` requests bypass both `ensureNoOverlap` and `ensureSufficientPaidBalance` due to non-serialized read-then-insert execution, allowing overlapping leaves (`[201, 201]`) and over-allocated pending leave days (`14 > 10`).
3. **HIGH (`VAL-001`):** `leaveValidator.js` (and `employeeValidator.js`) uses non-strict `isISO8601()`, allowing impossible dates such as `2027-02-30` to return `201` and silently roll forward in `new Date()`.
4. **SPEC GAP (`EXCEL-001`):** Manager Attendance Excel Export (`GET /api/attendance/export`) returns `404` because it was explicitly removed per prior user instruction (`remove this feature completely of excel report download`).
5. **PARTIAL (`LEAVE-003`):** Cross-year leaves (`2026-12-30` to `2027-01-02`) assign all `totalDays` to the `startDate` calendar year (`2026`).
