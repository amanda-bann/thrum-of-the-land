import { defineConfig } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { safeArtName, isLoopback, isTrustedArtRequest } from './tools/art/safety.js';

const ART_DIR = resolve('public/assets/art');
const MAX_BYTES = 20 * 1024 * 1024;

// Dev only (never in a build): the art prep page (/dev/art.html) saves prepared images here.
// POST /__art/save?name=<file> with the image bytes as the body.
const artSave = {
  name: 'art-save',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__art/save', (req, res) => {
      const reply = (code, msg) => { res.statusCode = code; res.end(msg); };
      if (req.method !== 'POST') return reply(405, 'POST only');
      if (!isLoopback(req.socket.remoteAddress)) return reply(403, 'only from this computer');
      if (!isTrustedArtRequest(req.headers)) return reply(403, 'only from the art prep page');
      const name = new URL(req.url, 'http://x').searchParams.get('name');
      if (!safeArtName(name)) return reply(400, 'bad name');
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
        mkdirSync(ART_DIR, { recursive: true });
        writeFileSync(resolve(ART_DIR, name), Buffer.concat(chunks));
        reply(200, `saved ${name}`);
      });
    });
  },
};

// base './' so the built zip works from any itch.io sub-path.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [artSave],
});
