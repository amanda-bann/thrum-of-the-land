// Pure colour maths for preparing painted art (no Phaser), used by the dev art prep page.
import { NIGHT_GRADE, FIRE_LIGHT } from '../config/palette.js';

const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

// Linear interpolation between the gradient-map stops at position t (0..1).
function mapStops(t, stops) {
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i];
    if (t <= t1) {
      const [t0, c0] = stops[i - 1];
      const u = (t - t0) / (t1 - t0);
      const a = rgb(c0), b = rgb(c1);
      return a.map((v, j) => v + (b[j] - v) * u);
    }
  }
  return rgb(stops[stops.length - 1][1]);
}

export function gradePixel(r, g, b, grade = NIGHT_GRADE) {
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const m = mapStops(Math.min(1, lum ** grade.gamma), grade.stops);
  const k = grade.keep;
  return [r, g, b].map((o, j) => Math.round(m[j] * (1 - k) + o * grade.keepDarken * k));
}

// Grades RGBA pixel data in place; alpha is left alone.
// lift (0..1): how far each pixel comes back from its graded colour toward its own, so a piece can stand out
// against the night painting (the shovel: the user's call, 2026-12-18). 0 is the full grade.
export function gradeImageData(data, grade = NIGHT_GRADE, lift = 0) {
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = gradePixel(data[i], data[i + 1], data[i + 2], grade);
    data[i] = r + (data[i] - r) * lift; data[i + 1] = g + (data[i + 1] - g) * lift; data[i + 2] = b + (data[i + 2] - b) * lift;
  }
}

// Adds warm firelight to one graded pixel at distance `dist` (pixels) from the fire.
// The pixel is tinted toward the fire colours (heart near the fire, edge colour further out) while
// keeping its own lightness, so pale stones glow orange and dark ground only warms a little.
// The tint falls off linearly to nothing at `lit.radius`, times `lit.strength` (0..1).
export function firelight(r, g, b, dist, lit, fire = FIRE_LIGHT) {
  const d = dist / lit.radius;
  if (d >= 1) return [r, g, b];
  const fall = (1 - d) * lit.strength;
  const heart = rgb(fire.heart), edge = rgb(fire.edge);
  const value = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [r, g, b].map((v, j) => {
    const warm = (heart[j] + (edge[j] - heart[j]) * d) / 255;
    const tinted = Math.min(255, value * warm * fire.gain);
    return Math.min(255, Math.round(v + (tinted - v) * fall));
  });
}
