using StaffingService as service from '../../srv/staffing-service';

// REQ-11 (CR-001): read-only staffing timeline, list report only
annotate service.Timeline with {
    employeeName @title: 'Employee';
    employeeId   @title: 'Employee ID';
    projectId    @title: 'WBS Element';
    projectName  @title: 'Project';
    role         @title: 'Role';
    startDate    @title: 'Start Date';
    endDate      @title: 'End Date';
    allocation   @title: 'Allocation (%)';
    status       @title: 'Status';
};

annotate service.Timeline with @(
    UI.HeaderInfo           : {
        TypeName      : 'Assignment',
        TypeNamePlural: 'Staffing timeline'
    },
    UI.SelectionFields      : [employeeId, projectId, status, startDate, endDate],
    UI.PresentationVariant  : {
        SortOrder     : [
            { Property: employeeName, Descending: false },
            { Property: startDate, Descending: false }
        ],
        Visualizations: ['@UI.LineItem']
    },
    UI.LineItem             : [
        { Value: employeeName, Label: 'Employee', ![@HTML5.CssDefaults]: {width: '10rem'}, ![@UI.Importance]: #High },
        { Value: employeeId, ![@HTML5.CssDefaults]: {width: '5.5rem'}, ![@UI.Importance]: #High },
        { Value: projectId, Label: 'WBS Element', ![@HTML5.CssDefaults]: {width: '7.5rem'}, ![@UI.Importance]: #High },
        { Value: projectName, Label: 'Project', ![@HTML5.CssDefaults]: {width: '11rem'}, ![@UI.Importance]: #High },
        { Value: role, ![@HTML5.CssDefaults]: {width: '11rem'}, ![@UI.Importance]: #High },
        { Value: startDate, ![@HTML5.CssDefaults]: {width: '7.5rem'}, ![@UI.Importance]: #High },
        { Value: endDate, ![@HTML5.CssDefaults]: {width: '7.5rem'}, ![@UI.Importance]: #High },
        { Value: allocation, Label: 'Allocation (%)', ![@HTML5.CssDefaults]: {width: '7rem'}, ![@UI.Importance]: #High },
        { Value: status, Criticality: statusCriticality, ![@HTML5.CssDefaults]: {width: '7.5rem'}, ![@UI.Importance]: #High }
    ]
);
