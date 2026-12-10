# Security Review

**Date:** 2026-12-10
**Scope:** The client-side application in `src/`, the static bundle in `dist/`, the security headers in `public/_headers`, the Cloudflare configuration in `wrangler.jsonc`, the CI workflow, and the repository contents prior to publication.
**Method:** Source review of every DOM-writing path, dependency audit, inspection of tracked files for secrets and personal data, and live verification of the deployed headers and console output.

Sakura Todo has no server, no accounts, and no authentication. Most classic web risks, such as server-side injection, session theft, and access-control bypass, do not apply. The review therefore concentrates on client-side injection, data handling in the browser, supply chain, and what is published with the repository.

## 1. Summary

| Area                           | Result                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------------------- |
| Injection (XSS) from task text | No finding. User text uses `textContent` or `setAttribute`.                                        |
| Injection from settings        | No finding. The display name is escaped before insertion into markup.                              |
| Dependency vulnerabilities     | No finding. `pnpm audit` reports no known vulnerabilities for production or full dependency trees. |
| Secrets in repository          | No finding. No tokens, keys, account IDs, or environment files are tracked.                        |
| Personal data in repository    | **Finding (open):** the commit author email is in the existing history. See section 4.             |
| Transport and framing headers  | No finding. Verified on the live site.                                                             |
| Content-Security-Policy        | Accepted risk: `style-src 'unsafe-inline'`. See [ADR 0005](adr/0005-csp-allows-inline-styles.md).  |
| Data at rest                   | Accepted risk: tasks are unencrypted in `localStorage`. See section 5.                             |
| Third-party code               | No finding. No external scripts, fonts, or analytics.                                              |

## 2. Checks performed

### 2.1 DOM writes

Every `innerHTML` assignment in `src/main.ts` was reviewed:

- The application shell, empty-state markup, and icon markup are constant strings written by the developer.
- The greeting inserts `greeting()` and `settings.name` through `escapeHtml`, which replaces `& < > " '`.
- The analytics panel inserts numbers and fixed priority labels computed in code.
- Task text is written with `textContent` (in the task row and the focus panel). Its `aria-label` values are set with `setAttribute`, so quotes in task text cannot break out of an attribute.

No user-controlled string reaches `innerHTML` without escaping. The only other attribute writes that take user data use `setAttribute`.

### 2.2 Storage input

`loadTodos` and `loadSettings` treat stored data as untrusted:

- Invalid JSON returns an empty list rather than throwing.
- Non-array task data returns an empty list.
- Each task is re-validated by `parseTodo`. Invalid entries are dropped, and each field is type-checked.
- Settings are re-validated by `parseSettings`. The display name is trimmed and truncated to 40 characters, and the priority must be one of the allowed values.
- The theme value must be `"dark"` or `"light"`; anything else falls back to dark.

A malicious or corrupted value in storage therefore cannot introduce unexpected types into the rendering path. Stored text is still rendered as text, so script injection is blocked even if a stored string contains markup.

### 2.3 Dependencies

`pnpm audit --prod` and `pnpm audit` both reported "No known vulnerabilities found" on 2026-12-10. The production dependency is `gsap` only. Development dependencies are Vite+, TypeScript, and Wrangler.

### 2.4 Headers and browser behaviour

The live site returns these headers:

- `Content-Security-Policy` with `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and `frame-ancestors 'none'`.
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` disabling camera, microphone, geolocation, payment, and USB, and `Cross-Origin-Opener-Policy: same-origin`.

Browser checks on the deployed site produced no console messages or page errors. The CSP does not block the app's own scripts, styles, or images.

### 2.5 Repository contents

- No `.env`, credential, `.npmrc`, `.dev.vars`, or Wrangler secret files are tracked.
- A scan of all tracked and new files for 32-character hexadecimal strings, UUIDs, common token formats, and private-key headers found no matches.
- The Cloudflare account identifier does not appear in any file. `wrangler.jsonc` contains no account ID.
- `.gitignore` excludes `.wrangler/`, `.env*` (except `.env.example`), `node_modules`, and `dist`.

### 2.6 CI and supply chain

- The CI workflow sets `permissions: contents: read` and disables credential persistence on checkout.
- The `setup-vp` action is pinned to an exact release tag (`v1.22.1`), not to a moving tag.
- CI has no access to Cloudflare or any other secret, and it does not deploy.
- `actions/checkout` is pinned to `v4`. A commit SHA pin would be stricter and is a possible improvement.

## 3. Findings and status

| ID  | Severity         | Finding                                                                                                                                       | Status                                                                      |
| --- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| S1  | Medium           | `style-src 'unsafe-inline'` weakens the CSP against style injection. Required by GSAP and runtime styles.                                     | Accepted. [ADR 0005](adr/0005-csp-allows-inline-styles.md).                 |
| S2  | Low              | Task data is unencrypted in `localStorage`, and any script running on the origin can read it.                                                 | Accepted. Documented for users.                                             |
| S3  | Low              | No WAF or rate limiting is configured. `workers.dev` hostnames cannot carry zone-level rules.                                                 | Accepted. Requires a custom domain to change.                               |
| S4  | Low              | `actions/checkout` and `setup-vp` are pinned to tags, not commit SHAs.                                                                        | Open. Pinning to SHAs is recommended.                                       |
| S5  | Medium (privacy) | The commit author email is present in existing commit metadata and would be published with the repository.                                    | **Open, needs owner decision.** See section 4.                              |
| S6  | Info             | The default display name in source (`Thushan`) is a personal name. It is shown in the greeting until changed.                                 | Accepted. It is the owner's name, and the app shows it only in the browser. |
| S7  | Info             | `CLAUDE.md` (empty) and `claude.md` (imports `AGENTS.md`) are both tracked. Harmless on Linux, but ambiguous on case-insensitive filesystems. | Open. Consolidate to one file.                                              |

## 4. Privacy: commit author email

Commits made before the publishing step were authored with a school email address. Publishing them unchanged would have exposed that address on GitHub in every commit.

Options, which need the owner's decision:

1. **Rewrite author metadata before the first push.** Replace the author and committer email with a GitHub `noreply` address. This keeps commit messages, file contents, and order, but changes every commit hash. It is not a force-push, because the remote is new and empty. It must not be done after the repository has been published.
2. **Publish as-is.** Accept that the address is public.
3. **Keep the repository private** until the owner decides.

Future commits can use a `noreply` identity immediately through `git config user.email`. This review did not change any existing commit.

## 5. Accepted risks and recommendations

- **Data confidentiality.** Users should not store sensitive information. Encryption at rest in the browser would not protect against a compromised device or script on the origin, so it is not recommended for this scope.
- **Inline styles.** If the styling is moved fully to classes, remove `'unsafe-inline'` from `style-src`.
- **Pinning.** Pin the GitHub Actions to commit SHAs with a comment naming the release.
- **Monitoring.** Enable Dependabot alerts for the repository once it exists.
- **Custom domain.** If a custom domain is ever added, attach Cloudflare WAF and rate-limiting rules to the zone, and review the header policy there.

## 6. Out of scope

- Cloudflare account security settings, two-factor authentication, and token management. These belong to the account owner.
- Browser and operating system vulnerabilities.
- Penetration testing. No active attack testing was performed beyond checking the deployed headers and console output.
