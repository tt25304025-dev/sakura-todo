# Architecture Decision Records

Each record captures one significant decision: its context, the decision, and its consequences. Records are numbered and append-only. A later decision supersedes an earlier one by adding a new record and marking the old one as superseded.

| ADR                                             | Title                                                                | Status   |
| ----------------------------------------------- | -------------------------------------------------------------------- | -------- |
| [0001](0001-vanilla-typescript-no-framework.md) | Use vanilla TypeScript instead of a UI framework                     | Accepted |
| [0002](0002-localstorage-persistence.md)        | Persist data in localStorage with no backend                         | Accepted |
| [0003](0003-static-hosting-on-workers.md)       | Host as static assets on Cloudflare Workers (Free plan)              | Accepted |
| [0004](0004-gsap-and-reduced-motion.md)         | Use GSAP for motion and gate all motion on reduced-motion preference | Accepted |
| [0005](0005-csp-allows-inline-styles.md)        | Allow inline styles in the Content-Security-Policy                   | Accepted |
| [0006](0006-vite-plus-toolchain.md)             | Use the Vite+ toolchain with pnpm                                    | Accepted |
