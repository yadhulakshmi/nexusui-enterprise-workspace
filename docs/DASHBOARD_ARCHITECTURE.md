# Phase 5A dashboard architecture

## Phase 10 operation boundary

`EnterpriseDataService` owns identity-scoped snapshots and storage. Its synchronous `execute(EnterpriseCommand)` facade calls `prepareEnterpriseOperation`, which accepts the command, current snapshot, seed and authenticated actor. Results distinguish unchanged, prepared and rejected operations. Rejections carry a typed code and keep existing user-facing validation messages. A prepared operation includes the validated candidate and its schema 3 payload. The service writes the payload before publishing the candidate. Failed writes and resets leave the current snapshot intact.

Existing schema 1 and 2 records still restore through the same readers. An unreadable or unsupported record stays in browser storage and the demo fallback is read-only. A reload rereads storage, and the existing administrator-confirmed reset remains an explicit recovery option. Library storage remains separate and preserves unreadable records. Cross-tab writes retain last-write-wins behavior.

Future HTTP integration can replace the service's snapshot loading and write implementation with HttpClient reads and commands. The current boundary runs inside the browser with direct typed calls. Dashboard and analytics selectors consume the shared committed snapshot. Recorded progress and the existing UTC capacity, allocation and reporting definitions are retained.

## Phase 9 analytics and reports

Analytics link from the dashboard and use the same repository and scope normalization. Analytics filters remain separate from saved dashboard views. [Analytics and reports](ANALYTICS_AND_REPORTS.md)

## Phase 8 people and capacity integration

The dashboard uses the shared proration and effective-capacity calculations for the existing seven-inclusive-day UTC snapshot. Availability overrides replace nominal daily hours on covered dates. Committed member, department and allocation changes update workforce summaries and filter options. Capacity details and planning history remain role-restricted. [People and resources](PEOPLE_RESOURCES_AND_TIMESHEETS.md)

## Phase 7 task integration

Task lifecycle, assignment and schedule changes come from the same workspace repository as project and milestone operations. Scope normalization and saved dashboard views still use live project options. Current projections exclude archived tasks and projects. Task deadlines, action items, and history link to task details, and the compact calendar links to the full scheduling calendar. Task assignments affect workload without changing allocation hours. [Task management and scheduling](TASK_MANAGEMENT_AND_SCHEDULING.md)

## Phase 6 repository integration

The workspace parent now provides one reactive enterprise repository for Overview and Projects. The original generator remains the source of deterministic demo records. Project changes are validated and committed to browser storage per demo identity, then emitted to Overview. See [Project management](PROJECT_MANAGEMENT.md) for the schema, permissions and lifecycle rules.

Overview excludes archived projects and their dependent tasks, allocations, milestones, risks and activity from current metrics. Project filters and saved views are revalidated against available records. Project events are scoped to the selected project cohort and history dates. Task-only filters omit project events and reporting permissions govern financial activity. Featured projects, delivery risks, milestones and activity link to protected project details.

## Synthetic seed and workspace scope

The lazy workspace parent provides `EnterpriseDataService`. Its read-only `data$` observable emits deeply frozen snapshots on identity changes and committed writes. The generator takes a UTC reference date and creates 32 projects, 240 tasks, 48 fictional members, 8 departments, 64 milestones, 120 activity events, and 80 allocations. Project IDs link work records and assignments. Member IDs designate owners, assignees, actors, and department leads. Seeded task dependencies point backward to existing tasks in the same project. Subsequent edits can link eligible tasks without cycles. Business members use reserved example email addresses and have no connection to demo login or roles.

Demo identities start from the same deterministic seed and retain separate browser-local mutations. The authenticated workspace context supplies the page welcome, workspace name, and role. Actual multi-user access would require server-side authentication and authorization.

## Dates, filters, and calculations

The injectable clock defaults to the current UTC day at first repository use. An untouched seed uses the current UTC day. Once stored, the original seed day keeps record dates stable across reloads while the reference day advances. Dates use ISO calendar days and event timestamps are UTC. Tests can pin the clock or call the deterministic generator directly.

