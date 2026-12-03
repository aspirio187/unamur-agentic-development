---
type: change-request
status: approved
created: 2026-12-03
project: Employee Staffing (Mosa Consulting, fictitious customer)
requester: Claire Dubois, Head of Delivery
baseline: docs/specs/staffing-spec.md, revision 2, "Status: Ready for build" (decision log d5), REQ-1 to REQ-9, AC-1 to AC-19
---

# CR-001 - Staffing timeline (planning board)

## Ask
"It is a staffing app after all - I want to see a timeline: who is staffed when on each project, like a planning board, with the status visible." (after the first demo, Claire Dubois, 2026-12-03)

One ask, not split: it carries no defect claim.

## Verdict
Change request.

UI - Fiori elements app `app/staffing`: "List Report on `Projects`" and "Object Page on `Projects`" are the only two pages. The baseline UI section is silent on any view of assignments across projects or along time: the only place assignments are listed is "Section "Assignments": table of `Assignments`", inside one project's Object Page.

Scope, In scope: "One CAP service `StaffingService` and one Fiori elements app (List Report `Projects`, Object Page with `Assignments`)."

No REQ-n or AC-n asks for a cross-project, chronological view, so the build cannot fail one: it is not a defect. REQ-8 is the closest text ("the employee's peak allocation already planned"), but it serves a single number in the value help, not a timeline. Scope, Out of scope lists "reporting"; a read-only planning list of the app's own assignments is read here as a new screen, not as reporting. If Claire Dubois reads it as reporting, the CR stays a change request either way (q11).

## Delta
Against `docs/specs/staffing-spec.md`, in its own section order.

```
Add    · Scope / In scope · "A read-only staffing timeline: all stored assignments of all projects, by employee and date, with their status (REQ-11, CR-001)."
Add    · Requirements · REQ-11 · Staffing timeline: a read-only list of all stored assignments across projects, ordered by employee and start date, showing project, role, period, allocation and status with a status colour (after the first demo, Claire Dubois, 2026-12-03; approved d6) confirmed
Add    · Proposed process · step 6 · "At any time the staffing manager opens the Staffing timeline app to see who is staffed when on which project, and in which status (REQ-11)."
Add    · API contract · entity `Timeline` · read-only projection on `unamur.staffing.Assignments` (see REQ-11 rule)
Add    · Business rules · REQ-11 section with AC-20 and AC-21
Add    · UI · new sub-section "Fiori elements app `app/timeline` - Staffing timeline (REQ-11)"
Add    · Open questions · q10 (graphical Gantt bars), q11 (timeline vs reporting exclusion)
Add    · Change history · revision 3, CR-001
Change · Header · "Revision 2 (2026-12-03) applies the review panel's findings" → adds "Revision 3 (2026-12-03) applies CR-001 (staffing timeline)."
```

No existing REQ-n, AC-n, error message, entity, field or seed row changes. No line is removed.

## Structural impact

| Impact | Item | Flag |
|---|---|---|
| Sections to change | Header, Scope, Requirements, Proposed process, API contract, Business rules (new REQ-11), UI, Open questions, Change history (new) | confirmed (this delta, read from the baseline 2026-12-03) |
| Built object | `srv/staffing-service.cds`: new entity `Timeline` (projection, `@readonly`, `@cds.redirection.target: false`, calculated `statusCriticality`) | proposed |
| Built object | `srv/staffing-service.js`: no change (no handler; all fields are projected or calculated in CDS) | proposed |
| Built object | `db/*.cds`, `db/data/*.csv`: no change (seed A1-A4 already cover all three statuses) | proposed |
| Built object | `app/timeline/**`: new Fiori elements List Report app on `Timeline` | proposed |
| Built object | `app/staffing/**`: no change | proposed |
| Built object | `srv/external/**`, SF/S4 mock CSVs: no change | proposed |
| Test cases to re-run | None of TC-1 to TC-21 traces to a changed AC (no AC changes). New TC-n are needed for AC-20 and AC-21 (test-engineer, `docs/specs/test-cases.md`) | confirmed (test-cases.md read 2026-12-03) |
| Impacted mapping | None: no SuccessFactors or S/4HANA field is added or moved | confirmed (baseline Data model) |
| Dependent specs | None named | confirmed (no other spec in `docs/specs/`) |

Proposed rows: 6. No day estimates.

## Approval
d6. Approved: CR-001 staffing timeline applied to the spec as revision 3, status kept "Ready for build" (the presenter, for the demo run, 2026-12-03) from the staffing-change workflow instruction, 2026-12-03. Claire Dubois's own approval of the CR is outstanding, as for d5.

## Open questions
- [ ] q10. Is a chronological list with status colours enough for the "planning board", or are graphical bars per period (Gantt) required? Fiori elements has no Gantt floorplan; bars need a freestyle or custom-section control. Default built: list (ASSUMPTION A10). (Claire Dubois, ?)
- [ ] q11. Does the timeline fall under the "reporting" exclusion of the baseline Scope? Default: no, it is a read-only planning screen (ASSUMPTION A11). (Claire Dubois, ?)
- [ ] q12. Estimate for this change (presenter / tech lead, ?)
