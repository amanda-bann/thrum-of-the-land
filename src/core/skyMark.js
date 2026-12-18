// Places a real bit of sky (src/data/skyShapes.js) into a box on a painted view, for the star wonders on the walk.
// Pure: no Phaser, so it's tested. Uses the jam ending's projection (src/core/sky.js) and observer (SKY.observer),
// so the shape is drawn as it really stands in that sky: the zenith up, east and west the right way round.
import { makeProjection } from './sky.js';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

// The mean direction of the stars, as RA and Dec in degrees: the projection is centred there.
export function meanDirection(stars) {
  let x = 0, y = 0, z = 0;
  for (const [, , ra, dec] of stars) {
    x += Math.cos(dec * RAD) * Math.cos(ra * RAD);
    y += Math.cos(dec * RAD) * Math.sin(ra * RAD);
    z += Math.sin(dec * RAD);
  }
  return { ra: ((Math.atan2(y, x) * DEG) % 360 + 360) % 360, dec: Math.atan2(z, Math.hypot(x, y)) * DEG };
}

// shape: { stars: [[hr, name, ra, dec, mag]], lines: [[name, name]] }; observer: SKY.observer;
// box: { x, y, w, h } on screen. The shape is scaled (keeping its proportions) to fit the box and centred in it.
// Returns { stars: [{ hr, name, mag, alt, x, y }], lines: [[i, j]] (indices into stars), scale (px per degree) }.
export function fitSkyShape(shape, observer, box) {
  const project = makeProjection(observer, meanDirection(shape.stars), { x: 0, y: 0, pxPerDeg: 1 });
  const raw = shape.stars.map(([hr, name, ra, dec, mag]) => {
    const p = project(ra, dec);
    if (!p) throw new Error(`skyMark: ${name} is behind the viewer`);
    return { hr, name, mag, alt: p.alt, x: p.x, y: p.y };
  });
  const xs = raw.map((s) => s.x), ys = raw.map((s) => s.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.min(box.w / Math.max(maxX - minX, 1e-6), box.h / Math.max(maxY - minY, 1e-6));
  const ox = box.x + (box.w - (maxX - minX) * scale) / 2 - minX * scale;
  const oy = box.y + (box.h - (maxY - minY) * scale) / 2 - minY * scale;
  const stars = raw.map((s) => ({ ...s, x: ox + s.x * scale, y: oy + s.y * scale }));
  const index = new Map(stars.map((s, i) => [s.name, i]));
  const lines = shape.lines.map(([a, b]) => {
    if (!index.has(a) || !index.has(b)) throw new Error(`skyMark: unknown star in line ${a}-${b}`);
    return [index.get(a), index.get(b)];
  });
  return { stars, lines, scale };
}
