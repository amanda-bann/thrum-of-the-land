// Walking between views (pure, no Phaser): where the area scene's camera sits partway through a move.
// Forward eases in toward the exit's spot on the painting, left and right slide a little toward that side,
// back doesn't move (the plain fade). Design: docs/superpowers/specs/2026-12-18-walk-zoom-design.md.
// Phaser draws a world point P at mid + zoom * (P - scroll - mid), mid being the screen centre.
import { WALK } from '../config/tuning.js';

const REST = () => ({ zoom: 1, scrollX: 0, scrollY: 0 });

export function walkKind(dir) {
  if (dir === 'forward') return 'forward';
  if (dir === 'left' || dir === 'right') return 'side';
  return 'back';
}

// The camera at eased progress t (0..1) of a move in `dir`, toward `focus` (the exit's centre).
export function walkCamera(dir, t, focus, screen, tune = WALK) {
  const kind = walkKind(dir);
  if (kind === 'forward') {
    // Zoom about the focus: it stays where it is on screen while the picture grows round it. Since the focus
    // is on screen, the picture's edges never come into view.
    const zoom = 1 + tune.zoom * t;
    const k = 1 - 1 / zoom;
    return { zoom, scrollX: (focus.x - screen.width / 2) * k, scrollY: (focus.y - screen.height / 2) * k };
  }
  if (kind === 'side') {
    // Slide d px, with the least zoom that keeps the far edge of the picture off screen.
    const d = tune.slide * screen.width * t * (dir === 'left' ? -1 : 1);
    if (d === 0) return REST();
    return { zoom: 1 / (1 - (2 * Math.abs(d)) / screen.width), scrollX: d, scrollY: 0 };
  }
  return REST();
}

// The camera at eased progress t (0..1) of arriving after a forward move: a little zoomed in, settling to rest.
export function arriveCamera(t, tune = WALK) {
  return t >= 1 ? REST() : { zoom: 1 + tune.arriveZoom * (1 - t), scrollX: 0, scrollY: 0 };
}

// Dev URL settings, to compare versions by eye: &walkZoom= &walkMs= &arriveZoom= &slide= (0 turns zoom, arrival
// or slide off; walkMs must be above 0). Anything that isn't a number at or above 0 is ignored.
export function applyWalkParams(tune, params) {
  const num = (name, min0 = true) => {
    const raw = params.get(name);
    if (raw === null || raw.trim() === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) && (min0 ? n >= 0 : n > 0) ? n : null;
  };
  const set = (key, n) => { if (n !== null) tune[key] = n; };
  set('zoom', num('walkZoom'));
  set('ms', num('walkMs', false));
  set('arriveZoom', num('arriveZoom'));
  set('slide', num('slide'));
}
