# Sakura Todo

A dark-first, dashboard-style task manager built with TypeScript, Vite+, and GSAP. Tasks have priorities, due dates, drag-to-reorder, and analytics. Everything persists in the browser's `localStorage`, so the app works without an account or a backend.

**Live demo:** <https://todo.rttthushan.workers.dev>

**Repository:** <https://github.com/tt25304025-dev/sakura-todo>

[![CI](https://github.com/tt25304025-dev/sakura-todo/actions/workflows/ci.yml/badge.svg)](https://github.com/tt25304025-dev/sakura-todo/actions/workflows/ci.yml)

## Screenshots

| Desktop dashboard (dark)                                                         | Desktop dashboard (light)                                                          |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| ![Desktop dashboard in dark theme](docs/screenshots/desktop-dashboard-dark.webp) | ![Desktop dashboard in light theme](docs/screenshots/desktop-dashboard-light.webp) |

| Analytics                                          | Settings                                         |
| -------------------------------------------------- | ------------------------------------------------ |
| ![Analytics view](docs/screenshots/analytics.webp) | ![Settings view](docs/screenshots/settings.webp) |

| Tablet (820 px)                                          | Mobile (390 px)                                          |
| -------------------------------------------------------- | -------------------------------------------------------- |
| ![Tablet layout](docs/screenshots/tablet-dashboard.webp) | ![Mobile layout](docs/screenshots/mobile-dashboard.webp) |

The screenshots were captured from the deployed site with seeded sample tasks. See [`docs/TESTING.md`](docs/TESTING.md) for how they were produced.

## Features

- **Tasks:** add, edit (double-click, Enter to save, Escape to cancel), complete, and delete tasks. Clear all completed tasks in one action.
- **Priorities:** low, medium, or high, with a default set in Settings.
- **Due dates:** optional. Labels show "Today", "Tomorrow", or a short date. Overdue tasks are counted in Analytics.
- **Filters:** My Tasks, Today, Upcoming, and Completed, plus per-priority filters in the sidebar.
- **Sorting and reordering:** sort by manual order, priority, or due date. Drag the grip handle to reorder tasks in the unfiltered, manual view.
- **Dashboard widgets:** total, active, and completed counts; overall progress ring; a seven-day productivity strip; and a "Today's Focus" panel showing the next three open tasks by due date.
- **Analytics view:** completion rate, completed, active, and overdue counts, a seven-day completion chart, and open tasks by priority.
- **Settings:** display name (shown in the greeting), default priority, a celebration toggle for finishing the last open task, and a guarded "Delete all tasks" action.
- **Theme:** dark (default) and light, persisted per browser, with a View Transitions animation when supported.
- **Cross-tab sync:** changes made in one tab appear in other open tabs of the same browser.
- **Motion:** GSAP entrance animations, mascot animations, count-up numbers, and canvas-based sakura petals and confetti. All of it is disabled when the system requests reduced motion.

## Technology stack

| Area              | Technology                                                                 |
| ----------------- | -------------------------------------------------------------------------- |
| Language          | TypeScript (strict mode)                                                   |
| Build and tooling | Vite+ (`vp`), built on Vite and Rolldown; Oxlint and Oxfmt via `vp check`  |
| Testing           | Vitest (through `vp test`)                                                 |
| Animation         | GSAP 3 (no-charge standard license)                                        |
| Styling           | Hand-written CSS with custom properties, glass surfaces, and media queries |
| Hosting           | Cloudflare Workers with Static Assets (Free plan)                          |
| CI                | GitHub Actions with `voidzero-dev/setup-vp`                                |
| Package manager   | pnpm 12 (pinned by `devEngines` in `package.json`)                         |

The app has no UI framework and no runtime dependencies other than GSAP.

## System architecture

```mermaid
flowchart LR
    subgraph Browser
        App["Sakura Todo<br/>TypeScript SPA + GSAP"]
        Store[("localStorage<br/>todo-app.tasks.v1<br/>todo-app.settings.v1<br/>todo-app.theme")]
        App <--> Store
    end
    Dev["Developer"] -->|"vp build, wrangler deploy"| CF
    CF["Cloudflare Workers<br/>Static Assets"] -->|"HTML, JS, CSS, WebP, PNG<br/>+ security headers"| App
    GH["GitHub Actions CI<br/>check, typecheck, test, build"] -. "on push and PR" .-> Dev
```

A fuller description, including the state model and the data flow, is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Project structure

```text
todo-app/
├── .github/workflows/ci.yml   # CI: check, typecheck, test, build
├── docs/
│   ├── ARCHITECTURE.md        # Technical design
│   ├── DEPLOYMENT.md          # Cloudflare deployment and maintenance
│   ├── PROJECT_REPORT.md      # Objectives, implementation, lessons learned
│   ├── TESTING.md             # Test results and verification evidence
│   ├── USER_GUIDE.md          # How to use the application
│   └── screenshots/           # Optimised WebP screenshots
├── public/                    # Copied to dist/ unchanged
│   ├── _headers               # Security headers for Cloudflare
│   ├── favicon.svg
│   ├── robots.txt
│   └── images/                # Background, mascots, social image
├── src/
│   ├── main.ts                # UI shell, state, events, rendering
│   ├── todo.ts                # Task model and pure operations; persistence
│   ├── todo.test.ts           # Unit tests for todo.ts
│   ├── settings.ts            # Preferences and greeting
│   ├── theme.ts               # Theme resolution and application
│   ├── effects.ts             # Sakura and confetti canvases, counters, rings
│   ├── mascots.ts             # Mascot GSAP animations
│   └── style.css              # All styles
├── index.html                 # Document shell and metadata
├── wrangler.jsonc             # Cloudflare Worker (static assets) configuration
├── vite.config.ts             # Vite+ configuration (lint, format, staged checks)
├── pnpm-workspace.yaml        # Catalog and build-script allowlist
├── CHANGELOG.md
└── AGENTS.md                  # Contributor and agent guidance
```

## Requirements

- **Node.js 24** (the version used in CI).
- **pnpm 12.28.0**, the version named in `package.json` under `devEngines`.
- **Vite+ (`vp` CLI).** Install it by following <https://viteplus.dev/guide/>.
- A modern browser with `localStorage`, ES2020 modules, and Canvas support.

## Local development

```bash
vp install          # install dependencies
vp dev              # start the dev server (or: vp run dev)
```

Open the URL that Vite prints, usually <http://localhost:5173>.

## Build, test, and quality commands

| Purpose                                   | Command                                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Install dependencies                      | `vp install`                                                                                    |
| Format, lint, and type-aware checks       | `vp check`                                                                                      |
| Typecheck only                            | `./node_modules/.bin/tsc -p .` (`npx tsc` does not run under the `devEngines` pnpm requirement) |
| Unit tests                                | `vp test`                                                                                       |
| Production build (typecheck, then bundle) | `vp run build` (or `vpr build`)                                                                 |
| Preview the production build locally      | `vp preview`                                                                                    |

`vp check --fix` applies formatting and auto-fixable lint rules. A staged-files hook runs `vp check --fix` before each commit.

Current results are recorded in [`docs/TESTING.md`](docs/TESTING.md).

## Cloudflare deployment

The app is deployed to a Worker named `todo` on the Cloudflare Free plan. Deployment uploads the contents of `dist/`:

```bash
vp run build                              # produce dist/
./node_modules/.bin/wrangler login        # one-time, interactive
./node_modules/.bin/wrangler deploy       # upload dist/ to the todo Worker
```

`wrangler.jsonc` sets the static assets directory to `./dist` and enables single-page-application fallback. The full procedure, including verification and maintenance, is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Data persistence and localStorage architecture

| Key                    | Contents                                           | Written when    |
| ---------------------- | -------------------------------------------------- | --------------- |
| `todo-app.tasks.v1`    | JSON array of tasks                                | Any task change |
| `todo-app.settings.v1` | Display name, default priority, celebration toggle | Settings change |
| `todo-app.theme`       | `"dark"` or `"light"`                              | Theme switch    |

- Storage access is wrapped. If `localStorage` is unavailable or rejects writes, the app keeps working in memory for the current page session.
- Stored data is validated on load. Corrupt JSON yields an empty list. Invalid entries are dropped, and missing fields from older versions are filled with defaults.
- The `.v1` suffix marks the storage shape version. A future incompatible change should bump it and handle the old shape.
- A `storage` event listener synchronises tasks across tabs in the same browser.
- Data is per browser and per origin. It is not synced between devices and is lost if site data is cleared.

## Responsive design and accessibility

**Responsive layout.** The dashboard uses a three-column grid on wide screens. The layout collapses at 1280 px, 960 px, and 640 px. The top navigation becomes static below 960 px, and touch devices receive adjusted hit targets. Horizontal page overflow was measured at 1440, 1280, 820, and 390 px and found to be zero (see [`docs/TESTING.md`](docs/TESTING.md)).

**Accessibility.**

- Semantic landmarks (`main`, `aside`, `header`) and labelled controls, including `aria-label` on icon-only buttons and `aria-pressed` on toggles.
- The task list is an `aria-live="polite"` region, so updates are announced.
- Focus-visible styles, keyboard support for editing (Enter and Escape), and the `<noscript>` message.
- `prefers-reduced-motion: reduce` disables the sakura canvas, confetti, GSAP tweens, and view transitions, and a global CSS rule shortens remaining CSS animations.

**Known accessibility gaps.** Task reordering is pointer-only; there is no keyboard alternative. The light theme's priority labels have low contrast, and a formal WCAG contrast audit has not been run. See [Known limitations](#known-limitations).

## Security considerations

- **No secrets in the client.** The repository contains no API tokens, credentials, or environment files. Cloudflare authentication lives in the local Wrangler login and is never committed.
- **Untrusted text.** Task text is written with `textContent` and `setAttribute`. Settings values inserted into markup are escaped.
- **Security headers.** `public/_headers` sets a Content-Security-Policy (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy, and a restrictive Permissions-Policy.
- **Known CSP trade-off.** `style-src 'unsafe-inline'` is required because GSAP and some components set inline `style` attributes at runtime.
- **No third-party requests.** Scripts, images, and fonts are all same-origin. The app does not use analytics or external CDNs.
- **Data at rest.** Tasks are stored unencrypted in the browser. Do not store sensitive information in the app.
- **WAF.** Custom WAF rules cannot be attached to `workers.dev` hostnames. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the implications.

## Known limitations

- **Single browser only.** Data is not synced across devices or browsers and can be lost by clearing site data.
- **No undo.** Deleting a task, clearing completed tasks, and "Delete all" are permanent. "Delete all" asks for confirmation; the other actions do not.
- **Pointer-only reordering.** Drag-to-reorder has no keyboard equivalent.
- **Light-theme contrast.** Some priority labels in the light theme are lower in contrast than WCAG AA recommends. This has been observed visually but not measured.
- **Narrow mobile filter row.** On very narrow screens the sidebar's filter row scrolls horizontally, and the "Upcoming" label can be partly clipped.
- **Browser coverage.** Verified in Chromium only. Safari and Firefox have not been tested, although focus handling was written with those browsers in mind.
- **No automated end-to-end tests.** Unit tests cover the logic in `todo.ts`. Browser behaviour was checked manually.
- **Emoji rendering.** The greeting uses an emoji, which depends on the platform's emoji font; some headless environments show a placeholder box.
- **No project licence yet.** The repository does not yet contain a licence file. Until one is chosen, the code is not licensed for reuse.

## Third-party licenses and asset credits

| Component                                                        | Version  | License                           | Notes                                                                                               |
| ---------------------------------------------------------------- | -------- | --------------------------------- | --------------------------------------------------------------------------------------------------- |
| GSAP (`gsap`)                                                    | 3.15.1   | GSAP Standard "no charge" license | Free for this use. It is not an OSI open-source license. Terms: <https://gsap.com/standard-license> |
| Vite+ (`vite-plus`)                                              | 1.8.0    | MIT                               | Build and tooling                                                                                   |
| `@voidzero-dev/vite-plus-core` (Vite core, via the pnpm catalog) | 8.3.8001 | MIT                               | Bundler                                                                                             |
| Wrangler (`wrangler`)                                            | 4.172.1  | MIT OR Apache-2.0                 | Cloudflare deployment (development dependency)                                                      |
| TypeScript                                                       | 7.0.2    | Apache-2.0                        | Type checking (development dependency)                                                              |

**Assets.**

- `public/images/bg-fuji.png` (background), `public/images/robot-mascot.webp`, and `public/images/samurai-robot.webp` (mascots) were supplied by the project owner for this app. Their original source and licence have **not** been verified. Confirm you have the right to publish them before making the repository public, or replace them.
- `public/images/og-image.jpg` is derived from `bg-fuji.png` (cropped and resized) and carries the same licensing status.
- `public/favicon.svg` and all UI icons are original SVG drawings created for this project.
- No font files are loaded. The font stack names Inter first and falls back to locally installed system fonts.

## Author

Thushan. Built as a portfolio project for demonstrating a production-quality TypeScript front-end, testing, documentation, and Cloudflare deployment.

## Further documentation

- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md): using the app
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): technical design
- [`docs/TESTING.md`](docs/TESTING.md): test and verification results
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md): deployment and maintenance
- [`docs/PROJECT_REPORT.md`](docs/PROJECT_REPORT.md): project report and lessons learned
- [`docs/SECURITY.md`](docs/SECURITY.md): security review and open findings
- [`docs/adr/`](docs/adr/README.md): architecture decision records
- [`CHANGELOG.md`](CHANGELOG.md): development history
