# NexusUI design system

NexusUI is an independent enterprise workspace and project intelligence portfolio. The brand uses original geometry, indigo and violet, and the tagline “Connect. Collaborate. Deliver.” Wordmarks and the favicon are in `src/assets/brand/`. Original interface and workflow illustrations are in `src/assets/ui/` and `src/assets/interactions/`.

## Phase 11 layout refinements

Shared action rows allow wrapped labels and keep intrinsic widths within the container. Card flow lets items shrink below their content width. Public branding stays within its link, and shared support-page controls and headings handle longer localized text. Kanban and Gantt keep their own labeled scroll regions, with full task labels available through the existing details interactions. Report, document and activity navigation clamps the visible page when reactive results shrink. Saved report filters show which scope is still available.

These are source-level changes. The browser verification pass should exercise 320, 375, 768, 1024, 1440 and 1920 px, zoom, keyboard navigation, focus, Light, Dark and System, and reduced motion across the public and workspace shells.

## Analytics and workspace tools

Phase 9 uses shared focus, theme and layout tokens for filter controls, printable report tables, local document previews and help disclosures. Analytics reuse the lazy ECharts wrapper and accessible table. [Analytics and reports](ANALYTICS_AND_REPORTS.md)

## People and resource screens

Directory cards, department rows, resource meters and the timesheet table reuse the workspace's theme, spacing and focus tokens. Schedule bars provide exact date and hour labels, and the Material planning dialog provides keyboard-operable editing. Timesheet decisions and capacity warnings use text alongside visual indicators. [People and resources](PEOPLE_RESOURCES_AND_TIMESHEETS.md)

## Task and scheduling screens

Task screens use existing layout, spacing, typography, status and focus tokens. The portfolio table, Kanban lanes and Gantt plot provide labeled scroll regions. Board cards expose native status and order controls alongside drag handles. The timeline uses a Material schedule dialog and textual equivalents for visual relationships. The calendar uses a native weekday table and buttons with current and selected dates. Check all modes with keyboard and touch, text zoom, reduced motion, and all supported theme preferences.

## Project management

The portfolio, editor and detail pages use existing workspace containers, heading roles, spacing tokens, progress, avatars and themed confirmation dialogs. The portfolio retains one filter state when switching views. Its labeled table region can scroll independently and the sort header exposes the active direction to assistive technology. The portfolio illustration is decorative and lives in `src/assets/workspace/`. Detail sections are addressable by fragment. Verify keyboard and contrast behavior in the three theme preferences as part of the browser pass.

## Foundations

| Area | Convention |
| --- | --- |
| Brand palette | Indigo `#4F46E5`, violet `#7C3AED`, cyan `#06B6D4`, emerald `#10B981`, amber `#F59E0B`, and red `#EF4444`. Use semantic foreground and background tokens for text, status, and controls. |
| Typography | Prefer local Inter with system fallback. Use the `type-*` heading, label, body, caption, and numeric roles. Headings scale with the viewport and statistics use tabular numerals. |
| Spacing and elevation | Use `--space-1` through `--space-10`, from 0.25 rem to 4 rem. Pair card radii with the flat, low, raised, and floating elevation tokens. |
| Layout | Start mobile-first. Tablet starts at 40 rem, desktop at 64 rem, and wide desktop at 90 rem. Reading, standard, and wide containers cap at 46, 72, and 88 rem. Use `.responsive-grid`, `.card-flow`, `.context-actions`, and `.section-space` for reflow. |
| Theme | `src/styles.scss` assembles tokens, base styles, utilities, and Material 16 theme rules. Material core is emitted once. Dark colors are scoped to the document theme so body-mounted CDK overlays inherit them. |

`ThemeService` applies the resolved `data-theme` to the document element, persists preferences when storage is available, and follows OS changes in System mode.

## Component inventory

| Category | Components and patterns |
| --- | --- |
| Actions and layout | Native `button[nxButton]`, base cards, page and section headings, contextual actions, section dividers |
| Cards and indicators | Feature, KPI, and project cards, typed status badges, avatars and avatar groups, linear and circular progress |
| Forms and feedback | Field labels and error associations, typed search, native and Material form controls, alerts, notifications, confirmation dialogs |
| Loading and recovery | Skeletons and illustrated empty or error states with optional actions |
| Advanced interactions | Template-driven carousels, accordion groups and panels, Material-backed tabs and stepper, timelines, native disclosure cards, animated numbers, `nxReveal` |

Import standalone components where consumed. Use typed inputs, stable IDs for repeated items, and outputs for user intent. Keep business state with the consuming feature. Use projected actions for cards and headings. Give icon-only buttons accessible names and form controls unique IDs. Associate field descriptions and errors with the control.

## Accessibility and motion

Target WCAG 2.2 AA. Use semantic headings, native controls, visible focus, and textual status labels. Keep collapsed content out of the tab order. Use concise alternative text for meaningful graphics and empty alternative text for decorative illustrations. Focus Cancel first in confirmation dialogs and restore focus to the trigger on close.

