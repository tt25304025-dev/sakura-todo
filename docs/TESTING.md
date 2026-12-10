# Testing and Verification

This document records the checks that were actually run against Sakura Todo, with their results, and states what was not tested. Results are dated 2026-12-10 and were produced on a WSL2 Linux host with Node.js 24.22.3 and pnpm 12.28.0. Browser checks ran against the live deployment at <https://todo.rttthushan.workers.dev>.

## 1. Summary

| Check                          | Command                                                | Result                                                                                                  |
| ------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Format, lint, type-aware rules | `vp check`                                             | Pass: no warnings, lint errors, or type errors in 8 files                                               |
| Typecheck                      | `./node_modules/.bin/tsc -p .`                         | Pass (exit 0)                                                                                           |
| Unit tests                     | `vp test`                                              | Pass: 1 file, 21 of 21 tests                                                                            |
| Production build               | `vp build`                                             | Pass: `index.html` 2.06 kB, CSS 24.78 kB (gzip 6.17 kB), JS 106.76 kB (gzip 38.88 kB)                   |
| Live asset availability        | `curl` against the production URL                      | Pass: all listed assets return 200 with the expected content type                                       |
| Security headers on live site  | `curl -I`                                              | Pass: CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` present |
| Horizontal overflow            | Browser: `scrollWidth` vs. viewport width              | Pass at 1440, 1280, 820, and 390 px (after fix, see section 4)                                          |
| Console and page errors        | Browser console and error log                          | None reported during the flows below                                                                    |
| Completion effect              | Browser: complete a task                               | Pass: 9 `.spark` elements created; completed state saved to `localStorage`                              |
| Reduced motion                 | Browser with `prefers-reduced-motion: reduce` emulated | Pass: 0 running animations, 0 sparks after completion                                                   |
| CI workflow                    | YAML parse of `.github/workflows/ci.yml`               | Pass (parses; jobs: `verify`). **Not yet executed on GitHub.**                                          |

## 2. Automated checks

### 2.1 Format, lint, and type-aware checks

```text
$ vp check
pass: Found no warnings, lint errors, or type errors in 8 files (591ms, 8 threads)
```

Before the final formatting fix, `vp check` reported formatting issues in `README.md` and `docs/ARCHITECTURE.md`. `vp check --fix` corrected them, and the second run passed.

### 2.2 Typecheck

```text
$ ./node_modules/.bin/tsc -p .
(exit 0, no output)
```

### 2.3 Unit tests

```text
$ vp test --reporter=verbose
 Test Files  1 passed (1)
      Tests  21 passed (21)
