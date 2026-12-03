using StaffingService as service from '../../srv/staffing-service';

// ---------------------------------------------------------------- Projects
annotate service.Projects with {
    ID               @title: 'WBS Element';
    name             @title: 'Project Name';
    budget           @title: 'Budget';
    actualCosts      @title: 'Actual Costs';
    remainingBudget  @title: 'Remaining Budget';
    plannedCost      @title: 'Planned Staffing Cost';
    currency         @title: 'Currency';
    costCenter       @title: 'Cost Center';
};

annotate service.Projects with {
    budget          @Measures.ISOCurrency: currency;
    actualCosts     @Measures.ISOCurrency: currency;
    remainingBudget @Measures.ISOCurrency: currency;
    plannedCost     @Measures.ISOCurrency: currency;
};

annotate service.Projects with @(
    UI.HeaderInfo            : {
        TypeName      : 'Project',
        TypeNamePlural: 'Projects',
        Title         : { Value: name },
        Description   : { Value: ID }
    },
    UI.SelectionFields       : [ID, name],
    UI.LineItem              : [
        { $Type: 'UI.DataField', Value: ID, Label: 'WBS Element', ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: name, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: budget, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: actualCosts, ![@UI.Importance]: #Medium },
        { $Type: 'UI.DataField', Value: remainingBudget, ![@UI.Importance]: #Medium },
        { $Type: 'UI.DataField', Value: plannedCost, Criticality: budgetCriticality, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: currency, ![@UI.Importance]: #Low }
    ],
    UI.DataPoint #Budget     : { Value: budget, Title: 'Budget' },
    UI.DataPoint #ActualCosts: { Value: actualCosts, Title: 'Actual Costs' },
    UI.DataPoint #Remaining  : { Value: remainingBudget, Title: 'Remaining Budget' },
    UI.DataPoint #PlannedCost: { Value: plannedCost, Title: 'Planned Staffing Cost', Criticality: budgetCriticality },
    UI.HeaderFacets          : [
        { $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#Budget' },
        { $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#ActualCosts' },
        { $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#Remaining' },
        { $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#PlannedCost' }
    ],
    UI.FieldGroup #General   : {
        $Type: 'UI.FieldGroupType',
        Data : [
            { $Type: 'UI.DataField', Value: costCenter },
            { $Type: 'UI.DataField', Value: currency }
        ]
    },
    UI.Facets                : [
        {
            $Type : 'UI.ReferenceFacet',
            ID    : 'General',
            Label : 'General',
            Target: '@UI.FieldGroup#General'
        },
        {
            $Type : 'UI.ReferenceFacet',
            ID    : 'Assignments',
            Label : 'Assignments',
            Target: 'assignments/@UI.LineItem'
        }
    ]
);

// ------------------------------------------------------------- Assignments
annotate service.Assignments with {
    employeeId   @title                  : 'Employee ID'
                 @Common.Text            : employeeName
                 @Common.TextArrangement : #TextLast
                 @Common.ValueList       : {
        $Type         : 'Common.ValueListType',
        CollectionPath: 'Employees',
        Parameters    : [
            { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: employeeId, ValueListProperty: 'userId' },
            { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'fullName' },
            { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'jobTitle' },
            { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'skills' },
            { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'standardFTE' },
            { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'peakAllocation' },
            { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'employmentStatus' }
        ]
    };
    employeeName @title: 'Employee';
    role         @title: 'Role';
    startDate    @title: 'Start Date';
    endDate      @title: 'End Date';
    allocation   @title: 'Allocation (%)';
    dailyRate    @title: 'Daily Rate';
    workingDays  @title: 'Working Days';
    plannedCost  @title: 'Planned Cost';
    status       @title: 'Status';
    confirmedBy  @title: 'Confirmed By';
    currency     @title: 'Currency';
};

annotate service.Assignments with {
    dailyRate   @Measures.ISOCurrency: currency;
    plannedCost @Measures.ISOCurrency: currency;
};

annotate service.Assignments with @(
    UI.HeaderInfo         : {
        TypeName      : 'Assignment',
        TypeNamePlural: 'Assignments',
        Title         : { Value: employeeName },
        Description   : { Value: role }
    },
    UI.LineItem           : [
        // employeeId shows "E001 (Emma Lambert)" via Common.Text: no separate employeeName column
        { $Type: 'UI.DataField', Value: employeeId, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: role, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: startDate, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: endDate, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: allocation, Label: 'Allocation (%)', ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: dailyRate, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: workingDays, ![@UI.Importance]: #High },
        { $Type: 'UI.DataField', Value: plannedCost, ![@UI.Importance]: #High },
        {
            $Type      : 'UI.DataField',
            Value      : status,
            ![@UI.Importance]: #High,
            // Draft 0 neutral, Confirmed 3 green, Rejected 1 red (no backend field in the contract)
            Criticality: {$edmJson: {$If: [
                {$Eq: [{$Path: 'status'}, 'Confirmed']}, 3,
                {$If: [{$Eq: [{$Path: 'status'}, 'Rejected']}, 1, 0]}
            ]}}
        },
        { $Type: 'UI.DataField', Value: confirmedBy, ![@UI.Importance]: #Medium },
        { $Type: 'UI.DataFieldForAction', Action: 'StaffingService.confirm', Label: 'Confirm', InvocationGrouping: #Isolated },
        { $Type: 'UI.DataFieldForAction', Action: 'StaffingService.reject', Label: 'Reject', InvocationGrouping: #Isolated }
    ],
    UI.FieldGroup #Details: {
        $Type: 'UI.FieldGroupType',
        Data : [
            { $Type: 'UI.DataField', Value: employeeId },
            { $Type: 'UI.DataField', Value: role },
            { $Type: 'UI.DataField', Value: startDate },
            { $Type: 'UI.DataField', Value: endDate },
            { $Type: 'UI.DataField', Value: allocation, Label: 'Allocation (%)' },
            { $Type: 'UI.DataField', Value: dailyRate }
        ]
    },
    UI.Facets             : [{
        $Type : 'UI.ReferenceFacet',
        ID    : 'Details',
        Label : 'Assignment',
        Target: '@UI.FieldGroup#Details'
    }]
);

// C: only Draft rows are editable (REQ-6): Draft -> Mandatory(7), Confirmed / Rejected -> ReadOnly(1)
annotate service.Assignments with {
    employeeId @Common.FieldControl: {$edmJson: {$If: [{$Eq: [{$Path: 'status'}, 'Draft']}, 7, 1]}};
    role @Common.FieldControl: {$edmJson: {$If: [{$Eq: [{$Path: 'status'}, 'Draft']}, 7, 1]}};
    startDate @Common.FieldControl: {$edmJson: {$If: [{$Eq: [{$Path: 'status'}, 'Draft']}, 7, 1]}};
    endDate @Common.FieldControl: {$edmJson: {$If: [{$Eq: [{$Path: 'status'}, 'Draft']}, 7, 1]}};
    allocation @Common.FieldControl: {$edmJson: {$If: [{$Eq: [{$Path: 'status'}, 'Draft']}, 7, 1]}};
    dailyRate @Common.FieldControl: {$edmJson: {$If: [{$Eq: [{$Path: 'status'}, 'Draft']}, 7, 1]}};
};

// B: refresh the row and the project header after confirm / reject
annotate service.Assignments actions {
    confirm @Common.SideEffects: {
        TargetProperties: ['status', 'confirmedBy', 'confirmedAt', 'plannedCost', 'workingDays'],
        TargetEntities  : [project]
    };
    reject  @Common.SideEffects: {
        TargetProperties: ['status', 'confirmedBy', 'confirmedAt', 'plannedCost', 'workingDays'],
        TargetEntities  : [project]
    };
};

// ---------------------------------------------------------------- Employees
annotate service.Employees with {
    userId           @title: 'Employee ID';
    fullName         @title: 'Name';
    jobTitle         @title: 'Job Title';
    skills           @title: 'Skills';
    standardFTE      @title: 'Standard FTE (%)';
    peakAllocation   @title: 'Peak allocation (%)';
    employmentStatus @title: 'Employment Status';
};

annotate service.Employees with @(
    UI.HeaderInfo     : {
        TypeName      : 'Employee',
        TypeNamePlural: 'Employees',
        Title         : { Value: fullName },
        Description   : { Value: userId }
    },
    UI.SelectionFields: [userId, firstName, lastName],
    UI.LineItem       : [
        { $Type: 'UI.DataField', Value: userId },
        { $Type: 'UI.DataField', Value: fullName },
        { $Type: 'UI.DataField', Value: jobTitle },
        { $Type: 'UI.DataField', Value: skills },
        { $Type: 'UI.DataField', Value: standardFTE },
        { $Type: 'UI.DataField', Value: peakAllocation, Label: 'Peak allocation (%)' },
        { $Type: 'UI.DataField', Value: employmentStatus }
    ]
);
