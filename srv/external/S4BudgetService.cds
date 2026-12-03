/**
 * Simulated SAP S/4HANA project / WBS budget data (simplified).
 * Mocked in-process by CAP from db/data/S4BudgetService-WBSBudgets.csv.
 * Read only: the real system replaces the mock via cds.requires.S4BudgetService.credentials.
 */
@cds.external
@readonly
service S4BudgetService {
  entity WBSBudgets {
    key wbsElement  : String(24);
        projectName : String(100);
        budget      : Decimal(15,2);
        actualCosts : Decimal(15,2);   // already posted
        currency    : String(3);       // EUR
        costCenter  : String(10);
  }
}
