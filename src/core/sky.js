// The real night sky, for the jam ending (src/scenes/StarsScene.js). Pure: no Phaser, so it's tested.
// Angles are in degrees. RA and Dec are J2000 (the catalogue's; precession since then is far below a pixel's worth here).
//
// How a star reaches the screen:
//   1. equatorial (RA, Dec) -> horizontal (altitude, azimuth) for the observer's latitude, longitude and time;
//   2. a stereographic projection centred on where the player looks (SKY.centre), with "up" on screen toward the
//      zenith, so the sky appears as it would to someone standing there looking up.
// Stereographic keeps shapes (it's conformal), so Cygnus, Lyra and Aquila keep their real look even at the edges.

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

// "20h 41m 25.9s" -> degrees
export function parseRA(s) {
  const m = /(\d+)h\s*(\d+)m\s*([\d.]+)s/.exec(s);
  if (!m) throw new Error(`bad RA: ${s}`);
  return (Number(m[1]) + Number(m[2]) / 60 + Number(m[3]) / 3600) * 15;
}

// "+45° 16′ 49″" -> degrees
export function parseDec(s) {
  const m = /([+-])\s*(\d+)°\s*(\d+)′\s*([\d.]+)″/.exec(s);
  if (!m) throw new Error(`bad Dec: ${s}`);
  const v = Number(m[2]) + Number(m[3]) / 60 + Number(m[4]) / 3600;
  return m[1] === '-' ? -v : v;
}

export const julianDate = (date) => date.getTime() / 86400000 + 2440587.5;

// Greenwich mean sidereal time in degrees (IAU 1982, good to well under a second for this century).
export function gmstDeg(date) {
  const d = julianDate(date) - 2451545.0;
  const t = d / 36525;
  const g = 280.46061837 + 360.98564736629 * d + 0.000387933 * t * t - (t * t * t) / 38710000;
  return ((g % 360) + 360) % 360;
}

// Local sidereal time; longitude is east-positive (the Rockies are about -114).
export const lstDeg = (date, lonDeg) => (((gmstDeg(date) + lonDeg) % 360) + 360) % 360;

// Altitude and azimuth (from north, through east) of a star for an observer at latitude latDeg, local sidereal time lst.
export function toHorizontal(raDeg, decDeg, latDeg, lst) {
  const H = (lst - raDeg) * RAD;
  const dec = decDeg * RAD;
  const lat = latDeg * RAD;
  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  // East, north, up components, then the azimuth from them.
  const e = -Math.cos(dec) * Math.sin(H);
  const n = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(H) * Math.sin(lat);
  const az = ((Math.atan2(e, n) * DEG) % 360 + 360) % 360;
  return { alt: alt * DEG, az };
}

// A direction as an [east, north, up] unit vector.
export function horizonVector(altDeg, azDeg) {
  const a = altDeg * RAD, z = azDeg * RAD;
  return [Math.cos(a) * Math.sin(z), Math.cos(a) * Math.cos(z), Math.sin(a)];
}

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

// Angular distance between two (RA, Dec) points, in degrees.
export function angularDistance(ra1, dec1, ra2, dec2) {
  const c = Math.sin(dec1 * RAD) * Math.sin(dec2 * RAD) + Math.cos(dec1 * RAD) * Math.cos(dec2 * RAD) * Math.cos((ra1 - ra2) * RAD);
  return Math.acos(Math.max(-1, Math.min(1, c))) * DEG;
}

// The observer's local sidereal time for SKY.observer: { latDeg, lonDeg, date (ISO with its UTC offset) }.
export const observerLst = (obs) => lstDeg(new Date(obs.date), obs.lonDeg);

