# Architecture

This document describes the technical design of Sakura Todo: its modules, how state flows through the application, where data is stored, and how the production build is served.

## 1. Overview

Sakura Todo is a single-page application written in TypeScript without a UI framework. The DOM is built directly with template strings and `document.createElement`, and state lives in module-level variables in `src/main.ts`. The app has no backend. All data stays in the browser's `localStorage`, and the production output is a static bundle served by Cloudflare Workers Static Assets.

Design goals:

- **Keep logic testable.** Task and statistics logic lives in `src/todo.ts`, which has no DOM dependency, so it can be unit-tested in Node-compatible Vitest without a browser.
- **Fail safe on storage.** Every `localStorage` access is wrapped, so private-mode or quota failures degrade to in-memory operation instead of crashing.
- **Respect the user's motion preference.** Every decorative animation checks `prefers-reduced-motion` before running.
- **Avoid untrusted HTML.** User-supplied text is written with `textContent` or `setAttribute`, and the few template literals that include settings values pass through `escapeHtml`.

## 2. System context

```mermaid
flowchart LR
    subgraph Browser["User's browser"]
        UI["Single-page app<br/>(TypeScript + GSAP)"]
        LS[("localStorage<br/>3 keys")]
        UI <-->|"read / write JSON"| LS
    end
    subgraph Cloudflare["Cloudflare (Free plan)"]
        Assets["Workers Static Assets<br/>todo.rttthushan.workers.dev"]
    end
    Dev["Developer<br/>vp build → wrangler deploy"] -->|"uploads dist/"| Assets
    Assets -->|"HTML, JS, CSS, images<br/>+ security headers"| UI
```

There is no runtime server logic. The Worker configuration in `wrangler.jsonc` declares only an assets directory, so every request is served from the static bundle. Unknown paths fall back to `index.html` (single-page application mode).

## 3. Component architecture

```mermaid
flowchart TD
    main["main.ts<br/>UI shell, state, event handling, rendering"]
    todo["todo.ts<br/>task model and pure operations<br/>load / save"]
    settings["settings.ts<br/>preferences, greeting"]
    theme["theme.ts<br/>dark / light theme"]
    effects["effects.ts<br/>sakura canvas, confetti,<br/>magnetic buttons, counters, rings"]
    mascots["mascots.ts<br/>GSAP mascot animations"]
    tests["todo.test.ts<br/>Vitest unit tests"]

    main --> todo
    main --> settings
    main --> theme
    main --> effects
    main --> mascots
    tests -. "imports" .-> todo
```

| Module            | Responsibility                                                                                                     | DOM access                            | Covered by tests                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | -------------------------------------- |
| `src/todo.ts`     | Task type, normalisation, add/edit/toggle/delete/clear/reorder, filter, sort, statistics, date labels, persistence | None (takes `Storage` as a parameter) | Yes (21 tests)                         |
| `src/settings.ts` | Settings type, defaults, validation (`parseSettings`), load/save, time-of-day greeting                             | None                                  | Indirectly (not directly tested)       |
| `src/theme.ts`    | Theme type, initial theme resolution, persistence, applying `data-theme`                                           | Writes to `document.documentElement`  | Not directly tested                    |
| `src/effects.ts`  | Reduced-motion check, sakura and confetti canvas loops, magnetic hover, count-up numbers, progress ring            | Canvas and SVG elements               | Not directly tested                    |
| `src/mascots.ts`  | Entrance, float, breathing, hover, and celebration tweens for the two mascot images                                | Mascot elements                       | Not directly tested                    |
| `src/main.ts`     | Builds the layout, holds in-memory state, handles events, renders views, wires theme, settings, and cross-tab sync | Full                                  | Not directly tested (browser-verified) |

The split follows one rule: anything that can be expressed as a pure function of task data lives in `todo.ts`. Everything that touches the DOM or timers lives in the other modules.

## 4. State management

`src/main.ts` keeps four pieces of mutable state:

| Variable                    | Type                          | Source of truth                           |
| --------------------------- | ----------------------------- | ----------------------------------------- |
| `todos`                     | `Todo[]`                      | `localStorage` key `todo-app.tasks.v1`    |
| `settings`                  | `Settings`                    | `localStorage` key `todo-app.settings.v1` |
| `filter` / `priorityFilter` | `Filter` / `Priority \| null` | In memory only                            |
| `sortMode`                  | `SortMode`                    | In memory only (the sort select)          |

Every mutation follows the same path:

```mermaid
sequenceDiagram
    participant U as User
    participant M as main.ts (handler)
    participant T as todo.ts (pure function)
    participant S as localStorage
    participant R as render()
    U->>M: click / submit / drag / edit
    M->>T: next = operation(todos, ...)
    M->>M: commit(next)
    M->>M: todos = next
    M->>S: saveTodos(todos)
    M->>R: render()
    R-->>U: updated DOM
```

Operations never mutate their input. Each returns a new array, which keeps the `commit` step simple and makes the operations easy to test.

### Cross-tab synchronisation

A `storage` event listener in `main.ts` reloads tasks when another tab writes `todo-app.tasks.v1` (or when storage is cleared, where `e.key` is `null`). The receiving tab then re-renders, so two open windows stay consistent without polling.

