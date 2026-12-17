// Dev-only: pull frames out of the first 10 seconds of the user's fire video, show them as a contact sheet and
// save them through the dev server's /__art/save endpoint (dir=frames). Later parts of the video show people and
// a campsite, so every seek is clamped to FRAME_SOURCE.maxSec whatever the URL says.
import { FRAME_SOURCE, frameTimes } from '../tools/art/manifest.js';

const params = new URLSearchParams(location.search);
const num = (k, d) => (params.has(k) ? Number(params.get(k)) : d);
const out = document.getElementById('out');
const times = frameTimes(num('from', 0), num('to', FRAME_SOURCE.maxSec), num('step', 0.5), FRAME_SOURCE.maxSec);
const frameName = (t) => `flame-src-${String(Math.round(t * 10)).padStart(3, '0')}.png`;

const video = document.createElement('video');
video.muted = true; video.preload = 'auto'; video.playsInline = true;
const ready = new Promise((ok, fail) => {
  video.onloadeddata = ok;
  video.onerror = () => fail(new Error('could not load the video'));
});
video.src = encodeURI('/' + FRAME_SOURCE.file);

async function seek(t) {
  if (!(t >= 0 && t <= FRAME_SOURCE.maxSec)) throw new Error(`refusing to seek to ${t}s: only the first ${FRAME_SOURCE.maxSec}s may be used`);
  await new Promise((ok, fail) => {
    video.onseeked = ok;
    video.onerror = () => fail(new Error('seek failed'));
    video.currentTime = t;
  });
}

async function save(name, c) {
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const res = await fetch(`/__art/save?name=${encodeURIComponent(name)}&dir=frames`, { method: 'POST', body: blob, headers: { 'X-Art-Save': '1' } });
  return `${name}: ${res.status} ${await res.text()}`;
}

try {
  if (!times.length) throw new Error('no frames to export for those times');
  await ready;
  const log = document.createElement('pre');
  out.append(log);
  for (const t of times) {
    await seek(t);
    const c = document.createElement('canvas');
    c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext('2d').drawImage(video, 0, 0);
    const fig = document.createElement('figure');
    const cap = document.createElement('figcaption');
    cap.textContent = `${t.toFixed(1)} s`;
    const btn = document.createElement('button');
    btn.textContent = 'Save';
    const status = document.createElement('span');
    btn.onclick = async () => { status.textContent = ' saving…'; status.textContent = ' ' + await save(frameName(t), c); };
    fig.append(c, cap, btn, status);
    out.append(fig);
    if (params.get('autosave') === '1') { await btn.onclick(); log.textContent += status.textContent.trim() + '\n'; }
  }
  document.title = 'Flame frames: ready';
} catch (e) {
  out.append(Object.assign(document.createElement('p'), { textContent: e.message }));
  document.title = 'Flame frames: failed';
}
