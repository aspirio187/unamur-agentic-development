# Employee Staffing - test script

## Scope and traceability

- Spec: `docs/specs/staffing-spec.md` (Ready for build, functional, revision 2).
- Kind: unit / SIT-level API tests, run by the developer with Jest + `@cap-js/cds-test` against
  `/odata/v4/staffing`, user `alice`. Technical language is correct. Chosen because the task asked for unit/SIT level; the SF and S/4 mocks are the test doubles.
- 21 criteria (AC-1 to AC-21; AC-20 and AC-21 added with CR-001, spec revision 3), 23 cases, 0 criteria not testable as written. No UI-only criterion: both CR-001 criteria are testable through the OData API, so none is marked "e2e".
- Data rung: 1. All data comes from the spec's "Mock data requirements" tables, which define the
  seed CSVs (`db/data/SFEmployeeService-Employees.csv`, `db/data/S4BudgetService-WBSBudgets.csv`,
  `db/data/unamur.staffing-Assignments.csv`). The CSV files did not exist yet when this was written, so each value is cited to the spec table.
- Every case runs after `test.data.reset()`, so no case depends on another. "Precondition" lists the seed rows used.
- Each negative case is built so exactly one rule fails (spec, Check order). Assertions: HTTP status and the exact message, as `error.message` or one of `error.details[].message`; targets are not asserted.
- Not applicable as test cases (no spec behaviour): duplicate delivery, rerun and restart (no batch or interface in this spec). Boundary is covered by AC-8 (equal to FTE) and AC-11 (equal to budget).

Request shorthand (spec, Test protocol): "saves" = draftEdit (`PreserveChanges: true`), add / PATCH / DELETE in the project draft, draftActivate. Base payload: role `Developer`, `2027-01-04` to `2027-01-15`, allocation `50`, daily rate `800`.

## Test data

| Value | Source |
|---|---|
| Employees E001 to E011 (names, FTE, status) | spec, Mock data requirements, SuccessFactors table |
| E001 skills `SAP FI, SAP CO, Fiori`, jobTitle `SAP Consultant` | spec, Mock data requirements (E001 full row) |
| WBS P-1001.01 to P-1006.01 (budget, actual) | spec, Mock data requirements, S/4HANA table |
| Seed assignments A1 to A4 and their UUIDs | spec, Mock data requirements, Assignments table |
| Messages E1 to E11 | spec, Business rules and acceptance criteria, message table |

## Test cases

TC-1 (AC-1) - Happy path
Criterion: "AC-1 (REQ-1, REQ-4) Happy path: Given project `P-1001.01` and active employee `E003` (FTE 100) with no assignments. When alice saves a new assignment on `P-1001.01`: `employeeId E003`, role `Developer`, `2027-01-04` to `2027-01-15`, allocation `50`, daily rate `800`. Then draftActivate returns success and the active row has `status = 'Draft'`, `employeeName = 'Lucas Martin'`, `currency = 'EUR'`, `workingDays = 10`, `plannedCost = 4000.00`"
Precondition: seed data loaded; E003 Active, FTE 100 (spec, SF table); P-1001.01 holds A1, A2 only.
Steps: 1. draftEdit P-1001.01. 2. POST assignment (base payload, E003). 3. draftActivate. 4. GET project with `$expand=assignments`.
Expected: 200/201; new row `Draft`, `Lucas Martin`, `EUR`, 10 working days, cost 4000.00. Source: spec, AC-1.
Data: E003, P-1001.01 - spec tables.

TC-2 (AC-2) - End before start
Criterion: "AC-2 (REQ-1) End before start: ... Then the save is refused with HTTP 400 and message E1 `End date must be on or after the start date.`, and nothing is stored"
Precondition: seed loaded; P-1001.01, E003.
Steps: save base payload for E003 with start `2027-01-15`, end `2027-01-04`; discard the draft; GET active project.
Expected: HTTP 400 with E1; active assignments are exactly A1, A2. Source: spec, AC-2.

TC-3 (AC-3) - Allocation out of range
Criterion: "AC-3 (REQ-1) Allocation out of range: ... Then in both cases the save is refused with HTTP 400 and message E2 `Allocation must be between 1 and 100 %.`, and nothing is stored"
Precondition: seed loaded; P-1001.01, E003.
Steps: save base payload with allocation `0`; check; save again with allocation `120`; check.
Expected: both HTTP 400 with E2; nothing stored. Source: spec, AC-3.

