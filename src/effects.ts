import { gsap } from "gsap";

export const prefersReducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const finePointer = (): boolean => window.matchMedia("(pointer: fine)").matches;

/** Duration helper: zero under reduced motion so GSAP tweens resolve instantly. */
export const motion = (seconds: number): number => (prefersReducedMotion() ? 0 : seconds);

/** Falling sakura petals drawn on a fixed canvas behind the UI. */
export function startSakura(canvas: HTMLCanvasElement): void {
  if (prefersReducedMotion()) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  type Petal = {
    x: number;
    y: number;
    size: number;
    vx: number;
    vy: number;
    rot: number;
    vr: number;
    sway: number;
    phase: number;
  };
  let petals: Petal[] = [];
  let w = 0;
  let h = 0;
  let last = performance.now();

  const spawn = (fresh: boolean): Petal => ({
    x: Math.random() * w,
    y: fresh ? Math.random() * h : -20,
    size: 6 + Math.random() * 7,
    vx: 0.2 + Math.random() * 0.4,
    vy: 0.6 + Math.random() * 0.8,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.04,
    sway: 0.5 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
  });

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(36, Math.round((w * h) / 45000));
    petals = Array.from({ length: count }, () => spawn(true));
  };

  const drawPetal = (p: Petal) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.beginPath();
    // Five-lobed blossom approximated with a rounded petal shape.
    ctx.moveTo(0, -p.size);
    ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.6, p.size * 0.6, p.size * 0.5, 0, p.size * 0.7);
    ctx.bezierCurveTo(-p.size * 0.6, p.size * 0.5, -p.size * 0.9, -p.size * 0.6, 0, -p.size);
    ctx.fillStyle = "rgba(255, 150, 200, 0.75)";
    ctx.shadowColor = "rgba(255, 90, 170, 0.8)";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();
  };

  const frame = (now: number) => {
    const dt = Math.min(48, now - last) / 16.67;
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.phase += 0.02 * dt;
      p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y > h + 24 || p.x > w + 24) petals[i] = spawn(false);
      drawPetal(p);
    }
    requestAnimationFrame(frame);
  };

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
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

  const colors = ["#f472b6", "#c084fc", "#60a5fa", "#fbbf24", "#34d399", "#f9a8d4"];
  const pieces = Array.from({ length: 140 }, () => ({
    x: w / 2 + (Math.random() - 0.5) * 200,
    y: h * 0.4,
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
      gsap.to(el, { x: x * 0.2, y: y * 0.3, duration: 0.3, ease: "power2.out" });
    });
    el.addEventListener("pointerleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.4)" });
    });
  });
}

/** Animates a numeric label from its last value to `target`. */
export function countTo(el: HTMLElement, target: number, suffix = ""): void {
  const current = Number(el.dataset.value ?? "0");
  el.dataset.value = String(target);
  if (prefersReducedMotion()) {
    el.textContent = `${target}${suffix}`;
    return;
  }
  const proxy = { v: current };
  gsap.to(proxy, {
    v: target,
    duration: 0.7,
    ease: "power3.out",
    onUpdate: () => {
      el.textContent = `${Math.round(proxy.v)}${suffix}`;
    },
  });
}

/** Animates an SVG progress ring to a percentage. */
export function setRing(circle: SVGCircleElement, percent: number): void {
  const r = Number(circle.getAttribute("r"));
  const circumference = 2 * Math.PI * r;
  circle.style.strokeDasharray = `${circumference}`;
  const offset = circumference * (1 - percent / 100);
  gsap.to(circle, { strokeDashoffset: offset, duration: motion(0.9), ease: "power3.out" });
}
