// Adversarial tests: try to BREAK the business rules of docs/specs/staffing-spec.md through the OData API.
// Data: seed CSVs in db/data (A1 Confirmed E001, A2 Rejected E002, A3 Draft E004 50% P-1002.01, A4 Confirmed E008).
const cds = require('@sap/cds')
// --with-mocks is REQUIRED: without it the SF / S4 external services have no credentials
const test = cds.test('serve', 'all', '--with-mocks', '--in-memory?').in(__dirname + '/..')
const { GET, POST, PATCH, DELETE, axios } = test

const B = '/odata/v4/staffing'
axios.defaults.auth = { username: 'alice', password: '' }
axios.defaults.validateStatus = () => true

const A1 = '11111111-1111-1111-1111-111111111111'
const A2 = '22222222-2222-2222-2222-222222222222'
const A3 = '33333333-3333-3333-3333-333333333333'
const SEED = {
  'P-1001.01': [A1, A2], 'P-1002.01': [A3], 'P-1003.01': [], 'P-1004.01': [], 'P-1005.01': [],
  'P-1006.01': ['44444444-4444-4444-4444-444444444444']
}

const E1 = 'End date must be on or after the start date.'
const E4 = (id, st) => `Employee ${id} is not active (${st}) and cannot be staffed.`
const E5 = id => `Employee ${id} does not exist in SuccessFactors.`
const E8 = 'Confirmed assignments cannot be changed. Reject the assignment instead.'
const E9 = 'Only assignments in status Draft can be confirmed.'

const base = (employeeId, over = {}) => ({
  employeeId, role: 'Developer', startDate: '2027-01-04', endDate: '2027-01-15', allocation: 50, dailyRate: 800, ...over
})
const pActive = w => `${B}/Projects(ID='${w}',IsActiveEntity=true)`
const pDraft = w => `${B}/Projects(ID='${w}',IsActiveEntity=false)`
const aDraft = id => `${B}/Assignments(ID=${id},IsActiveEntity=false)`
const aActive = id => `${B}/Assignments(ID=${id},IsActiveEntity=true)`

const discard = w => DELETE(pDraft(w))
const edit = async w => {
  await discard(w)
  const r = await POST(`${pActive(w)}/StaffingService.draftEdit`, { PreserveChanges: true })
  expect([200, 201]).toContain(r.status)
}
const addRow = async (w, row) => {
  const r = await POST(`${pDraft(w)}/assignments`, row)
  expect(r.status).toBe(201)
  return r.data.ID
}
const activate = w => POST(`${pDraft(w)}/StaffingService.draftActivate`, {})
const saveNew = async (w, rows) => {
  await edit(w)
  for (const r of rows) await addRow(w, r)
  return activate(w)
}
const getProject = async w => {
  const r = await GET(`${pActive(w)}?$expand=assignments`)
  expect(r.status).toBe(200)
  return r.data
}
const messages = res => {
  const e = (res.data && res.data.error) || {}
  return [e.message, ...(e.details || []).map(d => d.message)].filter(Boolean)
}
const expectRefused = (res, msg) => {
  expect(res.status).toBe(400)
  expect(messages(res)).toContain(msg)
}
const expectNothingStored = async w => {
  const p = await getProject(w)
  expect(p.assignments.map(a => a.ID).sort()).toEqual([...SEED[w]].sort())
}
const newRow = async (w, emp) =>
  (await getProject(w)).assignments.find(a => a.employeeId === emp && !SEED[w].includes(a.ID))
const storedA3 = async () => (await getProject('P-1002.01')).assignments.find(a => a.ID === A3)

beforeEach(() => test.data.reset())

