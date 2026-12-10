# Changelog

All notable changes to this project are recorded here. Entries are grouped by release and listed newest first. Commit hashes refer to the `main` branch.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The project has no formal version tags yet; the package version in `package.json` is `0.0.0`.

## [Unreleased]

### Added

- Professional documentation: README, architecture, testing, deployment, user guide, project report, and this changelog.
- Dashboard screenshots (dark, light, analytics, settings, tablet, and mobile) in `docs/screenshots/`.
- Social sharing metadata: Open Graph and Twitter card tags, plus a 1200 × 630 share image.
- `public/robots.txt` allowing all crawlers.
- `public/_headers` with a Content-Security-Policy, framing protection, `nosniff`, a referrer policy, a permissions policy, and cross-origin opener isolation.
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) running format and lint checks, typecheck, unit tests, and the production build on pushes to `main` and on pull requests. It does not deploy.
- Replacement favicon (`public/favicon.svg`) and a `<noscript>` message.

### Changed

- Visible brand name changed from "Todo App" to "Sakura Todo" to match the page title.
- `.wrangler/` is excluded from Git.

### Removed

- Unused icon sprite `public/icons.svg`.

### Fixed

- The desktop dashboard scrolled horizontally by about 20 px because the decorative robot glow extended past the layout edge. The layout now clips decorative overflow.

## Development history

### 2026-12-10

- **Initial Todo app** (`f874822`): tasks with add, edit, delete, and complete; localStorage persistence; and a grunge-themed interface.
- **Event handling and empty state** (`01cfd6f`): simplified event handling, improved the empty state, and refactored the rendering code.
- **Dashboard redesign** (`eec17cf`): a dashboard layout with a sidebar, summary cards, a productivity strip, a progress ring, priorities, due dates, drag-to-reorder, Analytics and Settings views, dark and light themes, and a fix for losing focus when saving an edit in Safari and Firefox.
- **Samurai robot mascot** (`d7dfd9b`): mascot artwork with GSAP entrance, float, and hover animations, and celebration animations when a task is completed.
- **Cloudflare Worker name** (`2291721`): renamed the Worker to `do` to obtain a shorter `workers.dev` address.
- **Worker name `todo`** (`32fda99`): renamed the Worker to `todo`, deployed to `todo.rttthushan.workers.dev`, and verified the live site.
- **Metadata, security headers, and CI** (`23cafc5`): added the social metadata, share image, robots rules, security headers, and the CI workflow listed under Unreleased.
- **Brand name** (`8460887`): changed the visible brand to "Sakura Todo".
- **Overflow fix** (`b5835ff`): clipped the decorative robot glow to remove horizontal scrolling on desktop.

The commit messages hold the detailed change list for each entry above.
