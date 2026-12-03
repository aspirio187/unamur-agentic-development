---
type: spec
spec_kind: functional
status: ready for build
created: 2026-12-03
project: Employee Staffing (Mosa Consulting, fictitious customer)
requester: Claire Dubois, Head of Delivery
tags: [functional, extension, cap, fiori, staffing]
---

# Employee Staffing - functional specification (RICEFW: Extension / app)

Status: Ready for build

Approval: auto-approved for the demo by the workflow's `autoApprove` flag on 2026-12-03 (decision
log d5). Claire Dubois's sign-off is still outstanding (see Sign-off).

Template: Spexso functional specification. Source: `docs/specs/requirements.md` (requirement set,
2026-12-03), built from `docs/00-brief.md` and `docs/01-workshop-notes.md` (workshop 2026-11-28).
This spec was written in a non-interactive run: where the sources are silent the smallest
reasonable choice is taken, marked `ASSUMPTION`, and logged in `docs/specs/decision-log.md`.
Revision 2 (2026-12-03) applies the review panel's findings (business, sap-cap, testability lenses).
Revision 3 (2026-12-03) applies CR-001 (staffing timeline, `docs/specs/CR-001-staffing-timeline.md`,
decision log d6). See Change history.

Where this spec and the `cap-mock-external` skill example differ, this spec wins (for example
`standardFTE` is an Integer percent, and status values are `Active`, `OnLeave`, `Terminated`).

## Business requirement
Staffing managers at Mosa Consulting plan consultants on projects in a shared Excel. Nobody sees at
a glance whether a consultant is already fully staffed, whether the staffing cost still fits the
project's remaining budget, or who confirmed what (brief, Claire Dubois). The app replaces the Excel:
projects come from S/4HANA WBS budgets, people from SuccessFactors, assignments are stored in the app,
and the two over-commitment cases (person, budget) are blocked at save.

## Scope

In scope:
- One CAP service `StaffingService` and one Fiori elements app (List Report `Projects`, Object Page with `Assignments`).
- Read-only consumption of two simulated external services: `SFEmployeeService` (SuccessFactors) and `S4BudgetService` (S/4HANA).
- Assignment lifecycle Draft -> Confirmed -> Rejected, with allocation and budget checks.
- A per-employee peak allocation shown when picking an employee (REQ-8).
- Mocked authentication with one role `StaffingManager` (user `alice`).
- A read-only staffing timeline: all stored assignments of all projects, by employee and date, with their status (REQ-11, CR-001).

Out of scope (brief, Claire Dubois; workshop 2026-11-28):
- Real authentication, multi-level approval workflow, reporting, BTP deployment, timesheets.
- Any write to SuccessFactors or S/4HANA.
- Default daily rate from a rate card (REQ-10, rejected by Claire Dubois, 2026-11-28).
- Public holidays in the working-day count.
- Creating or deleting projects in the app (ASSUMPTION A1).
- The 110 % short over-allocation exception (open, q1): not built.
- Direct (non-draft) writes to `Assignments`: all changes go through the project draft.

## Requirements

| ID | Requirement | Priority | Source | Status |
|---|---|---|---|---|
| REQ-1 | Staff an employee on a project with role, start date, end date, allocation % (1-100) and a mandatory, typed-in daily rate; end date not before start date | Must | brief + workshop, Claire Dubois, 2026-11-28 | proposed |
| REQ-2 | Only employees with employment status `Active` in SuccessFactors can be staffed; on leave, terminated or unknown employees are refused | Must | workshop, Claire Dubois, 2026-11-28 | proposed |
| REQ-3 | On every calendar day, the sum of the allocations of an employee's non-rejected assignments (all projects), as they would be after the save, must not exceed the employee's standard FTE | Must | workshop, Marc Lambert + Claire Dubois, 2026-11-28 (d1); brief item 4 | confirmed |
| REQ-4 | Planned cost of an assignment = working days (Mon-Fri, start and end inclusive, no holidays) x daily rate x allocation / 100; project planned cost = sum over its non-rejected assignments | Must | brief + workshop, Claire Dubois, 2026-11-28 | proposed |
| REQ-5 | The project planned cost, as it would be after the save (all new and changed assignments of the save together), must not exceed the WBS remaining budget (budget - actual costs) | Must | workshop, Sofia Haddad + Claire Dubois, 2026-11-28 (d3); brief item 4 | confirmed |
| REQ-6 | Status lifecycle: Draft on create; Draft -> Confirmed (records who and when); Draft or Confirmed -> Rejected; Confirmed and Rejected assignments cannot be changed or deleted | Must | workshop, Claire Dubois, 2026-11-28; brief | proposed |
| REQ-7 | Project list shows WBS, name, budget, actual costs, remaining budget, planned cost, currency; planned cost shown red when it exceeds remaining budget | Should | workshop, Claire Dubois, 2026-11-28 | proposed |
| REQ-8 | The employee value help shows name, job title, skills, standard FTE, employment status and the employee's peak allocation already planned | Could | workshop, Claire Dubois, 2026-11-28 (skills); brief, Claire Dubois, problem item 1 ("déjà staffé à 100 %") (peak allocation) | proposed |
| REQ-9 | SuccessFactors and S/4HANA data are read only in the app and consumed through the external service models, so the real systems can replace the mocks without changing business code | Must | brief; workshop, Sofia Haddad, 2026-11-28 | proposed |
| REQ-11 | Staffing timeline: a read-only list of all stored assignments across projects, ordered by employee and start date, showing project, role, period, allocation and status with a status colour | Should | after the first demo, Claire Dubois, 2026-12-03; CR-001 approved d6 (presenter, 2026-12-03) | confirmed |

REQ-10 is not reused: it is the rejected rate-card requirement (see Out of scope).

