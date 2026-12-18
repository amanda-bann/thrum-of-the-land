// Pure helpers for cut-out pieces (transparent PNGs of the user's photos), used by the dev art prep page.

// The box around pixels whose alpha is above `threshold`, or null when nothing is visible.
export function alphaBounds(data, w, h, threshold = 8) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > threshold) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// The size at `targetH` tall, keeping the aspect, rounded.
export const fitHeight = (w, h, targetH) => ({ w: Math.round((w * targetH) / h), h: Math.round(targetH) });

// Which way a long piece lies: the angle of its long axis in radians (image space, y down), from the spread of its
// visible pixels. `step` samples every nth pixel each way, for big photos. Null when nothing is visible.
export function longAxisAngle(data, w, h, step = 4, threshold = 8) {
  let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (data[(y * w + x) * 4 + 3] <= threshold) continue;
      n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
    }
  }
  if (!n) return null;
  const mx = sx / n, my = sy / n;
  const cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
  return 0.5 * Math.atan2(2 * cxy, cxx - cyy);
}
