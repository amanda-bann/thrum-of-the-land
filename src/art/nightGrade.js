// Pure colour maths for preparing painted art (no Phaser), used by the dev art prep page.
import { NIGHT_GRADE } from '../config/palette.js';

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
export function gradeImageData(data, grade = NIGHT_GRADE) {
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = gradePixel(data[i], data[i + 1], data[i + 2], grade);
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
  }
}