An empty filter includes the entire portfolio. Project, department, lifecycle status, health, membership, and inclusive date overlap constrain the project cohort. Tasks, milestones, and allocations start from that cohort. Task priority limits tasks only. A member filter also limits task assignees, milestone owners, and workload members. Dates further constrain task windows, milestone targets, and allocation overlap. An inverted date range yields an empty selection. The global controls and saved views are described in [Phase 5D synchronized dashboard scope](#phase-5d-synchronized-dashboard-scope).

| Metric | Definition |
| --- | --- |
| Projects | Totals and status counts from the selected portfolio. Health counts are separate from lifecycle state. Average progress is an unweighted mean. Budget and actual cost are portfolio sums in fictional US dollars. |
| Tasks | Open means any status except completed. Overdue means open and due before the snapshot day. Completion rate divides completed by all selected tasks. |
| Milestones | Open targets from the snapshot date through 30 UTC days later, inclusive. |
| Workload | Allocate hours proportionally over inclusive overlapping calendar days. Compare with eligible active members' weekly capacity prorated to the same span. Default span is seven days starting on the snapshot day. Department workload groups people by their home department. |
| Delivery trend | Counts task completion dates in six consecutive seven-day buckets ending at the snapshot day or selected end date. |

Rates round to whole percentages and return zero when the denominator is zero. Capacity utilization can exceed 100% when allocations exceed capacity. Department summaries include selected project count, active count, budget, cost, allocated hours, and capacity.

## Chart boundary

The shared chart accepts a typed display model and translates it to application-controlled ECharts options. A dynamic import registers Line, Bar, Pie, Grid, Tooltip, Aria, and one Canvas renderer. Canvas keeps the plots in a single drawing surface per chart and works with ECharts decals. Charts wait for nonzero dimensions, run outside Angular, resize using ResizeObserver with a viewport fallback, and dispose on destroy. Theme updates read the existing CSS tokens after the ThemeService changes the document theme. Reduced motion disables chart animation. Data tables remain available if the engine fails or when a user prefers text.

Options use finite nonnegative values and rich-text tooltips. External executable options, HTML formatters, and trust bypasses are outside this contract. The ECharts 6.1.0 upgrade cleared the previously reported ECharts XSS advisory from the supplied production audit. The remaining Angular findings and deployment gate are tracked in the [README](../README.md).

## Phase 5B executive overview

The overview supplies authenticated demo context to the dashboard composition. A single repository snapshot supplies the executive selectors and the existing metrics engine. The composition uses distinct project, breakdown, sparkline, and department components. Section links preserve the shared shell and use its measured sticky header offset.

| Area | Calculation |
| --- | --- |
| KPIs | Active projects are projects with active status. Task completion divides completed by all tasks. Overdue counts open tasks due before the snapshot. At-risk counts that exact health state. Upcoming milestones are open targets from the snapshot date through the next 30 days. Budget utilization divides actual cost by allocation when allocation is positive. |
| Delivery | Select 7, 30, or 90 days, inclusive of the UTC snapshot date. Task completion buckets are daily, five-day, or fifteen-day intervals respectively. Completed projects and milestones use their completion dates within the same period. Axis ticks show interval end dates. Tooltips and tables retain full interval labels. |
| Sparkline | The KPI uses the Phase 5A six weekly task completion totals. The SVG is decorative and has a textual equivalent. |
| Portfolio and tasks | Status, schedule health, and priority are separate distributions. An upcoming task is open and due from the snapshot through the next 14 UTC days. |
| Finance | Fictional USD amounts are summed without rounding. Variance equals budget minus actual. Positive variance means remaining funds and negative variance means a portfolio overrun. Remaining budget is floored at zero. A project with actual cost greater than budget counts as over budget, including zero-budget projects. Utilization is unavailable at zero budget. Department comparisons share one visual scale. |
| Featured projects | Take up to four active or on-hold projects ordered by priority, target date, then stable ID. Resolve manager, team, and earliest open milestone through existing references. Cards expand to a read-only summary. |
| Departments | Aggregate project status, health, and costs by project department. Each task inherits its parent project's department. Workload retains the Phase 5A snapshot window and capacity calculation. |
| Risk review | Flag explicit at-risk or delayed health, any overdue open task, or an incomplete project whose target passed or falls within 14 days. Also flag budget overruns for roles with financial visibility. Each flag keeps its reason and leaves the source health classification intact. |

Administrators and Project Managers inherit visibility of financial sections and overrun details from the workspace Reports policy. Team Members retain the core project, task, health, and workload summaries. The sample dataset is shared, and frontend visibility does not provide authorization.

The overview reuses its three ECharts instances and their existing theme, disposal, resize, and motion behavior. Finance and status comparisons use lightweight CSS bars with exact textual values. The executive artwork is an original decorative SVG. Full analytics, synchronized filters, and real data integration remain later work.

## Phase 5C operational overview

The overview projects the same repository snapshot into an operational model alongside the executive model. Section components own their local controls. The operational model contains stable read-only views and pure date and filtering helpers that Phase 5D can reuse. There are no polling loops, new chart instances, or separate data sources.

| Area | Convention |
| --- | --- |
| Action center | Merge all reasons for the same typed record ID. Passed dates sort first, explicit project health or capacity flags second, and approaching work third. Within each band, sort by urgent, high, normal, low, then target day and stable ID. Capacity items have no priority and sort after prioritized items in their band. Tasks and active projects due in seven days qualify. High or urgent open milestones due in 14 days qualify. Explicit at-risk or delayed health applies to unfinished projects. |
| Team and departments | Count work by assigned active member, not by authenticated identity. Departments follow the member's home department. Overdue tasks are open and due before the snapshot. Upcoming tasks are open and due in the 14-day inclusive window starting on the snapshot. Counts describe assigned work, so they are separate from hours and from the executive department project-cohort totals. |
| Capacity | Reuses executive workload results for the seven UTC days starting on the snapshot. Allocation hours are prorated evenly over inclusive calendar days and added across overlapping records. Positive-overlap allocation records count once. Available capacity is the existing weekly estimate for eligible active project members. A known zero stays zero. Missing eligibility is unavailable and blocks a department utilization estimate if any capacity is missing. Utilization divides allocated hours by positive capacity. Over-capacity flags require allocated hours greater than known capacity. |
| Deadlines | Include open tasks, active project targets, and open milestones. Order by target date, priority, and stable ID. Upcoming 7/14/30-day windows start on the snapshot day and include that day. Passed items appear separately. |
| Calendar | Sunday-first UTC month grid includes adjacent dates to complete weeks. Previous and Next select the first day in the new month. Snapshot month restores the reference date. The same deadline model supplies per-day counts and selected-day details, with a category filter and date input. Calendar labels pass explicit UTC midnight timestamps to Angular DatePipe so local time zones cannot shift the displayed month or day. The table uses native buttons and the text detail panel exposes every event. |
| Milestones | Completed is the source status. Every other milestone is overdue if its target precedes the snapshot, or upcoming otherwise. Details retain target and completion dates separately. The timeline is sorted by target and ID and can filter by project, status, and target window. |
| Activity | Resolve the source task, parent project, and actor where available. Missing relationships show explicit placeholders. Exclude records after the snapshot day. Sort by UTC timestamp descending, then ID, group by date, and filter by project, category, actor text, and inclusive period ending on the snapshot. Activity never changes notification state. |

All demo roles see the operational task summaries, dates, milestones, and synthetic activity. Only roles with Resource Management visibility see personal allocation hours, capacity filters and flags, and the new department allocation columns. The Phase 5B financial policy and aggregate workload chart are preserved. Frontend visibility is not authorization.

The dashboard keeps its existing header-aware section links. Local lists render a bounded initial set. Calendar cells retain focus on same-month selection. Department tables scroll inside a labelled region and summaries wrap on narrow screens. The operational sections use the existing theme and CSS surfaces and add no animated loops or observer lifecycles.

## Phase 5D synchronized dashboard scope

One typed overview-scoped observable combines the immutable filter state with the repository snapshot. Relationship-aware projection precedes executive and operational calculations. Unchanged selections avoid a new calculation. The default preserves existing totals and all three charts. The chart components remain mounted during scope changes and update options when rendered data changes.

| Collection or metric | Project, department, project status, health | Task priority and task status | Team member | UTC history dates |
| --- | --- | --- | --- | --- |
| Projects, health, status, featured, financials | Select the project cohort and sum its project budgets and actual costs | No effect | No effect | No effect |
| Task KPIs, task breakdowns, deadlines and calendar tasks | Join to the selected project cohort | Match each task's own fields | Match assignee | No effect on snapshot work |
| Team and department workload counts | Select project participants and work in the cohort. Department workload groups by member home department | Match each task's own fields | Narrow to the selected active member | No effect |
| Milestones, timeline and calendar milestones | Join to project cohort | No effect | Match responsible member | No effect on targets or milestone classification |
| Calendar projects and project attention | Active targets and explicit project health in cohort | No effect | No effect | No effect |
| Capacity and allocation attention | Retain cohort allocations | No effect | Match allocation owner and eligible capacity | Fixed seven-day window from the snapshot |
| Delivery trend and sparkline | Completion dates within cohort | Match task fields for task series only | Task assignee or milestone owner. Project completion totals retain project scope | Intersect inclusive history with the selected delivery period or six-week sparkline |
| Activity | Join through related task and project where scope requires it | Match snapshot task fields | Match event actor | Match event UTC day, then apply the local activity window |

Department summaries aggregate eligible projects and tasks separately. The operational workload groups tasks by assignee. Project, task, milestone, member, and department lookups retain reference entities needed for labels. Existing health and overdue classifications are preserved. The overview shows matched counts and distinguishes empty portfolios, empty task cohorts, and unavailable completion percentages. Dates remain ISO keys. The calendar's existing explicit UTC timestamp formatting remains in place.

Department constrains project and member options. A selected project further constrains members to listed participants. Changing either parent removes incompatible choices with an announcement. Other filters remain independent. Local filters further narrow the global result. When a local project or department falls outside the new option set, that local selection clears. Calendar month, selected date and event category remain in place. History presets include the snapshot day and custom ranges must be ordered, real UTC dates between 1900 and the snapshot.

Quick views apply explicit selections for All records, Active portfolio, At-risk projects, High-priority tasks and Completed tasks. Saved views store exact dates and normalized selectors under the normalized demo email. The workspace name is editable and therefore excluded from the storage identity. The version-one payload is limited to eight named views, up to 40 characters per name, unique case-insensitively. On read, malformed or unsupported payloads fall back to no saved views and stale selections are removed. Storage failure falls back to in-memory views for the current app session. The current selection starts clear on route re-entry and demo identity change. Role changes revalidate available preferences. Saved views contain no figures, source records, or credentials.

Financial and resource visibility use the existing Reports and Resource Management policies. Frontend role behavior does not enforce backend authorization. The panel uses native labelled selects, removable filters, a collapsible surface and the shared confirmation dialog for deletion. The selector outputs and stable IDs are ready for future Phase 6 integrations. Project editing, historical financial transactions, server authorization and backend persistence remain outside this dashboard.