REQ-3 is held by open question q1 (110 % for under two weeks). Built default: the strict FTE limit
above, with no exception. If q1 is decided for the exception, REQ-3 and AC-7 change, E2 and AC-3
change too (an allocation above 100 % becomes possible), and a duration rule (under two weeks) is
added.

## Current process
Shared Excel file. Employee data copied by hand from SuccessFactors; budgets copied from S/4HANA.
No check on over-allocation or budget; no record of who confirmed an assignment (brief).

## Proposed process
1. Staffing manager opens the app: List Report of projects with S/4HANA budget figures and planned staffing cost (REQ-7).
2. Opens a project (Object Page), presses Edit, adds one or more assignments: picks each employee from the SuccessFactors value help, which shows skills, standard FTE and peak allocation already planned (REQ-8), enters role, dates, allocation, daily rate (REQ-1).
3. Presses Save once. The app computes working days and planned cost (REQ-4) and checks, on the project's assignments as they would be after the save, that every new or changed assignment is for an active employee (REQ-2), that no employee exceeds the FTE limit (REQ-3) and that the project stays within budget (REQ-5). Any failure: the save is refused with the message from the Business rules section and nothing is stored; the edit draft stays open.
4. Back in display mode, the staffing manager selects the assignment and presses Confirm (REQ-6). It becomes read only.
5. Exception path: an assignment that will not happen is Rejected (from Draft or Confirmed). Rejected assignments no longer count for capacity or budget.
6. At any time the staffing manager opens the Staffing timeline app to see who is staffed when on which project, and in which status (REQ-11).

Not covered: approval by a second person, notifications, writing to SuccessFactors or S/4HANA.

## Fit-gap verdict
Custom (extension app). The standard SAP S/4HANA project staffing apps (resource management for
commercial projects) and SuccessFactors were not evaluated against Mosa's systems in this run; the
brief fixes the solution as a CAP + Fiori side-by-side app with simulated backends, so the fit-gap
is a given of the demo, not a finding. ASSUMPTION A2, logged as q8.

## Data model

### Own entities - namespace `unamur.staffing`

`Projects` (one row per S/4HANA WBS element, seeded by CSV, ASSUMPTION A1)

| Element | Type | Rule |
|---|---|---|
| `ID` | `String(24)`, key | The WBS element ID, equal to `S4BudgetService.WBSBudgets.wbsElement` |
| `name` | `String(100)` | Project name, seeded from the WBS `projectName` |
| `assignments` | `Composition of many Assignments on assignments.project = $self` | |

`Assignments` (`cuid`, `managed`)

| Element | Type | Rule |
|---|---|---|
| `ID` | `UUID`, key | generated |
| `project` | `Association to Projects` | mandatory; set by the composition |
| `employeeId` | `String(20)` | `@mandatory`; SuccessFactors `userId`; value help on `StaffingService.Employees` |
| `employeeName` | `String(111)` | `@readonly`; filled on save as `firstName + ' ' + lastName` from SuccessFactors |
| `role` | `String(60)` | `@mandatory`; free text (no role list in the sources) |
| `startDate` | `Date` | `@mandatory` |
| `endDate` | `Date` | `@mandatory`; `>= startDate` |
| `allocation` | `Integer` | `@mandatory`; 1 to 100 (percent) |
| `dailyRate` | `Decimal(9,2)` | `@mandatory`; `> 0` |
| `currency` | `String(3)` | `@readonly`; default `'EUR'` (ASSUMPTION A3) |
| `workingDays` | `Integer` | `@readonly`; computed on save (REQ-4) |
| `plannedCost` | `Decimal(15,2)` | `@readonly`; computed on save (REQ-4), rounded half-up to 2 decimals |
| `status` | `String(10)` enum `Draft`, `Confirmed`, `Rejected` | `@readonly`; default `'Draft'`; changed only by actions |
| `confirmedBy` | `String(255)` | `@readonly`; user ID set by `confirm` |
| `confirmedAt` | `Timestamp` | `@readonly`; set by `confirm` |

Note: assignment `status = 'Draft'` is the business status. It is unrelated to the Fiori
draft (`IsActiveEntity`) of the project edit session. In this spec "status Draft" always means
the business status; "project draft" or "edit draft" means the Fiori draft.

Editable fields of an assignment (the only fields compared to decide "changed"): `employeeId`,
`role`, `startDate`, `endDate`, `allocation`, `dailyRate`.

### External service `SFEmployeeService` (SuccessFactors mock, `srv/external/SFEmployeeService.cds`)

`SFEmployeeService.Employees` - fields named by Marc Lambert (workshop, 2026-11-28); element names and types are ASSUMPTION A4.

| Element | Type | Note |
|---|---|---|
| `userId` | `String(20)`, key | |
| `firstName` | `String(50)` | |
| `lastName` | `String(60)` | |
| `email` | `String(100)` | |
| `jobTitle` | `String(60)` | |
| `department` | `String(60)` | |
| `location` | `String(40)` | Namur or Brussels |
| `skills` | `String(255)` | comma-separated list (ASSUMPTION A4) |
| `standardFTE` | `Integer` | percent, 1-100 (e.g. 80) |
| `employmentStatus` | `String(12)` enum `Active`, `OnLeave`, `Terminated` | |

### External service `S4BudgetService` (S/4HANA mock, `srv/external/S4BudgetService.cds`)

`S4BudgetService.WBSBudgets` - fields named by Sofia Haddad (workshop, 2026-11-28); element names and types are ASSUMPTION A4.

| Element | Type | Note |
|---|---|---|
| `wbsElement` | `String(24)`, key | |
| `projectName` | `String(100)` | |
| `budget` | `Decimal(15,2)` | |
| `actualCosts` | `Decimal(15,2)` | already posted |
| `currency` | `String(3)` | always `EUR` for now |
| `costCenter` | `String(10)` | |