## 5. Data model

```ts
type Priority = "low" | "medium" | "high";

interface Todo {
  id: string; // generated by createId()
  text: string; // trimmed, whitespace-collapsed, max 200 characters
  completed: boolean;
  createdAt: number; // epoch milliseconds
  priority: Priority; // defaults to "medium"
  due: string | null; // local calendar date, "YYYY-MM-DD"
  completedAt: number | null;
}

interface Settings {
  name: string; // max 40 characters, defaults to "Thushan"
  defaultPriority: Priority;
  confetti: boolean;
}
```

### Validation and migration

`loadTodos` parses the stored JSON defensively:

1. A missing key, invalid JSON, or a non-array value returns an empty list.
2. Each entry passes through `parseTodo`, which drops entries with an invalid shape and fills missing optional fields. Tasks saved before priorities and due dates existed load with `priority: "medium"`, `due: null`, and `completedAt: null`.
3. `parseSettings` applies the same approach to preferences: invalid values fall back to defaults, and the name is trimmed and truncated.

The storage key carries a version suffix (`.v1`). If the stored shape changes incompatibly, the suffix should be bumped and the old shape handled during load.

## 6. Rendering and events

- **Rendering.** `render()` recomputes the greeting, sidebar counts, statistics, the filtered and sorted list, the empty state, the productivity strip, the focus panel, and the progress ring. It rebuilds the affected DOM from the current state.
- **Event handling.** The task list uses event delegation: one listener each for `click`, `dblclick`, `keydown`, and the pointer events on the list container, rather than one listener per task.
- **Inline editing.** Double-clicking a task swaps its text for an input. Enter saves and Escape cancels. The Save and Cancel controls call `preventDefault` on `mousedown` and `pointerdown`, so the input keeps focus long enough for the click to register in Safari and Firefox.
- **Drag reordering.** Pointer events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) with pointer capture drive the reorder. Reordering is enabled only when the list is unfiltered (All view, no priority filter) and sorted manually. The drop position is mapped back to the underlying task array.
- **Views.** `setView` switches between Tasks, Analytics, and Settings by toggling `hidden` on three view sections. Theme changes use the View Transitions API (`document.startViewTransition`) when the browser supports it and motion is allowed.

## 7. Presentation layer

- **Styling.** `src/style.css` is the single stylesheet. Colours, glass surfaces, and shadows are CSS custom properties, with a `:root[data-theme="light"]` override for the light theme.
- **Layout.** The desktop dashboard is a three-column grid (sidebar, main column, insight rail). The grid collapses at 1280px, 960px, and 640px breakpoints. Touch-only devices (`hover: none`) get adjusted hit targets.
- **Background.** A local image (`public/images/bg-fuji.png`) sits behind a fixed `.scene` layer. No external image hosts are used.
- **Motion.** GSAP drives entrance timelines, mascot tweens, count-up numbers, and the progress ring. The sakura and confetti effects use `<canvas>`. A global CSS rule under `prefers-reduced-motion: reduce` shortens CSS animations and transitions.
- **Icons.** Inline SVG paths defined in `main.ts`. No icon font or external icon set is loaded.

## 8. Build and delivery

```mermaid
flowchart LR
    src["src/*.ts, style.css, index.html"] -->|"tsc (typecheck)"| check{"pass?"}
    check -->|yes| vite["vp build<br/>(Vite+ / Rolldown)"]
    vite --> dist["dist/<br/>hashed JS and CSS<br/>public/ copied as-is<br/>_headers"]
    dist -->|"wrangler deploy"| cf["Cloudflare Workers<br/>static assets"]
```

- `pnpm build` runs `tsc && vp build`, so type errors fail the build.
- Vite copies `public/` to `dist/` unchanged, including `_headers` (security headers) and `robots.txt`.
- `wrangler.jsonc` sets the assets directory to `./dist` and `not_found_handling` to `single-page-application`.

## 9. Security design

| Concern                         | Control                                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Script injection from task text | Task text is written with `textContent` and `setAttribute`. Settings names pass through `escapeHtml`.                             |
| Content Security Policy         | `_headers` sets `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, and related directives. |
| Clickjacking                    | `X-Frame-Options: DENY` and `frame-ancestors 'none'`.                                                                             |
| Permissions                     | `Permissions-Policy` disables camera, microphone, geolocation, payment, and USB.                                                  |
| Third-party code                | No third-party scripts, fonts, or analytics. All assets are same-origin.                                                          |
| Secrets                         | None in the client. Cloudflare credentials stay in the local Wrangler login and are never committed.                              |

The CSP allows `style-src 'unsafe-inline'`, which is required because GSAP and the application set inline `style` attributes at runtime. This is a known trade-off, documented in `docs/DEPLOYMENT.md`.

## 10. Testing strategy

- **Unit tests (Vitest)** cover the pure logic in `todo.ts`, including storage failures and legacy-data migration.
- **Static checks** cover formatting, linting, and type-aware rules through `vp check`, plus a separate `tsc` run.
- **Browser verification** was performed manually against the deployed site, covering layout at four widths, console output, reduced-motion behaviour, and the completion effect. Results are recorded in `docs/TESTING.md`.

Automated browser end-to-end tests are not part of the repository. See the known limitations in the README.
