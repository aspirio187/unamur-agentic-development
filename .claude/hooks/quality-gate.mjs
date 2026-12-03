// Stop: before the main session may finish, the test suite must be green.
// Only runs when tests exist and source files changed since the last green run,
// and never twice in a row (stop_hook_active) so it can't loop forever.
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { readInput, out, ROOT, LOG_DIR, timeline } from './lib.mjs'

const input = await readInput()
if (input.stop_hook_active || process.env.DEMO_SKIP_QUALITY_GATE === '1') process.exit(0)

const testDir = path.join(ROOT, 'test')
const hasTests = fs.existsSync(testDir) && fs.readdirSync(testDir).some((f) => f.endsWith('.test.js'))
if (!hasTests || !fs.existsSync(path.join(ROOT, 'node_modules'))) process.exit(0)

// newest mtime across source folders
const newest = (dir) => {
  if (!fs.existsSync(dir)) return 0
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((m, d) => {
    const p = path.join(dir, d.name)
    if (d.name === 'node_modules' || d.name.startsWith('.')) return m
    return Math.max(m, d.isDirectory() ? newest(p) : fs.statSync(p).mtimeMs)
  }, 0)
}
const stamp = path.join(LOG_DIR, 'last-green.txt')
const lastGreen = fs.existsSync(stamp) ? Number(fs.readFileSync(stamp, 'utf8')) : 0
const changed = Math.max(...['db', 'srv', 'app', 'test'].map((d) => newest(path.join(ROOT, d))))
if (changed <= lastGreen) process.exit(0)

try {
  execSync('npx jest --silent', { cwd: ROOT, stdio: 'pipe', timeout: 110000 })
  fs.mkdirSync(LOG_DIR, { recursive: true })
  fs.writeFileSync(stamp, String(Date.now()))
  timeline('QUALITY GATE', 'tests green', input)
  process.exit(0)
} catch (e) {
  const log = ((e.stdout?.toString() || '') + (e.stderr?.toString() || ''))
  const summary = log.split('\n').filter((l) => /✕|●|Tests:|FAIL/.test(l)).slice(0, 25).join('\n')
  timeline('QUALITY GATE', 'tests RED - stop blocked', input)
  out({
    decision: 'block',
    reason: `[quality-gate] npm test is red. Do not stop yet: fix the failures (delegate app bugs to the owning agent) and run npm test again.\n${summary || log.slice(-2000)}`,
  })
}
