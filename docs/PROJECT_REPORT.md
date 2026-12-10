# Project Report: Sakura Todo

**Status:** Deployed and functional. Final publishing tasks are described in section 8.
**Live site:** <https://todo.rttthushan.workers.dev>
**Date of report:** 2026-12-10

## 1. Objectives

1. Build a simple, reliable task manager that supports adding, editing, deleting, and completing tasks.
2. Persist tasks in the browser without a backend.
3. Deliver a clean, responsive interface, then raise it to a polished dashboard design that matches an agreed reference.
4. Deploy to Cloudflare Workers on the Free plan, with no paid services.
5. Package the project as a portfolio piece: documented, tested, accessible, and continuously checked.

## 2. Requirements

### 2.1 Functional

| ID  | Requirement                        | Status                                                               |
| --- | ---------------------------------- | -------------------------------------------------------------------- |
| F1  | Add a task                         | Implemented                                                          |
| F2  | Edit a task's text                 | Implemented (double-click or edit icon; Enter saves, Escape cancels) |
| F3  | Delete a task                      | Implemented                                                          |
| F4  | Complete and uncomplete a task     | Implemented                                                          |
| F5  | Persist tasks in `localStorage`    | Implemented, with validation and migration of older data             |
| F6  | Priorities, due dates, and filters | Implemented                                                          |
| F7  | Reorder tasks                      | Implemented for pointer input in the unfiltered manual view          |
| F8  | Analytics and settings             | Implemented                                                          |
| F9  | Light and dark themes              | Implemented                                                          |
| F10 | Cross-tab synchronisation          | Implemented                                                          |

### 2.2 Non-functional

| ID  | Requirement                                         | Status                                              |
| --- | --------------------------------------------------- | --------------------------------------------------- |
| N1  | Responsive layout from phone to desktop             | Verified at 390, 820, 1280, and 1440 px widths      |
| N2  | Respect reduced-motion preference                   | Verified: zero running animations when emulated     |
| N3  | Reliable under storage failure                      | Unit-tested: writes that throw do not crash the app |
| N4  | Safe rendering of user text                         | Implemented with `textContent` and escaping         |
| N5  | Free hosting with no paid services                  | Implemented on Cloudflare Workers Free plan         |
| N6  | Automated quality gate                              | Lint, typecheck, unit tests, and build, run in CI   |
| N7  | Documentation sufficient to build, test, and deploy | Provided in `docs/` and the README                  |

## 3. Implementation

### 3.1 Architecture

The application is a single-page TypeScript app with no UI framework. Pure task logic lives in `src/todo.ts`, which has no DOM dependency and is covered by unit tests. The DOM, events, and rendering live in `src/main.ts`. Visual effects (canvas and GSAP) and mascot animations sit in separate modules. The full design is in [`ARCHITECTURE.md`](ARCHITECTURE.md).

### 3.2 Key decisions

- **No framework.** The scope is one screen with a small set of views. A framework would add weight and abstraction without a corresponding benefit.
- **Pure core, impure shell.** Each task operation returns a new array. This makes the logic straightforward to test and keeps the rendering path simple: change state, save, render.
- **Client-only persistence.** `localStorage` avoids backend costs and privacy obligations. The trade-off is that data is per browser (section 6).
- **Static hosting.** Cloudflare Workers Static Assets serves the built bundle, so the deployment has no server code to maintain.
- **Vite+ toolchain.** A single CLI handles install, lint, format, test, and build.
- **GSAP for motion.** It provides timelines and easing for the entrance and mascot animations, and its licence permits this use (see the README).

### 3.3 Feature development

The work progressed in four stages:

1. **Core todo app.** Add, edit, delete, complete, and persistence, with unit tests for the task logic.
2. **Dashboard redesign.** A three-panel layout with summary cards, priorities, due dates, filters, drag-to-reorder, analytics, settings, and both themes. Visual changes were checked against a reference screenshot.
3. **Mascot artwork.** Two transparent WebP mascots were added with GSAP entrance, float, hover, and celebration animations. The artwork was cropped and converted to WebP with `sharp` to reduce its size.
4. **Deployment and publishing.** Cloudflare deployment, security headers, social metadata, CI, and documentation.

## 4. Challenges and solutions

### 4.1 Edit save lost focus in Safari and Firefox

**Problem.** When a user clicked Save or Cancel during inline editing, the input lost focus on `blur` before the click fired, so the edit was discarded or saved inconsistently.

**Solution.** Save and Cancel call `preventDefault` on `mousedown` and `pointerdown`. This stops the input from losing focus before the click completes.

**Status.** Verified in Chromium. Not yet tested in Safari or Firefox (section 7).

### 4.2 Mascot invisible after redesign

**Problem.** The robot mascot did not appear. The main entrance timeline animated `.robot` with a `from` tween, and a separate mascot initialiser animated the same element. The two conflicted.

**Solution.** The `from` tween was removed from the entrance timeline, leaving the mascot module as the single owner of the mascot's animation.

**Lesson.** Assign each element's animation to one owner. Two timelines touching the same properties make the result unpredictable.

### 4.3 Mascot too large and cropped

**Problem.** The robot's height exceeded its container, and parts were cut off.

