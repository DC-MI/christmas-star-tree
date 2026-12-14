export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function smootherstep(x) {
  const t = clamp(x, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function smoothRange(p, a, b) {
  return smootherstep((p - a) / (b - a));
}

export function windowRange(p, a, b, c, d) {
  return smoothRange(p, a, b) * (1 - smoothRange(p, c, d));
}

export function lerpFrames(p, frames) {
  if (p <= frames[0].p) return { ...frames[0] };
  const last = frames[frames.length - 1];
  if (p >= last.p) return { ...last };
  for (let i = 0; i < frames.length - 1; i++) {
    const f0 = frames[i];
    const f1 = frames[i + 1];
    if (p >= f0.p && p <= f1.p) {
      const t = smootherstep((p - f0.p) / (f1.p - f0.p));
      const out = {};
      for (const key of Object.keys(f0)) {
        if (key === 'p') continue;
        out[key] = lerp(f0[key], f1[key], t);
      }
      return out;
    }
  }
  return { ...last };
}
