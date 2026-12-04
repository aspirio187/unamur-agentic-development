// SessionStart: give Claude (and the audience) the project state in one glance.
// stdout of a SessionStart hook is added to Claude's context.
import fs from 'node:fs'
import path from 'node:path'
import { readInput, ROOT, specStatus, timeline } from './lib.mjs'

const input = await readInput()
const exists = (p) => fs.existsSync(path.join(ROOT, p))
const count = (file, re) => exists(file) ? new Set(fs.readFileSync(path.join(ROOT, file), 'utf8').match(re) || []).size : 0

const status = specStatus()
const reqs = count('docs/specs/staffing-spec.md', /REQ-\d+/g)
const acs = count('docs/specs/staffing-spec.md', /AC-\d+/g)
const tests = exists('test') ? fs.readdirSync(path.join(ROOT, 'test')).filter((f) => f.endsWith('.test.js')).length : 0

let next
if (status === 'missing') next = 'Phase 1 - analysis: run the `staffing-spec` workflow (spec-analyst + analysis skills).'
else if (!/ready for build/i.test(status)) next = 'Phase 1 - waiting for the presenter to approve the spec, then set "Status: Ready for build".'
else if (!exists('srv/staffing-service.cds')) next = 'Phase 2 - build: run the `staffing-build` workflow.'
else next = 'Phase 3 - verify: run `staffing-verify` or the e2e-tester agent.'

if (!exists('node_modules')) {
  console.log(`## WARNING - node_modules missing in ${ROOT}
This session probably runs in a fresh git worktree. The validation hooks and the test gate are
silently DISABLED and npm test cannot run. Before anything else run: npm install
(or start the session in the main checkout, without a worktree).`)
}

console.log(`## Staffing demo - state
- Spec: ${status}${reqs ? ` (${reqs} REQ, ${acs} AC)` : ''}
- Backend: ${exists('srv/staffing-service.cds') ? 'present' : 'not built'} | Mocks: ${exists('srv/external') && fs.readdirSync(path.join(ROOT, 'srv/external')).length ? 'present' : 'not built'} | UI: ${exists('app/staffing') ? 'present' : 'not built'} | Test files: ${tests}
- Next: ${next}
- Live timeline of agents/hooks: .claude/logs/timeline.md`)

timeline('session start', `${input.source || 'startup'} - spec ${status}`, input)
