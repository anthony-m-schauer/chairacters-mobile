// Phase 0 service worker: only adds the headers that make the page
// "cross-origin isolated", which lets wllama use several CPU threads.
// GitHub Pages cannot set these headers itself. (Replaced by the full
// offline-caching worker in Phase 1.)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Leave cross-origin requests (model downloads) alone: CORS responses are
  // already allowed under COEP, and this keeps big downloads streaming directly.
  if (url.origin !== self.location.origin) return;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;

  event.respondWith(
    fetch(req).then((res) => {
      if (res.status === 0) return res;
      const headers = new Headers(res.headers);
      headers.set('Cross-Origin-Opener-Policy', 'same-origin');
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
      headers.set('Cross-Origin-Resource-Policy', 'same-origin');
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    }).catch((err) => new Response(String(err), { status: 502 }))
  );
});
