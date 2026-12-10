# Deployment and Maintenance

This guide explains how Sakura Todo is deployed to Cloudflare Workers, how to verify a deployment, how to roll back, and what to maintain over time. It describes only the configuration and commands used by this project.

## 1. Deployment target

| Setting           | Value                                                                              |
| ----------------- | ---------------------------------------------------------------------------------- |
| Platform          | Cloudflare Workers with Static Assets                                              |
| Plan              | Cloudflare Free plan. No paid services are enabled.                                |
| Worker name       | `todo`                                                                             |
| Production URL    | <https://todo.rttthushan.workers.dev>                                              |
| Account subdomain | `rttthushan` (account-level setting, shared by every Worker on the account)        |
| Assets directory  | `./dist` (produced by `vp build`)                                                  |
| SPA fallback      | `not_found_handling: "single-page-application"` (unknown paths serve `index.html`) |

The Worker has no server code. `wrangler.jsonc` declares only static assets:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "todo",
  "compatibility_date": "2026-12-01",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application",
  },
}
```

## 2. Prerequisites

- Node.js 24 and pnpm 12.28.0 (see the README).
- Dependencies installed with `vp install`.
- A Cloudflare account with the Free plan.
- Wrangler, which is a development dependency at the version pinned in `package.json`. Run it through `./node_modules/.bin/wrangler`.

## 3. First-time authentication

Authentication is interactive and must be done by the account owner on the deploying machine:

```bash
./node_modules/.bin/wrangler login     # opens a browser for OAuth
./node_modules/.bin/wrangler whoami    # confirms the account and granted scopes
```

Credentials are stored by Wrangler in the user's configuration directory. They are not written to the repository, and they must never be committed. The `.gitignore` file excludes `.wrangler/`, which holds local Wrangler state.

## 4. Deployment procedure

1. **Confirm a clean tree at the intended commit.**

   ```bash
   git status --short        # should print nothing
   git log --oneline -1
   ```

2. **Run every check.** A failing check should stop the deployment.

   ```bash
   vp check
   ./node_modules/.bin/tsc -p .
   vp test
   vp build
   ```

3. **Deploy.** `wrangler deploy` uploads the contents of `dist/`.

   ```bash
   ./node_modules/.bin/wrangler deploy
   ```

   The output lists the uploaded files, the Worker name, the URL, and the new version ID. Record the version ID.

4. **Verify the live site** (section 5).

## 5. Verification after deployment

Wait a few seconds after deploying, then check the page, assets, and headers:

```bash
B=https://todo.rttthushan.workers.dev
for p in / /robots.txt /favicon.svg /images/og-image.jpg /images/bg-fuji.png \
         /images/robot-mascot.webp /images/samurai-robot.webp /any/unknown/path; do
  curl -s -o /dev/null -w "%{http_code} %{content_type} $p\n" "$B$p"
done

curl -sI "$B/" | grep -iE "content-security|x-frame|referrer|permissions|nosniff"
```

Expected results:

- Each asset returns `200`. Unknown paths also return `200` with `text/html` because of the SPA fallback.
- The response includes `content-security-policy`, `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy`, and `permissions-policy`. These come from `public/_headers`, which Workers Static Assets applies to the deployed bundle.

Then open the site in a browser and confirm that tasks can be added, completed, and that the dashboard renders.

## 6. Security headers

`public/_headers` is copied into `dist/` by the build and applied by Cloudflare. It sets:

| Header                       | Value                                                                                                                                                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Content-Security-Policy`    | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` |
| `X-Frame-Options`            | `DENY`                                                                                                                                                                                                               |
| `X-Content-Type-Options`     | `nosniff`                                                                                                                                                                                                            |
| `Referrer-Policy`            | `strict-origin-when-cross-origin`                                                                                                                                                                                    |
| `Permissions-Policy`         | `camera=(), microphone=(), geolocation=(), payment=(), usb=()`                                                                                                                                                       |
| `Cross-Origin-Opener-Policy` | `same-origin`                                                                                                                                                                                                        |

`style-src 'unsafe-inline'` is a deliberate trade-off. GSAP and the application set inline `style` attributes at runtime. Removing it would require refactoring those style writes to CSS classes or CSSOM calls.

If a header is changed, deploy again and repeat the `curl -sI` check. A CSP mistake can break scripts or styles silently, so also check the browser console after deploying.

## 7. Web Application Firewall and other free protections

- **WAF.** Custom WAF rules and managed rulesets attach to a zone (a custom domain on Cloudflare). Hostnames under `workers.dev` are not zones, so WAF rules cannot be configured for `todo.rttthushan.workers.dev`. Using a WAF would require adding a custom domain, which is outside the current scope because no domain was purchased.
- **Platform protections.** Traffic to Cloudflare-hosted endpoints benefits from Cloudflare's network-level protections. This project did not configure any of them, and it did not enable any paid feature.
- **Access control.** The site is public. If access restriction is needed, Cloudflare Access would have to be configured on a zone, which is out of scope.

## 8. Rollback

Each deployment creates a new Worker version. List recent versions and redeploy an earlier one:

```bash
./node_modules/.bin/wrangler versions list
./node_modules/.bin/wrangler versions deploy <version-id>@100
```

Alternatively, check out the last known-good commit, run the checks, and deploy again. Rolling back the code this way keeps Git history consistent with what is live.

## 9. Account and resource housekeeping

- **Other Workers on the account.** The account still contains earlier Workers from this project's naming history: `do` (available at `do.rttthushan.workers.dev`) and `todo-app`. They are not used by the current site. Deleting them is a separate decision for the account owner, and the project's maintenance policy does not delete Workers automatically.
- **Account subdomain.** The `rttthushan` subdomain applies to every Worker on the account. Changing it changes the URLs of all of them. Do not change it without checking the other Workers first.
- **Billing.** Confirm in the Cloudflare dashboard that no paid plan or add-on is enabled. This project does not require one.

## 10. Maintenance

| Task                          | Frequency                             | How                                                                                                                             |
| ----------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Run all checks                | Before every deployment               | Section 4, step 2                                                                                                               |
| Update dependencies           | Periodically                          | Update versions in `package.json` and `pnpm-workspace.yaml`, run the checks, and review the GSAP licence if its version changes |
| Review security headers       | After any change to scripts or styles | Section 6                                                                                                                       |
| Confirm the live site         | After every deployment                | Section 5                                                                                                                       |
| Check Wrangler authentication | When deploying from a new machine     | `wrangler whoami`                                                                                                               |
| Rotate Cloudflare credentials | If a machine is lost or shared        | Revoke the OAuth session or API token in the Cloudflare dashboard, then run `wrangler login` again                              |

## 11. Continuous integration

`.github/workflows/ci.yml` runs `vp check`, the typecheck, `vp test`, and `vp build` on pushes to `main` and on pull requests. It does **not** deploy. Deployment is a manual step using the procedure above, so no Cloudflare credentials are stored in GitHub.
