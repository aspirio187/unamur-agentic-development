export const meta = {
  name: 'staffing-change',
  description: 'Change request after sign-off: Spexso change-request ruling, spec delta, build by the impacted agents, tests, review',
  whenToUse: 'A new ask arrives after the spec is Ready for build (e.g. "Claire wants a staffing timeline"). Pass {"request": "<the ask, in the customer\'s words>"}.',
  phases: [
    { title: 'Rule', detail: 'spec-analyst: Spexso change-request - in scope, defect or CR? delta + impact' },
    { title: 'Build', detail: 'only the impacted agents, in parallel' },
    { title: 'Test', detail: 'test-engineer: new ACs + full regression' },
    { title: 'Review', detail: 'code-reviewer on the delta' },
  ],
}

const request = (args && args.request) || 'Claire Dubois (Head of Delivery): "It is a staffing app after all - I want to see a timeline of who is staffed when on each project, like a planning board."'

const RULING = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['in-scope', 'defect', 'change-request'] },
    crId: { type: 'string' },
    newReqs: { type: 'array', items: { type: 'string' } },
    newAcs: { type: 'array', items: { type: 'string' } },
    impacted: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          agent: { type: 'string', enum: ['fiori-ui-dev', 'cap-backend-dev', 'integration-mock-dev'] },
          task: { type: 'string' },
        },
        required: ['agent', 'task'],
      },
    },
    summary: { type: 'string' },
  },
  required: ['verdict', 'newReqs', 'newAcs', 'impacted', 'summary'],
}

// ── 1. Rule on the ask ────────────────────────────────────────────────────────
phase('Rule')
const ruling = await agent(
  `Non-interactive run. A new ask arrived AFTER the spec was signed off ("Status: Ready for build"):
${request}

1. Use the Spexso change-request skill: quote the baseline (docs/specs/staffing-spec.md, REQ-n / AC-n) to rule
   whether this is in scope, a defect or a change request. Write the ruling to docs/specs/CR-<nnn>-<slug>.md
   (delta against REQ-n/AC-n, impact per layer, no day estimates).
2. If it is a change request, the presenter has approved it for the demo: apply the delta to
   docs/specs/staffing-spec.md as a new revision (new REQ-n / AC-n, UI section, change history), keep
   "Status: Ready for build", and log the approval with Spexso log-decision.
3. Keep the delta buildable in ~5 minutes. Return which agents must build what (only the impacted ones).`,
  { agentType: 'spec-analyst', label: 'spec-analyst: change request', phase: 'Rule', schema: RULING },
)
if (!ruling) throw new Error('no ruling')
log(`${ruling.verdict}${ruling.crId ? ' ' + ruling.crId : ''}: ${ruling.newReqs.length} new REQ, ${ruling.newAcs.length} new AC -> ${ruling.impacted.map((i) => i.agent).join(', ') || 'nobody'}`)
if (ruling.verdict !== 'change-request' && !ruling.impacted.length) return { ruling }

// ── 2. Build: impacted agents + test cases, in parallel ──────────────────────
phase('Build')
const crRef = ruling.crId || 'the change request in docs/specs/'
await parallel([
  ...ruling.impacted.map((i) => () => agent(
    `Implement ${crRef} (spec revision in docs/specs/staffing-spec.md, new ${ruling.newReqs.join(', ')}). Your part: ${i.task}
Do not break existing behaviour. Stay in your folders. Tag new code with the new REQ ids.`,
    { agentType: i.agent, label: `${i.agent}: ${crRef}`, phase: 'Build' },
  )),
  () => agent(
    `Add the test cases for ${ruling.newAcs.join(', ')} (${crRef}) to docs/specs/test-cases.md and, where they are
testable through the OData API, to test/staffing.test.js. UI-only ACs: mark them "e2e" in test-cases.md. Do not run yet.`,
    { agentType: 'test-engineer', label: 'test-engineer: new cases', phase: 'Build' },
  ),
])

// ── 3. Regression ────────────────────────────────────────────────────────────
phase('Test')
const tests = await agent(
  'Run npm test (full regression). Fix test bugs yourself; report app bugs with AC id and owner. Answer with pass/fail counts and the bug list.',
  { agentType: 'test-engineer', label: 'regression', phase: 'Test' },
)

// ── 4. Review the delta ──────────────────────────────────────────────────────
phase('Review')
const review = await agent(
  `Review only the delta of ${crRef}: are the new REQ/AC implemented and traced, is anything else broken, did agents stay in their folders? Short, in French.`,
  { agentType: 'code-reviewer', label: 'code-reviewer: delta', phase: 'Review' },
)

return { ruling, tests, review }
