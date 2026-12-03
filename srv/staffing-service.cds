using { unamur.staffing as db } from '../db/schema';
using { SFEmployeeService as sf } from './external/SFEmployeeService';
using { S4BudgetService as s4 } from './external/S4BudgetService';

@path: '/odata/v4/staffing'
@requires: 'StaffingManager'
service StaffingService {

  // REQ-7: S/4HANA figures + planned cost are virtual, filled in after('READ','Projects')
  @odata.draft.enabled
  @Capabilities.InsertRestrictions.Insertable : false
  @Capabilities.DeleteRestrictions.Deletable  : false
  @Capabilities.SortRestrictions.NonSortableProperties : [
    budget, actualCosts, remainingBudget, currency, costCenter, plannedCost, budgetCriticality ]
  @Capabilities.FilterRestrictions.NonFilterableProperties : [
    budget, actualCosts, remainingBudget, currency, costCenter, plannedCost, budgetCriticality ]
  entity Projects as projection on db.Projects {
    *,
    virtual budget            : Decimal(15,2),
    virtual actualCosts       : Decimal(15,2),
    virtual remainingBudget   : Decimal(15,2),
    virtual currency          : String(3),
    virtual costCenter        : String(10),
    virtual plannedCost       : Decimal(15,2),
    virtual budgetCriticality : Integer
  };
  annotate Projects with { ID @readonly; name @readonly };

  // REQ-6: lifecycle actions on active instances
  // fieldControl (virtual): 3 = editable when status = 'Draft', 1 = read-only otherwise
  entity Assignments as projection on db.Assignments {
    *,
    virtual fieldControl : Integer
  }
    actions {
      @Core.OperationAvailable : in.IsActiveEntity
      action confirm() returns Assignments;
      @Core.OperationAvailable : in.IsActiveEntity
      action reject()  returns Assignments;
    };

  // REQ-8, REQ-9: read-only, delegated to SuccessFactors
  @readonly
  @Capabilities.SortRestrictions.NonSortableProperties   : [ fullName, peakAllocation ]
  @Capabilities.FilterRestrictions.NonFilterableProperties : [ fullName, peakAllocation ]
  entity Employees as projection on sf.Employees {
    *,
    virtual fullName       : String(111),
    virtual peakAllocation : Integer
  };

  // REQ-9: read-only, delegated to S/4HANA
  @readonly
  entity WBSBudgets as projection on s4.WBSBudgets;

  // REQ-11 (CR-001): read-only staffing timeline over all stored assignments (AC-20, AC-21)
  // status colour: 3 = Confirmed (green), 1 = Rejected (red), 0 = otherwise (neutral)
  @readonly
  @cds.redirection.target: false
  entity Timeline as projection on db.Assignments {
    key ID,
    employeeId,
    employeeName,
    project.ID   as projectId,
    project.name as projectName,
    role,
    startDate,
    endDate,
    allocation,
    status,
    case status
      when 'Confirmed' then 3
      when 'Rejected'  then 1
      else 0
    end as statusCriticality : Integer
  };
}
