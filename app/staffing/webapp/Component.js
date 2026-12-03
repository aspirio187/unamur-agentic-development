sap.ui.define([
    "sap/fe/core/AppComponent",
    "unamur/staffing/ext/fragment/Timeline" // loads the timeline formatters (global export)
], function (AppComponent) {
    "use strict";
    return AppComponent.extend("unamur.staffing.Component", {
        metadata: { manifest: "json" }
    });
});
