---
type: requirements
status: draft
created: 2026-12-03
project: Employee Staffing (Mosa Consulting, fictitious customer)
requester: Claire Dubois, Head of Delivery
---

# Employee Staffing - requirement set

## Summary
Claire Dubois (Head of Delivery, Mosa Consulting) asks for a small SAP CAP + Fiori elements app that
replaces the shared staffing Excel. A staffing manager sees the projects (S/4HANA WBS elements) with
their budget, staffs SuccessFactors employees onto them (role, dates, allocation, daily rate), sees
the planned cost, is blocked when an employee would be over-allocated or the project over budget, and
confirms or rejects each assignment. SuccessFactors and S/4HANA are read only and simulated.
Input from Marc Lambert (HR / SuccessFactors) and Sofia Haddad (Finance / S/4HANA) in the kick-off
of 2026-11-28.

Worked from 2 sources: the brief (`docs/00-brief.md`, undated, author Claire Dubois) and the
workshop transcript (`docs/01-workshop-notes.md`, 2026-11-28, 45 min, 4 attendees). No decision log
existed before this run. The brief carries no date: its requirements are cited as `(brief, Claire
Dubois, undated)`.

## Requirements
REQ-1 A staffing manager staffs an employee from SuccessFactors on a project with role, start date, end date, allocation percentage and daily rate; the daily rate is mandatory and typed in (d2); the assignment is stored in the app's own database (brief, Claire Dubois, undated; workshop, Claire Dubois, 2026-11-28) proposed
REQ-2 An employee whose employment status is on leave or terminated cannot be staffed (workshop, Claire Dubois, 2026-11-28) proposed
REQ-3 The total allocation of an employee over overlapping periods cannot exceed the employee's standard FTE, for example 80 % for a part-timer (d1; held by q1) (workshop, Marc Lambert and Claire Dubois, 2026-11-28; brief, Claire Dubois, undated, stated the limit as 100 %) confirmed
REQ-4 Planned cost of an assignment = number of working days x daily rate x allocation; working days are weekdays only, public holidays ignored; the project shows the planned cost of its assignments (brief, Claire Dubois, undated; workshop, Claire Dubois, 2026-11-28) proposed
REQ-5 The sum of the planned cost of all non-rejected assignments of a project must stay within the remaining budget (budget minus actual costs); an assignment that would exceed it is blocked (d3) (workshop, Sofia Haddad and Claire Dubois, 2026-11-28; brief, Claire Dubois, undated) confirmed
REQ-6 An assignment is Draft when created, then Confirmed by the staffing manager, or Rejected when it will not happen; once Confirmed it can no longer be edited, only rejected; it is visible who confirmed it ("qui a validé quoi") (workshop, Claire Dubois, 2026-11-28; brief, Claire Dubois, undated) proposed
REQ-7 The project list shows budget, actual costs, remaining budget and planned staffing cost per project, ideally in red when planned cost exceeds remaining (workshop, Claire Dubois, 2026-11-28; brief, Claire Dubois, undated) proposed
REQ-8 When picking an employee the staffing manager sees the employee's skills (nice to have) (workshop, Claire Dubois, 2026-11-28) proposed
REQ-9 SuccessFactors (employee master) and S/4HANA (WBS budgets) are read only; the app never writes back; both are simulated so the real systems can be plugged in later without changing business code (brief, Claire Dubois, undated; workshop, Sofia Haddad, 2026-11-28) proposed

Merged: REQ-1, REQ-4, REQ-5, REQ-6 and REQ-7 appear in both the brief and the workshop with the same
meaning; each is one item carrying both sources.

## Decisions made
d1. Maximum total allocation of an employee over overlapping periods is the employee's standard FTE, not a flat 100 % (Claire Dubois, 2026-11-28)
d2. No default daily rate from a rate card in the first version: daily rate is mandatory and typed in (Claire Dubois, 2026-11-28)
d3. A staffing that would exceed the remaining budget is blocked, not only highlighted (Sofia Haddad and Claire Dubois, 2026-11-28)

