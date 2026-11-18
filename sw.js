// Manasik — Service Worker (fareez.dev/manasik)
// Caches app shell, Leaflet CDN, and CartoDB tiles for offline use.

const VERSION = 'v4';
const BASE_PATH = '/manasik';
const SHELL_CACHE = `manasik-shell-${VERSION}`;
const LIBS_CACHE = `manasik-libs-${VERSION}`;
const TILES_CACHE = `manasik-tiles-${VERSION}`;

const SHELL_ASSETS = [
  `${BASE_PATH}/`,
  `${BASE_PATH}/index.html`,
  `${BASE_PATH}/manifest.webmanifest`,
  `${BASE_PATH}/icon-192.png`,
  `${BASE_PATH}/icon-512.png`,
  `${BASE_PATH}/icon-maskable.png`,
  `${BASE_PATH}/sw.js`,
  `${BASE_PATH}/js/core.js`,
  `${BASE_PATH}/js/geo-data.js`,
];

const LIB_ASSETS = [
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await shell.addAll(SHELL_ASSETS).catch((err) => {
      console.warn('SW: shell precache partial failure', err);
    });

    const libs = await caches.open(LIBS_CACHE);
    await Promise.all(LIB_ASSETS.map(async (url) => {
      try {
        const res = await fetch(url, { mode: 'cors' });
        if (res.ok) await libs.put(url, res);
      } catch (e) {
        console.warn('[SW] could not precache', url, e);
      }
    }));

    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) =>
          (k.startsWith('manasik-') || k.startsWith('hajj-')) &&
          ![SHELL_CACHE, LIBS_CACHE, TILES_CACHE].includes(k)
        )
        .map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (
    url.hostname.includes('basemaps.cartocdn.com') ||
    url.hostname.includes('cartocdn') ||
    url.hostname.includes('tile.openstreetmap.org')
  ) {
    event.respondWith(cacheFirst(TILES_CACHE, req));
    return;
  }

  if (url.hostname.includes('cdnjs.cloudflare.com')) {
    event.respondWith(cacheFirst(LIBS_CACHE, req));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith(`${BASE_PATH}/`)) {
    event.respondWith(networkFirst(SHELL_CACHE, req));
    return;
  }
});

async function cacheFirst(cacheName, req) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    if (req.destination === 'image') {
      return new Response(transparentTile(), {
        headers: { 'Content-Type': 'image/png' },
      });
    }
    return new Response('Offline and not cached', { status: 503, statusText: 'Offline' });
  }
}

async function networkFirst(cacheName, req) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req);
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const fallback = await cache.match(`${BASE_PATH}/index.html`);
      if (fallback) return fallback;
    }
    return new Response('Offline', { status: 503 });
  }
}

function transparentTile() {
  const b64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

self.addEventListener('message', async (event) => {
  const msg = event.data || {};
  const client = event.source;

  if (msg.type === 'PRECACHE_TILES') {
    const tiles = msg.tiles || [];
    const template = msg.urlTemplate ||
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';
    const subs = msg.subdomains || ['a', 'b', 'c', 'd'];
    const cache = await caches.open(TILES_CACHE);
    let done = 0;
    let failed = 0;
    const total = tiles.length;
    const batchSize = 6;

    for (let i = 0; i < tiles.length; i += batchSize) {
      const batch = tiles.slice(i, i + batchSize);
      await Promise.all(batch.map(async (t, idx) => {
        const sub = subs[(i + idx) % subs.length];
        const url = template
          .replace('{s}', sub)
          .replace('{z}', t.z)
          .replace('{x}', t.x)
          .replace('{y}', t.y);
        try {
          const match = await cache.match(url);
          if (match) {
            done++;
            return;
          }
          const res = await fetch(url, { mode: 'cors' });
          if (res.ok) {
            await cache.put(url, res.clone());
            done++;
          } else {
            failed++;
          }
        } catch (e) {
          failed++;
        }
      }));
      if (client) {
        client.postMessage({
          type: 'PRECACHE_PROGRESS',
          requestId: msg.requestId,
          done,
          failed,
          total,
        });
      }
      await new Promise((r) => setTimeout(r, 60));
    }

    if (client) {
      client.postMessage({
        type: 'PRECACHE_COMPLETE',
        requestId: msg.requestId,
        done,
        failed,
        total,
      });
    }
  }

  if (msg.type === 'CACHE_STATS') {
    const stats = await computeCacheStats();
    if (client) client.postMessage({ type: 'CACHE_STATS_RESULT', stats });
  }

  if (msg.type === 'CLEAR_CACHES') {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith('manasik-') || k.startsWith('hajj-'))
        .map((k) => caches.delete(k))
    );
    if (client) client.postMessage({ type: 'CACHES_CLEARED' });
  }
});

async function computeCacheStats() {
  const stats = { total: 0, tileCount: 0, tiles: 0, shell: 0, libs: 0 };
  for (const name of [SHELL_CACHE, LIBS_CACHE, TILES_CACHE]) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    for (const req of keys) {
      try {
        const res = await cache.match(req);
        if (!res) continue;
        const size = (await res.clone().arrayBuffer()).byteLength;
        stats.total += size;
        if (name === TILES_CACHE) {
          stats.tileCount++;
          stats.tiles += size;
        } else if (name === LIBS_CACHE) {
          stats.libs += size;
        } else {
          stats.shell += size;
        }
      } catch (e) { /* ignore */ }
    }
  }
  return stats;
}
