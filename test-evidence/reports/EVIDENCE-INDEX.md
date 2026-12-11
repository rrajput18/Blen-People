# Evidence Index - BLEN People Deep Verification

All credentials (`password`, `tokenVersion`, `token`) are redacted and all isolated database tests ran against `blen_people_qa_test` (cleanly dropped post-run), leaving production data untouched.

| Test ID | Area | Initial Evidence | Post-Fix Evidence |
|---|---|---|---|
| RBAC-001 | Employee Cross-Access Isolation | [RBAC-001-employee-cross-access.json](../rbac/RBAC-001-employee-cross-access.json) | Preserved (re-verified via `npm test`) |
| RBAC-002 | Employee Admin/Approval Block | [RBAC-002-employee-admin-and-approval.json](../rbac/RBAC-002-employee-admin-and-approval.json) | Preserved |
| RBAC-003 | Manager Cross-Team & Inactive Query Block | [RBAC-003-manager-cross-team-and-admin.json](../rbac/RBAC-003-manager-cross-team-and-admin.json) | Re-verified in `npm test` (`deep_audit.test.mjs`) |
| RBAC-004 | JWT Expiry / Tamper / Inactive / Logout Invalidation | [RBAC-004-jwt-and-inactive-security.json](../rbac/RBAC-004-jwt-and-inactive-security.json) | Re-verified in `npm test` |
| RBAC-005 | Role Escalation & Owner/Status Tampering | [RBAC-005-privilege-escalation-tampering.json](../rbac/RBAC-005-privilege-escalation-tampering.json) | Preserved |
| LEAVE-001 | Balance Lifecycle (Reserve, Approve, Repeat, Reject, Cancel) | [LEAVE-001-balance-lifecycle-before-after.json](../leave-balance/LEAVE-001-balance-lifecycle-before-after.json) | Preserved |
| LEAVE-002 | Concurrent Paid Leave Applications Race | [LEAVE-002-concurrent-apply-race.json](../leave-balance/LEAVE-002-concurrent-apply-race.json) | [POST-FIX-LEAVE-002-concurrent-apply.json](../leave-balance/POST-FIX-LEAVE-002-concurrent-apply.json) |
| LEAVE-003 | Calendar Year Boundary (`2026-12-30` to `2027-01-02`) | [LEAVE-003-cross-year-boundary.json](../leave-balance/LEAVE-003-cross-year-boundary.json) | Documented assumption (`startDate` year) |
| LEAVE-004 | Concurrent Approve vs Edit Race | [LEAVE-004-concurrent-approve-vs-edit.json](../leave-balance/LEAVE-004-concurrent-approve-vs-edit.json) | [POST-FIX-LEAVE-004-concurrent-approve-vs-edit.json](../leave-balance/POST-FIX-LEAVE-004-concurrent-approve-vs-edit.json) |
| OVERLAP-001 | Inclusive Overlap Boundaries (`Aug 5-15`) | [OVERLAP-001-cases-and-concurrency.json](../overlapping-leaves/OVERLAP-001-cases-and-concurrency.json) | [POST-FIX-OVERLAP-001-002-results.json](../overlapping-leaves/POST-FIX-OVERLAP-001-002-results.json) |
| OVERLAP-002 | Concurrent Overlapping Submissions | [OVERLAP-001-cases-and-concurrency.json](../overlapping-leaves/OVERLAP-001-cases-and-concurrency.json) | [POST-FIX-OVERLAP-001-002-results.json](../overlapping-leaves/POST-FIX-OVERLAP-001-002-results.json) |
| ATT-001 | Attendance Lifecycle, Half Day & Concurrency | [ATT-001-lifecycle-and-concurrency.json](../attendance/ATT-001-lifecycle-and-concurrency.json) | Re-verified in `npm test` |
| EXCEL-001 | Manager Excel Export Endpoint Status | [EXCEL-001-export-endpoint-status.json](../excel-export/EXCEL-001-export-endpoint-status.json) | Removed per prior user request (`9ff74b9`) |
| VAL-001 | Negative & NoSQL Injection / Strict Calendar Dates | [VAL-001-negative-and-injection.json](../api-responses/VAL-001-negative-and-injection.json) | [POST-FIX-VAL-001-strict-dates.json](../api-responses/POST-FIX-VAL-001-strict-dates.json) |
| DB-001 | Isolated QA Database Run Summary | [DB-001-qa-test-run-summary.json](../database/DB-001-qa-test-run-summary.json) | Cleanly isolated & dropped post-run |
| UI-001 | Live Production UI Verification Screenshot | [UI-001-live-app-screenshot.png](../screenshots/UI-001-live-app-screenshot.png) | Live on `https://blen-people.vercel.app` |
| LOGS | Full Execution Logs & Reports | [INITIAL-TEST-RUN.log](../logs/INITIAL-TEST-RUN.log), [INITIAL-TEST-REPORT.md](./INITIAL-TEST-REPORT.md) | [POST-FIX-TEST-RUN.log](../logs/POST-FIX-TEST-RUN.log), [REGRESSION-REPORT.md](./REGRESSION-REPORT.md) |
