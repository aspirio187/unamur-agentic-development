# Workshop notes — Staffing kick-off (raw transcript, cleaned)

*Date: 2026-11-28 · Teams call · 45 min*
*Present: Claire Dubois (Head of Delivery, Mosa Consulting), Marc Lambert (HR / SuccessFactors key user),
Sofia Haddad (Finance controller, S/4HANA), Flexso (facilitator)*

---

**Claire:** The core is simple: a project, the people on it, from when to when, at what percentage.
I want my staffing managers to stop using the Excel.

**Marc:** The employee master is SuccessFactors. What you can use: user ID, first and last name,
e-mail, job title, department, location, and the skills we keep on the profile. There is also
a "standard FTE" — some people work 80 %. And an employment status: active, on leave, terminated.

**Claire:** Then someone on leave or terminated must not be staffable. Obviously.

**Marc:** For the 80 % people: their maximum is 80 %, not 100 %.

**Claire:** Agreed — total allocation over overlapping periods can't go above their FTE.

**Sofia:** Budgets are on WBS elements in S/4. Per WBS you get the project name, the budget,
the actual costs already posted, the currency — always EUR for now — and the cost center.
The tool should only read that. We never write back to S/4 from this app.

**Claire:** For the cost of an assignment: number of working days × daily rate × allocation.
Working days — just weekdays, ignore public holidays for now.

**Sofia:** And the sum of the planned cost of all non-rejected assignments must stay within
the remaining budget, so budget minus actuals.

**Claire:** Hmm. For short periods I'd sometimes accept 110 % on a person, if it's under two weeks.

**Marc:** HR will not accept that. Over-allocation is an HR policy issue.

*(no decision taken — to be confirmed by Claire and Marc)*

**Claire:** Statuses: Draft when you create it, then Confirmed by the staffing manager.
Rejected if it's not going to happen. Once confirmed you can't edit it anymore — only reject it.

**Sofia:** Daily rate — if empty, take a default per job title? We have a rate card…

**Claire:** Not for the first version. Daily rate is mandatory, typed in.

**Claire:** On the project list I want to see budget, actuals, remaining, and planned staffing cost.
Ideally in red when planned cost is over remaining — but we block that anyway, no?

**Sofia:** Yes, block it.

**Claire:** And on the employee side, nice to have: see the skills when I pick someone.

---

*Action items*
- Claire + Marc: decide on short over-allocation (110 %) — open.
- Flexso: write the functional spec and the test cases.