TC-4 (AC-4) - Daily rate not positive
Criterion: "AC-4 (REQ-1) Daily rate not positive: ... Then the save is refused with HTTP 400 and message E3 `Daily rate must be greater than 0.`, and nothing is stored"
Precondition: seed loaded; P-1001.01, E003.
Steps: save base payload with daily rate `0`.
Expected: HTTP 400 with E3; nothing stored. Source: spec, AC-4.

TC-5 (AC-5) - Employee on leave or terminated
Criterion: "AC-5 (REQ-2) Employee on leave or terminated: Given employee `E005` with status `OnLeave` and employee `E009` with status `Terminated`. When alice saves the base payload with daily rate `700` on `P-1002.01` for `E005`, and in a second save for `E009`. Then each save is refused with HTTP 400 and message `Employee E005 is not active (OnLeave) and cannot be staffed.` respectively `Employee E009 is not active (Terminated) and cannot be staffed.`"
Precondition: seed loaded; E005 OnLeave, E009 Terminated (spec, SF table).
Steps: save for E005 on P-1002.01; save for E009 on P-1002.01.
Expected: two HTTP 400 with the two exact messages; P-1002.01 still holds only A3. Source: spec, AC-5.

TC-6 (AC-6) - Unknown employee
Criterion: "AC-6 (REQ-2) Unknown employee: Given no employee `E999` in SuccessFactors. When alice saves the base payload on `P-1001.01` for `E999`. Then the save is refused with HTTP 400 and message `Employee E999 does not exist in SuccessFactors.`"
Precondition: seed loaded; E999 not in the SF table.
Steps: save base payload for E999 on P-1001.01.
Expected: HTTP 400 with the message; nothing stored. Source: spec, AC-6.

TC-7 (AC-7) - 80 % FTE employee over capacity
Criterion: "AC-7 (REQ-3) 80 % FTE employee over capacity: Given employee `E004` (`standardFTE = 80`) and seed assignment `A3` (`E004`, `P-1002.01`, `2027-01-04` to `2027-01-15`, allocation `50`, status Draft). When alice saves a new assignment on `P-1003.01`: `E004`, role `Functional Consultant`, `2027-01-11` to `2027-01-22`, allocation `40`, daily rate `700`. Then the save is refused with HTTP 400 and message `Allocation of E004 would reach 90 % on 2027-01-11, above the standard FTE of 80 %.` And when alice instead saves, in one save on `P-1003.01`, two new assignments for `E004`, each role `Functional Consultant`, `2027-02-01` to `2027-02-12`, allocation `50`, daily rate `700`. Then the save is refused with HTTP 400 and message `Allocation of E004 would reach 100 % on 2027-02-01, above the standard FTE of 80 %.`, and nothing is stored"
Precondition: seed loaded; E004 FTE 80; A3 on P-1002.01.
Steps: save the single row; save the two-row batch.
Expected: two HTTP 400 with the two exact messages (90 % on 2027-01-11, 100 % on 2027-02-01); P-1003.01 empty. Source: spec, AC-7, REQ-3 rule.

TC-8 (AC-8) - Exactly at FTE is allowed
Criterion: "AC-8 (REQ-3) Exactly at FTE is allowed: Given seed assignment `A3` as in AC-7. When alice saves the first new assignment of AC-7 with allocation `30`. Then it is stored with `status = 'Draft'` (total 80 % equals the FTE)"
Precondition: as TC-7.
Steps: save E004, P-1003.01, `2027-01-11` to `2027-01-22`, allocation 30, rate 700.
Expected: success; stored row `Draft`. Source: spec, AC-8.

TC-9 (AC-9) - Rejected assignments do not count
Criterion: "AC-9 (REQ-3) Rejected assignments do not count: Given seed assignment `A2`: employee `E002`, `P-1001.01`, `2027-01-04` to `2027-01-15`, allocation `100`, status `Rejected`. When alice saves a new assignment on `P-1002.01`: `E002`, role `Architect`, `2027-01-04` to `2027-01-15`, allocation `100`, daily rate `900`. Then it is stored with `status = 'Draft'` and `plannedCost = 9000.00`"
Precondition: seed loaded; A2 Rejected.
Steps: save the row on P-1002.01.
Expected: success; `Draft`, plannedCost 9000.00. Source: spec, AC-9.

