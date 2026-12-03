const cds = require('@sap/cds')

const SF = 'SFEmployeeService.Employees'
const S4 = 'S4BudgetService.WBSBudgets'
const EDITABLE = ['employeeId', 'role', 'startDate', 'endDate', 'allocation', 'dailyRate']
const MANDATORY = EDITABLE
const EMPLOYEE_VIRTUALS = ['fullName', 'peakAllocation']

// ---------- pure helpers ----------
const day = v => String(v).slice(0, 10)
const cents = v => Math.round(Number(v) * 100)
const money = c => (c / 100).toFixed(2)
const isEmpty = v => v === undefined || v === null || v === ''

// REQ-4: Mon-Fri, start and end inclusive, no holidays
function workingDays(start, end) {
  let n = 0
  for (let t = Date.parse(day(start)); t <= Date.parse(day(end)); t += 864e5) {
    const wd = new Date(t).getUTCDay()
    if (wd !== 0 && wd !== 6) n++
  }
  return n
}
// REQ-4: workingDays x dailyRate x allocation / 100, rounded half-up to 2 decimals (in cents)
const plannedCostCents = (wd, rate, alloc) => Math.round(wd * cents(rate) * Number(alloc) / 100)

const covers = (r, d) => day(r.startDate) <= d && d <= day(r.endDate)
const sumAt = (rows, d) => rows.reduce((s, r) => s + (covers(r, d) ? Number(r.allocation) : 0), 0)

// The per-day sum only rises on a start date, so only start dates need testing.
function candidateDays(rows, targets) {
  const days = new Set()
  for (const t of targets) {
    days.add(day(t.startDate))
    for (const r of rows) {
      if (day(r.startDate) > day(t.startDate) && day(r.startDate) <= day(t.endDate)) days.add(day(r.startDate))
    }
  }
  return [...days].sort()
}
// REQ-3 / REQ-8: same per-day sum
const peakOf = rows => rows.reduce((m, r) => Math.max(m, sumAt(rows, day(r.startDate))), 0)

const asList = result => (Array.isArray(result) ? result : result ? [result] : [])

