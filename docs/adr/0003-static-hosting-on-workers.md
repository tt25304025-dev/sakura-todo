# 0003. Host as static assets on Cloudflare Workers (Free plan)

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

The site is a static bundle with no server logic. It must be publicly reachable, cost nothing to run, and be deployable from the command line.

## Decision

Deploy `dist/` as Workers Static Assets with `wrangler deploy`. Configure `not_found_handling: "single-page-application"` so deep links resolve to `index.html`. Keep the Worker named `todo` under the `rttthushan.workers.dev` account subdomain, and keep all services on the Free plan.

## Consequences

- No server code to maintain, and no runtime cost beyond the Free plan.
- Security headers are delivered through `public/_headers`. These were confirmed on the live site.
- Custom WAF rules and zone-level protections are not available without a custom domain. A domain purchase was out of scope.
- The account subdomain applies to every Worker on the account. Changing it affects all of them, so it should be changed only deliberately.
- Rollback uses Worker versions (`wrangler versions list` and `versions deploy`), not a separate release system.

## Related

- [`docs/DEPLOYMENT.md`](../DEPLOYMENT.md)
