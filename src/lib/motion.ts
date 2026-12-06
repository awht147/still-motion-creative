export const MICRO = 260;
export const TRANSITION = 550;
export const HERO = 950;
export const EXIT = 360;

export const outExpo = (t: number) => t === 1 ? 1 : 1 - 2 ** (-10 * t);
export const outQuart = (t: number) => 1 - (1 - t) ** 4;
export const outQuad = (t: number) => 1 - (1 - t) ** 2;
export const inQuad = (t: number) => t ** 2;
export const inCubic = (t: number) => t ** 3;
export const inOutQuint = (t: number) =>
  t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;

// The functions also work directly as Anime.js easings. CSS samples the same curves.
const cssEase = (ease: (t: number) => number) =>
  'linear(' + Array.from({ length: 33 }, (_, i) => ease(i / 32).toFixed(5)).join(', ') + ')';

export const motionCSS = [
  '--motion-micro:' + MICRO + 'ms',
  '--motion-transition:' + TRANSITION + 'ms',
  '--motion-hero:' + HERO + 'ms',
  '--motion-exit:' + EXIT + 'ms',
  ...Object.entries({ outExpo, outQuart, outQuad, inQuad, inCubic, inOutQuint })
    .map(([name, ease]) => '--motion-' + name + ':' + cssEase(ease)),
].join(';');

export function handoff(durationMs: number, ratio: number) {
  return Math.round(durationMs * ratio);
}

export function cappedStagger(count: number, baseGapMs: number, itemDurationMs: number, maxSpreadRatio = 0.85) {
  const gap = Math.min(baseGapMs, itemDurationMs * maxSpreadRatio / Math.max(1, count - 1));
  return Array.from({ length: count }, (_, i) => Math.round(i * gap));
}
