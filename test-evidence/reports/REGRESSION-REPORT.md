# Post-Fix Regression Test Report

- **Fix Commit Target:** `leaveService.js` (per-employee transaction lock + atomic edit guard), `validationUtils.js` / `leaveValidator.js` / `employeeValidator.js` (strict calendar dates)
- **Automated Test Suite (`backend/tests/deep_audit.test.mjs`):** `4 / 4` tests **PASS** (`npm test`)
- **Database Environment:** Isolated MongoDB Atlas database (`blen_people_qa_test`, dropped cleanly after run)
- **Execution Log:** `test-evidence/logs/POST-FIX-TEST-RUN.log`

---

## Before-Fix vs After-Fix Comparison

| Test ID | Scenario | Before-Fix Result | After-Fix Result | Final Status | Post-Fix Evidence |
|---|---|---|---|---|---|
| LEAVE-002 | Two simultaneous Sick Leave applications (`7d + 7d = 14d > 10d`) | **FAIL:** `[201, 201]`, `totalPendingDays=14` | **PASS:** `[400, 201]`, `totalPendingDays=7` | **PASS** | [POST-FIX-LEAVE-002-concurrent-apply.json](../leave-balance/POST-FIX-LEAVE-002-concurrent-apply.json) |
| LEAVE-004 | Concurrent Manager approve vs Employee edit on same leave | **FAIL:** `dbStatus=Approved`, `dbDays=5`, `clUsed=2` | **PASS:** `dbStatus=Approved`, `dbDays=5`, `clUsed=5` (consistent) | **PASS** | [POST-FIX-LEAVE-004-concurrent-approve-vs-edit.json](../leave-balance/POST-FIX-LEAVE-004-concurrent-approve-vs-edit.json) |
| OVERLAP-001 | All 5 inclusive overlap boundaries (`11-13`, `12-14`, `08-10`, `13-15`, `05-09`) | Balance fixture confounded `05-09` (`400`) | **PASS:** `11-13=409`, `12-14=409`, `08-10=409`, `13-15=201`, `05-09=201` | **PASS** | [POST-FIX-OVERLAP-001-002-results.json](../overlapping-leaves/POST-FIX-OVERLAP-001-002-results.json) |
| OVERLAP-002 | Two simultaneous overlapping leave submissions (`Nov 10-12` & `Nov 11-13`) | **FAIL:** `[201, 201]`, `dbDocsCount=2` | **PASS:** `[201, 409]`, `dbDocsCount=1` | **PASS** | [POST-FIX-OVERLAP-001-002-results.json](../overlapping-leaves/POST-FIX-OVERLAP-001-002-results.json) |
| VAL-001 | Impossible calendar date (`2027-02-30`) | **FAIL:** `HTTP 201` (rolled over to Mar 2) | **PASS:** `HTTP 400: Invalid start date` | **PASS** | [POST-FIX-VAL-001-strict-dates.json](../api-responses/POST-FIX-VAL-001-strict-dates.json) |
| Suite | `cd backend && npm test` (`node --test tests/deep_audit.test.mjs`) | N/A | **PASS:** `4/4` tests passed (`0` failures, `0` skipped) | **PASS** | [backend/tests/deep_audit.test.mjs](../../backend/tests/deep_audit.test.mjs) |
