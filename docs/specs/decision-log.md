# Decision log

Written by the spec-analyst in a non-interactive run on 2026-12-03 (Spexso log-decision). Decided
lines carry a named decider and the date the decision was taken in the source. Open points are not
decisions: they are listed under Open decisions with who decides and the default assumption the
build uses until they are decided.

## Log

d1. Maximum total allocation of an employee over overlapping periods is the employee's standard FTE, not a flat 100 % (Claire Dubois, 2026-11-28) from docs/01-workshop-notes.md, workshop 2026-11-28
d2. No default daily rate from a rate card in the first version: daily rate is mandatory and typed in (Claire Dubois, 2026-11-28) from docs/01-workshop-notes.md, workshop 2026-11-28
d3. A staffing that would exceed the remaining budget (budget minus actuals) is blocked, not only highlighted (Sofia Haddad and Claire Dubois, 2026-11-28) from docs/01-workshop-notes.md, workshop 2026-11-28
d4. The app only reads S/4HANA budget data and never writes back to S/4HANA (Sofia Haddad, 2026-11-28) from docs/01-workshop-notes.md, workshop 2026-11-28
d5. docs/specs/staffing-spec.md (revision 2, after the review panel) set to "Status: Ready for build" for the demo without human sign-off (autoApprove flag of the staffing-spec workflow run, not Claire Dubois, 2026-12-03) from the workflow caller's instruction, 2026-12-03; Claire Dubois's approval is still outstanding
d6. Approved: change request CR-001 (staffing timeline, REQ-11, AC-20, AC-21) applied to docs/specs/staffing-spec.md as revision 3, status kept "Ready for build" (the presenter, for the demo run, 2026-12-03) from the staffing-change workflow instruction, 2026-12-03, docs/specs/CR-001-staffing-timeline.md; Claire Dubois's approval of CR-001 is still outstanding

## Open decisions

| Ref | Question | Status | Who decides | Default assumption (built) |
|---|---|---|---|---|
| q1 | Short over-allocation: 110 % for under two weeks (Claire Dubois) or never, HR policy (Marc Lambert)? Contradiction from the workshop of 2026-11-28 | open | Claire Dubois and Marc Lambert, by ? | Never: strict FTE limit (REQ-3, AC-7) |
| q2 | Are actuals already posted for running assignments counted twice against the remaining budget? | open | Sofia Haddad, by ? | Planned cost counts the full assignment period (A8) |
| q3 | Does the FTE limit count assignments on all projects or only the same project? | open | Marc Lambert, by ? | All projects, checked per calendar day (A5) |
| q4 | Can a Rejected assignment be reopened, edited or deleted? | open | Claire Dubois, by ? | No: Rejected is final; only Draft can be deleted (A6) |
| q5 | One project per WBS element, seeded, not created or deleted in the app? | open | Sofia Haddad, by ? | Yes: 6 projects seeded from the 6 WBS elements (A1; P-1006.01 added after review for the red budget case) |
| q6 | Is the daily rate always in EUR? | open | Sofia Haddad, by ? | Yes, EUR (A3) |
| q7 | Should Confirm recheck capacity and budget? | open | Claire Dubois, by ? | No recheck on confirm or reject (A6) |
| q8 | Was a standard SAP resource-management app evaluated before a custom app? | open | Claire Dubois, by ? | Custom CAP app, as fixed by the brief (A2) |
| q9 | Over which period should the employee value help show the allocation already planned (`peakAllocation`, added after review for brief problem item 1)? | open | Claire Dubois, by ? | Peak per-day total over all dates of the employee's stored non-rejected assignments (A9) |
| q10 | Is a chronological list with status colours enough for the "planning board" (CR-001), or are graphical Gantt bars required? | open | Claire Dubois, by ? | Sorted list with status colours, no bars (A10) |
| q11 | Does the timeline fall under the "reporting" exclusion of the baseline Scope? | open | Claire Dubois, by ? | No: a read-only planning screen (A11) |
| q12 | Estimate for CR-001 | open | presenter / tech lead, by ? | none: no day estimate is given in the CR |

Notes from the review of 2026-12-03:
- q1: a decision for the 110 % exception also changes E2/AC-3 (allocation above 100) and adds a duration rule (under two weeks).
- q4 stays open: a reviewer proposed to close it as decided by Claire Dubois, but the workshop notes only say Rejected means "not going to happen"; they do not say Rejected is final. Only Claire Dubois can close it.
