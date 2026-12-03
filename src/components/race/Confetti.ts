// Confetti burst, drawn on one fixed canvas. Usage (only when it fires, so it stays out of the main bundle):
//   const { burst } = await import("@/components/race/Confetti"); burst({ x: innerWidth / 2, y: innerHeight * 0.38 });
// Does nothing under prefers-reduced-motion, and only one burst plays at a time. x and y are viewport pixels.

let playing = false;

const LIFETIME = 1700;
const FADE = 400;
const GRAVITY = 0.32;
const DRAG = 0.985;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  chevron: boolean;
  color: string;
}

export function burst({ x, y }: { x: number; y: number }): void {
  if (typeof window === "undefined" || playing) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  playing = true;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", zIndex: "80", pointerEvents: "none" });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resize = () => {
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  };
  const ctx = canvas.getContext("2d");
  const finish = () => {
    window.removeEventListener("resize", resize);
    canvas.remove();
    playing = false;
  };
  if (!ctx) return finish();
  resize();
  window.addEventListener("resize", resize);
  document.body.appendChild(canvas);

  const css = getComputedStyle(document.documentElement);
  const palette = ["--primary", "--accent", "--gold", "--paper"].map((v) => css.getPropertyValue(v).trim() || "#fff");
  const count = window.innerWidth < 640 ? 70 : 140;
  const spread = (Math.PI / 180) * 60;
  const particles: Particle[] = Array.from({ length: count }, () => {
    const angle = -Math.PI / 2 + (Math.random() * 2 - 1) * spread;
    const speed = 9 + Math.random() * 6;
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() * 2 - 1) * 0.25,
      chevron: Math.random() >= 0.6,
      color: palette[Math.floor(Math.random() * palette.length)],
    };
  });

  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    const age = now - start;
    if (age >= LIFETIME) return finish();
    const dt = Math.min(3, (now - last) / (1000 / 60));
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);
    ctx.globalAlpha = age > LIFETIME - FADE ? Math.max(0, (LIFETIME - age) / FADE) : 1;
    for (const p of particles) {
      p.vx *= DRAG ** dt;
      p.vy = p.vy * DRAG ** dt + GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.chevron) {
        ctx.beginPath();
        ctx.moveTo(-3, -3);
        ctx.lineTo(3, 0);
        ctx.lineTo(-3, 3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-3, -5, 6, 10);
      }
      ctx.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
