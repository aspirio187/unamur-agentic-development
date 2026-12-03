// Staffing service tests (REQ-1..REQ-9). One it() per test case of docs/specs/test-cases.md.
// Data: spec section "Mock data requirements" (= the seed CSVs of integration-mock-dev / cap-backend-dev).
const cds = require('@sap/cds')
// --with-mocks is REQUIRED: without it the SF / S4 external services have no credentials
const test = cds.test('serve', 'all', '--with-mocks', '--in-memory?').in(__dirname + '/..')
const { GET, POST, PATCH, DELETE, axios } = test

const B = '/odata/v4/staffing'
const ALICE = { username: 'alice', password: '' }
axios.defaults.auth = ALICE
axios.defaults.validateStatus = () => true // assert on status ourselves

const A1 = '11111111-1111-1111-1111-111111111111'
const A2 = '22222222-2222-2222-2222-222222222222'
const A3 = '33333333-3333-3333-3333-333333333333'
const A4 = '44444444-4444-4444-4444-444444444444'
const SEED = {
  'P-1001.01': [A1, A2],
  'P-1002.01': [A3],
  'P-1003.01': [],
  'P-1004.01': [],
  'P-1005.01': [],
  'P-1006.01': [A4]
}

const E1 = 'End date must be on or after the start date.'
const E2 = 'Allocation must be between 1 and 100 %.'
const E3 = 'Daily rate must be greater than 0.'
const E8 = 'Confirmed assignments cannot be changed. Reject the assignment instead.'
const E9 = 'Only assignments in status Draft can be confirmed.'
const E10 = 'Rejected assignments cannot be changed.'
const E11 = 'Only assignments in status Draft can be deleted.'

const base = (employeeId, over = {}) => ({
  employeeId, role: 'Developer', startDate: '2027-01-04', endDate: '2027-01-15',
  allocation: 50, dailyRate: 800, ...over
})

const pActive = wbs => `${B}/Projects(ID='${wbs}',IsActiveEntity=true)`
const pDraft = wbs => `${B}/Projects(ID='${wbs}',IsActiveEntity=false)`
const aDraft = id => `${B}/Assignments(ID=${id},IsActiveEntity=false)`
const aActive = id => `${B}/Assignments(ID=${id},IsActiveEntity=true)`

