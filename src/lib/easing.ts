export function clamp(v: number, min = 0, max = 1): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function sineEaseInOut(t: number): number {
  return -(Math.cos(Math.PI * clamp(t)) - 1) / 2;
}

/**
 * Solves a CSS cubic-bezier(x1, y1, x2, y2) curve for input progress t in [0, 1].
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDerivX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let u = x;
    for (let i = 0; i < 6; i++) {
      const dx = sampleX(u) - x;
      const d = sampleDerivX(u);
      if (Math.abs(dx) < 1e-6) break;
      if (Math.abs(d) < 1e-6) break;
      u -= dx / d;
    }
    u = clamp(u, 0, 1);
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 8; i++) {
      const cur = sampleX(u);
      if (Math.abs(cur - x) < 1e-5) break;
      if (cur < x) lo = u;
      else hi = u;
      u = (lo + hi) * 0.5;
    }
    return sampleY(u);
  };
}

export const easeGlide = cubicBezier(0.25, 0.75, 0.2, 1);
export const easeEntrance = cubicBezier(0.16, 1, 0.3, 1);
export const easeInOutSmooth = cubicBezier(0.45, 0.05, 0.55, 0.95);

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
