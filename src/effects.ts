import { gsap } from "gsap";

export const prefersReducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const finePointer = (): boolean => window.matchMedia("(pointer: fine)").matches;

/** Slowly drifting particles with soft glow, drawn on a fixed background canvas. */
export function startParticles(canvas: HTMLCanvasElement): void {
  if (prefersReducedMotion()) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  type P = { x: number; y: number; r: number; vx: number; vy: number; a: number };
  let particles: P[] = [];
  let w = 0;
  let h = 0;
  let dpr = 1;

  const spawn = (): P => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.6 + Math.random() * 1.8,
    vx: (Math.random() - 0.5) * 0.15,
    vy: -0.05 - Math.random() * 0.2,
    a: 0.2 + Math.random() * 0.5,
  });

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(90, Math.round((w * h) / 18000));
    particles = Array.from({ length: count }, spawn);
  };

  const frame = () => {
    ctx.clearRect(0, 0, w, h);
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--glow-rgb").trim();
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -5) p.y = h + 5;
      if (p.x < -5) p.x = w + 5;
      if (p.x > w + 5) p.x = -5;
      ctx.beginPath();
      ctx.fillStyle = `rgba(${accent || "245, 158, 11"}, ${p.a})`;
      ctx.shadowColor = `rgba(${accent || "245, 158, 11"}, 0.8)`;
      ctx.shadowBlur = 8;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  };

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);
}

/** One-shot confetti burst on a full-screen canvas. */
export function celebrate(canvas: HTMLCanvasElement): void {
  if (prefersReducedMotion()) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ["#f59e0b", "#fbbf24", "#84cc16", "#22d3ee", "#f472b6", "#a78bfa"];
  const pieces = Array.from({ length: 140 }, () => ({
    x: w / 2 + (Math.random() - 0.5) * 200,
    y: h * 0.45,
    vx: (Math.random() - 0.5) * 14,
    vy: -8 - Math.random() * 10,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    size: 5 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  const start = performance.now();
  const step = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (elapsed < 3000 && pieces.some((p) => p.y < h + 20)) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
  };
  requestAnimationFrame(step);
}

/** Buttons drift slightly toward the pointer and spring back on leave. */
export function bindMagnetic(root: ParentNode): void {
  if (prefersReducedMotion() || !finePointer()) return;
  root.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      gsap.to(el, { x: x * 0.25, y: y * 0.35, duration: 0.3, ease: "power2.out" });
    });
    el.addEventListener("pointerleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.4)" });
    });
  });
}

/** Animates a numeric label from its current value to `target`. */
export function countTo(el: HTMLElement, target: number): void {
  const current = Number(el.dataset.value ?? "0");
  el.dataset.value = String(target);
  if (prefersReducedMotion()) {
    el.textContent = String(target);
    return;
  }
  const proxy = { v: current };
  gsap.to(proxy, {
    v: target,
    duration: 0.6,
    ease: "power3.out",
    onUpdate: () => {
      el.textContent = String(Math.round(proxy.v));
    },
  });
}

/** Animates an SVG progress ring to a percentage. */
export function setRing(circle: SVGCircleElement, percent: number): void {
  const r = Number(circle.getAttribute("r"));
  const circumference = 2 * Math.PI * r;
  circle.style.strokeDasharray = `${circumference}`;
  // A round cap would draw a dot at 0%, so hide the arc entirely until there is progress.
  circle.style.opacity = percent > 0 ? "1" : "0";
  const offset = circumference * (1 - percent / 100);
  if (prefersReducedMotion()) {
    circle.style.strokeDashoffset = `${offset}`;
    return;
  }
  gsap.to(circle, { strokeDashoffset: offset, duration: 0.9, ease: "power3.out" });
}