TC-10 (AC-10) - Weekends are not counted
Criterion: "AC-10 (REQ-4) Weekends are not counted: Given project `P-1004.01` and active employee `E007`. When alice saves a new assignment: `E007`, role `Data Engineer`, `2027-01-08` (Friday) to `2027-01-11` (Monday), allocation `100`, daily rate `500`. Then it is stored with `workingDays = 2` and `plannedCost = 1000.00`"
Precondition: seed loaded; E007 Active; P-1004.01 empty.
Steps: save the row.
Expected: workingDays 2, plannedCost 1000.00. Source: spec, AC-10.

TC-11 (AC-11) - Budget check
Criterion: "AC-11 (REQ-5) WBS almost out of budget: Given WBS `P-1005.01` with budget `50000.00`, actual costs `45000.00` (remaining `5000.00`) and no assignments. When alice saves a new assignment on `P-1005.01`: `E006`, role `Project Manager`, `2027-02-01` to `2027-02-12` (10 working days), allocation `100`, daily rate `600`. Then the save is refused with HTTP 400 and message `Planned staffing cost 6000.00 EUR would exceed the remaining budget of 5000.00 EUR on WBS P-1005.01.` And when the daily rate is `500` instead (`plannedCost = 5000.00`), the assignment is stored. And when alice instead saves, in one save on `P-1005.01`, two new assignments (`E006` role `Project Manager` and `E011` role `Developer`), each `2027-02-01` to `2027-02-05` (5 working days), allocation `100`, daily rate `600` (`plannedCost 3000.00` each). Then the save is refused with HTTP 400 and message `Planned staffing cost 6000.00 EUR would exceed the remaining budget of 5000.00 EUR on WBS P-1005.01.`, and nothing is stored"
Precondition: seed loaded; P-1005.01 remaining 5000.00; E006, E011 Active. Data reset between the stored (rate 500) step and the batch step.
Steps: save at rate 600; save at rate 500; reset; save the two-row batch.
Expected: 400 with the E7 text; success with plannedCost 5000.00 (equal allowed); 400 with the E7 text, nothing stored. Source: spec, AC-11, REQ-5 rule.

TC-12 (AC-12) - Confirm
Criterion: "AC-12 (REQ-6) Confirm an assignment in status Draft: Given seed assignment `A3` (status Draft). When alice calls `confirm()` on `A3`. Then the response and the stored row have `status = 'Confirmed'`, `confirmedBy = 'alice'` and `confirmedAt` set"
Precondition: seed loaded; A3 Draft.
Steps: POST `Assignments(ID=A3,IsActiveEntity=true)/StaffingService.confirm`; GET P-1002.01 expanded.
Expected: response and stored row Confirmed, confirmedBy alice, confirmedAt set. Source: spec, AC-12.

TC-13 (AC-13) - Confirmed row is frozen
Criterion: "AC-13 (REQ-6) A confirmed assignment is frozen: Given seed assignment `A1` (status Confirmed) on `P-1001.01`. When alice changes its allocation to `60` in the project draft and saves. Then the save is refused with HTTP 400 and message E8 `Confirmed assignments cannot be changed. Reject the assignment instead.` And when alice instead deletes `A1` in the project draft and saves, it is refused with HTTP 400 and message E11 `Only assignments in status Draft can be deleted.` And when alice calls `confirm()` on `A1`, it fails with HTTP 400 and message E9 `Only assignments in status Draft can be confirmed.`"
Precondition: seed loaded; A1 Confirmed.
Steps: draft PATCH allocation 60, activate; new draft, DELETE A1, activate; discard draft; confirm A1.
Expected: 400 E8; 400 E11; 400 E9; A1 unchanged (Confirmed, allocation 50). Source: spec, AC-13.

TC-14 (AC-14) - Reject and no further confirm or reject
Criterion: "AC-14 (REQ-6) Reject, and no confirm or reject after reject: Given seed assignment `A1` (Confirmed) and seed assignment `A2` (Rejected). When alice calls `reject()` on `A1`. Then `A1.status = 'Rejected'`. And when alice calls `confirm()` on `A2`, it fails with HTTP 400 and message E9 `Only assignments in status Draft can be confirmed.` And when alice calls `reject()` on `A2`, it fails with HTTP 400 and message E10 `Rejected assignments cannot be changed.`"
Precondition: seed loaded; A1 Confirmed, A2 Rejected.
Steps: reject A1; confirm A2; reject A2.
Expected: A1 Rejected; 400 E9; 400 E10. Source: spec, AC-14.

