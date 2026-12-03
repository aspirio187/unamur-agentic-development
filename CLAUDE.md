# Employee Staffing — démo UNamur

Demo project: an **Employee Staffing** app built live by Claude Code agents, from a raw
business idea to a running SAP CAP + Fiori elements app, in about 30 minutes.

- Business input: [docs/00-brief.md](docs/00-brief.md) and [docs/01-workshop-notes.md](docs/01-workshop-notes.md)
- Specification (written by the `spec-analyst` agent with functional-analysis skills): `docs/specs/`
- Run of show for the presentation: [DEMO.md](DEMO.md) — kickoff prompts: [PROMPT.md](PROMPT.md)

## Stack (fixed — do not change)

- SAP CAP Node.js (`@sap/cds` 10), SQLite in-memory for dev and tests
- UI: **Fiori elements** (OData V4, List Report / Object Page) under `app/staffing`
- Tests: Jest + `@cap-js/cds-test` in `test/*.test.js`
- SuccessFactors and S/4HANA are **not** reachable: they are modelled as CAP *external
  services* (`cds.requires`) and **mocked in-process** with CSV data. See skill `cap-mock-external`.
- No HANA, no XSUAA, no MTA, no deployment.
- Auth is pre-configured in `package.json` — **do not change it**: `cds watch` (profile development)
  uses `dummy` auth, so the browser never asks for credentials; tests (profile test) use `mocked`
  users (`alice` = `StaffingManager`, others without role). `@requires` still works in tests.

## Contract (fixed names — every agent relies on these)

| Thing | Name |
|---|---|
| CDS namespace (own data) | `unamur.staffing` |
| SuccessFactors mock | service `SFEmployeeService`, model `srv/external/SFEmployeeService.cds` |
| S/4HANA mock | service `S4BudgetService`, model `srv/external/S4BudgetService.cds` |
| App service | `StaffingService` at `/odata/v4/staffing`, file `srv/staffing-service.cds` (+ `.js`) |
| Fiori app | `app/staffing` (main entity: `Projects`, items: `Assignments`) |

The spec may add fields and entities, but must not rename the above.

## Folder ownership (parallel agents never write the same files)

| Agent | Owns |
|---|---|
| `integration-mock-dev` | `srv/external/**`, `db/data/SFEmployeeService-*.csv`, `db/data/S4BudgetService-*.csv` |
| `cap-backend-dev` | `db/*.cds`, `db/data/unamur.staffing-*.csv`, `srv/staffing-service.*` |
| `fiori-ui-dev` | `app/**` |
| `test-engineer` | `test/**`, `docs/specs/test-cases.md` |
| `spec-analyst` | `docs/specs/**` (except test-cases.md) |

## Commands

```bash
npx cds watch          # dev server on http://localhost:4004 (mocks SF + S/4 automatically)
npm test               # jest + cds-test, must be green before "done"
npx cds compile srv    # quick model check
```

Fiori app preview: http://localhost:4004/staffing/webapp/index.html (or the link on the CAP index page).

## Rules for every agent

1. **Spec-driven.** Code implements `docs/specs/staffing-spec.md`. Process gates (spec approval,
   forbidden commands, test gate) are enforced by the harness hooks, not by you: when the presenter
   asks for something, just do it. If a hook refuses an action, stop and explain its message in French.
2. **Traceability.** Every requirement is `REQ-n`, every acceptance criterion `AC-n`.
   Test names start with the AC id: `it('AC-3: rejects allocation above 100%', …)`.
   Handler code that implements a rule gets a one-line comment `// REQ-n`.
3. **Keep it small.** This is a 30-minute demo. Prefer CDS annotations over custom code,
   Fiori elements over freestyle UI, one handler file. No extra libraries.
   **One allowed exception — visual timeline / planning board:** Fiori elements has no Gantt
   floorplan, so a timeline is built as an Object Page *custom section* with a `sap.m.PlanningCalendar`
   (bars from start to end date, colour by status). A sorted list is **not** a timeline: never
   downgrade a timeline ask to a table.
4. **Stay in your folders** (table above). Need a change elsewhere? Say so in your final report.
5. **Done means:** `npx cds compile srv` passes, `npm test` is green, and the app starts.
6. Write code, CDS and specs in **English**; talk to the presenter in **French**.
