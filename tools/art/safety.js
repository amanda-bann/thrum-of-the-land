// Guards for the dev-only art save endpoint (vite.config.js).

// Only plain lowercase names like "a1-clearing.jpg" may be written, so a name can never leave public/assets/art/.
export const safeArtName = (name) => typeof name === 'string' && /^[a-z0-9-]+\.(jpg|png)$/.test(name);

// With `npm run dev -- --host` the dev server is on the local network; saving is allowed from this machine only.
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
export const isLoopback = (address) => LOOPBACK.has(address);

// Other web pages open in this browser also come from 127.0.0.1. Only the prep page itself may save:
// the browser marks its requests same-origin, and the custom header forces a CORS check for anyone else.
export const isTrustedArtRequest = (headers) =>
  headers['sec-fetch-site'] === 'same-origin' && headers['x-art-save'] === '1';
