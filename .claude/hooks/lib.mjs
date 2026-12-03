// Shared helpers for the demo hooks. Plain Node, no dependencies, works on Windows and macOS.
import fs from 'node:fs'
import path from 'node:path'

export const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd()
export const LOG_DIR = path.join(ROOT, '.claude', 'logs')
export const SPEC_FILE = path.join(ROOT, 'docs', 'specs', 'staffing-spec.md')

export async function readInput() {
  let raw = ''
  for await (const chunk of process.stdin) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return {} }
}

/** Project-relative path with forward slashes ("srv/foo.js"). */
export function rel(p) {
  if (!p) return ''
  const abs = path.isAbsolute(p) ? p : path.join(ROOT, p)
  return path.relative(ROOT, abs).split(path.sep).join('/')
}

export function specStatus() {
  if (!fs.existsSync(SPEC_FILE)) return 'missing'
  const txt = fs.readFileSync(SPEC_FILE, 'utf8')
  const m = txt.match(/Status:\s*\**\s*([A-Za-z ]+)/i)
  return m ? m[1].trim() : 'unknown'
}

export function isReady() { return /ready for build/i.test(specStatus()) }

/** Who is acting: the subagent type when the call comes from a subagent, else "main". */
export function actor(input) {
  return input.agent_type || input.subagent_type || (input.agent_id ? `agent:${input.agent_id.slice(0, 6)}` : 'main')
}

export function timeline(event, detail, input = {}) {
  fs.mkdirSync(LOG_DIR, { recursive: true })
  const ts = new Date().toISOString().slice(11, 19)
  const line = `| ${ts} | ${actor(input)} | ${event} | ${String(detail).replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 160)} |\n`
  const file = path.join(LOG_DIR, 'timeline.md')
  if (!fs.existsSync(file)) fs.writeFileSync(file, '| time | actor | event | detail |\n|---|---|---|---|\n')
  fs.appendFileSync(file, line)
}

export function out(obj) { process.stdout.write(JSON.stringify(obj)); process.exit(0) }
