# Phase 9 analytics and reports

The latest user-verified suite passed 177 tests after Phase 11. The [README](../README.md) records the last supplied production measurement and current verification status.

## Access and data

Administrators and Project Managers can open analytics and reports. The report projection and CSV generator also check the authenticated demo role. Workspace records come from the existing enterprise repository. Analytics have their own filter state. Previously saved dashboard views stay in their existing storage.

Analytics routes are `/workspace/analytics` and its `projects`, `tasks`, `resources`, `financials` and `timesheets` children. Reports use `/workspace/reports`, `/workspace/reports/new`, and `/workspace/reports/:reportId`.

Project, department, lifecycle and health select the current project cohort. Task status and priority apply to task metrics. Member selection applies to task assignment, capacity and time records. The same project cohort determines budget and source-record access. Inclusive UTC dates limit historical completions and time-entry calculations, and define the resource window. Current project and task snapshot tables retain their current-state definitions. Without explicit dates, resource planning uses seven inclusive days beginning on the reference date.

| Subject | Calculation |
| --- | --- |
| Projects | Current status and health, distinct departmental counts, recorded completion months, completion by target, milestone completion and open manual risks |
| Tasks | Current status, priority, completion ratio, overdue and near-term open work, dependency blockers and recorded completion months |
| Resources | The Phase 8 nominal and effective capacity and prorated allocations, remaining and overallocated hours, and unavailable utilization when capacity is zero |
| Financials | Fictional USD snapshots. Variance is budget minus actual recorded expenditure. Utilization requires a positive budget. |
| Timesheets | Integer-minute totals by sheet state. Approved minutes are a separate column. The weekly chart reads stored work and reporting dates. |

The selected chart reuses the lazy, theme-aware ECharts wrapper and its data table, rich-text tooltips, resizing and disposal. The preview and report pull from the same selectors. Charts show real snapshot comparisons or genuine recorded trends.

## Report lifecycle and export

Choose one of five templates, enter a title and description, set filters, select columns and choose sort direction. The report library supports search, template category, edit, duplication and confirmed deletion. Saving stores a configuration, and opening it recalculates values against current available data. History records saves and export requests with the signed-in demo actor.

The preview is paginated. Export includes the entire filtered dataset and the selected permitted columns. CSV uses UTF-8 with a BOM and CRLF row delimiters. Text is quoted and embedded quotes are escaped. Formula-like text and leading control characters are prefixed with an apostrophe. Actual numeric values remain numeric, including negative variance. Browser download URLs are revoked after use.

Print / Save as PDF opens the browser print dialog for the same full report. The print view includes the title, scope, generation time and table and hides workspace chrome. Browser print availability and appearance depend on the local browser. There is no generated PDF file stored by the app.

Check role access, date presets and validation, chart and table filtering, saved configuration reload, selected columns, Unicode CSV and the full print preview using the README workflow.
