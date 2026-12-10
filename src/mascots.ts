import { gsap } from "gsap";
import { prefersReducedMotion } from "./effects.ts";

const finePointer = (): boolean => window.matchMedia("(pointer: fine)").matches;

/**
 * Samurai robot in the sidebar: entrance, gentle floating, slow breathing,
 * a pulsing purple glow, a hover reaction, and pointer parallax on desktop.
 */
export function initSamurai(root: HTMLElement): void {
  const body = root.querySelector<HTMLElement>(".samurai-body");
  const img = root.querySelector<HTMLElement>(".samurai-img");
  const glow = root.querySelector<HTMLElement>(".samurai-glow");
  if (!body || !img || !glow) return;

  root.addEventListener("pointerenter", () => {
    if (prefersReducedMotion()) return;
    gsap.to(img, { scale: 1.05, rotation: 4, duration: 0.35, ease: "back.out(2)" });
    gsap.fromTo(
      body,
      { y: 0 },
      { y: -7, duration: 0.25, ease: "power2.out", yoyo: true, repeat: 1 },
    );
  });
  root.addEventListener("pointerleave", () => {
    if (prefersReducedMotion()) return;
    gsap.to(img, { scale: 1, rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.5)" });
  });

  if (prefersReducedMotion()) return; // static image, no tweens

  gsap.from(root, { y: 36, opacity: 0, duration: 1.1, ease: "power3.out", delay: 0.3 });

  gsap.to(body, { y: -10, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });

  gsap.to(img, {
    scaleY: 1.015,
    scaleX: 0.995,
    transformOrigin: "50% 100%",
    duration: 3.2,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
  });

  gsap.to(glow, {
    opacity: 0.95,
    scale: 1.1,
    duration: 2.8,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
  });

  if (finePointer()) {
    const moveX = gsap.quickTo(root, "x", { duration: 0.9, ease: "power3.out" });
    const moveY = gsap.quickTo(root, "y", { duration: 0.9, ease: "power3.out" });
    window.addEventListener("pointermove", (e) => {
      moveX((e.clientX / window.innerWidth - 0.5) * -12);
      moveY((e.clientY / window.innerHeight - 0.5) * -6);
    });
  }
}

/**
 * Robot mascot below Today's Focus: floating, gentle rotation and bounce,
 * an animated purple and pink glow, a friendly hover reaction, and a
 * celebration hop that plays when a task is completed.
 */
export function initRobot(root: HTMLElement): void {
  const body = root.querySelector<HTMLElement>(".robot-body");
  const img = root.querySelector<HTMLElement>(".robot-img");
  const purple = root.querySelector<HTMLElement>(".robot-glow-a");
  const pink = root.querySelector<HTMLElement>(".robot-glow-b");
  if (!body || !img || !purple || !pink) return;

  root.addEventListener("pointerenter", () => {
    if (prefersReducedMotion()) return;
    gsap.to(img, { scale: 1.06, rotation: -5, duration: 0.35, ease: "back.out(2)" });
    gsap.fromTo(
      body,
      { y: 0 },
      { y: -8, duration: 0.25, ease: "power2.out", yoyo: true, repeat: 1 },
    );
  });
  root.addEventListener("pointerleave", () => {
    if (prefersReducedMotion()) return;
    gsap.to(img, { scale: 1, rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.5)" });
  });

  if (prefersReducedMotion()) return;

  gsap.from(root, { scale: 0.6, opacity: 0, duration: 0.9, ease: "back.out(1.6)", delay: 0.6 });

  gsap.to(body, {
    y: -12,
    duration: 2.2,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
  });

  gsap.to(img, {
    rotation: 2.5,
    scaleY: 1.02,
    transformOrigin: "50% 100%",
    duration: 3,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
  });

  gsap.to(purple, {
    opacity: 0.85,
    scale: 1.12,
    duration: 2.4,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
  });
  gsap.to(pink, {
    opacity: 0.8,
    scale: 0.9,
    x: 10,
    duration: 3.1,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
  });
}

/** Celebration hop with sparkles, called when a task is completed. */
export function celebrateRobot(root: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const body = root.querySelector<HTMLElement>(".robot-body");
  const img = root.querySelector<HTMLElement>(".robot-img");
  if (!body || !img) return;

  const tl = gsap.timeline();
  tl.to(body, { y: -34, duration: 0.28, ease: "power2.out" })
    .to(img, { rotation: 9, duration: 0.14, ease: "power1.inOut", yoyo: true, repeat: 3 }, "<")
    .to(body, { y: 0, duration: 0.5, ease: "bounce.out" })
    .to(img, { rotation: 0, duration: 0.3, ease: "power2.out" }, "<0.1");

  const spark = (x: number, y: number) => {
    const s = document.createElement("span");
    s.className = "spark";
    root.appendChild(s);
    gsap.fromTo(
      s,
      { x: 0, y: 0, scale: 0, opacity: 1 },
      {
        x: x,
        y: y,
        scale: 1,
        opacity: 0,
        duration: 0.9,
        ease: "power2.out",
        onComplete: () => s.remove(),
      },
    );
  };
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    spark(Math.cos(angle) * 70, Math.sin(angle) * 55 - 20);
  }
}

/** Playful bounce for the samurai robot, played alongside the robot's celebration. */
export function celebrateSamurai(root: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const body = root.querySelector<HTMLElement>(".samurai-body");
  const img = root.querySelector<HTMLElement>(".samurai-img");
  if (!body || !img) return;
  const tl = gsap.timeline();
  tl.to(body, { y: -26, duration: 0.25, ease: "power2.out" })
    .to(img, { rotation: -7, duration: 0.12, yoyo: true, repeat: 3, ease: "power1.inOut" }, "<")
    .to(body, { y: 0, duration: 0.45, ease: "bounce.out" })
    .to(img, { rotation: 0, duration: 0.3, ease: "power2.out" }, "<0.1");
}