Both external services are read only; they are mocked in-process from CSV
(`db/data/SFEmployeeService-Employees.csv`, `db/data/S4BudgetService-WBSBudgets.csv`).
`StaffingService` reads them only through `cds.connect.to('SFEmployeeService')` and
`cds.connect.to('S4BudgetService')` with keys, never through joins with own tables.

## API contract - `StaffingService`

Path `/odata/v4/staffing`, file `srv/staffing-service.cds` (+ `.js`), `@requires: 'StaffingManager'`.

| Entity / action | Definition | Access |
|---|---|---|
| `Projects` | projection on `unamur.staffing.Projects`, `@odata.draft.enabled`; insert and delete disabled (`@Capabilities.InsertRestrictions.Insertable: false`, `DeleteRestrictions.Deletable: false`); `ID`, `name` read only | read, edit (to maintain assignments) |
| `Projects` virtual elements | `budget`, `actualCosts`, `remainingBudget` (= `budget - actualCosts`), `currency`, `costCenter` read from `S4BudgetService.WBSBudgets` by `ID = wbsElement`; `plannedCost` (= sum of `plannedCost` of the project's stored assignments with `status <> 'Rejected'`); `budgetCriticality` (`1` when `plannedCost > remainingBudget`, else `3`). Filled in `after('READ','Projects')`. Declared non-sortable and non-filterable: `@Capabilities.SortRestrictions.NonSortableProperties` and `@Capabilities.FilterRestrictions.NonFilterableProperties` list all seven | read only |
| `Assignments` | projection on `unamur.staffing.Assignments` (composition child of `Projects`) | create, update, delete only within the project draft, subject to the Business rules |
| `Assignments` bound action `confirm()` | status Draft -> Confirmed; sets `confirmedBy = req.user.id`, `confirmedAt = now`; returns the assignment | on active instances (`IsActiveEntity=true`) |
| `Assignments` bound action `reject()` | status Draft or Confirmed -> Rejected; returns the assignment | on active instances (`IsActiveEntity=true`) |
| `Employees` | read-only projection on `SFEmployeeService.Employees` (`@readonly`); READ delegated to the SuccessFactors service. Adds two virtual elements filled in `after('READ','Employees')`: `fullName` (`firstName + ' ' + lastName`) and `peakAllocation` (Integer, see REQ-8). Both non-sortable and non-filterable; value help search runs on `userId`, `firstName`, `lastName` | read only |
| `WBSBudgets` | read-only projection on `S4BudgetService.WBSBudgets` (`@readonly`) | read only |
| `Timeline` | read-only projection on the db entity `unamur.staffing.Assignments` (`@readonly`, `@cds.redirection.target: false` so `Projects.assignments` keeps targeting `Assignments`). Elements: `ID`, `employeeId`, `employeeName`, `projectId` (= `project.ID`), `projectName` (= `project.name`), `role`, `startDate`, `endDate`, `allocation`, `status`, and calculated element `statusCriticality` (Integer: `Confirmed` 3, `Rejected` 1, else 0). No handler (REQ-11) | read only |

Calculated fields (stored on save, not entered): `Assignments.workingDays`, `Assignments.plannedCost`,
`Assignments.employeeName`. Computed on read: the `Projects` virtual elements and
`Employees.fullName`, `Employees.peakAllocation`.

### Validation timing and where it runs

Save means activation of the project draft (`draftActivate`). In CAP Node (cds 10, lean draft)
this is one deep UPDATE of the active `Projects` row with its `assignments`; it does not raise a
CREATE, UPDATE or DELETE event per assignment. All save rules therefore run in one handler:
`before('UPDATE', 'Projects')`, which fires on `draftActivate` (the developer confirms this with
AC-1; `before('SAVE', 'Projects')` is the equivalent draft event). The handler:

1. Loads the stored (active) assignments of the project.
2. Classifies each row in `req.data.assignments`: **new** (ID not stored), **changed** (stored, and
   at least one editable field differs; compare dates as `YYYY-MM-DD` strings and numbers
   numerically), or **unchanged**. A stored row missing from the payload is **deleted**.
3. For every incoming row, takes `status`, `confirmedBy` and `confirmedAt` from the stored row, never
   from the draft (new rows: `Draft`, empty, empty). A confirm or reject done while the project draft
   was open is therefore kept; the draft's copy of the status is ignored.
4. Builds the **resulting set** of the project: unchanged + new + changed rows, without deleted rows.
5. Runs the checks below, in this order, and stops at the first failure (`req.reject(400, message, target)`).
6. For new and changed rows, sets `employeeName`, `currency`, `workingDays`, `plannedCost`.
   Unchanged rows keep their stored computed values.

Only stored, active assignments of other projects count for REQ-3. Rows in another project's open
edit draft do not count. Unchanged rows are never re-checked: a later change of S/4HANA actuals or of
an employee's SuccessFactors status does not block a save that does not touch those rows.

Direct writes to active `Assignments` (POST, PATCH, DELETE without a project draft) are not
supported; CAP refuses them for a draft-enabled composition. `confirm()` and `reject()` update the
db entity `unamur.staffing.Assignments` directly in their handlers.

Check order (each negative AC is built so that exactly one rule fails):

| Order | Rule | Applies to |
|---|---|---|
| 0 | `@mandatory` (standard CAP message) | new and changed rows |
| 1 | E1, E2, E3 (declared with `@assert` or in the handler) | new and changed rows |
| 2 | E8, E10 (change of a Confirmed / Rejected row), E11 (delete of a row not in status Draft) | changed and deleted rows |
| 3 | E5, then E4 (employee exists, then is active) | new and changed rows |
| 4 | E6 (FTE limit, REQ-3) | each employee of a new or changed row, over the resulting set |
| 5 | E7 (budget, REQ-5) | once per save, when at least one row is new or changed |

Framework checks (order 0 and 1) may return several messages in one HTTP 400. A test asserts the
expected message as the error's `message` or as the `message` of one of its `details`; it does not
assert the target path.

### Test protocol

- Tests: Jest + `@cap-js/cds-test`, `const test = cds.test(__dirname + '/..')`; requests as user
  `alice` (mocked user with role `StaffingManager`, configured by the backend developer in
  `package.json` `cds.requires.auth.users`), e.g. `test.axios.defaults.auth = { username: 'alice', password: '' }`.
- `beforeEach(() => test.data.reset())`: every test starts from the seed data below.
- "alice saves ..." means this request sequence on `/odata/v4/staffing`:
  1. `POST Projects(ID='<wbs>',IsActiveEntity=true)/StaffingService.draftEdit` with body `{"PreserveChanges":true}`.
  2. One or more of: `POST Projects(ID='<wbs>',IsActiveEntity=false)/assignments` (new row, full payload);
     `PATCH Assignments(ID=<uuid>,IsActiveEntity=false)` (change); `DELETE Assignments(ID=<uuid>,IsActiveEntity=false)` (delete).
  3. `POST Projects(ID='<wbs>',IsActiveEntity=false)/StaffingService.draftActivate`.
  Success: step 3 returns HTTP 200 or 201. Refusal: step 3 returns HTTP 400 with the expected message.
- "Nothing is stored" means: after the refusal, `GET Projects(ID='<wbs>',IsActiveEntity=true)?$expand=assignments`
  returns exactly the seed assignments of that project. The edit draft stays open (Fiori behaviour).
- "alice calls `confirm()` on X" means `POST Assignments(ID=<uuid of X>,IsActiveEntity=true)/StaffingService.confirm`
  (same for `reject`). Refusal: HTTP 400 with the expected message.
- Base payload for new rows, unless the AC says otherwise: `role 'Developer'`, `startDate 2027-01-04`,
  `endDate 2027-01-15`, `allocation 50`, `dailyRate 800`, plus the AC's `employeeId`.

## Business rules and acceptance criteria

Message formats: amounts with 2 decimals, `.` as decimal separator, no thousands separator;
percentages as integers; dates ISO `YYYY-MM-DD`. `{...}` are values filled at runtime.

| # | Exact message | Target | Rule |
|---|---|---|---|
| E1 | `End date must be on or after the start date.` | `endDate` | REQ-1 |
| E2 | `Allocation must be between 1 and 100 %.` | `allocation` | REQ-1 |
| E3 | `Daily rate must be greater than 0.` | `dailyRate` | REQ-1 |
| E4 | `Employee {employeeId} is not active ({employmentStatus}) and cannot be staffed.` | `employeeId` | REQ-2 |
| E5 | `Employee {employeeId} does not exist in SuccessFactors.` | `employeeId` | REQ-2 |
| E6 | `Allocation of {employeeId} would reach {total} % on {date}, above the standard FTE of {standardFTE} %.` | `allocation` of the first new or changed row of that employee covering `{date}` | REQ-3 |
| E7 | `Planned staffing cost {plannedTotal} EUR would exceed the remaining budget of {remainingBudget} EUR on WBS {wbsElement}.` | `dailyRate` of the first new or changed row in the payload | REQ-5 |
| E8 | `Confirmed assignments cannot be changed. Reject the assignment instead.` | - | REQ-6 |
| E9 | `Only assignments in status Draft can be confirmed.` | - | REQ-6 |
| E10 | `Rejected assignments cannot be changed.` | - | REQ-6 |
| E11 | `Only assignments in status Draft can be deleted.` | - | REQ-6 |

Missing mandatory fields (`employeeId`, `role`, `startDate`, `endDate`, `allocation`, `dailyRate`)
use the standard CAP `@mandatory` message; no custom text.

### REQ-1 Create an assignment
Rule: `employeeId`, `role`, `startDate`, `endDate`, `allocation`, `dailyRate` are mandatory;
`endDate >= startDate`; `1 <= allocation <= 100`; `dailyRate > 0`. A new assignment gets
`status = 'Draft'`, `currency = 'EUR'`, `employeeName` from SuccessFactors.

AC-1 (REQ-1, REQ-4) Happy path
- Given project `P-1001.01` and active employee `E003` (FTE 100) with no assignments
- When alice saves a new assignment on `P-1001.01`: `employeeId E003`, role `Developer`, `2027-01-04` to `2027-01-15`, allocation `50`, daily rate `800`
- Then draftActivate returns success and the active row has `status = 'Draft'`, `employeeName = 'Lucas Martin'`, `currency = 'EUR'`, `workingDays = 10`, `plannedCost = 4000.00`

AC-2 (REQ-1) End before start
- Given project `P-1001.01`
- When alice saves the base payload for `E003` with `startDate 2027-01-15` and `endDate 2027-01-04`
- Then the save is refused with HTTP 400 and message E1 `End date must be on or after the start date.`, and nothing is stored

AC-3 (REQ-1) Allocation out of range
- Given project `P-1001.01`
- When alice saves the base payload for `E003` with allocation `0`, and in a second save with allocation `120`
- Then in both cases the save is refused with HTTP 400 and message E2 `Allocation must be between 1 and 100 %.`, and nothing is stored

AC-4 (REQ-1) Daily rate not positive
- Given project `P-1001.01`
- When alice saves the base payload for `E003` with daily rate `0`
- Then the save is refused with HTTP 400 and message E3 `Daily rate must be greater than 0.`, and nothing is stored

### REQ-2 Only active employees
Rule: on save, for each new or changed row, read the employee from `SFEmployeeService.Employees`.
Not found: E5. Found with `employmentStatus <> 'Active'`: E4.

AC-5 (REQ-2) Employee on leave or terminated
- Given employee `E005` with status `OnLeave` and employee `E009` with status `Terminated`
- When alice saves the base payload with daily rate `700` on `P-1002.01` for `E005`, and in a second save for `E009`
- Then each save is refused with HTTP 400 and message `Employee E005 is not active (OnLeave) and cannot be staffed.` respectively `Employee E009 is not active (Terminated) and cannot be staffed.`

AC-6 (REQ-2) Unknown employee
- Given no employee `E999` in SuccessFactors
- When alice saves the base payload on `P-1001.01` for `E999`
- Then the save is refused with HTTP 400 and message `Employee E999 does not exist in SuccessFactors.`

### REQ-3 Allocation within standard FTE
Rule: for each employee that has at least one new or changed row in the save, take that employee's
rows with `status <> 'Rejected'` from (a) the resulting set of the project being saved and (b) the
stored assignments of all other projects. For each calendar day covered by one of the employee's new
or changed rows, sum the `allocation` of those rows that cover the day. If any day's sum exceeds
`standardFTE`, refuse with E6, where `{date}` is the earliest such day and `{total}` the sum on that
day. Several new rows of the same employee in one save count together. (ASSUMPTION A5: all
projects; calendar days.)

AC-7 (REQ-3) 80 % FTE employee over capacity
- Given employee `E004` (`standardFTE = 80`) and seed assignment `A3` (`E004`, `P-1002.01`, `2027-01-04` to `2027-01-15`, allocation `50`, status Draft)
- When alice saves a new assignment on `P-1003.01`: `E004`, role `Functional Consultant`, `2027-01-11` to `2027-01-22`, allocation `40`, daily rate `700`
- Then the save is refused with HTTP 400 and message `Allocation of E004 would reach 90 % on 2027-01-11, above the standard FTE of 80 %.`
- And when alice instead saves, in one save on `P-1003.01`, two new assignments for `E004`, each role `Functional Consultant`, `2027-02-01` to `2027-02-12`, allocation `50`, daily rate `700`
- Then the save is refused with HTTP 400 and message `Allocation of E004 would reach 100 % on 2027-02-01, above the standard FTE of 80 %.`, and nothing is stored

AC-8 (REQ-3) Exactly at FTE is allowed
- Given seed assignment `A3` as in AC-7
- When alice saves the first new assignment of AC-7 with allocation `30`
- Then it is stored with `status = 'Draft'` (total 80 % equals the FTE)

AC-9 (REQ-3) Rejected assignments do not count
- Given seed assignment `A2`: employee `E002`, `P-1001.01`, `2027-01-04` to `2027-01-15`, allocation `100`, status `Rejected`
- When alice saves a new assignment on `P-1002.01`: `E002`, role `Architect`, `2027-01-04` to `2027-01-15`, allocation `100`, daily rate `900`
- Then it is stored with `status = 'Draft'` and `plannedCost = 9000.00`

### REQ-4 Planned cost
Rule: `workingDays` = number of Monday-to-Friday dates from `startDate` to `endDate`, both
inclusive; no public holidays. `plannedCost = workingDays * dailyRate * allocation / 100`, rounded
half-up to 2 decimals. Computed for new and changed rows on save. Project `plannedCost` = sum of
`plannedCost` of the project's assignments with `status <> 'Rejected'`.

AC-10 (REQ-4) Weekends are not counted
- Given project `P-1004.01` and active employee `E007`
- When alice saves a new assignment: `E007`, role `Data Engineer`, `2027-01-08` (Friday) to `2027-01-11` (Monday), allocation `100`, daily rate `500`
- Then it is stored with `workingDays = 2` and `plannedCost = 1000.00`

### REQ-5 Budget check
Rule: when at least one row is new or changed, `plannedTotal` = sum of `plannedCost` of the rows of
the project's resulting set with `status <> 'Rejected'` (new and changed rows with their newly
computed cost, deleted rows excluded). `remainingBudget = budget - actualCosts` from
`S4BudgetService.WBSBudgets`. If `plannedTotal > remainingBudget`, refuse with E7. Equal is allowed.
Several new rows in one save count together.

