// PreToolUse(Bash|PowerShell): block commands that make no sense (or are dangerous) in this demo.
import { readInput, out, timeline } from './lib.mjs'

const input = await readInput()
const cmd = String(input.tool_input?.command || '')

const RULES = [
  [/\brm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\.\s*$|\.\.)/i, 'Recursive delete of the repo or home is blocked.'],
  [/Remove-Item\b.*-Recurse.*(\s\.\s*$|\s\\|\sC:\\)/i, 'Recursive delete of the repo or a drive is blocked.'],
  [/\bgit\s+push\b/i, 'No pushing during the demo: the presenter pushes manually.'],
  [/\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f)/i, 'Destructive git command blocked: it would wipe other agents\' work.'],
  [/\bcf\s+(push|deploy)|\bcds\s+deploy\s+--to\s+hana|\bmbt\s+build/i, 'Deployment is out of scope (see CLAUDE.md): local SQLite only.'],
  [/\b(npm\s+(i|install|add)|yarn\s+add|pnpm\s+add)\s+(-\S+\s+)*[a-z@]/i,'New npm dependencies are not allowed in the demo (CLAUDE.md rule 3). Use what is installed.'],
]

for (const [re, reason] of RULES) {
  if (re.test(cmd)) {
    timeline('BLOCKED bash', `${cmd} -> ${reason}`, input)
    out({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `[guard-bash] ${reason}`,
      },
    })
  }
}
process.exit(0)