d1 changes the brief's "100 %" limit: Marc Lambert stated "their maximum is 80 %, not 100 %" and
Claire Dubois answered "Agreed" (workshop, 2026-11-28). One decision, both sources, changed on
2026-11-28. It is not d1 that is open: the 110 % exception (q1) is.

## Constraints and assumptions
- Employee data available from SuccessFactors: user ID, first and last name, e-mail, job title, department, location, skills, standard FTE, employment status (active, on leave, terminated) (workshop, Marc Lambert, 2026-11-28)
- WBS data available from S/4HANA: project name, budget, actual costs posted, currency, cost center (workshop, Sofia Haddad, 2026-11-28)
- Currency is always EUR for now (workshop, Sofia Haddad, 2026-11-28)
- No access to the real systems: SuccessFactors and S/4HANA are simulated, about 12 employees and about 5 projects / WBS (brief, Claire Dubois, undated)
- Demo in 30 minutes: minimum that works end to end, tested (brief, Claire Dubois, undated)
- Stack fixed by the project contract: SAP CAP Node.js, Fiori elements, SQLite, mocked auth (`CLAUDE.md`)

## Actions
- [ ] Decide on short over-allocation (110 % for under two weeks) (Claire Dubois and Marc Lambert, ?)
- [ ] Write the functional spec and the test cases (Flexso, ?)

## Contradictions and open questions
- [ ] q1. Short over-allocation: may an employee go to 110 % for a period under two weeks (workshop, Claire Dubois, 2026-11-28), or is over-allocation never allowed because it is an HR policy issue (workshop, Marc Lambert, 2026-11-28)? No decision taken in the workshop. (Claire Dubois and Marc Lambert, ?)
- [ ] q2. Remaining budget = budget minus actuals (Sofia Haddad, 2026-11-28), while the planned cost counts the whole assignment period. Are costs of an assignment already posted as actuals counted twice for running assignments? (Sofia Haddad, ?)
- [ ] q3. Does the allocation limit count the employee's assignments on all projects, or only on the same project? Sources say "total allocation" without naming the scope. (Marc Lambert, ?)
- [ ] q4. Can a Rejected assignment be reopened or edited, and can assignments be deleted? Sources name only Draft -> Confirmed -> Rejected. (Claire Dubois, ?)
- [ ] q5. How many projects exist per WBS element, and who creates them in the app? Sources say "projects with their S/4HANA budget" and "budgets are on WBS elements". (Sofia Haddad, ?)
- [ ] q6. Is the daily rate always in EUR, like the WBS currency? Sources only say WBS currency is EUR. (Sofia Haddad, ?)

## Proposed objects
o1. Staffing app (StaffingService + Fiori elements List Report / Object Page): extension app on SAP BTP CAP, because no standard SuccessFactors or S/4HANA app combines SF employee capacity with S/4 WBS budget checks for project staffing (REQ-1 to REQ-8). REQ-3 is held by q1: the spec builds the strict FTE limit as default and flags q1.
o2. SuccessFactors and S/4HANA mocks: external service models with in-process CSV mocks, not a development in the real systems (REQ-9). Configuration-like: no business logic.

Proposed split: one functional spec covering o1 and the interface contract of o2, because the demo builds both together.

## Out of scope
REQ-10 Default daily rate per job title from a rate card, turned down by Claire Dubois on 2026-11-28 ("Not for the first version") (workshop, Sofia Haddad, 2026-11-28) rejected
- Real authentication, multi-level approval workflow, reporting, BTP deployment, timesheets (brief, Claire Dubois, undated)
- Writing back to S/4HANA (workshop, Sofia Haddad, 2026-11-28)
- Public holidays in the working-day count (workshop, Claire Dubois, 2026-11-28)

## Sources
- `docs/00-brief.md` - Brief "Employee Staffing (idée initiale)", Mosa Consulting, requester Claire Dubois; no date on the document.
- `docs/01-workshop-notes.md` - Workshop notes, Staffing kick-off, Teams call, 2026-11-28, 45 min; Claire Dubois, Marc Lambert, Sofia Haddad, Flexso (facilitator).