describe('Adversarial', () => {
  it('ATTACK: 100 % FTE employee, 50 + 50 across two projects is allowed, one more percent is refused (E6)', async () => {
    expect([200, 201]).toContain((await saveNew('P-1003.01', [base('E003', { allocation: 50 })])).status)
    expect([200, 201]).toContain((await saveNew('P-1004.01', [base('E003', { allocation: 50 })])).status)
    const res = await saveNew('P-1002.01', [base('E003', { allocation: 1 })])
    expectRefused(res, 'Allocation of E003 would reach 101 % on 2027-01-04, above the standard FTE of 100 %.')
    await discard('P-1002.01')
    await expectNothingStored('P-1002.01')
  })

  it('ATTACK: periods touching on exactly one day collide, periods adjacent by one day do not', async () => {
    // A3: E004 (FTE 80) 50 % 2027-01-04..2027-01-15 on P-1002.01
    const touching = await saveNew('P-1003.01', [base('E004', { allocation: 40, startDate: '2027-01-15', endDate: '2027-01-22' })])
    expectRefused(touching, 'Allocation of E004 would reach 90 % on 2027-01-15, above the standard FTE of 80 %.')
    await discard('P-1003.01')
    await expectNothingStored('P-1003.01')
    const adjacent = await saveNew('P-1003.01', [base('E004', { allocation: 40, startDate: '2027-01-16', endDate: '2027-01-22' })])
    expect([200, 201]).toContain(adjacent.status)
    // ends exactly on the day A3 starts
    const before = await saveNew('P-1004.01', [base('E004', { allocation: 40, startDate: '2026-12-28', endDate: '2027-01-04' })])
    expectRefused(before, 'Allocation of E004 would reach 90 % on 2027-01-04, above the standard FTE of 80 %.')
  })

  it('ATTACK: editing a row must not count its old version (50 -> 80 on an 80 % FTE allowed, 81 refused)', async () => {
    await edit('P-1002.01')
    expect((await PATCH(aDraft(A3), { allocation: 80 })).status).toBe(200)
    expect([200, 201]).toContain((await activate('P-1002.01')).status)
    expect((await storedA3()).allocation).toBe(80)

    await edit('P-1002.01')
    expect((await PATCH(aDraft(A3), { allocation: 81 })).status).toBe(200)
    expectRefused(await activate('P-1002.01'), 'Allocation of E004 would reach 81 % on 2027-01-04, above the standard FTE of 80 %.')
  })

  it('ATTACK: budget reached to the cent (5000.10 refused) and half-up rounding of the cost', async () => {
    // P-1005.01 remaining 5000.00; 10 working days x 100 %
    const over = await saveNew('P-1005.01', [base('E006', { startDate: '2027-02-01', endDate: '2027-02-12', allocation: 100, dailyRate: 500.01 })])
    expectRefused(over, 'Planned staffing cost 5000.10 EUR would exceed the remaining budget of 5000.00 EUR on WBS P-1005.01.')
    await discard('P-1005.01')
    // 5 days x 100.10 x 33 % = 165.165 -> 165.17
    const ok = await saveNew('P-1005.01', [base('E006', { startDate: '2027-02-01', endDate: '2027-02-05', allocation: 33, dailyRate: 100.10 })])
    expect([200, 201]).toContain(ok.status)
    expect(Number((await newRow('P-1005.01', 'E006')).plannedCost)).toBe(165.17)
  })

  it('ATTACK: end one day before start refused, start = end is one day, weekend-only period costs nothing', async () => {
    expectRefused(await saveNew('P-1001.01', [base('E003', { startDate: '2027-01-05', endDate: '2027-01-04' })]), E1)
    await discard('P-1001.01')
    const one = await saveNew('P-1001.01', [base('E003', { startDate: '2027-01-05', endDate: '2027-01-05', allocation: 100 })])
    expect([200, 201]).toContain(one.status)
    const o = await newRow('P-1001.01', 'E003')
    expect(o.workingDays).toBe(1)
    expect(Number(o.plannedCost)).toBe(800)
    const we = await saveNew('P-1004.01', [base('E007', { startDate: '2027-01-09', endDate: '2027-01-10' })])
    expect([200, 201]).toContain(we.status)
    const w = await newRow('P-1004.01', 'E007')
    expect(w.workingDays).toBe(0)
    expect(Number(w.plannedCost)).toBe(0)
  })

  it('ATTACK: changing a Draft row to an on-leave / terminated / unknown / wrong-case employee is refused', async () => {
    for (const [emp, msg] of [['E005', E4('E005', 'OnLeave')], ['E009', E4('E009', 'Terminated')], ['E999', E5('E999')], ['e003', E5('e003')]]) {
      await edit('P-1002.01')
      expect((await PATCH(aDraft(A3), { employeeId: emp })).status).toBe(200)
      expectRefused(await activate('P-1002.01'), msg)
      await discard('P-1002.01')
    }
    await expectNothingStored('P-1002.01')
    expect((await storedA3()).employeeId).toBe('E004')
  })

  it('ATTACK: a Confirmed row cannot be changed via any editable field, status smuggling does not unfreeze it', async () => {
    for (const patch of [{ dailyRate: 1 }, { role: 'Hacker' }, { endDate: '2027-01-14' }, { employeeId: 'E003' }, { dailyRate: 2, status: 'Draft', confirmedBy: 'mallory' }]) {
      await edit('P-1001.01')
      const p = await PATCH(aDraft(A1), patch)
      if (p.status >= 400) continue // refusing the PATCH itself is also fine
      expectRefused(await activate('P-1001.01'), E8)
      await discard('P-1001.01')
    }
    const a1 = (await getProject('P-1001.01')).assignments.find(a => a.ID === A1)
    expect(a1.status).toBe('Confirmed')
    expect(a1.confirmedBy).toBe('alice')
    expect(Number(a1.dailyRate)).toBe(800)
    expect(a1.role).toBe('SAP Consultant')
  })

  it('ATTACK: a new row sent with status Confirmed / confirmedBy is stored as Draft with no confirmer', async () => {
    await edit('P-1003.01')
    const r = await POST(`${pDraft('P-1003.01')}/assignments`, base('E003', { status: 'Confirmed', confirmedBy: 'mallory', confirmedAt: '2026-01-01T00:00:00Z' }))
    if (r.status >= 400) return // refusing the readonly fields is acceptable
    expect([200, 201]).toContain((await activate('P-1003.01')).status)
    const a = await newRow('P-1003.01', 'E003')
    expect(a.status).toBe('Draft')
    expect(a.confirmedBy).toBeNull()
  })

  it('ATTACK: bypass the draft with direct POST / PATCH / DELETE on active Assignments - nothing may change', async () => {
    const patch = await PATCH(aActive(A3), { allocation: 100, dailyRate: 1 })
    const delDraftRow = await DELETE(aActive(A3))
    const delConfirmed = await DELETE(aActive(A1))
    const post = await POST(`${B}/Assignments`, { ID: '99999999-9999-9999-9999-999999999999', project_ID: 'P-1003.01', ...base('E004', { allocation: 100 }) })
    // spec: "Direct writes to active Assignments are not supported; CAP refuses them"
    expect(patch.status).toBeGreaterThanOrEqual(400)
    expect(post.status).toBeGreaterThanOrEqual(400)
    expect({ deleteDraftRow: delDraftRow.status >= 400, deleteConfirmed: delConfirmed.status >= 400 }).toEqual({ deleteDraftRow: true, deleteConfirmed: true })
    await expectNothingStored('P-1001.01')
    await expectNothingStored('P-1002.01')
    await expectNothingStored('P-1003.01')
  })

  it('ATTACK: bypass the save rules with a deep PATCH of the active project (E6 over-allocation, E8 Confirmed row)', async () => {
    // A3 (E004, FTE 80) 50 -> 100 and A1 (Confirmed) rate 800 -> 1, without any project draft
    const r3 = await PATCH(pActive('P-1002.01'), { assignments: [{ ID: A3, allocation: 100 }] })
    const r1 = await PATCH(pActive('P-1001.01'), { assignments: [{ ID: A1, allocation: 1, dailyRate: 1 }, { ID: A2 }] })
    const a3 = await storedA3()
    const a1 = (await getProject('P-1001.01')).assignments.find(a => a.ID === A1)
    expect({ a3Allocation: a3.allocation, a1Allocation: a1.allocation, a1Rate: Number(a1.dailyRate) })
      .toEqual({ a3Allocation: 50, a1Allocation: 50, a1Rate: 800 })
    expect(r3.status).toBeGreaterThanOrEqual(400)
    expect(r1.status).toBeGreaterThanOrEqual(400)
  })

  it('ATTACK: unknown WBS, unknown assignment, confirm on a draft copy, double confirm', async () => {
    const e404 = await POST(`${B}/Projects(ID='P-9999.99',IsActiveEntity=true)/StaffingService.draftEdit`, { PreserveChanges: true })
    expect(e404.status).toBe(404)
    expect((await POST(`${B}/Projects`, { ID: 'P-9999.99', name: 'Ghost' })).status).toBeGreaterThanOrEqual(400)
    const unknown = await POST(`${aActive('00000000-0000-0000-0000-000000000000')}/StaffingService.confirm`, {})
    expect(unknown.status).toBeGreaterThanOrEqual(400)
    await edit('P-1002.01')
    expect((await POST(`${aDraft(A3)}/StaffingService.confirm`, {})).status).toBeGreaterThanOrEqual(400)
    await discard('P-1002.01')
    expect((await storedA3()).status).toBe('Draft')
    expect((await POST(`${aActive(A3)}/StaffingService.confirm`, {})).status).toBeLessThan(300)
    expectRefused(await POST(`${aActive(A3)}/StaffingService.confirm`, {}), E9)
  })

  it('ATTACK: out-of-domain values (50.5 %, 3-decimal rate, empty employeeId, 30 Feb, negatives) never reach the store', async () => {
    const bads = [
      base('E003', { allocation: 50.5 }), base('E003', { dailyRate: 800.005 }), base('E003', { employeeId: '' }),
      base('E003', { startDate: '2027-02-30' }), base('E003', { allocation: -10 }), base('E003', { dailyRate: -5 })
    ]
    for (const row of bads) {
      await edit('P-1003.01')
      const r = await POST(`${pDraft('P-1003.01')}/assignments`, row)
      const res = r.status === 201 ? await activate('P-1003.01') : r
      if (res.status !== 400) console.warn('NOT REFUSED:', JSON.stringify(row), res.status)
      expect(res.status).toBe(400)
      await discard('P-1003.01')
    }
    await expectNothingStored('P-1003.01')
  })
})
