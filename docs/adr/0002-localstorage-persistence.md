# 0002. Persist data in localStorage with no backend

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

Tasks must survive a page reload. The app has no accounts, no requirement to sync across devices, and no budget for a database or server.

## Decision

Store tasks, settings, and theme in `localStorage` under versioned keys: `todo-app.tasks.v1`, `todo-app.settings.v1`, and `todo-app.theme`. Validate data on load, fill missing fields with defaults, and drop malformed entries. Wrap all storage access so failures degrade to in-memory operation.

## Consequences

- No server cost, no authentication, and no personal data held by the project.
- Data is per browser and per origin. It does not sync across devices and is lost when site data is cleared.
- Storage is limited to roughly 5 MB per origin, and the app does not check quota. This is acceptable for a task list of the expected size.
- Data is unencrypted at rest. Users should not store sensitive information.
- The `.v1` suffix allows a future incompatible shape to be handled by bumping the version and migrating.
- The `storage` event keeps open tabs of the same browser in sync.

## Related

- [ADR 0005](0005-csp-allows-inline-styles.md) for the security headers that protect this data from injected scripts.