```

The tests are in `src/todo.test.ts`:

| Group                    | Test                                                   |
| ------------------------ | ------------------------------------------------------ |
| `normalizeText`          | trims and collapses whitespace                         |
| `normalizeText`          | rejects blank input                                    |
| task operations          | adds new tasks to the top, incomplete, with a priority |
| task operations          | defaults the priority to medium                        |
| task operations          | ignores empty additions                                |
| task operations          | edits text and ignores blank edits                     |
| task operations          | changes priority                                       |
| task operations          | toggles completion                                     |
| task operations          | deletes a task                                         |
| task operations          | clears only completed tasks                            |
| task operations          | filters by status                                      |
| task operations          | reorders tasks to a target index                       |
| task operations          | clamps out-of-range reorder indexes                    |
| stats                    | summarises counts, progress, and high-priority work    |
| stats                    | returns zeros for an empty list                        |
| localStorage persistence | round-trips tasks                                      |
| localStorage persistence | returns an empty list when nothing is stored           |
| localStorage persistence | recovers from corrupt JSON                             |
| localStorage persistence | migrates tasks saved before priorities existed         |
| localStorage persistence | drops malformed entries but keeps valid ones           |
| localStorage persistence | does not throw when storage rejects writes             |

**Coverage gap.** The tests cover `todo.ts` only. `settings.ts`, `theme.ts`, `effects.ts`, `mascots.ts`, and `main.ts` have no unit tests. Their behaviour was checked in the browser (section 3), not by automated tests. No coverage percentage has been measured.

### 2.4 Production build

```text
$ vp build
dist/index.html                  2.06 kB │ gzip:  0.70 kB
dist/assets/index-CzzGe4Km.css  24.78 kB │ gzip:  6.17 kB
dist/assets/index-DfiF7xIo.js  106.76 kB │ gzip: 38.88 kB
✓ built in 180ms
```

### 2.5 Continuous integration

`.github/workflows/ci.yml` runs `vp check`, `tsc -p .`, `vp test`, and `vp build` on pushes to `main` and on pull requests. The file was parsed as YAML successfully. It has **not** yet run on GitHub, because the repository has not been published. The CI status should be treated as unknown until the first run completes.

## 3. Browser verification (production site)

Browser checks used a headless Chromium instance driven through `agent-browser`. Each check used the production URL and seeded `localStorage` with sample tasks.

### 3.1 Layout and overflow

Horizontal overflow was measured as `document.documentElement.scrollWidth` against `window.innerWidth`.

| Viewport             | Before fix                     | After fix     |
| -------------------- | ------------------------------ | ------------- |
| 1440 × 900 (desktop) | 1460 vs. 1440 (20 px overflow) | 1440 vs. 1440 |
| 1280 × 800           | not measured                   | 1280 vs. 1280 |
| 820 × 1180 (tablet)  | 820 vs. 820                    | 820 vs. 820   |
| 390 × 844 (mobile)   | 390 vs. 390                    | 390 vs. 390   |

The desktop overflow came from the robot's decorative glow, which extended beyond the grid. Section 4 describes the fix.

Light-theme overflow at 1440 px was also 1452 before the fix and 1440 after.

### 3.2 Visual review

The screenshots in `docs/screenshots/` were captured from the live site and reviewed by eye:

- Dark and light dashboards: all panels, the ring, the sidebar, and both mascots render. In the reviewed screenshots, neither mascot overlaps a control or text. This is a visual judgement, not an automated measurement.
- Analytics: completion rate, the seven-day chart, and the priority bars render with the seeded data.
- Mobile: the layout stacks into one column with no horizontal scrolling. The sidebar filter row is clipped, which is a known limitation.

Light-theme priority labels have low contrast. This was observed visually and has not been measured.

### 3.3 Interaction flows

| Flow                  | Expected                                                           | Observed                                                             |
| --------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Load seeded page      | Tasks render, counts match the data                                | 5 tasks, counts consistent (Total 5, Active 3, Completed 2)          |
| Complete a task       | Task is marked completed, celebration effect plays, state is saved | 9 `.spark` elements created; completed state saved to `localStorage` |
| Navigate to Analytics | Analytics view shows, tasks view hidden                            | Pass                                                                 |
| Navigate to Settings  | Settings form shows                                                | Pass                                                                 |
| Switch to light theme | `data-theme` becomes `light`, theme persists                       | Pass                                                                 |

### 3.4 Reduced motion

Reduced motion was emulated with `agent-browser set media dark reduced-motion`. The emulation was confirmed by `matchMedia("(prefers-reduced-motion: reduce)").matches === true`.

| Condition               | Running animations             | Sparks after completion |
| ----------------------- | ------------------------------ | ----------------------- |
| Default (no preference) | 1 (`wave`, the greeting emoji) | 9                       |
| Reduced motion          | **0**                          | **0**                   |

Under reduced motion the sakura canvas, confetti, GSAP tweens, and view transitions are disabled, as documented in `src/effects.ts` and `src/mascots.ts`.

**Note on the earlier attempts.** Earlier attempts used a `media` subcommand that this version of `agent-browser` rejects as an unknown command, so those runs did not apply the preference. The result above comes from the `set media` run, where the emulation was confirmed.

### 3.5 Console and errors

`agent-browser console` and `agent-browser errors` reported no messages during the flows above. This includes the Content-Security-Policy in effect on the deployed site.

## 4. Defects found and fixed during verification

| Defect                                                                             | Cause                                                               | Fix                             | Verified by |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------- | ----------- |
| 20 px horizontal scroll on desktop                                                 | Decorative `.robot-glow-a` extended past the right edge of the grid | `overflow-x: clip` on `.layout` | Section 3.1 |
| Inconsistent naming: topbar said "Todo App" while the page title was "Sakura Todo" | Brand text was not updated with the title                           | Topbar changed to "Sakura Todo" | Screenshots |

## 5. What was not tested

- **Browsers.** Only Chromium was used. Safari and Firefox were not tested, including the edit-save focus fix.
- **Assistive technology.** No screen reader testing. Keyboard-only navigation was not systematically tested, and drag-to-reorder has no keyboard alternative.
- **Contrast.** No WCAG contrast measurement was run, so light-theme contrast is unverified.
- **Performance.** No Lighthouse or Web Vitals audit has been run.
- **Devices.** Only emulated viewports were used. No physical touch devices were tested.
- **Cross-tab sync.** The `storage` listener is implemented but was not verified in this session with two live tabs.
- **Automated end-to-end tests.** None exist in the repository.
- **CI execution.** The GitHub Actions workflow has not run.