**Solution.** The container and image were resized (`.robot` to 176 × 210 px, image height 200 px), and the artwork was cropped to its opaque bounds before conversion.

### 4.4 Horizontal scrolling on desktop

**Problem.** The live desktop page was 20 px wider than the viewport. The decorative robot glow, an absolutely positioned element, extended past the right edge.

**Solution.** `overflow-x: clip` on the layout grid removes decorative overflow without changing the visible design.

**Lesson.** Measure `scrollWidth` against the viewport after each visual change. The problem had passed an earlier check and reappeared with later changes.

### 4.5 Reduced-motion verification

**Problem.** The first verification attempt appeared to show a running animation under reduced motion. The cause was that the emulation was not applied: the `agent-browser` subcommand used was rejected, and the page had loaded without the preference.

**Solution.** The emulation was set with the correct command and confirmed with `matchMedia` before measuring. The corrected run showed zero running animations and zero sparks.

**Lesson.** Confirm that a test condition is in effect before reading the result.

### 4.6 Accidental change to the account's Workers subdomain

**Problem.** While probing which subdomain names were free, a destructive API request was sent to the account's `workers.dev` subdomain. This briefly took the existing Worker offline.

**Solution.** The subdomain was restored with a follow-up API call, and the Worker was back online within a few minutes. The account subdomain was then changed through the Cloudflare dashboard, which the API did not allow.

**Lesson.** Probing for availability must use read-only requests. Destructive endpoints should never be called to test a hypothesis, and changes to account-wide settings belong in the dashboard, where they are easier to review. The deployment guide notes that the subdomain is shared by every Worker on the account.

### 4.7 Build and tooling setup

- **pnpm build-script allowlist.** The install failed with `ERR_PNPM_IGNORED_BUILDS` for `esbuild` and `workerd`. The `pnpm-workspace.yaml` file gained an `allowBuilds` list, because `onlyBuiltDependencies` was not accepted by pnpm 12.
- **Typecheck command.** `npx tsc` fails under the `devEngines` pnpm requirement, so the project's documented typecheck uses `./node_modules/.bin/tsc -p .`.
- **Headless browser libraries.** Chromium needed system libraries that were not installed. They were extracted to a local directory and loaded through `LD_LIBRARY_PATH`, which avoided system-wide changes.

### 4.8 Icons and typing

A typecheck error arose because the SVG ring element was not an `HTMLElement`. The `$` helper's generic type was widened to `Element`. Unused variables and an unused icon reference were removed.

## 5. Results

- **Automated checks.** `vp check`, typecheck, 21 unit tests, and the production build all pass.
- **Live site.** Page, assets, security headers, and SPA fallback verified over HTTP. Browser flows verified on the live site, including completion effects and persisted state.
- **Responsiveness.** No horizontal overflow at the four widths tested.
- **Reduced motion.** Zero running animations when emulated.

Full details are in [`TESTING.md`](TESTING.md).

## 6. Known limitations

- Data is per browser, not synced, and lost if site data is cleared.
- Reordering is pointer-only.
- Light-theme contrast has not been measured against WCAG and appears low for some priority labels.
- The mobile sidebar filter row clips the "Upcoming" label.
- Only Chromium has been tested for browser behaviour.
- No automated end-to-end tests exist, and the unit tests cover only `todo.ts`.
- The mascot and background artwork were supplied for the project, and their licences have not been verified.
- The project has no licence file yet.

## 7. Verification gaps

- Safari and Firefox behaviour, including the edit-save fix.
- Screen reader and keyboard-only testing.
- Light-theme and general contrast measurement.
- Lighthouse or other performance and accessibility audits.
- Physical touch devices.
- Cross-tab synchronisation with two live tabs.
- A first run of the CI workflow on GitHub.

## 8. Publishing status

The project is ready for publication once the following are complete: the repository is created and pushed, the GitHub description, topics, and website link are set, and the first CI run passes. Those steps depend on GitHub authentication, which must be provided by the owner.

## 9. Lessons learned

1. **Measure, do not assume.** Overflow, reduced-motion, and deployment results were all checked by measurement. Two early conclusions were wrong until measured.
2. **Give each element one animation owner.** Conflicting tweens produced an invisible mascot that looked like a rendering bug.
3. **Keep the logic pure.** Separating task operations from the DOM made tests possible without a browser and made regressions easy to isolate.
4. **Treat storage as unreliable.** Wrapping every `localStorage` access and validating loaded data costs little and removes a whole class of crashes.
5. **Make destructive operations deliberate.** The accidental subdomain change showed that availability checks must be read-only. Account-wide changes should go through the dashboard.
6. **Verify the verification.** A test that never applied its condition (reduced motion) looked like a pass until it was checked.
7. **Document what was not done.** Stating untested browsers and unmeasured contrast is more useful than implying full coverage.

## 10. References

- [`README.md`](../README.md): overview, setup, and licences
- [`ARCHITECTURE.md`](ARCHITECTURE.md): technical design
- [`TESTING.md`](TESTING.md): test results
- [`DEPLOYMENT.md`](DEPLOYMENT.md): deployment and maintenance
- [`USER_GUIDE.md`](USER_GUIDE.md): usage
- [`../CHANGELOG.md`](../CHANGELOG.md): history
