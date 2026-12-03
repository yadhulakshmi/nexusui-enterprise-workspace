# Phase 9 documents, activity, settings and help

## Document library

`/workspace/documents` provides grid and table views, search, project and folder filtering, favorites and an archive view. Document detail uses `/workspace/documents/:documentId`. Projects link to their filtered documents and activity. Current documents, saved report names and allowed help articles are searchable from the command palette. Search indexes document metadata and omits content.

The library supports folder creation, renaming, moving and confirmed deletion when empty. Parent cycles and duplicate sibling names are blocked. Administrators and Project Managers edit documents and archive or restore them. Administrators can permanently delete an archived document. Team Members can read and download text and mark favorites. Retained versions include timestamp, content and author. Restoring a version saves another revision. Five prior content versions per document are retained.

Imports accept UTF-8 TXT and CSV up to 64 KiB. File extension, declared type, size, UTF-8 decoding and common disguised formats are checked. Imported content is always shown as interpolated plain text and downloaded as text. Binary attachments, binary preview and IndexedDB storage are outside this implementation. Client checks are limited validation.

Documents, folders, saved report configurations and module activity use the identity-scoped `nexusui.workspace-library.v1.<email>` key. Limits are 768 KiB serialized UTF-8, 75 folders, 50 documents, 30 reports and 150 module events. The repository remains on schema 3 and keeps its readers for schema 1 and 2. Writes validate before publishing. Malformed library records open a read-only empty view with a notice. Writes are blocked to keep the original browser record intact. Identity switches clear document drafts and pending imports are discarded when their route or identity changes. Archived projects keep their detail links. When the related project is missing, the document retains its association and shows an unavailable-project message. Storage is browser-local and uses last-write-wins across tabs.

## Activity and notifications

`/workspace/activity` merges current enterprise audit history and local module history, with category, actor, project and UTC date filters. Event disclosures show actor, timestamp and an applicable route. Financial, resource and timesheet events keep their restrictions.

The activity page and existing header notification center use the same read state. Project, task and timesheet notices derive from committed operations and retain stable IDs across refreshes. Welcome and setup notices remain available. Notification category toggles affect this local browser. Read states are kept when a category is disabled. Document operations appear in activity history.

## Settings and support

`/workspace/settings` exposes the demo account role, immutable email, theme and supported local notification preferences. Theme uses the shared Light, Dark and System controls. A link opens existing My Tasks work-profile selection. Administrators can edit the completed onboarding workspace name, description, methodology and accent, export a sanitized demo summary, or confirm a reset of the current enterprise dataset. Reset keeps setup, preferences, saved reports and document text. References to records removed by reset may become unavailable. Preference clearing targets the current identity's board, portfolio and recent navigation keys.

`/workspace/help` and `/workspace/help/:articleSlug` provide role-aware articles, search, categories, contextual module links and a getting-started checklist. The support form validates fictional input and records a bounded local submission marker. Message content and contact details are omitted from storage. The workflow stays local to the browser.

## Verification

Use the README commands, then check document versioning, archive and role access, local storage failure, notification history, preference persistence, workspace update and confirmed reset with only fictional records. Verify keyboard focus, narrow layouts, reduced motion and Light, Dark and System. The [architecture guide](DASHBOARD_ARCHITECTURE.md#phase-10-operation-boundary) describes the existing in-process boundary and future HTTP integration.
