# NexusUI development guidelines

NexusUI is an independent frontend portfolio project for enterprise workspace and project intelligence. Build an original, accessible, responsive Angular application in approved phases. JSON Server is planned for later mock REST integration.

## Approved stack

- Node.js 18.20.3, npm and npx 10.7.0.
- Angular 16.2.12, Angular CLI and Angular build tooling 16.2.16.
- Angular Material and CDK 16.2.14, TypeScript 5.1.6, RxJS 7.8.2, and Zone.js 0.13.3.
- SCSS, Jasmine Core 4.6.1, and Karma 6.4.4 with ChromeHeadless for one-shot verification.

## Architecture and conventions

- Bootstrap with NgModules. Use standalone components where appropriate and lazy-load feature routes as they are implemented.
- Keep app-wide services, guards, interceptors, models, and utilities in `core/`. Keep reusable components, directives, pipes, and UI in `shared/`. Keep the header, mega menu, footer, and public and workspace shells in `layout/`. Use `store/` for cross-feature state and `features/` for domain-specific code.
- Follow the existing two-space indentation and single quotes. Use strict TypeScript and Angular template checking, explicit domain types, and small components with focused responsibilities. Clean up subscriptions using Angular lifecycle APIs or the async pipe where appropriate.
- Import Material and CDK modules where their features need them. Use the Phase 2A tokens under `src/styles/` and the Material 16 Sass theme. Emit Material core once and scope dark component colors to the document theme so CDK overlays inherit them.

## Accessibility and responsive design

- Target WCAG 2.2 AA. Use semantic HTML, accessible names, keyboard navigation, visible focus, sufficient contrast, and reduced-motion support. Provide keyboard and touch access to interactions that also support hover.
- Use flexible layouts and content-driven breakpoints. Check narrow mobile, tablet, and desktop widths, including text zoom and keyboard use.

## Testing and phased delivery

- Keep existing Jasmine tests passing. Cover changed behavior and regressions with focused tests. Run the production build and the one-shot ChromeHeadless suite before marking runtime verification complete.
- Work within the approved phase. Review source and configuration changes, report actual verification results and pending checks, then wait for approval before starting the next phase.
- Keep the approved dependencies and lockfile intact. Obtain approval before installing, adding, or changing packages. Avoid automated dependency fixes.
- Keep secrets and sensitive data out of source and fixtures. Use Angular bindings and sanitization, avoid bypassing security APIs, and keep the development server on loopback. Respect workspace and system permission boundaries.

## Windows PowerShell

Set the PATH in each terminal before using npm, npx, or the Angular CLI. Verify the Node.js and npm versions before continuing.

```powershell
$env:PATH = "$env:APPDATA\nvm\v18.20.3;$env:PATH"
node --version
npm.cmd --version
```

Keep the PATH change process-local and preserve the global Node.js and Angular CLI installations. If Codex encounters an execution restriction, continue authorized source edits and static review. The user runs the blocked verification commands in VS Code PowerShell. Record runtime checks as pending until the output is available.