Carousels render the active slide only. Enable autoplay deliberately, pause on focus and hover, and preserve a manual pause until explicitly resumed. Tabs move focus among enabled labels with arrows and Home or End, and activate with Enter or Space. Use short, restrained transitions. Reduced motion turns off autoplay and reveals and snaps counters to their target values. Reveal content stays visible when browser observation or animation APIs are unavailable.

### Connected Enterprise Network

The landing route owns one decorative sticky SVG scene behind the page content. Its scroll controller caches section anchors when layout changes, then interpolates transforms and light position using one passive scroll listener and at most one pending animation frame outside Angular. Scrolling back calculates the same state at the same position. The independent background pause control freezes the current scene. Reduced motion restores a static pose, and background updates and signal animation pause when the tab is hidden or the visitor passes the scene.

Light mode uses restrained lavender and cyan lighting. Dark mode uses navy, indigo, and brighter cyan connections. Selected cards inherit translucent surfaces when color mixing is supported. Backdrop blur is limited to the wide public header, with a solid fallback. Compact layouts simplify the map and omit moving signals. Browsers without animation frames receive the static scene, and browsers without ResizeObserver still invalidate anchor positions on window resize.

## Routing and provider scope

The lazy public layout owns the header, main outlet, and footer for the homepage and eight public destinations. The development shell owns the shared header across `/dev/foundations`, `/dev/components`, and `/dev/interactions`. The shell and previews load dynamically behind the development guard. Keep feature dependencies inside their lazy entry points. Register the Material snack-bar and dialog modules together with `NotificationService` and `ConfirmationService` at the nearest common lazy parent that needs them. Descendants share the service instances from that injector.

The lazy `/auth` layout uses a compact interpretation of the Connected Enterprise Network, a single-column layout on narrow screens, and the shared theme switcher. Auth feedback registers the Material snack-bar and notification service in the auth route. The protected welcome page links to setup, resume, or the saved summary.

The protected `/onboarding` route composes the shared stepper with typed fields, keyboard-selectable cards, a live step summary, and step-specific SVGs. It scopes Material feedback and reset confirmation to the lazy route. The configuration is a browser-local demo draft keyed by identity. Theme uses the shared service, while workspace preferences remain model data for future application features.

The lazy `/workspace` parent owns the protected layout, header, and feedback providers. Workspace context derives from the authenticated demo identity and its validated completed setup. The navigation registry stores stable IDs, availability and future role metadata. Render available destinations as links and upcoming destinations as text. Define breadcrumb labels on the routes that own them. A label can be generated from the route snapshot for a future detail view. The single-workspace disclosure links to the saved setup and uses the existing theme switcher. The workspace page header can project context and actions independently of the shell's breadcrumb trail.

The workspace mega menu shares one ordered registry across desktop and mobile. Categories have grouped destinations and local featured illustrations. Fine-pointer hover uses 120 ms open and 180 ms close delays. Click and native button activation are available independently of hover. Keyboard focus inside an open panel prevents hover dismissal. Projects uses a native disclosure for planning and scheduling. The same categories become an inline accordion below 48 rem. Escape restores focus to a connected, visible trigger. Reduced motion removes panel and chevron transitions. Desktop and mobile apply the same role filter and omit empty groups and categories. Upcoming entries remain readable text.

### Public website navigation

Public page metadata lives in a typed registry that also supplies disclosures, footer groups, and homepage route links. Use independent anchors and buttons for destinations that have both a page and a disclosure. The same controls appear in the mobile accordion and desktop mega menu. Desktop hover requires a fine mouse pointer and uses 120 ms open and 180 ms close delays. Closed panels are hidden and their content is removed. Escape returns focus to a connected, visible trigger. Route changes close menus, and the public shell moves focus to the main region when switching pages.

The homepage owns the Connected Enterprise Network and lazy-loads separately from public page foundations. Dedicated pages use semantic headings, a breadcrumb, static artwork, and a next step. Use the shared hero and content styles where appropriate, and extend the lazy child routes with page-specific components as sections expand. Keep fragment links for real headings and use dedicated paths for primary destinations. The Contact foundation directs visitors to demo help resources.

### Platform and Features

Platform and Features are independently lazy-loaded child pages with their own section composition. Platform uses the workspace hub diagram and its narrow-screen button grid, an intelligence bento, alternating delivery examples, and a layer explorer. Features uses an explorer filter, local sample task state, scheduling and reporting graphics, a manually controlled carousel, and a semantic capability table. Footers, account links, section links, and current-route behavior remain under the shared public shell.

Keep original artwork in `assets/public`. Label synthetic values in surrounding text and provide meaningful alternatives for diagrams that convey data. Decorative layers and hero illustrations stay silent. Keep route anchors on visible, focusable headings. Use finite CSS entrance effects and the existing reveal directive with reduced-motion support and automatic cleanup. Public previews use CSS and SVG visualizations, while the signed-in dashboard loads its separate chart engine and data repository.

### Solutions and How It Works

