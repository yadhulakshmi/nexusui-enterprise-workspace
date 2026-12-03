# Phase 6 project management

Phase 6A–6E adds a synthetic project portfolio and lifecycle workflow to the authenticated workspace. Phase 5D was manually verified with a successful production build and `TOTAL: 132 SUCCESS`. The user verified the Phase 6 production build and ChromeHeadless run with `TOTAL: 142 SUCCESS`.

## Routes and access

| Route | Access | Purpose |
| --- | --- | --- |
| `/workspace/projects` | All demo roles with completed onboarding | Portfolio grid, table and filters |
| `/workspace/projects/new` | Administrator and Project Manager | Create project |
| `/workspace/projects/:projectId` | All demo roles with completed onboarding | Project sections or a recoverable missing-record page |
| `/workspace/projects/:projectId/edit` | Administrator and Project Manager | Edit an existing project |

The workspace lazy route provides one `EnterpriseDataService`. Angular guards check the session and onboarding before entering the workspace and redirect disallowed management URLs to the portfolio. Route titles and breadcrumbs identify the current project. The mega menu links to portfolio and creation. The command palette searches current project names and codes and links to their detail pages.

| Operation | Administrator | Project Manager | Team Member |
| --- | --- | --- | --- |
| Portfolio, project details, tasks, milestones, general activity | Yes | Yes | Yes |
| Create, edit, duplicate, lifecycle, archive, restore | Yes | Yes | |
| Project teams, risks, milestones, financials | Manage | Manage | Read general information |
| Financial values and capacity figures | View | View | |
| Permanently delete eligible projects | Yes | | |

The manager policy applies across the current demo identity’s dataset. Fictional login profiles have no dependable mapping to synthetic business-member IDs. The repository checks permissions independently of the interface. These are browser-only demonstration rules. Production authorization and durable multi-user storage require server controls. Keep real credentials, project data, personnel and financial information out of the demo.

## Repository and persistence

The seed is deterministic for a given UTC date. The repository validates a proposed immutable snapshot, persists the change and publishes it to subscribers only after a successful write. A rejected command or storage failure leaves the existing snapshot intact. Phase 6 introduced `nexusui.enterprise.<normalized demo email>`. Schema 3 is the current write format, with compatible readers for schemas 1 and 2. There is one workspace per demo identity and the editable workspace name does not key storage.

Legacy schema 1 records rebuild their original task and organization seed. Current records retain tasks, allocations, departments and members. Member project associations are rebuilt from project records. If a stored record cannot be read, the repository preserves it and displays a read-only fallback with a workspace notice. UTC age and deadline calculations use the current snapshot day at route scope initialization. Grid/table preference uses a separate `nexusui.project-view.<normalized demo email>` key. Browser tabs have independent in-memory snapshots and storage writes use last-write-wins. Storage can be cleared or edited by the browser user.

## Portfolio, forms and detail

Search matches name, description, record ID and code. Department, manager, lifecycle, health, priority, target range and archive filters combine. Chips and reset clear selections. Sort has stable ID tie-breaking, and both views use the same result count and accessible pagination. The table scrolls within its labeled region. Dashboard filters and saved views remain independent.

The creation wizard collects identity, ownership, schedule, USD budget, team, optional draft milestones, and review. Editing initializes from existing values and preserves actual expenditure. Dirty navigation prompts before discarding edits. Codes are case-insensitively unique. Managers must belong to the selected department and stay on the team. Assignments referenced by a task, allocation, milestone or risk cannot be removed. Initial milestones are validated and saved in the same commit as the project.

Project details show overview, linked task summaries, milestones, team, role-gated financials, risks, activity and management settings. Existing progress is a stored project value independent of task completion percentage. Creation and duplication begin at zero. Completion sets progress to 100%. Reopening clears the completion date and preserves recorded progress. Milestone status uses the target and snapshot UTC date for open items. The financial convention is fictional USD to two decimal places, with utilization shown when budget is positive and variance calculated as budget minus actual cost.

## Lifecycle and related records

- Planned projects can start. Active projects can go on hold or complete. On-hold and completed projects can move to active. Completion requires a start on or before today and no open task or milestone.
- Duplication opens a new planned record with a new stable ID and unique code. It copies configuration, schedule, ownership, team and budget. Progress and actual cost start at zero. Tasks, milestones, risks, allocations and historical activity stay with the source.
- Archive is reversible and preserves the project ID, status and relationships. The archived view and direct detail links retain its history. Current dashboard counts, financial totals, deadline and calendar entries, workload and activity exclude archived records. Restore returns the record and its relationships to current scope.
- Permanent deletion is confirmed and available to administrators only when tasks, milestones, allocations and risks have no references to the project. Local project events tied to the deleted record are removed in the same commit.
- Milestones support create, edit, complete, reopen and confirmed removal. The owner must be assigned and the target must fit the project schedule.
- The risk register supports create, edit, status changes and confirmed removal. Risk descriptions, severity, mitigation and an optional assigned owner are stored. Open manual risks contribute to the dashboard delivery-risk review.
- Project commands append a categorized event with the project ID, demo actor and UTC timestamp. Finance events follow financial visibility. Phase 5 task activity remains linked to existing task records.

## Phase 8 project links

Project teams link to member profiles, department details, project-scoped allocations, resource schedules and permitted timesheet views. The repository protects historical time-entry relationships when changing assignments or deleting records. Project progress remains a separately recorded measure. [People and resources](PEOPLE_RESOURCES_AND_TIMESHEETS.md)

## Phase 9 project links

Project details link to the project-filtered document library and activity center. [Documents and activity](DOCUMENTS_ACTIVITY_AND_SETTINGS.md)

## Dashboard and browser verification

The dashboard subscribes to repository snapshots. Active project choices are revalidated against the current cohort. Saved selections with unavailable project IDs restore with valid dimensions only. Project activity follows project scope and date filtering and is omitted under task-specific filters. Featured projects, delivery risk items, milestone entries and applicable activity link into the project details.

Responsive styles use the existing tokens and layout primitives, flexible grids and bounded table scrolling. Native form controls, clear labels, focus indicators, headings, status text, and confirmation dialogs support keyboard and assistive-technology review. The decorative SVG has empty alternative text. Theme and reduced-motion rules come from the application design system.

Use the README build, ChromeHeadless and loopback serve commands. Try each role and direct routes, create and edit a project, cancel a dirty edit, duplicate it, add and complete a milestone, change risk and finance data, and check the dashboard, calendar, filter options and saved views. Verify archive and restore across reload and identity changes. Confirm dependency-protected deletion, keyboard focus, confirmation dialogs and table overflow at 320, 375, 768, 1024, 1440 and 1920 px in Light, Dark and System with reduced motion and text zoom.

Phase 7 uses these stable relationships to integrate task management, Kanban, Gantt, the scheduling calendar and task-derived metrics. Project task sections link to the scoped task portfolio and scheduling views. Project completion evaluates current tasks and milestones, and deletion also checks custom calendar event references. Project progress remains separately recorded. [Task management and scheduling](TASK_MANAGEMENT_AND_SCHEDULING.md)

