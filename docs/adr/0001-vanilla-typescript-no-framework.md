# 0001. Use vanilla TypeScript instead of a UI framework

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

The application is a single screen with three views and a small set of interactions: add, edit, complete, filter, reorder, and show statistics. The project is also meant as a portfolio piece that demonstrates the underlying mechanics.

## Decision

Build the UI with TypeScript and direct DOM manipulation. Keep pure task logic in `src/todo.ts`, separate from rendering.

## Consequences

- No framework runtime. The only production dependency is GSAP, which keeps the bundle small (about 107 kB of JavaScript, 39 kB gzipped).
- Rendering is written by hand. Each state change calls `render()`, which rebuilds the affected parts of the UI. This is simple to follow but will not scale to a much larger UI without refactoring.
- Because task logic does not touch the DOM, it can be unit-tested without a browser.
- Escaping and text insertion are the developer's responsibility. The codebase uses `textContent` and `setAttribute` for user data (see the security review).
