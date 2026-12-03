# Phase 8 people, resources and timesheets

Phase 7 was manually verified with `TOTAL: 156 SUCCESS`. Phase 8 runs on the same local demo repository and authenticated workspace shell. The user manually verified Phase 8 with `TOTAL: 166 SUCCESS`.

## Routes and permissions

| Route | Access and purpose |
| --- | --- |
| `/workspace/team`, `/workspace/team/:memberId` | All configured roles can browse fictional members and assignments |
| `/workspace/team/new`, `/workspace/team/:memberId/edit` | Administrators manage profiles |
| `/workspace/departments`, `/workspace/departments/:departmentId` | All roles can view departments and hierarchy. Administrators manage records and leads. |
| `/workspace/resources`, `/workspace/resources/schedule` | Administrators and Project Managers plan allocations. Administrators manage availability adjustments. |
| `/workspace/timesheets`, `/workspace/timesheets/approvals` | Administrators and Project Managers maintain and review timesheets for fictional members in their local dataset. |

The workspace mega menu, mobile navigation and command palette expose applicable routes. Search indexes current names and roles without exposing private notes, time entries or capacity figures. Repository operations enforce the same demo permissions independently of route controls.

## Directory and departments

Member profiles use reserved example.com email addresses, position, department, nominal weekly hours, availability, optional biography and skills. The directory has grid and table layouts, search, filters, sort and pagination. Profiles link to existing assignments. The repository blocks deactivation until current leadership, open assignments and applicable allocations are resolved. Historical assignments retain member IDs. Permanent deletion requires an inactive member and no protected references.

A department has a unique name, short label, description, optional parent and optional lead. Active leads belong to their own departments. The organization view shows the parent path and excludes archived departments. The model rejects cycles. Archiving requires moving active members, projects and child departments first. Permanent deletion also protects historical references. Member changes affect task and board labels and available assignments. Department and member filters are revalidated against current records.

## Allocation and capacity

An allocation records a member, project, inclusive UTC start and end dates, total planned hours and optional note. New and edited allocations require a current project and an active project participant. The project team page links into resource planning and scheduling with the project preselected. Historic allocations remain tied to their projects.

Allocation hours are prorated by inclusive overlap days divided by total allocation days. Nominal capacity is weekly hours divided by seven and multiplied by days in the reporting window. An availability adjustment replaces that nominal daily amount on each covered UTC date. Adjustments for one member cannot overlap and effective daily hours range from zero to 24. A missing active capacity record is shown as unavailable. Positive denominators produce utilization percentages. Remaining capacity and over-allocation are floored at zero separately. Overlap and over-allocation are warnings. Changing one allocation leaves other allocations as recorded.

Dashboard capacity uses the existing seven-day snapshot and the same adjustment calculation. Resource pages support reference presets, custom ranges, member and project filters, exact values and an accessible schedule. A Material dialog edits dates and hours. Task counts, capacity, allocation hours and logged time remain independently measured.

## Timesheets and ownership

Timesheets use one Monday-to-Sunday inclusive UTC period per member. Work dates are date-only keys. Submission and review history use actual UTC timestamps. Each entry is a positive integer number of minutes, with at most 1,440 minutes per day across all entries, a project, an optional task in that project and a work description. The selected member must be a project participant. Submission validates current relationships and requires at least one entry. Approved work and prior decisions stay in history. Variance compares the same week's prorated planned hours with logged duration.

Draft and rejected timesheets are editable. Submission locks the entries. A reviewer can approve or reject a submitted sheet, and rejection requires a reason. A rejected sheet can be corrected and submitted again. An approved sheet stays locked. Time records never adjust project costs.

Phase 7 work-profile selection can preselect the fictional member for authorized planners. It only changes the displayed context. Team Members have general directory and project access. Timesheet creation and review use a managed simulation because demo logins are isolated and have no verified ownership or reviewer mapping. A single authorized identity can simulate both submission and review in its own dataset.

## Persistence, activity and verification

Schema 3 keeps the existing identity-scoped browser key and adds members, departments, allocations, availability, timesheets and people activity. Schema 1 and 2 records rebuild their original organization from the saved seed day. The first successful write saves schema 3. Existing task, project, milestone, calendar, financial and archival records retain their identifiers. Relationships are checked before a write and when restoring. Failed writes preserve the in-memory state. Data stays local to the browser and concurrent tabs use last-write-wins.

People and resource mutations record the operation, actor and UTC timestamp. Task counts and dashboard capacity react to committed changes. Planner-only dashboard and resource views can show recent planning activity. People activity excludes the full text of notes and rejection reasons. Timesheet decision history retains rejection feedback for the workflow.

The UI uses existing theme tokens, semantic forms and tables, focus-visible controls, textual status indicators, and bounded scroll regions for wide schedules. There are no additional chart instances. Use the README PowerShell commands to verify the build and browser suite. In the browser, test role restrictions, v2 migration, protected deletion, a capacity adjustment reflected on the dashboard, schedule dialog keyboard behavior, and the complete submit, reject, correct, resubmit and approve cycle across a reload. Check narrow layouts and Light, Dark and System.

Phase 9 reads these validated records for capacity, finance and time reporting. [Analytics and reports](ANALYTICS_AND_REPORTS.md) The current implementation supports local synthetic planning and review. Production identity, HR compliance and public deployment require separate work.
