---
name: run-staffing-app
description: Start, check and open the Staffing CAP app locally (cds watch on port 4004, Fiori preview URL, mocked users, health checks). Use when asked to run, start, open, screenshot or demo the app, or before an e2e test.
---

# Run the Staffing app

1. Is it already running? `curl -s -o /dev/null -w "%{http_code}" http://localhost:4004/` → `200` means yes.
2. Otherwise start it **in the background** (it never exits on its own):
   `npx cds watch` — wait until the log shows `server listening on { url: 'http://localhost:4004' }`
   and `mocking SFEmployeeService` / `mocking S4BudgetService`.
3. Health checks:
   - `curl -s http://localhost:4004/odata/v4/staffing/Projects` → JSON with `value`
   - `curl -s http://localhost:4004/odata/v4/staffing/Employees` → mocked SuccessFactors data
   - `curl -s http://localhost:4004/odata/v4/staffing/WBSBudgets` → mocked S/4HANA data
4. Fiori app: http://localhost:4004/staffing/webapp/index.html
   (if the path differs, the CAP index page http://localhost:4004 lists the web apps).
5. No login: in `cds watch` (development profile) auth is `dummy`, the app opens directly.
   If you ever see "the SAP UI5 component could not be loaded" with a 401 on `$metadata`, someone
   changed `cds.requires.auth` in `package.json` — restore `"[development]": { "auth": { "kind": "dummy" } }`.
   Tests keep `mocked` users via the `[test]` profile (`alice` = StaffingManager).

Port busy? `npx cds watch --port 4005` and adjust the URLs.
Stop it at the end of an automated run so the next run starts clean.
