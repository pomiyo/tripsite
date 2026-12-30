import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Mirrors any user-dropped photos from root `images/` into `dist/images/` on build
 * and serves them at `/images/` during `vite dev`, overriding `public/images/` cleanly.
 */
function rootImagesOverlayPlugin(): Plugin {
  const rootImagesDir = path.resolve(__dirname, 'images');
  return {
    name: 'root-images-overlay',
    configureServer(server) {
      server.middlewares.use('/images', (req, res, next) => {
        const clean = (req.url || '').split('?')[0].replace(/^\/+/, '');
        if (!clean) return next();
        const candidate = path.join(rootImagesDir, clean);
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          const mime =
            ext === '.png'
              ? 'image/png'
              : ext === '.webp'
              ? 'image/webp'
              : 'image/jpeg';
          res.setHeader('Content-Type', mime);
          fs.createReadStream(candidate).pipe(res);
          return;
        }
        next();
      });
    },
    closeBundle() {
      if (!fs.existsSync(rootImagesDir)) return;
      const distImagesDir = path.resolve(__dirname, 'dist', 'images');
      fs.mkdirSync(distImagesDir, { recursive: true });
      for (const file of fs.readdirSync(rootImagesDir)) {
        if (!/\.(jpe?g|png|webp|avif)$/i.test(file)) continue;
        fs.copyFileSync(
          path.join(rootImagesDir, file),
          path.join(distImagesDir, file)
        );
      }
    },
  };
}

/**
 * Generates a portable, relative-path Service Worker (`dist/sw.js`) after build
 * that precaches the entire app shell + all 37 place images & fallbacks and
 * runtime-caches OpenStreetMap/Esri tiles, Google Fonts, and Open-Meteo weather.
 * Works identically on GitHub Pages, Codeberg Pages, and local previews.
 */
function offlineServiceWorkerPlugin(): Plugin {
  return {
    name: 'offline-service-worker',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      const precacheUrls: string[] = ['./'];
      const hash = crypto.createHash('sha256');

      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else if (entry.isFile()) {
            const rel = path.relative(distDir, full).split(path.sep).join('/');
            if (rel === 'sw.js' || rel === '.nojekyll') continue;
            precacheUrls.push(`./${rel}`);
            const stat = fs.statSync(full);
            hash.update(`${rel}:${stat.size}:${stat.mtimeMs}`);
          }
        }
      };

      walk(distDir);
      precacheUrls.sort();
      const version = hash.digest('hex').slice(0, 10);

      const swSource = `/* Auto-generated Offline Service Worker — Bantayan Island Trip Guide */
const CACHE_VERSION = '${version}';
const STATIC_CACHE = 'bantayan-static-' + CACHE_VERSION;
const TILES_CACHE = 'bantayan-tiles-v1';
const FONTS_CACHE = 'bantayan-fonts-v1';
const WEATHER_CACHE = 'bantayan-weather-v1';
const ROUTES_CACHE = 'bantayan-routes-v1';
const MAX_TILE_ENTRIES = 800;

const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const scope = self.registration.scope;
      // Batch-fetch all static assets relative to scope so subpaths work identically
      const settled = await Promise.allSettled(
        PRECACHE_URLS.map((rel) => {
          const url = new URL(rel, scope).href;
          return cache.add(new Request(url, { cache: 'reload' }));
        })
      );
      return settled;
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([STATIC_CACHE, TILES_CACHE, FONTS_CACHE, WEATHER_CACHE, ROUTES_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (!keep.has(key)) return caches.delete(key);
          return Promise.resolve();
        })
      )
    ).then(() => self.clients.claim())
  );
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxEntries) {
    const excess = keys.length - maxEntries;
    for (let i = 0; i < excess; i++) {
      await cache.delete(keys[i]);
    }
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 1. Navigation requests: network-first with instant offline index.html fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(STATIC_CACHE);
          const indexUrl = new URL('./index.html', self.registration.scope).href;
          return (
            (await cache.match(req)) ||
            (await cache.match(indexUrl)) ||
            (await cache.match(self.registration.scope))
          );
        })
    );
    return;
  }

  // 2. Map Tiles (OpenStreetMap & Esri World Imagery): Cache-First + background populate
  if (
    url.hostname.endsWith('tile.openstreetmap.org') ||
    url.hostname === 'server.arcgisonline.com'
  ) {
    event.respondWith(
      caches.open(TILES_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && (res.ok || res.type === 'opaque')) {
            cache.put(req, res.clone());
            trimCache(TILES_CACHE, MAX_TILE_ENTRIES);
          }
          return res;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline tile unavailable' });
        }
      })
    );
    return;
  }

  // 3. Google Fonts: Stale-While-Revalidate / Cache-First
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(FONTS_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => null);
        return cached || (await networkPromise) || new Response('', { status: 504 });
      })
    );
    return;
  }

  // 4. Open-Meteo Weather & Marine API: Network-First with cache fallback
  if (
    url.hostname === 'api.open-meteo.com' ||
    url.hostname === 'marine-api.open-meteo.com'
  ) {
    event.respondWith(
      caches.open(WEATHER_CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            cache.put(req, res.clone());
          }
          return res;
        } catch {
          const cached = await cache.match(req);
          return cached || new Response(JSON.stringify({ offline: true }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      })
    );
    return;
  }

  // 4b. OSRM Road Routing API: Cache-First so road-following polylines work offline
  if (url.hostname === 'router.project-osrm.org') {
    event.respondWith(
      caches.open(ROUTES_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            cache.put(req, res.clone());
            trimCache(ROUTES_CACHE, 120);
          }
          return res;
        } catch {
          return new Response(JSON.stringify({ code: 'Offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      })
    );
    return;
  }

  // 5. Same-origin static assets (JS, CSS, images, icons, manifest): Cache-First
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            cache.put(req, res.clone());
          }
          return res;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
  }
});
`;

      fs.writeFileSync(path.join(distDir, 'sw.js'), swSource, 'utf-8');
      console.log(
        `[offline-sw] Generated dist/sw.js (v${version}) with ${precacheUrls.length} precached assets.`
      );
    },
  };
}

// Portable relative base ("./") so the exact same dist/ bundle deploys cleanly
// to GitHub Pages (https://<user>.github.io/<repo>/), Codeberg Pages
// (https://<user>.codeberg.page/<repo>/), custom domains, and local previews.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    rootImagesOverlayPlugin(),
    offlineServiceWorkerPlugin(),
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          leaflet: ['leaflet'],
          icons: ['lucide-react'],
          data: [
            './src/data/places.ts',
            './src/data/tricycle.ts',
            './src/data/emergency.ts',
            './src/data/itinerary.ts',
            './src/data/guide.ts',
          ],
        },
      },
    },
  },
});
