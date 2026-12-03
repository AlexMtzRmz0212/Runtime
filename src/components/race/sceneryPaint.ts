/** Draws one frame of the scenery: a pinhole camera over a flat track. World units are metres. */
import type { Camera, Colors, Prop } from "./sceneryViews";

export interface Frame {
  camera: Camera;
  colors: Record<keyof Colors, number[]>;
}

const LANE = 1.3;
const LANES = 5; // each side of the camera
const EDGE = LANE * LANES;
const FAR = 90;
const NEAR = 0.8;

const rgba = (c: number[], a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
/** A fixed pseudo-random number in 0..1 for item `i`. */
const noise = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

export function paint(ctx: CanvasRenderingContext2D, w: number, h: number, { camera, colors }: Frame, prop: Prop, distance: number, time: number) {
  const horizon = h * camera.horizon;
  const vanish = w * camera.vanish;
  const focal = Math.max(w * 0.5, h * 0.7);
  /** World (across, up, ahead) to screen. */
  const at = (x: number, y: number, z: number): [number, number] => [vanish + ((x + camera.bend * z * z) * focal) / z, horizon + ((camera.eye - y) * focal) / z];
  const shape = (points: [number, number][], fill: string) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const disc = (x: number, y: number, r: number, fill: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  ctx.clearRect(0, 0, w, h);

  // Sky, and the light where the track vanishes.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, rgba(colors.sky, 0.9));
  sky.addColorStop(1, rgba(colors.sky, 0.25));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);
  const glow = ctx.createRadialGradient(vanish, horizon, 0, vanish, horizon, w * 0.55);
  glow.addColorStop(0, rgba(colors.glow, 0.65));
  glow.addColorStop(1, rgba(colors.glow, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, horizon);

  // The far side of the stadium pans against the camera.
  const pan = (0.5 - camera.vanish) * w * 0.35 - camera.bend * w * 6;
  const tall = h * 0.07;
  const roof = [0.9, 1.25, 0.55, 0.8, 0.8, 0.5, 1.2, 0.9, 1.1];
  shape([[-w, horizon], ...roof.map((r, i): [number, number] => [-w / 2 + (i * w) / 4 + pan, horizon - tall * r]), [w * 2, horizon]], rgba(colors.stand));
  for (const side of [0.09, 0.91]) {
    const x = w * side + pan;
    const unit = Math.max(4, h * 0.008);
    ctx.fillStyle = rgba(colors.stand);
    ctx.fillRect(x - unit * 0.4, horizon - tall * 3, unit * 0.8, tall * 3);
    ctx.fillRect(x - unit * 6, horizon - tall * 3 - unit * 5, unit * 12, unit * 6);
    for (let i = 0; i < 15; i++) disc(x + ((i % 5) - 2) * unit * 2.2, horizon - tall * 3 - unit * 4 + Math.floor(i / 5) * unit * 2, unit * 0.65, rgba(colors.lamp));
  }
  for (let i = 0; i < 150; i++) {
    const flash = 0.35 + 0.55 * Math.abs(Math.sin(time / 900 + i * 2.4));
    disc(-w / 4 + noise(i) * w * 1.5 + pan, horizon - noise(i + 500) * tall * 0.75, i % 7 === 0 ? 2 : 1.2, rgba(colors.crowd, flash));
  }

  // The track.
  const ground = ctx.createLinearGradient(0, horizon, 0, h);
  ground.addColorStop(0, rgba(colors.trackFar));
  ground.addColorStop(1, rgba(colors.trackNear));
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, w, h - horizon);

  // Depths to sample a long line at: close together nearby, where a bend shows.
  const depths = Array.from({ length: 28 }, (_, i) => NEAR * (FAR / NEAR) ** (i / 27));
  /** Where things repeating every `gap` metres are now, farthest first. */
  const repeats = (gap: number) => {
    const count = Math.floor(FAR / gap);
    const shift = distance % gap;
    return Array.from({ length: count }, (_, i) => ({ z: (count - i) * gap - shift + NEAR, n: Math.floor(distance / gap) + count - i }));
  };

  // Mown bands across the track: they are what makes the ground rush at you.
  for (const { z, n } of repeats(3)) {
    if (n % 2) continue;
    shape([at(-EDGE * 3, 0, z), at(EDGE * 3, 0, z), at(EDGE * 3, 0, Math.max(NEAR, z - 3)), at(-EDGE * 3, 0, Math.max(NEAR, z - 3))], rgba(colors.lane, 0.07));
  }
  for (let lane = -LANES; lane <= LANES; lane++) {
    const x = lane * LANE;
    shape([...depths.map((z) => at(x - 0.035, 0, z)), ...[...depths].reverse().map((z) => at(x + 0.035, 0, z))], rgba(colors.lane, 0.75));
  }

  /** An upright bar from the ground (or `from`) to `to` metres. */
  const post = (x: number, z: number, to: number, thick: number, fill: string, from = 0) => shape([at(x - thick, from, z), at(x + thick, from, z), at(x + thick, to, z), at(x - thick, to, z)], fill);
  /** Things fade in from the distance and out again as they pass, so nothing pops. */
  const fade = (z: number) => Math.min(1, (FAR - z) / 30) * Math.min(1, Math.max(0, z - NEAR) / 4);

  if (prop === "arches" || prop === "tunnel") {
    const tunnel = prop === "tunnel";
    for (const { z } of repeats(tunnel ? 6 : 22)) {
      const a = fade(z) * (tunnel ? 0.8 : 0.7);
      const [half, top] = tunnel ? [EDGE * 0.8, 5] : [EDGE, 6];
      post(-half, z, top, 0.16, rgba(colors.prop, a));
      post(half, z, top, 0.16, rgba(colors.prop, a));
      shape([at(-half, top, z), at(half, top, z), at(half, top + (tunnel ? 0.3 : 0.9), z), at(-half, top + (tunnel ? 0.3 : 0.9), z)], rgba(colors.prop, a));
      if (tunnel) disc(...at(0, top - 0.1, z), (0.25 * focal) / z, rgba(colors.lamp, a));
    }
  } else if (prop === "markers" || prop === "flags") {
    const flags = prop === "flags";
    for (const { z, n } of repeats(flags ? 5 : 8)) {
      const a = fade(z);
      for (const side of [-1, 1]) {
        const x = side * LANE * (flags ? 3.6 : 3);
        post(x, z, flags ? 2.8 : 1.5, 0.05, rgba(colors.lane, a));
        if (flags) {
          const wave = Math.sin(time / 220 + n) * 0.15;
          shape([at(x, 2.8, z), at(x - side * 1.1, 2.45 + wave, z), at(x, 2.1, z)], rgba(colors.prop, a));
        } else {
          // A distance board: a small plate with a bright cap.
          shape([at(x - 0.26, 1.15, z), at(x + 0.26, 1.15, z), at(x + 0.26, 1.6, z), at(x - 0.26, 1.6, z)], rgba(colors.lane, a));
          shape([at(x - 0.26, 1.46, z), at(x + 0.26, 1.46, z), at(x + 0.26, 1.6, z), at(x - 0.26, 1.6, z)], rgba(colors.prop, a));
        }
      }
    }
  } else if (prop === "cones") {
    for (const { z } of repeats(3.5)) {
      for (const side of [-1, 1]) {
        const x = side * LANE * 2;
        shape([at(x - 0.28, 0, z), at(x + 0.28, 0, z), at(x, 0.7, z)], rgba(colors.prop, fade(z)));
      }
    }
  } else if (prop === "confetti") {
    for (let i = 0; i < 90; i++) {
      const fall = (noise(i + 90) + (time / 1000) * (0.03 + noise(i + 180) * 0.05)) % 1;
      const x = noise(i) * w + Math.sin(time / 700 + i) * 14;
      const y = fall * h;
      const turn = time / 400 + i;
      const long = 5 + noise(i + 270) * 6;
      const dx = Math.cos(turn) * long;
      const dy = Math.sin(turn) * long;
      shape([[x - dx, y - dy], [x + dy * 0.45, y - dx * 0.45], [x + dx, y + dy], [x - dy * 0.45, y + dx * 0.45]], rgba(i % 3 === 0 ? colors.crowd : i % 3 === 1 ? colors.prop : colors.glow, 0.85));
    }
  }
}
