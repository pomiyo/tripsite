const TILES_CACHE_NAME = 'bantayan-tiles-v1';

export interface OfflineStatus {
  supported: boolean;
  swReady: boolean;
  cachedAssets: number;
  cachedTiles: number;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<() => void>();

export function initPwaInstallListener(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    installListeners.forEach((cb) => cb());
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installListeners.forEach((cb) => cb());
  });
}

export function subscribePwaInstall(cb: () => void): () => void {
  installListeners.add(cb);
  return () => installListeners.delete(cb);
}

export function canTriggerPwaInstall(): boolean {
  return deferredInstallPrompt !== null;
}

export async function triggerPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredInstallPrompt) return 'unavailable';
  try {
    await deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      deferredInstallPrompt = null;
      installListeners.forEach((cb) => cb());
    }
    return outcome;
  } catch {
    return 'unavailable';
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\/|MicroMessenger|Twitter|TikTok/i.test(
    navigator.userAgent
  );
}

export function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    isIosDevice() &&
    /Safari/i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) &&
    !isInAppBrowser()
  );
}

export function registerOfflineServiceWorker(onReady?: () => void): void {
  initPwaInstallListener();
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
 * Generates OpenStreetMap tile URLs covering the WHOLE Bantayan Island
 * (Santa Fe, Bantayan Town Center, Madridejos / Kota Park, Sandira, Omagieca,
 * Baigad Lagoon, Hilantagaan & Virgin Island) across zoom 11–14 plus zoom 15
 * street-level tiles for all 3 town centers.
 */
export function buildBantayanOfflineTileUrls(): string[] {
  const islandBounds = {
    south: 11.125,
    north: 11.310,
    west: 123.690,
    east: 123.835,
  };
  const urlSet = new Set<string>();

  const addBox = (
    b: { south: number; north: number; west: number; east: number },
    z: number
  ) => {
    const xMin = lon2tile(b.west, z);
    const xMax = lon2tile(b.east, z);
    const yMin = lat2tile(b.north, z);
    const yMax = lat2tile(b.south, z);
    for (let x = xMin; x <= xMax; x++) {
      for (let y = yMin; y <= yMax; y++) {
        urlSet.add(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`);
      }
    }
  };

  for (const z of [11, 12, 13, 14]) {
    addBox(islandBounds, z);
  }

  // Street-level zoom 15 for Santa Fe proper, Bantayan Town Center & Madridejos Kota Park
  addBox({ south: 11.145, north: 11.172, west: 123.778, east: 123.815 }, 15);
  addBox({ south: 11.158, north: 11.174, west: 123.710, east: 123.730 }, 15);
  addBox({ south: 11.286, north: 11.304, west: 123.722, east: 123.740 }, 15);

  return Array.from(urlSet);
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