// A projection for the observer looking at centre (RA, Dec), with the zenith toward the top of the screen.
// view: { x, y, pxPerDeg } puts the centre at (x, y); pxPerDeg is the scale at the centre.
// Returns project(ra, dec) -> { x, y, alt } (screen y grows downward), or null for a point behind the viewer.
export function makeProjection(obs, centre, view) {
  const lst = observerLst(obs);
  const c = toHorizontal(centre.ra, centre.dec, obs.latDeg, lst);
  const f = horizonVector(c.alt, c.az);
  const zenith = [0, 0, 1];
  // f x zenith is the observer's right hand (facing south, that's west), so the sky is drawn as seen from the ground.
  const right = norm(cross(f, zenith));
  const up = cross(right, f);
  const k = view.pxPerDeg * DEG; // px per radian at the centre: stereographic r = 2 tan(theta / 2), ~theta there
  const place = (v, alt) => {
    const d = dot(v, f);
    if (d <= -0.99) return null;
    const s = (2 * k) / (1 + d);
    return { x: view.x + dot(v, right) * s, y: view.y - dot(v, up) * s, alt };
  };
  const project = (ra, dec) => {
    const h = toHorizontal(ra, dec, obs.latDeg, lst);
    return place(horizonVector(h.alt, h.az), h.alt);
  };
  // The same projection for a compass direction (altitude, azimuth from north through east), or an [east, north, up]
  // unit vector: for things that aren't stars, like the migrating swans.
  project.horizon = (altDeg, azDeg) => place(horizonVector(altDeg, azDeg), altDeg);
  project.vector = (v) => place(v, Math.asin(Math.max(-1, Math.min(1, v[2]))) * DEG);
  project.lst = lst;
  return project;
}

// Galactic (l, b) to J2000 (RA, Dec), for the Milky Way's band.
export function galacticToEquatorial(lDeg, bDeg) {
  const raGP = 192.85948 * RAD, decGP = 27.12825 * RAD, lNCP = 122.93192 * RAD;
  const l = lDeg * RAD, b = bDeg * RAD;
  const sinDec = Math.sin(b) * Math.sin(decGP) + Math.cos(b) * Math.cos(decGP) * Math.cos(lNCP - l);
  const dec = Math.asin(sinDec);
  const y = Math.cos(b) * Math.sin(lNCP - l);
  const x = Math.sin(b) * Math.cos(decGP) - Math.cos(b) * Math.sin(decGP) * Math.cos(lNCP - l);
  const ra = ((raGP + Math.atan2(y, x)) * DEG % 360 + 360) % 360;
  return { ra, dec: dec * DEG };
}

// The stars worth drawing: at or brighter than magLimit, and within radiusDeg of centre. stars: [hr, ra, dec, mag].
export function filterStars(stars, { magLimit, centre, radiusDeg }) {
  return stars.filter(([, ra, dec, mag]) => mag <= magLimit && angularDistance(ra, dec, centre.ra, centre.dec) <= radiusDeg);
}

// A star's look by magnitude: brighter is bigger and more opaque. look: { radius: [atMag0, atLimit], alpha: [..] }.
export function starLook(mag, magLimit, look) {
  const t = Math.max(0, Math.min(1, mag / magLimit));
  const lerp = ([a, b]) => a + (b - a) * t;
  return { radius: lerp(look.radius), alpha: lerp(look.alpha) };
}

// The swan's outline, from data: each point is [star, fwd, side]: an offset from that star in "swan units", where
// fwd runs along the swan's body (from the body star to the head star) and side across it (to the swan's left as
// drawn), and 1 unit is the body-to-head distance on screen. So the outline follows the stars wherever they project.
// at: { [name]: {x, y} } screen points of the named stars; frame: { from, to } names the body and head stars.
export function swanPoints(stroke, at, frame) {
  const a = at[frame.from], b = at[frame.to];
  const fx = b.x - a.x, fy = b.y - a.y;
  const sx = fy, sy = -fx; // perpendicular, the same length
  return stroke.map(([name, fwd, side]) => {
    const p = at[name];
    if (!p) throw new Error(`swan: unknown star ${name}`);
    return { x: p.x + fwd * fx + side * sx, y: p.y + fwd * fy + side * sy };
  });
}