AC-11 (REQ-5) WBS almost out of budget
- Given WBS `P-1005.01` with budget `50000.00`, actual costs `45000.00` (remaining `5000.00`) and no assignments
- When alice saves a new assignment on `P-1005.01`: `E006`, role `Project Manager`, `2027-02-01` to `2027-02-12` (10 working days), allocation `100`, daily rate `600`
- Then the save is refused with HTTP 400 and message `Planned staffing cost 6000.00 EUR would exceed the remaining budget of 5000.00 EUR on WBS P-1005.01.`
- And when the daily rate is `500` instead (`plannedCost = 5000.00`), the assignment is stored
- And when alice instead saves, in one save on `P-1005.01`, two new assignments (`E006` role `Project Manager` and `E011` role `Developer`), each `2027-02-01` to `2027-02-05` (5 working days), allocation `100`, daily rate `600` (`plannedCost 3000.00` each)
- Then the save is refused with HTTP 400 and message `Planned staffing cost 6000.00 EUR would exceed the remaining budget of 5000.00 EUR on WBS P-1005.01.`, and nothing is stored

### REQ-6 Status lifecycle
Rule: `status` is never taken from the client (see Validation timing, step 3). `confirm()` only
from status Draft (else E9). `reject()` from status Draft or Confirmed; on Rejected it fails with
E10. A save in which a row whose stored status is Confirmed is changed fails with E8; Rejected:
E10. A save that deletes a row whose stored status is not Draft fails with E11. A save in which
Confirmed or Rejected rows are unchanged is allowed. Status changes do not rerun the REQ-3 and
REQ-5 checks (ASSUMPTION A6).

