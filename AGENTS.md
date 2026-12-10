# 開発ガイド

## Git

- Conventional Commits
- コミットコメントは1行で

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

# Project: Todo App

A single-page todo app in plain TypeScript (no framework). Users can add, edit, delete, and complete tasks, filter by status, and clear completed tasks. Tasks persist in `localStorage`.

## Layout

- `src/todo.ts`: task model and pure operations (add, edit, toggle, delete, clear, filter) plus `localStorage` load/save. Keep logic here, not in the DOM code, so it stays unit-testable.
- `src/main.ts`: builds the UI, handles events, and renders the list. Entry point from `index.html`.
- `src/style.css`: all styles. Dark/light themes over a procedural background (CSS wash plus an inline SVG grain texture; no external images).
- `src/todo.test.ts`: unit tests for `todo.ts`, run with `vp test`.

## Conventions

- Storage key is `todo-app.tasks.v1`. Bump the version suffix if the stored shape changes, and handle the old shape when loading.
- Render user text with `textContent`, never `innerHTML`.
- Task text is trimmed and whitespace-collapsed by `normalizeText`. Blank input is ignored, and the input is capped at 200 characters.
- Cross-tab sync happens through the `storage` event in `main.ts`.

## Commands

- Dev server: `vp dev` (or `vp run dev`).
- Build: `vp build` (or `vpr build`, which runs the `build` script in `package.json`; that script also runs `tsc` first).
- Checks: `vp check` (format, lint, types) and `vp test`.
- Typecheck only: `./node_modules/.bin/tsc -p .`. `npx tsc` fails because `package.json` `devEngines` requires pnpm.

## Known gaps

- Browser end-to-end testing has not been set up. The sandbox lacked the system libraries needed by Chromium, so UI changes have only been checked through lint, tests, and builds.
