import { defineConfig } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { artTarget, isLoopback, isRawArtPath, isTrustedArtRequest } from './tools/art/safety.js';

const MAX_BYTES = 20 * 1024 * 1024;

// Dev only (never in a build): the art prep page (/dev/art.html) saves prepared images here.
// POST /__art/save?name=<file>[&dir=art|frames] with the image bytes as the body.
// dir=art (default) writes to public/assets/art/, dir=frames to raw-art/flame-frames/ (git-ignored); nowhere else.
const artSave = {
  name: 'art-save',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__art/save', (req, res) => {
      const reply = (code, msg) => { res.statusCode = code; res.end(msg); };
      if (req.method !== 'POST') return reply(405, 'POST only');
      if (!isLoopback(req.socket.remoteAddress)) return reply(403, 'only from this computer');
      if (!isTrustedArtRequest(req.headers)) return reply(403, 'only from the art prep page');
      const params = new URL(req.url, 'http://x').searchParams;
      const name = params.get('name');
      const target = artTarget(params.get('dir') ?? 'art', name);
      if (!target) return reply(400, 'bad name or folder');
      const chunks = [];
      let size = 0;
      let done = false;
      req.on('data', (c) => {
        size += c.length;
        if (size > MAX_BYTES && !done) { done = true; reply(413, 'too big'); req.destroy(); return; }
        chunks.push(c);
      });
      req.on('end', () => {
        if (done) return;
        mkdirSync(dirname(target), { recursive: true }); // only ever one of the two known folders
        writeFileSync(target, Buffer.concat(chunks));
        reply(200, `saved ${name}`);
      });
    });
  },
};

// Dev only: raw-art/ (the user's photos and video) is never served to other devices when the dev server is on the network.
const rawArtPrivate = {
  name: 'raw-art-private',
  apply: 'serve',
  enforce: 'pre',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (isRawArtPath(req.url) && !isLoopback(req.socket.remoteAddress)) { res.statusCode = 403; res.end('only from this computer'); return; }
      next();
    });
  },
};

// base './' so the built zip works from any itch.io sub-path.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [rawArtPrivate, artSave],
});