AC-12 (REQ-6) Confirm an assignment in status Draft
- Given seed assignment `A3` (status Draft)
- When alice calls `confirm()` on `A3`
- Then the response and the stored row have `status = 'Confirmed'`, `confirmedBy = 'alice'` and `confirmedAt` set

AC-13 (REQ-6) A confirmed assignment is frozen
- Given seed assignment `A1` (status Confirmed) on `P-1001.01`
- When alice changes its allocation to `60` in the project draft and saves
- Then the save is refused with HTTP 400 and message E8 `Confirmed assignments cannot be changed. Reject the assignment instead.`
- And when alice instead deletes `A1` in the project draft and saves, it is refused with HTTP 400 and message E11 `Only assignments in status Draft can be deleted.`
- And when alice calls `confirm()` on `A1`, it fails with HTTP 400 and message E9 `Only assignments in status Draft can be confirmed.`

AC-14 (REQ-6) Reject, and no confirm or reject after reject
- Given seed assignment `A1` (Confirmed) and seed assignment `A2` (Rejected)
- When alice calls `reject()` on `A1`
- Then `A1.status = 'Rejected'`
- And when alice calls `confirm()` on `A2`, it fails with HTTP 400 and message E9 `Only assignments in status Draft can be confirmed.`
- And when alice calls `reject()` on `A2`, it fails with HTTP 400 and message E10 `Rejected assignments cannot be changed.`

