# NexusUI — Enterprise Workspace & Project Intelligence Platform

NexusUI is an independent Angular frontend portfolio application that demonstrates how a team could plan projects, track delivery, allocate people, and review operational data in one workspace. It uses synthetic records and a typed in-process command boundary. All demo data and preferences stay in the browser.

## Explore the application

| Area | What to try |
| --- | --- |
| Public website | The landing page, Platform, Features, Solutions, How it works, FAQs, Resources, About, and Contact. Resources includes eight linked articles. |
| Delivery | Project lifecycle, task dependencies and checklists, CDK Kanban, a custom Gantt timeline and UTC calendar, and My Tasks. |
| People and planning | Team directory, departments, availability, resource schedules, allocation warnings, and weekly timesheet submission and review. |
| Insights | Executive and operational dashboards, saved dashboard views, scoped analytics, configurable reports, CSV export, and browser Print / Save as PDF. |
| Workspace tools | Command palette, local notifications and activity, versioned plain-text documents, settings, and contextual help. |

Start from `/` or `/auth/login`. The workspace opens at `/workspace/overview` after sign-in and onboarding. Use the workspace menu or the command palette with **Ctrl+K** or **Cmd+K** to find `/workspace/projects`, `/workspace/tasks`, `/workspace/team`, `/workspace/analytics`, and other permitted destinations.

## Run locally

Use Node.js **18.20.3** and npm **10.7.0** for this historical build. In Windows PowerShell with an existing NVM for Windows installation, the following optional PATH change applies to the current terminal only. If Node.js is already active, start with the version checks.

```powershell
$env:PATH = "$env:APPDATA\nvm\v18.20.3;$env:PATH"
node --version
npm.cmd --version
npm.cmd ci
npm.cmd start -- --host 127.0.0.1
```

Open [http://127.0.0.1:4200/](http://127.0.0.1:4200/). On other shells use the equivalent `npm` and `npx` commands with the same versions. Reuse the installed dependencies in an already configured checkout. Chrome is required for the ChromeHeadless suite.

### Demo sign-in

Choose a preset identity at `/auth/login` or enter its fictional email with the shared public demo password **`NexusDemo!26`**. Follow the workspace setup steps for an identity on first use. Keep all onboarding, document, and time-entry inputs fictional.

| Demo account | Capabilities |
| --- | --- |
| `admin@example.com` | Full demo project and task operations, administration of people and departments, planning and review, and protected workspace controls. |
| `manager@example.com` | Project and task management, allocations, managed timesheets, analytics and reports, and document editing. |
| `member@example.com` | General workspace views, personal preferences, profile selection in My Tasks, and document reading and favorites. |

My Tasks uses an explicitly selected fictional team member. That selection controls which assignments appear. Access decisions still use the signed-in demo role.

## Architecture and stack

| Layer | Locked version or implementation |
| --- | --- |
| Runtime and package tools | Node.js **18.20.3**, npm and npx **10.7.0** |
| Framework and build | Angular and compiler CLI **16.2.12**, Angular CLI and build tooling **16.2.16** |
| Interface | Angular Material and CDK **16.2.14**, SCSS design tokens and themes |
| Language and reactive state | TypeScript **5.1.6**, RxJS **7.8.2**, Zone.js **0.13.3** |
| Charts | Apache ECharts and transitive ZRender **6.1.0**, using selective dynamic imports |
| Tests | Jasmine Core **4.6.1**, Karma **6.4.4**, Karma Chrome Launcher **3.2.0** |

The application uses NgModule bootstrap with standalone feature views and lazy public, account, and workspace routes. The [enterprise operation boundary](src/app/core/data/enterprise-operation.ts) accepts typed project, task, and people commands and returns a prepared change, an unchanged result, or a coded rejection. The [enterprise repository](src/app/core/services/enterprise-data.service.ts) writes the validated result before publishing it to subscribed views. Dashboard and reporting selectors read that same snapshot. The application exposes an in-process API rather than network endpoints. Runtime state is managed with RxJS and Angular signals. Kanban uses CDK drag-and-drop, Gantt uses Angular, CSS and SVG, and the calendar uses custom UTC date logic. NgRx, JSON Server, FullCalendar, Frappe Gantt, Quill, and jsPDF are absent from the dependency tree.

Enterprise data is stored under a demo-identity key. Schema 3 retains compatibility with schema 1 and 2. The document and report library, saved views, and personal settings have their own local stores. If the app cannot read an enterprise or library record, it preserves that browser record and blocks edits to the fallback. Concurrent tabs use last-write-wins behavior.

The UI includes Light, Dark, and System themes, visible focus, keyboard alternatives to Kanban dragging, chart data tables, labelled scrolling regions, and reduced-motion support. These are implemented accessibility features. Browser verification is recorded separately from formal conformance testing.

## Build and verify

```powershell
npx.cmd ng build --configuration production
npx.cmd ng test --watch=false --browsers=ChromeHeadless
```

- **Last user-verified suite:** 177 tests passed after Phase 11.
- **Last supplied production measurement:** 474.02 kB initial bundle, 115.36 kB estimated transfer, and 49.706 seconds with zero reported warnings, from Phase 9 before its test-only correction. ECharts remained lazy-loaded.
- **Current verification:** the Phase 12 production build, browser suite, visual review, and fresh dependency audits remain manual checks.

## Technical guides

[Design system](docs/DESIGN_SYSTEM.md) · [Dashboard and repository architecture](docs/DASHBOARD_ARCHITECTURE.md) · [Project lifecycle](docs/PROJECT_MANAGEMENT.md) · [Tasks and scheduling](docs/TASK_MANAGEMENT_AND_SCHEDULING.md) · [People and timesheets](docs/PEOPLE_RESOURCES_AND_TIMESHEETS.md) · [Analytics and reports](docs/ANALYTICS_AND_REPORTS.md) · [Documents, activity and settings](docs/DOCUMENTS_ACTIVITY_AND_SETTINGS.md) · [Security and deployment](docs/SECURITY_AND_DEPLOYMENT.md)

## Limitations and next steps

Authentication, roles, and approval workflows are fictional browser simulations. The document library supports text and CSV previews and bounded text version history. Report PDF output uses the browser print dialog. Storage is browser-local, so a fresh browser profile starts with its own demo data.

**Source publication and live deployment have separate gates.** This checkout is prepared for portfolio source review. The last supplied production dependency audit still recorded six moderate and four high findings. Keep the running application local until the Angular and Node.js stack is modernized, the findings are addressed, and fresh audits and runtime verification are complete. See [Security and deployment](docs/SECURITY_AND_DEPLOYMENT.md).
