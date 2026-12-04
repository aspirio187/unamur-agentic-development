using { cuid, managed } from '@sap/cds/common';

namespace unamur.staffing;

type AssignmentStatus : String(10) enum { Draft; Confirmed; Rejected };

/** One row per S/4HANA WBS element (seeded, not created in the app). */
entity Projects {
  key ID          : String(24);   // = S4BudgetService.WBSBudgets.wbsElement
      name        : String(100);
      assignments : Composition of many Assignments on assignments.project = $self;
}

entity Assignments : cuid, managed {
  project       : Association to Projects;

  employeeId    : String(20)    @mandatory;   // SuccessFactors userId
  employeeName  : String(111)   @readonly;    // filled on save
  role          : String(60)    @mandatory;
  startDate     : Date          @mandatory;
  endDate       : Date          @mandatory;
  allocation    : Integer       @mandatory;   // percent, 1-100 (REQ-1: exact message in handler)
  dailyRate     : Decimal(9,2)  @mandatory;

  currency      : String(3)     @readonly default 'EUR';
  workingDays   : Integer       @readonly;
  plannedCost   : Decimal(15,2) @readonly;

  // business status, unrelated to the Fiori draft; changed only by confirm() / reject()
  status        : AssignmentStatus @readonly default 'Draft';
  confirmedBy   : String(255)   @readonly;
  confirmedAt   : Timestamp     @readonly;
}
