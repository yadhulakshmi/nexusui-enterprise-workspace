# Security and deployment

NexusUI is an independent Angular portfolio application for synthetic data. Use it on loopback in a controlled development environment. Publishing reviewed source on GitHub is distinct from hosting a publicly accessible running application. **Public live deployment is blocked** pending dependency remediation, stack modernization, and fresh verification.

## Last supplied audit

| Scope and point in project history | Moderate | High | Total |
| --- | ---: | ---: | ---: |
| Production dependencies after the ECharts 6.1.0 upgrade | 6 | 4 | 10 |

The previous ECharts advisory was absent from that supplied production audit after the upgrade. The remaining findings are unresolved. These figures are historical, and Phase 12 did not run a fresh audit. A build or passing test suite does not establish dependency security.

From the repository root, with the documented terminal-local Node.js PATH, run the following read-only audit commands manually and retain their summaries for comparison.

```powershell
npm.cmd audit
npm.cmd audit --omit=dev
```

Review affected production and development dependency paths before choosing upgrades. Avoid automated audit fixes. Use `npm.cmd start -- --host 127.0.0.1` for local development and close the server when finished.

## Source safeguards and boundaries

- **Demo accounts.** The preset password is deliberately public. The login and recovery screens simulate UI flows. Browser session state contains fictional account information and role data. The role checks in routes and domain operations illustrate permitted workflows. Actual authentication and authorization would require a trusted server.
- **Local storage.** Enterprise and library records are keyed by demo identity and validated before publishing. Unreadable records stay in storage and the fallback is read-only. A confirmed, administrator-only dataset reset targets the current enterprise key and retains setup, preferences, reports and documents. Browser-local data is accessible to code running on the same origin and is subject to browser storage limits and last-write-wins behavior across tabs.
- **Document rendering.** Imports accept bounded UTF-8 TXT and CSV files after extension, MIME, size, and text validation. Content is rendered through Angular text bindings and downloads as plain text. These checks are not malware scanning. Use only fictional content.
- **Reports and charts.** CSV exports quote text and neutralize formula-like prefixes while preserving numeric values. Reporting and export paths enforce the demo role and allowed columns. ECharts uses selective dynamic imports and rich-text tooltips.
- **Publication hygiene.** Review the exact staged file list for private keys, tokens, registry credentials, environment files, unpublished organizational material, and local paths. Keep generated output and browser data out of the source repository. Review source and asset rights before selecting a license.

## Modernization before live deployment

Choose a supported Node.js and Angular target, then plan framework and tooling upgrades together with Material, CDK, TypeScript, and RxJS compatibility. Review the new dependency tree, rerun full and production audits, and address the remaining findings. Re-run the production build, ChromeHeadless suite, route checks, and browser checks of keyboard behavior, storage recovery and accessibility. Reassess hosting and authorization separately if future work introduces a backend or any real data.
