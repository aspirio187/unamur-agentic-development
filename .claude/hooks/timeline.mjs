// Audit trail for the presentation: one line per meaningful event in .claude/logs/timeline.md
// Wired on PreToolUse(Agent|Task|Skill|mcp__.*), SubagentStop and Stop.
import { readInput, timeline } from './lib.mjs'

const input = await readInput()
const ev = input.hook_event_name
const t = input.tool_name || ''
const ti = input.tool_input || {}

// skip the desktop app's own plumbing (ccd_* tools, unnamed housekeeping subagents)
if (t.startsWith('mcp__ccd_') || (ev === 'SubagentStop' && !input.agent_type)) process.exit(0)

if (ev === 'SubagentStop') timeline('agent done', input.agent_type || input.agent_id || '', input)
else if (ev === 'Stop') timeline('turn done', '', input)
else if (t === 'Agent' || t === 'Task') timeline('spawn agent', `${ti.subagent_type || 'general'}: ${ti.description || ''}`, input)
else if (t === 'Skill') timeline('skill', `${ti.skill || ti.command || ''} ${ti.args || ''}`, input)
else if (t === 'Workflow') timeline('workflow', ti.name || ti.scriptPath || 'inline script', input)
else if (t.startsWith('mcp__')) {
  const [, server, tool] = t.split('__')
  timeline('mcp', `${server} -> ${tool}`, input)
}
process.exit(0)
