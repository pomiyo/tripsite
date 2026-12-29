const TILES_CACHE_NAME = 'bantayan-tiles-v1';

export interface OfflineStatus {
  supported: boolean;
  swReady: boolean;
  cachedAssets: number;
  cachedTiles: number;
}

export function registerOfflineServiceWorker(
  onReady?: () => void
): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  if (!import.meta.env.PROD) {
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        if (reg.active) {
          onReady?.();
        }
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'activated') {
              onReady?.();
            }
          });
        });
      })
      .catch(() => {
        // Silently ignore if SW is blocked (e.g. strict privacy mode)
      });
  });
}

export async function inspectOfflineCaches(): Promise<OfflineStatus> {
  const supported =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'caches' in window;

  if (!supported) {
    return { supported: false, swReady: false, cachedAssets: 0, cachedTiles: 0 };
  }

  let swReady = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration('./');
    swReady = Boolean(reg?.active || navigator.serviceWorker.controller);
  } catch {
    swReady = false;
  }

  let cachedAssets = 0;
  let cachedTiles = 0;

  try {
    const keys = await caches.keys();
    for (const key of keys) {
      const cache = await caches.open(key);
      const entries = await cache.keys();
      if (key === TILES_CACHE_NAME) {
        cachedTiles += entries.length;
      } else if (key.startsWith('bantayan-static-')) {
        cachedAssets += entries.length;
      }
    }
  } catch {
    // Ignore storage inspection error
  }

  return { supported, swReady, cachedAssets, cachedTiles };
}

function lon2tile(lon: number, zoom: number): number {
  return Math.floor(((lon + 180) / 360) * Math.pow(2, zoom));
}

function lat2tile(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
      Math.pow(2, zoom)
  );
}

/**
 * Generates OpenStreetMap tile URLs covering Santa Fe, Bantayan Town Center,
 * Sandira, Omagieca, and Virgin Island across zoom levels 11–14 (~80–115 tiles).
 */
export function buildBantayanOfflineTileUrls(): string[] {
  const bounds = {
    south: 11.125,
    north: 11.235,
    west: 123.700,
    east: 123.825,
  };
  const urls: string[] = [];

  for (const z of [11, 12, 13, 14]) {
    const xMin = lon2tile(bounds.west, z);
    const xMax = lon2tile(bounds.east, z);
    const yMin = lat2tile(bounds.north, z);
    const yMax = lat2tile(bounds.south, z);

    for (let x = xMin; x <= xMax; x++) {
      for (let y = yMin; y <= yMax; y++) {
        urls.push(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`);
      }
    }
  }

  return urls;
}

/**
 * Prefetches Bantayan Island OSM map tiles into the Cache Storage API so
 * panning & zooming around Santa Fe, Bantayan Town & Virgin Island work offline.
 */
export async function prefetchBantayanMapTiles(
  onProgress?: (done: number, total: number) => void
): Promise<{ cached: number; total: number }> {
  const urls = buildBantayanOfflineTileUrls();
  const total = urls.length;

  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cached: 0, total };
  }

  const cache = await caches.open(TILES_CACHE_NAME);
  let done = 0;
  let cached = 0;

  // Polite small concurrency to respect OSM tile usage guidelines
  const batchSize = 4;
  for (let i = 0; i < urls.length; i += batchSize) {
    const slice = urls.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (url) => {
        try {
          const existing = await cache.match(url);
          if (existing) {
            cached++;
          } else {
            const res = await fetch(url, { mode: 'cors' });
            if (res && (res.ok || res.type === 'opaque')) {
              await cache.put(url, res);
              cached++;
            }
          }
        } catch {
          // Ignore individual tile fetch errors
        } finally {
          done++;
          onProgress?.(done, total);
        }
      })
    );
  }

  return { cached, total };
}
