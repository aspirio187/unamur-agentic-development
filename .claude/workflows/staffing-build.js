export const meta = {
  name: 'staffing-build',
  description: 'Phase 2 - parallel build (SF/S4 mocks, CAP backend, Fiori UI, test cases), test run, auto-fix loop, traceability review',
  whenToUse: 'After docs/specs/staffing-spec.md is "Status: Ready for build".',
  phases: [
    { title: 'Build', detail: '4 agents in parallel, each in its own folders' },
    { title: 'Test', detail: 'test-engineer runs npm test and triages failures' },
    { title: 'Fix', detail: 'owning agents fix app bugs (max 2 rounds)' },
    { title: 'Review', detail: 'code-reviewer: REQ -> code -> test matrix' },
  ],
}

const MAX_FIX_ROUNDS = 2

const REPORT = {
  type: 'object',
  properties: {
    files: { type: 'array', items: { type: 'string' } },
    implemented: { type: 'array', items: { type: 'string' }, description: 'REQ-n / AC-n covered' },
    problems: { type: 'array', items: { type: 'string' } },
  },
  required: ['files', 'implemented', 'problems'],
}

const TESTRUN = {
  type: 'object',
  properties: {
    passed: { type: 'number' },
    failed: { type: 'number' },
    appBugs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ac: { type: 'string' },
          owner: { type: 'string', enum: ['cap-backend-dev', 'integration-mock-dev', 'fiori-ui-dev'] },
          expected: { type: 'string' },
          actual: { type: 'string' },
          hint: { type: 'string' },
        },
        required: ['ac', 'owner', 'expected', 'actual'],
      },
    },
  },
  required: ['passed', 'failed', 'appBugs'],
}

const common = `Spec: docs/specs/staffing-spec.md (Ready for build). Other agents work IN PARALLEL in the other folders
(see the ownership table in CLAUDE.md): build against the contract in the spec, never write outside your folders,
and ignore unresolved references to artifacts another agent owns. Finish with the checks from your instructions.`

// ── 1. Build: everyone in parallel (barrier: tests need the whole app) ───────
phase('Build')
const builders = [
  { type: 'integration-mock-dev', task: 'Build the SuccessFactors and S/4HANA mocks (models + CSV data with all edge cases).' },
  { type: 'cap-backend-dev', task: 'Build db/schema.cds, own seed data, StaffingService (.cds + .js) with every business rule REQ-n.' },
  { type: 'fiori-ui-dev', task: 'Build the Fiori elements List Report / Object Page app in app/staffing with all annotations.' },
  { type: 'test-engineer', task: 'Write docs/specs/test-cases.md (Spexso test-script) and test/staffing.test.js. Do NOT run the tests yet - the app is being built in parallel.' },
]
const built = await parallel(builders.map((b) => () =>
  agent(`${b.task}\n${common}`, { agentType: b.type, label: b.type, phase: 'Build', schema: REPORT })
    .then((r) => r && { agent: b.type, ...r }),
))
built.forEach((b, i) => log(b ? `${b.agent}: ${b.files.length} file(s), ${b.problems.length} problem(s)` : `${builders[i].type}: FAILED`))

// ── 2. Test + fix loop ────────────────────────────────────────────────────────
const runTests = (round) => agent(
  `Run npm test. Fix failures that are test bugs yourself (only in test/**). For real app bugs, do NOT touch the app:
report each with its AC id, owner agent, expected vs actual and a hint (file/line if you can tell). Round ${round}.`,
  { agentType: 'test-engineer', label: `test run ${round}`, phase: 'Test', schema: TESTRUN },
)

phase('Test')
let run = await runTests(0)
const history = [run]
for (let round = 1; run && run.appBugs.length && round <= MAX_FIX_ROUNDS; round++) {
  phase('Fix')
  log(`Round ${round}: ${run.appBugs.length} app bug(s) -> ${[...new Set(run.appBugs.map((b) => b.owner))].join(', ')}`)
  const byOwner = {}
  run.appBugs.forEach((b) => (byOwner[b.owner] = byOwner[b.owner] || []).push(b))
  await parallel(Object.entries(byOwner).map(([owner, bugs]) => () =>
    agent(
      `The test suite found these bugs in your part of the app. Fix them in your own folders only, then run npm test
to confirm (other failures may belong to other agents - ignore them).\n${JSON.stringify(bugs, null, 2)}`,
      { agentType: owner, label: `fix ${round}: ${owner}`, phase: 'Fix' },
    ),
  ))
  phase('Test')
  run = await runTests(round)
  history.push(run)
}
if (run && run.appBugs.length) log(`Still ${run.appBugs.length} app bug(s) after ${MAX_FIX_ROUNDS} fix rounds - left for the presenter`)

// ── 3. Review ─────────────────────────────────────────────────────────────────
phase('Review')
const review = await agent(
  'Review the build against docs/specs/staffing-spec.md following your instructions. Answer in French.',
  { agentType: 'code-reviewer', label: 'code-reviewer', phase: 'Review' },
)

return {
  build: built.filter(Boolean).map(({ agent, files, problems }) => ({ agent, files: files.length, problems })),
  tests: history.map((h) => h && { passed: h.passed, failed: h.failed, appBugs: h.appBugs.length }),
  remainingBugs: run ? run.appBugs : 'test run failed',
  review,
}
