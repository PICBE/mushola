/* Increment CACHE for every release that changes a shell file. Never cache user data. */
'use strict';
const CACHE = 'amanah-kas-shell-v5';
const SHELL = ['./', './index.html', './styles.css', './core.js', './vendor/qrcode.js', './app.js', './manifest.webmanifest', './icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
const urls = new Set(SHELL.map(p => new URL(p, self.registration.scope).href));
self.addEventListener('install', event => {
  // A missing asset aborts installation instead of claiming offline readiness.
  // cache:'reload' bypasses the HTTP/CDN cache so a new shell never installs stale files.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    SHELL.map(p => new Request(new URL(p, self.registration.scope).href, { cache: 'reload' }))
  )));
  // Do not skipWaiting: old tabs must keep a consistent shell until closed.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('amanah-kas-shell-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.href.startsWith(self.registration.scope)) {
    // Serve the installed shell atomically; a new service worker upgrades all assets together.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return await cache.match(new URL('index.html', self.registration.scope).href) || fetch(request);
    })());
  } else if (urls.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return await cache.match(request) || fetch(request);
    })());
  }
});