module.exports = class StaffingService extends cds.ApplicationService {
  async init() {
    const { Assignments: A } = cds.entities('unamur.staffing')
    const sf = await cds.connect.to('SFEmployeeService') // REQ-9
    const s4 = await cds.connect.to('S4BudgetService')   // REQ-9

    // ---------- REQ-9: delegate reads to the external services (service API only) ----------
    // Re-targets the query at the external entity and drops the virtual elements of the projection.
    const toExternal = (req, entity, virtuals, searchCols) => {
      const s = req.query.SELECT
      const q = SELECT.from(entity)
      const out = q.SELECT
      const key = s.from?.ref?.[0]?.where // key lookup such as Employees('E001')
      if (key) out.from = { ref: [{ id: entity, where: key }] }
      if (s.columns) {
        const has = n => s.columns.some(c => c.ref?.[0] === n)
        const cols = s.columns.filter(c => !virtuals.includes(c.ref?.[0]))
        if (!cols.includes('*')) {
          if (has('fullName')) for (const n of ['firstName', 'lastName']) if (!cols.some(c => c.ref?.[0] === n)) cols.push({ ref: [n] })
          if (has('peakAllocation') && !cols.some(c => c.ref?.[0] === 'userId')) cols.push({ ref: ['userId'] })
        }
        out.columns = cols.length ? cols : ['*']
      }
      let where = s.where
      const term = s.search?.find(x => x.val !== undefined)?.val
      if (term && searchCols) {
        const xpr = []
        for (const c of searchCols) {
          if (xpr.length) xpr.push('or')
          xpr.push({ func: 'contains', args: [{ func: 'tolower', args: [{ ref: [c] }] }, { val: String(term).toLowerCase() }] })
        }
        where = where ? [{ xpr: where }, 'and', { xpr }] : xpr
      }
      if (where) out.where = where
      for (const k of ['orderBy', 'limit', 'count', 'one']) if (s[k] !== undefined) out[k] = s[k]
      return q
    }
    this.on('READ', 'Employees', req =>
      sf.run(toExternal(req, SF, EMPLOYEE_VIRTUALS, ['userId', 'firstName', 'lastName']))) // REQ-9
    this.on('READ', 'WBSBudgets', req => s4.run(toExternal(req, S4, []))) // REQ-9

    // fieldControl: 3 = editable (status Draft), 1 = read-only (Confirmed / Rejected)
    this.after('READ', ['Assignments', 'Assignments.drafts'], result => {
      for (const a of asList(result)) if (a) a.fieldControl = !a.status || a.status === 'Draft' ? 3 : 1
    })

    // REQ-8: fullName and peakAllocation (stored, non-rejected assignments, all projects, all dates)
    this.after('READ', 'Employees', async result => {
      const list = asList(result).filter(e => e.userId)
      if (!list.length) return
      const stored = await SELECT.from(A).columns('employeeId', 'startDate', 'endDate', 'allocation')
        .where`employeeId in ${list.map(e => e.userId)} and status != 'Rejected'`
      for (const e of list) {
        if (e.firstName !== undefined) e.fullName = `${e.firstName} ${e.lastName}`
        e.peakAllocation = peakOf(stored.filter(r => r.employeeId === e.userId)) // REQ-8
      }
    })

    // ---------- REQ-7: project figures from S/4HANA + planned cost ----------
    // Active and draft instances (Projects.drafts) are both filled; a draft uses its own assignments.
    this.after('READ', ['Projects', 'Projects.drafts'], async (result, req) => {
      const list = asList(result).filter(p => p.ID)
      if (!list.length) return
      const ids = list.map(p => p.ID)
      const budgets = await s4.run(SELECT.from(S4).where({ wbsElement: { in: ids } }))
      const activeRows = await SELECT.from(A).columns('project_ID', 'plannedCost')
        .where`project_ID in ${ids} and status != 'Rejected'`
      const draftIds = list.filter(p => p.IsActiveEntity === false).map(p => p.ID)
      // draft rows may not carry a computed plannedCost yet: compute it from the draft's own fields
      const draftRows = !draftIds.length ? [] : (await SELECT.from(A.drafts)
        .columns('project_ID', 'startDate', 'endDate', 'allocation', 'dailyRate', 'status')
        .where`project_ID in ${draftIds}`)
        .filter(r => r.status !== 'Rejected' && r.startDate && r.endDate && r.allocation && r.dailyRate)
        .map(r => ({ project_ID: r.project_ID,
          plannedCost: money(plannedCostCents(workingDays(r.startDate, r.endDate), r.dailyRate, r.allocation)) }))
      for (const p of list) {
        const rows = p.IsActiveEntity === false ? draftRows : activeRows
        const plannedC = rows.filter(r => r.project_ID === p.ID).reduce((s, r) => s + cents(r.plannedCost || 0), 0)
        p.plannedCost = money(plannedC) // REQ-4 (project total), REQ-7
        const b = budgets.find(x => x.wbsElement === p.ID)
        if (!b) continue
        const remainingC = cents(b.budget) - cents(b.actualCosts)
        p.budget = money(cents(b.budget))
        p.actualCosts = money(cents(b.actualCosts))
        p.remainingBudget = money(remainingC)
        p.currency = b.currency
        p.costCenter = b.costCenter
        p.budgetCriticality = plannedC > remainingC ? 1 : 3 // REQ-7
      }
    })

    // ---------- REQ-6: no direct writes on active data, everything goes through the project draft ----------
    // The inner UPDATE fired by draftActivate carries the outer event name in req._.event.
    const viaActivation = req => req._?.event === 'draftActivate'
    const refuse = req => req.reject(405, 'Direct changes are not supported. Edit the project (draft) and save it.') // REQ-6 / REQ-3 / REQ-5
    this.before(['CREATE', 'UPDATE', 'DELETE'], 'Assignments', req => {
      if (req.target?.isDraft || viaActivation(req)) return // draft rows are validated on save
      return refuse(req)
    })
    this.before(['CREATE', 'UPDATE', 'DELETE'], 'Projects', req => {
      if (req.target?.isDraft || viaActivation(req)) return
      return refuse(req)
    })

    // ---------- save rules: one handler on draftActivate (deep UPDATE of the active project) ----------
    this.before('UPDATE', 'Projects', async req => {
      const incoming = req.data.assignments
      if (!Array.isArray(incoming)) return
      const last = req.params?.at(-1)
      const projectId = req.data.ID ?? last?.ID ?? last

      const stored = await SELECT.from(A).where({ project_ID: projectId })
      const storedById = new Map(stored.map(r => [r.ID, r]))

      // classify: new / changed / unchanged / deleted
      const differs = (n, o) => EDITABLE.some(f => {
        if (n[f] === undefined) return false
        if (f.endsWith('Date')) return day(n[f]) !== day(o[f])
        if (f === 'allocation' || f === 'dailyRate') return Number(n[f]) !== Number(o[f])
        return n[f] !== o[f]
      })
      const rows = incoming.map(data => {
        const old = storedById.get(data.ID)
        return { data, old, kind: !old ? 'new' : differs(data, old) ? 'changed' : 'unchanged' }
      })
      const incomingIds = new Set(incoming.map(r => r.ID))
      const deleted = stored.filter(r => !incomingIds.has(r.ID))

      // REQ-6: status always comes from the stored row, never from the draft
      for (const { data, old } of rows) {
        data.status = old ? old.status : 'Draft'
        data.confirmedBy = old ? old.confirmedBy : null
        data.confirmedAt = old ? old.confirmedAt : null
      }

      const touched = rows.filter(r => r.kind !== 'unchanged') // new or changed
      if (!touched.length && !deleted.length) return
      // missing mandatory fields: standard CAP @mandatory message
      if (touched.some(r => MANDATORY.some(f => isEmpty(r.data[f])))) return
      const target = (r, f) => `in/assignments(ID=${r.data.ID},IsActiveEntity=false)/${f}`
      const fail = (msg, tgt) => req.error(400, msg, tgt)

      // order 1: REQ-1 field rules
      for (const r of touched) {
        const d = r.data
        if (day(d.endDate) < day(d.startDate)) return fail('End date must be on or after the start date.', target(r, 'endDate')) // REQ-1 E1
        const a = Number(d.allocation)
        if (!Number.isInteger(a) || a < 1 || a > 100) return fail('Allocation must be between 1 and 100 %.', target(r, 'allocation')) // REQ-1 E2
        if (!(Number(d.dailyRate) > 0)) return fail('Daily rate must be greater than 0.', target(r, 'dailyRate')) // REQ-1 E3
      }

      // order 2: REQ-6 frozen rows
      for (const r of touched.filter(r => r.kind === 'changed')) {
        if (r.old.status === 'Confirmed') return fail('Confirmed assignments cannot be changed. Reject the assignment instead.') // REQ-6 E8
        if (r.old.status === 'Rejected') return fail('Rejected assignments cannot be changed.') // REQ-6 E10
      }
      for (const o of deleted) {
        if (o.status !== 'Draft') return fail('Only assignments in status Draft can be deleted.') // REQ-6 E11
      }

      // order 3: REQ-2 employee must exist and be Active (read via the SuccessFactors service)
      const employees = new Map()
      for (const r of touched) {
        const id = r.data.employeeId
        if (!employees.has(id)) employees.set(id, (await sf.run(SELECT.one.from(SF).where({ userId: id }))) || null)
        const e = employees.get(id)
        if (!e) return fail(`Employee ${id} does not exist in SuccessFactors.`, target(r, 'employeeId')) // REQ-2 E5
        if (e.employmentStatus !== 'Active') return fail(`Employee ${id} is not active (${e.employmentStatus}) and cannot be staffed.`, target(r, 'employeeId')) // REQ-2 E4
      }

      // REQ-4: computed values for new and changed rows; unchanged rows keep the stored ones
      for (const r of touched) {
        const d = r.data
        const e = employees.get(d.employeeId)
        d.employeeName = `${e.firstName} ${e.lastName}`
        d.currency = 'EUR'
        d.workingDays = workingDays(d.startDate, d.endDate) // REQ-4
        d.plannedCost = money(plannedCostCents(d.workingDays, d.dailyRate, d.allocation)) // REQ-4
      }
      for (const r of rows.filter(r => r.kind === 'unchanged')) {
        for (const f of ['employeeName', 'currency', 'workingDays', 'plannedCost']) r.data[f] = r.old[f]
      }
      if (!touched.length) return

      // resulting set = unchanged + new + changed (deleted rows excluded); rejected rows do not count
      const live = rows.map(r => r.data).filter(r => r.status !== 'Rejected')

      // order 4: REQ-3 per-day allocation must stay within the standard FTE
      const empIds = [...new Set(touched.map(r => r.data.employeeId))]
      const others = await SELECT.from(A)
        .where`employeeId in ${empIds} and project_ID != ${projectId} and status != 'Rejected'`
      for (const id of empIds) {
        const mine = touched.filter(r => r.data.employeeId === id).map(r => r.data)
        const all = [...live.filter(r => r.employeeId === id), ...others.filter(r => r.employeeId === id)]
        const fte = Number(employees.get(id).standardFTE)
        for (const d of candidateDays(all, mine)) {
          const total = sumAt(all, d)
          if (total > fte) {
            const hit = touched.find(r => r.data.employeeId === id && covers(r.data, d))
            return fail(`Allocation of ${id} would reach ${total} % on ${d}, above the standard FTE of ${fte} %.`, target(hit, 'allocation')) // REQ-3 E6
          }
        }
      }

      // order 5: REQ-5 planned cost within remaining budget
      const wbs = await s4.run(SELECT.one.from(S4).where({ wbsElement: projectId }))
      if (wbs) {
        const plannedTotal = live.reduce((s, r) => s + cents(r.plannedCost), 0)
        const remaining = cents(wbs.budget) - cents(wbs.actualCosts)
        if (plannedTotal > remaining) {
          return fail(`Planned staffing cost ${money(plannedTotal)} EUR would exceed the remaining budget of ${money(remaining)} EUR on WBS ${projectId}.`, target(touched[0], 'dailyRate')) // REQ-5 E7
        }
      }
    })

    // ---------- REQ-6: lifecycle actions (update the db entity directly, bypassing the project draft) ----------
    const keyOf = req => { const k = req.params.at(-1); return k?.ID ?? k }
    const reload = async ID => ({ ...(await SELECT.one.from(A).where({ ID })), IsActiveEntity: true })

    this.on('confirm', 'Assignments', async req => {
      const ID = keyOf(req)
      const row = await SELECT.one.from(A).where({ ID })
      if (!row) return req.reject(404, `Assignment ${ID} not found.`)
      if (row.status !== 'Draft') return req.reject(400, 'Only assignments in status Draft can be confirmed.') // REQ-6 E9
      await UPDATE(A, ID).with({ status: 'Confirmed', confirmedBy: req.user.id, confirmedAt: new Date().toISOString() }) // REQ-6
      return reload(ID)
    })

    this.on('reject', 'Assignments', async req => {
      const ID = keyOf(req)
      const row = await SELECT.one.from(A).where({ ID })
      if (!row) return req.reject(404, `Assignment ${ID} not found.`)
      if (row.status === 'Rejected') return req.reject(400, 'Rejected assignments cannot be changed.') // REQ-6 E10
      await UPDATE(A, ID).with({ status: 'Rejected' }) // REQ-6
      return reload(ID)
    })

    return super.init()
  }
}
