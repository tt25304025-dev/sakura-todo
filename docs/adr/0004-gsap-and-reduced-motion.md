# 0004. Use GSAP for motion and gate all motion on reduced-motion preference

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

The design calls for entrance animations, mascot motion, count-up numbers, and celebration effects. Hand-written CSS keyframes cannot easily sequence timelines or drive values from JavaScript. Some users need motion disabled for accessibility reasons.

## Decision

Use GSAP for JavaScript-driven motion. Check `prefers-reduced-motion` before every decorative animation: the sakura and confetti canvases, mascot tweens, count-up numbers, the magnetic hover, and the view transition. Add a global CSS rule that shortens remaining CSS animations and transitions under the same preference.

## Consequences

- GSAP is licensed under its Standard "no charge" licence. It is free for this use but is not an OSI open-source licence. The licence is listed in the README.
- Every new animation must follow the same gate. This is a convention, not an enforced rule.
- Verified: with reduced motion emulated, the page has zero running animations and no sparks.
- The greeting emoji is a CSS animation, so the global CSS rule covers it.
