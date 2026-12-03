export const meta = {
  name: 'staffing-verify',
  description: 'Phase 3 - adversarial API tests + independent review in parallel, then a browser e2e run with Playwright',
  whenToUse: 'After staffing-build, before showing the app live.',
  phases: [
    { title: 'Attack', detail: 'adversarial API tests + independent review, in parallel' },
    { title: 'E2E', detail: 'e2e-tester drives the Fiori app with Playwright' },
  ],
}

const ATTACK = {
  type: 'object',
  properties: {
    tried: { type: 'number' },
    broken: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          scenario: { type: 'string' },
          req: { type: 'string' },
          expected: { type: 'string' },
          actual: { type: 'string' },
        },
        required: ['scenario', 'expected', 'actual'],
      },
    },
  },
  required: ['tried', 'broken'],
}

phase('Attack')
const [attack, review] = await parallel([
  () => agent(
    `Try to BREAK the business rules of docs/specs/staffing-spec.md through the OData API.
Write test/adversarial.test.js (cds.test with --with-mocks) with 6-10 nasty cases the existing suite does not cover:
boundary values (exactly 100% / exactly the FTE, budget reached to the cent), overlapping periods touching on one day,
end date before start date, terminated / on-leave employee, editing a Confirmed assignment, bypassing the draft by
PATCHing the active entity, unknown employeeId or WBS. Name each test "ATTACK: ...". Run them and report what broke.
Do not change app code.`,
    { agentType: 'test-engineer', label: 'adversary', phase: 'Attack', schema: ATTACK },
  ),
  () => agent(
    'Independent review of the current code against the spec, following your instructions. Answer in French.',
    { agentType: 'code-reviewer', label: 'code-reviewer', phase: 'Attack' },
  ),
])
if (attack) log(`Adversary: ${attack.broken.length} of ${attack.tried} attack(s) broke a rule`)

phase('E2E')
const e2e = await agent(
  'Run the full staffing manager journey from your instructions on the running app (start it if needed, and stop it at the end only if you started it). Answer in French.',
  { agentType: 'e2e-tester', label: 'e2e-tester (Playwright)', phase: 'E2E' },
)

return { attack, review, e2e }
