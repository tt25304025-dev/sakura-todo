# 0006. Use the Vite+ toolchain with pnpm

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

The project needs a dev server, bundler, formatter, linter, type-aware checks, and test runner. Maintaining separate tools for each adds configuration overhead and version drift.

## Decision

Use Vite+ (`vp`) for install, dev, build, test, lint, and format. Use pnpm 12.28.0, pinned in `package.json` through `devEngines`. Keep `vp check` as the single quality gate, with `tsc -p .` run separately because `vp check` does not replace the project's build-time typecheck.

## Consequences

- One CLI covers most tasks, which simplifies the README and CI.
- The workflow depends on Vite+ being installed through `voidzero-dev/setup-vp`, pinned to an exact release (`v1.22.1`).
- `npx tsc` fails under the `devEngines` pnpm requirement, so the documented typecheck command is `./node_modules/.bin/tsc -p .`.
- Dependency upgrades must go through the Vite+ catalog in `pnpm-workspace.yaml`.
