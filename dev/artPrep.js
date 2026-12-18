// Dev-only art prep: crop each painting in tools/art/manifest.js to 1280x720, apply the night grade,
// mist and vignette (palette.js NIGHT_GRADE), and a firelit version when `lit` is set. Saves through
// the dev server's /__art/save endpoint (vite.config.js). Canvas re-encoding also drops photo metadata.
import { ART, PIECES, prepHeight } from '../tools/art/manifest.js';
import { NIGHT_GRADE } from '../src/config/palette.js';
import { gradeImageData, firelight } from '../src/art/nightGrade.js';
import { alphaBounds, fitHeight, longAxisAngle } from '../src/art/cutout.js';
import { SCREEN } from '../src/config/tuning.js';

const W = SCREEN.width, H = SCREEN.height;
const params = new URLSearchParams(location.search);
const out = document.getElementById('out');
const css = (hex, a) => `rgba(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255},${a})`;

function load(src) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error(`could not load ${src}`));
    img.src = encodeURI('/' + src); // keeps commas as they are: Vite's file server doesn't decode %2C
  });
}

function canvas() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  return c;
}

function nightImage(img, entry) {
  const c = canvas(), x = c.getContext('2d');
  const { crop } = entry;
  x.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H);
  gradeImageData(d.data);
  x.putImageData(d, 0, 0);
  const m = NIGHT_GRADE.mist;
  const mg = x.createLinearGradient(0, m.y0, 0, m.y1);
  mg.addColorStop(0, css(m.color, 0)); mg.addColorStop(0.5, css(m.color, m.peakAlpha)); mg.addColorStop(1, css(m.color, 0));
  x.fillStyle = mg; x.fillRect(0, m.y0, W, m.y1 - m.y0);
  const v = NIGHT_GRADE.vignette, cy = H * 0.55;
  const vg = x.createRadialGradient(W / 2, cy, H * v.inner, W / 2, cy, H * v.outer);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${v.alpha})`);
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  return c;
}

function litImage(night, lit) {
  const c = canvas(), x = c.getContext('2d');
  x.drawImage(night, 0, 0);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  const [fx, fy] = lit.centre;
  for (let y = 0, i = 0; y < H; y++) {
    for (let xx = 0; xx < W; xx++, i += 4) {
      const [r, g, b] = firelight(p[i], p[i + 1], p[i + 2], Math.hypot(xx - fx, y - fy), lit);
      p[i] = r; p[i + 1] = g; p[i + 2] = b;
    }
  }
  x.putImageData(d, 0, 0);
  return c;
}

async function save(name, c, type, dir = 'art') {
  const blob = await new Promise((ok) => c.toBlob(ok, type, 0.88));
  const res = await fetch(`/__art/save?name=${encodeURIComponent(name)}&dir=${dir}`, { method: 'POST', body: blob, headers: { 'X-Art-Save': '1' } });
  return `${name}: ${res.status} ${await res.text()}`;
}

// ?key=<name> prepares just that painting or piece (so saving one leaves the others' files alone).
const only = params.get('key');

for (const [key, entry] of Object.entries(ART)) {
  if (only && only !== key) continue;
  const h = document.createElement('h3');
  h.textContent = key;
  out.append(h);
  try {
    const img = await load(entry.source);
    const night = nightImage(img, entry);
    const files = [[`${key}.jpg`, night, 'image/jpeg']];
    if (params.get('only') !== 'lit') out.append(night);
    if (entry.lit) {
      const strength = Number(params.get('strength')) || entry.lit.strength;
      const lit = litImage(night, { ...entry.lit, strength });
      out.append(lit);
      if (strength === entry.lit.strength) files.push([`${key}-lit.jpg`, lit, 'image/jpeg']);
    }
    const btn = document.createElement('button');
    btn.textContent = `Save ${files.map((f) => f[0]).join(' + ')}`;
    const status = document.createElement('span');
    btn.onclick = async () => {
      status.textContent = ' saving…';
      const lines = [];
      for (const f of files) lines.push(await save(...f));
      status.textContent = ' ' + lines.join(' · ');
    };
    out.append(btn, status);
    if (params.get('save') === '1') await btn.onclick(); // for saving from a headless browser
  } catch (e) {
    out.append(Object.assign(document.createElement('p'), { textContent: e.message }));
  }
}
// Cut-out pieces: trim to the visible part, scale to the manifest height times PIECE_RES, grade if asked, keep the alpha.
// `upright`: turn the piece so its long axis stands (on a canvas big enough for any turn).
function sourceCanvas(img, entry) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const src = document.createElement('canvas');
  src.width = w; src.height = h;
  const sx = src.getContext('2d', { willReadFrequently: true });
  sx.drawImage(img, 0, 0);
  if (!entry.upright) return src;
  const angle = longAxisAngle(sx.getImageData(0, 0, w, h).data, w, h);
  if (angle === null) return src;
  const side = Math.ceil(Math.hypot(w, h));
  const turned = document.createElement('canvas');
  turned.width = side; turned.height = side;
  const tx = turned.getContext('2d', { willReadFrequently: true });
  tx.translate(side / 2, side / 2);
  tx.rotate(Math.PI / 2 - angle);
  tx.drawImage(src, -w / 2, -h / 2);
  return turned;
}

function pieceImage(img, entry) {
  const src = sourceCanvas(img, entry);
  const sx = src.getContext('2d', { willReadFrequently: true });
  const box = alphaBounds(sx.getImageData(0, 0, src.width, src.height).data, src.width, src.height);
  if (!box) throw new Error('nothing visible (fully transparent)');
  const size = fitHeight(box.w, box.h, prepHeight(entry)); // PIECE_RES times the drawn size
  const c = document.createElement('canvas');
  c.width = size.w; c.height = size.h;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(src, box.x, box.y, box.w, box.h, 0, 0, size.w, size.h);
  if (entry.grade) {
    const d = x.getImageData(0, 0, size.w, size.h);
    gradeImageData(d.data, NIGHT_GRADE, entry.lift ?? 0);
    x.putImageData(d, 0, 0);
  }
  return c;
}

for (const [key, entry] of Object.entries(PIECES)) {
  if (only && only !== key) continue;
  let img;
  try { img = await load(entry.source); } catch { continue; } // no photo yet: skip quietly
  const h = document.createElement('h3');
  h.textContent = key;
  out.append(h);
  try {
    const c = pieceImage(img, entry);
    c.style.cssText = 'display:inline-block;width:auto;max-width:100%;background:#444';
    out.append(c);
    const btn = document.createElement('button');
    btn.textContent = `Save ${key}.png`;
    const status = document.createElement('span');
    btn.onclick = async () => { status.textContent = ' saving…'; status.textContent = ' ' + await save(`${key}.png`, c, 'image/png'); };
    out.append(document.createElement('br'), btn, status);
    if (params.get('save') === '1') await btn.onclick();
  } catch (e) {
    out.append(Object.assign(document.createElement('p'), { textContent: `${key}: ${e.message}` }));
  }
}
document.title = 'Art prep: ready';
