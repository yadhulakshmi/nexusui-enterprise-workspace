# Phase 7 task management and scheduling

Phase 6 was manually verified with a successful production build and `TOTAL: 142 SUCCESS`. Phase 7 implements task management, a Kanban board, timeline, scheduling calendar, and personal task organization. The user manually verified Phase 7 with `TOTAL: 156 SUCCESS`.

## Routes and permissions

| Route | Purpose |
| --- | --- |
| `/workspace/tasks` | Portfolio with table and list modes, search, combined filters, summary shortcuts, sort, and pagination |
| `/workspace/tasks/new` | Create in an eligible project, with optional parent and initial checklist |
| `/workspace/tasks/:taskId` | Task details, assignment, schedule, progress, relationships, checklist, local discussion, and activity |
| `/workspace/tasks/:taskId/edit` | Edit task details, assignment, schedule, labels, parent, or predecessors |
| `/workspace/kanban` | Status board with dragging and keyboard-operable move controls |
| `/workspace/timeline` | Project Gantt with date scales, dependencies, milestones, and a schedule dialog |
| `/workspace/calendar` | Month, week, day, and 30-day agenda views |
| `/workspace/my-tasks` | Assignments for a selected fictional work profile and a personal focus list |

These lazy routes share the authenticated workspace shell and require completed onboarding. A valid project query can scope a task list or scheduling view. The editor rejects ineligible project contexts, and unknown task IDs have a recovery link. The workspace menu and command palette link to the implemented destinations. Task search includes visible titles and IDs.

| Operation | Administrator | Project Manager | Team Member |
| --- | --- | --- | --- |
| View task, board, timeline and calendar data | Yes | Yes | Yes |
| Personal preference and focus-list changes | Yes | Yes | Yes |
| Create, edit, assign, reschedule, complete, duplicate, archive and restore tasks | Yes | Yes | |
| Task checklist and local discussion actions | Yes | Yes | Read only |
| Create and edit custom events | Yes | Yes | |
| Permanently delete eligible tasks or custom events | Yes | | |

Repository commands recheck permissions. Authors can edit or remove their own comments. Administrators can remove another author's comment. Editing an archived task or changing work in a completed or archived project requires restoration or reopening as applicable. The editor keeps an existing task in its original project, protecting linked history and relationships.

## Repository and migration

The workspace parent provides one `EnterpriseDataService` for project, task, calendar, and dashboard screens. Typed commands calculate an immutable next state and validate task, project, and scheduling relationships before writing. The store publishes updates after a successful write. Invalid commands or failed storage writes leave the current snapshot unchanged. Existing roles, allocation-capacity calculations, and project financial visibility still apply.

Storage retains the Phase 6 key `nexusui.enterprise.<normalized demo email>`. Schema 2 stores the Phase 6 project, milestone, risk, and project-event collections together with tasks, custom calendar events, and new task events. A version 1 record restores unchanged project data and reconstructs the original task and history seed from its saved UTC date. Optional task fields are absent until used. The first successful write saves the current schema 3. Returning to the same identity restores the committed snapshot. If the repository cannot read a record, it preserves the record and displays a read-only seed with a workspace notice. Storage is local to the browser, and concurrent tabs use last-write-wins.

## Task rules

- The portfolio supports search by title, ID, description or project. Project, department, assignee, status, priority, label, date range, focus and archive filters combine. Unassigned is a separate assignee filter. Project details link to the task portfolio, board, timeline and calendar in project context.
- Task statuses are Planned, Active, Blocked, and Completed. Open tasks can transition among open states or complete. Completed tasks reopen to Active with the current completion date cleared. Completion requires a valid start by the current UTC date, no unfinished predecessors or subtasks, and no unchecked checklist items.
- Assignments must use an active fictional member of the project. An unassigned task uses an empty assignee ID. Assignment changes update task workload without creating allocation hours.
- Subtasks are task records with a validated same-project parent. They count once as tasks, independently of the parent. Project progress remains a separately recorded field. Dependency, parent, and combined completion graphs reject cycles, self-links, and cross-project links.
- Checklists retain stable IDs and support creation, renaming, completion, and removal. The current checklist count and percentage appear in details. Discussion uses interpolated plain text and UTC timestamps. Activity records the operation and demo actor without copying comment contents.
- Duplication copies core configuration, labels, and assignment. It starts as Planned with zero progress and actual hours. A duplicate has no parent, predecessors, children, checklist, comments, or copied history.
- Archiving retains the task and history. A current subtask or successor prevents archiving its referenced task. Archived task records are excluded from current portfolio, project and dashboard metrics, workload, deadline and calendar projections. They remain discoverable through archive filters and direct details. Permanent deletion protects incoming and outgoing relationships, discussion, checklists and recorded changes. Only initial planning events may be removed with an otherwise eligible task.

