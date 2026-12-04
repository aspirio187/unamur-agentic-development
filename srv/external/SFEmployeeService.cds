/**
 * Simulated SAP SuccessFactors employee data (PerPerson / EmpJob, simplified).
 * Mocked in-process by CAP from db/data/SFEmployeeService-Employees.csv.
 * Read only: the real system replaces the mock via cds.requires.SFEmployeeService.credentials.
 */
@cds.external
@readonly
service SFEmployeeService {
  entity Employees {
    key userId           : String(20);
        firstName        : String(50);
        lastName         : String(60);
        email            : String(100);
        jobTitle         : String(60);
        department       : String(60);
        location         : String(40);   // Namur | Brussels
        skills           : String(255);  // comma-separated list
        standardFTE      : Integer;      // percent, 1-100
        employmentStatus : String(12);   // Active | OnLeave | Terminated
  }
}