AC-18 (REQ-6) A rejected assignment is frozen in the project draft
- Given seed assignment `A2` (status Rejected) on `P-1001.01`
- When alice changes its role to `Lead Architect` in the project draft and saves
- Then the save is refused with HTTP 400 and message E10 `Rejected assignments cannot be changed.`
- And when alice instead deletes `A2` in the project draft and saves, it is refused with HTTP 400 and message E11 `Only assignments in status Draft can be deleted.`

AC-19 (REQ-6) Saving without changes keeps confirmed and rejected rows
- Given seed assignments `A1` (Confirmed) and `A2` (Rejected) on `P-1001.01`
- When alice calls draftEdit on `P-1001.01` and then draftActivate with no change
- Then draftActivate succeeds and `A1`, `A2` keep their status, `confirmedBy`, `confirmedAt`, `plannedCost`
- And given seed assignment `A3` (status Draft) on `P-1002.01`, when alice calls draftEdit on `P-1002.01`, then `confirm()` on the active `A3`, then draftActivate with no change
- Then draftActivate succeeds and `A3` stays `status = 'Confirmed'` with `confirmedBy = 'alice'`

### REQ-7 Project list figures
Rule: see the `Projects` virtual elements in the API contract.

AC-15 (REQ-7, REQ-4) Budget figures per project
- Given the seed data (WBS `P-1001.01` budget `200000.00`, actual `50000.00`; `A1` Confirmed with `plannedCost 4000.00`; `A2` Rejected with `plannedCost 10000.00`)
- When alice reads `Projects(ID='P-1001.01',IsActiveEntity=true)`
- Then `budget = 200000.00`, `actualCosts = 50000.00`, `remainingBudget = 150000.00`, `plannedCost = 4000.00`, `currency = 'EUR'`, `budgetCriticality = 3`
- And given the seed WBS `P-1006.01` (budget `40000.00`, actual `37000.00`, remaining `3000.00`) with seed assignment `A4` (Confirmed, `plannedCost 4000.00`; actuals posted after confirmation), when alice reads `Projects(ID='P-1006.01',IsActiveEntity=true)`
- Then `remainingBudget = 3000.00`, `plannedCost = 4000.00`, `budgetCriticality = 1`

### REQ-8 Employee value help with skills and peak allocation
Rule: `peakAllocation` = the highest per-calendar-day sum of `allocation` over the employee's
stored (active) assignments with `status <> 'Rejected'`, on all projects and all dates; `0` when the
employee has none (ASSUMPTION A9: all dates, not only from today, so the value is the same in tests
and in the demo). It uses the same per-day sum as REQ-3.

AC-16 (REQ-8)
- Given the SuccessFactors mock data and the seed assignments
- When alice reads `Employees('E001')` from `StaffingService`
- Then the response has `fullName = 'Emma Lambert'`, `jobTitle = 'SAP Consultant'`, `skills = 'SAP FI, SAP CO, Fiori'`, `standardFTE = 100`, `employmentStatus = 'Active'`, `peakAllocation = 50` (seed `A1`)
- And `Employees('E002')` has `peakAllocation = 0` (its only assignment `A2` is Rejected)

### REQ-11 Staffing timeline
Rule: `Timeline` lists every stored (active) assignment of every project, in all statuses,
including Rejected (the status is visible, so a rejected row reads as "will not happen").
Rows of an open project edit draft are not shown until the draft is saved. The service applies no
date filter; the UI sorts by `employeeName`, then `startDate`. Nothing is computed in a handler:
all elements are projected or calculated in CDS. (CR-001; ASSUMPTION A10: a list, not graphical
bars, see q10.)

AC-20 (REQ-11) Timeline shows all stored assignments with their status
- Given the seed assignments A1 to A4
- When alice reads `Timeline?$orderby=employeeName,startDate`
- Then the response has exactly 4 rows, in this order: `Emma Lambert` (A1), `Lea Michel` (A4), `Louise Dupont` (A3), `Noah Peeters` (A2)
- And the A1 row has `employeeId = 'E001'`, `projectId = 'P-1001.01'`, `projectName = 'ERP Rollout Namur'`, `role = 'SAP Consultant'`, `startDate = 2027-01-04`, `endDate = 2027-01-15`, `allocation = 50`, `status = 'Confirmed'`, `statusCriticality = 3`
- And A2 has `status = 'Rejected'`, `statusCriticality = 1`; A3 has `status = 'Draft'`, `statusCriticality = 0`

AC-21 (REQ-11) Timeline is read only and shows saved data, not drafts
- Given the seed data
- When alice sends a POST, PATCH or DELETE to `Timeline`
- Then the request is refused with HTTP 403 or 405, and the assignments are unchanged
- And when alice calls draftEdit on `P-1001.01` and adds the AC-1 assignment (`E003`) without draftActivate, `Timeline` still returns 4 rows
- And after draftActivate succeeds, `Timeline` returns 5 rows, one of them with `employeeId = 'E003'`, `projectId = 'P-1001.01'`, `status = 'Draft'`, `statusCriticality = 0`

