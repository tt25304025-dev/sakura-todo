# 0005. Allow inline styles in the Content-Security-Policy

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

The site sets a strict Content-Security-Policy in `public/_headers`. Scripts are restricted to same-origin files, which blocks injected inline scripts. However, GSAP writes inline `style` attributes at runtime, and the app sets inline styles for progress bars, canvas sizing, and the ring stroke.

## Decision

Keep `script-src 'self'` with no inline scripts. Set `style-src 'self' 'unsafe-inline'`, accepting inline styles as a trade-off.

## Consequences

- Injected inline `<script>` elements and `javascript:` URLs remain blocked, which protects the stored data.
- An attacker who can inject markup could still inject inline styles. Style injection is a lower-impact class of attack, but it is not zero.
- Removing `'unsafe-inline'` would require replacing every runtime style write with CSS classes or CSSOM property assignment, including GSAP's transform writes. Hashes or nonces are not practical for style attributes that change at runtime.
- Revisit this record if GSAP or the app can be moved to class-based styling.

## Related

- [`docs/SECURITY.md`](../SECURITY.md)
