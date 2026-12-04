const cacheName = "Indic-Indic Sign-3.4.3-r3"; // r3: never cache the Addressables catalog (it once pointed at a disabled bucket)
const contentToCache = [
    "Build/IndicWeb-v3.4.3.loader.js",
    "Build/IndicWeb-v3.4.3.framework.js",
    "Build/IndicWeb-v3.4.3.data",
    "Build/IndicWeb-v3.4.3.wasm",
    "TemplateData/style.css"

];

self.addEventListener('install', function (e) {
    console.log('[Service Worker] Install');
    
    e.waitUntil((async function () {
      const cache = await caches.open(cacheName);
      console.log('[Service Worker] Caching all: app shell and content');
      await cache.addAll(contentToCache);
    })());
    self.skipWaiting();
});

// Drop caches from older versions (they hold the old catalog that points at the disabled bucket).
self.addEventListener('activate', function (e) {
    e.waitUntil((async function () {
      const names = await caches.keys();
      await Promise.all(names.filter(function (n) { return n !== cacheName; }).map(function (n) { return caches.delete(n); }));
      await self.clients.claim();
    })());
});

// Files that must always come fresh from the server: the Addressables catalog/settings, the page,
// the service worker and Cloudflare's own scripts. Only GET requests to this site are cached.
function mustBeFresh(url) {
    return url.pathname.indexOf('/StreamingAssets/aa/') === 0 || url.pathname === '/' || url.pathname === '/index.html'
        || url.pathname === '/ServiceWorker.js' || url.pathname.indexOf('/cdn-cgi/') === 0;
}

self.addEventListener('fetch', function (e) {
    const url = new URL(e.request.url);
    if (e.request.method !== 'GET' || url.origin !== self.location.origin) { return; }
    if (mustBeFresh(url)) {
      e.respondWith(fetch(e.request, { cache: 'no-store' }));
      return;
    }
    e.respondWith((async function () {
      let response = await caches.match(e.request);
      console.log(`[Service Worker] Fetching resource: ${e.request.url}`);
      if (response) { return response; }

      response = await fetch(e.request);
      if (response.ok) {
        const cache = await caches.open(cacheName);
        console.log(`[Service Worker] Caching new resource: ${e.request.url}`);
        cache.put(e.request, response.clone());
      }
      return response;
    })());
});
