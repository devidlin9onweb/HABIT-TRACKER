const CACHE = 'habit-v1'; // raise this number to clear old cached files
const PAGES = ['index', 'practice', 'arsenal', 'vedic', 'hero'].map((n) => `${n}.html`);
const FIXED_HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

async function save(cache, url) {
  try {
    const external = new URL(url, location).origin !== location.origin;
    const res = await fetch(url, external ? { mode: 'no-cors' } : { cache: 'no-cache' });
    if (res.ok || res.type === 'opaque') await cache.put(url, res);
  } catch (e) {}
}

// cache each page and every script, style and image it refers to
async function precache() {
  const cache = await caches.open(CACHE);
  const urls = new Set([...PAGES, 'manifest.webmanifest']);
  for (const page of PAGES) {
    try {
      const html = await (await fetch(page, { cache: 'no-cache' })).text();
      for (const [, u] of html.matchAll(/<(?:script|img|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) {
        if (!u.startsWith('data:') && u !== 'https://fonts.googleapis.com' && u !== 'https://fonts.gstatic.com') {
          urls.add(u.replace(/&amp;/g, '&'));
        }
      }
    } catch (e) {}
  }
  await Promise.all([...urls].map((u) => save(cache, u)));
}

self.addEventListener('install', (e) => e.waitUntil(precache().then(() => self.skipWaiting())));

self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('habit-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  const own = url.origin === location.origin;
  // Supabase and anything else not listed always goes straight to the network
  if (req.method !== 'GET' || (!own && !FIXED_HOSTS.includes(url.hostname))) return;

  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = () => cache.match(req, { ignoreSearch: own });
      if (!own) {
        const saved = await hit();
        if (saved) return saved;
      }
      try {
        // own files: newest from the network first, saved copy when offline
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      } catch (err) {
        return (await hit()) || Response.error();
      }
    })(),
  );
});