TC-15 (AC-15) - Project figures
Criterion: "AC-15 (REQ-7, REQ-4) Budget figures per project: Given the seed data (WBS `P-1001.01` budget `200000.00`, actual `50000.00`; `A1` Confirmed with `plannedCost 4000.00`; `A2` Rejected with `plannedCost 10000.00`). When alice reads `Projects(ID='P-1001.01',IsActiveEntity=true)`. Then `budget = 200000.00`, `actualCosts = 50000.00`, `remainingBudget = 150000.00`, `plannedCost = 4000.00`, `currency = 'EUR'`, `budgetCriticality = 3`. And given the seed WBS `P-1006.01` (budget `40000.00`, actual `37000.00`, remaining `3000.00`) with seed assignment `A4` (Confirmed, `plannedCost 4000.00`; actuals posted after confirmation), when alice reads `Projects(ID='P-1006.01',IsActiveEntity=true)`. Then `remainingBudget = 3000.00`, `plannedCost = 4000.00`, `budgetCriticality = 1`"
Precondition: seed loaded.
Steps: GET both projects.
Expected: values as in the criterion; criticality 3 and 1. Source: spec, AC-15.

TC-16 (AC-16) - Employee value help
Criterion: "AC-16 (REQ-8): Given the SuccessFactors mock data and the seed assignments. When alice reads `Employees('E001')` from `StaffingService`. Then the response has `fullName = 'Emma Lambert'`, `jobTitle = 'SAP Consultant'`, `skills = 'SAP FI, SAP CO, Fiori'`, `standardFTE = 100`, `employmentStatus = 'Active'`, `peakAllocation = 50` (seed `A1`). And `Employees('E002')` has `peakAllocation = 0` (its only assignment `A2` is Rejected)"
Precondition: seed loaded.
Steps: GET `Employees('E001')`, GET `Employees('E002')`.
Expected: values as in the criterion. Source: spec, AC-16.

TC-17 (AC-17) - External entities read only
Criterion: "AC-17 (REQ-9): Given `StaffingService.Employees` and `StaffingService.WBSBudgets`. When alice sends a POST, PATCH or DELETE to either entity set. Then the request is refused with HTTP 403 or 405 (CAP's status for `@readonly` entities), and the mock data is unchanged"
Precondition: seed loaded.
Steps: POST, PATCH, DELETE on `Employees` / `Employees('E001')` and on `WBSBudgets` / `WBSBudgets('P-1001.01')`; re-read both.
Expected: each 403 or 405; E001 firstName still Emma; P-1001.01 budget still 200000.00; no `E099`. Source: spec, AC-17.

TC-18 (AC-18) - Rejected row is frozen in the draft
Criterion: "AC-18 (REQ-6) A rejected assignment is frozen in the project draft: Given seed assignment `A2` (status Rejected) on `P-1001.01`. When alice changes its role to `Lead Architect` in the project draft and saves. Then the save is refused with HTTP 400 and message E10 `Rejected assignments cannot be changed.` And when alice instead deletes `A2` in the project draft and saves, it is refused with HTTP 400 and message E11 `Only assignments in status Draft can be deleted.`"
Precondition: seed loaded; A2 Rejected.
Steps: draft PATCH role, activate; new draft, DELETE A2, activate.
Expected: 400 E10; 400 E11; A2 role still `Architect`. Source: spec, AC-18.

TC-19 (AC-19) - Save without changes
Criterion: "AC-19 (REQ-6) Saving without changes keeps confirmed and rejected rows: Given seed assignments `A1` (Confirmed) and `A2` (Rejected) on `P-1001.01`. When alice calls draftEdit on `P-1001.01` and then draftActivate with no change. Then draftActivate succeeds and `A1`, `A2` keep their status, `confirmedBy`, `confirmedAt`, `plannedCost`. And given seed assignment `A3` (status Draft) on `P-1002.01`, when alice calls draftEdit on `P-1002.01`, then `confirm()` on the active `A3`, then draftActivate with no change. Then draftActivate succeeds and `A3` stays `status = 'Confirmed'` with `confirmedBy = 'alice'`"
Precondition: seed loaded.
Steps: read P-1001.01; draftEdit, draftActivate; compare; draftEdit P-1002.01, confirm A3, draftActivate; read.
Expected: success both times; A1, A2 fields unchanged; A3 Confirmed by alice. Source: spec, AC-19.

