// PostToolUse(Edit|Write|MultiEdit): instant feedback after each file change.
//  *.cds          -> compile the whole model (cds compile srv app) so broken references show up at once
//  *.js           -> node --check (syntax)
//  *.json         -> JSON.parse
//  *.csv in db/data -> header present, same column count on every row
// On failure the agent gets the error back and fixes it before moving on.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { readInput, out, rel, ROOT, timeline } from './lib.mjs'

const input = await readInput()
const file = rel(input.tool_input?.file_path)
if (!file) process.exit(0)
timeline('edit', file, input)

const abs = path.join(ROOT, file)
const fail = (msg) => {
  timeline('VALIDATION FAILED', `${file}: ${msg.split('\n')[0]}`, input)
  out({ decision: 'block', reason: `[validate-on-edit] ${file} is invalid:\n${msg.slice(0, 2500)}\nFix it before continuing.` })
}

const run = (bin, args) => {
  try { execFileSync(bin, args, { cwd: ROOT, stdio: 'pipe', timeout: 60000, shell: process.platform === 'win32' }); return null }
  catch (e) { return (e.stderr?.toString() || '') + (e.stdout?.toString() || '') || e.message }
}

if (!fs.existsSync(abs)) process.exit(0)

if (file.endsWith('.cds')) {
  const cds = path.join(ROOT, 'node_modules', '@sap', 'cds-dk', 'bin', 'cds.js')
  if (!fs.existsSync(cds)) process.exit(0)
  const err = run('node', [cds, 'compile', abs, '--to', 'csn'])
  if (err) {
    // Agents build in parallel: a reference to a file/definition another agent has not written
    // yet is expected. Warn instead of blocking, so nobody "fixes" another agent's folder.
    if (/can't find|cannot find|not found|No artifact has been found|Unknown artifact|Missing/i.test(err)) {
      timeline('cds warning', `${file}: unresolved reference (parallel build?)`, input)
      out({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext:
        `[validate-on-edit] ${file} compiles except for unresolved references:\n${err.slice(0, 1200)}\n` +
        'If the missing artifact belongs to another agent\'s folder (see CLAUDE.md), do NOT create it - it is probably being written in parallel. Re-check at the end of your task.' } })
    }
    fail(err)
  }
} else if (/\.(c|m)?js$/.test(file) && fs.existsSync(abs)) {
  const err = run('node', ['--check', abs])
  if (err) fail(err)
} else if (file.endsWith('.json') && fs.existsSync(abs)) {
  try { JSON.parse(fs.readFileSync(abs, 'utf8')) } catch (e) { fail(e.message) }
} else if (/^db\/data\/.*\.csv$/.test(file) && fs.existsSync(abs)) {
  const rows = fs.readFileSync(abs, 'utf8').split(/\r?\n/).filter(Boolean)
  const sep = rows[0]?.includes(';') ? ';' : ','
  const cols = rows[0]?.split(sep).length
  const bad = rows.findIndex((r) => r.split(sep).length !== cols)
  if (bad > 0) fail(`row ${bad + 1} has ${rows[bad].split(sep).length} columns, header has ${cols} (separator "${sep}")`)
}
process.exit(0)
