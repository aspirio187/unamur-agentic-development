// PreToolUse(Edit|Write|MultiEdit): enforce "spec first" and the input documents' integrity.
//  - no code in db/, srv/, app/ before docs/specs/staffing-spec.md says "Status: Ready for build"
//  - the customer's brief and workshop notes are read-only (they are the source of truth)
// Escape hatch for rehearsals: set DEMO_SKIP_SPEC_GATE=1
import { readInput, out, rel, isReady, specStatus, timeline } from './lib.mjs'

const input = await readInput()
const file = rel(input.tool_input?.file_path || input.tool_input?.notebook_path)

function deny(reason) {
  timeline('BLOCKED edit', `${file} -> ${reason}`, input)
  out({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `[spec-gate] ${reason}` } })
}

if (/^docs\/0\d-.*\.md$/.test(file)) {
  deny('docs/00-brief.md and docs/01-workshop-notes.md are customer input and read-only. Put your analysis in docs/specs/.')
}

if (process.env.DEMO_SKIP_SPEC_GATE !== '1' && /^(db|srv|app)\//.test(file) && !isReady()) {
  deny(`Spec status is "${specStatus()}". No code under db/, srv/ or app/ before docs/specs/staffing-spec.md contains "Status: Ready for build". Run the spec-analyst first and get the presenter's approval.`)
}

process.exit(0)
