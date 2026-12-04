// Binding types for the Timeline custom section (PlanningCalendar).
// FE templates custom fragments at design time, which drops formatter functions,
// so the conversions are done with binding *types* (kept as class names).
// The module is exported as a global namespace (bExport = true) so the fragment can
// reference "unamur.staffing.ext.fragment.Timeline.<Type>"; Component.js loads it.
sap.ui.define([
    "sap/ui/core/Element",
    "sap/ui/model/SimpleType",
    "sap/ui/model/CompositeType"
], function (Element, SimpleType, CompositeType) {
    "use strict";

    // OData V4 Edm.Date string (yyyy-MM-dd) -> local Date (end of day when bEnd)
    function toDate(sValue, bEnd) {
        if (!sValue) {
            return null;
        }
        var a = String(sValue).substring(0, 10).split("-");
        return new Date(+a[0], +a[1] - 1, +a[2], bEnd ? 23 : 0, bEnd ? 59 : 0, bEnd ? 59 : 0);
    }

    var oEarliest = null, iReset;

    // Moves the calendar to the earliest assignment start (not today's date)
    function showEarliest(dStart) {
        if (!dStart || (oEarliest && dStart >= oEarliest)) {
            return;
        }
        oEarliest = dStart;
        clearTimeout(iReset);
        iReset = setTimeout(function () { oEarliest = null; }, 1000); // next project starts fresh
        Element.registry.filter(function (e) {
            return e.isA("sap.m.PlanningCalendar") && e.data("staffingTimeline");
        }).forEach(function (oCal) {
            oCal.setStartDate(dStart);
        });
    }

    var StartDate = SimpleType.extend("unamur.staffing.ext.fragment.Timeline.StartDate", {
        formatValue: function (s) {
            var d = toDate(s, false);
            showEarliest(d);
            return d;
        },
        parseValue: function (d) { return d; },
        validateValue: function () { }
    });

    var EndDate = SimpleType.extend("unamur.staffing.ext.fragment.Timeline.EndDate", {
        formatValue: function (s) { return toDate(s, true); },
        parseValue: function (d) { return d; },
        validateValue: function () { }
    });

    // status -> CalendarDayType: Draft Type08, Confirmed Type06, Rejected Type03
    var Status = SimpleType.extend("unamur.staffing.ext.fragment.Timeline.Status", {
        formatValue: function (s) {
            return { Confirmed: "Type06", Rejected: "Type03" }[s] || "Type08";
        },
        parseValue: function (s) { return s; },
        validateValue: function () { }
    });

    // [role, allocation] -> "Role (50%)"
    var Title = CompositeType.extend("unamur.staffing.ext.fragment.Timeline.Title", {
        constructor: function () {
            CompositeType.apply(this, arguments);
            this.bUseRawValues = true;
        },
        formatValue: function (a) {
            var sRole = a[0] || "", iAlloc = a[1];
            return sRole + (iAlloc || iAlloc === 0 ? " (" + iAlloc + "%)" : "");
        },
        parseValue: function (s) { return [s]; },
        validateValue: function () { }
    });

    return { StartDate: StartDate, EndDate: EndDate, Status: Status, Title: Title };
}, /* bExport */ true);