Solutions pairs team role buttons with a contextual illustration, alternate role sections, a separate scenario explorer, and side-by-side workflow comparisons. The cross-team relay uses an ordered list, whose connector marks are decorative. At compact widths the same text and controls remain available in stacked layouts.

How It Works uses a connected sequence of native stage buttons that wraps into a compact grid, then links to detailed stage headings. The guided form validates the current choice and moves focus to the step heading or the invalid select. Its decisions are held in the component until Reset or route destruction. The shared timeline and FAQ components render the release checkpoints and follow-up questions. CSS entrances and existing intersection reveals respect reduced motion. None of these public examples load protected workspace data or charts.

### Help, library, story and contact

FAQ filters combine category with normalized question, answer, and keyword matching. Use the shared accordion for grouped results. Resources uses the same typed catalog across the library, lazy article routes, document titles, and related links. Link article contents to focusable headings and keep the shared header offset. Resource articles count as part of the Resources navigation location.

About uses an ordered development timeline without inferred dates. Contact uses a typed reactive form with inline errors, a form-level announcement, and focus on the first invalid field. Simulation success clears inputs and stores only a temporary confirmation flag. Contact fields and details never enter session state, browser storage, or a network request. These public pages use local SVGs and existing motion utilities.

### Public visual consolidation

Use the public artwork entrance mixin on decorative hero imagery only. The short transform and opacity effect runs when motion is allowed. Page content, focus targets, and fragment headings render immediately. Keep layout-specific gradients static, and use opaque surface fallbacks under translucent featured panels. Reserve the full scroll-driven network for the homepage.

Use the shared primary-link treatment for public product calls to action. Search fields retain visible labels, with decorative icons that ignore pointer events. Resource articles cap paragraph width and distinguish the table of contents. Contact combines semantic status and error messages with theme-token colors and borders. Public controls wrap as space narrows. Browser visual checks and contrast evaluation remain part of manual verification.

### Workspace controls

The workspace header owns one primary dialog at a time. Search and the keyboard shortcut open the same palette. Bell and avatar open compact dialogs aligned to the top right with the same theme-aware surface, opacity fallback, and constrained scrolling. Material handles the focus trap, Escape, and backdrop dismissal. The header restores focus only to usable elements and closes transient state on route or identity change. Sign-out confirmation follows the account panel after it closes. The global theme control remains in the header, and account appearance changes use that same ThemeService.

The command catalog adapts the typed navigation registry and adds supported account, workspace, notification, and appearance actions. Unavailable entries have no execution action. Filtering runs on query and catalog changes. Result buttons support native Tab and Enter, with arrows as an additional way to move between executable results. The search field receives initial focus. Use the current roles through the shared registry policy. Real authorization belongs in a backend if one is added.

Notification items expose category, first-observed time, and read state in text. The bell exposes the unread count by name and through a polite announcement. Read state and history use the workspace route's browser-local store keyed by demo identity. Only catalog IDs are written for search topics and history. The saved setup notice can open the existing configuration summary. Future modules can contribute implemented registry entries, commands, and typed notification events when their routes and data exist.

### Dashboard charts

Use the shared enterprise chart component for trusted line, donut, and horizontal bar data. Keep short labels, visible captions, and textual legends. Each chart has a keyboard-accessible data table and an empty or rendering fallback. Canvas plots inherit the document theme tokens and update in place when the resolved theme changes. Motion follows the operating system preference. The [dashboard architecture](DASHBOARD_ARCHITECTURE.md) defines the data and display contracts.

### Executive dashboard

Use a nonsticky section index beneath the welcome banner. The dashboard keeps project health, status, and priority labelled separately. Small distributions and financial comparisons use visual bars with exact values in text. Reserve ECharts for the trend, health, and workload plots, with keyboard-accessible data tables. Project summaries use native disclosures. Responsive grids wrap summaries independently and the department table scrolls inside a named region.

### Operational dashboard

Use a labelled table with native date buttons for compact calendar previews and a separate selected-day list. Indicate the snapshot and selected date in text-accessible states. Keep deadline, workload, and activity controls local to their sections. Use native disclosures for read-only details, semantic status labels, and scrollable table regions with accessible names. Operational capacity bars use the same theme tokens as executive charts and include exact numeric text.

### Dashboard global filters

Use a collapsible filter panel above the KPI grid, with labelled controls, a visible active count, individually removable chips and one matched-results announcement. Keep invalid date input next to its error and use the existing destructive confirmation for saved-view removal. Scope labels distinguish history dates from snapshot capacity and deadlines. Filter controls wrap independently of the workspace header, and chart and operational controls retain their existing theme and focus patterns.

## Building application pages

The Phase 3A landing page composes a hero carousel, original illustrations, feature grids, product tabs, workflow diagrams, FAQs, testimonials, and calls to action. Login and registration can reuse the field and feedback patterns, and onboarding can reuse the validated stepper. Implement authentication and submission behavior in their respective features.

Check new compositions at 320, 375, 768, 1024, 1440, and 1920 px in both themes. Include text zoom, focus order, validation, reduced motion, and overlays.