### REQ-9 External systems read only
AC-17 (REQ-9)
- Given `StaffingService.Employees` and `StaffingService.WBSBudgets`
- When alice sends a POST, PATCH or DELETE to either entity set
- Then the request is refused with HTTP 403 or 405 (CAP's status for `@readonly` entities), and the mock data is unchanged

## UI - Fiori elements app `app/staffing`

List Report on `Projects`:
- Columns: `ID` (label "WBS Element"), `name`, `budget`, `actualCosts`, `remainingBudget`, `plannedCost` (criticality from `budgetCriticality`: red 1, green 3), `currency`.
- Filter bar: `ID`, `name`. The virtual budget columns are not sortable or filterable.
- No Create or Delete button.

Object Page on `Projects`:
- Header: `name`, `ID`; header data points `budget`, `actualCosts`, `remainingBudget`, `plannedCost` (with criticality).
- Section "General": `costCenter`, `currency`.
- Section "Assignments": table of `Assignments` with columns `employeeId`, `employeeName`, `role`, `startDate`, `endDate`, `allocation` (%), `dailyRate`, `workingDays`, `plannedCost`, `status` (criticality: Draft 0 neutral, Confirmed 3 green, Rejected 1 red), `confirmedBy`.
- Table toolbar in display mode: actions `Confirm` and `Reject` (bound actions `confirm`, `reject`).
- In edit mode: Create and Delete on the assignments table. `employeeId` has a value help on `Employees` showing `userId`, `fullName`, `jobTitle`, `skills`, `standardFTE`, `peakAllocation` (label "Peak allocation (%)"), `employmentStatus` (REQ-8). Read-only fields (`employeeName`, `workingDays`, `plannedCost`, `status`, `confirmedBy`, `currency`) are not editable.
- Error messages from the Business rules section appear in the Fiori message popover on Save.

### Fiori elements app `app/timeline` - Staffing timeline (REQ-11, CR-001)

A second Fiori elements app (OData V4 List Report, no Object Page) on entity set `Timeline` of
`StaffingService`. Title "Staffing timeline". Preview:
`http://localhost:4004/timeline/webapp/index.html` (also listed on the CAP index page).
`app/staffing` is not changed.
- Columns, in this order: `employeeName` (label "Employee"), `employeeId`, `projectId` (label "WBS Element"), `projectName` (label "Project"), `role`, `startDate`, `endDate`, `allocation` (label "Allocation (%)"), `status` (criticality from `statusCriticality`: Draft 0 neutral, Confirmed 3 green, Rejected 1 red).
- Default sort (`UI.PresentationVariant`): `employeeName` ascending, then `startDate` ascending. The rows of one employee stand together in time order: the "who is staffed when" view.
- Filter bar: `employeeId`, `projectId`, `status`, `startDate`, `endDate`.
- No Create, Delete or Edit; rows are not navigable (ASSUMPTION A12).
- Graphical Gantt bars are not built: open question q10.

## Mock data requirements

SuccessFactors `SFEmployeeService.Employees` - 12 rows, names fictitious (ASSUMPTION A7):

| userId | firstName | lastName | jobTitle | standardFTE | employmentStatus | Edge case |
|---|---|---|---|---|---|---|
| E001 | Emma | Lambert | SAP Consultant | 100 | Active | seed A1; AC-16 (full row fixed below) |
| E002 | Noah | Peeters | Solution Architect | 100 | Active | seed A2 (Rejected), AC-9, AC-16 |
| E003 | Lucas | Martin | Developer | 100 | Active | AC-1 to AC-4, AC-6 |
| E004 | Louise | Dupont | Functional Consultant | 80 | Active | 80 % FTE, seed A3, AC-7, AC-8 |
| E005 | Arthur | Leroy | Developer | 100 | OnLeave | on leave, AC-5 |
| E006 | Chloe | Simon | Project Manager | 100 | Active | AC-11 |
| E007 | Hugo | Laurent | Data Engineer | 100 | Active | AC-10 |
| E008 | Lea | Michel | UX Designer | 100 | Active | seed A4 |
| E009 | Jules | Lefebvre | SAP Consultant | 100 | Terminated | terminated, AC-5 |
| E010 | Alice | Dubois | Business Analyst | 100 | Active | |
| E011 | Victor | Mertens | Developer | 100 | Active | AC-11 (batch) |
| E012 | Nina | Jacobs | Architect | 100 | Active | |

E001 full row (AC-16): `email emma.lambert@mosa.example`, `department Delivery`, `location Namur`,
`skills 'SAP FI, SAP CO, Fiori'`. Every other row also gets `email` (`firstname.lastname@mosa.example`),
`department`, `location` (Namur or Brussels) and 2-4 `skills`.

S/4HANA `S4BudgetService.WBSBudgets` - 6 rows, all `currency = EUR`:

| wbsElement | projectName | budget | actualCosts | remaining | costCenter | Edge case |
|---|---|---|---|---|---|---|
| P-1001.01 | ERP Rollout Namur | 200000.00 | 50000.00 | 150000.00 | CC100 | seed A1, A2; AC-15 |
| P-1002.01 | Data Platform | 120000.00 | 30000.00 | 90000.00 | CC200 | seed A3; AC-5, AC-9 |
| P-1003.01 | Fiori Launchpad Brussels | 80000.00 | 20000.00 | 60000.00 | CC300 | AC-7, AC-8 |
| P-1004.01 | Finance Close | 60000.00 | 10000.00 | 50000.00 | CC400 | AC-10 |
| P-1005.01 | Legacy Archive | 50000.00 | 45000.00 | 5000.00 | CC500 | almost out of budget, AC-11 |
| P-1006.01 | Intranet Refresh | 40000.00 | 37000.00 | 3000.00 | CC600 | over budget after actuals were posted (red), seed A4, AC-15 |

Own data `unamur.staffing`:
- `Projects`: 6 rows, `ID` = the 6 WBS elements, `name` = `projectName`.
- `Assignments`: 4 seed rows with fixed UUIDs (tests and the backend CSV use exactly these):

| Ref | ID | project | employeeId | employeeName | role | start | end | allocation | dailyRate | workingDays | plannedCost | status | confirmedBy | confirmedAt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A1 | `11111111-1111-1111-1111-111111111111` | P-1001.01 | E001 | Emma Lambert | SAP Consultant | 2027-01-04 | 2027-01-15 | 50 | 800.00 | 10 | 4000.00 | Confirmed | alice | 2026-11-30T09:00:00Z |
| A2 | `22222222-2222-2222-2222-222222222222` | P-1001.01 | E002 | Noah Peeters | Architect | 2027-01-04 | 2027-01-15 | 100 | 1000.00 | 10 | 10000.00 | Rejected | | |
| A3 | `33333333-3333-3333-3333-333333333333` | P-1002.01 | E004 | Louise Dupont | Functional Consultant | 2027-01-04 | 2027-01-15 | 50 | 700.00 | 10 | 3500.00 | Draft | | |
| A4 | `44444444-4444-4444-4444-444444444444` | P-1006.01 | E008 | Lea Michel | UX Designer | 2027-01-04 | 2027-01-08 | 100 | 800.00 | 5 | 4000.00 | Confirmed | alice | 2026-11-30T09:00:00Z |

All seed rows have `currency = 'EUR'`. Tests that change data must not rely on changes made by
another test (`test.data.reset()` before each test, see Test protocol).

## Impacted areas
None outside the demo: SuccessFactors and S/4HANA are simulated and never written.

## Security and data
- Mocked auth: user `alice` has role `StaffingManager`; `StaffingService` requires it. A user without the role gets HTTP 403 (standard CAP; no AC).
- Personal data: employee name, e-mail, location and skills from SuccessFactors (GDPR-relevant in a real system). All mock data is fictitious. Daily rates are commercial data, not salary.

## Assumptions and dependencies
- A1. One project per WBS element; projects are seeded, not created or deleted in the app (q5).
- A2. Custom extension app is a given of the brief; no standard-app evaluation (q8).
- A3. Daily rate is in EUR, like the WBS currency (q6).
- A4. External field names and types as in the Data model; the sources name the fields, not their technical names. Skills as a comma-separated string.
- A5. FTE check counts assignments on all projects, per calendar day (q3).
- A6. Confirm and reject do not rerun the capacity and budget checks; Rejected is final and cannot be edited, reopened or deleted (q4).
- A7. Mock employee names, WBS IDs, cost centers, e-mails and amounts are fictitious test data.
- A8. Planned cost counts the full assignment period even when actuals for it are already posted (q2).
- A9. `peakAllocation` is the peak over all dates of the employee's stored non-rejected assignments, not limited to a period or to today onwards (q9).
- A10. The staffing timeline is a sorted list with status colours, not graphical Gantt bars (q10, CR-001).
- A11. The timeline is a planning screen, not the excluded "reporting" (q11, CR-001).
- A12. The timeline app has no Object Page; rows are not navigable (CR-001).
- Dependency: the cap-mock-external pattern (external services mocked in-process with CSV).

## Open questions
- [ ] q1. Short over-allocation: 110 % for under two weeks (Claire Dubois) or never (Marc Lambert)? Default built: never. A yes also changes E2/AC-3 and adds a duration rule. (Claire Dubois and Marc Lambert, ?)
- [ ] q2. Are actuals already posted for running assignments counted twice against the remaining budget? Default: planned cost counts the full period (A8). (Sofia Haddad, ?)
- [ ] q3. Does the FTE limit count assignments on all projects? Default: all projects (A5). (Marc Lambert, ?)
- [ ] q4. Can a Rejected assignment be reopened, edited or deleted? Default: no (A6). (Claire Dubois, ?)
- [ ] q5. One project per WBS element, seeded, not created in the app? Default: yes (A1). (Sofia Haddad, ?)
- [ ] q6. Is the daily rate always EUR? Default: yes (A3). (Sofia Haddad, ?)
- [ ] q7. Should Confirm recheck capacity and budget when S/4HANA actuals changed after the draft was saved? Default: no (A6). (Claire Dubois, ?)
- [ ] q8. Was a standard SAP resource-management app evaluated before choosing a custom app? Default: custom app as fixed by the brief (A2). (Claire Dubois, ?)
- [ ] q9. Over which period should the value help show an employee's planned allocation? Default: peak over all dates (A9). (Claire Dubois, ?)
- [ ] q10. Is a chronological list with status colours enough for the "planning board", or are graphical Gantt bars required? Default: list (A10). (Claire Dubois, ?)
- [ ] q11. Does the timeline fall under the "reporting" exclusion of Scope? Default: no (A11). (Claire Dubois, ?)
- [ ] q12. Estimate for CR-001. (presenter / tech lead, ?)

## Change history

| Revision | Date | Change | Source |
|---|---|---|---|
| 1 | 2026-12-03 | First draft from the requirement set | spec-analyst |
| 2 | 2026-12-03 | Review panel findings applied; Ready for build | d5 |
| 3 | 2026-12-03 | CR-001 staffing timeline: REQ-11, AC-20, AC-21, entity `Timeline`, app `app/timeline`, q10-q12, A10-A12. No existing REQ-n or AC-n changed | `docs/specs/CR-001-staffing-timeline.md`, d6 |

## Sign-off
Claire Dubois (Head of Delivery, requester) approves this specification before build starts.
For the demo run of 2026-12-03 the status was set to `Ready for build` by the caller's
`autoApprove` flag (decision log d5); Claire Dubois's approval is not yet given.
Revision 3 (CR-001) was approved for the demo by the presenter (decision log d6); Claire Dubois's
approval of CR-001 is not yet given.
