---
name: cap-mock-external
description: How this project simulates SAP SuccessFactors and S/4HANA in SAP CAP - external service models, in-process mocks with CSV data, consuming them from StaffingService, and testing with cds.test --with-mocks. Use whenever you create, consume or test SFEmployeeService or S4BudgetService.
---

# Mocking SuccessFactors and S/4HANA in CAP

The real systems are replaced by **CAP external services that CAP mocks in-process**.
Business code talks to them through the service API only, so swapping the mock for the
real destination later is a configuration change (`cds.requires.<srv>.credentials`), not a code change.

Verified on this machine with `@sap/cds` 10 (`cds watch` and `cds.test`).

## 1. Model the external service — `srv/external/SFEmployeeService.cds`

```cds
@cds.external
service SFEmployeeService {
  entity Employees {
    key userId         : String(20);
        firstName      : String(80);
        lastName       : String(80);
        email          : String(120);
        jobTitle       : String(80);
        department     : String(80);
        location       : String(40);
        skills         : String(255);   // comma-separated, keep it simple
        fte            : Decimal(3,2);  // 1.00 = full time, 0.80 = 4/5
        employmentStatus : String(12);  // active | onLeave | terminated
  }
}
```
Same idea for `srv/external/S4BudgetService.cds` with `entity WBSBudgets { key wbsElement … }`.
(Field lists above are an example — the spec is the source of truth.)

## 2. Register it — `package.json`

```json
"cds": {
  "requires": {
    "SFEmployeeService": { "kind": "odata", "model": "srv/external/SFEmployeeService" },
    "S4BudgetService":   { "kind": "odata", "model": "srv/external/S4BudgetService" }
  }
}
```
No credentials → in dev CAP mocks the service ("mocking SFEmployeeService" in the log).

## 3. Mock data — `db/data/<Service>-<Entity>.csv`

`db/data/SFEmployeeService-Employees.csv`, `db/data/S4BudgetService-WBSBudgets.csv`.
`;` separator, header = element names. Put the spec's edge cases in the data
(employee on leave, 80 % FTE, WBS nearly out of budget).

## 4. Consume it — `srv/staffing-service.cds` / `.js`

```cds
using { SFEmployeeService as sf } from './external/SFEmployeeService';
service StaffingService @(path: '/odata/v4/staffing') {
  @readonly entity Employees as projection on sf.Employees;
}
```
```js
const cds = require('@sap/cds')
module.exports = class StaffingService extends cds.ApplicationService { async init() {
  const sf = await cds.connect.to('SFEmployeeService')
  const s4 = await cds.connect.to('S4BudgetService')
  this.on('READ', 'Employees', req => sf.run(req.query))      // delegate, never SELECT the mock tables
  this.on('READ', 'WBSBudgets', req => s4.run(req.query))
  // in validations: const emp = await sf.run(SELECT.one.from('SFEmployeeService.Employees').where({ userId }))
  return super.init()
}}
```
Rules:
- No associations from own entities *into* the external entities that require a JOIN
  (that breaks once the real remote system is used). Store the key (`employeeId`, `wbsElement`)
  and read the remote data via the service. For the Fiori value help, a `Common.ValueList`
  on the key pointing at the `Employees` / `WBSBudgets` projections is enough.
- Decimals arrive as strings over OData; use `Number()` in JS.

## 5. Run and test

- Dev: `npx cds watch` → mocks are on automatically.
- Tests: **must** pass `--with-mocks`, otherwise you get *No credentials configured for "SFEmployeeService"*:
  ```js
  const { GET, POST } = cds.test('serve', 'all', '--with-mocks', '--in-memory?').in(__dirname + '/..')
  ```

## Talking point for the demo
"Going live" = add `"[production]": { "credentials": { "destination": "SF_API" } }` to each
`cds.requires` entry and import the real EDMX with `cds import`. The handler code does not change.