TC-20 (Validation rules, no AC) - Missing mandatory field
Criterion: none. Spec, Business rules: "Missing mandatory fields ... use the standard CAP `@mandatory` message; no custom text."
Precondition: seed loaded; P-1001.01, E003.
Steps: save the base payload for E003 without `role`.
Expected: HTTP 400, response mentions `role`; nothing stored. The exact wording is not fixed by the spec, so only the field name is asserted. Source: spec, Validation timing, check order 0.

TC-21 (Security and data, no AC) - No role
Criterion: none. Spec, Security and data: "A user without the role gets HTTP 403 (standard CAP; no AC)."
Precondition: a user `nobody` that is not in `cds.requires.auth.users`.
Steps: GET `/odata/v4/staffing/Projects` as `nobody`.
Expected: HTTP 401 or 403 (mocked auth rejects an unknown user with 401, a known user without the role with 403). Source: spec, Security and data; the 401 alternative is `proposed` (CAP mocked-auth behaviour, not in the spec).

TC-22 (AC-20) - Timeline shows all stored assignments with their status
Criterion: "AC-20 (REQ-11) Timeline shows all stored assignments with their status: Given the seed assignments A1 to A4. When alice reads `Timeline?$orderby=employeeName,startDate`. Then the response has exactly 4 rows, in this order: `Emma Lambert` (A1), `Lea Michel` (A4), `Louise Dupont` (A3), `Noah Peeters` (A2). And the A1 row has `employeeId = 'E001'`, `projectId = 'P-1001.01'`, `projectName = 'ERP Rollout Namur'`, `role = 'SAP Consultant'`, `startDate = 2027-01-04`, `endDate = 2027-01-15`, `allocation = 50`, `status = 'Confirmed'`, `statusCriticality = 3`. And A2 has `status = 'Rejected'`, `statusCriticality = 1`; A3 has `status = 'Draft'`, `statusCriticality = 0`"
Precondition: seed loaded (A1 to A4 in `db/data/unamur.staffing-Assignments.csv`, project names in `db/data/unamur.staffing-Projects.csv`); no draft open.
Steps: 1. GET `/odata/v4/staffing/Timeline?$orderby=employeeName,startDate` as alice. 2. Compare row count, order and the A1, A2, A3 fields.
Expected: 200; 4 rows ordered Emma Lambert, Lea Michel, Louise Dupont, Noah Peeters; A1 fields as in the criterion; A2 Rejected / 1; A3 Draft / 0. Source: spec, AC-20.
Data: A1 (E001, P-1001.01), A2 (E002, P-1001.01), A3 (E004, P-1002.01), A4 (E008, P-1006.01) - assignments CSV; project name - projects CSV.

TC-23 (AC-21) - Timeline is read only and shows saved data, not drafts
Criterion: "AC-21 (REQ-11) Timeline is read only and shows saved data, not drafts: Given the seed data. When alice sends a POST, PATCH or DELETE to `Timeline`. Then the request is refused with HTTP 403 or 405, and the assignments are unchanged. And when alice calls draftEdit on `P-1001.01` and adds the AC-1 assignment (`E003`) without draftActivate, `Timeline` still returns 4 rows. And after draftActivate succeeds, `Timeline` returns 5 rows, one of them with `employeeId = 'E003'`, `projectId = 'P-1001.01'`, `status = 'Draft'`, `statusCriticality = 0`"
Precondition: seed loaded; E003 Active, FTE 100, no assignments (as TC-1).
Steps: 1. POST `Timeline`, PATCH and DELETE `Timeline(<A1>)`; re-read `Timeline`. 2. draftEdit P-1001.01; POST the AC-1 assignment (E003, base payload). 3. GET `Timeline`. 4. draftActivate. 5. GET `Timeline`.
Expected: step 1 each 403 or 405 and Timeline still 4 rows with A1 unchanged; step 3: 4 rows; step 5: 5 rows including E003 / P-1001.01 / Draft / 0. Source: spec, AC-21.
Data: A1 UUID, E003, P-1001.01 - seed CSVs; AC-1 payload as in TC-1.

## Open questions

- [ ] q10. Should the suite also cover a changed (not new) row for E4 to E7 and for the FTE check? The spec's ACs only use new rows. (Claire Dubois, ?)