const discard = wbs => DELETE(pDraft(wbs))
const edit = async wbs => {
  await discard(wbs)
  const r = await POST(`${pActive(wbs)}/StaffingService.draftEdit`, { PreserveChanges: true })
  expect([200, 201]).toContain(r.status)
}
const addRow = async (wbs, row) => {
  const r = await POST(`${pDraft(wbs)}/assignments`, row)
  expect(r.status).toBe(201)
  return r.data.ID
}
const activate = wbs => POST(`${pDraft(wbs)}/StaffingService.draftActivate`, {})
// "alice saves ..." : draftEdit, add new rows, draftActivate
const saveNew = async (wbs, rows) => {
  await edit(wbs)
  for (const row of rows) await addRow(wbs, row)
  return activate(wbs)
}
const getProject = async wbs => {
  const r = await GET(`${pActive(wbs)}?$expand=assignments`)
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
const expectNothingStored = async wbs => {
  const p = await getProject(wbs)
  expect(p.assignments.map(a => a.ID).sort()).toEqual([...SEED[wbs]].sort())
}
const stored = async (wbs, employeeId) => {
  const p = await getProject(wbs)
  return p.assignments.find(a => a.employeeId === employeeId && !SEED[wbs].includes(a.ID))
}
const storedById = async (wbs, id) => (await getProject(wbs)).assignments.find(a => a.ID === id)

beforeEach(() => test.data.reset())

describe('Staffing', () => {
  it('AC-1: new assignment is saved with computed fields', async () => {
    const res = await saveNew('P-1001.01', [base('E003')])
    expect([200, 201]).toContain(res.status)
    const a = await stored('P-1001.01', 'E003')
    expect(a.status).toBe('Draft')
    expect(a.employeeName).toBe('Lucas Martin')
    expect(a.currency).toBe('EUR')
    expect(a.workingDays).toBe(10)
    expect(Number(a.plannedCost)).toBe(4000)
  })

  it('AC-2: end date before start date is refused (E1)', async () => {
    const res = await saveNew('P-1001.01', [base('E003', { startDate: '2027-01-15', endDate: '2027-01-04' })])
    expectRefused(res, E1)
    await discard('P-1001.01')
    await expectNothingStored('P-1001.01')
  })

  it('AC-3: allocation 0 and 120 are refused (E2)', async () => {
    for (const allocation of [0, 120]) {
      const res = await saveNew('P-1001.01', [base('E003', { allocation })])
      expectRefused(res, E2)
      await discard('P-1001.01')
      await expectNothingStored('P-1001.01')
    }
  })

  it('AC-4: daily rate 0 is refused (E3)', async () => {
    const res = await saveNew('P-1001.01', [base('E003', { dailyRate: 0 })])
    expectRefused(res, E3)
    await discard('P-1001.01')
    await expectNothingStored('P-1001.01')
  })

  it('AC-5: employee on leave or terminated is refused (E4)', async () => {
    let res = await saveNew('P-1002.01', [base('E005', { dailyRate: 700 })])
    expectRefused(res, 'Employee E005 is not active (OnLeave) and cannot be staffed.')
    res = await saveNew('P-1002.01', [base('E009', { dailyRate: 700 })])
    expectRefused(res, 'Employee E009 is not active (Terminated) and cannot be staffed.')
    await discard('P-1002.01')
    await expectNothingStored('P-1002.01')
  })

  it('AC-6: unknown employee is refused (E5)', async () => {
    const res = await saveNew('P-1001.01', [base('E999')])
    expectRefused(res, 'Employee E999 does not exist in SuccessFactors.')
    await discard('P-1001.01')
    await expectNothingStored('P-1001.01')
  })

  it('AC-7: 80 % FTE employee over capacity is refused (E6), also within one save', async () => {
    const row = { role: 'Functional Consultant', startDate: '2027-01-11', endDate: '2027-01-22', allocation: 40, dailyRate: 700 }
    let res = await saveNew('P-1003.01', [base('E004', row)])
    expectRefused(res, 'Allocation of E004 would reach 90 % on 2027-01-11, above the standard FTE of 80 %.')
    const two = { role: 'Functional Consultant', startDate: '2027-02-01', endDate: '2027-02-12', allocation: 50, dailyRate: 700 }
    res = await saveNew('P-1003.01', [base('E004', two), base('E004', two)])
    expectRefused(res, 'Allocation of E004 would reach 100 % on 2027-02-01, above the standard FTE of 80 %.')
    await discard('P-1003.01')
    await expectNothingStored('P-1003.01')
  })

  it('AC-8: allocation exactly at the standard FTE is allowed', async () => {
    const row = { role: 'Functional Consultant', startDate: '2027-01-11', endDate: '2027-01-22', allocation: 30, dailyRate: 700 }
    const res = await saveNew('P-1003.01', [base('E004', row)])
    expect([200, 201]).toContain(res.status)
    const a = await stored('P-1003.01', 'E004')
    expect(a.status).toBe('Draft')
  })

  it('AC-9: rejected assignments do not count for capacity', async () => {
    const row = { role: 'Architect', allocation: 100, dailyRate: 900 }
    const res = await saveNew('P-1002.01', [base('E002', row)])
    expect([200, 201]).toContain(res.status)
    const a = await stored('P-1002.01', 'E002')
    expect(a.status).toBe('Draft')
    expect(Number(a.plannedCost)).toBe(9000)
  })

  it('AC-10: weekends are not counted in working days', async () => {
    const row = { role: 'Data Engineer', startDate: '2027-01-08', endDate: '2027-01-11', allocation: 100, dailyRate: 500 }
    const res = await saveNew('P-1004.01', [base('E007', row)])
    expect([200, 201]).toContain(res.status)
    const a = await stored('P-1004.01', 'E007')
    expect(a.workingDays).toBe(2)
    expect(Number(a.plannedCost)).toBe(1000)
  })

  it('AC-11: budget check refuses above remaining, allows equal, counts rows together (E7)', async () => {
    const msg = 'Planned staffing cost 6000.00 EUR would exceed the remaining budget of 5000.00 EUR on WBS P-1005.01.'
    const pm = { role: 'Project Manager', startDate: '2027-02-01', endDate: '2027-02-12', allocation: 100, dailyRate: 600 }
    let res = await saveNew('P-1005.01', [base('E006', pm)])
    expectRefused(res, msg)

    res = await saveNew('P-1005.01', [base('E006', { ...pm, dailyRate: 500 })])
    expect([200, 201]).toContain(res.status)
    const a = await stored('P-1005.01', 'E006')
    expect(Number(a.plannedCost)).toBe(5000)

    await test.data.reset()
    const wk = { startDate: '2027-02-01', endDate: '2027-02-05', allocation: 100, dailyRate: 600 }
    res = await saveNew('P-1005.01', [
      base('E006', { ...wk, role: 'Project Manager' }),
      base('E011', { ...wk, role: 'Developer' })
    ])
    expectRefused(res, msg)
    await discard('P-1005.01')
    await expectNothingStored('P-1005.01')
  })

  it('AC-12: confirm moves Draft to Confirmed and records who and when', async () => {
    const res = await POST(`${aActive(A3)}/StaffingService.confirm`, {})
    expect([200, 201]).toContain(res.status)
    expect(res.data.status).toBe('Confirmed')
    const a = await storedById('P-1002.01', A3)
    expect(a.status).toBe('Confirmed')
    expect(a.confirmedBy).toBe('alice')
    expect(a.confirmedAt).toBeTruthy()
  })

  it('AC-13: a confirmed assignment cannot be changed, deleted or confirmed again', async () => {
    await edit('P-1001.01')
    const p = await PATCH(aDraft(A1), { allocation: 60 })
    expect(p.status).toBe(200)
    expectRefused(await activate('P-1001.01'), E8)

    await edit('P-1001.01')
    const d = await DELETE(aDraft(A1))
    expect([200, 204]).toContain(d.status)
    expectRefused(await activate('P-1001.01'), E11)

    await discard('P-1001.01')
    const c = await POST(`${aActive(A1)}/StaffingService.confirm`, {})
    expectRefused(c, E9)
    const a = await storedById('P-1001.01', A1)
    expect(a.status).toBe('Confirmed')
    expect(a.allocation).toBe(50)
  })

  it('AC-14: reject works from Confirmed; Rejected cannot be confirmed or rejected', async () => {
    const r = await POST(`${aActive(A1)}/StaffingService.reject`, {})
    expect([200, 201]).toContain(r.status)
    expect((await storedById('P-1001.01', A1)).status).toBe('Rejected')
    expectRefused(await POST(`${aActive(A2)}/StaffingService.confirm`, {}), E9)
    expectRefused(await POST(`${aActive(A2)}/StaffingService.reject`, {}), E10)
  })

  it('AC-15: project list figures and budget criticality', async () => {
    let r = await GET(pActive('P-1001.01'))
    expect(r.status).toBe(200)
    expect(Number(r.data.budget)).toBe(200000)
    expect(Number(r.data.actualCosts)).toBe(50000)
    expect(Number(r.data.remainingBudget)).toBe(150000)
    expect(Number(r.data.plannedCost)).toBe(4000)
    expect(r.data.currency).toBe('EUR')
    expect(r.data.budgetCriticality).toBe(3)

    r = await GET(pActive('P-1006.01'))
    expect(r.status).toBe(200)
    expect(Number(r.data.remainingBudget)).toBe(3000)
    expect(Number(r.data.plannedCost)).toBe(4000)
    expect(r.data.budgetCriticality).toBe(1)
  })

  it('AC-16: employee value help shows full name, skills and peak allocation', async () => {
    let r = await GET(`${B}/Employees('E001')`)
    expect(r.status).toBe(200)
    expect(r.data.fullName).toBe('Emma Lambert')
    expect(r.data.jobTitle).toBe('SAP Consultant')
    expect(r.data.skills).toBe('SAP FI, SAP CO, Fiori')
    expect(r.data.standardFTE).toBe(100)
    expect(r.data.employmentStatus).toBe('Active')
    expect(r.data.peakAllocation).toBe(50)

    r = await GET(`${B}/Employees('E002')`)
    expect(r.status).toBe(200)
    expect(r.data.peakAllocation).toBe(0)
  })

  it('AC-17: external entities are read only', async () => {
    const targets = [
      ['Employees', "Employees('E001')", { userId: 'E099', firstName: 'X', lastName: 'Y' }, { firstName: 'Changed' }],
      ['WBSBudgets', "WBSBudgets('P-1001.01')", { wbsElement: 'P-9999.01', projectName: 'X' }, { budget: 1 }]
    ]
    for (const [set, key, createBody, patchBody] of targets) {
      expect([403, 405]).toContain((await POST(`${B}/${set}`, createBody)).status)
      expect([403, 405]).toContain((await PATCH(`${B}/${key}`, patchBody)).status)
      expect([403, 405]).toContain((await DELETE(`${B}/${key}`)).status)
    }
    const e = await GET(`${B}/Employees('E001')`)
    expect(e.data.firstName).toBe('Emma')
    const w = await GET(`${B}/WBSBudgets('P-1001.01')`)
    expect(Number(w.data.budget)).toBe(200000)
    expect((await GET(`${B}/Employees('E099')`)).status).toBe(404)
  })

  it('AC-18: a rejected assignment cannot be changed or deleted in the project draft', async () => {
    await edit('P-1001.01')
    expect((await PATCH(aDraft(A2), { role: 'Lead Architect' })).status).toBe(200)
    expectRefused(await activate('P-1001.01'), E10)

    await edit('P-1001.01')
    const d = await DELETE(aDraft(A2))
    expect([200, 204]).toContain(d.status)
    expectRefused(await activate('P-1001.01'), E11)

    await discard('P-1001.01')
    const a = await storedById('P-1001.01', A2)
    expect(a.role).toBe('Architect')
    expect(a.status).toBe('Rejected')
  })

  it('AC-19: saving without changes keeps confirmed and rejected rows; confirm during edit is kept', async () => {
    const before = await getProject('P-1001.01')
    await edit('P-1001.01')
    expect([200, 201]).toContain((await activate('P-1001.01')).status)
    const after = await getProject('P-1001.01')
    for (const id of [A1, A2]) {
      const b = before.assignments.find(a => a.ID === id)
      const a = after.assignments.find(x => x.ID === id)
      for (const f of ['status', 'confirmedBy', 'confirmedAt', 'plannedCost']) {
        expect(f === 'plannedCost' ? Number(a[f]) : a[f]).toEqual(f === 'plannedCost' ? Number(b[f]) : b[f])
      }
    }

    await edit('P-1002.01')
    const c = await POST(`${aActive(A3)}/StaffingService.confirm`, {})
    expect([200, 201]).toContain(c.status)
    expect([200, 201]).toContain((await activate('P-1002.01')).status)
    const a3 = await storedById('P-1002.01', A3)
    expect(a3.status).toBe('Confirmed')
    expect(a3.confirmedBy).toBe('alice')
  })

  // --- REQ-11 Staffing timeline (CR-001) ---
  const timeline = async () => {
    const r = await GET(`${B}/Timeline?$orderby=employeeName,startDate`)
    expect(r.status).toBe(200)
    return r.data.value
  }

  it('AC-20: Timeline shows all stored assignments with their status', async () => {
    const rows = await timeline()
    expect(rows.map(r => r.employeeName)).toEqual(['Emma Lambert', 'Lea Michel', 'Louise Dupont', 'Noah Peeters'])
    expect(rows.map(r => r.ID)).toEqual([A1, A4, A3, A2])
    const a1 = rows[0]
    expect(a1).toMatchObject({
      employeeId: 'E001', projectId: 'P-1001.01', projectName: 'ERP Rollout Namur', role: 'SAP Consultant',
      startDate: '2027-01-04', endDate: '2027-01-15', status: 'Confirmed', statusCriticality: 3
    })
    expect(Number(a1.allocation)).toBe(50)
    expect(rows[3]).toMatchObject({ status: 'Rejected', statusCriticality: 1 })
    expect(rows[2]).toMatchObject({ status: 'Draft', statusCriticality: 0 })
  })

  it('AC-21: Timeline is read only and shows saved data, not drafts', async () => {
    const before = await timeline()
    const key = `${B}/Timeline(${A1})`
    const post = await POST(`${B}/Timeline`, { employeeId: 'E003', role: 'Developer' })
    const patch = await PATCH(key, { role: 'Changed' })
    const del = await DELETE(key)
    for (const r of [post, patch, del]) expect([403, 405]).toContain(r.status)
    expect(await timeline()).toEqual(before)
    expect((await getProject('P-1001.01')).assignments.find(a => a.ID === A1).role).toBe('SAP Consultant')

    await edit('P-1001.01')
    await addRow('P-1001.01', base('E003'))
    expect((await timeline()).length).toBe(4)
    expect([200, 201]).toContain((await activate('P-1001.01')).status)
    const after = await timeline()
    expect(after.length).toBe(5)
    expect(after.find(r => r.employeeId === 'E003')).toMatchObject({
      projectId: 'P-1001.01', status: 'Draft', statusCriticality: 0
    })
  })

  // --- negatives without an AC (spec: Validation rules, Security and data) ---
  it('Validation (no AC): a missing mandatory field refuses the save', async () => {
    const row = base('E003')
    delete row.role
    const res = await saveNew('P-1001.01', [row])
    expect(res.status).toBe(400)
    expect(JSON.stringify(res.data).toLowerCase()).toContain('role')
    await discard('P-1001.01')
    await expectNothingStored('P-1001.01')
  })

  it('Security (no AC): a user without the StaffingManager role is refused', async () => {
    const r = await GET(`${B}/Projects`, { auth: { username: 'nobody', password: '' } })
    expect([401, 403]).toContain(r.status)
  })
})