## Board, timeline, and calendar

Kanban renders four columns from the task model. Use CDK drag and drop or the card's status and ordering buttons. Ordering writes stable task IDs and anchors into the repository's existing task order. Visible cards move before the next visible anchor, or to the end when no anchor follows. Hidden cards keep their relative order. Swimlanes group by project or assignee, and dragging stays within the same swimlane. Work-in-progress thresholds are informational. Board grouping and project preference are saved per identity.

The timeline uses bounded UTC axis ticks and a responsive scrolling region. Task bars, milestone markers, an SVG dependency overlay, and a reference-date line share the date axis. The text view exposes the same dates and relationships. Users can select a scale, navigate, fit a project, and hide subtasks. A Material dialog reschedules tasks through the repository. Milestone links open the existing project editor controls. Finish-to-start conflicts appear as warnings. No critical-path calculation or propagation changes dependent dates.

The calendar uses native date controls, UTC weekday headings, selectable dates, category and assignment filters, and a chronological agenda. Task starts, deadlines and completions, project targets and milestone dates are derived from current source records. Task rescheduling opens the actual task editor, and milestone rescheduling opens the relevant project section. Custom records support date ranges and optional paired 24-hour UTC times. Calendar month and weekday calculations use explicit UTC timestamps, including at leap days and month boundaries. Date inputs accept years 1900–2399. Events and comments are local demonstration records. The application sends no invitations or background notifications.

## Personal view and dashboard integration

Demo login identities and seeded business members have no verified account mapping. My Tasks requires an explicitly selected fictional member before showing work. The selection, starred task IDs, view mode, and ordering are browser-local preferences scoped to the login identity. A work profile changes what appears on screen and leaves repository permissions unchanged. Starred IDs are filtered against current task data, and stale choices are removed when preferences are next saved.

The executive and operational dashboards read committed state directly, preserving the three lazy ECharts panels and existing saved views. Task changes flow into project totals, status and priority summaries, workload, deadlines, calendar and activity. Dashboard action items and task history link to task details. Project health and financial values remain independently managed. Generic notifications and preferences retain their existing behavior.

## Phase 8 people integration

Task assignees link to member profiles. Current assignment options use active project participants. Historical assignments keep their member and task IDs. My Tasks links to a selected work profile and, for authorized roles, its managed timesheet view. [People and resources](PEOPLE_RESOURCES_AND_TIMESHEETS.md)

## Phase 9 activity and task reporting

The activity center links task events to their source records. Analytics derive scope-limited status, overdue and completion measures from the same tasks. [Analytics and reports](ANALYTICS_AND_REPORTS.md)

## Verification and next phase

Use the production build, ChromeHeadless and loopback commands in the README. Review keyboard movement and focus after Kanban moves, dialog focus and dismissal, narrow table and timeline scrolling, calendar labels, reduced motion, and Light, Dark and System at 320, 375, 768, 1024, 1440 and 1920 px. Check a leap-day month change, task rescheduling, custom event persistence, profile isolation, and the archive filters after reload.

This remains a local synthetic portfolio on the existing historical stack. Production authorization, real identities, cross-device synchronization and public deployment remain outside the local demo. Phase 8 can extend shared member and assignment boundaries for team management. Phase 7 does not add team CRUD, payroll, resource scheduling, timesheets, reporting, backend or AI features.

