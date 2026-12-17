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
