export const meta = {
  name: 'staffing-spec',
  description: 'Phase 1 - Spexso analysis: requirements + spec, 3-lens review panel, revision and readiness check',
  whenToUse: 'Start of the demo: turn docs/00-brief.md and docs/01-workshop-notes.md into a buildable spec. Pass {"autoApprove": true} to skip the human sign-off.',
  phases: [
    { title: 'Analyse', detail: 'spec-analyst: Spexso gather-requirements + new-spec' },
    { title: 'Review', detail: '3 independent reviewers: business, SAP/CAP, testability' },
    { title: 'Revise', detail: 'spec-analyst integrates findings + Spexso spec-readiness' },
  ],
}

const autoApprove = !!(args && args.autoApprove)

const DRAFT = {
  type: 'object',
  properties: {
    reqCount: { type: 'number' },
    acCount: { type: 'number' },
    files: { type: 'array', items: { type: 'string' } },
    openDecisions: { type: 'array', items: { type: 'string' } },
  },
  required: ['reqCount', 'acCount', 'files', 'openDecisions'],
}

const FINDINGS = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          section: { type: 'string' },
          severity: { type: 'string', enum: ['blocker', 'major', 'minor'] },
          problem: { type: 'string' },
          proposal: { type: 'string' },
        },
        required: ['section', 'severity', 'problem', 'proposal'],
      },
    },
  },
  required: ['findings'],
}

const FINAL = {
  type: 'object',
  properties: {
    status: { type: 'string' },
    reqCount: { type: 'number' },
    acCount: { type: 'number' },
    readinessVerdict: { type: 'string' },
    applied: { type: 'array', items: { type: 'string' } },
    rejected: { type: 'array', items: { type: 'string' } },
    openDecisions: { type: 'array', items: { type: 'string' } },
    assumptions: { type: 'array', items: { type: 'string' } },
  },
  required: ['status', 'reqCount', 'acCount', 'readinessVerdict', 'openDecisions', 'assumptions'],
}

// ── 1. Analyse ────────────────────────────────────────────────────────────────
phase('Analyse')
const draft = await agent(
  `Non-interactive run (you cannot ask questions). Sources: docs/00-brief.md and docs/01-workshop-notes.md.
1. Use the Spexso gather-requirements skill -> docs/specs/requirements.md (REQ-n with source, contradictions listed).
2. Use the Spexso new-spec skill -> docs/specs/staffing-spec.md with header "Status: Draft", following your agent
   instructions (data model, StaffingService API contract, REQ-n with Given/When/Then AC-n and exact error messages,
   UI, mock data edge cases, open questions).
3. Log every open point with Spexso log-decision in docs/specs/decision-log.md.
Return the counts, files written and the open decisions.`,
  { agentType: 'spec-analyst', label: 'spec-analyst: draft', phase: 'Analyse', schema: DRAFT },
)
if (!draft) throw new Error('spec-analyst did not return a draft')
log(`Draft: ${draft.reqCount} REQ, ${draft.acCount} AC, ${draft.openDecisions.length} open decision(s)`)

// ── 2. Review panel (barrier: the revision needs all findings together) ──────
phase('Review')
const LENSES = [
  { key: 'business', prompt: 'You are Claire, Head of Delivery (the customer). Does the spec solve the problem in docs/00-brief.md? Anything from the workshop missing, misread, or over-engineered for a first version?' },
  { key: 'sap-cap', prompt: 'You are a senior SAP CAP architect. Can this be built in ~15 minutes with CAP Node.js + Fiori elements and mocked external services (see .claude/skills/cap-mock-external/SKILL.md)? Check the data model, draft handling, the external-service boundary (SF/S4 read-only, keys not joins) and that the contract names in CLAUDE.md are respected.' },
  { key: 'testability', prompt: 'You are a test manager. Is every AC-n concrete and testable through the OData API (exact inputs, exact expected message)? Are negative cases and boundary values (exactly 100% / FTE, budget exactly reached, end before start) covered? Does the mock data allow every AC to be tested?' },
]
const reviews = await parallel(LENSES.map((l) => () =>
  agent(
    `${l.prompt}
Review docs/specs/staffing-spec.md (and docs/specs/requirements.md). READ-ONLY: do not edit any file.
Return at most 6 findings, most important first. Severity blocker = cannot be built/tested as written.`,
    { label: `review: ${l.key}`, phase: 'Review', schema: FINDINGS },
  ).then((r) => r && { lens: l.key, findings: r.findings }),
))
const allFindings = reviews.filter(Boolean).flatMap((r) => r.findings.map((f) => ({ lens: r.lens, ...f })))
log(`Review panel: ${allFindings.length} finding(s), ${allFindings.filter((f) => f.severity === 'blocker').length} blocker(s)`)

// ── 3. Revise + readiness ─────────────────────────────────────────────────────
phase('Revise')
const final = await agent(
  `Non-interactive run. Three reviewers commented on docs/specs/staffing-spec.md:
${JSON.stringify(allFindings, null, 2)}

1. Apply every blocker and every major finding that is supported by the sources; reject the rest with a one-line reason.
   Never resolve a contradiction from the workshop silently: keep it as an open decision with a default ASSUMPTION.
2. Run the Spexso spec-readiness skill on the revised spec and fix what you can from the sources.
3. ${autoApprove
    ? 'autoApprove is ON: set the header to "Status: Ready for build" and log in docs/specs/decision-log.md that the spec was auto-approved for the demo.'
    : 'Leave the header at "Status: Draft" - the presenter approves it.'}
Return status, counts, readiness verdict, applied/rejected findings, open decisions and assumptions.`,
  { agentType: 'spec-analyst', label: 'spec-analyst: revise + readiness', phase: 'Revise', schema: FINAL },
)

return { draft, reviewFindings: allFindings.length, final }
