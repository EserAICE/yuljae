// 아이 하루 — 오프라인 서비스 워커. 앱을 고치면 VERSION을 올려 주세요.
const VERSION = 'yuljae-v11';
const SHELL = ['./', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('yuljae-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 앱 화면은 인터넷에서 먼저 받고, 오프라인이면 저장본을 씁니다. 그림 등은 저장본을 먼저 씁니다.
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.includes('/yuljae/')) return;
  if (req.mode === 'navigate') {
    // App page: always try the network first (bypassing the browser cache), fall back to the saved copy offline.
    e.respondWith(caches.open(VERSION).then(cache => fetch(req, { cache: 'no-cache' })
      .then(res => { if (res.ok) cache.put('./index.html', res.clone()); return res; })
      .catch(() => cache.match('./index.html'))));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
